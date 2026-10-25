// Runs Python for content answer keys. The only authority is the engine the learner's browser runs: Pyodide (CPython 3.14
// compiled to WebAssembly), here under Node (`pyodide` in node_modules). There is deliberately NO call to a `python3` on the
// Mac: its version, platform (not emscripten), hash seed, recursion limit and available modules differ from what the learner's
// run prints.
//
//   runPy(spec)       → result    run once in a FRESH Pyodide instance (a fresh worker per program), never throws
//   runStable(spec)   → { first, second, stable }   once per hash seed in fresh instances; hash randomisation shows up as unstable output
//   stopPy()                      end idle workers (the build scripts call it before exiting)
//   spec.engine === 'docs'        not run: a docs-verified check ({ docs: 'https://…', claim }); see docsCheck()
//
// Spec: { files: { 'main.py': '…', 'pkg/util.py': '…' } | code: '…' (the entry file, main.py; with `files` it replaces/adds the entry), entry?: 'main.py', stdin?, args?,
//         runFiles?: { 'data.txt': '…' } (extra files in the same directory; `files` wins on a clash), timeoutMs? }
// Result: { engine: 'pyodide', stdout, stderr, exitCode (null: killed), timedOut, traceback?, errorType?, errorMessage?,
//           truncated?, crashed?, ms: { load, run }, cached }
//
// The files are written to an in-memory directory (/work), which is the current directory. `entry` runs as `__main__` the way
// `python entry args…` would (sys.path[0] is the entry's directory, sys.argv = [entry, …args], `if __name__ == "__main__"` is true,
// tracebacks say `File "main.py", line 3, in <module>` and omit the runner's frames). `sys.exit(n)` is exit n; an uncaught
// exception is exit 1 with the traceback on stderr. `asyncio.run()` works (the runner calls Python through callPromising).
// Threads cannot be started, there are no subprocesses or sockets, time.sleep blocks. See docs/audit/fixes/ENGINE-PY-1.md.
//
// Fresh instance per run: Pyodide takes 1.5 s to load but about 80 ms to restore from a memory snapshot of a freshly loaded one,
// so a snapshot is taken once per hash seed (SEEDS, three; the first on first use, the others when runStable() needs them) and every run restores one in its own
// worker: nothing leaks between programs. Each snapshot pins PYTHONHASHSEED, so the order of a set of strings differs between
// the seeds and runStable() runs a program under all of them. The run timeout (default 5 s, INKLING_PY_RUN_MS) terminates the
// worker. Output is capped at 64 KB. Results are cached on disk by a hash of (Pyodide version, files, entry, stdin, args,
// runFiles); INKLING_PY_CACHE=0 or { fresh: true } bypasses the cache. A timeout or crash is never cached.
// INKLING_PY_SNAPSHOT=0 loads Pyodide normally in every worker (slower, the same results).
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir, userInfo } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Worker } from 'node:worker_threads';

const here = dirname(fileURLToPath(import.meta.url));
const WORKER = join(here, 'pyrun-worker.mjs');

export const LIMITS = {
  timeoutMs: Number(process.env.INKLING_PY_RUN_MS) || 5000,
  loadAllowanceMs: 30000, // how long a worker may take to restore a snapshot or load Pyodide
  maxOutputBytes: 64 * 1024,
};
export const DEFAULT_ENTRY = 'main.py';
/** Bump when the runner's behaviour changes (traceback text, exit codes, output handling): it is part of the cache key. */
const RUNNER_REV = 2;

export const toolchain = (() => {
  try {
    const pkg = JSON.parse(readFileSync(join(here, '..', '..', 'node_modules', 'pyodide', 'package.json'), 'utf8'));
    return { name: pkg.name, version: pkg.version, python: '3.14.2', label: `${pkg.name}@${pkg.version} (CPython 3.14.2)` };
  } catch {
    return { name: 'pyodide', version: 'unknown', python: 'unknown', label: 'pyodide (not installed)' };
  }
})();

// ---------------------------------------------------------------------------------------------------------------------
// Workers: memory snapshots of a freshly loaded Pyodide, one per hash seed, then one worker per run

export const SEEDS = [1, 7, 42];
const snapshots = new Map(); // seed -> Promise<SharedArrayBuffer | null> (null: snapshots unavailable, load normally)
const live = new Set();

