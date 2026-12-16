import { spawnSync } from 'node:child_process';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

import { libraries, runtimes } from '../site.config.mjs';

const ids = ['service', ...libraries.map(({ id }) => id)];
const examples = ids.flatMap((id) => runtimes.map((runtime) => `${id}-${runtime.id}.scala`));
const selected = process.argv.slice(2);
for (const name of selected) {
  if (!examples.includes(name)) throw new Error(`Unknown example: ${name}`);
}

const markers = {
  mongo4s: /Some\(User\(/,
  logging4s: /"user"\s*:\s*\{/,
  oauth4s: /^user-1\r?$/m,
  metrics4s: /^sign_ins_total 1(?:\.0)?(?:\s|$)/m,
};

const dir = 'node_modules/.examples';
await mkdir(dir, { recursive: true });
for (const name of selected.length ? selected : examples) {
  const source = await readFile(join('site/examples', name));
  const file = join(dir, name);
  await writeFile(file, source);
  console.log(`Running ${name}`);
  const result = spawnSync('scala-cli', ['run', '--server=false', file], {
    shell: process.platform === 'win32', encoding: 'utf8', timeout: 120000,
  });
  if (result.status !== 0) {
    console.error(result.error ?? result.stderr.split('\n').filter((s) => !s.startsWith('Download')).slice(-50).join('\n'));
    process.exitCode = 1;
    continue;
  }
  const id = name.split('-')[0];
  console.log(result.stdout.trim());
  for (const [lib, marker] of Object.entries(markers)) {
    if ((id === 'service' || lib === id) && !marker.test(result.stdout)) {
      console.error(`${name} is missing the expected output for ${lib}`);
      process.exitCode = 1;
    }
  }
}
