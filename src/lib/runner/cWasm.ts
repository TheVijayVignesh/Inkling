// The real C and C++ runner (engine plan E11): clang 22 compiled to WebAssembly, in the browser, no server.
//   compile  one long-lived Worker (c.compiler.worker.ts) holds clang; a stuck compile terminates it and the next call starts another
//   run      one fresh Worker per program (c.run.worker.ts) under browser_wasi_shim, terminated at the run limit
//   tools    ~105 MB (27 MB gzip) served by scripts/vite-clang-assets.mjs from node_modules, fetched on the first Run only
//            (`prepare`), kept in the Cache API so the next visit starts without a download
// Requests run one at a time (clang is single-threaded, and a predict card per question would otherwise compile at once),
// and finished results are kept in a small LRU, so re-running unchanged code (or re-mounting a predict card) is free.
// Same flags and diagnostics parsing as content/tools/crun.mjs, so a program prints at build time what the learner sees.
import { registerCRunnerFactory, type CDiagnostic, type CRunner, type CRunnerStatus, type CRunRequest, type CRunResult } from './c';
import { cacheKey, langOfFile, LIMITS, LruCache, makeResult, parseDiagnostics, splitDiagnostics, validateRequest } from './cSupport';
import { clangCommand, fileTree, trapOf } from './cWasmSupport';

export interface ClangAssets {
  version: string;
  /** URL prefix the toolchain is served under, ending in `/`. */
  base: string;
}

export interface WasmRunnerOptions {
  /** Run limit when a request has none (ms). */
  runMs?: number;
  /** Compile limit when a request has none (ms). */
  compileMs?: number;
}

/** Timings for DevTools and the e2e timing notes: `performance.getEntriesByName('inkling-c prepare')` and so on. */
const mark = (name: string, ms: number) => performance.measure(`inkling-c ${name}`, { start: performance.now() - ms, duration: ms });

type Msg = Record<string, unknown> & { op: string };

export class WasmRunner implements CRunner {
  private state: CRunnerStatus = 'cold';
  private compiler: Worker | null = null;
  private loading: Promise<void> | null = null;
  private listeners = new Set<(done: number, total: number) => void>();
  private pending = new Map<number, (m: Msg) => void>();
  private seq = 0;
  private queue: Promise<unknown> = Promise.resolve();
  private runs = new Set<{ worker: Worker; stop: () => void }>();
  private cache = new LruCache<CRunResult>();

  constructor(
    private readonly assets: ClangAssets,
    private readonly opts: WasmRunnerOptions = {},
  ) {}

  status(): CRunnerStatus {
    return this.state;
  }

  /** Download (first time) or read from the cache (later), and start clang. Calls while loading share one load. Safe to retry after a failure. */
  prepare(onProgress?: (done: number, total: number) => void): Promise<void> {
    if (this.state === 'ready') return Promise.resolve();
    if (onProgress) this.listeners.add(onProgress);
    this.loading ??= this.load().finally(() => {
      this.loading = null;
      this.listeners.clear();
    });
    return this.loading;
  }

  private load(): Promise<void> {
    this.state = 'downloading';
    const t0 = performance.now();
    return new Promise<void>((resolve, reject) => {
      const worker = new Worker(new URL('./c.compiler.worker.ts', import.meta.url), { type: 'module' });
      this.compiler = worker;
      const fail = (message: string) => {
        if (this.compiler === worker) this.compiler = null;
        worker.terminate();
        this.state = 'cold';
        this.settle({ crashed: message });
        reject(new Error(message));
      };
      worker.onmessage = (ev: MessageEvent<Msg>) => {
        const m = ev.data;
        if (m.op === 'progress') for (const l of this.listeners) l(m.done as number, m.total as number);
        else if (m.op === 'ready') {
          this.state = 'ready';
          mark('prepare', performance.now() - t0);
          resolve();
        } else if (m.op === 'fatal') fail(String(m.message));
        else if (m.op === 'compiled') {
          const done = this.pending.get(m.id as number);
          this.pending.delete(m.id as number);
          done?.(m);
        }
      };
      worker.onerror = (e) => fail(e.message || 'the compiler worker failed to start');
      worker.postMessage({ op: 'init', base: new URL(this.assets.base, location.href).href });
    });
  }

  /** Answer every compile waiting on a compiler that is gone. */
  private settle(m: Partial<Msg>) {
    for (const done of this.pending.values()) done({ op: 'compiled', ok: false, stderr: '', ms: 0, ...m });
    this.pending.clear();
  }

  compileAndRun(req: CRunRequest): Promise<CRunResult> {
    const bad = validateRequest(req);
    if (bad) return Promise.resolve(makeResult({ compileErrors: [{ file: '', line: 0, col: 0, severity: 'error', message: bad }] }));
    const key = cacheKey(req);
    const hit = this.cache.get(key);
    if (hit) return Promise.resolve({ ...hit, ms: { compile: 0, run: 0 } });
    const job = this.queue.then(async () => {
      await this.prepare();
      const result = await this.execute(req);
      const compilerCrashed = result.compileErrors.some((e) => e.message.startsWith('The compiler crashed:'));
      if (!result.timedOut && !compilerCrashed && !result.trap?.startsWith('Error')) this.cache.set(key, result);
      return result;
    });
    this.queue = job.catch(() => {});
    return job;
  }

