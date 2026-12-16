import { runtimes } from '../../site.config.mjs';
import { backends, buildFiles, dependencies, installation } from '../../theme/dependencies.js';
import { codeBlock, esc, highlight } from './docs.mjs';
import { cardExample, descriptions, example, spec } from './examples.mjs';

export const runtimePicker = () => `
  <div class="runtime-picker" data-pagefind-ignore>
    <span>Runtime</span>
    <div class="tabs" role="group" aria-label="Runtime">
      ${runtimes.map(({ id, label }, i) => `<button type="button" data-runtime-tab="${id}" aria-pressed="${!i}">${label}</button>`).join('')}
    </div>
  </div>`;

export const variants = (render) => runtimes.map((runtime, i) =>
  `<div data-runtime-panel="${runtime.id}"${i ? ' hidden' : ''}>${render(runtime)}</div>`).join('\n');

function installCode(lib, facts, runtime) {
  const { modules, imports } = installation([spec({ lib, facts })], runtime);
  return `${dependencies(modules, 'sbt')}\n\n${imports}`;
}

export const install = (lib, facts) => `
  <div data-pagefind-ignore>
    ${variants((runtime) => codeBlock(installCode(lib, facts, runtime), 'scala', 'build.sbt + Scala imports'))}
  </div>`;

const logRecord = JSON.stringify({
  message: 'user created: user -> (id -> (1), name -> (John))',
  user: { id: 1, name: 'John' },
}, null, 2);

export const sample = (lib, facts) => `
  <div class="code sample" data-pagefind-ignore>
    <div class="code-head">
      <div class="tabs" role="group" aria-label="${lib.id} snippet">
        <button type="button" aria-pressed="true" data-snippet="example">Example</button>
        ${lib.id === 'logging4s' ? '<button type="button" aria-pressed="false" data-snippet="output">JSON</button>' : ''}
        <button type="button" aria-pressed="false" data-snippet="install">Install</button>
      </div>
      <button class="copy" type="button">Copy</button>
    </div>
    <div data-snippet-panel="example">${variants((runtime) => highlight(cardExample(lib.id, runtime), 'scala'))}</div>
    ${lib.id === 'logging4s' ? `<div data-snippet-panel="output" hidden>${highlight(logRecord, 'json')}</div>` : ''}
    <div data-snippet-panel="install" hidden>
      ${variants((runtime) => highlight(installCode(lib, facts, runtime), 'scala'))}
    </div>
  </div>`;

export function starter(plans) {
  const libs = plans.map(spec);
  const demo = libs.length > 1;
  return `<div class="starter">
    <p>${esc(descriptions[demo ? 'service' : libs[0].id])}</p>
    <div data-pagefind-ignore>
      ${variants((runtime) => {
        const { name, source, jdk } = example(libs, runtime);
        return `<div class="run-row">
          <a href="/examples/${name}" download>Download ${name} ↓</a>
          <span>Scala CLI · JDK ${jdk}+</span>
        </div>
        ${codeBlock(`scala-cli run ${name}`, 'bash', 'Terminal')}
        <details class="source-code"${demo ? '' : ' open'}>
          <summary>${demo ? 'View demo source' : 'Example source'} · ${runtime.label}</summary>
          ${codeBlock(source, 'scala', name)}
        </details>`;
      })}
    </div>
  </div>`;
}

export const builder = (plans) => {
  const libs = plans.map(spec);
  const { modules, imports, jdk } = installation(libs, runtimes[0]);
  const config = esc(JSON.stringify({ libs, runtimes }));
  return `<div class="builder" data-builder="${config}" data-pagefind-ignore>
    <div class="choices">
      <fieldset>
        <legend>Libraries</legend>
        ${libs.map(({ id, version }) => `<label data-lib="${id}"><input type="checkbox" name="lib" value="${id}" checked>${id} <small>${version}</small></label>`).join('')}
      </fieldset>
      <label>Build tool<select name="tool">
        ${Object.keys(buildFiles).map((tool) => `<option value="${tool}">${{ sbt: 'sbt', cli: 'Scala CLI', mill: 'Mill 1.x' }[tool]}</option>`).join('')}
      </select></label>
      <label>Logging backend<select name="backend">
        ${Object.keys(backends).map((name) => `<option>${name}</option>`).join('')}
      </select></label>
      <p class="dim" role="status">Scala ${libs[0].scala} · JDK ${jdk}+</p>
    </div>
    <div class="outputs">
      ${codeBlock(dependencies(modules, 'sbt'), 'scala', buildFiles.sbt)}
      ${codeBlock(imports, 'scala', 'Scala imports')}
    </div>
  </div>`;
};
