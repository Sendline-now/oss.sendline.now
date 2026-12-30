// What oss.sendline.now is built from. Each library's pages come from its repository at `ref`: the release tag, bumped
// when the library releases so the next deploy rebuilds its pages. Between releases `ref` can name a branch instead,
// for docs that should not wait for the next tag, and every page says which. Versions, Scala and JDK facts are read
// from the library's own build at that ref (tools/lib/sources.mjs), so nothing here restates a number the build knows.

export const site = {
  url: 'https://oss.sendline.now',
  org: 'Sendline-now',
  title: 'Sendline Open Source',
  // The public site token of Cloudflare Web Analytics, which counts visits without cookies. Empty: no counter.
  analytics: '59b12478e9734dfeaaffabc98283a679',
  description: 'Effect-agnostic Scala 3 libraries from Sendline: mongo4s, surreal4s, opensearch4s, clickhouse4s, logging4s, metrics4s, errand4s, oauth4s, testkit4s, limits4s and bridge4s.',
};

export const runtimes = [
  { id: 'cats', label: 'cats-effect', object: 'CatsInstances' },
  { id: 'zio', label: 'ZIO', object: 'ZioInstances' },
  { id: 'kyo', label: 'Kyo', object: 'KyoInstances' },
  { id: 'rapid', label: 'rapid', object: 'RapidInstances' },
  { id: 'ox', label: 'ox', object: 'OxInstances' },
];

// A library has a module for a runtime when its `versions` name the runtime.
export const runtimesOf = (lib) => runtimes.filter(({ id }) => lib.versions[id]);

