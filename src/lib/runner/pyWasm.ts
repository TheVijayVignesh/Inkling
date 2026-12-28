// The real Python runner (ENGINE-PY-2): CPython 3.14 compiled to WebAssembly (Pyodide), in the browser, no server.
//   runtime  ~13.5 MB (wasm 9.6, stdlib 2.5, loader 1.3) served by scripts/vite-pyodide-assets.mjs from node_modules at
//            /pyodide/<version>/, fetched on the first Run only (`prepare`) and kept in the Cache API for the next visit
//   workers  one Worker is one interpreter that runs ONE program (py.worker.ts); the page terminates it afterwards (and at the
//            time limit: Python cannot be interrupted), so nothing a program does can reach the next one. The next Worker is
//            started in the background from a memory snapshot of a freshly started interpreter (Pyodide's experimental
//            `_makeSnapshot`/`_loadSnapshot`, made by the first Worker) and waits idle, so a Run starts at once and a reload
//            after an infinite loop is nearly instant. An idle spare is dropped after 3 minutes.
//   memory   the snapshot (31 MB) stays in the page; a Worker is about 40 MB idle; a program can grow the WebAssembly heap up to
//            2 GiB (Pyodide's build limit) inside the 5 s limit, and if it exhausts it the run ends as a crash and the Worker is
//            replaced. Output is cut at 64 KB / 1,000 lines (the Worker is stopped at the byte limit).
// Requests run one at a time, and finished results are kept in a small LRU, so re-running unchanged code (or re-mounting a
// predict card) is free. The Python that runs the program is the one the content build used (pyRunnerScript.ts).
import { registerPyRunnerFactory, type PyError, type PyRunner, type PyRunnerStatus, type PyRunRequest, type PyRunResult } from './py';
import { entryOf, isNondeterministic, LruCache, makePyResult, parseTraceback, PY_LIMITS, pyCacheKey, refusedResult, validatePyRequest } from './pySupport';

export interface PyodideAssets {
  version: string;
  /** URL prefix the runtime is served under, ending in `/`. */
  base: string;
}

export interface PyWasmOptions {
  /** Run limit when a request has none (ms). */
  runMs?: number;
  /** How long a ready, unused Worker is kept (ms). */
  spareMs?: number;
}

/** Timings for DevTools and the e2e timing notes: `performance.getEntriesByName('inkling-py prepare')` and so on. */
const mark = (name: string, ms: number) => performance.measure(`inkling-py ${name}`, { start: performance.now() - ms, duration: ms });

type Msg = Record<string, unknown> & { op: string };
interface Warm {
  worker: Worker;
  /** The Worker's own start-up time (download or cache read, instantiate, restore). */
  loadMs: number;
}

interface Exit {
  exit: number;
  kind: string;
  type?: string;
  message?: string;
  traceback?: string;
}

export class PyWasmRunner implements PyRunner {
  private state: PyRunnerStatus = 'cold';
  private snapshot: Uint8Array | null = null;
  private warm: Promise<Warm> | null = null;
  private spareTimer: ReturnType<typeof setTimeout> | undefined;
  private listeners = new Set<(done: number, total: number) => void>();
  private queue: Promise<unknown> = Promise.resolve();
  private active: { worker: Worker; stop: () => void } | null = null;
  private cache = new LruCache<PyRunResult>();
  /** Whether the browser can switch stacks (JSPI); known after the first start. `asyncio.run` needs it. */
  jspi: boolean | null = null;

  constructor(
    private readonly assets: PyodideAssets,
    private readonly opts: PyWasmOptions = {},
  ) {}

  status(): PyRunnerStatus {
    return this.state;
  }

  /** Download (first time) or read from the cache (later), and start Python. Calls while loading share one load. Safe to retry after a failure. */
  prepare(onProgress?: (done: number, total: number) => void): Promise<void> {
    if (onProgress) this.listeners.add(onProgress);
    return this.spare().then(() => undefined);
  }

  /** A loaded, idle Worker: the one waiting, else a new one (a restore when the snapshot exists). */
  private spare(): Promise<Warm> {
    if (!this.warm) {
      const first = this.state !== 'ready';
      if (first) this.state = 'downloading';
      const t0 = performance.now();
      const p = this.start(this.snapshot);
      this.warm = p;
      p.then(
        (w) => {
          if (this.warm !== p) {
            w.worker.terminate();
            return;
          }
          this.state = 'ready';
          mark(first ? 'prepare' : 'restore', performance.now() - t0);
          mark('worker start', w.loadMs);
          this.listeners.clear();
          clearTimeout(this.spareTimer);
          this.spareTimer = setTimeout(() => this.dropSpare(), this.opts.spareMs ?? 180_000);
        },
        () => {
          if (this.warm === p) this.warm = null;
          if (this.state === 'downloading') this.state = 'cold';
          this.listeners.clear();
        },
      );
    }
    return this.warm;
  }

