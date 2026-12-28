// React runner (React track). The page transforms JSX/TSX with sucrase (shared/runner/reactCompile.js, lazy-loaded with
// the runtime) and mounts the result in a visible sandboxed frame, exactly like the Svelte runner (src/lib/runner/svelte.ts):
// opaque origin (sandbox="allow-scripts allow-forms", no allow-same-origin), a CSP without network, every module passed as
// source text and linked with an import map. The React runtime is React's DEVELOPMENT build (generated/react-runtime.json,
// scripts/build-react-runtime.mjs), so React's own warnings show as they would under `vite dev`.
//
// The entry module decides what runs: a default export that is a component is rendered into #root with createRoot (no
// StrictMode unless the code wraps itself in <StrictMode>); a module without one runs as a script (it may call createRoot on
// document.getElementById('root') itself, like a Vite main.jsx, or only log). The content tools run the same contract in Node
// (content/tools/react-client.mjs), which is what every answer key is checked against.
import inspectSrc from '../../../shared/runner/inspect.js?raw';
import type { RunLine, RunResult } from './sandbox';
import { locate, type ErrorSite, type Frame } from './stack';

export const REACT_WATCHDOG_MS = 3000;
/** A predict run is over when nothing has been printed for this long after mounting (or at REACT_SETTLE_MAX_MS). */
export const REACT_QUIET_MS = 400;
export const REACT_SETTLE_MAX_MS = 3000;

export interface ReactSources {
  /** Repo files (paths as in the repo), or {} for a lesson. */
  files: Record<string, string>;
  /** npm packages bundled for this repo: { specifier: module source }. */
  vendor?: Record<string, string>;
  /** The module to run: its path (imports resolve from there) and source. */
  entry: { path: string; source: string };
  /** A missing `./X` component import becomes a labelled placeholder component (lesson snippets). */
  placeholders?: boolean;
}

export interface CompiledReactApp {
  modules: Record<string, string>;
  entry: string;
  placeholders: string[];
  /** Stub specifier → why it couldn't be loaded. */
  missing: Record<string, string>;
}

export class ReactCompileError extends Error {
  constructor(
    message: string,
    readonly file: string,
    readonly line?: number,
  ) {
    super(message);
  }
}

const REPO = '@repo/';
type Compiler = typeof import('../../../shared/runner/reactCompile.js');
type Runtime = { version: string; versions: Record<string, string>; modules: Record<string, string> };
let compilerPromise: Promise<Compiler> | null = null;
let runtimePromise: Promise<Runtime> | null = null;
const compiler = () => (compilerPromise ??= import('../../../shared/runner/reactCompile.js'));
export const reactRuntime = () => (runtimePromise ??= import('./generated/react-runtime.json').then((m) => (m.default ?? m) as Runtime));

/** Specifiers the runtime bundle provides (react, react-dom/client, @testing-library/react, …). */
const isRuntime = (spec: string, runtime: Runtime) => Object.prototype.hasOwnProperty.call(runtime.modules, spec);

