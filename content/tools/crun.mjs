// Compiles and runs C and C++ for content answer keys. The only authority is the engine the learner's browser runs:
// @yowasp/clang (clang 22 + wasm-ld + wasi-libc + libc++, compiled to WebAssembly) producing wasm32-wasip1, executed under
// @bjorn3/browser_wasi_shim (docs/audit/c/spike/REPORT.md). There is deliberately NO native engine: native clang is LP64 with
// a different libc, so its output is not what the learner's run prints (sizeof(long), rand(), UB, divide by zero ...).
//
//   runC(spec)        → result      compile once (twice for C without an explicit std: -std=c17 and -std=c23), run, never throws
//   stopC()                         end the workers (build scripts call it before exiting)
//   spec.engine === 'docs'          not run: a docs-verified check ({ docs: 'https://…', claim }); see docsCheck()
//
// Spec: { code | files + entries, lang?: 'c' | 'cpp', std?, stdin?, args?, defines?: ['NAME=1'], flags?: ['-lm'],
//         runFiles?: { 'data.txt': '…' } (visible to the program under /work), timeoutMs?, compileTimeoutMs? }
// Flags (all builds): -O0 -g -Wall -Wextra -Wpedantic -Wshadow -fno-color-diagnostics, -Wl,-z,stack-size=524288,
// -Wl,--max-memory=67108864; C++ also -fno-exceptions (mandatory: without it linking fails on __cxa_throw).
// A first line `// std=c23` (or c11, c++20 …) in the code selects the standard like the app's runner does.
//
// Workers: one long-lived compiler worker (clang cannot be aborted, so a compile timeout terminates and respawns it) and
// one one-shot worker per program run (terminated at the run timeout: an infinite loop cannot be stopped from inside).
// Compiled programs are cached on disk (os.tmpdir()/inkling-crun-<user>), keyed by toolchain version, flags and sources;
// INKLING_C_CACHE=0 or { fresh: true } bypasses it. Runs are never cached.
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir, userInfo } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Worker } from 'node:worker_threads';

const here = dirname(fileURLToPath(import.meta.url));
const WORKER = join(here, 'crun-worker.mjs');

export const LIMITS = {
  timeoutMs: Number(process.env.INKLING_C_RUN_MS) || 5000,
  compileTimeoutMs: Number(process.env.INKLING_C_COMPILE_MS) || 30000,
  maxOutputBytes: 64 * 1024,
  stackBytes: 524288,
  maxMemoryBytes: 67108864,
};
export const DEFAULT_STD = { c: 'c17', cpp: 'c++23' };
const C_STDS = ['c11', 'c17', 'c23'];
const CPP_STDS = ['c++17', 'c++20', 'c++23'];
const STDS = [...C_STDS, ...CPP_STDS];

export const toolchain = (() => {
  try {
    const pkg = JSON.parse(readFileSync(join(here, '..', '..', 'node_modules', '@yowasp', 'clang', 'package.json'), 'utf8'));
    return { name: pkg.name, version: pkg.version, label: `${pkg.name}@${pkg.version} (clang, wasm32-wasip1)` };
  } catch {
    return { name: '@yowasp/clang', version: 'unknown', label: '@yowasp/clang (not installed)' };
  }
})();

// ---------------------------------------------------------------------------------------------------------------------
// Pure helpers (kept in step with src/lib/runner/cSupport.ts; content/tools/crun.test.ts compares them)

/** A first-line `// std=…` comment, else undefined. */
export function stdFromSource(code = '') {
  const first = code.split('\n').find((l) => l.trim() !== '');
  const m = first ? /^\s*\/\/\s*std=(\S+)\s*$/.exec(first) : null;
  return m && STDS.includes(m[1]) ? m[1] : undefined;
}
export const isCpp = (std) => std.startsWith('c++');

/** Flags for one compile: the language standard, optimisation, warnings, link limits. */
export function buildArgs(std, { defines = [], flags = [] } = {}) {
  const cpp = isCpp(std);
  return [
    cpp ? 'clang++' : 'clang',
    '--target=wasm32-wasip1',
    `-std=${std}`,
    '-O0',
    '-g',
    '-Wall',
    '-Wextra',
    '-Wpedantic',
    '-Wshadow',
    '-fno-color-diagnostics',
    ...(cpp ? ['-fno-exceptions'] : []),
    `-Wl,-z,stack-size=${LIMITS.stackBytes}`,
    `-Wl,--max-memory=${LIMITS.maxMemoryBytes}`,
    ...defines.map((d) => `-D${d}`),
    ...flags,
  ];
}