  private start(snapshot: Uint8Array | null): Promise<Warm> {
    return new Promise<Warm>((resolve, reject) => {
      const worker = new Worker(new URL('./py.worker.ts', import.meta.url), { type: 'module' });
      const fail = (message: string) => {
        worker.terminate();
        reject(new Error(message));
      };
      worker.onmessage = (ev: MessageEvent<Msg>) => {
        const m = ev.data;
        if (m.op === 'progress') for (const l of this.listeners) l(m.done as number, m.total as number);
        else if (m.op === 'ready') {
          this.jspi = m.jspi as boolean;
          if (m.snapshot) this.snapshot = m.snapshot as Uint8Array;
          resolve({ worker, loadMs: m.loadMs as number });
        } else if (m.op === 'fatal') fail(String(m.message));
      };
      worker.onerror = (e) => fail(e.message || 'the Python worker failed to start');
      // The snapshot is copied into the Worker (structured clone, about 10 ms); the page keeps its own for the next one.
      worker.postMessage({ op: 'init', base: new URL(this.assets.base, location.href).href, ...(snapshot ? { snapshot } : {}) });
    });
  }

  private dropSpare() {
    const w = this.warm;
    this.warm = null;
    clearTimeout(this.spareTimer);
    void w?.then((x) => x.worker.terminate(), () => {});
  }

  run(req: PyRunRequest): Promise<PyRunResult> {
    const bad = validatePyRequest(req);
    if (bad) return Promise.resolve(refusedResult(bad));
    const key = pyCacheKey(req);
    const hit = this.cache.get(key);
    if (hit) return Promise.resolve({ ...hit, ms: { load: 0, run: 0 } });
    const job = this.queue.then(async () => {
      const result = await this.execute(req);
      if (!result.timedOut && !result.crashed && !result.truncated && !isNondeterministic(req.files)) this.cache.set(key, result);
      return result;
    });
    this.queue = job.catch(() => {});
    return job;
  }

  private async execute(req: PyRunRequest): Promise<PyRunResult> {
    const t0 = performance.now();
    let warm: Warm;
    try {
      warm = await this.spare();
    } catch (e) {
      return makePyResult({ stderr: `Python could not start: ${e instanceof Error ? e.message : String(e)}`, crashed: e instanceof Error ? e.message : String(e) });
    }
    const load = performance.now() - t0;
    // This Worker is used up whatever happens: a new one starts now, from the snapshot, while the learner reads the output.
    this.warm = null;
    clearTimeout(this.spareTimer);
    const r = await this.runOn(warm, req);
    if (this.state === 'ready') void this.spare().catch(() => {});
    return { ...r, ms: { load, run: r.ms.run } };
  }

  private runOn(warm: Warm, req: PyRunRequest): Promise<PyRunResult> {
    const limit = req.timeoutMs ?? this.opts.runMs ?? PY_LIMITS.timeoutMs;
    const entry = entryOf(req);
    return new Promise<PyRunResult>((resolve) => {
      const { worker } = warm;
      const enc = new TextEncoder();
      let stdout = '';
      let stderr = '';
      let bytes = 0;
      let capped = false;
      const t0 = performance.now();
      const handle = { worker, stop: () => end({ crashed: 'the Python runtime was stopped' }) };
      this.active = handle;
      const end = (over: Partial<PyRunResult>) => {
        clearTimeout(timer);
        if (this.active === handle) this.active = null;
        worker.terminate();
        resolve(makePyResult({ stdout, stderr, ms: { load: 0, run: performance.now() - t0 }, ...(capped ? { truncated: true } : {}), ...over }));
      };
      const timer = setTimeout(() => end({ timedOut: true, exitCode: null }), limit);
      worker.onmessage = (ev: MessageEvent<Msg>) => {
        const m = ev.data;
        if (m.op === 'out' || m.op === 'err') {
          bytes += enc.encode(m.text as string).length;
          if (bytes > PY_LIMITS.maxOutputBytes) {
            capped = true;
            return end({ exitCode: null });
          }
          if (m.op === 'out') stdout += m.text as string;
          else stderr += m.text as string;
        } else if (m.op === 'done') {
          const ms = { load: 0, run: m.runMs as number };
          if (m.crashed) return end({ crashed: m.crashed as string, exitCode: null, ms });
          const st = m.status as Exit | undefined;
          const error: PyError | undefined = st?.kind === 'exception' ? errorOf(st) : undefined;
          end({ exitCode: st?.exit ?? 0, ...(error ? { error } : {}), ms });
        }
      };
      worker.onerror = (e) => end({ crashed: e.message || 'the Python worker failed', exitCode: null });
      worker.postMessage({ op: 'run', id: 1, files: req.files, entry, args: req.args ?? [], stdin: req.stdin ?? '' });
    });
  }

  dispose() {
    this.active?.stop();
    this.dropSpare();
    this.queue = Promise.resolve();
    this.state = this.snapshot ? 'ready' : 'cold';
  }
}

/** The uncaught exception of a run: the worker's type and message, the learner's innermost frame from the traceback. */
function errorOf(st: Exit): PyError {
  const parsed = st.traceback ? parseTraceback(st.traceback) : undefined;
  return { type: st.type ?? parsed?.type ?? 'Exception', message: st.message ?? parsed?.message ?? '', ...(parsed?.line !== undefined ? { line: parsed.line, file: parsed.file } : {}) };
}

/** Register the real runner (called once at startup; nothing is downloaded until a learner presses Run on a Python page). */
export function registerPyWasmRunner(assets: PyodideAssets | null, opts?: PyWasmOptions) {
  registerPyRunnerFactory(assets ? () => new PyWasmRunner(assets, opts) : null);
}
