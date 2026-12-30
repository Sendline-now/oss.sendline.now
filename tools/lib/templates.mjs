import { hub, libraries, runtimes, runtimesOf, site } from '../../site.config.mjs';
import { builder, install, orMissing, runtimePicker, sample, starter, variants } from './widgets.mjs';
import { codeBlock, esc } from './docs.mjs';
import { integrations } from './examples.mjs';
import { marks, patch, rim } from './marks.mjs';
import { blogDescription, postDate } from './blog.mjs';

const wordmark = (id) => id.replace(/4s$/, '<b>4s</b>');
const pageUrl = (lib, slug) => `/${lib.id}/${slug ? `${slug}/` : ''}`;

// ---------- marks ----------

// The symbols take --m-patch, --m-ink and --m-rim from the element that uses them and fall back to the colours in
// brand/, so a mark with no overrides is the same mark the libraries' READMEs show.
const paths = (list) => list.map((d) => `<path d="${d}"/>`).join('');

const symbols = () => {
  const stroke = (ink, width) =>
    `fill:none;stroke:var(--m-ink,${ink});stroke-width:${width};stroke-linecap:round;stroke-linejoin:round`;
  const library = Object.entries(marks).map(([id, mark]) => `
    <symbol id="m-${id}" viewBox="0 0 120 120"><path style="fill:var(--m-patch,${mark.colour})" d="${patch}"/><path style="fill:none;stroke:var(--m-ink,${mark.ink});stroke-width:4;opacity:var(--m-rim,.85)" d="${rim}"/><g style="${stroke(mark.ink, 10)}">${paths(mark.glyph)}</g></symbol>
    <symbol id="m-${id}-small" viewBox="0 0 120 120"><path style="fill:var(--m-patch,${mark.colour})" d="${patch}"/><g style="${stroke(mark.ink, mark.smallStroke)}">${paths(mark.small)}</g></symbol>`);

  return `<svg width="0" height="0" style="position:absolute" aria-hidden="true">
  <defs>
${library.join('')}
    <symbol id="i-github" viewBox="0 0 16 16"><path fill="currentColor" d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0016 8c0-4.42-3.58-8-8-8z"/></symbol>
    <mask id="octocat"><path fill="#fff" d="M0 0h120v120H0z"/><path fill="#000" transform="translate(24.8 26.56) scale(4.4)" d="M6.02 15.21c0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2V20H6.01Z"/></mask>
    <symbol id="i-star" viewBox="0 0 120 120"><path fill="currentColor" stroke="currentColor" stroke-width="8" stroke-linejoin="round" mask="url(#octocat)" d="M60.0 8.0L79.7 36.8L113.3 46.7L92.0 74.4L92.9 109.3L60.0 97.6L27.1 109.3L28.0 74.4L6.7 46.7L40.3 36.8Z"/></symbol>
    <symbol id="i-theme" viewBox="0 0 24 24"><g fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="12" cy="12" r="4.2"/><path d="M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.3 5.3l1.5 1.5M17.2 17.2l1.5 1.5M5.3 18.7l1.5-1.5M17.2 6.8l1.5-1.5"/></g></symbol>
    <symbol id="i-search" viewBox="0 0 24 24"><g fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5 21 21"/></g></symbol>
  </defs>
</svg>`;
};

const mark = (id, { small = false, size = null, style = '', className = 'mark' } = {}) =>
  `<svg class="${className}"${size ? ` width="${size}" height="${size}"` : ''}${style ? ` style="${style}"` : ''} aria-hidden="true"><use href="#m-${id}${small ? '-small' : ''}"/></svg>`;

const starIcon = '<svg aria-hidden="true"><use href="#i-star"/></svg>';

// ---------- frame ----------