const DIAG = /^(.+?):(\d+)(?::(\d+))?: (fatal error|error|warning|note|remark): (.*)$/;
const FLAG = /\s\[(-W[\w+-]+|-pedantic[\w-]*)(?:,[^\]]*)?\]$/;
const BARE = /^(?:(clang(?:\+\+)?|wasm-ld|ld|lld)): (fatal error|error|warning): (.*)$/;

/** clang text diagnostics → [{ file, line, col, severity: 'error'|'warning'|'note', message, flag? }]. */
export function parseDiagnostics(text) {
  const out = [];
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.replace(/\s+$/, '');
    const m = DIAG.exec(line);
    if (m) {
      let message = m[5];
      const f = FLAG.exec(message);
      if (f) message = message.slice(0, f.index);
      const sev = m[4];
      out.push({
        file: m[1].replace(/\\/g, '/').replace(/^\.\//, ''),
        line: Number(m[2]),
        col: m[3] ? Number(m[3]) : 0,
        severity: sev === 'warning' ? 'warning' : sev === 'note' || sev === 'remark' ? 'note' : 'error',
        message,
        ...(f ? { flag: f[1] } : {}),
      });
      continue;
    }
    const b = BARE.exec(line);
    if (b) out.push({ file: '', line: 0, col: 0, severity: b[2] === 'warning' ? 'warning' : 'error', message: b[3] });
  }
  return out;
}

export const formatDiagnostic = (d) => (d.file ? `${d.file}:${d.line}${d.col ? `:${d.col}` : ''}: ${d.severity}: ${d.message}` : `${d.severity}: ${d.message}`);

/** Notes stay with the diagnostic before them; leading ownerless notes are dropped. */
export function splitDiagnostics(diags) {
  const compileErrors = [];
  const warnings = [];
  let bucket = warnings;
  for (const d of diags) {
    if (d.severity === 'error') bucket = compileErrors;
    else if (d.severity === 'warning') bucket = warnings;
    bucket.push(d);
  }
  while (warnings.length && warnings[0].severity === 'note') warnings.shift();
  return { compileErrors, warnings };
}

function trapName(trap) {
  if (!trap) return undefined;
  if (/unreachable/i.test(trap)) return 'unreachable';
  if (/divide by zero/i.test(trap)) return 'integer divide by zero';
  if (/out of bounds memory|memory access out of bounds/i.test(trap)) return 'out of bounds memory access';
  if (/call stack|stack overflow/i.test(trap)) return 'stack overflow';
  if (/memory/i.test(trap)) return 'out of memory';
  return trap.split('\n')[0];
}

/** Flat `{ 'a/b.h': text }` → the nested tree @yowasp/clang takes. */
function tree(files) {
  const root = {};
  for (const [path, text] of Object.entries(files)) {
    const parts = path.split('/');
    let node = root;
    for (const p of parts.slice(0, -1)) node = node[p] ??= {};
    node[parts.at(-1)] = text;
  }
  return root;
}

// ---------------------------------------------------------------------------------------------------------------------
// Workers

let compiler = null; // { worker, ready: Promise, pending: Map<id, resolve> }
let seq = 0;
const runWorkers = new Set();

function spawnCompiler() {
  const worker = new Worker(WORKER, { workerData: { mode: 'compile' } });
  const c = { worker, pending: new Map(), ready: null };
  c.ready = new Promise((resolve) => {
    worker.on('message', (m) => {
      if (m.ready) return resolve();
      c.pending.get(m.id)?.(m);
      c.pending.delete(m.id);
    });
  });
  const fail = (why) => {
    for (const r of c.pending.values()) r({ ok: false, crashed: why, stderr: '', ms: 0 });
    c.pending.clear();
    if (compiler === c) compiler = null;
  };
  worker.on('error', (e) => fail(String(e?.stack ?? e)));
  worker.on('exit', () => fail('compiler worker exited'));
  worker.unref(); // idle, the compiler never keeps the process alive; a pending compile does (see compileOnce)
  return c;
}

