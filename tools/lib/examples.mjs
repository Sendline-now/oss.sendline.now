import { dependencies, installation, unscoped } from '../../theme/dependencies.js';

export const spec = ({ lib, facts }) => ({
  id: lib.id, version: facts.version, organization: facts.organization, scala: facts.scala,
  install: lib.install, java: { base: lib.jdk.base, ...Object.fromEntries(lib.jdk.notes) }, runtimes: facts.runtimes,
});

const effects = {
  cats: { type: 'IO', stream: 'CatsStream[IO]', imports: ['cats.effect.IO', 'cats.effect.unsafe.implicits.global'], run: 'program.unsafeRunSync()' },
  zio: { type: 'Task', stream: 'ZioStream', imports: ['zio.Task', 'zio.{Runtime, Unsafe}'], run: 'Unsafe.unsafe { implicit u =>\n  Runtime.default.unsafe.run(program).getOrThrowFiberFailure()\n}' },
  kyo: { type: 'KIO', stream: 'KStream', imports: ['kyo.*', 'kyo.AllowUnsafe.embrace.danger'], run: 'KyoApp.Unsafe.runAndBlock(Duration.Infinity)(program).getOrThrow' },
  rapid: { type: 'Task', stream: 'RapidStream', imports: ['rapid.Task'], run: 'program.sync()' },
};

export const descriptions = {
  mongo4s: 'Write a user and find it by a typed field in an in-memory collection. No MongoDB server required.',
  logging4s: 'Print a structured user record with the console backend. Look for the nested user object in stdout.',
  metrics4s: 'Increment a counter, scrape a local Prometheus endpoint and print the sign_ins_total sample.',
  oauth4s: 'Sign in as user-1 against a temporary OpenID Connect provider on loopback. No account or credentials required.',
  clickhouse4s: 'Run an aggregate and decode its row, checked against the result header, into a case class. A scripted peer speaks the Native protocol on loopback, so no ClickHouse server is required.',
  surreal4s: 'Follow a typed edge from a rider to the machines they rode. A scripted transport answers, so no SurrealDB server is required.',
  opensearch4s: 'Search an index by its typed fields and decode the documents found. A fake backend answers, so no OpenSearch server is required.',
  errand4s: 'Enqueue a job and let a Runner handle it. The store is in memory, so no MongoDB server is required.',
  limits4s: 'Send three letters to one address under a limit of two an hour, and see the third refused. The counters are in memory, so no Valkey or Redis server is required.',
  bridge4s: 'Ask a slow primary and a replica at the same time and take the first answer. The method is written once for every runtime; nothing outside the program is required.',
  testkit4s: 'Ask for a Valkey twice and get one container, which stops when the program ends. This one starts a real container, so Docker has to be running.',
  service: 'Sign in with a local OpenID Connect provider, save the verified identity in memory, log the result and scrape the Prometheus counter. Both servers stop after one request cycle.',
};

const indent = (text, n) => text.replace(/^.+/gm, (line) => ' '.repeat(n) + line);
const block = (imports) => imports.map((name) => 'import ' + name).sort((a, b) => a.length - b.length).join('\n');

// How each runtime acquires a client for the length of a block.
const withClient = (resource, args) => ({
  cats: (F, text) => `${resource}.fromBackend[${F}](${args}).use { client =>\n${indent(text, 2)}\n}`,
  zio: (F, text) => `ZIO.scoped {\n  ${resource}.fromBackend(${args}).flatMap { client =>\n${indent(text, 4)}\n  }\n}`,
  kyo: (F, text) => `Scope.run {\n  ${resource}.fromBackend(${args}).map { client =>\n${indent(text, 4)}\n  }\n}`,
  rapid: (F, text) => `${resource}.fromBackend(${args}) { client =>\n${indent(text, 2)}\n}`,
});

