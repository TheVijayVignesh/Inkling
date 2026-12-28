// Svelte runner (M9). The page compiles components with svelte/compiler (lazy-loaded: its own chunk, fetched on the
// first Svelte run) and mounts the result in a visible sandboxed frame: opaque origin (sandbox="allow-scripts
// allow-forms", no allow-same-origin), CSP without network (forms can't submit anywhere), so the component can't reach
// the app's storage. The frame gets every module it needs as source text (the Svelte runtime from
// generated/svelte-runtime.json, the repo's compiled files, npm packages from the repo's vendor bundle) and links them
// with an import map. A heartbeat watchdog removes a frame that stops answering (an infinite loop) after 3 s; Svelte
// itself stops runaway effects (effect_update_depth_exceeded). In Safari a synchronous loop can still freeze the tab,
// because Safari runs sandboxed frames on the page's thread.
import inspectSrc from '../../../shared/runner/inspect.js?raw';
import type { RunLine } from './sandbox';
import { lineMap, locate, originalLine, type ErrorSite, type Frame, type LineMap } from './stack';

export const SVELTE_WATCHDOG_MS = 3000;

export interface SvelteSources {
  /** Repo files (paths as in the repo), or {} for a lesson. */
  files: Record<string, string>;
  /** TypeScript files as JavaScript (published with the repo). */
  transpiled?: Record<string, string>;
  /** npm packages for this repo: { specifier: module source }. */
  vendor?: Record<string, string>;
  /** The component to mount: its path (imports resolve from there) and source. */
  entry: { path: string; source: string };
  /** A missing `./X.svelte` import becomes a labelled placeholder (lesson snippets). */
  placeholders?: boolean;
}

export interface CompiledApp {
  modules: Record<string, string>;
  entry: string;
  placeholders: string[];
  /** Stub specifier → why it couldn't be loaded (named imports of a stub fail before it can throw its message). */
  missing: Record<string, string>;
  /** Module → how its compiled lines map to its source, for stack traces. Plain .js files keep their lines and are absent. */
  lines: Record<string, LineMap>;
}

export class SvelteCompileError extends Error {
  constructor(
    message: string,
    readonly file: string,
    readonly line?: number,
  ) {
    super(message);
  }
}