/** Compile + link in the compiler worker. On timeout the worker is terminated (and respawned by the next call). */
async function compileOnce(args, files, timeoutMs) {
  const c = (compiler ??= spawnCompiler());
  const id = ++seq;
  const done = new Promise((resolve) => c.pending.set(id, resolve));
  c.worker.ref();
  await c.ready;
  c.worker.postMessage({ id, args, files });
  let timer;
  const timeout = new Promise((resolve) => {
    timer = setTimeout(() => resolve({ timedOut: true }), timeoutMs);
  });
  const r = await Promise.race([done, timeout]);
  clearTimeout(timer);
  c.worker.unref();
  if (r.timedOut) {
    c.pending.delete(id);
    if (compiler === c) compiler = null;
    await c.worker.terminate();
    return { ok: false, timedOut: true, stderr: '', ms: timeoutMs };
  }
  return r;
}

/** Runs a program in a one-shot worker; terminated at the timeout. */
function execute(wasm, { stdin = '', args = [], files = {}, timeoutMs }) {
  return new Promise((resolve) => {
    const t0 = performance.now();
    const worker = new Worker(WORKER, { workerData: { mode: 'run', wasm, stdin, args, files, capBytes: LIMITS.maxOutputBytes } });
    runWorkers.add(worker);
    let settled = false;
    const end = (r) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      runWorkers.delete(worker);
      worker.terminate();
      resolve(r);
    };
    const timer = setTimeout(() => end({ timedOut: true, exit: null, trap: null, stdout: '', stderr: '', ms: performance.now() - t0 }), timeoutMs);
    worker.once('message', (m) => end({ timedOut: false, ...m }));
    worker.once('error', (e) => end({ timedOut: false, exit: null, trap: `worker error: ${e?.message ?? e}`, stdout: '', stderr: '', ms: performance.now() - t0 }));
  });
}

export async function stopC() {
  const c = compiler;
  compiler = null;
  await Promise.all([c?.worker.terminate(), ...[...runWorkers].map((w) => w.terminate())]);
  runWorkers.clear();
}

// ---------------------------------------------------------------------------------------------------------------------
// Compile cache

const cacheDir = join(tmpdir(), `inkling-crun-${userInfo().username}`);
const keyOf = (args, files) =>
  createHash('sha256')
    .update(JSON.stringify([toolchain.version, args, Object.keys(files).sort().map((k) => [k, files[k]])]))
    .digest('hex');

function cacheGet(key) {
  const meta = join(cacheDir, `${key}.json`);
  if (!existsSync(meta)) return null;
  try {
    const m = JSON.parse(readFileSync(meta, 'utf8'));
    return { ok: m.ok, stderr: m.stderr, ms: 0, cached: true, wasm: m.ok ? new Uint8Array(readFileSync(join(cacheDir, `${key}.wasm`))) : undefined };
  } catch {
    return null;
  }
}
function cachePut(key, r) {
  try {
    mkdirSync(cacheDir, { recursive: true });
    if (r.ok) writeFileSync(join(cacheDir, `${key}.wasm`), r.wasm);
    writeFileSync(join(cacheDir, `${key}.json`), JSON.stringify({ ok: r.ok, stderr: r.stderr }));
  } catch {
    // a read-only temp directory only costs speed
  }
}

async function compile(args, files, { timeoutMs, fresh }) {
  const useCache = !fresh && process.env.INKLING_C_CACHE !== '0';
  const key = keyOf(args, files);
  const hit = useCache ? cacheGet(key) : null;
  if (hit) return hit;
  const r = await compileOnce(args, tree(files), timeoutMs);
  if (!r.timedOut && !r.crashed) cachePut(key, r);
  return r;
}

// ---------------------------------------------------------------------------------------------------------------------
// runC

/** Files and entry points of a spec. */
function sourcesOf(spec) {
  const lang = spec.lang ?? (spec.std && isCpp(spec.std) ? 'cpp' : 'c');
  if (spec.files) {
    const entries = spec.entries ?? Object.keys(spec.files).filter((f) => (lang === 'cpp' ? /\.(cpp|cc|cxx)$/ : /\.c$/).test(f)).sort();
    return { lang, files: spec.files, entries };
  }
  if (typeof spec.code !== 'string') throw new Error(`${lang} check needs code (or files + entries)`);
  const name = lang === 'cpp' ? 'main.cpp' : 'main.c';
  return { lang, files: { [name]: spec.code }, entries: [name] };
}