const head = ({ title, description, path, lib, assets, extra = '', type = 'website', image = null }) => `<!DOCTYPE html>
<html lang="en"${lib ? ` data-lib="${lib.id}"` : ''}>
<head>
  <meta charset="UTF-8"/>
  <meta name="viewport" content="width=device-width, initial-scale=1"/>
  <title>${esc(title)}</title>
  <meta name="description" content="${esc(description)}"/>
  <link rel="canonical" href="${site.url}${path}"/>
  <meta name="theme-color" content="#f6f7f9" media="(prefers-color-scheme: light)"/>
  <meta name="theme-color" content="#11151a" media="(prefers-color-scheme: dark)"/>
${lib ? `  <link rel="icon" href="/brand/${lib.id}-favicon.svg" type="image/svg+xml"/>` : `  <link rel="icon" href="/brand/sendline/favicon.ico" sizes="16x16 32x32 48x48"/>
  <link rel="icon" href="/brand/sendline/favicon-32.png" type="image/png" sizes="32x32"/>`}
  <link rel="apple-touch-icon" href="/brand/sendline/apple-touch-icon-180.png"/>
  <meta property="og:type" content="${type}"/>
  <meta property="og:site_name" content="${esc(site.title)}"/>
  <meta property="og:title" content="${esc(title)}"/>
  <meta property="og:description" content="${esc(description)}"/>
  <meta property="og:url" content="${site.url}${path}"/>${image ? `
  <meta property="og:image" content="${site.url}${image}"/>
  <meta property="og:image:width" content="1200"/>
  <meta property="og:image:height" content="630"/>` : lib ? `
  <meta property="og:image" content="${site.url}/brand/${lib.id}-social.png"/>
  <meta property="og:image:width" content="1280"/>
  <meta property="og:image:height" content="640"/>` : `
  <meta property="og:image" content="${site.url}/brand/sendline/og-image-1200x630.png"/>
  <meta property="og:image:width" content="1200"/>
  <meta property="og:image:height" content="630"/>`}
  <meta name="twitter:card" content="summary_large_image"/>
  <script>try { const t = localStorage.getItem('theme'); if (t) document.documentElement.dataset.theme = t } catch {}</script>${extra}
  <link rel="preload" href="/assets/fonts/ibm-plex-sans-latin-400-normal.woff2" as="font" type="font/woff2" crossorigin/>
  <link rel="preload" href="/assets/fonts/ibm-plex-sans-condensed-latin-700-normal.woff2" as="font" type="font/woff2" crossorigin/>
  <link rel="stylesheet" href="/assets/site.css?v=${assets.css}"/>
</head>`;

const topbar = (lib, current = null) => `
<header class="topbar">
  <div class="topbar-inner">${lib ? `
    <button class="icon-btn menu-btn" type="button" data-nav-toggle aria-label="Open navigation" aria-expanded="false">
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>
    </button>` : ''}
    <a class="brand" href="/" aria-label="sendline oss, home"><img class="lockup art-dark" src="/brand/sendline/lockup-horizontal-full-dark-512.svg" width="179" height="56" alt=""/><img class="lockup art-light" src="/brand/sendline/lockup-horizontal-full-light-512.svg" width="179" height="56" alt=""/><span class="brand-sub">oss</span></a>
    <nav class="libs" aria-label="Libraries">
      ${libraries.map((l) => `<a href="/${l.id}/" data-lib="${l.id}" title="${l.id}" aria-label="${l.id}"${l.id === lib?.id ? ' aria-current="page"' : ''}>${mark(l.id, { small: true, size: 16 })}<span>${l.id.slice(0, -2)}<span class="shared">4s</span></span></a>`).join('\n      ')}
    </nav>
    <div class="topbar-tools">
      <a class="top-link" href="/blog/"${current === 'blog' ? ' aria-current="page"' : ''}>Blog</a>
      <button class="icon-btn" type="button" data-search-open aria-label="Search ${lib ? lib.id : 'all docs'}" title="Search ${lib ? lib.id : 'all docs'} (/)"><svg aria-hidden="true"><use href="#i-search"/></svg></button>
      <a class="icon-btn" href="https://github.com/${lib ? lib.repo : site.org}" aria-label="${lib ? lib.id : 'Sendline'} on GitHub"><svg aria-hidden="true"><use href="#i-github"/></svg></a>
      <button class="icon-btn" type="button" data-theme-toggle aria-label="Switch light or dark theme"><svg aria-hidden="true"><use href="#i-theme"/></svg></button>
    </div>
  </div>
</header>`;

const searchDialog = (lib) => `
<dialog class="search-dialog" data-search${lib ? ` data-lib="${lib.id}"` : ''} aria-label="Search">
  <form class="search-box" method="dialog" data-search-form>
    <svg width="18" height="18" aria-hidden="true"><use href="#i-search"/></svg>
    <input type="search" placeholder="Search ${lib ? lib.id : 'all libraries'}" aria-label="Search" autocomplete="off" spellcheck="false" data-search-input/>${lib ? `
    <label class="search-scope"><input type="checkbox" data-search-all/> all libraries</label>` : ''}
    <button class="search-close" type="button" data-search-close aria-label="Close search">Esc</button>
  </form>
  <ol class="search-results" data-search-results></ol>
  <button class="search-more" type="button" data-search-more hidden>Show more</button>
  <p class="search-status" data-search-status aria-live="polite"></p>
</dialog>`;

