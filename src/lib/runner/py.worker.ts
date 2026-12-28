// The Python Worker (ENGINE-PY-2): CPython 3.14 on WebAssembly (Pyodide), loaded from the app origin (served from node_modules by
// scripts/vite-pyodide-assets.mjs). One Worker is one interpreter that runs ONE program: nothing a program does (modules it
// imported, builtins it patched, files it wrote, `sys` attributes) can reach the next, because the page terminates the Worker
// after the run (and at the time limit: Python cannot be interrupted) and starts another from a memory snapshot of a freshly
// started interpreter.
//   in : { op: 'init', base, snapshot? }   load the runtime         -> { op: 'progress', done, total }*  then  { op: 'ready', loadMs, snapshot?, jspi } | { op: 'fatal', message }
//        { op: 'run', id, files, entry, args, stdin }                 -> { op: 'out' | 'err', id, text }*  then  { op: 'done', id, status?, crashed?, runMs }
// Downloads go through `cachedFetch`: the first load fills a Cache API entry named after the Pyodide version (the URL carries it),
// every later load reads it from disk. If the browser refuses to store 14 MB the runtime just downloads again next time.
// `snapshot` (Pyodide's experimental `_makeSnapshot` / `_loadSnapshot`) turns a 1 to 1.5 s start into a restore: the first
// Worker makes one right after it starts (before any program), the page keeps it and hands it to every later Worker.
import { RUNNER, RUNNER_FILENAME } from './pyRunnerScript';

interface PyodideApi {
  setStdout(o: { write(buf: Uint8Array): number; isatty: boolean }): void;
  setStderr(o: { write(buf: Uint8Array): number; isatty: boolean }): void;
  setStdin(o: { read(buf: Uint8Array): number; isatty: boolean }): void;
  runPython(code: string, o?: { filename?: string }): unknown;
  makeMemorySnapshot(): Uint8Array;
  FS: { mkdirTree(p: string): void; writeFile(p: string, data: string | Uint8Array): void; chdir(p: string): void };
  globals: { get(name: string): { callPromising(...a: unknown[]): Promise<string>; (...a: unknown[]): string } };
}
type LoadPyodide = (o: { indexURL: string; _makeSnapshot?: boolean; _loadSnapshot?: Uint8Array; env?: Record<string, string> }) => Promise<PyodideApi>;

const scope = self as unknown as {
  postMessage(m: unknown, transfer?: Transferable[]): void;
  onmessage: ((e: MessageEvent) => void) | null;
  fetch: typeof fetch;
};
let py: PyodideApi | null = null;
let loadMs = 0;
/** WebAssembly stack switching (JSPI): `asyncio.run` needs it, through Pyodide's `callPromising`. */
const jspi = typeof (WebAssembly as unknown as { Suspending?: unknown }).Suspending === 'function' && typeof (WebAssembly as unknown as { promising?: unknown }).promising === 'function';

/** The files loadPyodide fetches by `fetch` (the module scripts come by `import`, which the HTTP cache serves). */
const FILES: { name: string; type: string }[] = [
  { name: 'pyodide.asm.wasm', type: 'application/wasm' },
  { name: 'python_stdlib.zip', type: 'application/zip' },
  { name: 'pyodide-lock.json', type: 'application/json' },
];

/** Prefetches the runtime files (Cache API first), reports progress, and makes `fetch` serve them. */
async function installCachedFetch(base: string) {
  const network = scope.fetch.bind(scope);
  let cache: Cache | null = null;
  try {
    cache = typeof caches === 'undefined' ? null : await caches.open(`inkling-pyodide:${base}`);
  } catch {
    cache = null; // storage blocked (private window, quota): the network every time
  }
  const memo = new Map<string, { blob: Blob; type: string }>();
  const missing: string[] = [];
  for (const f of FILES) {
    const url = base + f.name;
    const hit = cache ? await cache.match(url).catch(() => undefined) : undefined;
    if (hit) memo.set(url, { blob: await hit.blob(), type: f.type });
    else missing.push(url);
  }
  if (missing.length) {
    const responses = await Promise.all(missing.map((u) => network(u)));
    for (const r of responses) if (!r.ok) throw new Error(`${r.url} answered ${r.status}`);
    const total = responses.reduce((n, r) => n + Number(r.headers.get('content-length') ?? 0), 0);
    let done = 0;
    scope.postMessage({ op: 'progress', done, total });
    await Promise.all(
      responses.map(async (r, i) => {
        const chunks: Uint8Array[] = [];
        const reader = r.body!.getReader();
        for (;;) {
          const { done: end, value } = await reader.read();
          if (end) break;
          chunks.push(value);
          done += value.length;
          scope.postMessage({ op: 'progress', done: Math.min(done, total || done), total });
        }
        const url = missing[i];
        const type = FILES.find((f) => url.endsWith(f.name))!.type;
        const blob = new Blob(chunks as BlobPart[], { type });
        memo.set(url, { blob, type });
        if (cache) await cache.put(url, new Response(blob, { headers: { 'content-type': type, 'content-length': String(blob.size) } })).catch(() => {});
      }),
    );
  }
  scope.fetch = async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = new URL(typeof input === 'string' ? input : input instanceof URL ? input.href : input.url, location.href).href;
    const m = memo.get(url);
    return m ? new Response(m.blob, { headers: { 'content-type': m.type } }) : network(input, init);
  };
}

