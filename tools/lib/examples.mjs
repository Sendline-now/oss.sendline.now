import { dependencies, installation } from '../../theme/dependencies.js';

export const spec = ({ lib, facts }) => ({
  id: lib.id, version: facts.version, organization: facts.organization, scala: facts.scala,
  install: lib.install, java: { base: lib.jdk.base, ...Object.fromEntries(lib.jdk.notes) },
});

const effects = {
  cats: { type: 'IO', stream: 'CatsStream[IO]', imports: ['cats.effect.IO', 'cats.effect.unsafe.implicits.global'], run: 'program.unsafeRunSync()' },
  zio: { type: 'Task', stream: 'ZioStream', imports: ['zio.{Runtime, Task, Unsafe}'], run: 'Unsafe.unsafe { implicit u => Runtime.default.unsafe.run(program).getOrThrowFiberFailure() }' },
  kyo: { type: 'KIO', stream: 'KStream', imports: ['kyo.*', 'kyo.AllowUnsafe.embrace.danger'], run: 'KyoApp.Unsafe.runAndBlock(Duration.Infinity)(program).getOrThrow' },
  rapid: { type: 'Task', stream: 'RapidStream', imports: ['rapid.Task'], run: 'program.sync()' },
};

export const descriptions = {
  mongo4s: 'Write a user and find it by a typed field in an in-memory collection. No MongoDB server required.',
  logging4s: 'Print a structured user record with the console backend. Look for the nested user object in stdout.',
  metrics4s: 'Increment a counter, scrape a local Prometheus endpoint and print the sign_ins_total sample.',
  oauth4s: 'Sign in as user-1 against a temporary OpenID Connect provider on loopback. No account or credentials required.',
  service: 'Sign in with a local OpenID Connect provider, save the verified identity in memory, log the result and scrape the Prometheus counter. Both servers stop after one request cycle.',
};

const indent = (text, n) => text.replace(/^.+/gm, (line) => ' '.repeat(n) + line);
const block = (imports) => imports.map((name) => 'import ' + name).sort((a, b) => a.length - b.length).join('\n');

export function example(libraries, runtime) {
  const ids = libraries.map((lib) => lib.id);
  const id = ids.length === 1 ? ids[0] : 'service';
  const mongo = ids.includes('mongo4s');
  const logging = ids.includes('logging4s');
  const oauth = ids.includes('oauth4s');
  const metrics = ids.includes('metrics4s');
  const { modules, imports, jdk } = installation(libraries, runtime, 'console');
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
  if (runtime.id === 'kyo') {
    local.push({ mongo4s: 'mongo4s.kyo.KIO', logging4s: 'logging4s.kyo.KIO', metrics4s: 'metrics4s.runtime.kyo.KIO', oauth4s: 'oauth4s.runtime.kyo.KIO' }[ids[0]]);
  }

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
)
flow <- client.authorize(redirect, AuthorizationOptions.scoped("email"))
callback = AuthorizationCallback.fromUrl(server.approve(flow.url))
tokens <- client.complete(flow, callback)`);
  }
  if (mongo || logging) {
    const derives = [mongo && 'WireCodec', logging && 'Loggable'].filter(Boolean).join(', ');
    setup.push(`final case class User(issuer: String, subject: String) derives ${derives}`);
    if (oauth) steps.push('user = User(tokens.identity.issuer, tokens.identity.subject)');
    else setup.push('val user = User("https://example.org", "user-1")');
  }
  if (mongo) {
    extra('mongo4s');
    local.push('mongo4s.Field', 'mongo4s.bson.direct.WireCodec', 'mongo4s.testkit.FakeMongoCollection', `mongo4s.${runtime.id}.${stream.split('[')[0]}`);
    setup.push(`val users = FakeMongoCollection.direct[${F}, ${stream}, User]()`);
    steps.push(`_ <- users.insertOne(user)
saved <- users.find(Field.of[User, String](_.subject).equalTo(user.subject)).first`);
  }
  if (logging) {
    local.push('logging4s.core.{Loggable, Logging}');
    const loggingEffect = runtime.id === 'kyo' ? 'logging4s.kyo.KIO' : F;
    steps.push(`log <- Logging.create[${loggingEffect}]("SignIn")
_ <- log.info("user signed in", user)`);
  }
  if (metrics) {
    java.push('java.net.URI', 'scala.io.Source', 'scala.util.Using');
    thirdParty.push('io.prometheus.metrics.model.registry.PrometheusRegistry');
    local.push('metrics4s.Counter', 'metrics4s.prometheus.{PrometheusExporter, PrometheusMetrics}');
    setup.push(`val registry = PrometheusRegistry()
val metrics = PrometheusMetrics[${F}](registry)`);
    steps.push(`count <- metrics.register(Counter("sign_ins", "Successful sign-ins"))
_ <- count.inc()
sample <- PrometheusExporter.allocated[${F}]("127.0.0.1", 0, registry).use { exporter =>
  metrics4s.Effect[${F}].delay {
    val url = URI.create(s"http://127.0.0.1:\${exporter.port}/metrics").toURL
    Using.resource(Source.fromURL(url)) { input =>
      input.getLines().find(_.startsWith("sign_ins_total ")).getOrElse(sys.error("Missing counter"))
    }
  }
}`);
  }
  const result = [
    mongo && 'require(saved.contains(user))',
    mongo && 'println(saved)',
    oauth && 'println(tokens.identity.subject)',
    metrics && 'println(sample)',
  ].filter(Boolean).join('\n');
  const program = `${setup.join('\n\n')}

def program: ${F}[Unit] =
  for
${indent(steps.join('\n'), 4)}
  yield${result ? '\n' + indent(result, 4) : ' ()'}

${run}`;
  const body = oauth
    ? `val server = FakeAuthorizationServer.start()\ntry\n${indent(program, 2)}\nfinally server.close()`
    : program;
  const directives = `//> using scala ${libraries[0].scala}\n${dependencies(modules, 'cli')}`;
  const source = [directives, block(java), block(thirdParty), block(local), imports,
    `@main def demo(): Unit =\n${indent(body, 2)}`].filter(Boolean).join('\n\n') + '\n';
  return { name: `${id}-${runtime.id}.scala`, source, jdk };
}