const footer = (lib, facts) => `
<footer class="footer">
  <div class="footer-inner">
    <div class="footer-brand">
      <a class="brand" href="/" aria-label="sendline oss, home"><img class="lockup art-dark" src="/brand/sendline/lockup-horizontal-full-dark-512.svg" width="179" height="56" alt=""/><img class="lockup art-light" src="/brand/sendline/lockup-horizontal-full-light-512.svg" width="179" height="56" alt=""/><span class="brand-sub">oss</span></a>
      <p>Effect-agnostic Scala 3 libraries</p>
    </div>
    <ul class="footer-links">
      <li><a href="https://github.com/${site.org}">GitHub</a></li>
      <li><a href="https://central.sonatype.com/namespace/now.sendline">Maven Central</a></li>
      ${lib ? `<li><a href="https://github.com/${lib.repo}/security/policy">Security policy</a></li>` : ''}
      <li><a href="https://sendline.now">sendline.now ↗</a></li>
    </ul>
    <div class="footer-legal">
      <span>© Sendline · code under Apache 2.0</span>
      <span class="mono">${facts ? `built from ${esc(lib.repo)} at ${esc(facts.builtFrom)}` : 'built from each library’s docs on GitHub'}</span>
    </div>
  </div>
</footer>`;

const tail = (lib, assets) => `${searchDialog(lib)}
<script type="module" src="/assets/site.js?v=${assets.js}"></script>${site.analytics ? `
<script type="module" src="https://static.cloudflareinsights.com/beacon.min.js" data-cf-beacon='${JSON.stringify({ token: site.analytics })}'></script>` : ''}
</body>
</html>
`;

// ---------- library pages ----------

// A page can list a few of its sections under its own link, where a reader looks for a feature by name.
const navLink = (href, label, { current = false, external = false, sub = null } = {}) =>
  `<li><a${external ? ' class="ext"' : ''} href="${href}"${current ? ' aria-current="page"' : ''}>${label}</a>${sub?.length ? `<ul class="sub">${sub.map(([to, text]) => `<li><a href="${to}">${esc(text)}</a></li>`).join('')}</ul>` : ''}</li>`;

const sidebar = (lib, facts, current) => {
  const extra = {
    Reference: [navLink(`https://javadoc.io/doc/${facts.organization}/${lib.javadoc}/${facts.version}`, 'API docs', { external: true })],
    Project: [
      navLink(`https://github.com/${lib.repo}`, 'GitHub', { external: true }),
      navLink(`https://central.sonatype.com/search?q=g:${facts.organization}%20${lib.id}`, 'Maven Central', { external: true }),
    ],
  };
  const groups = lib.groups.map((group) => `
    <div class="nav-group">
      <h4>${group.title}</h4>
      <ul>
        ${[
          ...(group.title === 'Project' ? extra.Project : []),
          ...group.pages.map((page) => navLink(pageUrl(lib, page.slug), esc(page.label), { current: page === current, sub: page.sub?.map(([label, id]) => [`${pageUrl(lib, page.slug)}#${id}`, label]) })),
          ...(group.title === 'Reference' ? extra.Reference : []),
        ].join('\n        ')}
      </ul>
    </div>`);

  return `
  <aside class="sidebar" aria-label="${lib.id} documentation">
    <nav class="mobile-libs" aria-label="Libraries">
      ${libraries.map((l) => `<a href="/${l.id}/" data-lib="${l.id}"${l.id === lib.id ? ' aria-current="page"' : ''}>${mark(l.id, { small: true })}${l.id}</a>`).join('\n      ')}
      <a class="mobile-blog" href="/blog/">Blog</a>
    </nav>

    <a class="side-lib" href="/${lib.id}/">
      ${mark(lib.id)}
      <span class="wordmark">${wordmark(lib.id)}</span>
    </a>

    <div class="version"><span>v${esc(facts.version)}</span><span class="tag">latest</span></div>