function track(worker) {
  live.add(worker);
  worker.once('exit', () => live.delete(worker));
  return worker;
}

function snapshotFor(seed) {
  if (process.env.INKLING_PY_SNAPSHOT === '0') return Promise.resolve(null);
  if (!snapshots.has(seed)) {
    snapshots.set(
      seed,
      new Promise((resolve) => {
        const worker = track(new Worker(WORKER, { workerData: { mode: 'snapshot', seed } }));
        worker.unref();
        const done = (v) => {
          resolve(v);
          worker.terminate();
        };
        worker.once('message', (m) => done(m.snapshot ?? null));
        worker.once('error', () => done(null));
        worker.once('exit', () => resolve(null));
      }),
    );
  }
  return snapshots.get(seed);
}

/** Starts making the first snapshot now (a build script calls this at start-up so the work overlaps its own set-up). */
export function prewarm() {
  snapshotFor(SEEDS[0]);
}

export async function stopPy() {
  await Promise.all([...live].map((w) => w.terminate()));
}

/** Runs one job in a fresh instance (restored from the snapshot of `seed`). */
async function execute(job, timeoutMs, seed) {
  const snapshot = await snapshotFor(seed);
  return new Promise((resolve) => {
    let t0 = performance.now();
    let stdout = '';
    let stderr = '';
    let truncated = false;
    let settled = false;
    const worker = track(new Worker(WORKER, { workerData: { mode: 'run', seed, snapshot, job: { ...job, capBytes: LIMITS.maxOutputBytes } } }));
    let loadMs = 0;
    let timer;
    const end = (r) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      worker.terminate();
      resolve({ stdout, stderr, truncated, ms: { load: loadMs, run: performance.now() - t0 }, ...r });
    };
    // The run limit counts from the moment the interpreter is up (restored from the snapshot, or loaded); loading has its own limit.
    timer = setTimeout(() => end({ crashed: 'Pyodide did not start in time' }), LIMITS.loadAllowanceMs);
    worker.on('message', (m) => {
      if (m.ready) {
        loadMs = m.loadMs;
        clearTimeout(timer);
        timer = setTimeout(() => end({ timedOut: true }), timeoutMs);
        t0 = performance.now();
      } else if (m.out !== undefined) stdout += m.out;
      else if (m.err !== undefined) stderr += m.err;
      else if (m.capped) {
        truncated = true;
        end({ capped: true });
      } else if (m.done) {
        loadMs = m.loadMs;
        end({ status: m.status, crashed: m.crashed, ms: { load: m.loadMs, run: m.runMs } });
      }
    });
    worker.once('error', (e) => end({ crashed: `worker error: ${e?.message ?? e}` }));
    worker.once('exit', () => end({ crashed: 'worker exited' }));
  });
}

// ---------------------------------------------------------------------------------------------------------------------
// Cache

const cacheDir = join(tmpdir(), `inkling-pyrun-${userInfo().username}`);
const keyOf = (job) => createHash('sha256').update(JSON.stringify([toolchain.version, RUNNER_REV, SEEDS[0], job.entry, job.args, job.stdin, Object.entries(job.files).sort(), Object.entries(job.runFiles).sort()])).digest('hex');
const cacheOn = (opts) => !opts.fresh && process.env.INKLING_PY_CACHE !== '0';

function cacheGet(key) {
  try {
    const p = join(cacheDir, `${key}.json`);
    return existsSync(p) ? JSON.parse(readFileSync(p, 'utf8')) : null;
  } catch {
    return null;
  }
}
function cachePut(key, value) {
  try {
    mkdirSync(cacheDir, { recursive: true });
    writeFileSync(join(cacheDir, `${key}.json`), JSON.stringify(value));
  } catch {
    // a read-only temp directory only costs speed
  }
}

// ---------------------------------------------------------------------------------------------------------------------
// runPy