async function init(base: string, snapshot?: Uint8Array) {
  try {
    const t0 = performance.now();
    await installCachedFetch(base);
    const { loadPyodide } = (await import(/* @vite-ignore */ `${base}pyodide.mjs`)) as { loadPyodide: LoadPyodide };
    // The first Worker makes the snapshot (right after the start, before any program touches the interpreter); later ones restore it.
    py = await loadPyodide(snapshot ? { indexURL: base, _loadSnapshot: snapshot } : { indexURL: base, _makeSnapshot: true });
    let made: Uint8Array | undefined;
    if (!snapshot) {
      try {
        made = py.makeMemorySnapshot();
      } catch {
        made = undefined; // the experimental API is missing or refused: the page reloads Pyodide normally after a timeout
      }
    }
    py.runPython(RUNNER, { filename: RUNNER_FILENAME });
    // Lock down same-origin browser APIs and block `import js` before running learner code.
    for (const name of ['fetch', 'indexedDB', 'caches', 'Worker', 'SharedWorker', 'XMLHttpRequest', 'WebSocket', 'EventSource', 'importScripts'] as const) {
      try {
        Object.defineProperty(scope, name, { value: undefined, writable: false, configurable: false });
      } catch {
        /* non-configurable global */
      }
    }
    py.runPython(`
import sys as _sys
class _InklingBlockJs:
    def find_spec(self, fullname, path, target=None):
        if fullname == 'js' or fullname.startswith('js.'):
            raise ModuleNotFoundError(f"No module named {fullname!r}", name=fullname)
        return None
_sys.modules.pop('js', None)
_sys.meta_path.insert(0, _InklingBlockJs())
del _InklingBlockJs, _sys
`);
    loadMs = performance.now() - t0;
    scope.postMessage({ op: 'ready', loadMs, jspi, snapshot: made }, made ? [made.buffer as ArrayBuffer] : []);
  } catch (e) {
    scope.postMessage({ op: 'fatal', message: e instanceof Error ? e.message : String(e) });
  }
}

async function run(m: { id: number; files: Record<string, string>; entry: string; args: string[]; stdin: string }) {
  if (!py) return scope.postMessage({ op: 'done', id: m.id, crashed: 'the Python runtime is not loaded', runMs: 0 });
  const enc = new TextEncoder();
  const decoders = { out: new TextDecoder(), err: new TextDecoder() }; // streaming: a UTF-8 sequence may be split between two writes
  const sink = (key: 'out' | 'err') => ({
    write(buf: Uint8Array) {
      scope.postMessage({ op: key, id: m.id, text: decoders[key].decode(buf, { stream: true }) });
      return buf.length;
    },
    isatty: false,
  });
  py.setStdout(sink('out'));
  py.setStderr(sink('err'));
  const input = enc.encode(m.stdin);
  let pos = 0;
  py.setStdin({
    read(buf: Uint8Array) {
      const n = Math.min(buf.length, input.length - pos);
      buf.set(input.subarray(pos, pos + n));
      pos += n;
      return n; // 0 is end of file
    },
    isatty: false,
  });
  py.FS.mkdirTree('/work');
  for (const [p, text] of Object.entries(m.files)) {
    const full = '/work/' + p;
    py.FS.mkdirTree(full.slice(0, full.lastIndexOf('/')));
    py.FS.writeFile(full, text);
  }
  py.FS.chdir('/work');
  const t1 = performance.now();
  let status: unknown;
  let crashed: string | undefined;
  try {
    const fn = py.globals.get('_inkling_run');
    status = JSON.parse(jspi ? await fn.callPromising(m.entry, m.args) : fn(m.entry, m.args));
  } catch (e) {
    const text = String((e as Error)?.message ?? e);
    // os._exit(n) / emscripten exit(n) ends the runtime with an ExitStatus: that is the program's exit code, not a crash.
    const exit = /Program terminated with exit\((\d+)\)/.exec(text);
    if (exit) status = { exit: Number(exit[1]) % 256, kind: 'exit' };
    else crashed = text.split('\n').slice(-4).join('\n');
  }
  for (const key of ['out', 'err'] as const) {
    const rest = decoders[key].decode();
    if (rest) scope.postMessage({ op: key, id: m.id, text: rest });
  }
  scope.postMessage({ op: 'done', id: m.id, status, crashed, runMs: performance.now() - t1 });
}

// The output cap is the page's job: it counts what arrives and terminates this Worker at the limit (a throw out of the stream
// write would unwind CPython's C stack halfway), so an endless printer is stopped the same way an endless loop is.
scope.onmessage = (ev) => {
  const m = ev.data;
  if (m.op === 'init') void init(m.base, m.snapshot);
  else if (m.op === 'run') void run(m);
};
