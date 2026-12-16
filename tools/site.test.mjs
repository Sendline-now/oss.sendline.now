import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import { test } from 'node:test';
import { parse } from 'node-html-parser';

import { libraries, runtimes } from '../site.config.mjs';
import { backends, dependencies, installation } from '../theme/dependencies.js';

const page = async (path) => parse(await readFile(`site/${path}index.html`, 'utf8'), {
  blockTextElements: { script: true, style: true, noscript: true },
});
const home = await page('');
const { libs } = JSON.parse(home.querySelector('[data-builder]').getAttribute('data-builder'));

test('the builder covers every library selection, runtime, backend and build tool', () => {
  assert.deepEqual(libs.map((l) => l.id), libraries.map((l) => l.id));
  for (let mask = 1; mask < 2 ** libs.length; mask++) {
    const selection = libs.filter((_, i) => mask & (1 << i));
    for (const rt of runtimes) {
      for (const backend of Object.keys(backends)) {
        const { modules, jdk, imports } = installation(selection, rt, backend);
        const expectedJdk = Math.max(...selection.map(({ java }) => Number(java[rt.id] ?? java.base)));
        assert.equal(jdk, expectedJdk);
        const names = modules.map((m) => m.name);
        assert.equal(new Set(names).size, names.length);
        for (const { id } of libs) {
          const wanted = selection.some((l) => l.id === id);
          assert.equal(names.some((name) => name.startsWith(id + '-')), wanted);
          assert.equal(names.includes(`${id}-${rt.id}`), wanted);
          assert.equal(imports.includes(`import ${id}.`), wanted);
          if (wanted && id === 'logging4s') {
            assert.ok(names.includes(`logging4s-${backend}`));
            assert.ok(imports.includes(`logging4s.${backend}.${backends[backend]}Instances.given`));
          }
        }
        const sbt = dependencies(modules, 'sbt');
        const cli = dependencies(modules, 'cli');
        const mill = dependencies(modules, 'mill');
        assert.ok(sbt.startsWith(modules.length > 1 ? 'libraryDependencies ++= Seq(' : 'libraryDependencies += "'));
        assert.ok(mill.startsWith('def mvnDeps = Seq('));
        assert.equal(cli.split('\n').length, modules.length);
        for (const { organization, name, version } of modules) {
          assert.ok(sbt.includes(`"${organization}" %% "${name}" % "${version}"`));
          assert.ok(cli.includes(`//> using dep ${organization}::${name}:${version}`));
          assert.ok(mill.includes(`mvn"${organization}::${name}:${version}"`));
        }
      }
    }
  }
});

test('all install snippets use the same dependencies as the project builder', async () => {
  for (const lib of libs) {
    const doc = await page(lib.id + '/');
    const card = home.querySelector(`.lane[data-lib="${lib.id}"]`);
    assert.equal(card.querySelector('.go').getAttribute('href'), `/${lib.id}/#quick-start`);
    assert.equal(doc.querySelectorAll('#quick-start').length, 1);
    assert.equal(doc.querySelectorAll('#cats-example').length, 1);
    assert.ok(doc.querySelector('.page-sections a[href="#quick-start"]'));
    for (const rt of runtimes) {
      const panel = `[data-runtime-panel="${rt.id}"]`;
      const { modules, imports } = installation([lib], rt);
      const build = dependencies(modules, 'sbt');
      const install = doc.querySelector(panel);
      assert.equal(install.hasAttribute('hidden'), rt !== runtimes[0]);
      assert.deepEqual(install.querySelectorAll('pre').map((pre) => pre.text), [build, imports]);
      assert.equal(card.querySelector(`${panel} pre`).text, build);
    }
  }
});

test('each download matches its visible source, Scala version and run command', async () => {
  const files = [];
  for (const id of ['service', ...libs.map((lib) => lib.id)]) {
    const doc = id === 'service' ? home : await page(id + '/');
    const starter = doc.querySelector('.starter');
    assert.equal(starter.querySelectorAll('a[download]').length, runtimes.length);
    for (const rt of runtimes) {
      const panel = starter.querySelector(`[data-runtime-panel="${rt.id}"]`);
      const filename = `${id}-${rt.id}.scala`;
      const href = panel.querySelector('a[download]').getAttribute('href');
      assert.equal(href, `/examples/${filename}`);
      const source = await readFile('site' + href, 'utf8');
      const selection = id === 'service' ? libs : libs.filter((lib) => lib.id === id);
      const { modules, jdk } = installation(selection, rt, 'console');
      assert.ok(source.startsWith(`//> using scala ${selection[0].scala}\n${dependencies(modules, 'cli')}\n`));
      assert.ok(panel.querySelector('.run-row').text.includes(`JDK ${jdk}+`));
      assert.equal(panel.querySelector('pre').text, `scala-cli run ${filename}`);
      assert.equal(panel.querySelector('.source-code pre').text, source.trimEnd());
      files.push(filename);
    }
  }
  assert.deepEqual((await readdir('site/examples')).sort(), files.sort());
});