// A page is one of:
//   { slug, file }                       a whole document; its H1 is the title
//   { slug, file, section, also }        one H2 section of a document; its headings move up a level. `also` names
//                                        sections that follow it under headings of their own
//   { slug, file, sections, title }      several H2 sections in order, '' standing for the text before the first one
//   { title, href }                      a link out
// Addresses that moved are in moved.mjs.
// `aliases` sends links to README sections that have no page of their own somewhere that does. `legacy` maps the
// anchors of the library's old single-page site, which its old domain now redirects to /<id>/, onto the new pages.
// Two to a row on the home page: for authors and for tests, then logs and metrics, then the databases, then what runs on top
// of them. An odd one at the end takes the whole row.
export const libraries = [
  {
    id: 'bridge4s',
    what: 'One interface for five runtimes',
    repo: 'Sendline-now/bridge4s',
    ref: 'main',
    description: 'Write a Scala 3 library once and let its users run it on cats-effect, ZIO, Kyo, rapid or ox, with the streams of that runtime.',
    versions: { scala: 'scala3', cats: 'catsEffect', zio: 'zio', kyo: 'kyo', rapid: 'rapid', ox: 'ox' },
    chips: (v) => [['fs2', v.fs2]],
    jdk: { base: '17', notes: [['ox', '21'], ['kyo', '25']] },
    install: { runtime: 'bridge4s-{rt}', modules: [], import: 'bridge4s' },
    installNote: 'A library depends on <code>bridge4s-core</code> alone, and its users bring the runtime. Streams are in <code>bridge4s-fs2</code> and <code>bridge4s-zio-streams</code>; the Kyo, rapid and ox modules include them. <code>bridge4s-ox</code> needs JDK 21 and <code>bridge4s-kyo</code> JDK 25; every other module runs on JDK 17.',
    javadoc: 'bridge4s-core_3',
    lane: {
      text: 'For authors of libraries. <strong>Write the code once</strong>, and your users run it on cats-effect, ZIO, Kyo, rapid or ox, with the streams of that runtime. All of them pass one test suite.',
      chips: (v) => ['Core without dependencies', `ox ${v.ox}`],
      third: { title: 'Runtimes', slug: 'runtimes' },
    },
    next: ['effects', 'streams', 'runtimes', 'testing'],
    groups: [
      {
        title: 'Start',
        pages: [
          { slug: '', file: 'README.md', sections: ['', 'What you get', 'Quick start', 'Give your users one import', 'Choose a runtime', 'Limitations'], title: 'Overview' },
          { slug: 'guides', file: 'docs/README.md', title: 'All guides', description: 'Every bridge4s guide and when to read it: effects, streams, what differs between runtimes, and testing or writing an instance.' },
        ],
      },
      {
        title: 'Guides',
        pages: [
          { slug: 'effects', file: 'docs/effects.md', blurb: 'Errors, timeouts, resources, fibers and blocking code', description: 'Effects in bridge4s: handling errors, timeouts, resources and finalizers, racing and fibers, Java futures and calls that block a thread.' },
          { slug: 'streams', file: 'docs/streams.md', blurb: 'Return a native stream from a library, or read one in batches', description: 'Streams in bridge4s: turn a cursor or a paged query into an fs2, ZIO, Kyo, rapid or ox stream, and read a native stream in batches.' },
          { slug: 'runtimes', file: 'docs/runtimes.md', blurb: 'What differs on ZIO, Kyo, rapid and ox', description: 'bridge4s on cats-effect, ZIO, Kyo, rapid and ox: what each runtime does in its own way, from cancellation to Java versions.' },
          { slug: 'testing', file: 'docs/testing.md', blurb: 'A clock of your own, and an instance of your own', description: 'Testing with bridge4s: an effect with its own clock or sleep through DelegatingEffect, and what an instance of your own has to keep.' },
        ],
      },
      {
        title: 'Reference',
        pages: [
          { slug: 'design', file: 'DESIGN.md' },
          { slug: 'compatibility', file: 'COMPATIBILITY.md' },
          { slug: 'how-it-compares', file: 'README.md', section: 'How it compares', description: 'bridge4s next to cats.effect.Async and to one implementation per runtime: what each brings to the users of a library, and what it costs.' },
          { slug: 'changelog', file: 'CHANGELOG.md', description: 'Every bridge4s release, newest first: what was added, changed and fixed, starting with 1.0.0, the first public release.' },
        ],
      },
      {
        title: 'Project',
        pages: [
          { slug: 'contributing', file: 'CONTRIBUTING.md', title: 'Contributing' },
        ],
      },
    ],
    aliases: { documentation: 'docs/README.md', compatibility: 'COMPATIBILITY.md', contributing: 'CONTRIBUTING.md', license: 'LICENSE' },
    legacy: {},
  },
  {
    id: 'testkit4s',
    what: 'Real services for Scala 3 tests',
    repo: 'Sendline-now/testkit4s',
    ref: 'main',
    description: 'Real MongoDB, ClickHouse, Valkey or any container for Scala 3 tests, started once and shared by every suite, in scalatest, munit, weaver or zio-test.',
    versions: { scala: 'scala3', cats: 'catsEffect3', zio: 'zio', kyo: 'kyo', rapid: 'rapid', ox: 'ox' },
    chips: (v) => [['Testcontainers', v.testcontainers]],
    jdk: { base: '17', notes: [['rapid', '21'], ['ox', '21'], ['kyo', '25']] },
    // Its modules belong to the test configuration, and a runtime module is a package of extension methods.
    install: { runtime: 'testkit4s-{rt}', modules: ['testkit4s-testcontainers'], import: 'testkit4s.runtime.{rt}', syntax: true, scope: 'Test' },
    installNote: 'Add the module for your test framework too: <code>testkit4s-scalatest</code>, <code>testkit4s-munit</code>, <code>testkit4s-weaver</code> or <code>testkit4s-zio-test</code>. A suite in <code>scalatest</code> or <code>munit</code> needs no runtime module. <code>testkit4s-rapid</code> and <code>testkit4s-ox</code> need JDK 21, <code>testkit4s-kyo</code> needs JDK 25; every other module runs on JDK 17.',
    javadoc: 'testkit4s-core_3',
    lane: {
      text: 'Real services for your tests. A suite asks for MongoDB, ClickHouse, Valkey, OpenSearch, SurrealDB or any image, and <strong>every suite of the run shares one container</strong>. A service that cannot start fails the suite and says why.',
      chips: (v) => [`Testcontainers ${v.testcontainers}`, 'scalatest, munit, weaver, zio-test'],
      third: { title: 'Failures', slug: 'failures' },
    },
    next: ['getting-started', 'services', 'containers', 'failures'],
    groups: [
      {
        title: 'Start',
        pages: [
          { slug: '', file: 'README.md', sections: ['', 'Why', 'What you get', 'Quick start', 'When a service cannot start', 'Test frameworks', 'Runtimes'], title: 'Overview' },
          { slug: 'getting-started', file: 'docs/getting-started.md', blurb: 'The modules to add, the first suite line by line, and what happens when it runs', description: 'Getting started with testkit4s: which modules to add, why the tests are forked, the first suite line by line, and a second suite on the same container.' },
          { slug: 'coming-from-testcontainers-scala', file: 'docs/coming-from-testcontainers-scala.md', description: 'Moving Scala 3 test suites from testcontainers-scala to testkit4s: one container for every suite, both in one build, and the suites side by side.' },
          { slug: 'guides', file: 'docs/README.md', title: 'All guides', description: 'Every testkit4s guide and when to read it: the ready-made services, your own container, lifetimes and sharing, failures, CI, test frameworks and runtimes.' },
        ],
      },
      {
        title: 'Services',
        pages: [
          { slug: 'services', file: 'docs/services.md', blurb: 'What MongoDB, ClickHouse, Valkey, OpenSearch and SurrealDB start, and what they hand to a suite', description: 'The ready-made services of testkit4s: MongoDB alone or as a replica set, ClickHouse, Valkey, OpenSearch and SurrealDB, their images and what a suite gets.' },
          { slug: 'containers', file: 'docs/containers.md', blurb: 'Any image as a service: what to start and when it is ready', description: 'Your own container in testkit4s: ContainerSpec, the four ways to say a container is ready, preparing the value, and a service that is not a container.' },
          { slug: 'sharing', file: 'docs/sharing.md', description: 'Lifetimes and sharing in testkit4s: one registry per JVM, what makes two services the same, Lifetime.Run and Lifetime.Suite, shared data and forked tests.' },
          { slug: 'ci', file: 'docs/ci.md', description: 'testkit4s in CI: where Docker is found, using databases that already run with orExternal, GitHub Actions, Docker inside WSL, and what stays behind.' },
        ],
      },
      {
        title: 'Suites',
        pages: [
          { slug: 'frameworks', file: 'docs/frameworks.md', description: 'testkit4s in scalatest, munit, weaver and zio-test: ServiceSuite, ServiceFixture, ServiceIOSuite and ServiceSpec, with one service or several.' },
          { slug: 'runtimes', file: 'docs/runtimes.md', description: 'testkit4s on cats-effect, ZIO, Kyo, rapid and ox: a service as a Resource, a layer, a Task or a plain value in a scope, and when a runtime module is needed.' },
          { slug: 'failures', file: 'docs/failures.md', blurb: 'What a service that cannot start says, and how each framework reports it', description: 'Failures in testkit4s: the message for a missing Docker, an image that cannot be pulled, a container that exited or never got ready, in each test framework.' },
        ],
      },
      {
        title: 'Reference',
        pages: [
          { slug: 'modules', file: 'README.md', section: 'Modules', also: ['Requirements', 'Limitations'], description: 'Every testkit4s module: the core, the containers, five runtimes and four test frameworks, what each depends on, the requirements and the limits.' },
          { slug: 'compatibility', file: 'COMPATIBILITY.md' },
          { slug: 'how-it-compares', file: 'README.md', sections: ['How it compares', 'Adopters'], title: 'How it compares', description: 'testkit4s next to testcontainers-scala and Testcontainers for Java used by hand: sharing between suites, test frameworks, runtimes and failure messages.' },
          { slug: 'changelog', file: 'CHANGELOG.md', description: 'Every testkit4s release, newest first: what was added, changed and fixed, starting with 0.1.0, the first public release.' },
        ],
      },
      {
        title: 'Project',
        pages: [
          { slug: 'contributing', file: 'CONTRIBUTING.md', title: 'Contributing' },
        ],
      },
    ],
    aliases: {
      documentation: 'docs/README.md', 'lifetimes-and-sharing': 'docs/sharing.md', 'a-service-that-is-already-running': 'docs/ci.md',
      'your-own-container': 'docs/containers.md', docker: 'docs/ci.md', contributing: 'CONTRIBUTING.md', license: 'LICENSE',
    },
    legacy: {},
  },
  {
    id: 'logging4s',
    what: 'Logging for Scala 3',
    repo: 'Sendline-now/logging4s',
    ref: 'main',
    description: 'Structured logging for Scala 3: describe how a type renders once with Loggable, and log values directly.',
    versions: { scala: 'scalaLTS', cats: 'catsEffect', zio: 'zio', kyo: 'kyo', rapid: 'rapid', ox: 'ox' },
    chips: () => [],
    jdk: { base: '17', notes: [['ox', '21'], ['kyo', '25']] },
    install: { runtime: 'logging4s-{rt}', modules: ['logging4s-{backend}'], import: 'logging4s.{rt}' },
    installNote: 'A backend goes next to the runtime: logback here, or log4j2, slf4j or the console. <code>logging4s-ox</code> needs JDK 21 and <code>logging4s-kyo</code> JDK 25; every other module runs on JDK 17.',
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
          { slug: 'coming-from-log4cats', file: 'docs/coming-from-log4cats.md', description: 'Moving a Scala 3 service from log4cats to logging4s: both over one SLF4J backend, the field names your searches use, and the calls side by side.' },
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
          { slug: 'modules', file: 'README.md', section: 'Modules', also: ['Compatibility'], description: 'Every logging4s module: the core, four logging backends, five runtimes and eleven JSON libraries, and the Scala and Java versions they need.' },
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
    what: 'Metrics for Scala 3',
    repo: 'Sendline-now/metrics4s',
    ref: 'main',
    description: 'Typed, effect-agnostic metrics for Scala 3 on the native Prometheus Java client: a badly named metric is a compile error.',
    versions: { scala: 'scala3', cats: 'catsEffect', zio: 'zio', kyo: 'kyo', rapid: 'rapid', ox: 'ox' },
    chips: (v) => [['Prometheus client', v.prometheus]],
    jdk: { base: '17', notes: [['rapid', '21'], ['ox', '21'], ['kyo', '25']] },
    install: { runtime: 'metrics4s-{rt}', modules: ['metrics4s-prometheus'], import: 'metrics4s.runtime.{rt}' },
    installNote: '<code>metrics4s-rapid</code> and <code>metrics4s-ox</code> need JDK 21, <code>metrics4s-kyo</code> needs JDK 25; every other module runs on JDK 17.',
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
          { slug: 'coming-from-prometheus-java-client', file: 'docs/coming-from-prometheus-java-client.md', description: 'Moving a Scala 3 service from the Prometheus Java client to metrics4s: one registry, the same series names for dashboards, and the calls side by side.' },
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
          { slug: 'modules', file: 'README.md', section: 'Modules', also: ['Compatibility'], description: 'Every metrics4s module and what it depends on: a core with no dependencies, the Prometheus backend, five runtimes, testkit, Grafana, HTTP and MongoDB.' },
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
    id: 'mongo4s',
    what: 'MongoDB for Scala 3',
    repo: 'Sendline-now/mongo4s',
    ref: 'main',
    description: 'Effect-agnostic MongoDB client and repository layer for Scala 3: any runtime, any BSON codec, AST-free by default.',
    versions: { scala: 'scala3', cats: 'catsEffect3', zio: 'zio', kyo: 'kyo', rapid: 'rapid', ox: 'ox' },
    chips: (v) => [['driver', v.mongo]],
    jdk: { base: '17', notes: [['ox', '21'], ['kyo', '25']] },
    install: { runtime: 'mongo4s-{rt}', modules: [], import: 'mongo4s.{rt}' },
    installNote: '<code>mongo4s-ox</code> is the module for ox, without an effect type. It needs JDK 21, and <code>mongo4s-kyo</code> needs JDK 25; every other module runs on JDK 17.',
    javadoc: 'mongo4s-core_3',
    lane: {
      text: 'MongoDB client and repository layer for five runtimes, direct-style ox among them. Any BSON codec, <strong>AST-free by default</strong>, and every repository testable against an in-memory fake.',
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
          { slug: 'coming-from-mongo4cats', file: 'docs/coming-from-mongo4cats.md', description: 'Moving a Scala 3 service from mongo4cats to mongo4s: codecs that match the data circe stored, the calls side by side, and one collection at a time.' },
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
          { slug: 'modules', file: 'README.md', section: 'Modules', also: ['Compatibility'], description: 'Every mongo4s module: the core, four BSON codec backends, five runtimes, repositories and the testkit, and the Scala, Java and MongoDB versions they need.' },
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
      'talking-to-a-server': 'benchmarks/',
      'runtime-overhead': 'benchmarks/',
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
    id: 'clickhouse4s',
    what: 'ClickHouse for Scala 3',
    repo: 'Sendline-now/clickhouse4s',
    ref: 'main',
    description: 'ClickHouse client for Scala 3: typed SQL parameters, streaming rows and inserts over Native TCP or HTTP, on any runtime.',
    versions: { scala: 'scala3', cats: 'catsEffect', zio: 'zio', kyo: 'kyo', rapid: 'rapid', ox: 'ox' },
    chips: () => [['ClickHouse', '26.3 · 26.8']],
    jdk: { base: '17', notes: [['rapid', '21'], ['ox', '21'], ['kyo', '25']] },
    install: { runtime: 'clickhouse4s-{rt}', modules: ['clickhouse4s-native'], import: 'clickhouse4s.runtime.{rt}' },
    installNote: 'A transport goes next to the runtime: Native TCP here, or HTTP over Apache HttpClient, http4s or sttp. <code>clickhouse4s-rapid</code> and <code>clickhouse4s-ox</code> need JDK 21, <code>clickhouse4s-kyo</code> needs JDK 25; every other module runs on JDK 17.',
    javadoc: 'clickhouse4s-core_3',
    lane: {
      text: 'ClickHouse client over Native TCP or HTTP. Values are bound, never spliced, <strong>rows are checked against the result header</strong>, and a failed insert says whether data may have reached the server.',
      chips: () => ['ClickHouse 26.3 and 26.8 tested', 'Native TCP · HTTP'],
      third: { title: 'Inserts', slug: 'inserts' },
    },
    next: ['getting-started', 'queries', 'inserts', 'row-codecs'],
    groups: [
      {
        title: 'Start',
        pages: [
          { slug: '', file: 'README.md', sections: ['', 'What you get', 'Quick start', 'A short tour', 'Choose a runtime', 'Choose a transport'], title: 'Overview' },
          { slug: 'getting-started', file: 'docs/getting-started.md', blurb: 'The quick start line by line, and which modules to choose' },
          { slug: 'connecting', file: 'docs/connecting.md', description: 'Connecting clickhouse4s to a server: Native TCP settings, TLS, credentials, the connection pool, health checks, timeouts and LZ4 compression.' },
          { slug: 'http-adapters', file: 'docs/http.md', description: 'clickhouse4s over HTTP: the Apache HttpClient, http4s and sttp adapters, which client owns the connection pool, and what each one depends on.' },
          { slug: 'coming-from-jdbc', file: 'docs/coming-from-jdbc.md', description: 'Moving a Scala 3 service from ClickHouse JDBC and Doobie to clickhouse4s: types and time zones, streaming and batch inserts, and the calls side by side.' },
          { slug: 'guides', file: 'docs/README.md', title: 'All guides', description: 'Every clickhouse4s guide and when to read it: connecting, HTTP adapters, SQL, queries, inserts, row codecs, runtimes, observation, errors and testing.' },
        ],
      },
      {
        title: 'Reading and writing',
        pages: [
          { slug: 'sql', file: 'docs/sql.md', description: 'SQL in clickhouse4s: values bound as typed parameters, columns selected from a case class and checked at compile time, and predicates that combine.' },
          { slug: 'queries', file: 'docs/queries.md', blurb: 'One row, a bounded list or a stream, and the options of a query', description: 'Queries in clickhouse4s: reading one row, a bounded number or a stream, folding a large result, and setting timeouts, query IDs and server settings.' },
          { slug: 'inserts', file: 'docs/inserts.md', blurb: 'Batches, prepared writers, streams and what a failed insert may have written', description: 'Inserts in clickhouse4s: one batch, a prepared writer, a streaming source, deduplication tokens, and what to do when the outcome of a write is unknown.' },
        ],
      },
      {
        title: 'Models and testing',
        pages: [
          { slug: 'row-codecs', file: 'docs/codecs.md', blurb: 'Deriving RowCodec, ClickHouse types and renamed fields', description: 'Row codecs in clickhouse4s: deriving a reader and a writer for a case class, how ClickHouse types map to Scala, renamed fields, Nested columns and JSON.' },
          { slug: 'testing', file: 'docs/testing.md' },
        ],
      },
      {
        title: 'Runtime and errors',
        pages: [
          { slug: 'runtimes', file: 'docs/runtimes.md', description: 'The same clickhouse4s query on cats-effect, ZIO, Kyo, rapid and ox: how each one acquires the client, streams rows and releases the connection.' },
          { slug: 'observation', file: 'docs/observing.md' },
          { slug: 'errors', file: 'docs/errors.md', description: 'Errors in clickhouse4s: server codes, protocol and codec failures, timeouts, the outcome of a failed insert, and what is safe to write to a log.' },
        ],
      },
      {
        title: 'Reference',
        pages: [
          { slug: 'modules', file: 'README.md', section: 'Modules', also: ['Compatibility'], description: 'Every clickhouse4s module: the core, codecs for two wire formats, Native TCP, three HTTP adapters, five runtimes and two testkits, and what they run on.' },
          { slug: 'benchmarks', file: 'BENCHMARKS.md' },
          { slug: 'design', file: 'DESIGN.md' },
          { slug: 'compatibility', file: 'COMPATIBILITY.md' },
          { slug: 'how-it-compares', file: 'README.md', sections: ['How it compares', 'Adopters'], title: 'How it compares', description: 'clickhouse4s next to the official Java client, ClickHouse JDBC under Doobie and the Crobox Scala client, and the companies that use it.' },
          { slug: 'changelog', file: 'CHANGELOG.md', description: 'Every clickhouse4s release, newest first: what was added, changed and fixed, starting with 0.1.0, the first public release.' },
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
  {
    id: 'surreal4s',
    what: 'SurrealDB for Scala 3',
    repo: 'Sendline-now/surreal4s',
    ref: 'main',
    description: 'Pure-JVM SurrealDB 4.x client for Scala 3: compiler-checked graph queries, live queries and transactions on any runtime.',
    versions: { scala: 'scala3', cats: 'catsEffect', zio: 'zio', kyo: 'kyo', rapid: 'rapid', ox: 'ox' },
    chips: () => [['SurrealDB', '4.x']],
    jdk: { base: '17', notes: [['rapid', '21'], ['ox', '21'], ['kyo', '25']] },
    install: { runtime: 'surreal4s-{rt}', modules: [], import: 'surreal4s.runtime.{rt}' },
    installNote: '<code>surreal4s-rapid</code> and <code>surreal4s-ox</code> need JDK 21, <code>surreal4s-kyo</code> needs JDK 25; every other module runs on JDK 17.',
    javadoc: 'surreal4s-core_3',
    lane: {
      text: 'SurrealDB 4.x client on the JDK’s own WebSocket, with no JNI. <strong>A graph hop that does not fit is a compile error</strong>, and live queries, transactions and sessions keep to one connection.',
      chips: () => ['SurrealDB 4.x', 'cbor.2 · no native code'],
      third: { title: 'Graph', slug: 'graph-traversals' },
    },
    next: ['getting-started', 'graph-traversals', 'streaming-and-live', 'transactions-and-sessions'],
    groups: [
      {
        title: 'Start',
        pages: [
          { slug: '', file: 'README.md', sections: ['', 'What you get', 'Quick start', 'A short tour', 'Choose a runtime'], title: 'Overview' },
          { slug: 'getting-started', file: 'docs/getting-started.md', blurb: 'The quick start line by line, and the same program on another runtime' },
          { slug: 'connecting', file: 'docs/connecting.md' },
          { slug: 'coming-from-surrealdb-java', file: 'docs/coming-from-surrealdb-java.md', description: 'Moving a Scala service from the official SurrealDB Java SDK to surreal4s: records the SDK already stored, the calls side by side, and what behaves differently.' },
          { slug: 'guides', file: 'docs/README.md', title: 'All guides', description: 'Every surreal4s guide and when to read it: connecting, graph traversals, tables, SurrealQL, transactions, live queries, codecs, runtimes and testing.' },
        ],
      },
      {
        title: 'Queries and graph',
        pages: [
          { slug: 'graph-traversals', file: 'docs/graph.md', blurb: 'Edges, hops in both directions, filters, and what the compiler rejects', description: 'Graph traversals in surreal4s: typed vertices and edges, the -> operator in both directions, filters on an edge, and the hops the compiler rejects.' },
          { slug: 'tables-and-updates', file: 'docs/tables-and-updates.md' },
          { slug: 'surrealql', file: 'docs/sql.md' },
        ],
      },
      {
        title: 'Transactions and live data',
        pages: [
          { slug: 'transactions-and-sessions', file: 'docs/transactions-and-sessions.md', blurb: 'An explicit transaction value, opt-in retries and isolated sessions', description: 'Transactions and sessions in surreal4s: a transaction is a value you pass, commit and rollback on cancellation, opt-in retries and isolated sessions.' },
          { slug: 'streaming-and-live', file: 'docs/streaming-and-live.md', blurb: 'Buffered, paged and provisional streams, and live queries that survive a reconnect' },
        ],
      },
      {
        title: 'Codecs, runtimes and errors',
        pages: [
          { slug: 'cbor-codecs', file: 'docs/codecs.md', description: 'CBOR codecs in surreal4s: deriving SurrealCodec for case classes, enums and sealed traits, SurrealDB 4.0 types, Option and Nullable, and field naming.' },
          { slug: 'runtimes', file: 'docs/runtimes.md', description: 'surreal4s on cats-effect, ZIO, Kyo, rapid and ox: the import for each, how it acquires the client, where they differ, and how to add a runtime of your own.' },
          { slug: 'errors', file: 'docs/errors.md' },
          { slug: 'testing', file: 'docs/testing.md' },
        ],
      },
      {
        title: 'Reference',
        pages: [
          { slug: 'modules', file: 'README.md', section: 'Modules', also: ['Compatibility'], description: 'Every surreal4s module: a codec and a core with no dependencies, five runtimes and the testkit, and the Scala, Java and SurrealDB versions they need.' },
          { slug: 'benchmarks', file: 'BENCHMARKS.md' },
          { slug: 'design', file: 'DESIGN.md' },
          { slug: 'compatibility', file: 'COMPATIBILITY.md' },
          { slug: 'how-it-compares', file: 'README.md', sections: ['How it compares', 'Adopters'], title: 'How it compares', description: 'surreal4s next to the official Java SDK and a WebSocket client written by hand, and the companies that use it.' },
          { slug: 'changelog', file: 'CHANGELOG.md', description: 'Every surreal4s release, newest first: what was added, changed and fixed, starting with 0.1.0, the first public release.' },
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
  {
    id: 'opensearch4s',
    what: 'OpenSearch for Scala 3',
    repo: 'Sendline-now/opensearch4s',
    ref: 'main',
    description: 'OpenSearch client for Scala 3: typed indexes, queries and aggregations on cats-effect, ZIO, Kyo, rapid or ox.',
    versions: { scala: 'scala3', cats: 'catsEffect3', zio: 'zio', kyo: 'kyo', rapid: 'rapid', ox: 'ox' },
    chips: () => [['OpenSearch', '2.19 · 3']],
    jdk: { base: '17', notes: [['ox', '21'], ['kyo', '25']] },
    install: { runtime: 'opensearch4s-{rt}', modules: [], import: 'opensearch4s.runtime.{rt}' },
    installNote: '<code>opensearch4s-ox</code> needs JDK 21 and <code>opensearch4s-kyo</code> JDK 25; every other module runs on JDK 17. <code>opensearch4s-rapid</code> is better on 21, where rapid uses virtual threads.',
    javadoc: 'opensearch4s-core_3',
    lane: {
      text: 'OpenSearch client that describes an index once, next to its document. <strong>Queries and aggregations use its typed fields</strong>, and what OpenSearch would answer with silence does not compile.',
      chips: () => ['OpenSearch 2.19 and 3', 'JDK HTTP client'],
      third: { title: 'Queries', slug: 'queries' },
    },
    next: ['getting-started', 'index-definitions', 'searching', 'aggregations'],
    groups: [
      {
        title: 'Start',
        pages: [
          { slug: '', file: 'README.md', sections: ['', 'What you get', 'Quick start', 'A short tour', 'Choose a runtime', 'Choose a codec'], title: 'Overview' },
          { slug: 'getting-started', file: 'docs/getting-started.md', blurb: 'Installing, and the quick start on each runtime', description: 'Getting started with opensearch4s: which modules to add, the quick start on cats-effect, ZIO, Kyo, rapid and ox, and when a saved document can be found.' },
          { slug: 'connecting', file: 'docs/connecting.md', description: 'Connecting opensearch4s to a cluster: several nodes, authentication, TLS, Amazon OpenSearch Service, timeouts, retries and a backend of your own.' },
          { slug: 'coming-from-elastic4s', file: 'docs/coming-from-elastic4s.md', description: 'Moving a Scala 3 service on OpenSearch from elastic4s to opensearch4s: codecs that match the documents already indexed, and the calls side by side.' },
          { slug: 'guides', file: 'docs/README.md', title: 'All guides', description: 'Every opensearch4s guide and when to read it: connecting, index definitions, JSON codecs, documents, queries, searching, aggregations and testing.' },
        ],
      },
      {
        title: 'Indexes and documents',
        pages: [
          { slug: 'index-definitions', file: 'docs/indexes.md', blurb: 'The mapping, the typed fields and the document’s id in one place', description: 'Index definitions in opensearch4s: fields and their mappings, objects and nested documents, settings, analysis, aliases and changing a live mapping.' },
          { slug: 'documents', file: 'docs/documents.md', description: 'Documents in opensearch4s: saving, reading, updating and deleting them one by one or in bulk, updates by query, and optimistic concurrency.' },
          { slug: 'json-codecs', file: 'docs/json.md', description: 'JSON codecs in opensearch4s: deriving JsonCodec for case classes, enums and sealed traits, renaming fields, and using circe or zio-json codecs.' },
        ],
      },
      {
        title: 'Search',
        pages: [
          { slug: 'queries', file: 'docs/queries.md', description: 'Queries in opensearch4s: every typed query, how they combine, nested documents, scoring, and raw JSON for what the typed API does not model.' },
          { slug: 'searching', file: 'docs/searching.md', blurb: 'Sorting, paging, highlighting, reading a few fields, and streams', description: 'Searching with opensearch4s: sorting, pages and cursors, highlighting, reading a few fields into a named tuple, and streaming a whole result.' },
          { slug: 'aggregations', file: 'docs/aggregations.md', blurb: 'Pass a named tuple of aggregations, get a named tuple of results', description: 'Aggregations in opensearch4s: metrics and buckets passed as a named tuple and returned as one, nested documents, and raw aggregations.' },
        ],
      },
      {
        title: 'Runtime and errors',
        pages: [
          { slug: 'runtimes', file: 'docs/runtimes.md', description: 'opensearch4s on cats-effect, ZIO, Kyo, rapid and ox: the client, effect and stream of each, what cancellation does, and writing a runtime of your own.' },
          { slug: 'errors', file: 'docs/errors.md', description: 'Errors in opensearch4s: every case of OpenSearchError, when it is raised, and which failures leave the outcome of a write unknown.' },
          { slug: 'testing', file: 'docs/testing.md', description: 'Testing code that uses opensearch4s without a server: FakeBackend answers with what you prepared and records every request the client sent.' },
        ],
      },
      {
        title: 'Reference',
        pages: [
          { slug: 'modules', file: 'README.md', section: 'Modules', also: ['Compatibility'], description: 'Every opensearch4s module: JSON codecs, the core, five runtimes, circe and zio-json bridges, AWS request signing and the testkit, and what they run on.' },
          { slug: 'benchmarks', file: 'BENCHMARKS.md' },
          { slug: 'design', file: 'DESIGN.md' },
          { slug: 'compatibility', file: 'COMPATIBILITY.md' },
          { slug: 'how-it-compares', file: 'README.md', sections: ['How it compares', 'Adopters'], title: 'How it compares', description: 'opensearch4s next to elastic4s and the official opensearch-java client: what each one covers, and the companies that use opensearch4s.' },
          { slug: 'changelog', file: 'CHANGELOG.md', description: 'Every opensearch4s release, newest first: what was added, changed and fixed, starting with 0.1.0, the first public release.' },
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
    aliases: { documentation: 'docs/README.md', benchmarks: 'BENCHMARKS.md', contributing: 'CONTRIBUTING.md', license: 'LICENSE' },
    legacy: {},
  },
  {
    id: 'errand4s',
    what: 'Durable jobs for Scala 3',
    repo: 'Sendline-now/errand4s',
    ref: 'main',
    description: 'Durable jobs and a transactional outbox for Scala 3 on MongoDB, with cats-effect, ZIO, Kyo, rapid or ox.',
    versions: { scala: 'scala3', cats: 'catsEffect3', zio: 'zio', kyo: 'kyo', rapid: 'rapid', ox: 'ox' },
    chips: () => [['MongoDB', '6.0+']],
    jdk: { base: '17', notes: [['ox', '21'], ['kyo', '25']] },
    install: { runtime: 'errand4s-{rt}', modules: ['errand4s-mongo4s'], import: 'errand4s.runtime.{rt}' },
    installNote: 'The MongoDB client comes from <a href="/mongo4s/">mongo4s</a>: add its module for the same runtime. <code>errand4s-ox</code> needs JDK 21 and <code>errand4s-kyo</code> JDK 25; every other module runs on JDK 17.',
    javadoc: 'errand4s-core_3',
    lane: {
      text: 'Durable background jobs on the MongoDB you already have. <strong>A job joins your transaction</strong>, so it exists exactly when your data does, and a run whose worker died is picked up again.',
      chips: () => ['MongoDB 6.0 and newer', 'at least once'],
      third: { title: 'Transactions', slug: 'transactions' },
    },
    next: ['getting-started', 'errands-and-retries', 'transactions', 'schedules'],
    groups: [
      {
        title: 'Start',
        pages: [
          { slug: '', file: 'README.md', sections: ['', 'What you get', 'Quick start', 'A short tour', 'Choose a runtime', 'Choose a codec'], title: 'Overview' },
          { slug: 'getting-started', file: 'docs/getting-started.md', blurb: 'The quick start line by line, and the same program on another runtime', description: 'Getting started with errand4s: which modules to add, the quick start line by line, where things live, and other runtimes and codecs.' },
          { slug: 'coming-from-jobrunr', file: 'docs/coming-from-jobrunr.md', description: 'Moving background jobs from JobRunr on MongoDB to errand4s: draining the jobs already queued, recurring jobs, retries, and the calls side by side.' },
          { slug: 'guides', file: 'docs/README.md', title: 'All guides', description: 'Every errand4s guide and when to read it: errands and retries, the Runner, transactions, schedules, keys, operations, MongoDB, testing and runtimes.' },
        ],
      },
      {
        title: 'Writing and running errands',
        pages: [
          { slug: 'errands-and-retries', file: 'docs/errands.md', blurb: 'Defining an errand, its states, attempts, backoff and permanent failures', description: 'Errands and retries in errand4s: defining an Errand with a typed payload, what a Run holds, its states, how attempts are counted, backoff and Permanent.' },
          { slug: 'runner', file: 'docs/runner.md', description: 'The errand4s Runner: registering handlers, concurrency, polling and reclaiming, renewing leases, handler timeouts and a graceful stop.' },
          { slug: 'transactions', file: 'docs/transactions.md', blurb: 'Enqueue a job in the transaction that writes your data', description: 'Transactions in errand4s: enqueueing a job with the data it belongs to, what TxContext checks at compile time, and standalone MongoDB.' },
          { slug: 'schedules', file: 'docs/schedules.md', blurb: 'Cron in an explicit zone, fixed intervals, and what happens to missed runs', description: 'Schedules in errand4s: Cron in an explicit time zone, Every on elapsed time, what happens to missed runs, and daylight saving changes.' },
          { slug: 'keys', file: 'docs/keys.md', description: 'Keys in errand4s: keeping a duplicate job out of the queue, the two scopes a key can have, and when a key is free again.' },
          { slug: 'operations', file: 'docs/operations.md', description: 'Operating errand4s: listing and retrying dead letters, cancelling and inspecting a run, finding runs by key, and reading the queue’s numbers.' },
        ],
      },
      {
        title: 'Storage and runtime',
        pages: [
          { slug: 'mongodb', file: 'docs/mongodb.md', description: 'How errand4s uses MongoDB: the documents, the indexes, the atomic operations, server time, measured query plans and the versions it supports.' },
          { slug: 'runtimes', file: 'docs/runtimes.md', description: 'errand4s on cats-effect, ZIO, Kyo, rapid and ox: the import for each, why there are two Effect instances, and writing a runtime of your own.' },
          { slug: 'observability', file: 'docs/observability.md', description: 'Observing errand4s: metrics for runs and queues, a Grafana dashboard built from their definitions, and log records that leave payloads out.' },
          { slug: 'errors', file: 'docs/errors.md', description: 'Errors in errand4s: codec failures, Permanent, a lease that was lost, the results of changing a run, and the errors of the MongoDB store.' },
          { slug: 'testing', file: 'docs/testing.md', description: 'Testing errand4s without a server: the in-memory store, a clock you move by hand, a real codec, and the conformance suite for a store of your own.' },
        ],
      },
      {
        title: 'Reference',
        pages: [
          { slug: 'modules', file: 'README.md', section: 'Modules', also: ['Limitations'], description: 'Every errand4s module: the core, the MongoDB store, five runtimes, the testkit and the metrics, Grafana and logging integrations, and the limits.' },
          { slug: 'benchmarks', file: 'BENCHMARKS.md' },
          { slug: 'design', file: 'DESIGN.md' },
          { slug: 'compatibility', file: 'COMPATIBILITY.md' },
          { slug: 'how-it-compares', file: 'README.md', sections: ['How it compares', 'Adopters'], title: 'How it compares', description: 'errand4s next to JobRunr, Ratchet and db-scheduler: their stores, transactions and dashboards, and the companies that use errand4s.' },
          { slug: 'changelog', file: 'CHANGELOG.md', description: 'Every errand4s release, newest first: what was added, changed and fixed, starting with 0.1.0, the first public release.' },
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
  {
    id: 'limits4s',
    what: 'Rate limiting for Scala 3',
    repo: 'Sendline-now/limits4s',
    ref: 'main',
    description: 'Rate limiting for Scala 3 that holds across every copy of a backend: several limits in one decision, in memory or in Valkey and Redis.',
    versions: { scala: 'scala3', cats: 'catsEffect3', zio: 'bridge4s.zio', kyo: 'bridge4s.kyo', rapid: 'bridge4s.rapid', ox: 'bridge4s.ox' },
    chips: () => [['Valkey', '8.1'], ['Redis', '7.4, 8.2']],
    jdk: { base: '17', notes: [['ox', '21'], ['kyo', '25']] },
    install: { runtime: 'limits4s-{rt}', modules: ['limits4s-lettuce'], import: 'limits4s.runtime.{rt}' },
    installNote: 'Leave <code>limits4s-lettuce</code> out for limits that live in one process, and take <code>limits4s-zio-redis</code> in its place for a <code>zio-redis</code> connection. <code>limits4s-ox</code> needs JDK 21 and <code>limits4s-kyo</code> JDK 25; every other module runs on JDK 17.',
    javadoc: 'limits4s-core_3',
    lane: {
      text: 'Rate limits that hold across every copy of a backend. <strong>One call decides several limits together</strong>, in memory or in Valkey and Redis, and says which limit refused and when to retry.',
      chips: () => ['Valkey and Redis', 'tapir and http4s'],
      third: { title: 'Stores', slug: 'stores' },
    },
    next: ['getting-started', 'limits', 'stores', 'http'],
    groups: [
      {
        title: 'Start',
        pages: [
          { slug: '', file: 'README.md', sections: ['', 'Why', 'What you get', 'Quick start', 'Share a limit between copies', 'The four calls', 'Count only failures', 'When the store is down', 'HTTP', 'Outgoing calls', 'Metrics', 'Tests'], title: 'Overview' },
          { slug: 'getting-started', file: 'docs/getting-started.md', blurb: 'The first limiter, and a sign-in limit that counts only wrong passwords', description: 'Getting started with limits4s: the modules to add, an in-memory limiter, and a sign-in limit that counts failures and clears them on success.' },
          { slug: 'guides', file: 'docs/README.md', title: 'All guides', description: 'Every limits4s guide and when to read it: limits and algorithms, stores, HTTP, outgoing calls, runtimes, observability and testing.' },
        ],
      },
      {
        title: 'Limits and stores',
        pages: [
          { slug: 'limits', file: 'docs/limits-and-algorithms.md', blurb: 'Token bucket, sliding window or fixed window, costs, and several checks in one call', description: 'Limits in limits4s: token bucket, sliding window and fixed window, how each counts, costs, several checks in one call and reading a decision.' },
          { slug: 'stores', file: 'docs/stores.md', blurb: 'Memory, or Valkey and Redis through the connection you already have', description: 'Stores in limits4s: memory, Valkey and Redis through Lettuce, a redis4cats connection or zio-redis, a client of your own, timeouts and clusters.' },
          { slug: 'runtimes', file: 'docs/runtimes.md', description: 'limits4s on cats-effect, ZIO, Kyo, rapid and ox: the module and the import for each runtime, with the shared store on a Lettuce connection.' },
        ],
      },
      {
        title: 'Around the limiter',
        pages: [
          { slug: 'http', file: 'docs/http.md', blurb: 'tapir and http4s, 429 with Retry-After, and the rate limit header fields', description: 'limits4s over HTTP: a tapir interceptor, http4s middleware, limits by signed-in account, the rate limit header fields and trusted client addresses.' },
          { slug: 'outgoing-calls', file: 'docs/outgoing-calls.md', description: 'Outgoing calls with limits4s: await waits for capacity within a budget, and an http4s client middleware does it for every request it sends.' },
          { slug: 'observability', file: 'docs/observability.md', description: 'Observing limits4s: the events of a limiter, and metrics for decisions, store errors and store time by operation, without caller keys.' },
          { slug: 'testing', file: 'docs/testing.md', description: 'Testing with limits4s: a clock the test moves, a store that fails or stalls on demand, and the contract to run against a store of your own.' },
        ],
      },
      {
        title: 'Reference',
        pages: [
          { slug: 'modules', file: 'README.md', section: 'Modules', also: ['Requirements', 'Limitations'], description: 'Every limits4s module: the core, five runtimes, two stores for Valkey and Redis, tapir, http4s, metrics and the testkit, with the limits.' },
          { slug: 'design', file: 'DESIGN.md' },
          { slug: 'compatibility', file: 'COMPATIBILITY.md' },
          { slug: 'how-it-compares', file: 'README.md', sections: ['How it compares', 'Adopters'], title: 'How it compares', description: 'limits4s next to Bucket4j, the http4s Throttle middleware and upperbound: where the count lives, algorithms, several limits at once and outages.' },
          { slug: 'changelog', file: 'CHANGELOG.md', description: 'Every limits4s release, newest first: what was added, changed and fixed, starting with 1.0.0, the first public release.' },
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
    aliases: { documentation: 'docs/README.md', contributing: 'CONTRIBUTING.md', license: 'LICENSE' },
    legacy: {},
  },
  {
    id: 'oauth4s',
    what: 'OAuth for Scala 3',
    repo: 'Sendline-now/oauth4s',
    ref: 'main',
    description: 'OAuth 2.0 / 2.1 and OpenID Connect client for Scala 3, with Google, Microsoft, Apple and five more providers ready to use.',
    versions: { scala: 'scala3', cats: 'catsEffect', zio: 'zio', kyo: 'kyo', rapid: 'rapid', ox: 'ox' },
    chips: () => [],
    jdk: { base: '17', notes: [['rapid', '21'], ['ox', '21'], ['kyo', '25']] },
    install: { runtime: 'oauth4s-{rt}', modules: ['oauth4s-http-jdk', 'oauth4s-providers'], import: 'oauth4s.runtime.{rt}' },
    installNote: 'An HTTP client goes next to the runtime: <code>java.net.http</code> here, or http4s or sttp. <code>oauth4s-rapid</code> and <code>oauth4s-ox</code> need JDK 21, <code>oauth4s-kyo</code> needs JDK 25; every other module runs on JDK 17.',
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
          { slug: 'coming-from-sttp-oauth2', file: 'docs/coming-from-sttp-oauth2.md', description: 'Moving a Scala 3 service from sttp-oauth2 to oauth4s: the same sttp backend, tokens already stored, stricter defaults, and the calls side by side.' },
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
          { slug: 'runtimes', file: 'docs/runtimes.md', description: 'oauth4s on cats-effect, ZIO, Kyo, rapid, ox, or scala.util.Try with no effect system, and how to write a runtime of your own.' },
          { slug: 'http-clients', file: 'docs/http-clients.md' },
          { slug: 'json-codecs', file: 'docs/json-codecs.md' },
          { slug: 'testing', file: 'docs/testing.md' },
          { slug: 'recipes', file: 'RECIPES.md', blurb: 'A sign-in with a cookie, guarding an API, a provider of your own' },
        ],
      },
      {
        title: 'Reference',
        pages: [
          { slug: 'modules', file: 'README.md', section: 'Modules', also: ['Compatibility'], description: 'Every oauth4s module and its dependencies: a dependency-free core, JWT, OpenID Connect, eight providers, five runtimes, three HTTP clients, three JSON codecs.' },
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
  lead: 'MongoDB, SurrealDB, OpenSearch, ClickHouse, structured logging, Prometheus metrics, durable jobs, OAuth, real services for tests, rate limits and the layer for writing such a library. Choose your runtime once across all eleven libraries.',
  // The libraries the downloadable sign-in demo combines.
  demo: ['mongo4s', 'logging4s', 'metrics4s', 'oauth4s'],
  // Companies that run the libraries in production, as each library's README lists them under Adopters.
  // An adopter's logo is one image, or { dark, light } for a mark drawn for each scheme; square, shown at 40px.
  adopters: [
    {
      name: 'Sendline',
      url: 'https://sendline.now',
      logo: { dark: '/brand/sendline/small-mark-full-dark-120.svg', light: '/brand/sendline/small-mark-full-light-120.svg' },
      about: 'Sendline builds these libraries for its action sports catalog, which covers gear, places, riders and results.',
      libraries: ['testkit4s', 'logging4s', 'metrics4s', 'mongo4s', 'clickhouse4s', 'errand4s', 'limits4s', 'oauth4s'],
    },
  ],
  principles: [
    // each library's README, first paragraph: "core depends on neither" / "no dependency on any of them" / "depends on nothing"
    // / oauth4s "`core` depends on nothing" / clickhouse4s-core and surreal4s-core POMs: only the library's own codec module
    // / opensearch4s README: its only third-party dependency is jsoniter-scala / errand4s-core "depends on neither Mongo nor an effect library"
    ['The core picks no runtime', 'No cats-effect, ZIO, Kyo, rapid or ox in any <code>core</code> module. Runtimes, backends and codecs are separate modules you add.'],
    ['Swap a module, keep the code', 'Changing runtime means one dependency and one <code>given</code> import. The code between them stays the same.'],
    // .github/workflows/ci.yml in all eleven runs mimaReportBinaryIssues; testkit4s 0.1.0 starts with Set.empty and has no docs check yet; limits4s and bridge4s 1.0.0 start with Set.empty and their ExamplesSpec matches every Scala block of the README and guides to a compiled source; the majors of 2026-12-31 start with Set.empty; build.sbt binaryCompatibleWith is 7.0.0 in mongo4s
    // 7.1.0 and logging4s 7.2.0, every release since 1.0.0 in metrics4s 2.1.0 and Set.empty in oauth4s 2.0.0 and errand4s 0.2.0, clickhouse4s and opensearch4s 0.1.0, surreal4s 0.2.0; mongo4s CONTRIBUTING.md "README.md is checked two ways", logging4s
    // ReadmeSnippets.scala and ReadmeReferencesSpec, metrics4s build.sbt compiles it/docs, oauth4s
    // CONTRIBUTING.md "DocsItSpec fails on a block that matches no example", surreal4s ReadmeReferencesSpec, opensearch4s project/DocSnippets.scala; clickhouse4s and errand4s have no such check yet
    ['Compatibility is checked, not promised', 'Every library runs MiMa in CI against the releases it has to stay compatible with; a first or a major release starts a new baseline. Eight of the eleven also check the code in their docs against the code itself.'],
  ],
  // What the libraries stand on: `on` depend on bridge4s in their build.
  base: {
    id: 'bridge4s',
    title: 'One layer under eight libraries',
    text: 'Effects, streams and cancellation come from bridge4s, so they behave the same in every library, and a fix there reaches all of them. Your code does not import it.',
    on: ['metrics4s', 'mongo4s', 'clickhouse4s', 'surreal4s', 'opensearch4s', 'errand4s', 'limits4s', 'oauth4s'],
  },
  // Integration modules, each a dependency of its own; `with` are the libraries on the other side.
  links: [
    { id: 'errand4s', with: ['metrics4s'], text: 'The age of the oldest waiting job, attempts, retries and run time, with a Grafana dashboard.', module: 'errand4s-metrics4s', href: '/errand4s/observability/' },
    { id: 'errand4s', with: ['logging4s'], text: 'Every step of a job in your own logger, without its payload.', module: 'errand4s-logging4s', href: '/errand4s/observability/#logging' },
    { id: 'limits4s', with: ['metrics4s'], text: 'Allowed and refused calls, store errors and latency, with a Grafana dashboard.', module: 'limits4s-metrics4s', href: '/limits4s/observability/' },
    { id: 'clickhouse4s', with: ['metrics4s'], text: 'Time and outcome of every operation, the wait for a connection and the insert buffers.', module: 'clickhouse4s-metrics4s', href: '/clickhouse4s/observation/#logging4s-and-metrics4s' },
    { id: 'clickhouse4s', with: ['logging4s'], text: 'Failures at Warn, everything else at Debug, with the ClickHouse error code.', module: 'clickhouse4s-logging4s', href: '/clickhouse4s/observation/#logging4s-and-metrics4s' },
    { id: 'testkit4s', with: ['mongo4s', 'clickhouse4s', 'limits4s'], text: 'Real MongoDB, ClickHouse and Valkey for your tests, one container for the whole run.', module: 'testkit4s-testcontainers', href: '/testkit4s/services/' },
  ],
  together: [
    {
      // errand4s docs/transactions.md; errand4s-mongo4s depends on mongo4s-core
      pair: ['errand4s', 'mongo4s'],
      title: 'A job that commits with your data',
      text: 'errand4s keeps its jobs in MongoDB through mongo4s. Enqueue one inside a mongo4s transaction, and it is saved together with the order or not at all. There is no broker and no outbox to run.',
      link: { href: '/errand4s/transactions/', text: 'Transactions in errand4s' },
      example: 'transaction',
    },
    {
      // metrics4s README, Integrations: MongoMetrics(...).register[IO], listeners.applyTo(MongoClientSettings.builder()),
      // "mongo4s through MongoClientResource.fromSettings"
      pair: ['metrics4s', 'mongo4s'],
      title: 'A client that reports its own latency',
      text: '<code>metrics4s-mongo</code> listens to the MongoDB driver. Build a mongo4s client from these settings, and the time of every command, the failures and the connection pool become Prometheus series.',
      link: { href: '/metrics4s/integrations/', text: 'metrics4s integrations' },
      example: 'reporting',
    },
  ],
};
