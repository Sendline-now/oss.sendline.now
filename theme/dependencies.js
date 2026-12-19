export const backends = { logback: 'Logback', log4j2: 'Log4j2', slf4j: 'Slf4j', console: 'Console' };

export const buildFiles = { sbt: 'build.sbt', cli: 'Scala CLI', mill: 'build.mill' };

const newer = (a, b) => (a.localeCompare(b, 'en', { numeric: true }) < 0 ? b : a);

export function installation(libraries, runtime, backend = 'logback') {
  const modules = [];
  const imports = [];
  let jdk = 0;
  for (const { id, install, organization, version, java } of libraries) {
    // A library for tests goes into the test configuration.
    const add = (name) => modules.push({ name, organization, version, ...(install.scope && { scope: install.scope }) });
    add(install.runtime.replace('{rt}', runtime.id));
    // A runtime module is either an object of givens or, with `syntax`, a package of extension methods.
    const from = install.import.replace('{rt}', runtime.id);
    imports.push(install.syntax ? `import ${from}.*` : `import ${from}.${runtime.object}.given`);
    for (const name of install.modules) add(name.replace('{backend}', backend));
    if (id === 'logging4s') imports.push(`import logging4s.${backend}.${backends[backend]}Instances.given`);
    jdk = Math.max(jdk, java[runtime.id] ?? java.base);
  }
  // The newest Scala of the selection: an older compiler cannot read a newer library.
  const scala = libraries.map((lib) => lib.scala).reduce(newer);
  return { modules, jdk, scala, imports: imports.sort((a, b) => a.length - b.length).join('\n') };
}

// A program that is run, not tested, needs every module on its main classpath.
export const unscoped = (modules) => modules.map(({ scope, ...module }) => module);

export function dependencies(modules, tool) {
  const coord = ({ organization, name, version }) => `${organization}::${name}:${version}`;
  if (tool === 'cli') return modules.map((module) => `//> using ${module.scope ? 'test.dep' : 'dep'} ${coord(module)}`).join('\n');
  if (tool === 'mill') {
    const seq = (some) => `def mvnDeps = Seq(\n${some.map((module) => `  mvn"${coord(module)}"`).join(',\n')}\n)`;
    const main = modules.filter((module) => !module.scope);
    const test = modules.filter((module) => module.scope);
    return [main.length && seq(main), test.length && `// in the test module\n${seq(test)}`].filter(Boolean).join('\n\n');
  }
  const keys = modules.map(({ organization, name }) => `"${organization}" %% "${name}"`);
  const width = Math.max(...keys.map((key) => key.length));
  const versions = modules.map(({ version }) => `"${version}"`);
  const versionWidth = modules.some(({ scope }) => scope) ? Math.max(...versions.map((version) => version.length)) : 0;
  const rows = modules.map(({ scope }, i) =>
    `${keys[i].padEnd(width)} % ${scope ? `${versions[i].padEnd(versionWidth)} % ${scope}` : versions[i]}`);
  if (rows.length === 1) return `libraryDependencies += ${rows[0]}`;
  return `libraryDependencies ++= Seq(\n${rows.map((row) => `  ${row},`).join('\n')}\n)`;
}