${groups.join('')}
  </aside>`;
};

// A library with no release to move from has only its compatibility promises to show.
const upgrading = (lib) => {
  const page = lib.groups.flatMap((group) => group.pages).find((p) => /migration/i.test(p.title ?? ''));
  return page ? { slug: page.slug, label: 'Migrate' } : { slug: 'compatibility', label: 'Compatibility' };
};

const shortcuts = (lib) => `
    <nav class="shortcuts" aria-label="Get started">
      <a href="#install">Install ↓</a>
      <a href="#quick-start">Quick start ↓</a>
      <a href="/${lib.id}/how-it-compares/">Compare →</a>
      <a href="/${lib.id}/${upgrading(lib).slug}/">${upgrading(lib).label} →</a>
    </nav>`;

const heading = (id, text) => `<h2 id="${id}">${text} <a class="anchor" href="#${id}" aria-label="Link to this section"></a></h2>`;

const jdk = (lib) => `${lib.jdk.base}+`;
const jdkNotes = (lib) => lib.jdk.notes.map(([module, version]) => `${module} ${version}`).join(' · ');

const overviewHead = (lib, facts, overview) => `
    <section class="plate" aria-label="${lib.id}">
      <h1 class="wordmark">${wordmark(lib.id)}</h1>
      <div class="plate-what">${esc(lib.what)}</div>
      ${mark(lib.id)}
    </section>

    ${shortcuts(lib)}
    ${overview.tagline ? `<p class="tagline">${overview.tagline}</p>` : ''}

    <ul class="chips lib-meta">
      <li class="chip">latest <strong>${esc(facts.version)}</strong></li>
      <li class="chip">Scala <strong>${esc(facts.scala)}</strong></li>
      <li class="chip">JDK <strong>${jdk(lib)}</strong></li>
      ${lib.chips(facts.all).map(([label, value]) => `<li class="chip">${esc(label)} <strong>${esc(value)}</strong></li>`).join('\n      ')}
    </ul>

    <section class="quick-path">
      ${runtimePicker(runtimesOf(lib))}
      ${heading('install', 'Install')}
      ${install(lib, facts)}
      <p class="install-note">Your runtime selection applies to every library. ${lib.installNote}</p>
      ${heading('quick-start', 'Quick start')}
      ${starter([{ lib, facts }])}
    </section>
${overview.glance ? `\n    ${heading(overview.heading.id, esc(overview.heading.text))}\n    <div class="prose">\n${overview.glance}    </div>` : ''}`;

const whereNext = (lib, pages) => `
    ${heading('where-next', 'Where next')}
    <div class="next-cards">
      ${lib.next.map((slug) => pages.find((page) => page.slug === slug)).map((page) => `<a class="next-card" href="${pageUrl(lib, page.slug)}"><b>${esc(page.label)}</b><span>${esc(page.blurb ?? '')}</span></a>`).join('\n      ')}
    </div>`;

// What an address that moved answers with. Its anchors went to different pages, so the script reads the fragment first.
export const movedPage = ({ lib, to, anchors }) => `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8"/>
  <title>Moved · ${lib.id} · ${site.title}</title>
  <link rel="canonical" href="${site.url}${to.split('#')[0]}"/>
  <script>location.replace(${JSON.stringify(anchors)}[decodeURIComponent(location.hash.slice(1))] ?? ${JSON.stringify(to)})</script>
  <noscript><meta http-equiv="refresh" content="0; url=${to}"/></noscript>
</head>
<body><p>This page moved to <a href="${to}">${new URL(site.url).host}${to}</a>.</p></body>
</html>
`;

const pager = (lib, prev, next) => !prev && !next ? '' : `
    <nav class="pager" aria-label="Pages">
      ${prev ? `<a class="prev" href="${pageUrl(lib, prev.slug)}"><small>Previous</small><b>← ${esc(prev.label)}</b></a>` : ''}
      ${next ? `<a class="next" href="${pageUrl(lib, next.slug)}"><small>Next</small><b>${esc(next.label)} →</b></a>` : ''}
    </nav>`;

export const libraryPage = ({ lib, facts, page, pages, html, toc, overview, description, assets, legacy, mermaid, posts = [] }) => {
  const index = pages.indexOf(page);
  const path = pageUrl(lib, page.slug);
  const title = page.slug ? `${page.label} · ${lib.id}` : `${lib.id} — ${lib.what}`;
  const redirect = legacy && Object.keys(legacy).length
    ? `\n  <script>(() => { const to = ${JSON.stringify(legacy)}[decodeURIComponent(location.hash.slice(1))]; if (to) location.replace(to) })()</script>`
    : '';
  const fullToc = overview
    ? [{ id: 'install', text: 'Install' }, { id: 'quick-start', text: 'Quick start' }, ...(overview.glance ? [overview.heading] : []),
      { id: 'cats-example', text: 'Walkthrough · cats-effect' }, ...toc, { id: 'where-next', text: 'Where next' }]
    : toc;

  const sections = fullToc.map((entry) => `<li><a href="#${esc(entry.id)}">${esc(entry.text)}</a></li>`).join('');
  return `${head({ title: `${title} · ${site.title}`, description, path, lib, assets, extra: redirect })}