/** Transforms the entry and everything it imports from the repo into frame modules. */
export async function compileReactApp(src: ReactSources): Promise<CompiledReactApp> {
  const [c, runtime] = await Promise.all([compiler(), reactRuntime()]);
  const files: Record<string, string> = { ...src.files, [src.entry.path]: src.entry.source };
  const modules: Record<string, string> = {};
  const missingWhy: Record<string, string> = {};
  const placeholders: string[] = [];
  const queue = [src.entry.path];
  const done = new Set<string>();

  function missing(spec: string, from: string, why: string): string {
    const key = `@missing/${encodeURIComponent(from + ':' + spec)}`;
    missingWhy[key] = `Cannot load "${spec}" (imported by ${from}): ${why}`;
    modules[key] = `throw new Error(${JSON.stringify(missingWhy[key])});`;
    return key;
  }

  function link(code: string, from: string): string {
    return code.replace(c.SPEC, (m, pre: string, q: string, spec: string) => {
      if (isRuntime(spec, runtime) || src.vendor?.[spec]) return m;
      if (c.isStyleImport(spec)) return pre + q + '@react-runner/empty' + q;
      if (!spec.startsWith('.'))
        return pre + q + missing(spec, from, src.vendor ? "this npm package isn't bundled for the console" : 'the console has React, react-dom and the Testing Library, not other npm packages') + q;
      const path = c.resolvePath(from, spec);
      const real = c.findFile(files, path);
      if (real) {
        queue.push(real);
        return pre + q + REPO + real + q;
      }
      const name = path.split('/').pop()!.replace(/\.(jsx|tsx|js|ts)$/, '');
      if (src.placeholders && /^[A-Z]\w*$/.test(name)) {
        const p = `${path.replace(/\.(jsx|tsx|js|ts)$/, '')}.jsx`;
        files[p] = c.placeholderSource(name);
        placeholders.push(name);
        queue.push(p);
        return pre + q + REPO + p + q;
      }
      return pre + q + missing(spec, from, "the file isn't part of this repo") + q;
    });
  }

  while (queue.length) {
    const path = queue.shift()!;
    if (done.has(path)) continue;
    done.add(path);
    if (!c.REACT_MODULE.test(path)) throw new ReactCompileError('The React console runs .jsx, .tsx, .js and .ts files.', path);
    let code: string;
    try {
      // Lesson and console code (the entry) is read as TSX, so a snippet may use TypeScript without a separate fence.
      code = c.transformReact(files[path], path === src.entry.path && !src.files[path] ? path.replace(/\.jsx$/, '.tsx') : path);
    } catch (e) {
      const err = e as { message?: string; line?: number };
      throw new ReactCompileError(err.message ?? String(e), path, err.line);
    }
    modules[REPO + path] = link(code, path);
  }
  modules['@react-runner/empty'] = 'export {};';
  return { modules, entry: REPO + src.entry.path, placeholders, missing: missingWhy };
}

const CSP =
  "default-src 'none'; script-src 'unsafe-inline' 'unsafe-eval' blob:; style-src 'unsafe-inline'; img-src data: blob:; form-action 'none'";