// Each card shows the same method that the downloadable program calls.
const methods = {
  mongo4s: (F) => `def save(user: User): ${F}[Option[User]] =
  val key = Field.of[User, String](_.subject)
  for
    _     <- users.insertOne(user)
    saved <- users.find(key.equalTo(user.subject)).first
  yield saved`,
  logging4s: (F) => `final case class User(id: Int, name: String) derives Loggable

def logUser(user: User): ${F}[Unit] =
  for
    log <- Logging.create[${F}]("Users")
    _   <- log.info("user created", user)
  yield ()`,
  metrics4s: (F) => `def recordSignIn: ${F}[Unit] =
  val total = Counter("sign_ins", "Successful sign-ins")
  for
    count <- metrics.register(total)
    _     <- count.inc()
  yield ()`,
  oauth4s: (F) => `def signIn(client: OidcClient[${F}]): ${F}[String] =
  for
    flow     <- client.authorize(redirect)
    url      = server.approve(flow.url)
    callback = AuthorizationCallback.fromUrl(url)
    tokens   <- client.complete(flow, callback)
  yield tokens.identity.subject`,
  clickhouse4s: (F) => `def countVisitors: ${F}[UInt64] =
  val query = sql"SELECT uniq(visitor) AS visitors FROM page_views"
  for
    stats <- client.query[Stats](query).one
  yield stats.visitors`,
  surreal4s: (F) => `def machinesOf(rider: RecordId[Rider]): ${F}[Vector[String]] =
  val rode = Edge[Rider, Rode, Machine]("rode")
  for
    found <- client.select(rider -> rode -> machines).all
  yield found.map(_.value.model)`,
  opensearch4s: (F) => `def booksSince(year: Int): ${F}[List[Book]] =
  val query = Books.tags === "sf" && Books.year.gte(year)
  for
    found <- books.search(query).sort(Books.year.desc).run
  yield found.documents`,
  errand4s: (F) => `def welcome(email: String): ${F}[RunId] =
  val letter = sendLetter(email)
  for
    queued <- errands.enqueueAuto(letter)
  yield queued.id`,
  testkit4s: (F, runtime) => `def sameContainer: ${held('Boolean', runtime)} =
  val valkey = ${acquired[runtime.id]}
  for
    first  <- valkey
    second <- valkey
  yield first == second`,
  limits4s: (F) => `def deliver(address: String): ${F}[Decision] =
  val perAddress =
    Limit.slidingWindow("letters-per-address", 2, 1.hour)
  for
    decision <- limiter.attempt(perAddress.forKey(address))
  yield decision`,
  bridge4s: (F) => `def fastest[F[*]: AsyncEffect, A](a: F[A], b: F[A]): F[A] =
  for
    first <- AsyncEffect[F].race(a, b)
  yield first.merge

def answer: ${F}[String] = fastest(primary, replica)`,
};

// testkit4s has no effect type of its own: a service is acquired in the runtime's own terms.
const acquired = {
  cats: 'ValkeyContainer.default.resource[IO]().use(IO.pure)',
  zio: 'ZIO.scoped(ValkeyContainer.default.scoped())',
  kyo: 'Scope.run(ValkeyContainer.default.scoped())',
  rapid: 'ValkeyContainer.default.use()(Task.pure)',
};

const held = (type, runtime) =>
  runtime.id === 'kyo' ? `${type} < (Async & Abort[ServiceUnavailable])` : `${effects[runtime.id].type}[${type}]`;

const kyoTypes = {
  mongo4s: 'mongo4s.kyo.KIO', logging4s: 'logging4s.kyo.KIO',
  metrics4s: 'metrics4s.runtime.kyo.KIO', oauth4s: 'oauth4s.runtime.kyo.KIO',
  clickhouse4s: 'clickhouse4s.runtime.kyo.KIO', surreal4s: 'surreal4s.runtime.kyo.KIO',
  opensearch4s: 'opensearch4s.runtime.kyo.KIO', errand4s: 'errand4s.runtime.kyo.KIO',
  limits4s: 'limits4s.runtime.kyo.KIO', bridge4s: 'bridge4s.KIO',
};

const effectImport = (id, runtime) => runtime.id === 'kyo' ? kyoTypes[id] ?? effects.kyo.imports[0] : effects[runtime.id].imports[0];

const discover = `val client = OidcClient.discover[Direct](
  server.issuer,
  server.clientId,
  ClientAuthentication.SecretBasic(server.clientSecret)
)`;

const scrape = `val exporter = PrometheusExporter.allocated[Direct]("127.0.0.1", 0, registry).toScope
val url      = URI.create(s"http://127.0.0.1:\${exporter.port}/metrics").toURL
val sample   = Using.resource(Source.fromURL(url)) { input =>
  input.getLines()
    .find(_.startsWith("sign_ins_total "))
    .getOrElse(sys.error("Missing counter"))
}
println(sample)`;