<body${mermaid ? ' data-mermaid' : ''}>
${symbols()}
${topbar(lib)}

<div class="shell">
${sidebar(lib, facts, page)}

  <main class="content" data-pagefind-body data-pagefind-filter="lib:${lib.id}" data-pagefind-meta="title:${esc(page.slug ? `${lib.id} · ${page.label}` : lib.id)}">

    ${sections ? `<details class="page-sections" data-pagefind-ignore>
      <summary>On this page</summary>
      <ul>${sections}</ul>
    </details>` : ''}
    <div class="crumbs"><a href="/">open source</a> / <a href="/${lib.id}/">${lib.id}</a> / ${esc(page.label.toLowerCase())}</div>
${overview ? overviewHead(lib, facts, overview) : `
    <h1 class="doc-title" id="${esc(page.topId ?? 'top')}">${page.titleHtml}</h1>`}

    <div class="prose">
${overview ? heading('cats-example', 'Walkthrough · cats-effect') : ''}
${html}
    </div>
${overview ? whereNext(lib, pages) : ''}
${pager(lib, pages[index - 1], pages[index + 1])}

    <div class="page-foot" data-pagefind-ignore>
      <span>built from ${esc(page.file)} at ${esc(facts.builtFrom)}</span>
      <a href="https://github.com/${lib.repo}/edit/main/${page.file}">edit this page on GitHub</a>
    </div>

  </main>

  <aside class="toc" aria-label="On this page">${fullToc.length ? `
    <h4>On this page</h4>
    <ul>
      ${sections}
    </ul>` : ''}
    <div class="toc-extra">
      <a class="star" href="https://github.com/${lib.repo}">${starIcon}Star on GitHub ↗</a>
      ${pages.some((p) => p.slug === 'changelog') ? `<a href="/${lib.id}/changelog/">Changelog</a>` : ''}
      <a href="https://github.com/${lib.repo}/issues">Report an issue ↗</a>
      ${posts.filter((post) => post.libraries.includes(lib)).map((post) => `<a href="/blog/${post.slug}/">Blog: ${esc(post.title)}</a>`).join('\n      ')}
    </div>
  </aside>

</div>
${footer(lib, facts)}
${tail(lib, assets)}`;
};

// ---------- hub ----------

// One adopter: its logo, who it is, and a tag per library it runs, each in that library's accent and linking to it.
const adopterLogo = (adopter) => {
  const img = (src, className) => `<img class="adopter-logo${className}" src="${src}" width="40" height="40" alt="" loading="lazy"/>`;
  if (!adopter.logo) return `<span class="adopter-logo adopter-initial" aria-hidden="true">${esc(adopter.name.slice(0, 1))}</span>`;
  return typeof adopter.logo === 'string' ? img(adopter.logo, '') : img(adopter.logo.dark, ' art-dark') + img(adopter.logo.light, ' art-light');
};

// Joining the list takes one issue, already filled in but for the answers.
const adopterIssue = `https://github.com/${site.org}/oss.sendline.now/issues/new?title=${encodeURIComponent('Add our company to Adopters')}&body=${encodeURIComponent('Company:\nWebsite:\nWhat it does, in one sentence:\nLibraries you use:\nLogo (attach an SVG or a PNG):\n')}`;

const adopterCard = (adopter) => `<li class="adopter">
        ${adopterLogo(adopter)}
        <div class="adopter-main">
          <a class="adopter-name" href="${adopter.url}">${esc(adopter.name)}<span>${esc(new URL(adopter.url).host)} ↗</span></a>
          <p>${esc(adopter.about)}</p>
        </div>
        <ul class="adopter-libs" aria-label="Libraries ${esc(adopter.name)} uses">
          ${adopter.libraries.map((id) => `<li><a href="/${id}/" data-lib="${id}">${mark(id, { small: true, size: 14 })}${id}</a></li>`).join('')}
        </ul>
      </li>`;

const starLink = (lib) =>
  `<a class="lane-star" href="https://github.com/${lib.repo}" aria-label="Star ${lib.id} on GitHub" title="Star ${lib.id} on GitHub">${starIcon}</a>`;

