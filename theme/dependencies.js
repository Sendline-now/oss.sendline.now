export const backends = { logback: 'Logback', log4j2: 'Log4j2', slf4j: 'Slf4j', console: 'Console' };

export const buildFiles = { sbt: 'build.sbt', cli: 'Scala CLI', mill: 'build.mill' };

const newer = (a, b) => (a.localeCompare(b, 'en', { numeric: true }) < 0 ? b : a);

export function installation(libraries, runtime, backend = 'logback') {
  const modules = [];
  const imports = [];
  let jdk = 0;
  for (const { id, install, organization, version, java } of libraries) {
    const add = (name) => modules.push({ name, organization, version });
    add(install.runtime.replace('{rt}', runtime.id));
    imports.push(`import ${install.import.replace('{rt}', runtime.id)}.${runtime.object}.given`);
    for (const name of install.modules) add(name.replace('{backend}', backend));
    if (id === 'logging4s') imports.push(`import logging4s.${backend}.${backends[backend]}Instances.given`);
    jdk = Math.max(jdk, java[runtime.id] ?? java.base);
  }
  // The newest Scala of the selection: an older compiler cannot read a newer library.
  const scala = libraries.map((lib) => lib.scala).reduce(newer);
  return { modules, jdk, scala, imports: imports.sort((a, b) => a.length - b.length).join('\n') };
}

export function dependencies(modules, tool) {
  const coords = modules.map(({ organization, name, version }) => `${organization}::${name}:${version}`);
  if (tool === 'cli') return coords.map((coord) => `//> using dep ${coord}`).join('\n');
  if (tool === 'mill') return `def mvnDeps = Seq(\n${coords.map((coord) => `  mvn"${coord}"`).join(',\n')}\n)`;
  const keys = modules.map(({ organization, name }) => `"${organization}" %% "${name}"`);
  const width = Math.max(...keys.map((key) => key.length));
  const rows = modules.map(({ version }, i) => `${keys[i].padEnd(width)} % "${version}"`);
  if (rows.length === 1) return `libraryDependencies += ${rows[0]}`;
  return `libraryDependencies ++= Seq(\n${rows.map((row) => `  ${row},`).join('\n')}\n)`;
}