// The frame. Console calls become lines (React's development warnings without their component stack); an uncaught error
// (render, effect, event handler, promise) becomes an error line with where it was thrown; an error an error boundary caught
// becomes a warning line; a recoverable error (a hydration mismatch) a warning line. Keep in step with content/tools/react-client.mjs.
const HOST = `<!doctype html><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="${CSP}">
<style>body{margin:8px;font:16px system-ui,sans-serif;color:#111;background:#fff}</style>
<div id="root"></div>
<script>
${inspectSrc.replace(/^export /gm, '')}
const send = (m) => parent.postMessage(m, '*');
const clean = (t) => { const ls = String(t).split('\\n'); const at = ls.findIndex((l, i) => i > 0 && /^\\s+at\\s/.test(l)); return (at < 0 ? ls : ls.slice(0, at)).join('\\n').replace(/\\s+$/, ''); };
for (const level of ['log', 'info', 'debug', 'warn', 'error']) console[level] = (...a) => send({ type: 'line', level, text: level === 'warn' || level === 'error' ? clean(formatArgs(a)) : formatArgs(a) });
const describe = (e) => (e instanceof Error ? (e.name || 'Error') + ': ' + e.message : formatArgs([e])).replace(/\\u001b\\[[0-9;]*m/g, '').split(/\\n\\s*\\n/)[0].replace(/\\s+$/, '');
const origins = {};
const fail = (prefix, e) => {
  let where;
  try { if (e instanceof Error && typeof e.stack === 'string') where = { stack: e.stack.slice(0, 4000), origins }; } catch {}
  send({ type: 'line', level: 'error', text: prefix + describe(e), where });
};
addEventListener('error', (e) => { e.preventDefault(); fail('Uncaught ', e.error ?? e.message); });
addEventListener('unhandledrejection', (e) => { e.preventDefault(); fail('Uncaught (in promise) ', e.reason); });
setInterval(() => send({ type: 'tick' }), 500);
new ResizeObserver(() => send({ type: 'size', height: document.documentElement.scrollHeight })).observe(document.body);
addEventListener('message', async (ev) => {
  if (ev.source !== parent || !ev.data || ev.data.type !== 'run') return;
  const imports = {};
  for (const [spec, code] of Object.entries(ev.data.modules)) origins[imports[spec] = URL.createObjectURL(new Blob([code], { type: 'text/javascript' }))] = [spec, 0];
  const map = document.createElement('script');
  map.type = 'importmap';
  map.textContent = JSON.stringify({ imports });
  document.head.append(map);
  try {
    const React = await import('react');
    const { createRoot } = await import('react-dom/client');
    const mod = await import(ev.data.entry);
    const C = mod.default;
    if (typeof C === 'function' || (C && typeof C === 'object' && C.$$typeof)) {
      const root = createRoot(document.getElementById('root'), {
        onUncaughtError: (e) => fail('Uncaught ', e),
        onCaughtError: (e) => send({ type: 'line', level: 'warn', text: 'Caught by an error boundary: ' + describe(e) }),
        onRecoverableError: (e) => send({ type: 'line', level: 'warn', text: 'Recoverable error: ' + describe(e) }),
      });
      root.render(React.createElement(C));
    }
    send({ type: 'mounted' });
  } catch (e) {
    fail('Uncaught ', e);
    send({ type: 'mounted', failed: true });
  }
});
send({ type: 'ready' });
</script>`;

/** The repo and console frames of an error from the frame (sucrase keeps lines, so a module's line is its source's). */
function reactFrames(app: CompiledReactApp, site: ErrorSite): Frame[] {
  return locate(site, (module, line) => (module?.startsWith(REPO) ? line : 0)).map((f) => ({
    ...f,
    file: f.file === app.entry ? null : f.file!.slice(REPO.length),
  }));
}

export interface ReactMountHandle {
  /** Resolves once mounted (or failed/stopped). */
  ready: Promise<'ok' | 'error' | 'timeout'>;
  /** Milliseconds since the frame last printed a line (or mounted). */
  quietFor(): number;
  stop(): void;
}

/**
 * Mounts a compiled app in a new frame inside `container` (replacing any earlier one). Console lines and uncaught errors go
 * to `onLine`; `onStop` reports the watchdog removing a frame that stopped answering.
 */
