import { execFileSync } from 'node:child_process';
import { appendFile, writeFile } from 'node:fs/promises';

import { libraries, site } from '../site.config.mjs';
import { disallowsAll, duplicates, internalRoute, pageRules, reachable, readPage, readSitemap, sitemapLine } from './lib/indexing.mjs';

// The site as a crawler gets it: robots.txt, the sitemap, every URL in it, and the address variants a link or an old
// bookmark can arrive by. Each response is taken without following redirects, so the first status is the one checked;
// chains are followed hop by hop. Writes <report>.md and <report>.csv, adds the Markdown to the GitHub job summary, and
// exits 1 when a rule fails.
//
//   node tools/live-check.mjs [origin] [report]     origin defaults to site.url, report to live-report

const origin = (process.argv[2] ?? site.url).replace(/\/$/, '');
const report = process.argv[3] ?? 'live-report';
const host = new URL(origin).host;
const revision = process.env.GITHUB_SHA ?? (() => {
  try { return execFileSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' }).trim(); } catch { return 'unknown'; }
})();

const failures = [];
const fail = (url, rule, expected, actual) => failures.push({ url, rule, expected: String(expected), actual: String(actual) });

const fetched = (url) => fetch(url, { redirect: 'manual', headers: { 'user-agent': 'sendline-oss-live-check' } });

// GitHub Pages now and then answers 503 right after a deploy. A server error counts only if it is still there 10 s later.
const get = async (url) => {
  let response = await fetched(url);
  if (response.status >= 500) {
    await response.body?.cancel();
    await new Promise((resolve) => setTimeout(resolve, 10_000));
    response = await fetched(url);
  }
  return {
    url,
    status: response.status,
    location: response.headers.get('location') ? new URL(response.headers.get('location'), url).href : null,
    type: response.headers.get('content-type') ?? '',
    xRobots: response.headers.get('x-robots-tag') ?? '',
    body: await response.text(),
  };
};

// Every hop until a response that is not a redirect, at most five.
const chain = async (url) => {
  const hops = [await get(url)];
  while (hops.at(-1).location && hops.length < 6) hops.push(await get(hops.at(-1).location));
  return hops;
};

const pool = async (items, size, task) => {
  const results = new Array(items.length);
  let next = 0;
  await Promise.all(Array.from({ length: size }, async () => {
    while (next < items.length) {
      const i = next++;
      results[i] = await task(items[i]);
    }
  }));
  return results;
};

// ---------- robots.txt and the sitemap ----------

const robots = await get(`${origin}/robots.txt`);
if (robots.status !== 200) fail(robots.url, 'status', 200, robots.status);
if (!robots.type.startsWith('text/plain')) fail(robots.url, 'MIME type', 'text/plain', robots.type);
if (sitemapLine(robots.body) !== `${origin}/sitemap.xml`) fail(robots.url, 'Sitemap line', `${origin}/sitemap.xml`, sitemapLine(robots.body));
if (disallowsAll(robots.body)) fail(robots.url, 'crawling allowed', 'no Disallow: /', 'Disallow: /');

const llms = await get(`${origin}/llms.txt`);
if (llms.status !== 200) fail(llms.url, 'status', 200, llms.status);
if (!llms.type.startsWith('text/plain')) fail(llms.url, 'MIME type', 'text/plain', llms.type);

const sitemap = await get(`${origin}/sitemap.xml`);
if (sitemap.status !== 200) fail(sitemap.url, 'status', 200, sitemap.status);
if (!/xml/.test(sitemap.type)) fail(sitemap.url, 'MIME type', 'application/xml', sitemap.type);
let locs = [];
try {
  locs = readSitemap(sitemap.body);
} catch (error) {
  fail(sitemap.url, 'parses', 'a <urlset> of <url><loc>', error.message);
}
for (const loc of locs) {
  if (!loc.startsWith(`${origin}/`) || !loc.endsWith('/')) fail(loc, 'sitemap URL form', `${origin}/<path>/`, loc);
}
for (const [loc, count] of Object.entries(Object.groupBy(locs, (loc) => loc)).map(([loc, list]) => [loc, list.length])) {
  if (count > 1) fail(loc, 'sitemap duplicate', 'listed once', `${count} times`);
}

// ---------- every URL in the sitemap ----------

const rows = await pool([...new Set(locs)], 8, async (loc) => {
  const response = await get(loc);
  const page = response.status === 200 ? readPage(response.body) : null;
  if (response.status !== 200) fail(loc, 'direct 200', 200, `${response.status}${response.location ? ` → ${response.location}` : ''}`);
  if (!response.type.startsWith('text/html')) fail(loc, 'MIME type', 'text/html', response.type);
  if (/noindex|none/i.test(response.xRobots)) fail(loc, 'X-Robots-Tag', 'none', response.xRobots);
  if (page) for (const f of pageRules(loc, page)) fail(loc, f.rule, f.expected, f.actual);
  return { loc, response, page };
});

const pages = new Map(rows.filter((row) => row.page).map((row) => [new URL(row.loc).pathname, row.page]));
for (const field of ['titles', 'descriptions']) {
  for (const [value, urls] of duplicates([...pages].map(([path, page]) => [`${origin}${path}`, page]), field)) {
    fail(urls.join(' '), `unique ${field.slice(0, -1)}`, 'one page each', value);
  }
}

const routeOf = internalRoute(origin);
const linked = reachable('/', (path) => pages.get(path)?.links, routeOf);
const inbound = new Set([...pages].flatMap(([path, page]) => page.links.map((href) => routeOf(href, path)).filter((route) => route && route !== path)));
for (const path of pages.keys()) {
  if (!linked.has(path)) fail(`${origin}${path}`, 'reachable from /', 'a chain of <a href> links from the home page', 'none');
}

// ---------- address variants ----------

const libs = libraries.map((lib) => lib.id);
const insecure = origin.replace(/^https:/, 'http:');
// A page deeper than a library's own, whichever the last library in the list has.
const nested = locs.map((loc) => new URL(loc).pathname).findLast((path) => path.startsWith(`/${libs.at(-1)}/`) && path !== `/${libs.at(-1)}/`) ?? `/${libs.at(-1)}/`;
const permanent = (status) => status === 301 || status === 308;
const matrix = [
  ...['/', `/${libs[0]}/`, nested, '/?utm_source=audit'].map((path) => ({
    url: `${insecure}${path}`,
    expect: `one permanent redirect to ${origin}${path}`,
    ok: (hops) => hops.length === 2 && permanent(hops[0].status) && hops[0].location === `${origin}${path}` && hops[1].status === 200,
  })),
  {
    url: `${insecure}/${libs[0]}`,
    // GitHub Pages answers HTTPS first and the missing slash second, so this pair takes two hops on this platform.
    expect: `permanent redirects to ${origin}/${libs[0]}/ (two hops: HTTPS, then the slash)`,
    ok: (hops) => hops.length <= 3 && hops.slice(0, -1).every((hop) => permanent(hop.status)) && hops.at(-1).url === `${origin}/${libs[0]}/` && hops.at(-1).status === 200,
  },
  ...libs.map((lib) => ({
    url: `${origin}/${lib}`,
    expect: `one permanent redirect to ${origin}/${lib}/`,
    ok: (hops) => hops.length === 2 && permanent(hops[0].status) && hops[0].location === `${origin}/${lib}/` && hops[1].status === 200,
  })),
  // GitHub Pages cannot redirect /index.html, so these stay 200 and name the slash address as canonical.
  ...['/', ...libs.map((lib) => `/${lib}/`)].map((path) => ({
    url: `${origin}${path}index.html`,
    expect: `200, canonical ${origin}${path} (no redirect on GitHub Pages)`,
    ok: (hops) => hops.length === 1 && hops[0].status === 200 && readPage(hops[0].body).canonicals[0] === `${origin}${path}`,
  })),
  {
    url: `${origin}/?utm_source=audit`,
    expect: `200, canonical ${origin}/`,
    ok: (hops) => hops.length === 1 && hops[0].status === 200 && readPage(hops[0].body).canonicals[0] === `${origin}/`,
  },
  {
    url: `${origin}/no-such-page-${Date.now()}/`,
    expect: '404 with noindex, not a redirect',
    ok: (hops) => hops.length === 1 && hops[0].status === 404 && readPage(hops[0].body).robots.some((value) => /noindex/.test(value)),
  },
];

// The old domains redirect at the registrar, outside this repository: reported, not failed.
const external = libs
  .filter((lib) => ['mongo4s', 'logging4s'].includes(lib))
  .map((lib) => ({ url: `https://${lib}.org/`, expect: `one permanent redirect to ${origin}/${lib}/` }));

const variant = async (row) => ({ ...row, hops: await chain(row.url) });
const checked = await pool(matrix, 4, variant);
for (const row of checked) {
  row.pass = row.ok(row.hops);
  if (!row.pass) fail(row.url, 'address variant', row.expect, describe(row.hops));
}
const outside = await pool(external, 2, async (row) => {
  try {
    const result = await variant(row);
    const hops = result.hops;
    return { ...result, pass: hops.length === 2 && permanent(hops[0].status) && hops[0].location === `${origin}/${row.url.match(/\/\/(\w+)\./)[1]}/` && hops[1].status === 200 };
  } catch (error) {
    return { ...row, hops: [], error: error.message, pass: false };
  }
});

function describe(hops) {
  return hops.map((hop) => `${hop.status}${hop.location ? ` → ${hop.location}` : ''}`).join(', ');
}

// ---------- report ----------

const cell = (value) => String(value ?? '').replace(/\|/g, '\\|').replace(/\n/g, ' ');
const csvCell = (value) => `"${String(value ?? '').replace(/"/g, '""')}"`;
const when = new Date().toISOString();

const md = [
  `# Live check · ${host}`,
  '',
  `Revision \`${revision}\` · ${when} · ${rows.length} sitemap URLs · ${checked.length} address variants`,
  '',
  failures.length ? `**${failures.length} failing rule${failures.length === 1 ? '' : 's'}**` : '**Every rule passes.**',
  '',
  ...(failures.length
    ? ['| URL | Rule | Expected | Actual |', '| --- | --- | --- | --- |', ...failures.map((f) => `| ${cell(f.url)} | ${cell(f.rule)} | ${cell(f.expected)} | ${cell(f.actual)} |`), '']
    : []),
  '## Address variants',
  '',
  '| URL | Expected | Chain | Result |',
  '| --- | --- | --- | --- |',
  ...checked.map((row) => `| ${cell(row.url)} | ${cell(row.expect)} | ${cell(describe(row.hops))} | ${row.pass ? 'pass' : '**fail**'} |`),
  '',
  '## Old domains (registrar redirects, reported only)',
  '',
  '| URL | Expected | Chain | Result |',
  '| --- | --- | --- | --- |',
  ...outside.map((row) => `| ${cell(row.url)} | ${cell(row.expect)} | ${cell(row.error ?? describe(row.hops))} | ${row.pass ? 'pass' : 'differs'} |`),
  '',
  '## Sitemap URLs',
  '',
  '| URL | Status | Canonical | Title | Description | H1 | Main text | Linked |',
  '| --- | --- | --- | --- | --- | --- | --- | --- |',
  ...rows.map(({ loc, response, page }) => {
    const path = new URL(loc).pathname;
    return `| ${cell(path)} | ${response.status} | ${page?.canonicals[0] === loc ? 'self' : cell(page?.canonicals[0])} | ${cell(page?.titles[0])} | ${page?.descriptions[0]?.length ?? 0} ch | ${page?.h1 ?? 0} | ${page?.mainText ?? 0} ch | ${path === '/' || inbound.has(path) ? 'yes' : 'no'} |`;
  }),
  '',
].join('\n');

const csv = [
  ['url', 'first status', 'location', 'final url', 'final status', 'mime', 'canonical', 'x-robots-tag', 'meta robots', 'title', 'description', 'h1', 'main text', 'inbound link'].join(','),
  ...rows.map(({ loc, response, page }) => {
    const path = new URL(loc).pathname;
    return [loc, response.status, response.location ?? '', response.location ?? loc, response.status, response.type, page?.canonicals.join(' ') ?? '', response.xRobots, page?.robots.join(' ') ?? '', page?.titles[0] ?? '', page?.descriptions[0] ?? '', page?.h1 ?? 0, page?.mainText ?? 0, path === '/' || inbound.has(path) ? 'yes' : 'no']
      .map(csvCell)
      .join(',');
  }),
  ...checked.map((row) => [row.url, row.hops[0]?.status, row.hops.map((hop) => hop.location).filter(Boolean).join(' '), row.hops.at(-1)?.url, row.hops.at(-1)?.status, row.hops.at(-1)?.type, '', row.hops.at(-1)?.xRobots, '', '', '', '', '', ''].map(csvCell).join(',')),
].join('\n');

await writeFile(`${report}.md`, md);
await writeFile(`${report}.csv`, `${csv}\n`);
if (process.env.GITHUB_STEP_SUMMARY) await appendFile(process.env.GITHUB_STEP_SUMMARY, md);

console.log(md.split('\n## ')[0]);
if (failures.length) process.exit(1);
