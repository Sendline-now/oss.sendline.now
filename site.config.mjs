// What oss.sendline.now is built from. Each library's pages come from its repository at `ref`: the release tag, bumped
// when the library releases so the next deploy rebuilds its pages. Between releases `ref` can name a branch instead,
// for docs that should not wait for the next tag, and every page says which. Versions, Scala and JDK facts are read
// from the library's own build at that ref (tools/lib/sources.mjs), so nothing here restates a number the build knows.

export const site = {
  url: 'https://oss.sendline.now',
  org: 'Sendline-now',
  title: 'Sendline Open Source',
  description: 'Effect-agnostic Scala 3 libraries from Sendline: mongo4s, logging4s, metrics4s and oauth4s.',
};

export const runtimes = [
  { id: 'cats', label: 'cats-effect', object: 'CatsInstances' },
  { id: 'zio', label: 'ZIO', object: 'ZioInstances' },
  { id: 'kyo', label: 'Kyo', object: 'KyoInstances' },
  { id: 'rapid', label: 'rapid', object: 'RapidInstances' },
];

// A page is one of:
//   { slug, file }                       a whole document; its H1 is the title
//   { slug, file, section, also }        one H2 section of a document; its headings move up a level. `also` names
//                                        sections that follow it under headings of their own
//   { slug, file, sections, title }      several H2 sections in order, '' standing for the text before the first one
//   { title, href }                      a link out
// Addresses that moved are in moved.mjs.
// `aliases` sends links to README sections that have no page of their own somewhere that does. `legacy` maps the
// anchors of the library's old single-page site, which its old domain now redirects to /<id>/, onto the new pages.
export const libraries = [
  {
    id: 'mongo4s',
    no: '01',
    what: 'MongoDB for Scala 3',
    repo: 'Sendline-now/mongo4s',
    ref: 'main',
    description: 'Effect-agnostic MongoDB client and repository layer for Scala 3: any runtime, any BSON codec, AST-free by default.',
    versions: { scala: 'scala3', cats: 'catsEffect3', zio: 'zio', kyo: 'kyo', rapid: 'rapid' },
    chips: (v) => [['driver', v.mongo]],
    jdk: { base: '17', notes: [['kyo', '25']] },
    install: { runtime: 'mongo4s-{rt}', modules: [], import: 'mongo4s.{rt}' },
    installNote: '<code>mongo4s-kyo</code> needs JDK 25 at runtime; every other module runs on JDK 17.',
    javadoc: 'mongo4s-core_3',
    lane: {
      text: 'Effect-agnostic MongoDB client and repository layer. Any runtime, any BSON codec, <strong>AST-free by default</strong>, and every repository testable against an in-memory fake.',
      chips: (v) => [`driver ${v.mongo}`, 'MongoDB 7.0, 8.2 and 9.0 tested'],
      third: { title: 'Changelog', slug: 'changelog' },
    },
    next: ['getting-started', 'fields-and-filters', 'bson-codecs', 'repositories'],
    groups: [
      {
        title: 'Start',
        pages: [
          { slug: '', file: 'README.md', sections: ['', 'What you get', 'Quick start', 'A short tour', 'Choose a runtime', 'Choose a codec'], title: 'Overview' },
          { slug: 'getting-started', file: 'docs/getting-started.md', blurb: 'The quick start line by line, and the same program on another runtime or codec' },
          { slug: 'connecting', file: 'docs/connecting.md' },
          { slug: 'guides', file: 'docs/README.md', title: 'All guides', description: 'Every mongo4s guide and when to read it: fields and filters, updates, queries, aggregation, codecs, repositories, transactions, change streams and testing.' },
        ],
      },
      {
        title: 'Reading and writing',
        pages: [
          { slug: 'fields-and-filters', file: 'docs/fields-and-filters.md', blurb: 'Typed paths into a document, and every filter operator' },
          { slug: 'updates', file: 'docs/updates.md' },
          { slug: 'queries', file: 'docs/queries.md', description: 'Reading with mongo4s: find and its options, projections, partial reads into named tuples, bad documents, distinct, text search, tailable cursors and explain.' },
          { slug: 'aggregation', file: 'docs/aggregation.md' },
          { slug: 'indexes-and-collections', file: 'docs/indexes-and-collections.md', description: 'Indexes in mongo4s: TTL, text, geospatial, wildcard and partial, plus capped and time series collections, views and renaming a collection.' },
          { slug: 'atlas-search', file: 'docs/atlas-search.md', description: 'Full-text and vector search with mongo4s: creating Atlas Search indexes, the $search and $vectorSearch stages, and running them locally and in tests.' },
          { slug: 'transactions', file: 'docs/transactions.md' },
          { slug: 'change-streams', file: 'docs/change-streams.md', description: 'Change streams in mongo4s: typed events from watch, resume tokens, filtering, and following a stream across restarts.' },
        ],
      },
      {
        title: 'Models and repositories',
        pages: [
          { slug: 'bson-codecs', file: 'docs/codecs.md', blurb: 'Deriving WireCodec, field naming, and the bridges to medeia, zio-bson and calypso' },
          { slug: 'repositories', file: 'docs/repositories.md', blurb: 'Primary keys, BaseMongoRepository, conditional writes and keyset paging' },
          { slug: 'counters-and-leases', file: 'docs/counters-and-leases.md' },
          { slug: 'testing', file: 'docs/testing.md', title: 'Testing' },
        ],
      },
      {
        title: 'Runtime and errors',
        pages: [
          { slug: 'runtime-backends', file: 'docs/runtimes.md' },
          { slug: 'errors', file: 'docs/errors.md' },
        ],
      },
      {
        title: 'Reference',
        pages: [
          { slug: 'modules', file: 'README.md', section: 'Modules', also: ['Compatibility'], description: 'Every mongo4s module: the core, four BSON codec backends, four runtimes, repositories and the testkit, and the Scala, Java and MongoDB versions they need.' },
          { slug: 'benchmarks', file: 'BENCHMARKS.md' },
          { slug: 'design', file: 'DESIGN.md' },
          { slug: 'compatibility', file: 'COMPATIBILITY.md', title: 'Compatibility & migration' },
          { slug: 'how-it-compares', file: 'README.md', sections: ['How it compares', 'Adopters'], title: 'How it compares', description: 'mongo4s next to mongo4cats, ReactiveMongo and the official Scala driver, and the companies that run it in production.' },
          { slug: 'changelog', file: 'CHANGELOG.md', description: 'Every mongo4s release, newest first: what was added, changed and fixed, and whether MiMa found it binary compatible with the release before.' },
          { slug: 'roadmap', file: 'ROADMAP.md' },
        ],
      },
      {
        title: 'Project',
        pages: [
          { slug: 'contributing', file: 'CONTRIBUTING.md', title: 'Contributing' },
        ],
      },
    ],
    aliases: { documentation: 'docs/README.md', benchmarks: 'BENCHMARKS.md', 'design-notes': 'DESIGN.md', contributing: 'CONTRIBUTING.md', license: 'LICENSE' },
    legacy: {
      start: '#quick-start',
      core: 'guides/',
      queries: 'fields-and-filters/#filter-operators',
      'partial-reads': 'queries/#partial-reads',
      results: 'updates/#write-results',
      errors: 'errors/',
      keys: 'repositories/#primary-keys',
      sessions: 'transactions/',
      aggregation: 'aggregation/',
      expressions: 'aggregation/#aggregation-expressions',
      indexes: 'indexes-and-collections/',
      search: 'atlas-search/',
      'create-collection': 'indexes-and-collections/#creating-a-collection',
      codecs: 'bson-codecs/',
      registry: 'bson-codecs/#codecs-and-the-drivers-registry',
      repositories: 'repositories/',
      counters: 'counters-and-leases/#counters',
      runtime: 'runtime-backends/',
      'bridge-config': 'runtime-backends/#bridge-configuration',
      modules: 'modules/',
      compatibility: 'modules/#compatibility',
      benchmarks: 'benchmarks/',
      'talking-to-a-server': 'benchmarks/#talking-to-a-server',
      'runtime-overhead': 'benchmarks/#runtime-overhead',
      design: 'design/',
      principles: 'design/#principles',
      'design-shape': 'design/#the-shape-mirror-the-driver',
      'design-effect': 'design/#effect-agnostic-by-construction',
      'design-codecs': 'design/#codecs-are-per-collection-never-global',
      'design-astfree': 'design/#the-ast-free-path',
      'design-ast': 'design/#the-query-ast',
      'design-reads': 'design/#reads-strict-by-default-lenient-on-request',
      'design-streaming': 'design/#streaming',
      'design-transactions': 'design/#transactions',
      'design-watch': 'design/#change-streams',
      'design-repositories': 'design/#repositories-and-one-ast-with-two-interpreters',
      'design-expressions': 'design/#aggregation-expressions-are-a-phantom-typed-tree',
      'design-next-scala': 'design/#the-integration-tests-compile-on-the-next-scala',
      'design-search': 'design/#search-a-typed-core-a-raw-edge',
      'design-conditional': 'design/#insert-if-absent-writes-only-on-insert',
      'design-evolution': 'design/#evolving-the-api',
      'design-rejected': 'design/#deliberately-not-done',
    },
  },
  {
    id: 'logging4s',
    no: '02',
    what: 'Logging for Scala 3',
    repo: 'Sendline-now/logging4s',
    ref: 'main',
    description: 'Structured logging for Scala 3: describe how a type renders once with Loggable, and log values directly.',
    versions: { scala: 'scalaLTS', cats: 'catsEffect', zio: 'zio', kyo: 'kyo', rapid: 'rapid' },
    chips: () => [],
    jdk: { base: '17', notes: [['kyo', '25']] },
    install: { runtime: 'logging4s-{rt}', modules: ['logging4s-{backend}'], import: 'logging4s.{rt}' },
    installNote: 'A backend goes next to the runtime: logback here, or log4j2, slf4j or the console. <code>logging4s-kyo</code> needs JDK 25; every other module runs on JDK 17.',
    javadoc: 'logging4s-core_3',
    lane: {
      text: 'Structured logging. Describe how a type renders once with <strong><code>Loggable[A]</code></strong>, log values directly, and get JSON and a readable message from the same call.',
      chips: () => ['logback · log4j2 · slf4j · console'],
      third: { title: 'Migration', slug: 'migration' },
    },
    next: ['getting-started', 'logging', 'loggable', 'backends'],
    groups: [
      {
        title: 'Start',
        pages: [
          { slug: '', file: 'README.md', sections: ['', 'What you get', 'Quick start', 'A short tour', 'Choose a backend', 'Choose a runtime'], title: 'Overview' },
          { slug: 'getting-started', file: 'docs/getting-started.md', blurb: 'The quick start line by line, then another runtime, backend or JSON library' },
          { slug: 'guides', file: 'docs/README.md', title: 'All guides', description: 'Every logging4s guide and when to read it: logging, context, Loggable, secrets, configuration, backends, runtimes and testing.' },
        ],
      },
      {
        title: 'Writing records',
        pages: [
          { slug: 'logging', file: 'docs/logging.md', blurb: 'Log methods, keys, the interpolator, levels and multi-line values', description: 'Logging values with logging4s: creating a logger, choosing keys, the interpolator, levels, multi-line values, and what happens when a value fails to render.' },
          { slug: 'context', file: 'docs/context.md' },
        ],
      },
      {
        title: 'Describing values',
        pages: [
          { slug: 'loggable', file: 'docs/loggable.md', blurb: 'Deriving, existing codecs, writing one by hand and per-field policies' },
          { slug: 'secrets', file: 'docs/secrets.md' },
          { slug: 'configuration', file: 'docs/configuration.md' },
        ],
      },
      {
        title: 'Output and runtime',
        pages: [
          { slug: 'backends', file: 'docs/backends.md', blurb: 'logback, log4j2, slf4j and the console, or a backend of your own' },
          { slug: 'runtimes', file: 'docs/runtimes.md' },
          { slug: 'testing', file: 'docs/testing.md' },
        ],
      },
      {
        title: 'Reference',
        pages: [
          { slug: 'modules', file: 'README.md', section: 'Modules', also: ['Compatibility'], description: 'Every logging4s module: the core, four logging backends, four runtimes and eleven JSON libraries, and the Scala and Java versions they need.' },
          { slug: 'benchmarks', file: 'BENCHMARKS.md' },
          { slug: 'design', file: 'DESIGN.md' },
          { slug: 'migration', file: 'COMPATIBILITY.md', title: 'Compatibility & migration', description: 'How to move logging4s up a version, from 1.x to 7.x: what each release changes in your code and in the records it writes, and what to do about it.' },
          { slug: 'how-it-compares', file: 'README.md', sections: ['How it compares', 'Adopters'], title: 'How it compares', description: 'logging4s next to log4cats, zio-logging, scribe and scala-logging, and the companies that run it in production.' },
          { slug: 'changelog', file: 'CHANGELOG.md', description: 'Every logging4s release, newest first: what was added, changed and fixed, and what each one asks of the code that uses it.' },
        ],
      },
      {
        title: 'Project',
        pages: [
          { slug: 'contributing', file: 'CONTRIBUTING.md', title: 'Contributing' },
        ],
      },
    ],
    aliases: { migration: 'COMPATIBILITY.md', documentation: 'docs/README.md', benchmarks: 'BENCHMARKS.md', 'design-notes': 'DESIGN.md', contributing: 'CONTRIBUTING.md', license: 'LICENSE' },
    legacy: {
      start: '#quick-start',
      loggable: 'loggable/',
      logging: 'logging/',
      backends: 'backends/',
      config: 'configuration/',
      modules: 'modules/',
      benchmarks: 'benchmarks/',
      migration: 'migration/',
    },
  },
  {
    id: 'metrics4s',
    no: '03',
    what: 'Metrics for Scala 3',
    repo: 'Sendline-now/metrics4s',
    ref: 'main',
    description: 'Typed, effect-agnostic metrics for Scala 3 on the native Prometheus Java client: a badly named metric is a compile error.',
    versions: { scala: 'scala3', cats: 'catsEffect', zio: 'zio', kyo: 'kyo', rapid: 'rapid' },
    chips: (v) => [['Prometheus client', v.prometheus]],
    jdk: { base: '17', notes: [['rapid', '21'], ['kyo', '25']] },
    install: { runtime: 'metrics4s-{rt}', modules: ['metrics4s-prometheus'], import: 'metrics4s.runtime.{rt}' },
    installNote: '<code>metrics4s-rapid</code> needs JDK 21 and <code>metrics4s-kyo</code> JDK 25; every other module runs on JDK 17.',
    javadoc: 'metrics4s-core_3',
    lane: {
      text: 'Typed metrics on the native Prometheus Java client. <strong>A badly named metric is a compile error</strong>, a unit is a type, and every series with enumerated labels exists from the first scrape.',
      chips: (v) => [`Prometheus client ${v.prometheus}`, 'Grafana dashboards'],
      third: { title: 'Recipes', slug: 'recipes' },
    },
    next: ['getting-started', 'defining-metrics', 'dashboards', 'recipes'],
    groups: [
      {
        title: 'Start',
        pages: [
          { slug: '', file: 'README.md', sections: ['', 'What you get', 'Quick start', 'A short tour', 'Choose a runtime', 'Choose an integration'], title: 'Overview' },
          { slug: 'getting-started', file: 'docs/getting-started.md', blurb: 'A whole service, and what to check before production' },
          { slug: 'runtimes', file: 'docs/runtimes.md' },
          { slug: 'recipes', file: 'RECIPES.md', blurb: 'A ZIO service, labels known at startup, errors as a label, and more', description: 'metrics4s recipes: serving /metrics from your own routes, a ZIO service, labels known only at startup, errors as a label, dashboards kept in the repository.' },
          { slug: 'guides', file: 'docs/README.md', title: 'All guides', description: 'Every metrics4s guide and when to read it: definitions, labels, recording, Prometheus, dashboards, alerts, integrations, testing and errors.' },
        ],
      },
      {
        title: 'Metrics',
        pages: [
          { slug: 'defining-metrics', file: 'docs/defining-metrics.md', blurb: 'Constructors, names, units, buckets and info metrics' },
          { slug: 'labels', file: 'docs/labels.md' },
          { slug: 'recording', file: 'docs/recording.md' },
          { slug: 'scrape-time', file: 'docs/scrape-time.md' },
          { slug: 'prometheus', file: 'docs/prometheus.md' },
        ],
      },
      {
        title: 'Around the metrics',
        pages: [
          { slug: 'dashboards', file: 'docs/dashboards.md', blurb: 'Grafana dashboards and a table of metrics from the same definitions' },
          { slug: 'alerts', file: 'docs/alerts.md' },
          { slug: 'integrations', file: 'docs/integrations.md', description: 'metrics4s integrations: http4s, tapir and sttp share one set of HTTP definitions, so one dashboard row fits any of them; metrics4s-mongo listens to MongoDB.' },
          { slug: 'testing', file: 'docs/testing.md' },
          { slug: 'errors', file: 'docs/errors.md' },
        ],
      },
      {
        title: 'Reference',
        pages: [
          { slug: 'modules', file: 'README.md', section: 'Modules', also: ['Compatibility'], description: 'Every metrics4s module and what it depends on: a core with no dependencies, the Prometheus backend, four runtimes, testkit, Grafana, HTTP and MongoDB.' },
          { slug: 'benchmarks', file: 'BENCHMARKS.md' },
          { slug: 'design', file: 'DESIGN.md' },
          { slug: 'migration', file: 'MIGRATION.md', title: 'Migration to 2.0', description: 'Moving metrics4s from 1.x to 2.0.0: the renamed sttp series, checked byte counts and ratios, series limits, scoped registration, dashboards and alert rules.' },
          { slug: 'compatibility', file: 'COMPATIBILITY.md' },
          { slug: 'how-it-compares', file: 'README.md', sections: ['How it compares', 'Adopters'], title: 'How it compares', description: 'metrics4s next to prometheus4cats, otel4s, Kamon and the metrics built into ZIO, and the companies that run it in production.' },
          { slug: 'changelog', file: 'CHANGELOG.md', description: 'Every metrics4s release, newest first: what was added, changed and fixed. How to move from 1.x to 2.0 is on the migration page.' },
          { slug: 'roadmap', file: 'ROADMAP.md', description: 'metrics4s roadmap: 1.0.0 is the first release whose API is kept. What it fixed and added after the 0.2.0 preview, release by release.' },
        ],
      },
      {
        title: 'Project',
        pages: [
          { slug: 'contributing', file: 'CONTRIBUTING.md', title: 'Contributing' },
        ],
      },
    ],
    aliases: { documentation: 'docs/README.md', benchmarks: 'BENCHMARKS.md', 'design-notes': 'DESIGN.md', contributing: 'CONTRIBUTING.md', license: 'LICENSE' },
    legacy: {},
  },
  {
    id: 'oauth4s',
    no: '04',
    what: 'OAuth for Scala 3',
    repo: 'Sendline-now/oauth4s',
    ref: 'main',
    description: 'OAuth 2.0 / 2.1 and OpenID Connect client for Scala 3, with Google, Microsoft, Apple and five more providers ready to use.',
    versions: { scala: 'scala3', cats: 'catsEffect', zio: 'zio', kyo: 'kyo', rapid: 'rapid' },
    chips: () => [],
    jdk: { base: '17', notes: [['rapid', '21'], ['kyo', '25']] },
    install: { runtime: 'oauth4s-{rt}', modules: ['oauth4s-http-jdk', 'oauth4s-providers'], import: 'oauth4s.runtime.{rt}' },
    installNote: 'An HTTP client goes next to the runtime: <code>java.net.http</code> here, or http4s or sttp. <code>oauth4s-rapid</code> needs JDK 21 and <code>oauth4s-kyo</code> JDK 25; every other module runs on JDK 17.',
    javadoc: 'oauth4s-core_3',
    lane: {
      text: 'OAuth 2.0 / 2.1 and OpenID Connect client. <strong>PKCE is on unless you turn it off</strong>, the state is checked where the callback arrives, and an ID token is verified before it is read.',
      chips: () => ['OAuth 2.1 · OpenID Connect', '8 providers'],
      third: { title: 'Providers', slug: 'providers' },
    },
    next: ['getting-started', 'providers', 'authorization-code', 'recipes'],
    groups: [
      {
        title: 'Start',
        pages: [
          { slug: '', file: 'README.md', sections: ['', 'What you get', 'Quick start', 'A short tour', 'Choose a runtime', 'Choose an HTTP client', 'Choose a JSON codec'], title: 'Overview' },
          { slug: 'getting-started', file: 'docs/getting-started.md', blurb: 'A first run without an account, and the quick start line by line' },
          { slug: 'guides', file: 'docs/README.md', title: 'All guides', description: 'Every oauth4s guide and when to read it: providers, OpenID Connect, the authorization code flow, other grants, JWT, HTTP clients, JSON and testing.' },
        ],
      },
      {
        title: 'Signing users in',
        pages: [
          { slug: 'providers', file: 'docs/providers.md', blurb: 'Google, Microsoft, Apple, Facebook, Instagram, Strava, VK ID and X', description: 'Sign-in with Google, Microsoft, Apple, Facebook, Instagram, Strava, VK ID and X in oauth4s: endpoints, scopes, PKCE and what each provider does differently.' },
          { slug: 'openid-connect', file: 'docs/openid-connect.md' },
          { slug: 'authorization-code', file: 'docs/authorization-code.md', blurb: 'authorize, complete, and the flow kept between them' },
        ],
      },
      {
        title: 'Tokens and APIs',
        pages: [
          { slug: 'other-grants', file: 'docs/other-grants.md', description: 'oauth4s beyond the code flow: client credentials, refresh, token exchange, the device flow, revocation, introspection, and a token source that stays fresh.' },
          { slug: 'jwt', file: 'docs/jwt.md' },
          { slug: 'errors', file: 'docs/errors.md' },
        ],
      },
      {
        title: 'In your application',
        pages: [
          { slug: 'runtimes', file: 'docs/runtimes.md', description: 'oauth4s on cats-effect, ZIO, Kyo, rapid, or scala.util.Try with no effect system, and how to write a runtime of your own.' },
          { slug: 'http-clients', file: 'docs/http-clients.md' },
          { slug: 'json-codecs', file: 'docs/json-codecs.md' },
          { slug: 'testing', file: 'docs/testing.md' },
          { slug: 'recipes', file: 'RECIPES.md', blurb: 'A sign-in with a cookie, guarding an API, a provider of your own' },
        ],
      },
      {
        title: 'Reference',
        pages: [
          { slug: 'modules', file: 'README.md', section: 'Modules', also: ['Compatibility'], description: 'Every oauth4s module and its dependencies: a dependency-free core, JWT, OpenID Connect, eight providers, four runtimes, three HTTP clients, three JSON codecs.' },
          { slug: 'benchmarks', file: 'BENCHMARKS.md' },
          { slug: 'design', file: 'DESIGN.md' },
          { slug: 'compatibility', file: 'COMPATIBILITY.md', description: 'What oauth4s promises between releases, how to move from 1.x to 2.0.0, the versions it is tested against and the specifications it implements.' },
          { slug: 'how-it-compares', file: 'README.md', sections: ['How it compares', 'Adopters'], title: 'How it compares', description: 'oauth4s next to sttp-oauth2, pac4j, jwt-scala and the archived Silhouette and tsec, and the companies that run it in production.' },
          { slug: 'changelog', file: 'CHANGELOG.md', description: 'Every oauth4s release, newest first, in Keep a Changelog form: what was added and changed, and whether it stays binary compatible with the release before.' },
          { slug: 'roadmap', file: 'ROADMAP.md' },
        ],
      },
      {
        title: 'Project',
        pages: [
          { slug: 'contributing', file: 'CONTRIBUTING.md', title: 'Contributing' },
        ],
      },
    ],
    aliases: { documentation: 'docs/README.md', benchmarks: 'BENCHMARKS.md', 'design-notes': 'DESIGN.md', contributing: 'CONTRIBUTING.md', license: 'LICENSE' },
    legacy: {},
  },
];

