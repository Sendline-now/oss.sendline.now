import { createHash } from 'node:crypto';
import { existsSync, statSync } from 'node:fs';
import { copyFile, cp, mkdir, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { dirname, join, posix } from 'node:path';

import * as pagefind from 'pagefind';

import { moved } from '../moved.mjs';
import { hub, libraries, runtimes, site } from '../site.config.mjs';
import { example, spec } from './lib/examples.mjs';
import { check } from './check.mjs';
import { checkIndexing } from './check-indexing.mjs';
import { dropBackLinks, headingsOf, idsOf, parseDocument, promote, render, renderInline, splitIntro, summary } from './lib/docs.mjs';
import { local, readFacts, sourceDir } from './lib/sources.mjs';
import { llmsText } from './lib/llms.mjs';
import { readPosts } from './lib/blog.mjs';
import { blogFeed, blogIndexPage, blogPostPage, hubPage, libraryPage, movedPage, notFoundPage } from './lib/templates.mjs';

const out = 'site';
const problems = [];

const write = async (path, content) => {
  await mkdir(dirname(join(out, path)), { recursive: true });
  await writeFile(join(out, path), content);
};

// ---------- plan: every page of every library, and where each heading ended up ----------

const plans = new Map();

for (const lib of libraries) {
  const dir = sourceDir(lib);
  const facts = await readFacts(lib);
  if (!local && /^v\d/.test(lib.ref) && lib.ref !== `v${facts.version}`) {
    problems.push(`${lib.id}: build.sbt says ${facts.version} at tag ${lib.ref}`);
  }

  const docs = new Map();
  const doc = async (file) => {
    if (!docs.has(file)) docs.set(file, parseDocument(await readFile(join(dir, file), 'utf8')));
    return docs.get(file);
  };

  const pages = lib.groups.flatMap((group) => group.pages);
  const locations = new Map();
  const files = new Set();

  for (const page of pages) {
    const d = await doc(page.file);
    files.add(page.file);
    const section = (title) => {
      const found = d.sections.find((s) => s.title === title);
      if (!found) throw new Error(`${lib.id}: ${page.file} has no section "${title}"; its sections are ${d.sections.map((s) => s.title).join(', ')}`);
      return found;
    };

    if (page.sections) {
      const intro = page.sections.includes('') ? splitIntro(d.intro) : null;
      // What stands before the Quick start section is the overview's introduction to the library.
      const named = page.sections.filter(Boolean);
      const glance = intro ? named.slice(0, named.indexOf('Quick start')).map(section) : [];
      const parts = named.slice(glance.length).map(section);
      if (glance.length) {
        intro.heading = { id: glance[0].id, text: glance[0].title };
        intro.tokens.push(...glance.flatMap((s, index) => (index ? [...s.heading, ...s.tokens] : s.tokens)));
      }
      Object.assign(page, {
        label: page.title,
        intro,
        // The overview renders its own Quick start heading above the runtime-specific downloads.
        tokens: parts.flatMap((s, index) => intro && index === 0 ? s.tokens : [...s.heading, ...s.tokens]),
        quickStart: intro && parts[0]?.id,
        ids: [...(intro?.heading ? [intro.heading.id] : []), ...(intro ? idsOf(intro.tokens) : []), ...parts.map((s) => s.id), ...parts.flatMap((s) => idsOf(s.tokens))],
      });
    } else if (page.section) {
      const s = section(page.section);
      const tokens = [...promote(s.tokens), ...(page.also ?? []).map(section).flatMap((other) => [...other.heading, ...other.tokens])];
      Object.assign(page, { label: page.title ?? s.title, titleHtml: s.titleHtml, topId: s.id, tokens, ids: idsOf(tokens) });
    } else {
      const tokens = [...dropBackLinks(d.intro), ...d.sections.flatMap((s) => [...s.heading, ...s.tokens])];
      Object.assign(page, { label: page.title ?? d.title, titleHtml: d.titleHtml, topId: d.id, tokens, ids: idsOf(tokens) });
      locations.set(page.file, { slug: page.slug, id: null });
    }

    page.titleHtml ??= page.label;
    if (page.topId) locations.set(`${page.file}#${page.topId}`, { slug: page.slug, id: null });
    for (const id of page.ids) locations.set(`${page.file}#${id}`, { slug: page.slug, id });
  }

  // A guide the library added and this site does not know would only show as a link to GitHub.
  for (const name of await readdir(join(dir, 'docs'))) {
    if (name.endsWith('.md') && !files.has(`docs/${name}`)) problems.push(`${lib.id}: docs/${name} has no page in site.config.mjs`);
  }

  if (!locations.has('README.md')) locations.set('README.md', { slug: '', id: null });
  plans.set(lib.id, { lib, dir, facts, docs, pages, locations, files, assets: new Set() });
}

// ---------- links: a link in a library's markdown, resolved to wherever its target is published ----------

const resolver = (plan, file, slug) => {
  const link = (target, path, id) => {
    const at = target.locations.get(id ? `${path}#${id}` : path);
    if (at) {
      if (target === plan && at.slug === slug && at.id) return `#${at.id}`;
      return `/${target.lib.id}/${at.slug ? `${at.slug}/` : ''}${at.id ? `#${at.id}` : ''}`;
    }
    const alias = path === 'README.md' && id && target.lib.aliases[id];
    return alias ? resolver(target, 'README.md', null)(alias) : null;
  };

  return (href, { asset = false } = {}) => {
    if (!href || /^(mailto|tel|data):/i.test(href)) return href;

    // A link to one of the libraries' own repositories or READMEs on GitHub lands on its page here instead.
    const github = href.match(/^https?:\/\/github\.com\/sendline-now\/([\w.-]+?)(?:\/blob\/[^/#?]+\/([^#?]+))?\/?(?:#(.*))?$/i);
    if (github && plans.has(github[1].toLowerCase())) {
      return link(plans.get(github[1].toLowerCase()), github[2] ?? 'README.md', github[3] ? decodeURIComponent(github[3]) : null) ?? href;
    }
    if (/^[a-z][a-z\d+.-]*:/i.test(href) || href.startsWith('//')) return href;

    const hashAt = href.indexOf('#');
    const pathPart = hashAt < 0 ? href : href.slice(0, hashAt);
    const hash = hashAt < 0 ? null : href.slice(hashAt + 1);
    const id = hash ? decodeURIComponent(hash) : null;

    if (!pathPart) {
      const resolved = link(plan, file, id);
      if (!resolved) problems.push(`${plan.lib.id}/${file}: no heading #${id}`);
      return resolved ?? href;
    }

    const path = posix.normalize(posix.join(posix.dirname(file), decodeURI(pathPart))).replace(/^\.\//, '');
    if (asset) {
      plan.assets.add(path);
      return `/${plan.lib.id}/media/${encodeURI(path)}`;
    }
    if (plan.files.has(path)) {
      const resolved = link(plan, path, id);
      if (!resolved) problems.push(`${plan.lib.id}/${file}: ${path} has no heading #${id}`);
      return resolved ?? href;
    }

    const full = join(plan.dir, path);
    if (!existsSync(full)) problems.push(`${plan.lib.id}/${file}: links to ${path}, which is not in the repository`);
    const kind = existsSync(full) && statSync(full).isDirectory() ? 'tree' : 'blob';
    return `https://github.com/${plan.lib.repo}/${kind}/${plan.facts.ref}/${path}${hash ? `#${hash}` : ''}`;
  };
};

// An address in moved.mjs or `legacy`, checked against the pages this build writes.
const published = (plan, target, old) => {
  const [slug, id] = target.split('#');
  const page = plan.pages.find((p) => `${p.slug ? `${p.slug}/` : ''}` === slug);
  const known = page && (!id || page.ids.includes(id) || page.topId === id || (!page.slug && id === 'install'));
  if (!known) problems.push(`${plan.lib.id}: old anchor #${old} points at ${target}, which does not exist`);
  return `/${plan.lib.id}/${target}`;
};

// The old single-page sites and GitHub-style README anchors both arrive at /<id>/#anchor. Anything that is not on the
// overview is sent on to the page that has it.
const legacyMap = (plan, overview) => {
  const here = new Set(overview.ids);
  const map = {};
  const readme = plan.docs.get('README.md');
  const ids = readme ? [...readme.sections.map((s) => s.id), ...readme.sections.flatMap((s) => idsOf(s.tokens))] : [];
  const fromOverview = resolver(plan, 'README.md', '');

  for (const id of ids) {
    if (here.has(id)) continue;
    const to = fromOverview(`#${id}`);
    if (to && !to.startsWith('#')) map[id] = to;
  }

  for (const [old, target] of [...Object.values((moved[plan.lib.id] ?? {})).flatMap(Object.entries), ...Object.entries(plan.lib.legacy)]) {
    const to = published(plan, target, old);
    if (old && !here.has(old)) map[old] = to;
  }

  return map;
};

// The anchors a page lost when its README section became a guide.
const lostAnchors = (plan, page) => {
  const lost = Object.entries((moved[plan.lib.id] ?? {})[page.slug] ?? {}).filter(([old, target]) => target !== `${page.slug}/` && !page.ids.includes(old));
  return Object.fromEntries(lost.map(([old, target]) => [old, published(plan, target, old)]));
};

// A page's meta description: its own from site.config.mjs if it has one, otherwise its opening prose, named after its
// library when the prose does not name it, so the same contributing text in two repositories reads as two pages.
const describe = (lib, page) => {
  if (!page.slug) return lib.description;
  if (page.description) return page.description;
  const text = summary(page.tokens);
  return text.includes(lib.id) ? text : `${lib.id}: ${summary(page.tokens, 160 - lib.id.length - 2)}`;
};

// ---------- blog: posts in blog/, with their pictures beside them ----------

const blog = await readPosts();
problems.push(...blog.problems);
const postAssets = new Set();

const blogResolver = (post) => (href, { asset = false } = {}) => {
  if (!href || /^(mailto|tel|data):/i.test(href) || href.startsWith('#')) return href;
  if (href.startsWith(`${site.url}/`)) return href.slice(site.url.length);
  if (/^[a-z][a-z\d+.-]*:/i.test(href) || href.startsWith('/')) return href;
  const path = posix.normalize(decodeURI(href)).replace(/^\.\//, '');
  if (asset) {
    postAssets.add(path);
    return `/blog/media/${encodeURI(path)}`;
  }
  problems.push(`${post.file}: links to ${href}; link to a page by its address on this site`);
  return href;
};

// ---------- write ----------

await rm(out, { recursive: true, force: true });
await mkdir(out, { recursive: true });

await cp('theme', join(out, 'assets'), { recursive: true });
await mkdir(join(out, 'assets/vendor'), { recursive: true });
await copyFile('node_modules/mermaid/dist/mermaid.min.js', join(out, 'assets/vendor/mermaid.min.js'));

const hash = async (path) => createHash('sha256').update(await readFile(path)).digest('hex').slice(0, 10);
const script = (await readFile('theme/site.js', 'utf8')).replace('./dependencies.js', `./dependencies.js?v=${await hash('theme/dependencies.js')}`);
await write('assets/site.js', script);
const assets = { css: await hash('theme/site.css'), js: await hash(join(out, 'assets/site.js')) };

await mkdir(join(out, 'brand'), { recursive: true });
await cp('brand/sendline', join(out, 'brand/sendline'), { recursive: true });

const urls = ['/'];

for (const plan of plans.values()) {
  const { lib, facts, pages } = plan;
  for (const file of [`${lib.id}-favicon.svg`, `${lib.id}-social.png`, `${lib.id}-mark.svg`]) {
    await copyFile(join('brand', lib.id, file), join(out, 'brand', file));
  }

  for (const page of pages) {
    const env = { resolve: resolver(plan, page.file, page.slug), mermaid: false };
    let overview = null;
    if (page.intro) {
      overview = {
        tagline: page.intro.tagline ? renderInline(page.intro.tagline, env) : null,
        glance: page.intro.tokens.length ? render(page.intro.tokens, env) : '',
        heading: page.intro.heading ?? { id: 'at-a-glance', text: 'At a glance' },
      };
    }
    const toc = headingsOf(page.tokens, 'h2');
    if (overview && page.quickStart !== 'quick-start') throw new Error(`${lib.id}: missing Quick start`);
    const html = render(page.tokens, env);
    const legacy = page.slug === '' ? legacyMap(plan, page) : lostAnchors(plan, page);

    const path = `/${lib.id}/${page.slug ? `${page.slug}/` : ''}`;
    urls.push(path);
    page.meta = describe(lib, page);
    await write(`${path}index.html`, libraryPage({ lib, facts, page, pages, html, toc, overview, description: page.meta, assets, legacy, mermaid: env.mermaid, posts: blog.posts }));
  }

  // A page that is gone stays as a redirect, out of the sitemap and the search index.
  for (const [slug, anchors] of Object.entries((moved[lib.id] ?? {}))) {
    if (pages.some((page) => page.slug === slug)) continue;
    const { '': to, ...rest } = Object.fromEntries(Object.entries(anchors).map(([old, target]) => [old, published(plan, target, old)]));
    if (to) await write(`/${lib.id}/${slug}/index.html`, movedPage({ lib, to, anchors: rest }));
    else problems.push(`${lib.id}: ${slug}/ is gone and moved.mjs does not say where its address leads`);
  }

  for (const asset of plan.assets) {
    const from = join(plan.dir, asset);
    if (!existsSync(from)) {
      problems.push(`${lib.id}: image ${asset} is not in the repository`);
      continue;
    }
    await mkdir(dirname(join(out, lib.id, 'media', asset)), { recursive: true });
    await copyFile(from, join(out, lib.id, 'media', asset));
  }

  console.log(`${lib.id} ${facts.version} from ${facts.builtFrom}: ${pages.length} pages`);
}

const all = [...plans.values()];
for (const selection of [hub.demo.map((id) => plans.get(id)), ...all.map((plan) => [plan])]) {
  for (const runtime of runtimes.filter(({ id }) => selection.every(({ facts }) => facts.runtimes[id]))) {
    const { name, source } = example(selection.map(spec), runtime);
    await write(`examples/${name}`, source);
  }
}
for (const post of blog.posts) {
  const env = { resolve: blogResolver(post), mermaid: false };
  if (post.image) postAssets.add(post.image);
  if (post.thumb) postAssets.add(post.thumb);
  post.html = render(post.tokens, env);
  const path = `/blog/${post.slug}/`;
  urls.push(path);
  await write(`${path}index.html`, blogPostPage({ post, html: post.html, toc: headingsOf(post.tokens, 'h2'), assets, mermaid: env.mermaid }));
}
for (const asset of postAssets) {
  if (!existsSync(join('blog', asset))) {
    problems.push(`blog: image ${asset} is not in blog/`);
    continue;
  }
  await mkdir(dirname(join(out, 'blog/media', asset)), { recursive: true });
  await copyFile(join('blog', asset), join(out, 'blog/media', asset));
}
if (blog.posts.length) {
  urls.push('/blog/');
  await write('blog/index.html', blogIndexPage({ posts: blog.posts, assets }));
  await write('blog/feed.xml', blogFeed({ posts: blog.posts, render: (post) => post.html }));
}
console.log(`blog: ${blog.posts.length} post${blog.posts.length === 1 ? '' : 's'}`);

await write('index.html', hubPage({ all, assets, posts: blog.posts }));
await write('404.html', notFoundPage({ assets }));
await write('robots.txt', `User-agent: *\nAllow: /\n\nSitemap: ${site.url}/sitemap.xml\n`);
await write('llms.txt', llmsText({ site, runtimes, plans: all, posts: blog.posts }));
await write('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map((url) => `  <url><loc>${site.url}${url}</loc></url>`).join('\n')}
</urlset>
`);

// ---------- search ----------

const { index } = await pagefind.createIndex({});
await index.addDirectory({ path: out });
const { errors } = await index.writeFiles({ outputPath: join(out, 'pagefind') });
problems.push(...(errors ?? []));
await pagefind.close();

// ---------- check ----------

problems.push(...(await check(out)));
problems.push(...(await checkIndexing(out)));

if (problems.length) {
  console.error(`\n${problems.length} problem${problems.length === 1 ? '' : 's'}:\n${problems.map((p) => `  ${p}`).join('\n')}`);
  process.exit(1);
}
console.log(`site/ written: ${urls.length} pages, every internal link resolves and every page passes the indexing rules`);
