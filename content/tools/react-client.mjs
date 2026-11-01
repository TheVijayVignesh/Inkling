// (child process) Runs React track code for the content tools, the way the browser frame does (src/lib/runner/react.ts): the
// files are transformed by the app's own reactCompile.js (sucrase, development JSX), React's DEVELOPMENT build runs in jsdom,
// and the entry's default export (a component) is rendered with createRoot into #root, or the entry runs as a script.
// Everything runs inside React's act(), so renders, effects and state updates are flushed before anything is read; then the
// run waits (in act) until nothing changes for three 20 ms rounds (at most 3 s), like the browser's "quiet" wait.
//   node content/tools/react-client.mjs <request.json>     → stdout: { ok, result } | { ok: false, error }
// request: { kind: 'mount', files, entry, options: { props, actions } } | { kind: 'ssr', files, entry, props }
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, posix } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { formatArgs } from '../../src/lib/runner/inspect.js';
import { cleanReactMessage, findFile, isStyleImport, placeholderSource, REACT_MODULE, REACT_SPECIFIERS, resolvePath, SPEC, transformReact } from '../../src/lib/runner/reactCompile.js';

const here = dirname(fileURLToPath(import.meta.url));

/** Writes every module the entry reaches, transformed and linked, into a fresh directory inside the repo (so react resolves). */
export function buildReact(files, entry, { placeholders = false } = {}) {
  const dir = join(here, '.tmp-run', `react-${process.pid}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`);
  const all = { ...files };
  const queue = [entry];
  const done = new Set();
  const out = (p) => `${p}.mjs`;
  const write = (p, code) => {
    mkdirSync(dirname(join(dir, p)), { recursive: true });
    writeFileSync(join(dir, p), code);
  };
  write('__empty__.mjs', 'export {};\n');
  let stubs = 0;
  const stub = (msg) => {
    const name = `__missing_${stubs++}__.mjs`;
    write(name, `throw new Error(${JSON.stringify(msg)});\n`);
    return name;
  };
  while (queue.length) {
    const path = queue.shift();
    if (done.has(path)) continue;
    done.add(path);
    if (!REACT_MODULE.test(path)) throw new Error(`${path}: the React runner runs .jsx, .tsx, .js and .ts files`);
    // The entry of a lesson or check is read as TSX (a snippet may use TypeScript), as in the browser.
    const code = transformReact(all[path], path === entry && /\.jsx$/.test(path) ? path.replace(/\.jsx$/, '.tsx') : path);
    const rel = (target) => {
      const r = posix.relative(posix.dirname(path), target);
      return r.startsWith('.') ? r : `./${r}`;
    };
    const linked = code.replace(SPEC, (m, pre, q, spec) => {
      if (REACT_SPECIFIERS.includes(spec)) return m;
      if (isStyleImport(spec)) return pre + q + rel('__empty__.mjs') + q;
      if (!spec.startsWith('.')) return pre + q + rel(stub(`Cannot load "${spec}" (imported by ${path}): the console has React, react-dom and the Testing Library, not other npm packages`)) + q;
      const p = resolvePath(path, spec);
      const real = findFile(all, p);
      if (real) {
        queue.push(real);
        return pre + q + rel(out(real)) + q;
      }
      const name = p.split('/').pop().replace(/\.(jsx|tsx|js|ts)$/, '');
      if (placeholders && /^[A-Z]\w*$/.test(name)) {
        const ph = `${p.replace(/\.(jsx|tsx|js|ts)$/, '')}.jsx`;
        all[ph] = placeholderSource(name);
        queue.push(ph);
        return pre + q + rel(out(ph)) + q;
      }
      return pre + q + rel(stub(`Cannot load "${spec}" (imported by ${path}): the file isn't part of this repo`)) + q;
    });
    write(out(path), linked);
  }
  return { dir, url: pathToFileURL(join(dir, out(entry))).href };
}