// The hub's own copy. Every claim here has its source beside it.
export const hub = {
  lead: 'MongoDB, structured logging, Prometheus metrics and OAuth. Choose your runtime once across all four libraries.',
  // Companies that run the libraries in production, as each library's README lists them under Adopters.
  // An adopter's logo is one image, or { dark, light } for a mark drawn for each scheme; square, shown at 40px.
  adopters: [
    {
      name: 'Sendline',
      url: 'https://sendline.now',
      logo: { dark: '/brand/sendline/small-mark-full-dark-120.svg', light: '/brand/sendline/small-mark-full-light-120.svg' },
      about: 'Sendline uses all four libraries in its action sports catalog, which covers gear, places, riders and results.',
      libraries: ['mongo4s', 'logging4s', 'metrics4s', 'oauth4s'],
    },
  ],
  principles: [
    // each library's README, first paragraph: "core depends on neither" / "no dependency on any of them" / "depends on nothing"
    // / oauth4s "`core` depends on nothing"
    ['Cores depend on nothing', 'No cats-effect, ZIO or Kyo in any <code>core</code> module. Runtimes, backends and codecs are separate modules you add.'],
    ['Swap a module, keep the code', 'Changing runtime means one dependency and one <code>given</code> import. The code between them stays the same.'],
    // .github/workflows/ci.yml in all four runs mimaReportBinaryIssues; build.sbt binaryCompatibleWith is 7.0.0 in mongo4s
    // 7.1.0 and logging4s 7.2.0, every release since 1.0.0 in metrics4s 2.1.0 and Set.empty in oauth4s 2.0.0; mongo4s CONTRIBUTING.md "README.md is checked two ways", logging4s
    // ReadmeSnippets.scala and ReadmeReferencesSpec, metrics4s build.sbt compiles it/docs, oauth4s
    // CONTRIBUTING.md "DocsItSpec fails on a block that matches no example"
    ['Compatibility is checked, not promised', 'Every library runs MiMa against its previous releases in CI; oauth4s starts a new baseline at 2.0.0, a major release. All four also check the code in their docs against the code itself.'],
  ],
  together: {
    // metrics4s README, Integrations: MongoMetrics(...).register[IO], listeners.applyTo(MongoClientSettings.builder()),
    // "mongo4s through MongoClientResource.fromSettings"; the series are the metrics4s-mongo row of its table
    title: 'A mongo4s client that reports its own latency',
    text: '<code>metrics4s-mongo</code> listens to the MongoDB driver. Hand its listeners to the settings you build a mongo4s client from, and commands, failures and the connection pool show up as Prometheus series.',
    series: ['mongo_command_seconds{command, collection}', 'mongo_command_failures_total{command, collection}', 'mongo_pool_connections{state}', 'mongo_pool_checkout_seconds'],
  },
};