async function build(spec, std, lang, files, entries, opts) {
  const args = [...buildArgs(std, spec), ...entries, '-o', 'a.out', ...(lang === 'c' ? ['-lm'] : [])];
  const c = await compile(args, files, { timeoutMs: spec.compileTimeoutMs ?? LIMITS.compileTimeoutMs, fresh: opts.fresh });
  const diags = c.timedOut ? [] : parseDiagnostics(c.stderr ?? '');
  const { compileErrors, warnings } = splitDiagnostics(diags);
  // A link failure (`wasm-ld: error: undefined symbol`) has no source line; a crashed compiler worker is an error too.
  if (!c.ok && !c.timedOut && !compileErrors.length) compileErrors.push({ file: '', line: 0, col: 0, severity: 'error', message: c.crashed ? `compiler crashed: ${c.crashed.split('\n')[0]}` : (c.stderr ?? '').trim().split('\n')[0] || 'compile failed' });
  return { std, wasm: c.ok ? c.wasm : undefined, compileErrors, warnings, diagnosticsText: c.stderr ?? '', compileTimedOut: !!c.timedOut, compileMs: c.ms ?? 0, cached: !!c.cached };
}

async function runBuilt(b, spec) {
  if (!b.wasm) return { stdout: '', stderr: '', exit: null, trap: null, timedOut: false, capped: false, ms: 0 };
  return execute(b.wasm, { stdin: spec.stdin ?? '', args: spec.args ?? [], files: spec.runFiles ?? {}, timeoutMs: spec.timeoutMs ?? LIMITS.timeoutMs });
}

/**
 * Compile and run a spec. Never throws for a program problem. Result:
 * { std, stdout, stderr, exitCode (null: did not run to the end), compileErrors, warnings, timedOut, compileTimedOut,
 *   trap?, truncated?, diagnosticsText, ms: { compile, run }, engine, alt? }
 * `alt` (C without an explicit standard): the same program under -std=c23, { std, compileErrors, warnings, stdout, exitCode }.
 */
export async function runC(spec, opts = {}) {
  if (spec.engine === 'docs') return docsCheck(spec);
  const { lang, files, entries } = sourcesOf(spec);
  const own = stdFromSource(files[entries[0]] ?? '');
  const explicit = spec.std ?? own;
  if (explicit && isCpp(explicit) !== (lang === 'cpp')) return failure(`std ${explicit} does not belong to ${lang}`);
  const std = explicit ?? DEFAULT_STD[lang];
  const b = await build(spec, std, lang, files, entries, opts);
  const r = b.compileErrors.length || b.compileTimedOut ? await runBuilt({}, spec) : await runBuilt(b, spec);
  const result = {
    engine: 'wasm',
    std,
    stdout: r.stdout.replace(/\r\n?/g, '\n'),
    stderr: r.stderr.replace(/\r\n?/g, '\n'),
    exitCode: r.exit ?? null,
    compileErrors: b.compileErrors,
    warnings: b.warnings,
    timedOut: r.timedOut,
    compileTimedOut: b.compileTimedOut,
    diagnosticsText: b.diagnosticsText,
    ms: { compile: b.compileMs, run: r.ms ?? 0 },
    cached: b.cached,
  };
  const trap = trapName(r.trap);
  if (trap) result.trap = trap;
  if (r.capped) result.truncated = true;
  // C examples must hold under C17 and C23 unless they pin a standard (or are meant not to compile).
  if (lang === 'c' && !explicit && std === 'c17' && !b.compileErrors.length && !b.compileTimedOut && !r.timedOut && spec.bothStds !== false) {
    const b23 = await build(spec, 'c23', lang, files, entries, opts);
    const r23 = b23.compileErrors.length ? await runBuilt({}, spec) : await runBuilt(b23, spec);
    result.alt = {
      std: 'c23',
      compileErrors: b23.compileErrors,
      warnings: b23.warnings,
      stdout: r23.stdout.replace(/\r\n?/g, '\n'),
      exitCode: r23.exit ?? null,
      timedOut: r23.timedOut,
      trap: trapName(r23.trap),
    };
  }
  return result;
}

function failure(why) {
  return { engine: 'wasm', std: '', stdout: '', stderr: '', exitCode: null, compileErrors: [{ file: '', line: 0, col: 0, severity: 'error', message: why }], warnings: [], timedOut: false, compileTimedOut: false, diagnosticsText: '', ms: { compile: 0, run: 0 } };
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

/** Run a program twice and report whether the two runs agree (predict-output keys must be stable). */
export async function runStable(spec, opts = {}) {
  const a = await runC(spec, opts);
  if (a.compileErrors.length || a.timedOut || a.compileTimedOut) return { first: a, stable: true };
  const b = await runC(spec, opts);
  const stable = a.stdout === b.stdout && a.exitCode === b.exitCode && a.stderr === b.stderr;
  return { first: a, second: b, stable };
}