const REPO = '@repo/';
const SPEC = /(\bimport\s*\(\s*|\bfrom\s*|\bimport\s+)(['"])([^'"\n]+)\2/g;

function resolvePath(from: string, spec: string): string {
  const parts = from.split('/').slice(0, -1);
  for (const seg of spec.split('/')) {
    if (seg === '..') parts.pop();
    else if (seg !== '.' && seg !== '') parts.push(seg);
  }
  return parts.join('/');
}

const placeholderSource = (name: string) => `<script>
  let { children, ...rest } = $props();
</script>
<div style="border:2px dashed currentColor;border-radius:6px;padding:4px 8px;margin:2px 0;display:inline-block" data-placeholder=${JSON.stringify(name)}>
  <small style="font-style:italic">${name} (placeholder: not part of the lesson)</small>
  {#if Object.keys(rest).length}<small> · props: {JSON.stringify(rest)}</small>{/if}
  {#if children}<div>{@render children()}</div>{/if}
</div>`;

let compilerPromise: Promise<typeof import('svelte/compiler')> | null = null;
let runtimePromise: Promise<{ version: string; modules: Record<string, string> }> | null = null;
const compiler = () => (compilerPromise ??= import('svelte/compiler'));
export const svelteRuntime = () =>
  (runtimePromise ??= import('./generated/svelte-runtime.json').then((m) => (m.default ?? m) as { version: string; modules: Record<string, string> }));

/** Compiles the entry and everything it imports from the repo into frame modules. */
export async function compileApp(src: SvelteSources): Promise<CompiledApp> {
  const svelte = await compiler();
  const files = { ...src.files, [src.entry.path]: src.entry.source };
  const has = (p: string) => Object.prototype.hasOwnProperty.call(files, p);
  const libRoot = Object.keys(files)
    .map((f) => /^(.*?\bsrc\/lib)\//.exec(f)?.[1])
    .find((x): x is string => !!x);
  const modules: Record<string, string> = {};
  const lines: Record<string, LineMap> = {};
  // A library importing itself by its package name ("svelte-sonner") means its own src/lib entry.
  const selfName = (() => {
    try {
      return (JSON.parse(files['package.json'] ?? '{}') as { name?: string }).name;
    } catch {
      return undefined;
    }
  })();
  const placeholders: string[] = [];
  const missingWhy: Record<string, string> = {};
  const queue: string[] = [src.entry.path];
  const done = new Set<string>();

  const find = (p: string) =>
    [p, p.replace(/\.js$/, '.ts'), p + '.js', p + '.ts', p + '.svelte', p + '/index.js', p + '/index.ts'].find(has);

  // An import that can't be resolved becomes a stub module that throws a clear error only if it is really imported:
  // the import scan also sees example code in comments, which must cost nothing.
  function missing(spec: string, from: string, why: string): string {
    const key = `@missing/${encodeURIComponent(from + ':' + spec)}`;
    missingWhy[key] = `Cannot load "${spec}" (imported by ${from}): ${why}`;
    modules[key] = `throw new Error(${JSON.stringify(missingWhy[key])});`;
    return key;
  }

  function link(code: string, from: string): string {
    return code.replace(SPEC, (m, pre: string, q: string, spec: string) => {
      if (spec === 'svelte' || spec.startsWith('svelte/')) return m;
      let path: string | undefined;
      if (spec.startsWith('.')) path = resolvePath(from, spec);
      else if ((spec === '$lib' || spec.startsWith('$lib/')) && libRoot) path = libRoot + spec.slice(4);
      else if (src.vendor?.[spec]) return m;
      else if (selfName && (spec === selfName || spec.startsWith(selfName + '/')) && libRoot) path = libRoot + (spec.slice(selfName.length) || '/index');
      else
        return pre + q + missing(spec, from, src.vendor ? "this npm package isn't bundled for the console" : 'the console has only this code’s own files, not npm packages') + q;
      const real = find(path);
      if (!real) {
        if (src.placeholders && /\.svelte$/.test(path)) {
          const name = path.split('/').pop()!.replace(/\.svelte$/, '');
          files[path] = placeholderSource(name);
          placeholders.push(name);
          queue.push(path);
          return pre + q + REPO + path + q;
        }
        return pre + q + missing(spec, from, "the file isn't part of this repo") + q;
      }
      queue.push(real);
      return pre + q + REPO + real + q;
    });
  }

  while (queue.length) {
    const path = queue.shift()!;
    if (done.has(path)) continue;
    done.add(path);
    let code = files[path];
    if (/\.ts$/.test(path)) {
      code = src.transpiled?.[path] ?? '';
      if (!src.transpiled?.[path]) throw new SvelteCompileError('This TypeScript file has no JavaScript version for the console.', path);
    }
    try {
      const js = /\.svelte$/.test(path)
        ? svelte.compile(code, { filename: path, generate: 'client', css: 'injected', discloseVersion: false }).js
        : /\.svelte\.(js|ts)$/.test(path)
          ? svelte.compileModule(code, { filename: path, generate: 'client' }).js
          : null;
      if (js) {
        code = js.code;
        lines[REPO + path] = lineMap(js.map.mappings);
      } else if (/\.ts$/.test(path)) lines[REPO + path] = []; // transpiled TypeScript: its lines aren't the source's
    } catch (e) {
      const err = e as { message?: string; start?: { line: number } };
      throw new SvelteCompileError(err.message ?? String(e), path, err.start?.line);
    }
    modules[REPO + path] = link(code, path);
  }
  return { modules, entry: REPO + src.entry.path, placeholders, missing: missingWhy, lines };
}

const CSP =
  "default-src 'none'; script-src 'unsafe-inline' 'unsafe-eval' blob:; style-src 'unsafe-inline'; img-src data: blob:; form-action 'none'";

const HOST = `<!doctype html><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="${CSP}">
<style>body{margin:8px;font:16px system-ui,sans-serif;color:#111;background:#fff}</style>
<div id="app"></div>
<script>
${inspectSrc.replace(/^export /gm, '')}
const send = (m) => parent.postMessage(m, '*');
for (const level of ['log', 'info', 'debug', 'warn', 'error']) console[level] = (...a) => send({ type: 'line', level, text: formatArgs(a) });
const describe = (e) => (e instanceof Error ? (e.name || 'Error') + ': ' + e.message : formatArgs([e]));
const origins = {}; // module blob URL → [module name, 0]: stack.ts maps the frames of an error back to repo files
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
    const { mount, flushSync } = await import('svelte');
    const App = (await import(ev.data.entry)).default;
    mount(App, { target: document.getElementById('app') });
    flushSync();
    send({ type: 'mounted' });
  } catch (e) {
    fail('Uncaught ', e);
    send({ type: 'mounted', failed: true });
  }
});
send({ type: 'ready' });
</script>`;

/** The repo and console frames of an error from the frame: modules (@repo/src/App.svelte) become repo files, compiled lines their source's. */
function componentFrames(app: CompiledApp, site: ErrorSite): Frame[] {
  const original = (module: string | null, line: number, col: number) => {
    if (!module?.startsWith(REPO)) return 0; // the Svelte runtime and npm packages
    const map = app.lines[module];
    return map ? originalLine(map, line, col) : line;
  };
  return locate(site, original).map((f) => {
    const entry = f.file === app.entry;
    // Names the compiler made up (the component's, from its file name; the functions of an {#if} branch) aren't the learner's.
    const made = entry && f.fn?.startsWith('__console__') ? true : /^(?:consequent|alternate|children|fallback)(?:_\d+)?$/.test(f.fn ?? '');
    return { ...f, file: entry ? null : f.file!.slice(REPO.length), fn: made ? undefined : f.fn };
  });
}

export interface MountHandle {
  /** Resolves once mounted (or failed/stopped). */
  ready: Promise<'ok' | 'error' | 'timeout'>;
  stop(): void;
}

/**
 * Mounts a compiled app in a new frame inside `container` (replacing any earlier one). Console lines and uncaught
 * errors go to `onLine`; `onStop` reports the watchdog stopping a frame that stopped answering.
 */
export function mountApp(
  container: HTMLElement,
  app: CompiledApp,
  runtime: Record<string, string>,
  vendor: Record<string, string> | undefined,
  onLine: (l: RunLine) => void,
  onStop: (why: string) => void,
): MountHandle {
  container.replaceChildren();
  const frame = document.createElement('iframe');
  frame.setAttribute('sandbox', 'allow-scripts allow-forms');
  frame.setAttribute('title', 'Component preview');
  frame.style.cssText = 'width:100%;height:80px;border:0;display:block;background:#fff';
  frame.srcdoc = HOST;
  let last = Date.now();
  let settled = false;
  let resolveReady: (v: 'ok' | 'error' | 'timeout') => void;
  const ready = new Promise<'ok' | 'error' | 'timeout'>((r) => (resolveReady = r));
  const settle = (v: 'ok' | 'error' | 'timeout') => {
    if (!settled) (settled = true), resolveReady(v);
  };
  const watchdog = setInterval(() => {
    if (Date.now() - last > SVELTE_WATCHDOG_MS) {
      stop();
      onStop(`Stopped: the component stopped responding for ${SVELTE_WATCHDOG_MS / 1000} seconds (an endless loop?). The preview was removed.`);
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
      // "The requested module '@missing/…' does not provide an export": say which import is missing and why.
      const stub = /'(@missing\/[^']+)'/.exec(String(m.text))?.[1];
      const frames = m.where ? componentFrames(app, m.where) : [];
      onLine({ level: m.level ?? 'log', text: stub && app.missing[stub] ? 'Uncaught Error: ' + app.missing[stub] : String(m.text), ...(frames.length && { frames }) });
    }
    else if (m.type === 'size' && m.height) frame.style.height = `${Math.min(Math.max(m.height, 40), 600)}px`;
    else if (m.type === 'mounted') settle(m.failed ? 'error' : 'ok');
  }
  function stop() {
    clearInterval(watchdog);
    window.removeEventListener('message', onMessage);
    frame.remove();
    settle('timeout');
  }
  window.addEventListener('message', onMessage);
  container.append(frame);
  return { ready, stop };
}