// ox has no effect value: a method takes the scope and returns its result.
const direct = {
  mongo4s: {
    imports: ['ox.Ox'],
    method: `def save(user: User)(using Ox): Option[User] =
  val key = Field.of[User, String](_.subject)
  val _   = users.insertOne(user)
  users.find(key.equalTo(user.subject)).first`,
    program: {
      testkits: ['mongo4s'],
      local: ['mongo4s.Field', 'mongo4s.ox.{Direct, DirectFlow}', 'mongo4s.bson.direct.WireCodec', 'mongo4s.testkit.FakeMongoCollection'],
      setup: `final case class User(issuer: String, subject: String) derives WireCodec

val user  = User("https://example.org", "user-1")
val users = FakeMongoCollection.direct[Direct, DirectFlow, User]()`,
      run: 'val saved = save(user)\nrequire(saved.contains(user))\nprintln(saved)',
    },
  },
  bridge4s: {
    imports: ['ox.Ox'],
    method: `def fastest[F[*]: AsyncEffect, A](a: F[A], b: F[A]): F[A] =
  for
    first <- AsyncEffect[F].race(a, b)
  yield first.merge

def answer(using Ox): String =
  fastest[Direct, String](primary, replica)`,
    program: {
      java: ['scala.concurrent.duration.{DurationInt, FiniteDuration}'],
      ox: ['ox.sleep'],
      local: ['bridge4s.syntax.*', 'bridge4s.{AsyncEffect, Direct}'],
      setup: `def ask(from: String, delay: FiniteDuration)(using Ox): String =
  sleep(delay)
  s"from the $from"

def primary(using Ox): String = ask("primary", 2.seconds)
def replica(using Ox): String = ask("replica", 50.millis)`,
      run: 'println(answer)',
    },
  },
  testkit4s: {
    imports: ['ox.Ox'],
    method: `def sameContainer(using Ox): Boolean =
  val first  = ValkeyContainer.default.scoped()
  val second = ValkeyContainer.default.scoped()
  first == second`,
    program: { local: ['testkit4s.testcontainers.ValkeyContainer'], run: 'println(s"one container: $sameContainer")' },
  },
  logging4s: {
    imports: ['ox.Ox'],
    method: `final case class User(id: Int, name: String) derives Loggable

def logUser(user: User)(using Ox): Unit =
  val log = Logging.create[Direct]("Users")
  log.info("user created", user)`,
    program: { local: ['logging4s.ox.Direct', 'logging4s.core.{Loggable, Logging}'], run: 'logUser(User(1, "John"))' },
  },
  metrics4s: {
    imports: ['ox.Ox'],
    method: `def recordSignIn(using Ox): Unit =
  val total = Counter("sign_ins", "Successful sign-ins")
  val count = metrics.register(total)
  count.inc()`,
    program: {
      java: ['java.net.URI', 'scala.io.Source', 'scala.util.Using'],
      ox: ['io.prometheus.metrics.model.registry.PrometheusRegistry'],
      local: ['metrics4s.Counter', 'metrics4s.runtime.ox.Direct', 'metrics4s.prometheus.{PrometheusExporter, PrometheusMetrics}'],
      givens: ['metrics4s.runtime.ox.syntax.given'],
      setup: `val registry = PrometheusRegistry()
val metrics  = PrometheusMetrics[Direct](registry)`,
      run: `recordSignIn\n${scrape}`,
    },
  },
  oauth4s: {
    imports: ['ox.Ox'],
    method: `def signIn(client: OidcClient[Direct])(using Ox): String =
  val flow     = client.authorize(redirect)
  val url      = server.approve(flow.url)
  val callback = AuthorizationCallback.fromUrl(url)
  client.complete(flow, callback).identity.subject`,
    program: {
      testkits: ['oauth4s'],
      local: ['oauth4s.{AuthorizationCallback, ClientAuthentication, RedirectUri}', 'oauth4s.runtime.ox.Direct', 'oauth4s.http.HttpClient',
        'oauth4s.http.jdk.JdkHttpClient', 'oauth4s.oidc.OidcClient', 'oauth4s.testkit.FakeAuthorizationServer'],
      setup: `given HttpClient[Direct] = JdkHttpClient[Direct]()

val redirect = RedirectUri("http://127.0.0.1/callback")
val server   = FakeAuthorizationServer.start()`,
      run: `${discover}\nprintln(signIn(client))`,
      close: 'server.close()',
    },
  },
  clickhouse4s: {
    imports: ['ox.Ox'],
    method: `def countVisitors(using Ox): UInt64 =
  val query = sql"SELECT uniq(visitor) AS visitors FROM page_views"
  client.query[Stats](query).one.visitors`,
    program: {
      testkits: ['clickhouse4s'],
      local: ['clickhouse4s.sql.*', 'clickhouse4s.codec.{RowDecoder, UInt64}', 'clickhouse4s.testkit.NativePeer',
        'clickhouse4s.backend.native.{Native, NativeSettings}', 'clickhouse4s.runtime.ox.ClickHouseClientResource'],
      setup: `final case class Stats(visitors: UInt64) derives RowDecoder

def answer(peer: NativePeer): Unit =
  peer.request()
  peer.data("visitors", "UInt64", Some(42L))
  peer.end()`,
      around: ['NativePeer.serve(answer) { port =>', '}'],
      open: `val backend = Native(NativeSettings("127.0.0.1", port = port, tls = false))
val client  = ClickHouseClientResource.fromBackend(backend)`,
      run: 'println(countVisitors.decimalString)',
    },
  },
  surreal4s: {
    imports: ['ox.Ox'],
    method: `def machinesOf(rider: RecordId[Rider])(using Ox): Vector[String] =
  val rode = Edge[Rider, Rode, Machine]("rode")
  client.select(rider -> rode -> machines).all.map(_.value.model)`,
    program: {
      testkits: ['surreal4s'],
      local: ['surreal4s.*', 'surreal4s.codec.SurrealCodec', 'surreal4s.testkit.ScriptedTransport', 'surreal4s.runtime.ox.{Direct, DirectFlow}'],
      setup: `final case class Rider(name: String) derives SurrealCodec
final case class Machine(model: String) derives SurrealCodec
final case class Rode(season: Int) derives SurrealCodec

val riders   = Table[Rider]("rider")
val machines = Table[Machine]("machine")

val transport = ScriptedTransport()
val client    = transport.client[Direct, DirectFlow]()`,
      run: `transport.onMethod("query") { _ =>
  val machine = SurrealValue.obj(
    "id"    -> SurrealValue.RecordIdVal("machine", RecordKey.Str("crf450")),
    "model" -> SurrealValue.Str("CRF450R")
  )
  Right(ScriptedTransport.okQueryResult(SurrealValue.arr(machine)))
}
println(machinesOf(riders.id("jett")))`,
    },
  },
  opensearch4s: {
    imports: ['ox.Ox'],
    method: `def booksSince(year: Int)(using Ox): List[Book] =
  val query = Books.tags === "sf" && Books.year.gte(year)
  books.search(query).sort(Books.year.desc).run.documents`,
    program: {
      testkits: ['opensearch4s'],
      local: ['opensearch4s.Index', 'opensearch4s.json.{JsonCodec, RawJson}', 'opensearch4s.testkit.{Answer, FakeBackend}',
        'opensearch4s.runtime.ox.OpenSearchClientResource'],
      setup: `final case class Book(id: String, title: String, year: Int, tags: List[String]) derives JsonCodec

object Books extends Index[Book, String]("books", _.id):
  val title = field.text(_.title)
  val year  = field.number(_.year)
  val tags  = field.keyword(_.tags)

val dune    = Book("1", "Dune", 1965, List("sf"))
val backend = FakeBackend.inOrder(Answer.hits(RawJson.of(dune).text))`,
      open: `val client = OpenSearchClientResource.fromBackend(FakeBackend.Settings, backend)
val books  = client.index(Books)`,
      run: 'booksSince(1960).foreach(book => println(book.title))',
    },
  },
  errand4s: {
    imports: ['ox.Ox'],
    method: `def welcome(email: String)(using Ox): RunId =
  errands.enqueueAuto(sendLetter(email)).id`,
    program: {
      testkits: ['errand4s'],
      java: ['scala.concurrent.duration.DurationInt'],
      ox: ['ox.{forkDiscard, sleep}'],
      local: ['errand4s.{Errand, RunId, Runner}', 'errand4s.runtime.ox.Direct', 'errand4s.testkit.{InMemoryErrands, ManualClock}'],
      givens: ['errand4s.testkit.InMemoryInstances.given'],
      setup: `val errands    = InMemoryErrands[Direct, Any](ManualClock())
val sendLetter = Errand[String]("send-letter")

val runner = Runner(errands)
  .handle(sendLetter)(run => println(s"sending to \${run.payload}"))
  .pollEvery(50.millis)`,
      run: `val id = welcome("ada@example.com")
forkDiscard(runner.run)
sleep(1.second)
println(errands.inspect(id).map(_.state))`,
    },
  },
  limits4s: {
    imports: ['ox.Ox'],
    method: `def deliver(address: String)(using Ox): Decision =
  val perAddress =
    Limit.slidingWindow("letters-per-address", 2, 1.hour)
  limiter.attempt(perAddress.forKey(address))`,
    program: {
      java: ['scala.concurrent.duration.DurationInt'],
      local: ['limits4s.{Decision, Limit, Limiter}', 'limits4s.runtime.ox.Direct'],
      setup: 'val limiter = Limiter.inMemory[Direct]',
      run: `val decisions = List.fill(3)(deliver("ada@example.com"))
decisions.last match
  case no: Decision.Refused => println(s"refused by \${no.blocker.limit.name}")
  case _: Decision.Allowed  => println("allowed")`,
    },
  },
  service: {
    imports: ['ox.Ox'],
    method: `def signIn(client: OidcClient[Direct])(using Ox): User =
  val flow     = client.authorize(redirect, AuthorizationOptions.scoped("email"))
  val callback = AuthorizationCallback.fromUrl(server.approve(flow.url))
  val identity = client.complete(flow, callback).identity
  val user     = User(identity.issuer, identity.subject)

  val _ = users.insertOne(user)
  Logging.create[Direct]("SignIn").info("user signed in", user)
  metrics.register(Counter("sign_ins", "Successful sign-ins")).inc()
  user`,
    program: {
      testkits: ['mongo4s', 'oauth4s'],
      java: ['java.net.URI', 'scala.io.Source', 'scala.util.Using'],
      ox: ['io.prometheus.metrics.model.registry.PrometheusRegistry'],
      local: ['mongo4s.Field', 'mongo4s.ox.{Direct, DirectFlow}', 'mongo4s.bson.direct.WireCodec', 'mongo4s.testkit.FakeMongoCollection',
        'logging4s.core.{Loggable, Logging}', 'metrics4s.Counter', 'metrics4s.prometheus.{PrometheusExporter, PrometheusMetrics}',
        'oauth4s.{AuthorizationCallback, AuthorizationOptions, ClientAuthentication, RedirectUri}', 'oauth4s.http.HttpClient',
        'oauth4s.http.jdk.JdkHttpClient', 'oauth4s.oidc.OidcClient', 'oauth4s.testkit.FakeAuthorizationServer'],
      givens: ['metrics4s.runtime.ox.syntax.given'],
      setup: `final case class User(issuer: String, subject: String) derives WireCodec, Loggable

given HttpClient[Direct] = JdkHttpClient[Direct]()

val redirect = RedirectUri("http://127.0.0.1/callback")
val server   = FakeAuthorizationServer.start()
val users    = FakeMongoCollection.direct[Direct, DirectFlow, User]()
val registry = PrometheusRegistry()
val metrics  = PrometheusMetrics[Direct](registry)`,
      run: `${discover}
val user  = signIn(client)
val key   = Field.of[User, String](_.subject)
val saved = users.find(key.equalTo(user.subject)).first
require(saved.contains(user))
println(saved)
println(user.subject)
${scrape}`,
      close: 'server.close()',
    },
  },
};

