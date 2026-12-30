import { dependencies, installation } from '../../theme/dependencies.js';
import { blogDescription } from './blog.mjs';
import { spec } from './examples.mjs';

// /llms.txt (https://llmstxt.org): the site as one Markdown file for a language model that is asked about a library,
// with what to add to the build and every page under its own description. Versions come from the same facts as the
// pages, so it cannot name an old one.

const line = (text) => text.replace(/\s+/g, ' ').trim();

const jdk = (lib) => [`JDK ${lib.jdk.base} or newer`, ...lib.jdk.notes.map(([runtime, version]) => `${version} on ${runtime}`)].join(', ');

const list = (items) => `${items.slice(0, -1).join(', ')} or ${items.at(-1)}`;

const section = ({ site, runtimes }) => ({ lib, facts, pages }) => {
  const url = (page) => `${site.url}/${lib.id}/${page.slug ? `${page.slug}/` : ''}`;
  const { modules, imports } = installation([spec({ lib, facts })], runtimes[0]);
  return `## ${lib.id}

${line(lib.description)} Version ${facts.version}. Scala ${facts.scala} or newer, ${jdk(lib)}.
Source: https://github.com/${lib.repo}

\`\`\`scala
${dependencies(modules, 'sbt')}

${imports}
\`\`\`

${pages.map((page) => `- [${line(page.label)}](${url(page)}): ${line(page.meta)}`).join('\n')}
`;
};

const blog = ({ site, posts }) => !posts.length ? '' : `
## Blog

- [All posts](${site.url}/blog/): ${blogDescription}
${posts.map((post) => `- [${line(post.title)}](${site.url}/blog/${post.slug}/): ${line(post.description)}`).join('\n')}
`;

export const llmsText = ({ site, runtimes, plans, posts = [] }) => `# ${site.title}

> ${site.description}

Every library is Scala 3 only and runs on ${list(runtimes.map(({ label }) => label))}. You add the module of one runtime. The
snippets below use ${runtimes[0].label}: for another runtime, change the \`-${runtimes[0].id}\` suffix to ${list(runtimes.slice(1).map(({ id }) => `\`-${id}\``))}, and the import
as the library's overview page shows.

${plans.map(section({ site, runtimes })).join('\n')}${blog({ site, posts })}`;

// Every page of the site but the home page, listed once.
export const llmsLinks = (text) => [...text.matchAll(/^- \[[^\]]+\]\((\S+)\): \S/gm)].map(([, url]) => url);