/** An uncaught error as one line or paragraph: its name and the first paragraph of its message, without terminal colours (keep in step with HOST in src/lib/runner/react.ts). */
export const describeError = (e) => {
  const raw = e instanceof Error ? (e.name || 'Error') + ': ' + e.message : formatArgs([e]);
  return raw.replace(/\u001b\[[0-9;]*m/g, '').split(/\n\s*\n/)[0].replace(/\s+$/, '');
};
const norm = (s) => s.replace(/\s+/g, ' ').trim();
export const cleanHtml = (html) => html.replace(/<!--[^>]*-->/g, '').replace(/\s+/g, ' ').replace(/>\s+</g, '><').trim();

let dom;
function ensureDom() {
  if (dom) return dom;
  // jsdom comes from content/tools/node_modules (npm ci in content/tools).
  return (async () => {
    const { JSDOM, VirtualConsole } = await import('./node_modules/jsdom/lib/api.js');
    const virtualConsole = new VirtualConsole(); // jsdom's own reports (uncaught errors) are taken from the window's error event
    dom = new JSDOM('<!doctype html><html><body><div id="root"></div></body></html>', { pretendToBeVisual: true, virtualConsole, url: 'http://localhost/' });
    const w = dom.window;
    const keys = Object.getOwnPropertyNames(w).filter((k) => /^[A-Z]/.test(k) && !(k in globalThis));
    for (const k of keys) globalThis[k] = w[k];
    for (const k of ['window', 'document', 'navigator', 'getComputedStyle', 'requestAnimationFrame', 'cancelAnimationFrame', 'location', 'localStorage', 'sessionStorage', 'matchMedia'])
      if (w[k] !== undefined) Object.defineProperty(globalThis, k, { value: k === 'window' ? w : typeof w[k] === 'function' ? w[k].bind(w) : w[k], configurable: true, writable: true });
    for (const k of ['Event', 'CustomEvent', 'KeyboardEvent', 'MouseEvent', 'InputEvent', 'FocusEvent', 'EventTarget', 'Node', 'Element', 'HTMLElement', 'Text', 'DocumentFragment', 'AbortController', 'AbortSignal'])
      globalThis[k] = w[k];
    globalThis.IS_REACT_ACT_ENVIRONMENT = true;
    return dom;
  })();
}

/** Mounts (or runs) the entry, runs the actions, and reports what the frame would have shown. */
export async function mountReact(files, entry, { props = {}, actions = [], placeholders = false } = {}) {
  await ensureDom();
  const lines = [];
  const describe = describeError;
  const push = (level, text) => lines.push({ level, text });
  const uncaught = (e, prefix = 'Uncaught ') => push('error', prefix + describe(e));
  const saved = globalThis.console;
  const patched = Object.create(saved);
  // Like the real console (and the frame's), these return undefined: `useEffect(() => console.log(x))` returns no cleanup.
  for (const level of ['log', 'info', 'debug', 'warn', 'error'])
    patched[level] = (...a) => void push(level, level === 'warn' || level === 'error' ? cleanReactMessage(formatArgs(a)) : formatArgs(a));
  globalThis.console = patched;
  const onError = (ev) => {
    ev.preventDefault();
    uncaught(ev.error ?? ev.message);
  };
  const onRejection = (e) => uncaught(e, 'Uncaught (in promise) ');
  window.addEventListener('error', onError);
  process.on('unhandledRejection', onRejection);
  document.body.innerHTML = '<div id="root"></div>';
  const { dir, url } = buildReact(files, entry, { placeholders });
  let root;
  try {
    const React = await import('react');
    const { createRoot } = await import('react-dom/client');
    const act = React.act;
    const safeAct = async (fn) => {
      try {
        await act(fn);
      } catch (e) {
        uncaught(e);
      }
    };
    const snapshot = () => `${lines.length}|${document.body.innerHTML}`;
    const settle = async () => {
      let still = 0;
      let before = snapshot();
      for (let t = 0; t < 150 && still < 3; t++) {
        await safeAct(() => new Promise((r) => setTimeout(r, 20)));
        const now = snapshot();
        still = now === before ? still + 1 : 0;
        before = now;
      }
    };
    // The module itself runs outside act(), as in the browser: a Testing Library render() inside it uses its own act() and
    // must flush at once; a script's own createRoot().render() goes through React's scheduler and is flushed by settle().
    globalThis.IS_REACT_ACT_ENVIRONMENT = false;
    let mod;
    try {
      mod = await import(url);
    } catch (e) {
      uncaught(e);
    }
    globalThis.IS_REACT_ACT_ENVIRONMENT = true;
    const C = mod?.default;
    if (typeof C === 'function' || (C && typeof C === 'object' && C.$$typeof))
      await safeAct(async () => {
        root = createRoot(document.getElementById('root'), {
          onUncaughtError: (e) => uncaught(e),
          onCaughtError: (e) => push('warn', 'Caught by an error boundary: ' + describe(e)),
          onRecoverableError: (e) => push('warn', 'Recoverable error: ' + describe(e)),
        });
        root.render(React.createElement(C, props));
      });
    await settle();
    const text = () => norm(document.body.textContent ?? '');
    const texts = [text()];
    const nativeSet = (el, prop, v) => {
      const proto = el instanceof window.HTMLTextAreaElement ? window.HTMLTextAreaElement.prototype : el instanceof window.HTMLSelectElement ? window.HTMLSelectElement.prototype : window.HTMLInputElement.prototype;
      Object.getOwnPropertyDescriptor(proto, prop).set.call(el, v);
    };
    for (const a of actions) {
      const sel = a.click ?? a.input ?? a.select ?? a.check ?? a.submit ?? a.key ?? a.focus ?? a.blur;
      const el = sel !== undefined ? document.querySelector(sel) : null;
      if (sel !== undefined && !el) throw new Error(`no element ${sel}`);
      await safeAct(async () => {
        if (a.click) el.click();
        else if (a.input) {
          nativeSet(el, 'value', a.value);
          el.dispatchEvent(new window.Event('input', { bubbles: true }));
        } else if (a.select) {
          nativeSet(el, 'value', a.value);
          el.dispatchEvent(new window.Event('change', { bubbles: true }));
        } else if (a.check) {
          if (el.checked !== a.checked) el.click();
        } else if (a.submit) (el.tagName === 'FORM' ? el : el.form).requestSubmit();
        else if (a.key) {
          el.dispatchEvent(new window.KeyboardEvent('keydown', { key: a.value, bubbles: true }));
          el.dispatchEvent(new window.KeyboardEvent('keyup', { key: a.value, bubbles: true }));
        } else if (a.focus) el.focus();
        else if (a.blur) el.blur();
        if (a.wait) await new Promise((r) => setTimeout(r, a.wait));
      });
      await settle();
      texts.push(text());
    }
    const html = cleanHtml(document.body.innerHTML);
    const res = result([...lines], texts, html); // before unmounting: the browser frame is never unmounted
    if (root) await safeAct(() => root.unmount());
    return res;
  } finally {
    globalThis.console = saved;
    window.removeEventListener('error', onError);
    process.off('unhandledRejection', onRejection);
    rmSync(dir, { recursive: true, force: true });
  }
}

/** The result shape every check compares: texts after mount and each action, final html, and the console. */
function result(lines, texts, html) {
  const graded = lines.filter((l) => l.level === 'log' || l.level === 'info' || l.level === 'debug');
  const shown = lines.map((l) => (l.level === 'warn' ? `warning ${l.text}` : l.level === 'error' ? `error ${l.text}` : l.text));
  return {
    texts,
    text: texts.at(-1),
    html,
    lines,
    output: graded.map((l) => l.text).join('\n'),
    logs: shown.join('\n'),
    warnings: lines.filter((l) => l.level === 'warn' || (l.level === 'error' && !/^Uncaught/.test(l.text))).map((l) => l.text),
    error: lines.find((l) => l.level === 'error' && /^Uncaught/.test(l.text))?.text,
  };
}

/** Server-renders the entry's default export with react-dom/server (Node build) and returns the HTML. */
export async function ssrReact(files, entry, props = {}) {
  const { dir, url } = buildReact(files, entry);
  try {
    const React = await import('react');
    const { renderToString } = await import('react-dom/server');
    const mod = await import(url);
    return cleanHtml(renderToString(React.createElement(mod.default, props)));
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

// Child-process entry: node content/tools/react-client.mjs <request.json> (or <requests.json> with { batch: [...] })
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const req = JSON.parse(readFileSync(process.argv[2], 'utf8'));
  const one = async (r) => {
    try {
      const value = r.kind === 'ssr' ? await ssrReact(r.files, r.entry, r.props) : await mountReact(r.files, r.entry, r.options);
      return { ok: true, result: value };
    } catch (e) {
      return { ok: false, error: e instanceof Error ? `${e.name === 'ReactTransformError' ? `${e.file}${e.line ? `:${e.line}` : ''}: ` : `${e.name}: `}${e.message}` : String(e) };
    }
  };
  const out = await one(req);
  process.stdout.write(JSON.stringify(out));
  process.exit(0);
}
