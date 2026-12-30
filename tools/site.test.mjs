import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import { test } from 'node:test';
import { parse } from 'node-html-parser';

import { hub, libraries, runtimes, runtimesOf } from '../site.config.mjs';
import { backends, dependencies, installation, unscoped } from '../theme/dependencies.js';

const page = async (path) => parse(await readFile(`site/${path}index.html`, 'utf8'), {
  blockTextElements: { script: true, style: true, noscript: true },
});
const home = await page('');
const { libs } = JSON.parse(home.querySelector('[data-builder]').getAttribute('data-builder'));

const supported = (...some) => runtimes.filter((runtime) => some.every(({ id }) => runtimesOf(libraries.find((lib) => lib.id === id)).includes(runtime)));

test('the builder covers every library selection, runtime, backend and build tool', () => {
  assert.deepEqual(libs.map((l) => l.id), libraries.map((l) => l.id));
  for (let mask = 1; mask < 2 ** libs.length; mask++) {
    const chosen = libs.filter((_, i) => mask & (1 << i));
    for (const rt of runtimes) {
      const selection = chosen.filter((lib) => lib.runtimes[rt.id]);
      if (!selection.length) continue;
      for (const backend of Object.keys(backends)) {
        const { modules, jdk, scala, imports } = installation(selection, rt, backend);
        const expectedJdk = Math.max(...selection.map(({ java }) => Number(java[rt.id] ?? java.base)));
        assert.equal(jdk, expectedJdk);
        assert.ok(selection.some((l) => l.scala === scala));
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
        assert.ok(mill.startsWith(modules.every((m) => m.scope) ? '// in the test module\ndef mvnDeps = Seq(' : 'def mvnDeps = Seq('));
        assert.equal(mill.includes('// in the test module'), modules.some((m) => m.scope));
        assert.equal(cli.split('\n').length, modules.length);
        const rows = modules.length === 1 ? [sbt] : sbt.split('\n').slice(1, -1);
        assert.equal(rows.length, modules.length);
        const column = rows[0].indexOf(' % "');
        const scopes = rows.map((row) => row.indexOf(' % Test')).filter((at) => at >= 0);
        assert.equal(new Set(scopes).size, Math.min(scopes.length, 1));
        for (const [i, { organization, name, version, scope }] of modules.entries()) {
          const coordinate = `"${organization}" %% "${name}"`;
          const scoped = scope ? ` % ${scope}` : '';
          assert.equal(rows[i].indexOf(' % "'), column);
          assert.equal(rows[i].replace(/ +% /g, ' % '), modules.length === 1
            ? `libraryDependencies += ${coordinate} % "${version}"${scoped}`
            : `  ${coordinate} % "${version}"${scoped},`);
          assert.ok(cli.includes(`//> using ${scope ? 'test.dep' : 'dep'} ${organization}::${name}:${version}`));
          assert.ok(mill.includes(`mvn"${organization}::${name}:${version}"`));
        }
      }
    }
  }
});

test('a card says when a library has no module for the runtime, and shows no code of another', () => {
  for (const lib of libs) {
    const card = home.querySelector(`.lane[data-lib="${lib.id}"]`);
    for (const rt of runtimes) {
      const note = card.querySelector(`[data-snippet-panel="example"] [data-runtime-panel="${rt.id}"] .no-module`);
      assert.equal(Boolean(note), !supported(lib).includes(rt), `${lib.id} on ${rt.id}`);
      if (!note) continue;
      assert.ok(note.text.startsWith(`${lib.id} has no ${rt.label} module`));
      assert.equal(note.parentNode.querySelectorAll('pre').length, 0);
    }
  }
});

test('the home page links the libraries as their builds do', () => {
  assert.deepEqual(home.querySelectorAll('.link-card code').map((code) => code.text), hub.links.map((link) => link.module));
  assert.equal(hub.base.on.length, 8);
  for (const { id } of hub.links) assert.ok(libs.some((lib) => lib.id === id));
});

test('a selection takes the newest Scala version of its libraries', () => {
  const [first, second] = libs;
  const pick = (a, b) => installation([{ ...first, scala: a }, { ...second, scala: b }], runtimes[0]).scala;
  assert.equal(pick('3.9.0', '3.10.1'), '3.10.1');
  assert.equal(pick('3.10.1', '3.9.0'), '3.10.1');
});

test('all install snippets use the same dependencies as the project builder', async () => {
  for (const lib of libs) {
    const doc = await page(lib.id + '/');
    const card = home.querySelector(`.lane[data-lib="${lib.id}"]`);
    assert.equal(card.querySelector('.go').getAttribute('href'), `/${lib.id}/#quick-start`);
    assert.equal(doc.querySelectorAll('#quick-start').length, 1);
    assert.equal(doc.querySelectorAll('#cats-example').length, 1);
    assert.ok(doc.querySelector('.page-sections a[href="#quick-start"]'));
    for (const rt of supported(lib)) {
      const panel = `[data-runtime-panel="${rt.id}"]`;
      const { modules, imports } = installation([lib], rt);
      const snippet = `${dependencies(modules, 'sbt')}\n\n${imports}`;
      const install = doc.querySelector(panel);
      assert.equal(install.hasAttribute('hidden'), rt !== runtimes[0]);
      const preview = card.querySelector(`[data-snippet-panel="install"] ${panel}`);
      for (const block of [install, preview]) {
        assert.deepEqual(block.querySelectorAll('pre').map((pre) => pre.text), [snippet]);
      }
    }
  }
});

