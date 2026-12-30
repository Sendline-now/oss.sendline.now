# oss.sendline.now

The site for Sendline's open-source Scala 3 libraries: [mongo4s](https://github.com/Sendline-now/mongo4s),
[surreal4s](https://github.com/Sendline-now/surreal4s), [opensearch4s](https://github.com/Sendline-now/opensearch4s),
[clickhouse4s](https://github.com/Sendline-now/clickhouse4s), [logging4s](https://github.com/Sendline-now/logging4s),
[metrics4s](https://github.com/Sendline-now/metrics4s), [errand4s](https://github.com/Sendline-now/errand4s),
[oauth4s](https://github.com/Sendline-now/oauth4s), [testkit4s](https://github.com/Sendline-now/testkit4s),
[limits4s](https://github.com/Sendline-now/limits4s) and [bridge4s](https://github.com/Sendline-now/bridge4s). It is a
static site on GitHub Pages, built by a small Node generator from each library's own markdown at the ref
`site.config.mjs` names.
Release versions and Scala and runtime versions come from each library's build. The site adds a dependency builder,
runnable examples and a sign-in demo that combines mongo4s, logging4s, metrics4s and oauth4s.

## Layout

| Path                        | What it is                                                                                 |
|-----------------------------|--------------------------------------------------------------------------------------------|
| `site.config.mjs`           | the libraries, the ref each one is built from, how its docs split into pages, the hub copy |
| `moved.mjs`                 | where each section of the old long READMEs went, so their addresses keep working           |
| `tools/build.mjs`           | the build: plan pages, resolve links, render, search index, link check                     |
| `tools/lib/docs.mjs`        | markdown: GitHub heading ids, sections, Shiki highlighting, mermaid blocks                 |
| `tools/lib/sources.mjs`     | where the docs are read from, and the facts read from each `build.sbt`                     |
| `blog/`, `tools/lib/blog.mjs` | the posts, one markdown file each, and how they are read                                 |
| `tools/lib/templates.mjs`   | the hub, the library pages, the blog and the 404                                           |
| `tools/lib/widgets.mjs`     | runtime selection, card previews, install snippets and the project builder                |
| `theme/dependencies.js`      | module selection, JDK requirements, imports and sbt, Scala CLI and Mill 1.x syntax        |
| `tools/lib/examples.mjs`    | Scala CLI downloads for each library and the combined sign-in demo                         |
| `tools/check.mjs`           | every internal link and anchor in `site/` has to resolve                                   |
| `tools/fetch-sources.mjs`   | shallow clones of each library at its ref, into `sources/`                                 |
| `theme/`                    | the stylesheet, the script and the self-hosted fonts                                       |
| `brand/`, `tools/brand.mjs` | the library marks, generated; `brand/index.html` is the review sheet                       |

## Building

```bash
npm ci
npm run fetch      # each library at its ref, into sources/
npm run build      # site/, with search index and link check
npm test           # compare the builder, rendered snippets and downloadable sources
npm run serve      # http://localhost:4173, served the way Pages serves it
```

## Checking the examples

After building, run `npm run check:examples` with Scala CLI on the path and JDK 25 for the full matrix.
Use `npm run check:examples -- service-zio.scala` to run just one download. Pull requests run the full matrix in CI. The check runs the files from
`site/examples/` in `node_modules/.examples/` and verifies their output. It also compiles the hub's mongo4s and
metrics4s snippet (`integration-zio.scala`). It needs access to Maven Central
on a cold cache. The MongoDB testkit supplies an in-memory collection. The test OpenID provider and the Prometheus
exporter use temporary loopback ports. No credentials are needed.

## Local source overrides

To preview docs that are not pushed yet, point the build at working copies instead of `sources/`:

```bash
OSS_SOURCES=/path/to/folder-with-the-library-repos npm run build
```

The build fails on anything that would publish a broken page: a section named in `site.config.mjs` that a README no
longer has, a link to a heading that does not exist, an image missing from the repository, an old address in `moved.mjs`
or `legacy` that points nowhere, or a release tag whose `build.sbt` says a different version.

Visits are counted by Cloudflare Web Analytics, without cookies: `analytics` in `site.config.mjs` holds its public site
token, and an empty value takes the counter out of every page.

## How a library's docs become pages

- **Pages.** `site.config.mjs` names, per library, which document or which H2 sections of the README make each page.
  Every guide in a library's `docs/` is a page, in the groups of its `docs/README.md`, which is the "All guides" page. A
  new guide needs a line there: the build fails on a guide that has no page. A section on a page of its own becomes the
  page title, and its headings move up one level.
- **Anchors.** Heading ids are GitHub's, counted over the whole file, so `docs/queries.md#partial-reads` on GitHub and
  `/mongo4s/queries/#partial-reads` here name the same heading. Links between a library's documents, and links to
  the libraries' repositories on GitHub, resolve to the page that has the target; links to anything else in the
  repository go to GitHub at the same ref.
- **Old addresses.** mongo4s.org and logging4s.org redirect to `/mongo4s/` and `/logging4s/`, keeping the
  fragment. The overview page sends an anchor of the old single-page site (`legacy` in the config), or any README
  anchor that now lives on another page, on to where it is. `moved.mjs` does the same for the pages that were sections
  of the long READMEs: a page that is gone answers with a redirect, and one that stayed sends on the anchors it lost.
- **The overview.** The README's first paragraph is the tagline; its badges become the chips under the title and its
  list of section links becomes the sidebar. The rest of the intro opens "What you get".
- **Quick start.** The overview offers one file per runtime. The README's cats-effect example follows as a
  walkthrough. The selected runtime carries across the cards, builder and downloads in the same browser.
- **Search.** [Pagefind](https://pagefind.app), indexed at build time, filtered to the current library by default.
- **Diagrams.** mermaid blocks render in the browser, loaded only on pages that have one, in the theme's colours.
- **Look.** sendline.now's design: its color tokens (light and dark, following the reader's system until they pick
  one), IBM Plex Sans, Sans Condensed and Mono, square corners and 1px rules. Each library wears its own hue as the
  accent on its pages; the hub wears the house orange. The header carries the horizontal lockup and the hub's tab the
  favicon, both from sendline.now's `brand-kit/` (1E). `brand/sendline/` holds the kit's own files byte for byte: the
  `web/` lockups and small marks, the icons and the link preview. Keep the full canvas, the clear space is in it.

## Releasing a library's docs

Tag the library, then set its `ref` in `site.config.mjs` to that tag. The push to `main` rebuilds and deploys the site.
A docs change that should not wait for the next release can go out from `main`: set the library's `ref` to `main`
until the next tag.

While a library builds from `main`, every page says so along with the commit it was built from, and a push to the
library's `main` reaches the site on the next run of the Pages workflow (Actions → Pages → Run workflow).

## Writing a post

A post is `blog/<slug>.md`, and the slug is its address: `/blog/<slug>/`. It starts with front matter, then markdown
with one H1 that says the same as `title`:

```markdown
---
title: "How I read 24 MB from MongoDB and allocated 10 GB"
description: "50 to 200 characters: the meta description and the text on the cards."
author: shadowsmind
date: 2026-12-23
libraries: mongo4s
---

# How I read 24 MB from MongoDB and allocated 10 GB
```

`author` is a GitHub username: the post shows it with a link to the profile. `libraries` is optional, a comma-separated
list of library ids: the post links to each library, and each library's pages link back to it. `image` is optional too: a 1200 by
630 picture for shared links, and so is `thumb`, the same picture at 640 by 336 for the list on `/blog/`. Pictures sit
in a folder beside the post and are linked by a relative path. Link to the site's own pages by their address, such as
`/mongo4s/benchmarks/`; links to GitHub stay as written, so a post can point at the exact commit its numbers came
from. The build lists the posts newest first on `/blog/`, the three newest on the home page, and all of them in
`/blog/feed.xml` and `/llms.txt`.

## Deployment

`.github/workflows/pages.yml` builds on every push and pull request and deploys `main` to GitHub Pages. The repository's
Pages source is **GitHub Actions** and its custom domain is `oss.sendline.now`, with a `CNAME` record for `oss` pointing
at `sendline-now.github.io` and **Enforce HTTPS** on. `main` takes changes through pull requests.

## Indexing

Every page is static HTML at `https://oss.sendline.now/<path>/`, and that one address is its canonical, its `og:url`,
its sitemap entry and every internal link to it.

- **Before a deploy.** `npm run build` ends with `tools/check-indexing.mjs`: robots.txt names the sitemap and allows
  everything; the sitemap lists exactly the pages the build wrote, read from `site/` rather than from the sitemap code;
  llms.txt lists the same pages, but for the home page, each once and with its description;
  each page has `lang="en"`, one self canonical, a matching `og:url`, no `noindex`, one title and one description of
  50–200 characters that no other page shares, the same in `og:title` and `og:description`, one `h1`, text in
  `<main>`, and a path of plain links from the home page; no link points at an `index.html`; the 404 page is `noindex`.
  Any failure fails the build, naming the URL, the rule, what was expected and what was found.
- **After a deploy.** `npm run live-check` (the `live-check` job) asks the public site the same questions without
  following redirects, adds the address variants below, and writes `live-report.md` and `live-report.csv`: the job
  summary and the run's artifacts.
- **Descriptions.** A page's meta description is its own opening prose, prefixed with the library's name when the
  prose does not say it. A page whose opening says too little, or that matters most in search, has a `description` of
  its own in `site.config.mjs`.
- **llms.txt.** The site for a language model, as <https://llmstxt.org> describes it: each library's version, build
  snippet and pages. `tools/lib/llms.mjs` writes it from the same facts and descriptions as the pages.
- **lastmod.** Left out of the sitemap: a page is built from a section of a file at a tag, and nothing records when
  that section last changed, so any date would be a guess.

| Address | Answer |
| --- | --- |
| `http://…/<path>` | `301` to `https://…/<path>`, query kept |
| `https://…/<lib>` | `301` to `https://…/<lib>/` |
| `http://…/<lib>` | two `301`s, HTTPS first and then the slash; GitHub Pages does them one at a time |
| `…/index.html`, `…/<lib>/index.html` | `200` with the canonical on the slash address: GitHub Pages cannot redirect them, and nothing links to them |
| `…/?utm_source=…` | `200` with the canonical on the address without the query |
| an unknown path | `404`, `noindex` |
| `mongo4s.org`, `logging4s.org` | set at the registrar, outside this repository; the live check reports them without failing |

Search Console and Bing Webmaster Tools are the site owner's: the sitemap is `https://oss.sendline.now/sitemap.xml`.

## Brand

`npm run brand` regenerates `brand/` from `tools/lib/marks.mjs`: each library's lockup, mark, wordmark, favicon, PNGs and
social card. The libraries' repositories carry copies of these files, so a change here is a change to send them.