const directCard = (id) => `${block(direct[id].imports)}\n\n${direct[id].method}`;

function directExample(libraries, runtime) {
  const id = libraries.length === 1 ? libraries[0].id : 'service';
  const { modules: scoped, imports, jdk, scala } = installation(libraries, runtime, 'console');
  const modules = unscoped(scoped);
  const { imports: own, method, program } = direct[id];
  const { testkits = [], java = [], ox = [], givens = [], around, open, close, run } = program;
  for (const { id: name, organization, version } of libraries.filter((lib) => testkits.includes(lib.id))) {
    modules.push({ name: `${name}-testkit`, organization, version });
  }
  const isOurs = (name) => libraries.some((lib) => name.startsWith(`${lib.id}.`));
  const local = [...new Set([...own.filter(isOurs), ...program.local])];
  // A method that needs the client of its scope is defined inside it.
  const inside = `supervised {\n${indent(open ? `${open}\n\n${method}\n\n${run}` : run, 2)}\n}`;
  const held = around ? `${around[0]}\n${indent(inside, 2)}\n${around[1]}` : inside;
  const body = close ? `try\n${indent(held, 2)}\nfinally ${close}` : held;
  const source = [
    `//> using scala ${scala}\n${dependencies(modules, 'cli')}`,
    java.length && block(java), block([...own.filter((name) => !isOurs(name)), ...ox, 'ox.supervised']), block(local),
    [...imports.split('\n'), ...givens.map((name) => `import ${name}`)].sort((a, b) => a.length - b.length).join('\n'),
    program.setup, !open && method, `@main def demo(): Unit =\n${indent(body, 2)}`,
  ].filter(Boolean).join('\n\n') + '\n';
  return { name: `${id}-${runtime.id}.scala`, source, jdk };
}

