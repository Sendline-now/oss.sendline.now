import { XMLParser } from 'fast-xml-parser';
import { parse } from 'node-html-parser';

// What a search engine reads from a page and from the sitemap, parsed rather than matched, and the rules every
// indexable page has to meet. tools/check-indexing.mjs applies them to site/ before a deploy, tools/live-check.mjs to
// the public responses after one.

export const readPage = (html) => {
  const root = parse(html);
  const all = (selector, attr) => root.querySelectorAll(selector).map((e) => (attr ? (e.getAttribute(attr) ?? '') : e.text.trim()));
  return {
    lang: root.querySelector('html')?.getAttribute('lang') ?? null,
    canonicals: all('link[rel="canonical"]', 'href'),
    robots: all('meta[name="robots"], meta[name="googlebot"], meta[name="bingbot"]', 'content'),
    titles: all('head title'),
    descriptions: all('meta[name="description"]', 'content'),
    ogUrl: all('meta[property="og:url"]', 'content'),
    ogTitle: all('meta[property="og:title"]', 'content'),
    ogDescription: all('meta[property="og:description"]', 'content'),
    h1: root.querySelectorAll('h1').length,
    mainText: (root.querySelector('main')?.text ?? '').replace(/\s+/g, ' ').trim().length,
    links: all('a[href]', 'href'),
    movedTo: html.match(/<meta http-equiv="refresh" content="0; url=([^"]+)"/)?.[1] ?? null,
  };
};

export const readSitemap = (xml) => {
  const doc = new XMLParser({ ignoreAttributes: false }).parse(xml, true);
  const urls = doc?.urlset?.url;
  if (!urls) throw new Error('no <urlset><url> in the sitemap');
  return (Array.isArray(urls) ? urls : [urls]).map((url) => String(url.loc));
};

export const sitemapLine = (robots) =>
  robots.split(/\r?\n/).map((line) => line.match(/^\s*sitemap\s*:\s*(\S+)/i)?.[1]).find(Boolean) ?? null;

export const disallowsAll = (robots) => robots.split(/\r?\n/).some((line) => /^\s*disallow\s*:\s*\/\s*$/i.test(line));

const MIN_DESCRIPTION = 50;
const MAX_DESCRIPTION = 200;
const MIN_MAIN_TEXT = 200;

// One failure is { rule, expected, actual }; an indexable page passes when the list is empty.
export const pageRules = (url, page) => {
  const failures = [];
  const expect = (rule, ok, expected, actual) => ok || failures.push({ rule, expected, actual: String(actual) });
  const [title] = page.titles;
  const [description] = page.descriptions;

  expect('lang', page.lang === 'en', 'lang="en"', page.lang);
  expect('one canonical', page.canonicals.length === 1, '1 <link rel="canonical">', page.canonicals.length);
  expect('self canonical', page.canonicals[0] === url, url, page.canonicals[0]);
  expect('og:url', page.ogUrl.length === 1 && page.ogUrl[0] === page.canonicals[0], page.canonicals[0], page.ogUrl.join(' | '));
  expect('indexable', !page.robots.some((value) => /noindex|none/i.test(value)), 'no noindex', page.robots.join(' | '));
  expect('one title', page.titles.length === 1 && Boolean(title), '1 non-empty <title>', page.titles.length);
  expect('og:title', page.ogTitle[0] === title, title, page.ogTitle[0]);
  expect('one description', page.descriptions.length === 1, '1 meta description', page.descriptions.length);
  expect(
    'description length',
    description?.length >= MIN_DESCRIPTION && description.length <= MAX_DESCRIPTION,
    `${MIN_DESCRIPTION}–${MAX_DESCRIPTION} characters`,
    description?.length ?? 0,
  );
  expect('og:description', page.ogDescription[0] === description, description, page.ogDescription[0]);
  expect('one h1', page.h1 === 1, 1, page.h1);
  expect('main text', page.mainText >= MIN_MAIN_TEXT, `at least ${MIN_MAIN_TEXT} characters in <main>`, page.mainText);
  return failures;
};

// Titles and descriptions have to tell each page apart.
export const duplicates = (pages, field) => {
  const seen = new Map();
  for (const [url, page] of pages) {
    const value = page[field][0];
    if (value) seen.set(value, [...(seen.get(value) ?? []), url]);
  }
  return [...seen].filter(([, urls]) => urls.length > 1);
};

// The routes reachable from / through plain <a href> links, given each route's links.
export const reachable = (start, linksOf, toRoute) => {
  const seen = new Set([start]);
  const queue = [start];
  while (queue.length) {
    const from = queue.shift();
    for (const href of linksOf(from) ?? []) {
      const route = toRoute(href, from);
      if (route && !seen.has(route)) {
        seen.add(route);
        queue.push(route);
      }
    }
  }
  return seen;
};

// An internal href as the route it names: absolute path, no query or fragment. Null for anything off-site.
export const internalRoute = (origin) => (href, from) => {
  if (!href || href.startsWith('#') || /^(mailto:|data:|javascript:)/.test(href)) return null;
  const url = new URL(href, `${origin}${from}`);
  return url.origin === origin ? url.pathname : null;
};
