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
//   { slug, file, section }              one H2 section of a document; its headings move up a level
//   { slug, file, sections, title }      several H2 sections in order, '' standing for the text before the first one
//   { title, href }                      a link out
// `aliases` sends links to README sections that have no page of their own somewhere that does. `legacy` maps the
// anchors of the library's old single-page site, which its old domain now redirects to /<id>/, onto the new pages.
export const libraries = [
  {
    id: 'mongo4s',
    no: '01',
    what: 'MongoDB for Scala 3',
    repo: 'Sendline-now/mongo4s',
    ref: 'v7.1.0',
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
    next: ['core-concepts', 'bson-codecs', 'repositories', 'benchmarks'],
    groups: [
      { title: 'Start', pages: [{ slug: '', title: 'Overview', file: 'README.md', sections: ['', 'Quick start'] }] },
      {
        title: 'Guide',
        pages: [
          { slug: 'core-concepts', file: 'README.md', section: 'Core concepts', blurb: 'Fields, filters, updates, queries, sessions, aggregation, change streams' },
          { slug: 'bson-codecs', file: 'README.md', section: 'BSON codecs', blurb: 'bson-direct, the bridges, and the driver’s registry' },
          {
            slug: 'repositories',
            file: 'README.md',
            section: 'Repositories',
            blurb: 'BaseMongoRepository, counters, leases, change streams that resume, and an in-memory fake for tests',
            sub: [['Counters', 'counters'], ['Leases', 'leases'], ['Following a change stream', 'following-a-change-stream'], ['Testing without a server', 'testing-without-a-server']],
          },
          { slug: 'runtime-backends', file: 'README.md', section: 'Runtime backends', blurb: 'cats-effect, ZIO, Kyo and rapid, and the bridge between them and the driver' },
          { slug: 'modules', file: 'README.md', section: 'Modules', blurb: 'Every artifact, and what each one promises' },
        ],
      },
      {
        title: 'Reference',
        pages: [
          { slug: 'benchmarks', file: 'BENCHMARKS.md', blurb: 'Codec backends, the wire codec, and real MongoDB on every runtime' },
          { slug: 'design', file: 'DESIGN.md', blurb: 'Why the library is shaped the way it is' },
          { slug: 'compatibility', file: 'COMPATIBILITY.md', title: 'Compatibility & migration', blurb: 'What each release promises, and how to move between them' },
          {
            slug: 'how-it-compares',
            file: 'README.md',
            sections: ['How it compares', 'Adopters'],
            title: 'How it compares',
            description: 'mongo4s next to mongo4cats, ReactiveMongo and the official Scala driver, and the companies that run it in production.',
          },
          { slug: 'changelog', file: 'CHANGELOG.md', description: 'Every mongo4s release, newest first: what was added, changed and fixed, and whether MiMa found it binary compatible with the release before.' },
          { slug: 'roadmap', file: 'ROADMAP.md' },
        ],
      },
      { title: 'Project', pages: [{ slug: 'contributing', file: 'CONTRIBUTING.md', title: 'Contributing' }] },
    ],
    aliases: { benchmarks: 'BENCHMARKS.md', 'design-notes': 'DESIGN.md', contributing: 'CONTRIBUTING.md', license: 'LICENSE' },
    legacy: {
      start: '#quick-start',
      core: 'core-concepts/',
      queries: 'core-concepts/#filters',
      'partial-reads': 'core-concepts/#partial-reads',
      results: 'core-concepts/#results',
      errors: 'core-concepts/#errors-the-server-raises',
      keys: 'core-concepts/#primary-keys',
      sessions: 'core-concepts/#sessions--transactions',
      aggregation: 'core-concepts/#aggregation-pipelines',
      expressions: 'core-concepts/#aggregation-expressions',
      indexes: 'core-concepts/#indexes',
      search: 'core-concepts/#atlas-search',
      'create-collection': 'core-concepts/#creating-a-collection',
      codecs: 'bson-codecs/',
      registry: 'bson-codecs/#codecs-and-the-drivers-registry',
      repositories: 'repositories/',
      counters: 'repositories/#counters',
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
    ref: 'v7.2.0',
    description: 'Structured logging for Scala 3: describe how a type renders once with Loggable, and log values directly.',
    versions: { scala: 'scalaLTS', cats: 'catsEffect', zio: 'zio', kyo: 'kyo', rapid: 'rapid' },
    chips: () => [],
    jdk: { base: '17', notes: [['kyo', '25']] },
    install: { runtime: 'logging4s-{rt}', modules: ['logging4s-logback'], import: 'logging4s.{rt}' },
    installNote: 'A backend goes next to the runtime: logback here, or log4j2, slf4j or the console. <code>logging4s-kyo</code> needs JDK 25; every other module runs on JDK 17.',
    javadoc: 'logging4s-core_3',
    lane: {
      text: 'Structured logging. Describe how a type renders once with <strong><code>Loggable[A]</code></strong>, log values directly, and get JSON and a readable message from the same call.',
      chips: () => ['logback · log4j2 · slf4j · console'],
      third: { title: 'Migration', slug: 'migration' },
    },
    next: ['loggable', 'logging', 'backends', 'configuration'],
    groups: [
      { title: 'Start', pages: [{ slug: '', title: 'Overview', file: 'README.md', sections: ['', 'Quick start'] }] },
      {
        title: 'Guide',
        pages: [
          { slug: 'loggable', file: 'README.md', section: 'The Loggable type class', blurb: 'Derivation, named tuples, existing codecs and per-field policies' },
          { slug: 'logging', file: 'README.md', section: 'Logging', blurb: 'Loggers, multi-line values, context that follows a fiber, and testing' },
          { slug: 'backends', file: 'README.md', section: 'Backends', blurb: 'logback, log4j2, slf4j and the standalone console' },
          { slug: 'configuration', file: 'README.md', section: 'Configuration', blurb: 'How values render, from one config' },
          { slug: 'modules', file: 'README.md', section: 'Modules', blurb: 'Every artifact, and what each one promises' },
        ],
      },
      {
        title: 'Reference',
        pages: [
          { slug: 'benchmarks', file: 'README.md', section: 'Benchmarks' },
          { slug: 'migration', file: 'COMPATIBILITY.md', title: 'Migration', description: 'How to move logging4s up a version, from 1.x to 7.1: what each release changes in your code and in the records it writes, and what to do about it.' },
          { slug: 'design', file: 'README.md', section: 'Design notes' },
          {
            slug: 'how-it-compares',
            file: 'README.md',
            sections: ['How it compares', 'Adopters'],
            title: 'How it compares',
            description: 'logging4s next to log4cats, zio-logging, scribe and scala-logging, and the companies that run it in production.',
          },
          { slug: 'changelog', file: 'CHANGELOG.md', description: 'Every logging4s release, newest first: what was added, changed and fixed, and what each one asks of the code that uses it.' },
        ],
      },
      { title: 'Project', pages: [{ slug: 'contributing', file: 'CONTRIBUTING.md', title: 'Contributing' }] },
    ],
    aliases: { migration: 'COMPATIBILITY.md', contributing: 'CONTRIBUTING.md', license: 'LICENSE' },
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
    ref: 'v2.1.0',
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
    next: ['defining-metrics', 'recording', 'recipes', 'dashboards'],
    groups: [
      { title: 'Start', pages: [{ slug: '', title: 'Overview', file: 'README.md', sections: ['', 'Quick start', 'Running it in a service'] }] },
      {
        title: 'Guide',
        pages: [
          { slug: 'defining-metrics', file: 'README.md', section: 'Defining metrics', blurb: 'Counters, gauges and histograms as values, and their labels' },
          { slug: 'recording', file: 'README.md', section: 'Recording', blurb: 'Recording from an effect, and timing one' },
          { slug: 'scrape-time', file: 'README.md', section: 'Reading at scrape time' },
          { slug: 'runtimes', file: 'README.md', section: 'Runtimes' },
          { slug: 'prometheus', file: 'README.md', section: 'The Prometheus backend' },
          { slug: 'testing', file: 'README.md', section: 'Testing' },
          { slug: 'dashboards', file: 'README.md', section: 'Dashboards', blurb: 'Grafana dashboards, Prometheus alerts and README tables from the same definitions' },
          { slug: 'integrations', file: 'README.md', section: 'Integrations', description: 'metrics4s integrations: http4s, tapir and sttp share one set of HTTP definitions, so one dashboard row fits any of them; metrics4s-mongo listens to MongoDB.' },
          { slug: 'modules', file: 'README.md', section: 'Modules', description: 'Every metrics4s module and what it depends on: a core with no dependencies, the Prometheus backend, four runtimes, testkit, Grafana, HTTP and MongoDB.' },
          { slug: 'known-gaps', file: 'README.md', section: 'Known gaps' },
        ],
      },
      {
        title: 'Reference',
        pages: [
          { slug: 'recipes', file: 'RECIPES.md', blurb: 'A ZIO service, labels known at startup, errors as a label, and more', description: 'metrics4s recipes: serving /metrics from your own routes, a ZIO service, labels known only at startup, errors as a label, dashboards kept in the repository.' },
          { slug: 'benchmarks', file: 'BENCHMARKS.md' },
          { slug: 'design', file: 'DESIGN.md' },
          { slug: 'migration', file: 'MIGRATION.md', title: 'Migration to 2.0', blurb: 'Renamed series, checked units and series limits, and what to check before rolling out', description: 'Moving metrics4s from 1.x to 2.0.0: the renamed sttp series, checked byte counts and ratios, series limits, scoped registration, dashboards and alert rules.' },
          { slug: 'compatibility', file: 'COMPATIBILITY.md' },
          {
            slug: 'how-it-compares',
            file: 'README.md',
            sections: ['How it compares', 'Adopters'],
            title: 'How it compares',
            description: 'metrics4s next to prometheus4cats, otel4s, Kamon and the metrics built into ZIO, and the companies that run it in production.',
          },
          { slug: 'changelog', file: 'CHANGELOG.md', description: 'Every metrics4s release, newest first: what was added, changed and fixed. How to move from 1.x to 2.0 is on the migration page.' },
          { slug: 'roadmap', file: 'ROADMAP.md', description: 'metrics4s roadmap: 1.0.0 is the first release whose API is kept. What it fixed and added after the 0.2.0 preview, release by release.' },
        ],
      },
      { title: 'Project', pages: [{ slug: 'contributing', file: 'CONTRIBUTING.md', title: 'Contributing' }] },
    ],
    aliases: { contributing: 'CONTRIBUTING.md', license: 'LICENSE' },
    legacy: {},
  },
  {
    id: 'oauth4s',
    no: '04',
    what: 'OAuth for Scala 3',
    repo: 'Sendline-now/oauth4s',
    ref: 'v2.0.0',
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
    next: ['authorization-code', 'openid-connect', 'providers', 'recipes'],
    groups: [
      { title: 'Start', pages: [{ slug: '', title: 'Overview', file: 'README.md', sections: ['', 'Quick start'] }] },
      {
        title: 'Guide',
        pages: [
          { slug: 'authorization-code', file: 'README.md', section: 'The authorization code flow', blurb: 'authorize, complete, and the flow kept between them' },
          { slug: 'other-grants', file: 'README.md', section: 'Other grants', description: 'oauth4s beyond the code flow: client credentials, refresh, token exchange, the device flow, revocation, introspection, and a token source that stays fresh.' },
          { slug: 'openid-connect', file: 'README.md', section: 'OpenID Connect', blurb: 'Discovery, ID token validation, UserInfo and logout' },
          { slug: 'providers', file: 'README.md', section: 'Providers', blurb: 'Google, Microsoft, Apple, Facebook, Instagram, Strava, VK ID and X', description: 'Sign-in with Google, Microsoft, Apple, Facebook, Instagram, Strava, VK ID and X in oauth4s: endpoints, scopes, PKCE and what each provider does differently.' },
          { slug: 'jwt', file: 'README.md', section: 'JWT, JWK and JWKS' },
          { slug: 'errors', file: 'README.md', section: 'Errors' },
          { slug: 'runtimes', file: 'README.md', section: 'Runtimes' },
          { slug: 'http-clients', file: 'README.md', section: 'HTTP clients' },
          { slug: 'json-codecs', file: 'README.md', section: 'JSON codecs' },
          { slug: 'testing', file: 'README.md', section: 'Testing' },
          { slug: 'modules', file: 'README.md', section: 'Modules', description: 'Every oauth4s module and its dependencies: a dependency-free core, JWT, OpenID Connect, eight providers, four runtimes, three HTTP clients, three JSON codecs.' },
          { slug: 'known-gaps', file: 'README.md', section: 'Known gaps' },
        ],
      },
      {
        title: 'Reference',
        pages: [
          { slug: 'recipes', file: 'RECIPES.md' },
          { slug: 'benchmarks', file: 'BENCHMARKS.md' },
          { slug: 'design', file: 'DESIGN.md' },
          { slug: 'compatibility', file: 'COMPATIBILITY.md' },
          {
            slug: 'how-it-compares',
            file: 'README.md',
            sections: ['How it compares', 'Adopters'],
            title: 'How it compares',
            description: 'oauth4s next to sttp-oauth2, pac4j, jwt-scala and the archived Silhouette and tsec, and the companies that run it in production.',
          },
          { slug: 'changelog', file: 'CHANGELOG.md', description: 'Every oauth4s release, newest first, in Keep a Changelog form: what was added and changed, and whether it stays binary compatible with the release before.' },
          { slug: 'roadmap', file: 'ROADMAP.md' },
        ],
      },
      { title: 'Project', pages: [{ slug: 'contributing', file: 'CONTRIBUTING.md', title: 'Contributing' }] },
    ],
    aliases: { contributing: 'CONTRIBUTING.md', license: 'LICENSE' },
    legacy: {},
  },
];

// The hub's own copy. Every claim here has its source beside it.
export const hub = {
  lead: 'Four Scala 3 libraries — a MongoDB client, structured logging, typed metrics and an OAuth 2.0 / OpenID Connect client — built the same way: <strong>no core module depends on an effect system</strong>, and cats-effect, ZIO, Kyo or rapid plug in through a <code>given</code> import. Apache 2.0, on Maven Central.',
  // Companies that run the libraries in production, as each library's README lists them under Adopters.
  // An adopter's logo is one image, or { dark, light } for a mark drawn for each scheme; square, shown at 40px.
  adopters: [
    {
      name: 'Sendline',
      url: 'https://sendline.now',
      logo: { dark: '/brand/sendline/small-mark-full-dark-120.svg', light: '/brand/sendline/small-mark-full-light-120.svg' },
      about: 'A catalog of action and extreme sports: gear, places, riders and results, by discipline.',
      libraries: ['mongo4s', 'logging4s', 'metrics4s', 'oauth4s'],
    },
  ],
  principles: [
    // each library's README, first paragraph: "core depends on neither" / "no dependency on any of them" / "depends on nothing"
    // / oauth4s "`core` depends on nothing"
    ['Cores depend on nothing', 'No cats-effect, ZIO or Kyo in any <code>core</code> module. Runtimes, backends and codecs are separate modules you add.'],
    ['Swap a module, keep the code', 'Changing runtime means one dependency and one <code>given</code> import. The code between them stays the same.'],
    // .github/workflows/ci.yml in all four runs mimaReportBinaryIssues; build.sbt binaryCompatibleWith is 7.0.0 in mongo4s
    // 7.1.0 and logging4s 7.2.0, every release since 1.0.0 in metrics4s 2.1.0 and Set.empty in oauth4s 2.0.0; mongo4s CONTRIBUTING.md "README.md is checked two ways", metrics4s build.sbt compiles it/docs, oauth4s
    // CONTRIBUTING.md "DocsItSpec fails on a block that matches no example"
    ['Compatibility is checked, not promised', 'Every library runs MiMa against its previous releases in CI; oauth4s starts a new baseline at 2.0.0, a major release. mongo4s, metrics4s and oauth4s also check the code in their docs against the code itself.'],
  ],
  together: {
    // metrics4s README, Integrations: MongoMetrics(...).register[IO], listeners.applyTo(MongoClientSettings.builder()),
    // "mongo4s through MongoClientResource.fromSettings"; the series are the metrics4s-mongo row of its table
    title: 'A mongo4s client that reports its own latency',
    text: '<code>metrics4s-mongo</code> listens to the MongoDB driver. Hand its listeners to the settings you build a mongo4s client from, and commands, failures and the connection pool show up as Prometheus series.',
    series: ['mongo_command_seconds{command, collection}', 'mongo_command_failures_total{command, collection}', 'mongo_pool_connections{state}', 'mongo_pool_checkout_seconds'],
    code: `for
  listeners <- MongoMetrics(List("users", "events")).register[IO].toResource
  settings   = listeners.applyTo(MongoClientSettings.builder()).build()
  client    <- MongoClientResource.fromSettings[IO](settings)
yield client`,
  },
};
