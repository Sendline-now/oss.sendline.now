import { buildFiles, dependencies, installation } from './dependencies.js';

(() => {
  const root = document.documentElement;

  const stored = (key) => {
    try { return localStorage.getItem(key); } catch { return null; }
  };
  const store = (key, value) => {
    try { localStorage.setItem(key, value); } catch {}
  };

  const esc = (value) =>
    String(value).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

  const isDark = () =>
    root.dataset.theme ? root.dataset.theme === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches;

  // ---------- theme ----------

  // A README's <picture> picks its logo by the system's scheme; once the reader picks a theme here, it follows that.
  const pictures = () => {
    document.querySelectorAll('picture source[media*="prefers-color-scheme"]').forEach((source) => {
      source.dataset.media ??= source.media;
      if (!root.dataset.theme) {
        source.media = source.dataset.media;
        return;
      }
      source.media = source.dataset.media.includes('dark') === isDark() ? 'all' : 'not all';
    });
  };

  const themeListeners = [pictures];
  pictures();

  document.querySelectorAll('[data-theme-toggle]').forEach((button) => {
    button.addEventListener('click', () => {
      const next = isDark() ? 'light' : 'dark';
      root.dataset.theme = next;
      store('theme', next);
      themeListeners.forEach((listener) => listener());
    });
  });

  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => {
    if (!root.dataset.theme) themeListeners.forEach((listener) => listener());
  });

  // ---------- runtime and installation ----------

  const builder = document.querySelector('[data-builder]');
  const config = builder && JSON.parse(builder.dataset.builder);
  const runtimes = [...new Set([...document.querySelectorAll('[data-runtime-tab]')].map((tab) => tab.dataset.runtimeTab))];
  let runtime = 'cats';

  // Only the builder changes code after page load. Its vocabulary is limited to
  // the dependency formats and given imports produced by dependencies.js.
  function renderBuildCode(target, source) {
    const tokens = /"[^"\n]*"|\/\/> using (?:test\.)?dep|[\w.]+::[\w.-]+:[\w.-]+|\b(?:import|given|def|mvn|mvnDeps|libraryDependencies|[A-Z]\w*)\b|\+\+?=|%%?/g;
    const fragment = document.createDocumentFragment();
    let offset = 0;
    for (const match of source.matchAll(tokens)) {
      const word = match[0];
      const span = document.createElement('span');
      const color = word.startsWith('"') || word.includes('::') ? 'string'
        : /^[A-Z]/.test(word) ? 'type'
        : ['mvnDeps', 'libraryDependencies'].includes(word) ? 'function' : 'keyword';
      span.style.color = `var(--syn-${color})`;
      span.textContent = word;
      fragment.append(source.slice(offset, match.index), span);
      offset = match.index + word.length;
    }
    fragment.append(source.slice(offset));
    target.replaceChildren(fragment);
  }

  function updateBuild() {
    if (!builder) return;
    const choice = config.runtimes.find((r) => r.id === runtime);
    const missing = config.libs.filter((lib) => !lib.runtimes[runtime]).map((lib) => lib.id);
    builder.querySelectorAll('[name=lib]').forEach((input) => { input.disabled = missing.includes(input.value); });
    const selected = [...builder.querySelectorAll('[name=lib]:checked:enabled')].map((input) => input.value);
    const libs = config.libs.filter((lib) => selected.includes(lib.id));
    const backend = builder.querySelector('[name=backend]');
    const tool = builder.querySelector('[name=tool]').value;
    const output = builder.querySelector('.outputs');
    const status = builder.querySelector('[role=status]');
    backend.disabled = !selected.includes('logging4s');
    output.hidden = !libs.length;
    if (!libs.length) {
      status.textContent = 'Choose at least one library.';
      return;
    }
    const { modules, imports, jdk, scala: version } = installation(libs, choice, backend.value);
    const [build, scala] = output.querySelectorAll('pre code');
    renderBuildCode(build, dependencies(modules, tool));
    renderBuildCode(scala, imports);
    output.querySelector('.code-lang').textContent = buildFiles[tool];
    status.textContent = `Scala ${version} · JDK ${jdk}+ · ${modules.length} module${modules.length === 1 ? '' : 's'}${missing.length ? ` · ${missing.length} libraries have no ${choice.label} module` : ''}`;
  }

  const selectRuntime = (id) => {
    runtime = runtimes.includes(id) ? id : 'cats';
    document.querySelectorAll('[data-runtime-tab]').forEach((tab) => {
      tab.setAttribute('aria-pressed', String(tab.dataset.runtimeTab === runtime));
    });
    document.querySelectorAll('[data-runtime-column]').forEach((cell) => {
      cell.classList.toggle('selected-runtime', cell.dataset.runtimeColumn === runtime);
    });
    document.querySelectorAll('.starter').forEach((starter) => {
      const current = starter.querySelector('[data-runtime-panel]:not([hidden]) .source-code');
      const next = starter.querySelector(`[data-runtime-panel="${runtime}"] .source-code`);
      if (next && current) next.open = current.open;
    });
    document.querySelectorAll('[data-runtime-panel]').forEach((panel) => {
      panel.hidden = panel.dataset.runtimePanel !== runtime;
    });
    updateBuild();
  };

  builder?.addEventListener('change', updateBuild);
  document.querySelectorAll('[data-runtime-tab]').forEach((tab) => {
    tab.addEventListener('click', () => {
      store('runtime', tab.dataset.runtimeTab);
      selectRuntime(tab.dataset.runtimeTab);
      const matrix = document.querySelector('.matrix-wrap');
      if (matrix && matrix.scrollWidth > matrix.clientWidth) {
        const bounds = matrix.getBoundingClientRect();
        if (bounds.top < innerHeight && bounds.bottom > 0) {
          const selected = matrix.querySelector('th.selected-runtime').getBoundingClientRect();
          matrix.scrollLeft += selected.right - bounds.right;
        }
      }
    });
  });
  selectRuntime(stored('runtime'));
  window.addEventListener('pageshow', (e) => { if (e.persisted) selectRuntime(stored('runtime')); });
  window.addEventListener('storage', (e) => { if (e.key === 'runtime') selectRuntime(e.newValue); });

  document.querySelectorAll('[data-snippet]').forEach((button) => {
    const sample = button.closest('.sample');
    button.addEventListener('click', () => {
      sample.querySelectorAll('[data-snippet]').forEach((b) => b.setAttribute('aria-pressed', String(b === button)));
      sample.querySelectorAll('[data-snippet-panel]').forEach((p) => { p.hidden = p.dataset.snippetPanel !== button.dataset.snippet; });
    });
  });
  document.querySelectorAll('.tabs').forEach((group) => group.addEventListener('keydown', (event) => {
    // Alt, Ctrl and Cmd with an arrow belong to the browser: Alt+Left goes back.
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    const buttons = [...group.querySelectorAll('button')];
    const i = buttons.indexOf(event.target);
    const next = { ArrowLeft: i - 1, ArrowRight: i + 1, Home: 0, End: buttons.length - 1 }[event.key];
    if (i < 0 || next === undefined) return;
    event.preventDefault();
    const choice = buttons[(next + buttons.length) % buttons.length];
    choice.focus();
    choice.click();
  }));

  // ---------- code ----------

  const control = (text, action) => Object.assign(document.createElement('button'), {
    type: 'button', className: 'code-action', textContent: text, onclick: action,
  });

  function enableCode(block) {
    const pre = () => [...block.querySelectorAll('pre')].find((el) => !el.closest('[hidden]'));
    let head = block.querySelector('.code-head');
    if (!head) {
      head = document.createElement('div');
      head.className = 'code-head';
      block.prepend(head);
    }
    const copy = head.querySelector('.copy') ?? head.appendChild(control('Copy'));
    copy.className = 'copy';
    copy.setAttribute('aria-live', 'polite');
    let timer;
    copy.onclick = async () => {
      const target = pre();
      try {
        await navigator.clipboard.writeText(target.textContent);
        copy.textContent = 'Copied';
        copy.classList.add('done');
      } catch {
        const selection = window.getSelection();
        selection.selectAllChildren(target);
        copy.textContent = 'Selected';
      }
      clearTimeout(timer);
      timer = setTimeout(() => {
        copy.textContent = 'Copy';
        copy.classList.remove('done');
      }, 1600);
    };
    if (block.classList.contains('sample') || block.querySelector('.code-lang')?.textContent === 'Terminal') return;
    const wrap = control('Wrap', () => {
      const on = block.classList.toggle('nowrap');
      wrap.setAttribute('aria-pressed', String(!on));
    });
    wrap.setAttribute('aria-pressed', String(!block.classList.contains('nowrap')));
    head.insertBefore(wrap, copy);
  }
  document.querySelectorAll('.code').forEach((block) => enableCode(block));

  // ---------- navigation ----------

  const menu = document.querySelector('[data-nav-toggle]');
  const sections = document.querySelector('.page-sections');
  const showNav = (open) => {
    document.body.classList.toggle('nav-open', open);
    menu?.setAttribute('aria-expanded', String(open));
    menu?.setAttribute('aria-label', open ? 'Close navigation' : 'Open navigation');
    if (open && sections) sections.open = false;
  };
  menu?.addEventListener('click', () => showNav(!document.body.classList.contains('nav-open')));
  document.addEventListener('click', (e) => {
    if (!e.target.closest('[data-nav-toggle], .sidebar') || e.target.closest('.sidebar a')) showNav(false);
    if (sections && !e.target.closest('.page-sections summary')) sections.open = false;
  });
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || document.querySelector('dialog[open]')) return;
    if (document.body.classList.contains('nav-open')) {
      showNav(false);
      menu.focus();
    }
    if (sections?.open) {
      sections.open = false;
      sections.querySelector('summary').focus();
    }
  });
  matchMedia('(max-width: 860px)').addEventListener('change', () => showNav(false));

  // The menu scrolls on its own, and the open page can be below its fold.
  const openPage = document.querySelector('.nav-group a[aria-current="page"]');
  const sidebar = openPage?.closest('.sidebar');
  if (sidebar && openPage.getBoundingClientRect().bottom > sidebar.getBoundingClientRect().bottom) {
    sidebar.scrollTop = openPage.offsetTop - sidebar.clientHeight / 2;
  }

  const tocLinks = [...document.querySelectorAll('.toc a[href^="#"]')];
  const targets = tocLinks.map((link) => document.getElementById(decodeURIComponent(link.hash.slice(1)))).filter(Boolean);

  if (targets.length) {
    const spy = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        tocLinks.forEach((link) => link.classList.toggle('active', decodeURIComponent(link.hash.slice(1)) === entry.target.id));
      });
    }, { rootMargin: '-15% 0px -75% 0px' });

    targets.forEach((target) => spy.observe(target));
  }

  // ---------- diagrams: mermaid loads only when a diagram scrolls near, and redraws in the theme's colours ----------

  const diagrams = [...document.querySelectorAll('pre.mermaid')];

  if (diagrams.length) {
    diagrams.forEach((diagram) => { diagram.dataset.source = diagram.textContent; });
    let loading = null;

    const load = () => loading ??= new Promise((resolve, reject) => {
      const script = Object.assign(document.createElement('script'), { src: '/assets/vendor/mermaid.min.js' });
      script.onload = resolve;
      script.onerror = reject;
      document.head.append(script);
    });

    const sizeControls = new ResizeObserver((entries) => {
      for (const { target, contentRect } of entries) {
        const width = target.querySelector('svg')?.viewBox.baseVal.width;
        const button = target.previousElementSibling;
        if (!width || !button) continue;
        button.hidden = width <= contentRect.width + 1;
        target.tabIndex = target.classList.contains('full-size') && !button.hidden ? 0 : -1;
      }
    });

    const enableZoom = (diagram) => {
      const width = diagram.querySelector('svg')?.viewBox.baseVal.width;
      if (!width) return;
      diagram.style.setProperty('--diagram-width', `${width}px`);
      if (diagram.previousElementSibling) return;
      const zoom = control('Full size', () => {
        const full = diagram.classList.toggle('full-size');
        zoom.textContent = full ? 'Fit to width' : 'Full size';
        diagram.tabIndex = full ? 0 : -1;
      });
      zoom.hidden = true;
      diagram.before(zoom);
      sizeControls.observe(diagram);
    };

    const draw = async () => {
      await load();
      const css = getComputedStyle(root);
      const token = (name) => css.getPropertyValue(name).trim();
      window.mermaid.initialize({
        startOnLoad: false,
        securityLevel: 'strict',
        theme: 'base',
        fontFamily: token('--f-body'),
        themeVariables: {
          darkMode: isDark(),
          fontFamily: token('--f-body'),
          fontSize: '14px',
          background: token('--panel'),
          primaryColor: token('--panel'),
          primaryTextColor: token('--tx'),
          primaryBorderColor: token('--line-2'),
          secondaryColor: token('--panel-2'),
          tertiaryColor: token('--panel'),
          lineColor: token('--tx-3'),
          textColor: token('--tx'),
          clusterBkg: token('--panel-2'),
          clusterBorder: token('--acc-bar'),
          edgeLabelBackground: token('--panel'),
        },
      });
      diagrams.forEach((diagram) => {
        diagram.removeAttribute('data-processed');
        diagram.textContent = diagram.dataset.source;
      });
      await window.mermaid.run({ nodes: diagrams });
      diagrams.forEach(enableZoom);
    };

    const watch = new IntersectionObserver((entries) => {
      if (!entries.some((entry) => entry.isIntersecting)) return;
      watch.disconnect();
      draw().catch(() => {});
    }, { rootMargin: '400px 0px' });

    diagrams.forEach((diagram) => watch.observe(diagram));
    themeListeners.push(() => { if (loading) draw().catch(() => {}); });
  }

  // ---------- search: Pagefind, loaded on first use ----------

  const dialog = document.querySelector('[data-search]');

  if (dialog) {
    const input = dialog.querySelector('[data-search-input]');
    const list = dialog.querySelector('[data-search-results]');
    const status = dialog.querySelector('[data-search-status]');
    const all = dialog.querySelector('[data-search-all]');
    const more = dialog.querySelector('[data-search-more]');
    const lib = dialog.dataset.lib;
    let pagefind;
    let latest = 0;
    let results = [];
    const engine = () => pagefind ??= import('/pagefind/pagefind.js').then(async (module) => {
      await module.init?.();
      return module;
    });
    const unavailable = () => {
      pagefind = null;
      status.textContent = 'Search is unavailable. Try again.';
    };
    const open = () => {
      showNav(false);
      if (sections) sections.open = false;
      if (!dialog.open) dialog.showModal();
      input.select();
      engine().catch(unavailable);
    };

    const resultItem = (result) => {
      const from = result.filters?.lib?.[0];
      const title = result.meta?.title ?? '';
      const name = from && from !== 'hub' ? title.replace(`${from} · `, '') : title;
      const badge = from && from !== 'hub' && name !== from ? `<span class="search-lib">${esc(from)}</span>` : '';
      const sub = result.sub_results?.find((s) => s.url !== result.url && !title.endsWith(s.title));
      return `<li><a href="${esc(sub?.url ?? result.url)}">${badge}<b>${esc(name)}</b>${sub ? ` <span class="sub">› ${esc(sub.title)}</span>` : ''}<p>${sub?.excerpt ?? result.excerpt}</p></a></li>`;
    };

    const showPage = async () => {
      const mine = latest;
      const start = list.children.length;
      more.disabled = true;
      try {
        const page = await Promise.all(results.slice(start, start + 12).map((item) => item.data()));
        if (mine !== latest) return;
        list.insertAdjacentHTML('beforeend', page.map(resultItem).join(''));
        const count = list.children.length;
        more.hidden = count >= results.length;
        status.textContent = results.length
          ? `${count} of ${results.length} page${results.length === 1 ? '' : 's'}${lib && !all.checked ? ` in ${lib}` : ''}`
          : `Nothing found${lib && !all.checked ? ` in ${lib} — try all libraries` : ''}`;
        if (start) list.children[start]?.firstElementChild.focus();
      } catch {
        if (mine === latest) unavailable();
      } finally {
        if (mine === latest) more.disabled = false;
      }
    };

    const run = async () => {
      const query = input.value.trim();
      const mine = ++latest;
      list.replaceChildren();
      more.hidden = true;
      results = [];
      status.textContent = query ? 'Searching…' : '';
      if (!query) return;
      try {
        const index = await engine();
        if (mine !== latest) return;
        const search = await index.debouncedSearch(query, lib && !all.checked ? { filters: { lib } } : {}, 120);
        if (!search || mine !== latest) return;
        results = search.results;
        await showPage();
      } catch {
        if (mine === latest) unavailable();
      }
    };

    document.querySelectorAll('[data-search-open]').forEach((button) => button.addEventListener('click', open));
    dialog.querySelector('[data-search-close]').addEventListener('click', () => dialog.close());
    dialog.addEventListener('click', (e) => {
      if (e.target === dialog || e.target.closest('.search-results a')) dialog.close();
    });
    dialog.querySelector('[data-search-form]').addEventListener('submit', (event) => {
      event.preventDefault();
      list.querySelector('a')?.click();
    });
    input.addEventListener('input', run);
    all?.addEventListener('change', run);
    more.addEventListener('click', showPage);
    dialog.addEventListener('keydown', (e) => {
      if (e.isComposing) return;
      if (e.key === 'Escape') {
        e.preventDefault();
        dialog.close();
        return;
      }
      if (!['ArrowDown', 'ArrowUp'].includes(e.key) || !list.children.length) return;
      e.preventDefault();
      const links = [...list.querySelectorAll('a')];
      if (!more.hidden) links.push(more);
      const index = links.indexOf(document.activeElement);
      if (e.key === 'ArrowDown') (links[index + 1] ?? input).focus();
      else (index < 0 ? links.at(-1) : links[index - 1] ?? input).focus();
    });

    document.addEventListener('keydown', (event) => {
      const typing = /^(input|textarea|select)$/i.test(document.activeElement?.tagName ?? '') || document.activeElement?.isContentEditable;
      const shortcut = (event.ctrlKey || event.metaKey) && !event.shiftKey && !event.altKey && event.key.toLowerCase() === 'k';
      if (shortcut || (event.key === '/' && !typing)) {
        event.preventDefault();
        open();
      }
    });
  }
})();