export const cardExample = (id, runtime) => runtime.id === 'ox' ? directCard(id) :
  `import ${effectImport(id, runtime)}\n\n${methods[id](effects[runtime.id].type, runtime)}`;

const reportingClient = (runtime) => runtime.id === 'ox' ? `import metrics4s.runtime.ox.Direct

val collections = List("users", "events")
val listeners = MongoMetrics(collections).register[Direct]
val settings =
  val builder = MongoClientSettings.builder()
  listeners.applyTo(builder).build()` : `import ${effectImport('metrics4s', runtime)}

val collections = List("users", "events")
val settings = MongoMetrics(collections)
  .register[${effects[runtime.id].type}]
  .map { listeners =>
    val builder = MongoClientSettings.builder()
    listeners.applyTo(builder).build()
  }`;

const reportingClientProgram = (libs, runtime) => {
  const lib = libs.metrics4s;
  const { modules, imports, scala } = installation([lib], runtime);
  modules.push({ name: 'metrics4s-mongo', organization: lib.organization, version: lib.version });
  return `//> using scala ${scala}
${dependencies(modules, 'cli')}

import com.mongodb.MongoClientSettings

import metrics4s.Metrics
import metrics4s.mongo.MongoMetrics

${imports}

def demo(using ${runtime.id === 'ox' ? 'Metrics[metrics4s.runtime.ox.Direct], ox.Ox' : `Metrics[${effectImport('metrics4s', runtime)}]`}) =
${indent(reportingClient(runtime), 2)}
  settings
`;
};

