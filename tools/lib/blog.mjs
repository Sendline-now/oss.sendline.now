import { existsSync } from 'node:fs';
import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';

import { libraries } from '../../site.config.mjs';
import { parseDocument } from './docs.mjs';

// A post is blog/<slug>.md: a block of `key: value` lines between two `---` lines, then markdown with one H1. The
// slug is the file name, so the address of a post never depends on its title.
//
//   title        the page title; the H1 has to say the same
//   description  the meta description and the text on the cards, 50 to 200 characters
//   author       the GitHub username of who wrote it
//   date         YYYY-MM-DD, the day it was published
//   libraries    optional: the libraries it is about, separated by commas
//   image        optional: the picture a shared link shows, 1200 by 630, beside the post
//   thumb        optional: the same picture for the list on /blog/, 640 by 336

const fields = ['title', 'description', 'author', 'date', 'libraries', 'image', 'thumb'];

export const blogDescription = 'Notes on building the Sendline Scala 3 libraries: what was measured, what was changed, and what moving real code onto them taught.';

export const frontMatter = (source) => {
  const match = source.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n/);
  if (!match) return { meta: null, body: source };
  const meta = {};
  for (const line of match[1].split(/\r?\n/)) {
    if (!line.trim()) continue;
    const at = line.indexOf(':');
    if (at < 0) throw new Error(`front matter line without a colon: ${line}`);
    const key = line.slice(0, at).trim();
    const value = line.slice(at + 1).trim().replace(/^"(.*)"$/, '$1');
    meta[key] = value;
  }
  return { meta, body: source.slice(match[0].length) };
};

export const postDate = (date) =>
  new Date(`${date}T00:00:00Z`).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC' });

export const readPosts = async (dir = 'blog') => {
  if (!existsSync(dir)) return { posts: [], problems: [] };
  const problems = [];
  const posts = [];
  const known = new Set(libraries.map((lib) => lib.id));

  for (const name of (await readdir(dir)).filter((n) => n.endsWith('.md')).sort()) {
    const slug = name.slice(0, -3);
    const where = `blog/${name}`;
    const { meta, body } = frontMatter(await readFile(join(dir, name), 'utf8'));
    if (!meta) {
      problems.push(`${where}: no front matter`);
      continue;
    }
    for (const key of Object.keys(meta)) if (!fields.includes(key)) problems.push(`${where}: unknown field ${key}`);
    for (const key of ['title', 'description', 'author', 'date']) if (!meta[key]) problems.push(`${where}: no ${key}`);
    if (meta.author && !/^[a-z\d]+(-[a-z\d]+)*$/i.test(meta.author)) problems.push(`${where}: author ${meta.author} is not a GitHub username`);
    if (meta.date && !/^\d{4}-\d{2}-\d{2}$/.test(meta.date)) problems.push(`${where}: date ${meta.date} is not YYYY-MM-DD`);
    if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)) problems.push(`${where}: the file name is the address, so it has to be lowercase words joined by hyphens`);

    const ids = (meta.libraries ?? '').split(',').map((id) => id.trim()).filter(Boolean);
    for (const id of ids) if (!known.has(id)) problems.push(`${where}: no library called ${id}`);

    const doc = parseDocument(body);
    if (doc.title !== meta.title) problems.push(`${where}: the H1 "${doc.title}" is not the title "${meta.title}"`);

    posts.push({
      slug,
      file: where,
      title: meta.title,
      description: meta.description,
      author: meta.author,
      date: meta.date,
      image: meta.image,
      thumb: meta.thumb,
      libraries: ids.map((id) => libraries.find((lib) => lib.id === id)).filter(Boolean),
      titleHtml: doc.titleHtml,
      tokens: [...doc.intro, ...doc.sections.flatMap((s) => [...s.heading, ...s.tokens])],
    });
  }

  posts.sort((a, b) => (a.date === b.date ? a.slug.localeCompare(b.slug) : b.date.localeCompare(a.date)));
  return { posts, problems };
};