const lane = (lib, facts) => `
    <article class="lane" data-lib="${lib.id}">
      <a class="lane-plate" href="/${lib.id}/" aria-label="${lib.id} documentation">
        ${mark(lib.id)}
        <div class="lane-name">
          <h2 class="wordmark">${wordmark(lib.id)}</h2>
          <span class="lane-version">v${esc(facts.version)}</span>
        </div>
        <span class="lane-arrow" aria-hidden="true">→</span>
      </a>
      <div class="lane-body">
        <p>${lib.lane.text}</p>
        <ul class="chips">
          ${lib.lane.chips(facts.all).map((chip) => `<li class="chip">${esc(chip)}</li>`).join('')}
        </ul>
        ${sample(lib, facts)}
        <div class="lane-foot">
        <div class="lane-links">
          <a class="go" href="/${lib.id}/#quick-start">Quick start →</a>
          <a href="/${lib.id}/">Docs</a>
          <a href="/${lib.id}/how-it-compares/">Compare</a>
          <a href="/${lib.id}/${lib.lane.third.slug}/">${lib.lane.third.title}</a>
        </div>
        ${starLink(lib)}
        </div>
      </div>
    </article>`;

const matrix = (all) => `
    <div class="matrix-wrap">
      <table>
        <thead>
        <tr><th>Library</th><th>Latest</th><th>Scala</th><th>JDK</th>${runtimes.map((runtime) => `<th data-runtime-column="${runtime.id}">${runtime.label}</th>`).join('')}</tr>
        </thead>
        <tbody>
        ${all.map(({ lib, facts }) => `<tr>
          <td><a class="lib" href="/${lib.id}/">${mark(lib.id, { small: true })}${lib.id}</a></td>
          <td class="mono">${esc(facts.version)}</td>
          <td class="mono">${esc(facts.scala)}</td>
          <td>${jdk(lib)} <span class="note">· ${esc(jdkNotes(lib))}</span></td>
          ${runtimes.map((runtime) => `<td class="mono" data-runtime-column="${runtime.id}">${facts.runtimes[runtime.id] ? esc(facts.runtimes[runtime.id]) : '<span class="note" title="No module">—</span>'}</td>`).join('')}
        </tr>`).join('\n        ')}
        </tbody>
      </table>
    </div>`;

export const hubPage = ({ all, assets, posts = [] }) => `${head({ title: `${site.title} — Scala 3 libraries`, description: site.description, path: '/', assets })}
<body>
${symbols()}
${topbar(null)}

<main class="hub" data-pagefind-body data-pagefind-filter="lib:hub" data-pagefind-meta="title:Sendline Open Source">

  <section class="hub-hero intro">
    <div>
      <span class="eyebrow">Sendline open source</span>
      <h1>Scala 3 libraries<br/><em>for your effect system</em></h1>
    </div>
    <div>
      <p class="lead">${hub.lead}</p>
      <nav class="shortcuts" aria-label="Get started">
        <a href="#shape">Build dependencies ↓</a>
        <a href="#service">Run a demo ↓</a>
        <a href="#compatibility">Compatibility ↓</a>
      </nav>
    </div>
  </section>

  <nav class="mobile-libs jump-libs" aria-label="Library documentation">
    ${libraries.map((lib) => `<a href="/${lib.id}/" data-lib="${lib.id}">${mark(lib.id, { small: true })}${lib.id}</a>`).join('')}
  </nav>
  <div class="hub-runtime">
    ${runtimePicker()}
    <span>Apache 2.0 · <a href="https://central.sonatype.com/namespace/now.sendline">Maven Central ↗</a></span>
  </div>
  <section class="gate" id="libraries" aria-label="Libraries">
${all.map(({ lib, facts }) => lane(lib, facts)).join('\n')}
  </section>

  <section class="band" id="shape">
    <div class="band-head">
      <div>
        <span class="eyebrow">Get started</span>
        <h2>Build your dependencies</h2>
      </div>
      <p>Choose the modules for your project. Copy the dependencies into your build and the imports into your Scala source.</p>
    </div>
    ${builder(all)}
    <div class="principle-list">
      ${hub.principles.map(([title, text]) => `<div class="principle"><h3>${title}</h3><p>${text}</p></div>`).join('')}
    </div>
  </section>

  <section class="band" id="service">
    <div class="band-head">
      <div>
        <span class="eyebrow">${hub.demo.join(' · ')}</span>
        <h2>Run a sign-in demo</h2>
      </div>
    </div>
    ${starter(hub.demo.map((id) => all.find(({ lib }) => lib.id === id)))}
  </section>

  <section class="band" id="compatibility">
    <div class="band-head">
      <div>
        <span class="eyebrow">Compatibility</span>
        <h2>What they run on</h2>
      </div>
    </div>
${matrix(all)}
  </section>

  <section class="band" id="adopters">
    <div class="band-head">
      <div>
        <span class="eyebrow">Adopters</span>
        <h2>Who runs them</h2>
      </div>
      <p>Do you run one in production? <a href="${esc(adopterIssue)}">Add your company ↗</a></p>
    </div>
    <ul class="adopters">
      ${hub.adopters.map(adopterCard).join('\n      ')}
    </ul>
  </section>

  <section class="band" id="together">
    <div class="band-head">
      <div>
        <span class="eyebrow">Better together</span>
        <h2>Libraries that use each other</h2>
      </div>
      <p>Each works alone. The modules that join two of them are separate dependencies.</p>
    </div>
    <div class="base" data-lib="${hub.base.id}">
      ${mark(hub.base.id)}
      <div>
        <h3><a href="/${hub.base.id}/">${hub.base.id}</a> <span>${esc(hub.base.title)}</span></h3>
        <p>${esc(hub.base.text)}</p>
        <ul class="adopter-libs" aria-label="Libraries on ${hub.base.id}">
          ${hub.base.on.map((id) => `<li><a href="/${id}/" data-lib="${id}">${mark(id, { small: true, size: 14 })}${id}</a></li>`).join('')}
        </ul>
      </div>
    </div>
    <div class="links">
      ${hub.links.map((link) => `<a class="link-card" href="${link.href}" data-lib="${link.id}">
        <b>${[link.id, ...link.with].map((id) => `<span data-lib="${id}">${mark(id, { small: true, size: 18 })}${id}</span>`).join('<i>+</i>')}</b>
        <span>${esc(link.text)}</span>
        <code>${link.module}</code>
      </a>`).join('\n      ')}
    </div>
    ${hub.together.map(({ pair, title, text, link, example }) => `<div class="together">
      <div>
        <div class="together-pair">${pair.map((id) => mark(id)).join('<span class="plus">+</span>')}<span class="together-names">${pair.join(' + ')}</span></div>
        <h3>${esc(title)}</h3>
        <p class="dim">${text}</p>
        <p><a href="${link.href}">${link.text} →</a></p>
      </div>
      <div data-pagefind-ignore>
        ${variants(orMissing(`${pair[0]} has`, runtimesOf(libraries.find(({ id }) => id === pair[0])), (runtime) => codeBlock(integrations[example].snippet(runtime), 'scala', `Scala · ${runtime.label}`)))}
      </div>
    </div>`).join('\n    ')}
  </section>
${posts.length ? `
  <section class="band" id="blog">
    <div class="band-head">
      <div>
        <span class="eyebrow">Blog</span>
        <h2>From the blog</h2>
      </div>
      <p><a href="/blog/">All posts</a></p>
    </div>
    <div class="post-cards">
      ${posts.slice(0, 3).map((post) => postCard(post)).join('\n      ')}
    </div>
  </section>