export function mountReactApp(
  container: HTMLElement,
  app: CompiledReactApp,
  runtime: Record<string, string>,
  vendor: Record<string, string> | undefined,
  onLine: (l: RunLine) => void,
  onStop: (why: string) => void,
): ReactMountHandle {
  container.replaceChildren();
  const frame = document.createElement('iframe');
  frame.setAttribute('sandbox', 'allow-scripts allow-forms');
  frame.setAttribute('title', 'Component preview');
  frame.style.cssText = 'width:100%;height:80px;border:0;display:block;background:#fff';
  frame.srcdoc = HOST;
  let last = Date.now();
  let lastLine = Date.now();
  let settled = false;
  let resolveReady: (v: 'ok' | 'error' | 'timeout') => void;
  const ready = new Promise<'ok' | 'error' | 'timeout'>((r) => (resolveReady = r));
  const settle = (v: 'ok' | 'error' | 'timeout') => {
    if (!settled) (settled = true), resolveReady(v);
  };
  const watchdog = setInterval(() => {
    if (Date.now() - last > REACT_WATCHDOG_MS) {
      stop();
      onStop(`Stopped: the component stopped responding for ${REACT_WATCHDOG_MS / 1000} seconds (an endless loop?). The preview was removed.`);
      settle('timeout');
    }
  }, 500);
  let booted = false;
  function onMessage(ev: MessageEvent) {
    if (ev.source !== frame.contentWindow) return;
    const m = ev.data as { type?: string; level?: RunLine['level']; text?: string; height?: number; failed?: boolean; where?: ErrorSite } | null;
    if (!m || typeof m !== 'object') return;
    last = Date.now();
    if (m.type === 'ready') {
      if (booted) return;
      booted = true;
      frame.contentWindow!.postMessage({ type: 'run', modules: { ...runtime, ...vendor, ...app.modules }, entry: app.entry }, '*');
    } else if (m.type === 'line') {
      lastLine = Date.now();
      const stub = /'(@missing\/[^']+)'/.exec(String(m.text))?.[1];
      const frames = m.where ? reactFrames(app, m.where) : [];
      onLine({ level: m.level ?? 'log', text: stub && app.missing[stub] ? 'Uncaught Error: ' + app.missing[stub] : String(m.text), ...(frames.length && { frames }) });
    } else if (m.type === 'size' && m.height) frame.style.height = `${Math.min(Math.max(m.height, 40), 600)}px`;
    else if (m.type === 'mounted') {
      lastLine = Date.now();
      settle(m.failed ? 'error' : 'ok');
    }
  }
  function stop() {
    clearInterval(watchdog);
    window.removeEventListener('message', onMessage);
    frame.remove();
    settle('timeout');
  }
  window.addEventListener('message', onMessage);
  container.append(frame);
  return { ready, stop, quietFor: () => Date.now() - lastLine };
}

/** What a predict_output question grades: the console.log/info/debug lines, one per call (warnings and errors are shown, not graded). */
export const reactOutput = (lines: RunLine[]) =>
  lines
    .filter((l) => l.level === 'log' || l.level === 'info' || l.level === 'debug')
    .map((l) => l.text)
    .join('\n');

/**
 * Runs a component or module (the entry `App.jsx`) in a hidden frame and returns what it printed once it went quiet: the
 * predict_output run for the React track. Never rejects.
 */
export async function runReactSnippet(code: string, files: Record<string, string> = {}): Promise<RunResult> {
  const t0 = Date.now();
  const lines: RunLine[] = [];
  const host = document.createElement('div');
  host.setAttribute('aria-hidden', 'true');
  host.style.cssText = 'position:fixed;left:-10000px;top:0;width:600px;height:400px;overflow:hidden';
  document.body.append(host);
  let stoppedWhy: string | null = null;
  let compileFailed = false;
  let handle: ReactMountHandle | null = null;
  try {
    const [runtime, app] = await Promise.all([reactRuntime(), compileReactApp({ files, entry: { path: 'App.jsx', source: code } })]);
    handle = mountReactApp(host, app, runtime.modules, undefined, (l) => lines.push(l), (why) => (stoppedWhy = why));
    const r = await handle.ready;
    if (r !== 'timeout') {
      const until = Date.now() + REACT_SETTLE_MAX_MS;
      while (Date.now() < until && handle.quietFor() < REACT_QUIET_MS && !stoppedWhy) await new Promise((res) => setTimeout(res, 50));
    }
  } catch (e) {
    const where = e instanceof ReactCompileError && e.line ? ` (line ${e.line})` : '';
    compileFailed = true;
    lines.push({ level: 'error', text: `${e instanceof Error ? e.message : String(e)}${where}` });
  } finally {
    handle?.stop();
    host.remove();
  }
  if (stoppedWhy) lines.push({ level: 'error', text: stoppedWhy });
  const failed = compileFailed || lines.some((l) => l.level === 'error' && /^Uncaught/.test(l.text));
  return { lines, output: reactOutput(lines), status: stoppedWhy ? 'timeout' : failed ? 'error' : 'ok', ms: Date.now() - t0 };
}
