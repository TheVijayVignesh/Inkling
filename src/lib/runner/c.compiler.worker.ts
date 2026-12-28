// The long-lived compiler Worker of the C and C++ runner: clang 22 + wasm-ld + wasi-libc + libc++ (@yowasp/clang),
// compiled to WebAssembly, loaded from the app origin (served by scripts/vite-clang-assets.mjs). clang has no abort
// option, so the page stops a stuck compile by terminating this Worker and starting another (the toolchain files then
// come from the Cache API, not the network).
//   in : { op: 'init', base }                     load the toolchain      -> { op: 'progress', done, total }* then { op: 'ready' } | { op: 'fatal', message }
//        { op: 'compile', id, args, files }       compile + link to a.out -> { op: 'compiled', id, ok, wasm?, stderr, ms, crashed? }
// Downloads go through `cachedFetch`: the first load fills a Cache API entry named after the toolchain version, every
// later load (new tab, next day, offline) reads it from disk. If the browser refuses to store 100 MB the toolchain just
// downloads again next time.
import type { FileTree } from './cWasmSupport';

type Progress = (e: { totalLength: number; doneLength: number }) => void;
interface ClangModule {
  runClang: (args: string[] | null, files: FileTree, opts?: { stderr?: (b: Uint8Array | null) => void; fetchProgress?: Progress }) => Promise<Record<string, unknown>> | undefined;
  Exit: new (...a: never[]) => Error;
}

const scope = self as unknown as {
  postMessage(m: unknown, transfer?: Transferable[]): void;
  onmessage: ((e: MessageEvent) => void) | null;
  fetch: typeof fetch;
};
let clang: ClangModule | null = null;
const dec = new TextDecoder();

/** `fetch` that serves toolchain URLs from the Cache API when present and stores them when not. */
function installCachedFetch(base: string) {
  const network = scope.fetch.bind(scope);
  scope.fetch = async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
    if (!url.startsWith(base) || typeof caches === 'undefined') return network(input, init);
    let cache: Cache | null = null;
    try {
      cache = await caches.open(`inkling-clang:${base}`);
      const hit = await cache.match(url);
      if (hit) return hit;
    } catch {
      cache = null; // storage blocked (private window, quota): go to the network every time
    }
    const response = await network(url);
    if (cache && response.ok) cache.put(url, response.clone()).catch(() => {});
    return response;
  };
}

async function init(base: string) {
  try {
    installCachedFetch(base);
    const mod = (await import(/* @vite-ignore */ `${base}bundle.js`)) as ClangModule;
    // A call with no command only fetches the resources (and reports progress); the next calls reuse them.
    await mod.runClang(null, {}, { fetchProgress: (e) => scope.postMessage({ op: 'progress', done: e.doneLength, total: e.totalLength }) });
    clang = mod;
    scope.postMessage({ op: 'ready' });
  } catch (e) {
    scope.postMessage({ op: 'fatal', message: e instanceof Error ? e.message : String(e) });
  }
}

async function compile(id: number, args: string[], files: FileTree) {
  if (!clang) return scope.postMessage({ op: 'compiled', id, ok: false, crashed: 'the toolchain is not loaded', stderr: '', ms: 0 });
  const streamDec = new TextDecoder();
  let stderr = '';
  const t0 = performance.now();
  try {
    const out = await clang.runClang(args, files, {
      stderr: (b) => {
        if (b) stderr += streamDec.decode(b, { stream: true });
      },
      fetchProgress: () => {},
    });
    stderr += streamDec.decode();
    const wasm = (out?.['a.out'] as Uint8Array | undefined)?.slice();
    scope.postMessage({ op: 'compiled', id, ok: !!wasm, wasm, stderr, ms: performance.now() - t0 }, wasm ? [wasm.buffer] : []);
  } catch (e) {
    stderr += streamDec.decode();
    // `Exit` is a failed compile or link: the diagnostics are in stderr. Anything else is a crash of the compiler itself.
    if (e instanceof clang.Exit) scope.postMessage({ op: 'compiled', id, ok: false, stderr, ms: performance.now() - t0 });
    else scope.postMessage({ op: 'compiled', id, ok: false, crashed: e instanceof Error ? (e.stack ?? e.message) : String(e), stderr, ms: performance.now() - t0 });
  }
}

scope.onmessage = (ev) => {
  const m = ev.data;
  if (m.op === 'init') void init(m.base);
  else if (m.op === 'compile') void compile(m.id, m.args, m.files);
};