` : ''}
</main>
${footer(null, null)}
${tail(null, assets)}`;

export const notFoundPage = ({ assets }) => `${head({ title: `Not found · ${site.title}`, description: site.description, path: '/404.html', assets, extra: '\n  <meta name="robots" content="noindex"/>' })}
<body>
${symbols()}
${topbar(null)}

<main class="hub">
  <section class="hub-hero">
    <span class="eyebrow">404</span>
    <h1>No page <em>here</em></h1>
    <p class="lead">The address may be from before a library moved to oss.sendline.now. Each library’s docs start at its
      own page:</p>
  </section>
  <section class="gate-mini">
    ${libraries.map((lib) => `<a class="next-card" href="/${lib.id}/" data-lib="${lib.id}"><b>${lib.id}</b><span>${esc(lib.what)}</span></a>`).join('\n    ')}
  </section>
</main>
${footer(null, null)}
${tail(null, assets)}`;

// ---------- blog ----------

const postLibs = (post) => post.libraries.map((lib) => `<span class="post-lib" data-lib="${lib.id}">${mark(lib.id, { small: true, size: 14 })}${lib.id}</span>`).join('');

const postCard = (post, { picture = false } = {}) => `<a class="post-card${picture && post.thumb ? ' has-thumb' : ''}" href="/blog/${post.slug}/">${picture && post.thumb ? `
        <img class="post-thumb" src="/blog/media/${post.thumb}" width="640" height="336" alt=""/>` : ''}
        <span class="post-meta"><time datetime="${post.date}">${postDate(post.date)}</time>${postLibs(post)}</span>
        <b>${esc(post.title)}</b>
        <span class="post-blurb">${esc(post.description)}</span>
      </a>`;

const feedLink = `\n  <link rel="alternate" type="application/atom+xml" title="${esc(site.title)} blog" href="/blog/feed.xml"/>`;