/** The normalised job of a spec: files, entry, stdin, args, runFiles. */
export function jobOf(spec) {
  let files = spec.files;
  if (typeof spec.code === 'string') files = { ...(files ?? {}), [spec.entry ?? DEFAULT_ENTRY]: spec.code }; // code is the entry file
  else if (!files) throw new Error('py check needs code (or files + entry)');
  const entry = spec.entry ?? (DEFAULT_ENTRY in files ? DEFAULT_ENTRY : Object.keys(files).find((f) => f.endsWith('.py')));
  if (!entry || typeof files[entry] !== 'string') throw new Error(`py check: entry ${entry ?? DEFAULT_ENTRY} is not among the files`);
  return { files, entry, stdin: spec.stdin ?? '', args: spec.args ?? [], runFiles: spec.runFiles ?? {} };
}

const unix = (s) => s.replace(/\r\n?/g, '\n');

function finish(raw, fromCache) {
  const st = raw.status;
  const result = {
    engine: 'pyodide',
    stdout: unix(raw.stdout ?? ''),
    stderr: unix(raw.stderr ?? ''),
    exitCode: raw.timedOut || raw.capped || raw.crashed ? null : (st?.exit ?? null),
    timedOut: !!raw.timedOut,
    ms: raw.ms ?? { load: 0, run: 0 },
    cached: fromCache,
  };
  if (st?.kind === 'exception') Object.assign(result, { errorType: st.type, errorMessage: st.message, traceback: unix(st.traceback) });
  if (raw.truncated) result.truncated = true;
  if (raw.crashed) result.crashed = raw.crashed;
  return result;
}

/**
 * Runs a spec in a fresh Pyodide instance. Never throws for a program problem. Result: see the header.
 * `opts.fresh` skips the cache.
 */
export async function runPy(spec, opts = {}) {
  if (spec.engine === 'docs') return docsCheck(spec);
  const job = jobOf(spec);
  const key = keyOf(job);
  if (cacheOn(opts)) {
    const hit = cacheGet(key);
    if (hit) return { ...hit.result, cached: true, ms: { load: 0, run: 0 } };
  }
  const raw = await execute(job, spec.timeoutMs ?? LIMITS.timeoutMs, opts.seed ?? SEEDS[0]);
  const result = finish(raw, false);
  if (cacheOn(opts) && !result.timedOut && !result.crashed && !result.truncated) {
    const prior = cacheGet(key);
    cachePut(key, { result, stable: prior?.stable });
  }
  return result;
}

/**
 * A docs-verified check is not run: `{ engine: 'docs', docs: 'https://…', claim: '…' }`. It needs a link and the sentence the
 * documentation states, and it is listed in the build report (and in content/<track>/UNVERIFIED.json) so nothing is verified silently.
 */
export function docsCheck(spec) {
  const problems = [];
  if (typeof spec.docs !== 'string' || !/^https:\/\//.test(spec.docs)) problems.push('docs: an https link to the documentation page');
  if (typeof spec.claim !== 'string' || spec.claim.trim().length < 10) problems.push('claim: the sentence the documentation states (10+ characters)');
  return { engine: 'docs', docs: spec.docs, claim: spec.claim, problems };
}

/**
 * Runs a program in a fresh instance under each hash seed (SEEDS: three) and reports whether the runs agree (predict-output keys must
 * be stable: the iteration order of a set of strings and hash() of a str change with the seed). `second` is the first run that differs
 * (or the second seed's run when all agree). The verdict is cached with the result, so a rebuild does not repeat it.
 */
export async function runStable(spec, opts = {}) {
  if (spec.engine === 'docs') return { first: docsCheck(spec), stable: true };
  const job = jobOf(spec);
  const key = keyOf(job);
  if (cacheOn(opts)) {
    const hit = cacheGet(key);
    if (hit?.stable === true) {
      const r = { ...hit.result, cached: true, ms: { load: 0, run: 0 } };
      return { first: r, second: r, stable: true };
    }
  }
  const [a, ...others] = await Promise.all(SEEDS.map((seed) => runPy(spec, { fresh: true, seed })));
  const failed = (r) => r.timedOut || r.crashed || r.truncated;
  const same = (b) => a.stdout === b.stdout && a.stderr === b.stderr && a.exitCode === b.exitCode;
  const stable = failed(a) ? false : others.every((b) => !failed(b) && same(b));
  const second = others.find((b) => !same(b) || failed(b)) ?? others[0];
  if (cacheOn(opts) && !failed(a)) cachePut(key, { result: a, stable });
  return { first: a, second, stable };
}
