import { existsSync } from 'node:fs';
import { readdir, readFile } from 'node:fs/promises';
import { join, relative, resolve, sep } from 'node:path';
import { pathToFileURL } from 'node:url';

import { site } from '../site.config.mjs';
import { llmsLinks } from './lib/llms.mjs';
import { disallowsAll, duplicates, internalRoute, pageRules, reachable, readPage, readSitemap, sitemapLine } from './lib/indexing.mjs';

// What the built site tells a search engine, checked before it is published: robots.txt, a sitemap that lists exactly
// the pages the build wrote, and on every page one self canonical, metadata of its own, one h1, real text, and a path
// of plain links from the home page. The set of pages comes from the files in site/, not from the sitemap, so the two
// are compared rather than one trusted. A redirect left at an old address is not one of them: nothing may list it or link
// to it, and it has to lead to a page that is.

const pageFiles = async (dir) => {
  const entries = await readdir(dir, { withFileTypes: true });
  const nested = await Promise.all(
    entries.map((entry) => {
      const path = join(dir, entry.name);
      if (entry.isDirectory()) return entry.name === 'pagefind' ? [] : pageFiles(path);
      return entry.name === 'index.html' ? [path] : [];
    }),
  );
  return nested.flat();
};

export const checkIndexing = async (root) => {
  const problems = [];
  const fail = (url, rule, expected, actual) => problems.push(`${url} · ${rule}: expected ${expected}, got ${actual}`);

  const written = (await pageFiles(root)).map((file) => `/${relative(root, file).split(sep).slice(0, -1).join('/')}${file === join(root, 'index.html') ? '' : '/'}`);
  const redirects = new Map();
  for (const route of written) {
    const { movedTo } = readPage(await readFile(join(root, route, 'index.html'), 'utf8'));
    if (movedTo) redirects.set(route, movedTo.split('#')[0]);
  }
  const routes = written.filter((route) => !redirects.has(route));
  for (const [route, to] of redirects) if (!routes.includes(to)) fail(route, 'redirect', 'a page the build wrote', to);
  const expected = new Set(routes.map((route) => `${site.url}${route}`));

  const robots = existsSync(join(root, 'robots.txt')) ? await readFile(join(root, 'robots.txt'), 'utf8') : '';
  if (sitemapLine(robots) !== `${site.url}/sitemap.xml`) fail('/robots.txt', 'Sitemap line', `${site.url}/sitemap.xml`, sitemapLine(robots));
  if (disallowsAll(robots)) fail('/robots.txt', 'crawling allowed', 'no Disallow: /', 'Disallow: /');

  let listed = [];
  try {
    listed = readSitemap(await readFile(join(root, 'sitemap.xml'), 'utf8'));
  } catch (error) {
    fail('/sitemap.xml', 'parses', 'a <urlset> of <url><loc>', error.message);
  }
  const inSitemap = new Set(listed);
  for (const url of expected) if (!inSitemap.has(url)) fail(url, 'in the sitemap', 'listed', 'missing');
  for (const url of inSitemap) if (!expected.has(url)) fail(url, 'in the sitemap', 'only pages the build wrote', 'listed but not built');
  if (inSitemap.size !== listed.length) fail('/sitemap.xml', 'no duplicates', `${inSitemap.size} entries`, `${listed.length} entries`);

  const llms = existsSync(join(root, 'llms.txt')) ? llmsLinks(await readFile(join(root, 'llms.txt'), 'utf8')) : [];
  const wanted = [...expected].filter((url) => url !== `${site.url}/`);
  for (const url of wanted) if (llms.filter((link) => link === url).length !== 1) fail(url, 'in llms.txt', 'listed once with a description', 'missing or repeated');
  for (const url of llms) if (!expected.has(url)) fail(url, 'in llms.txt', 'only pages the build wrote', 'listed but not built');

  const pages = new Map();
  for (const route of routes) {
    const html = await readFile(join(root, route, 'index.html'), 'utf8');
    const page = readPage(html);
    pages.set(route, page);
    for (const f of pageRules(`${site.url}${route}`, page)) fail(route, f.rule, f.expected, f.actual);
    for (const href of page.links) {
      if (/(^|\/)index\.html([?#]|$)/.test(href)) fail(route, 'link form', 'links to /path/, not index.html', href);
    }
  }

  for (const field of ['titles', 'descriptions']) {
    for (const [value, urls] of duplicates([...pages], field)) fail(urls.join(' '), `unique ${field.slice(0, -1)}`, 'one page each', value);
  }

  const toRoute = internalRoute(site.url);
  const linked = reachable('/', (route) => pages.get(route)?.links, (href, from) => toRoute(href.startsWith(site.url) ? href.slice(site.url.length) || '/' : href, from));
  for (const route of redirects.keys()) if (linked.has(route)) fail(route, 'redirect', 'no internal link to an old address', 'a link');
  for (const route of routes) if (!linked.has(route)) fail(route, 'reachable from /', 'a chain of <a href> links from the home page', 'none');

  const notFound = readPage(await readFile(join(root, '404.html'), 'utf8'));
  if (!notFound.robots.some((value) => /noindex/.test(value))) fail('/404.html', 'noindex', 'meta robots noindex', notFound.robots.join(' | ') || 'none');
  if (inSitemap.has(`${site.url}/404.html`)) fail('/404.html', 'in the sitemap', 'not listed', 'listed');

  return problems;
};

if (import.meta.url === pathToFileURL(resolve(process.argv[1] ?? '')).href) {
  const problems = await checkIndexing(process.argv[2] ?? 'site');
  if (problems.length) {
    console.error(problems.join('\n'));
    process.exit(1);
  }
  console.log('robots.txt, the sitemap and every page pass the indexing rules');
}