export const blogIndexPage = ({ posts, assets }) => `${head({ title: `Blog · ${site.title}`, description: blogDescription, path: '/blog/', assets, extra: feedLink })}
<body>
${symbols()}
${topbar(null, 'blog')}

<main class="hub" data-pagefind-body data-pagefind-filter="lib:blog" data-pagefind-meta="title:Blog">

  <section class="hub-hero">
    <span class="eyebrow">Sendline open source</span>
    <h1>Blog</h1>
    <p class="lead">How the libraries are built, what was measured, and what changed when real code moved onto them.
      <a href="/blog/feed.xml">Atom feed</a></p>
  </section>

  <div class="post-cards post-list">
    ${posts.map((post) => postCard(post, { picture: true })).join('\n    ')}
  </div>

</main>
${footer(null, null)}
${tail(null, assets)}`;

export const blogPostPage = ({ post, html, toc, assets, mermaid }) => {
  const sections = toc.map((entry) => `<li><a href="#${esc(entry.id)}">${esc(entry.text)}</a></li>`).join('');
  const lib = post.libraries.length === 1 ? post.libraries[0] : null;
  const article = `${feedLink}
  <meta name="author" content="${esc(post.author)}"/>
  <meta property="article:published_time" content="${post.date}"/>`;
  return `${head({ title: `${post.title} · ${site.title}`, description: post.description, path: `/blog/${post.slug}/`, lib, assets, extra: article, type: 'article', image: post.image ? `/blog/media/${post.image}` : null })}
<body${mermaid ? ' data-mermaid' : ''}>
${symbols()}
${topbar(null, 'blog')}

<div class="shell blog-shell">
  <main class="content" data-pagefind-body data-pagefind-filter="lib:blog" data-pagefind-meta="title:${esc(post.title)}">

    ${sections ? `<details class="page-sections" data-pagefind-ignore>
      <summary>On this page</summary>
      <ul>${sections}</ul>
    </details>` : ''}
    <div class="crumbs"><a href="/">open source</a> / <a href="/blog/">blog</a></div>
    <h1 class="doc-title" id="top">${post.titleHtml}</h1>
    <p class="post-meta post-byline"><time datetime="${post.date}">${postDate(post.date)}</time><a class="post-author" href="https://github.com/${esc(post.author)}" rel="author" aria-label="${esc(post.author)} on GitHub"><svg width="15" height="15" aria-hidden="true"><use href="#i-github"/></svg>${esc(post.author)}</a>${post.libraries.map((l) => `<a class="post-lib" href="/${l.id}/" data-lib="${l.id}">${mark(l.id, { small: true, size: 14 })}${l.id}</a>`).join('')}</p>

    <div class="prose">
${html}
    </div>

    <div class="page-foot" data-pagefind-ignore>
      <a href="/blog/">All posts</a>
      <a href="https://github.com/${site.org}/oss.sendline.now/edit/main/${post.file}">edit this post on GitHub</a>
    </div>

  </main>

  <aside class="toc" aria-label="On this page">${sections ? `
    <h4>On this page</h4>
    <ul>
      ${sections}
    </ul>` : ''}
    <div class="toc-extra">
      ${post.libraries.map((l) => `<a href="/${l.id}/">${l.id} docs</a>`).join('\n      ')}
      <a href="/blog/feed.xml">Atom feed</a>
    </div>
  </aside>

</div>
${footer(null, null)}
${tail(null, assets)}`;
};

export const blogFeed = ({ posts, render: html }) => `<?xml version="1.0" encoding="utf-8"?>
<feed xmlns="http://www.w3.org/2005/Atom" xml:base="${site.url}/">
  <title>${esc(site.title)} blog</title>
  <subtitle>Notes on building the Sendline Scala 3 libraries</subtitle>
  <link href="${site.url}/blog/"/>
  <link rel="self" href="${site.url}/blog/feed.xml"/>
  <id>${site.url}/blog/</id>
  <updated>${posts[0]?.date ?? '2026-01-01'}T00:00:00Z</updated>
${posts.map((post) => `  <entry>
    <title>${esc(post.title)}</title>
    <link href="${site.url}/blog/${post.slug}/"/>
    <id>${site.url}/blog/${post.slug}/</id>
    <published>${post.date}T00:00:00Z</published>
    <updated>${post.date}T00:00:00Z</updated>
    <author><name>${esc(post.author)}</name><uri>https://github.com/${esc(post.author)}</uri></author>
    <summary>${esc(post.description)}</summary>
    <content type="html">${esc(html(post))}</content>
  </entry>`).join('\n')}
</feed>
`;