  private async execute(req: CRunRequest): Promise<CRunResult> {
    const compileMs = req.compileTimeoutMs ?? this.opts.compileMs ?? LIMITS.compileTimeoutMs;
    const c = await this.compile(req, compileMs);
    if (c.timedOut) return makeResult({ timedOut: true, stderr: `The compile took longer than ${Math.round(compileMs / 1000)} seconds and was stopped.`, ms: { compile: compileMs, run: 0 } });
    const diags = parseDiagnostics(c.stderr);
    const { compileErrors, warnings } = splitDiagnostics(diags);
    if (!c.ok && !compileErrors.length) {
      // A link failure has no source line; a crashed compiler has no diagnostics at all.
      const first = c.stderr.trim().split('\n')[0];
      compileErrors.push({ file: '', line: 0, col: 0, severity: 'error', message: c.crashed ? `The compiler crashed: ${c.crashed.split('\n')[0]}` : first || 'The program did not compile.' } satisfies CDiagnostic);
    }
    if (!c.ok || !c.wasm) return makeResult({ compileErrors, warnings, ms: { compile: c.ms, run: 0 } });
    mark(`compile ${req.std}`, c.ms);
    const run = await this.run(c.wasm, req);
    return makeResult({
      stdout: run.stdout,
      stderr: run.stderr,
      exitCode: run.timedOut ? null : run.exit,
      compileErrors: [],
      warnings,
      timedOut: run.timedOut,
      ...(run.trap ? { trap: trapOf(run.trap) as CRunResult['trap'] } : {}),
      ...(run.capped ? { truncated: true } : {}),
      ms: { compile: c.ms, run: run.ms },
    });
  }

  private compile(req: CRunRequest, timeoutMs: number): Promise<{ ok: boolean; wasm?: Uint8Array; stderr: string; ms: number; crashed?: string; timedOut?: boolean }> {
    const worker = this.compiler;
    if (!worker) return Promise.resolve({ ok: false, stderr: '', ms: 0, crashed: 'the compiler is not running' });
    const id = ++this.seq;
    return new Promise((resolve) => {
      const timer = setTimeout(() => {
        // clang cannot be interrupted: drop the Worker (the toolchain stays in the Cache API, the next load is quick).
        this.pending.delete(id);
        this.dropCompiler();
        resolve({ ok: false, stderr: '', ms: timeoutMs, timedOut: true });
      }, timeoutMs);
      this.pending.set(id, (m) => {
        clearTimeout(timer);
        resolve({ ok: m.ok as boolean, wasm: m.wasm as Uint8Array | undefined, stderr: String(m.stderr ?? ''), ms: m.ms as number, crashed: m.crashed as string | undefined });
      });
      worker.postMessage({ op: 'compile', id, args: clangCommand(req), files: fileTree(req.files) });
    });
  }

  private run(wasm: Uint8Array, req: CRunRequest) {
    const limit = req.timeoutMs ?? this.opts.runMs ?? LIMITS.timeoutMs;
    // Data files (not C/C++ code) are what the program can fopen, under /work.
    const data = Object.fromEntries(Object.entries(req.files).filter(([p]) => langOfFile(p) === null));
    return new Promise<{ exit: number | null; trap: string | null; capped: boolean; stdout: string; stderr: string; ms: number; timedOut: boolean }>((resolve) => {
      const worker = new Worker(new URL('./c.run.worker.ts', import.meta.url), { type: 'module' });
      const t0 = performance.now();
      const handle = { worker, stop: () => end({ exit: null, trap: null, capped: false, stdout: '', stderr: '', ms: performance.now() - t0, timedOut: false }) };
      this.runs.add(handle);
      const end = (r: { exit: number | null; trap: string | null; capped: boolean; stdout: string; stderr: string; ms: number; timedOut: boolean }) => {
        clearTimeout(timer);
        this.runs.delete(handle);
        worker.terminate();
        resolve(r);
      };
      const timer = setTimeout(() => end({ exit: null, trap: null, capped: false, stdout: '', stderr: '', ms: limit, timedOut: true }), limit);
      worker.onmessage = (ev) => end({ ...ev.data, timedOut: false });
      worker.onerror = (e) => end({ exit: null, trap: `Error: ${e.message || 'the run worker failed'}`, capped: false, stdout: '', stderr: '', ms: performance.now() - t0, timedOut: false });
      const copy = wasm.slice(); // the compiler's buffer is not shared; transfer a copy so a re-run is possible
      worker.postMessage({ wasm: copy, stdin: req.stdin ?? '', args: req.args ?? [], files: data, capBytes: LIMITS.maxOutputBytes }, [copy.buffer]);
    });
  }

  private dropCompiler() {
    this.compiler?.terminate();
    this.compiler = null;
    this.state = 'cold';
    this.settle({ crashed: 'the compiler was stopped' });
  }

  dispose() {
    this.dropCompiler();
    for (const r of [...this.runs]) r.stop();
    this.loading = null;
    this.queue = Promise.resolve();
  }
}

/** Register the real runner (called once at startup; nothing is downloaded until a learner presses Run on a C or C++ page). */
export function registerWasmRunner(assets: ClangAssets | null, opts?: WasmRunnerOptions) {
  registerCRunnerFactory(assets ? () => new WasmRunner(assets, opts) : null);
}