const jobInTransaction = (runtime) => runtime.id === 'ox' ? `import ox.Ox

def place(order: Order)(using Ox): RunId =
  client.withTransaction {
    val _ = orders.insertOne(order)
    errands.enqueue(sendReceipt(order.id)).id
  }` : `import ${effectImport('errand4s', runtime)}

def place(order: Order): ${effects[runtime.id].type}[RunId] =
  client.withTransaction {
    for
      _      <- orders.insertOne(order)
      queued <- errands.enqueue(sendReceipt(order.id))
    yield queued.id
  }`;

const mongoStreams = { cats: 'CatsStream[IO]', zio: 'ZioStream', kyo: 'KStream', rapid: 'RapidStream', ox: 'DirectFlow' };

const jobInTransactionProgram = (libs, runtime) => {
  const { modules, imports, scala } = installation([libs.mongo4s, libs.errand4s], runtime);
  const F = effects[runtime.id]?.type ?? 'Direct';
  const stream = mongoStreams[runtime.id];
  return `//> using scala ${scala}
${dependencies(modules, 'cli')}

import mongo4s.bson.direct.WireCodec
import mongo4s.{MongoClient, MongoCollection}
import mongo4s.${runtime.id}.${runtime.id === 'ox' ? '{Direct, DirectFlow}' : stream.replace(/\[.*/, '')}

import errand4s.{Errand, RunId}
import errand4s.mongo.MongoErrands

${imports}
import errand4s.mongo.MongoInstances.given

${indent(jobInTransaction(runtime).split('\n')[0], 0)}

final case class Order(id: String, total: Double) derives WireCodec

val sendReceipt = Errand[String]("send-receipt")

final class Checkout(client: MongoClient[${F}, ${stream}], orders: MongoCollection[${F}, ${stream}, Order], errands: MongoErrands.Posting[${F}]):
${indent(jobInTransaction(runtime).split('\n').slice(2).join('\n'), 2)}
`;
};

// The hub shows only the snippets. In a program like these they compile, which is what check-examples.mjs does.
export const integrations = {
  reporting: { snippet: reportingClient, program: reportingClientProgram },
  transaction: { snippet: jobInTransaction, program: jobInTransactionProgram },
};