test('oauth4s cats install preserves the aligned sbt block and the Scala import', () => {
  const { version } = libs.find((lib) => lib.id === 'oauth4s');
  const snippet = home.querySelector('.lane[data-lib="oauth4s"] [data-snippet-panel="install"] [data-runtime-panel="cats"] pre');
  assert.equal(snippet.text, `libraryDependencies ++= Seq(
  "now.sendline" %% "oauth4s-cats"      % "${version}",
  "now.sendline" %% "oauth4s-http-jdk"  % "${version}",
  "now.sendline" %% "oauth4s-providers" % "${version}",
)

import oauth4s.runtime.cats.CatsInstances.given`);
});

test('one runtime picker controls every example on a page', async () => {
  assert.equal(home.querySelectorAll('.runtime-picker').length, 1);
  assert.equal(home.querySelectorAll('[data-runtime-tab]').length, runtimes.length);
  for (const lib of libs) {
    const doc = await page(lib.id + '/');
    assert.equal(doc.querySelectorAll('.runtime-picker').length, 1);
    const card = home.querySelector(`.lane[data-lib="${lib.id}"]`);
    const seen = new Set();
    assert.deepEqual(doc.querySelectorAll('[data-runtime-tab]').map((tab) => tab.getAttribute('data-runtime-tab')), supported(lib).map(({ id }) => id));
    for (const rt of supported(lib)) {
      const panel = `[data-runtime-panel="${rt.id}"]`;
      const example = card.querySelector(`[data-snippet-panel="example"] ${panel} pre`);
      const [effect, , ...lines] = example.text.split('\n');
      const method = lines.join('\n');
      assert.ok(effect.startsWith('import '));
      if (rt.id !== 'ox') assert.match(method, /\n  for\n    [^\n]+ <- .+\n  yield /s);
      for (const color of ['--shiki-token-keyword', '--syn-type', '--shiki-token-function']) {
        assert.ok(example.innerHTML.includes(color), `${lib.id}/${rt.id} missing ${color}`);
      }
      const source = await readFile(`site/examples/${lib.id}-${rt.id}.scala`, 'utf8');
      assert.ok(source.split('\n').includes(effect));
      const start = source.indexOf(method.split('\n')[0]);
      assert.ok(start > 0);
      const padding = source.slice(source.lastIndexOf('\n', start) + 1, start);
      assert.ok(source.includes(method.replace(/^.+/gm, (line) => padding + line)));
      seen.add(example.text);
    }
    assert.equal(seen.size, supported(lib).length);
  }
});

test('each download matches its visible source, Scala version and run command', async () => {
  const files = [];
  for (const id of ['service', ...libs.map((lib) => lib.id)]) {
    const doc = id === 'service' ? home : await page(id + '/');
    const starter = doc.querySelector('.starter');
    const offered = supported(...(id === 'service' ? hub.demo : [id]).map((name) => libs.find((lib) => lib.id === name)));
    assert.equal(starter.querySelectorAll('[data-runtime-panel]').length, id === 'service' ? runtimes.length : offered.length);
    for (const rt of offered) {
      const panel = starter.querySelector(`[data-runtime-panel="${rt.id}"]`);
      const filename = `${id}-${rt.id}.scala`;
      const href = panel.querySelector('a[download]').getAttribute('href');
      assert.equal(href, `/examples/${filename}`);
      const source = await readFile('site' + href, 'utf8');
      const selection = id === 'service' ? hub.demo.map((demo) => libs.find((lib) => lib.id === demo)) : libs.filter((lib) => lib.id === id);
      const { modules, jdk, scala } = installation(selection, rt, 'console');
      assert.ok(source.startsWith(`//> using scala ${scala}\n${dependencies(unscoped(modules), 'cli')}\n`));
      assert.ok(panel.querySelector('.run-row').text.includes(`JDK ${jdk}+`));
      assert.equal(panel.querySelector('pre').text, `scala-cli run ${filename}`);
      assert.equal(panel.querySelector('.source-code pre').text, source.trimEnd());
      files.push(filename);
    }
  }
  assert.deepEqual((await readdir('site/examples')).sort(), files.sort());
});

test('an address from before the guides leads to the section that has its text', async () => {
  const page = (path) => readFile(`site${path}index.html`, 'utf8');
  const overview = await page('/mongo4s/');
  const gone = await page('/mongo4s/core-concepts/');
  const kept = await page('/mongo4s/repositories/');
  assert.match(overview, /"partial-reads":"\/mongo4s\/queries\/#partial-reads"/);
  assert.match(gone, /"partial-reads":"\/mongo4s\/queries\/#partial-reads"/);
  assert.match(gone, /http-equiv="refresh" content="0; url=\/mongo4s\/guides\/"/);
  assert.match(kept, /"leases":"\/mongo4s\/counters-and-leases\/#leases"/);
  assert.doesNotMatch(await readFile('site/sitemap.xml', 'utf8'), /core-concepts|known-gaps/);
});
