import { spawnSync } from 'node:child_process';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

import { parse } from 'node-html-parser';

import { hub, libraries, runtimes, runtimesOf } from '../site.config.mjs';
import { integrations } from './lib/examples.mjs';

const ids = ['service', ...libraries.map(({ id }) => id)];
const supported = (names) => runtimes.filter((runtime) => names.every((name) => runtimesOf(libraries.find(({ id }) => id === name)).includes(runtime)));
const examples = ids.flatMap((id) => supported(id === 'service' ? hub.demo : [id]).map((runtime) => `${id}-${runtime.id}.scala`));
// The snippets of the hub's "Better together" band have no server to run against, so they are only compiled.
const snippets = Object.keys(integrations).flatMap((id) => supported(['metrics4s', 'errand4s']).map((runtime) => `integration-${id}-${runtime.id}.scala`));
const selected = process.argv.slice(2);
for (const name of selected) {
  if (!examples.includes(name) && !snippets.includes(name)) throw new Error(`Unknown example: ${name}`);
}

const markers = {
  mongo4s: /Some\(User\(/,
  logging4s: /"user"\s*:\s*\{/,
  oauth4s: /^user-1\r?$/m,
  metrics4s: /^sign_ins_total 1(?:\.0)?(?:\s|$)/m,
  clickhouse4s: /^42\r?$/m,
  surreal4s: /^Vector\(CRF450R\)\r?$/m,
  opensearch4s: /^Dune\r?$/m,
  errand4s: /^sending to ada@example\.com\r?\nSome\(Done\)\r?$/m,
  testkit4s: /^one container: true\r?$/m,
  limits4s: /^refused by letters-per-address\r?$/m,
  bridge4s: /^from the replica\r?$/m,
};

const builder = parse(await readFile('site/index.html', 'utf8')).querySelector('[data-builder]');
const libs = Object.fromEntries(JSON.parse(builder.getAttribute('data-builder')).libs.map((lib) => [lib.id, lib]));

const integration = (name) => {
  const [, id, runtime] = name.match(/^integration-(\w+)-(\w+)\.scala$/);
  return integrations[id].program(libs, runtimes.find((r) => r.id === runtime));
};

const dir = 'node_modules/.examples';
await mkdir(dir, { recursive: true });
for (const name of selected.length ? selected : [...examples, ...snippets]) {
  const snippet = snippets.indexOf(name);
  const source = snippet < 0 ? await readFile(join('site/examples', name)) : integration(name);
  const file = join(dir, name);
  await writeFile(file, source);
  console.log(`${snippet < 0 ? 'Running' : 'Compiling'} ${name}`);
  const result = spawnSync('scala-cli', [snippet < 0 ? 'run' : 'compile', '--server=false', file], {
    shell: process.platform === 'win32', encoding: 'utf8', timeout: 300000,
  });
  if (result.status !== 0) {
    console.error(result.error ?? result.stderr.split('\n').filter((s) => !s.startsWith('Download')).slice(-50).join('\n'));
    process.exitCode = 1;
    continue;
  }
  if (snippet >= 0) continue;
  const id = name.split('-')[0];
  console.log(result.stdout.trim());
  for (const [lib, marker] of Object.entries(markers)) {
    if ((id === 'service' ? hub.demo.includes(lib) : lib === id) && !marker.test(result.stdout)) {
      console.error(`${name} is missing the expected output for ${lib}`);
      process.exitCode = 1;
    }
  }
}