export function example(libraries, runtime) {
  if (runtime.id === 'ox') return directExample(libraries, runtime);
  const ids = libraries.map((lib) => lib.id);
  const id = ids.length === 1 ? ids[0] : 'service';
  const mongo = ids.includes('mongo4s');
  const logging = ids.includes('logging4s');
  const oauth = ids.includes('oauth4s');
  const metrics = ids.includes('metrics4s');
  const { modules: scoped, imports, jdk, scala } = installation(libraries, runtime, 'console');
  const modules = unscoped(scoped);
  const { type: F, stream, run, imports: external } = effects[runtime.id];
  const local = [];
  const java = [];
  const thirdParty = [...external];
  const setup = [];
  const steps = [];
  const extra = (lib) => {
    const { organization, version } = libraries.find((l) => l.id === lib);
    modules.push({ name: lib + '-testkit', organization, version });
  };
  if (runtime.id === 'kyo') local.push(kyoTypes[ids[0]] ?? 'testkit4s.ServiceUnavailable');
  const service = id === 'service';

  if (oauth) {
    extra('oauth4s');
    local.push('oauth4s.{AuthorizationCallback, AuthorizationOptions, ClientAuthentication, RedirectUri}',
      'oauth4s.http.HttpClient', 'oauth4s.http.jdk.JdkHttpClient', 'oauth4s.oidc.OidcClient', 'oauth4s.testkit.FakeAuthorizationServer');
    setup.push(`given HttpClient[${F}] = JdkHttpClient[${F}]()
val redirect = RedirectUri("http://127.0.0.1/callback")`);
    steps.push(`client <- OidcClient.discover[${F}](
  server.issuer,
  server.clientId,
  ClientAuthentication.SecretBasic(server.clientSecret)
)`);
    steps.push(service
      ? `flow     <- client.authorize(redirect, AuthorizationOptions.scoped("email"))
callback  = AuthorizationCallback.fromUrl(server.approve(flow.url))
tokens   <- client.complete(flow, callback)`
      : 'subject <- signIn(client)');
  }
  if (id === 'surreal4s') {
    extra('surreal4s');
    local.push('surreal4s.*', 'surreal4s.codec.SurrealCodec', 'surreal4s.testkit.ScriptedTransport', `surreal4s.runtime.${runtime.id}.${stream.split('[')[0]}`);
    setup.push(`final case class Rider(name: String) derives SurrealCodec
final case class Machine(model: String) derives SurrealCodec
final case class Rode(season: Int) derives SurrealCodec`);
    setup.push(`val riders   = Table[Rider]("rider")
val machines = Table[Machine]("machine")`);
    setup.push(`val transport = new ScriptedTransport()
transport.onMethod("query") { _ =>
  val machine = SurrealValue.obj(
    "id"    -> SurrealValue.RecordIdVal("machine", RecordKey.Str("crf450")),
    "model" -> SurrealValue.Str("CRF450R")
  )
  Right(ScriptedTransport.okQueryResult(SurrealValue.arr(machine)))
}
val client = transport.client[${F}, ${stream}]()`);
    steps.push('models <- machinesOf(riders.id("jett"))');
  }
  if (mongo) {
    const derives = logging ? 'WireCodec, Loggable' : 'WireCodec';
    setup.push(`final case class User(issuer: String, subject: String) derives ${derives}`);
    if (oauth) steps.push('user = User(tokens.identity.issuer, tokens.identity.subject)');
    else setup.push('val user = User("https://example.org", "user-1")');
    extra('mongo4s');
    local.push('mongo4s.Field', 'mongo4s.bson.direct.WireCodec', 'mongo4s.testkit.FakeMongoCollection', `mongo4s.${runtime.id}.${stream.split('[')[0]}`);
    setup.push(`val users = FakeMongoCollection.direct[${F}, ${stream}, User]()`);
    steps.push(service
      ? `key    = Field.of[User, String](_.subject)
_     <- users.insertOne(user)
saved <- users.find(key.equalTo(user.subject)).first`
      : 'saved <- save(user)');
  }
  if (logging) {
    local.push('logging4s.core.{Loggable, Logging}');
    const loggingEffect = runtime.id === 'kyo' ? 'logging4s.kyo.KIO' : F;
    if (service) steps.push(`log <- Logging.create[${loggingEffect}]("SignIn")
_   <- log.info("user signed in", user)`);
  }
  if (metrics) {
    java.push('java.net.URI', 'scala.io.Source', 'scala.util.Using');
    thirdParty.push('io.prometheus.metrics.model.registry.PrometheusRegistry');
    local.push('metrics4s.Counter', 'metrics4s.prometheus.{PrometheusExporter, PrometheusMetrics}');
    setup.push(`val registry = PrometheusRegistry()
val metrics = PrometheusMetrics[${F}](registry)`);
    steps.push(service
      ? `count <- metrics.register(Counter("sign_ins", "Successful sign-ins"))
_     <- count.inc()`
      : '_ <- recordSignIn');
    steps.push(`sample <- PrometheusExporter.allocated[${F}]("127.0.0.1", 0, registry).use { exporter =>
  metrics4s.Effect[${F}].delay {
    val url = URI.create(s"http://127.0.0.1:\${exporter.port}/metrics").toURL
    Using.resource(Source.fromURL(url)) { input =>
      input.getLines()
        .find(_.startsWith("sign_ins_total "))
        .getOrElse(sys.error("Missing counter"))
    }
  }
}`);
  }
  const result = [
    mongo && 'require(saved.contains(user))',
    mongo && 'println(saved)',
    oauth && (service ? 'println(tokens.identity.subject)' : 'println(subject)'),
    id === 'surreal4s' && 'println(models)',
    id === 'errand4s' && 'println(run.map(_.state))',
    id === 'testkit4s' && 'println(s"one container: $same")',
    id === 'limits4s' && 'third match\n  case no: Decision.Refused => println(s"refused by ${no.blocker.limit.name}")\n  case _: Decision.Allowed  => println("allowed")',
    id === 'bridge4s' && 'println(text)',
    metrics && 'println(sample)',
  ].filter(Boolean).join('\n');
  if (id === 'clickhouse4s') {
    extra('clickhouse4s');
    if (runtime.id === 'zio') thirdParty.push('zio.ZIO');
    local.push('clickhouse4s.sql.*', 'clickhouse4s.codec.{RowDecoder, UInt64}', 'clickhouse4s.testkit.NativePeer',
      'clickhouse4s.backend.native.{Native, NativeSettings}', `clickhouse4s.runtime.${runtime.id}.ClickHouseClientResource`);
    setup.push('final case class Stats(visitors: UInt64) derives RowDecoder');
    setup.push('val backend = Native(NativeSettings("127.0.0.1", port = port, tls = false))');
  } else if (id === 'opensearch4s') {
    extra('opensearch4s');
    if (runtime.id === 'zio') thirdParty.push('zio.ZIO');
    local.push('opensearch4s.Index', 'opensearch4s.json.{JsonCodec, RawJson}', 'opensearch4s.testkit.{Answer, FakeBackend}',
      `opensearch4s.runtime.${runtime.id}.OpenSearchClientResource`);
    setup.push('final case class Book(id: String, title: String, year: Int, tags: List[String]) derives JsonCodec');
    setup.push(`object Books extends Index[Book, String]("books", _.id):
  val title = field.text(_.title)
  val year  = field.number(_.year)
  val tags  = field.keyword(_.tags)`);
    setup.push(`val dune = Book("1", "Dune", 1965, List("sf"))
val backend = FakeBackend.inOrder(Answer.hits(RawJson.of(dune).text))`);
  } else if (id === 'errand4s') {
    extra('errand4s');
    java.push('scala.concurrent.duration.DurationInt');
    local.push('errand4s.{Effect, Errand, RunId, Runner}', 'errand4s.testkit.{InMemoryErrands, ManualClock}', 'errand4s.testkit.InMemoryInstances.given');
    setup.push(`val effect = summon[Effect[${F}]]
val errands = InMemoryErrands[${F}, Any](ManualClock())
val sendLetter = Errand[String]("send-letter")
val runner = Runner(errands)
  .handle(sendLetter)(run => effect.delay(println(s"sending to \${run.payload}")))
  .pollEvery(50.millis)`);
    setup.push(methods[id](F));
    steps.push(`id      <- welcome("ada@example.com")
running <- effect.start(runner.run)
_       <- effect.sleep(1.second)
_       <- running.cancel
run     <- errands.inspect(id)`);
  } else if (id === 'testkit4s') {
    // testkit4s-cats needs only cats-effect-kernel, and a program that runs an IO needs the rest.
    if (runtime.id === 'cats') modules.push({ name: 'cats-effect', organization: 'org.typelevel', version: libraries[0].runtimes.cats });
    if (runtime.id === 'zio') thirdParty.push('zio.ZIO');
    local.push('testkit4s.testcontainers.ValkeyContainer');
    setup.push(methods[id](F, runtime));
    steps.push('same <- sameContainer');
  } else if (id === 'limits4s') {
    // limits4s-cats needs only cats-effect-kernel, and a program that runs an IO needs the rest.
    if (runtime.id === 'cats') modules.push({ name: 'cats-effect', organization: 'org.typelevel', version: libraries[0].runtimes.cats });
    java.push('scala.concurrent.duration.DurationInt');
    local.push('limits4s.{Decision, Limit, Limiter}');
    setup.push(`val limiter = Limiter.inMemory[${F}]`);
    setup.push(methods[id](F));
    steps.push(`_     <- deliver("ada@example.com")
_     <- deliver("ada@example.com")
third <- deliver("ada@example.com")`);
  } else if (id === 'bridge4s') {
    // bridge4s-cats needs only cats-effect-kernel, and a program that runs an IO needs the rest.
    if (runtime.id === 'cats') modules.push({ name: 'cats-effect', organization: 'org.typelevel', version: libraries[0].runtimes.cats });
    java.push('scala.concurrent.duration.{DurationInt, FiniteDuration}');
    local.push('bridge4s.AsyncEffect', 'bridge4s.syntax.*');
    setup.push(`val effect = AsyncEffect[${F}]
def ask(from: String, delay: FiniteDuration): ${F}[String] =
  effect.map(effect.sleep(delay))(_ => s"from the $from")
val primary = ask("primary", 2.seconds)
val replica = ask("replica", 50.millis)`);
    setup.push(methods[id](F));
    steps.push('text <- answer');
  } else if (!service) setup.push(methods[id](F));
  const logic = id === 'logging4s' ? 'logUser(User(1, "John"))'
    : id === 'opensearch4s' ? withClient('OpenSearchClientResource', 'FakeBackend.Settings, backend')[runtime.id](F, `val books = client.index(Books)\n\n${methods[id](F)}\n\nfor\n  found <- booksSince(1960)\nyield found.foreach(book => println(book.title))`)
    : id === 'clickhouse4s' ? withClient('ClickHouseClientResource', 'backend')[runtime.id](F, `${methods[id](F)}\n\nfor\n  total <- countVisitors\nyield println(total.decimalString)`)
    : `for\n${indent(steps.join('\n'), 2)}\nyield\n${indent(result, 2)}`;
  const program = `${setup.join('\n\n')}

def program: ${id === 'testkit4s' ? held('Unit', runtime) : `${F}[Unit]`} =
${indent(logic, 2)}

${run}`;
  const body = id === 'clickhouse4s'
    ? `def answer(peer: NativePeer): Unit =
  peer.request()
  peer.data("visitors", "UInt64", Some(42L))
  peer.end()

NativePeer.serve(answer) { port =>\n${indent(program, 2)}\n}`
    : oauth ? `val server = FakeAuthorizationServer.start()\ntry\n${indent(program, 2)}\nfinally server.close()`
    : program;
  const directives = `//> using scala ${scala}\n${dependencies(modules, 'cli')}`;
  const source = [directives, block(java), block(thirdParty), block(local), imports,
    `@main def demo(): Unit =\n${indent(body, 2)}`].filter(Boolean).join('\n\n') + '\n';
  return { name: `${id}-${runtime.id}.scala`, source, jdk };
}
