// Runs Rust for content answer keys: the native toolchain on this machine, pinned (PINNED below). Rust does not run in the
// learner's browser (docs/DECISIONS.md, 2026-11-09 "Rust runs are recorded at build time"): the build compiles and runs every
// example here, and the app shows the recorded result (BuildRun / Question.expectedOutput / repo.recorded) for the exact code
// shown. So this file is the only authority for what a Rust example prints or which error rustc reports.
//
//   runRust(spec)     → result    compile (rustc, or cargo when the files hold a Cargo.toml) and run once; never throws
//   runStable(spec)   → { first, second, stable }   compile once, run three times: HashMap/HashSet order is seeded per process
//   stopRust()                    nothing to stop (kept for symmetry with stopC / stopPy)
//   spec.engine === 'docs'        not run: a docs-verified check ({ docs: 'https://…', claim }); see docsCheck()
//
// Spec: { code | files (+ entry?), mode?: 'run' | 'test', profile?: 'debug' | 'release', lints?: 'clippy', stdin?, args?,
//         runFiles?: { 'data.txt': '…' } (extra files in the working directory), timeoutMs? }
//   code         the entry file (main.rs); with `files` it replaces/adds the entry
//   files        a single-file program with modules (`main.rs` + `shapes.rs` for `mod shapes;`): compiled by rustc directly; or a
//                Cargo project (any file named `Cargo.toml` at the top): built by cargo, offline, no registry (path dependencies
//                inside the files work; anything from crates.io does not exist here and fails the build)
//   mode 'test'  rustc --test / cargo test: the test harness runs with --test-threads=1 (deterministic order); for cargo, stdout is
//                the terminal transcript (cargo's `Running …` lines and the harness output, in order)
//   profile      'debug' (default: overflow checks and debug assertions on, as `cargo run`) or 'release' (-C opt-level=3, as `cargo run --release`)
//   lints        'clippy': compiled by clippy-driver (rustc plus Clippy's default lints), for lessons about Clippy
//   bin / example   cargo only: which binary runs (`--bin name`, needed when a crate has several), or run `examples/<name>.rs`
//                (`--example name`: how a boss's own Inkling driver runs against an upstream library crate)
// Result: { engine: 'rustc', toolchain, edition, stdout, stderr, exitCode (null: did not compile or did not end), compileErrors,
//           warnings, diagnosticsText, timedOut, compileTimedOut, truncated?, panic?: { thread, message, file, line, col },
//           ms: { compile, run }, cached }
//   compileErrors / warnings: [{ file, line, col, severity, code?, lint?, message }] (primary span; code 'E0382', lint 'unused_variables')
//   diagnosticsText: what rustc (or cargo) printed, exactly, with the run's temp directory removed from paths
//
// Normalised so recorded output is the same on every build: the thread id rustc 1.9x prints in a panic (`thread 'main' (1234)
// panicked`) is removed, the test harness's `finished in 0.00s` is removed, hashes in cargo's `target/debug/deps/x-<hash>` are
// removed, and the temp directory never appears. RUST_BACKTRACE=0. Every compile and run happens in a fresh temp directory under
// macOS `sandbox-exec` (no network, no writes outside that directory) when it exists; INKLING_RUST_SANDBOX=0 turns it off.
// Results are cached on disk by a hash of (toolchain, runner revision, the job); INKLING_RUST_CACHE=0 or { fresh: true } bypasses
// the cache; a timeout is never cached.
import { spawn, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir, userInfo } from 'node:os';
import { dirname, join } from 'node:path';

/** The toolchain every key is recorded with. A different rustc refuses to build (keys would silently change). */
export const PINNED = '1.97.1';
export const EDITION = '2024';
export const LIMITS = {
  compileTimeoutMs: Number(process.env.INKLING_RUST_COMPILE_MS) || 120_000,
  timeoutMs: Number(process.env.INKLING_RUST_RUN_MS) || 5000,
  maxOutputBytes: 64 * 1024,
};
export const DEFAULT_ENTRY = 'main.rs';
/** Bump when the runner's behaviour or normalisation changes: it is part of the cache key. */
const RUNNER_REV = 3;

function probeToolchain() {
  const rustc = process.env.INKLING_RUSTC || 'rustc';
  const v = spawnSync(rustc, ['-vV'], { encoding: 'utf8' });
  if (v.status !== 0) return { ok: false, problem: `no rustc (${rustc}): install Rust ${PINNED} with rustup`, label: 'rustc (not installed)', version: 'unknown', edition: EDITION };
  const version = /^release: (\S+)/m.exec(v.stdout)?.[1] ?? 'unknown';
  const sysroot = spawnSync(rustc, ['--print', 'sysroot'], { encoding: 'utf8' }).stdout.trim();
  const bin = (n) => join(sysroot, 'bin', n);
  const base = { version, edition: EDITION, sysroot, rustc: bin('rustc'), cargo: bin('cargo'), clippy: bin('clippy-driver'), label: `rustc ${version} (edition ${EDITION})`, host: /^host: (\S+)/m.exec(v.stdout)?.[1] };
  if (version !== PINNED && process.env.INKLING_RUST_ANY_VERSION !== '1')
    return { ...base, ok: false, problem: `rustc ${version} is not the pinned ${PINNED} (content/tools/rustrun.mjs PINNED); keys are recorded with ${PINNED}` };
  return { ...base, ok: true };
}
export const toolchain = probeToolchain();

const SANDBOX = process.platform === 'darwin' && process.env.INKLING_RUST_SANDBOX !== '0' && existsSync('/usr/bin/sandbox-exec');
/** No network; writes only inside the job's directory (and the null/std devices, and the cache file the macOS linker driver keeps). */
const profileFor = (dir) =>
  `(version 1)(allow default)(deny network*)(deny file-write*)(allow file-write* (subpath ${JSON.stringify(dir)}) (literal "/dev/null") (literal "/dev/stdout") (literal "/dev/stderr") (literal "/dev/tty") (regex #"^/dev/fd/") (regex #"^/private/var/folders/.+/xcrun_db"))`;
const wrap = (dir, cmd, args) => (SANDBOX ? ['/usr/bin/sandbox-exec', ['-p', profileFor(dir), cmd, ...args]] : [cmd, args]);

/** Runs a process with a deadline and an output cap. Never rejects. */
function exec(cmd, args, { cwd, env, stdin = '', timeoutMs, capBytes = Infinity, merge = false }) {
  return new Promise((resolve) => {
    const t0 = performance.now();
    const [c, a] = wrap(cwd, cmd, args);
    const child = spawn(c, a, { cwd, env, stdio: ['pipe', 'pipe', 'pipe'] });
    let stdout = '';
    let stderr = '';
    let bytes = 0;
    let timedOut = false;
    let truncated = false;
    const kill = () => {
      try {
        child.kill('SIGKILL');
      } catch {}
    };
    const timer = setTimeout(() => {
      timedOut = true;
      kill();
    }, timeoutMs);
    const take = (which) => (chunk) => {
      bytes += chunk.length;
      if (bytes > capBytes) {
        truncated = true;
        kill();
        return;
      }
      if (which === 'out' || merge) stdout += chunk.toString('utf8');
      else stderr += chunk.toString('utf8');
    };
    child.stdout.on('data', take('out'));
    child.stderr.on('data', take('err'));
    child.stdin.on('error', () => {});
    child.stdin.end(stdin);
    child.on('error', (e) => {
      clearTimeout(timer);
      resolve({ stdout, stderr: stderr + String(e?.message ?? e), code: null, signal: null, timedOut, truncated, ms: performance.now() - t0 });
    });
    child.on('close', (code, signal) => {
      clearTimeout(timer);
      resolve({ stdout, stderr, code, signal, timedOut, truncated, ms: performance.now() - t0 });
    });
  });
}

// ---------------------------------------------------------------------------------------------------------------------
// Diagnostics

/** One rustc JSON diagnostic as the content tools use it (primary span), or null for the summary lines ("aborting due to …"). */
export function diagnosticOf(d) {
  if (!d || typeof d.message !== 'string') return null;
  const level = d.level === 'error: internal compiler error' ? 'error' : d.level;
  if (!['error', 'warning'].includes(level)) return null; // failure-note ("For more information …"), lone notes
  if (!d.spans?.length && /^aborting due to|^\d+ warnings? emitted|could not compile/.test(d.message)) return null;
  const span = d.spans?.find((s) => s.is_primary) ?? d.spans?.[0];
  const code = d.code?.code;
  const out = { file: span?.file_name ?? '', line: span?.line_start ?? 0, col: span?.column_start ?? 0, severity: level, message: d.message };
  if (code && /^E\d{4}$/.test(code)) out.code = code;
  else if (code) out.lint = code.replace(/^clippy::/, 'clippy::');
  return out;
}

export const formatDiagnostic = (d) => `${d.file ? `${d.file}:${d.line}${d.col ? `:${d.col}` : ''}: ` : ''}${d.severity}${d.code ? `[${d.code}]` : ''}: ${d.message}${d.lint ? ` [${d.lint}]` : ''}`;

/** Thread ids, temp paths, test timings and artifact hashes removed (see the header). */
export function normalizeText(text, dir) {
  let s = String(text ?? '').replace(/\r\n?/g, '\n');
  if (dir) {
    for (const d of new Set([dir, dir.replace(/^\/private/, '')])) s = s.split(d + '/').join('').replace(new RegExp(d.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(?![\\w./-])', 'g'), '.');
  }
  // The standard library source path in `help:` notes (/Users/x/.rustup/toolchains/<t>/lib/rustlib/src/rust/library/...) is the build
  // machine's: show it as rustc's own `$RUSTUP_HOME`-free form so a recorded message does not leak a home directory.
  s = s.replace(/\/\S*?\/lib\/rustlib\/src\/rust\/library\//g, '/rustc/library/');
  return s
    .replace(/(thread '[^']*') \(\d+\) panicked/g, '$1 panicked')
    .replace(/; finished in \d+(?:\.\d+)?s/g, '')
    .replace(/(target\/(?:debug|release)\/deps\/[\w-]+?)-[0-9a-f]{16}\b/g, '$1');
}

/** The panic report in stderr: `thread 'main' panicked at src/main.rs:5:21:\nmessage`. */
export function parsePanic(stderr) {
  const m = /thread '([^']*)'(?: \(\d+\))? panicked at ([^\n:]+):(\d+):(\d+):\n([\s\S]*?)(?:\nnote: run with `RUST_BACKTRACE|\n?$)/.exec(stderr ?? '');
  if (!m) return null;
  return { thread: m[1], file: m[2], line: Number(m[3]), col: Number(m[4]), message: m[5].replace(/\n+$/, '') };
}

// ---------------------------------------------------------------------------------------------------------------------
// Jobs

/** The normalised job of a spec. Throws for a spec that names no code. */
export function jobOf(spec) {
  let files = spec.files;
  if (typeof spec.code === 'string') files = { ...(files ?? {}), [spec.entry ?? DEFAULT_ENTRY]: spec.code };
  else if (!files) throw new Error('rust check needs code (or files)');
  const cargo = typeof files['Cargo.toml'] === 'string';
  const entry = cargo ? 'Cargo.toml' : (spec.entry ?? (DEFAULT_ENTRY in files ? DEFAULT_ENTRY : Object.keys(files).find((f) => f.endsWith('.rs'))));
  if (!entry || typeof files[entry] !== 'string') throw new Error(`rust check: entry ${entry ?? DEFAULT_ENTRY} is not among the files`);
  const mode = spec.mode ?? 'run';
  if (!['run', 'test'].includes(mode)) throw new Error(`rust check: mode ${mode} (run | test)`);
  const profile = spec.profile ?? 'debug';
  if (!['debug', 'release'].includes(profile)) throw new Error(`rust check: profile ${profile} (debug | release)`);
  if (spec.lints !== undefined && spec.lints !== 'clippy') throw new Error(`rust check: lints ${spec.lints} (only 'clippy')`);
  if ((spec.bin || spec.example) && !cargo) throw new Error('rust check: bin and example need a Cargo project (a Cargo.toml)');
  return { files, entry, cargo, mode, profile, lints: spec.lints ?? null, bin: spec.bin ?? null, example: spec.example ?? null, timeoutMs: spec.timeoutMs ?? LIMITS.timeoutMs, stdin: spec.stdin ?? '', args: spec.args ?? [], runFiles: spec.runFiles ?? {} };
}

const cacheDir = join(tmpdir(), `inkling-rustrun-${userInfo().username}`);
const keyOf = (job) =>
  createHash('sha256')
    .update(JSON.stringify([toolchain.version, RUNNER_REV, job.cargo, job.entry, job.mode, job.profile, job.lints, job.bin, job.example, job.args, job.stdin, Object.entries(job.files).sort(), Object.entries(job.runFiles).sort()]))
    .digest('hex');
const cacheOn = (opts) => !opts.fresh && process.env.INKLING_RUST_CACHE !== '0';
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

const ENV_KEEP = ['PATH', 'USER', 'LOGNAME', 'SHELL'];
/** macOS: the SDK the linker needs, found once outside the sandbox (xcrun would otherwise look it up, and cache, on every link). */
const SDKROOT = process.env.SDKROOT || (process.platform === 'darwin' ? spawnSync('xcrun', ['--show-sdk-path'], { encoding: 'utf8' }).stdout?.trim() || '' : '');
function envFor(dir) {
  const env = Object.fromEntries(ENV_KEEP.filter((k) => process.env[k] !== undefined).map((k) => [k, process.env[k]]));
  return { ...env, ...(SDKROOT ? { SDKROOT } : {}), HOME: dir, TMPDIR: dir, LANG: 'C', LC_ALL: 'C', RUST_BACKTRACE: '0', CARGO_HOME: join(dir, '.cargo-home'), CARGO_NET_OFFLINE: 'true', CARGO_TERM_COLOR: 'never', CARGO_INCREMENTAL: '0', TERM: 'dumb' };
}

function writeTree(dir, files) {
  for (const [name, text] of Object.entries(files)) {
    if (name.startsWith('/') || name.split('/').includes('..')) throw new Error(`rust check: file name ${name} leaves the crate`);
    const p = join(dir, name);
    mkdirSync(dirname(p), { recursive: true });
    writeFileSync(p, text);
  }
}

/** Splits rustc/cargo JSON output into diagnostics and the human text they render to (and anything else printed). */
function collect(lines, dir) {
  const compileErrors = [];
  const warnings = [];
  const rendered = [];
  const executables = [];
  const other = [];
  for (const line of lines.split('\n')) {
    if (!line.trim()) continue;
    let j;
    try {
      j = JSON.parse(line);
    } catch {
      other.push(line);
      continue;
    }
    const d = j.reason === 'compiler-message' ? j.message : j.$message_type === 'diagnostic' ? j : null;
    if (j.reason === 'compiler-artifact' && j.executable) executables.push({ path: j.executable, test: !!j.profile?.test, kind: j.target?.kind ?? [], name: j.target?.name });
    if (!d) continue;
    if (d.rendered) rendered.push(normalizeText(d.rendered, dir));
    const x = diagnosticOf(d);
    if (!x) continue;
    x.message = normalizeText(x.message, dir);
    (x.severity === 'error' ? compileErrors : warnings).push(x);
  }
  return { compileErrors, warnings, rendered, executables, other };
}

/** Compiles the job in `dir`. Returns { compileErrors, warnings, diagnosticsText, compileTimedOut, executables, ms }. */
async function compile(job, dir) {
  const env = envFor(dir);
  if (!job.cargo) {
    const tool = job.lints === 'clippy' ? toolchain.clippy : toolchain.rustc;
    const args = ['--edition', EDITION, '--crate-name', 'main', '--crate-type', 'bin', '--error-format=json', '-o', 'main'];
    if (job.mode === 'test') args.push('--test');
    if (job.profile === 'release') args.push('-C', 'opt-level=3');
    args.push(job.entry);
    const r = await exec(tool, args, { cwd: dir, env, timeoutMs: LIMITS.compileTimeoutMs });
    const c = collect(r.stderr, dir);
    // rustc --error-format=json prints one diagnostic per line; the human text is the rendered fields, in order (plus anything
    // that is not JSON, such as a bad command line).
    const stray = c.other.map((l) => normalizeText(l, dir)).join('\n');
    if (r.code !== 0 && !r.timedOut && !c.compileErrors.length) c.compileErrors.push({ file: '', line: 0, col: 0, severity: 'error', message: stray.split('\n')[0] || `rustc exited with ${r.code}` });
    return { ...c, diagnosticsText: c.rendered.join('') + (stray ? `${stray}\n` : ''), compileTimedOut: r.timedOut, executables: r.code === 0 ? [{ path: join(dir, 'main'), test: job.mode === 'test' }] : [], ms: r.ms, ok: r.code === 0 && !r.timedOut };
  }
  // Cargo: offline, its own home and target directory inside the job directory; clippy through RUSTC_WORKSPACE_WRAPPER.
  const sub = job.mode === 'test' ? ['test', '--no-run'] : ['build'];
  const args = [...sub, '--offline', '--message-format=json', '--quiet'];
  if (job.profile === 'release') args.push('--release');
  if (job.bin) args.push('--bin', job.bin);
  if (job.example && job.mode !== 'test') args.push('--example', job.example);
  const cenv = { ...env, CARGO_TARGET_DIR: join(dir, 'target'), RUSTC: toolchain.rustc, ...(job.lints === 'clippy' ? { RUSTC_WORKSPACE_WRAPPER: toolchain.clippy } : {}) };
  const r = await exec(toolchain.cargo, args, { cwd: dir, env: cenv, timeoutMs: LIMITS.compileTimeoutMs });
  const c = collect(r.stdout, dir);
  // cargo's own lines (error: could not compile …, manifest problems) are on stderr: keep them after the compiler's messages.
  const tail = normalizeText(r.stderr, dir).replace(/\n+$/, '');
  const diagnosticsText = c.rendered.join('') + (tail ? `${tail}\n` : '');
  const ok = r.code === 0 && !r.timedOut;
  if (!ok && !c.compileErrors.length && !r.timedOut) c.compileErrors.push({ file: 'Cargo.toml', line: 0, col: 0, severity: 'error', message: tail.split('\n').find((l) => /^error/.test(l))?.replace(/^error:\s*/, '') ?? 'cargo failed' });
  return { ...c, diagnosticsText, compileTimedOut: r.timedOut, ms: r.ms, ok };
}

/** Runs what `compile` built. Test mode runs every test executable (unit tests first, then integration tests, by name). */
async function runBuilt(job, dir, built) {
  const env = envFor(dir);
  for (const [name, text] of Object.entries(job.runFiles)) writeTree(dir, { [name]: text });
  if (job.cargo && job.mode === 'test') {
    // `cargo test` itself (already built): unit tests, integration tests and doc-tests in cargo's own order, one thread each;
    // like a terminal, cargo's `Running …` / `Doc-tests …` lines (stderr) are merged into stdout in the order they came, and the
    // build lines (`Compiling`, `Finished … in 0.03s`) are dropped.
    const cenv = { ...env, CARGO_TARGET_DIR: join(dir, 'target'), RUSTC: toolchain.rustc, RUSTDOC: join(toolchain.sysroot, 'bin', 'rustdoc') };
    const args = ['test', '--offline', ...(job.profile === 'release' ? ['--release'] : []), '--', '--test-threads=1', ...job.args];
    const r = await exec(toolchain.cargo, args, { cwd: dir, env: cenv, timeoutMs: LIMITS.compileTimeoutMs, capBytes: LIMITS.maxOutputBytes, merge: true });
    return { ...r, stdout: r.stdout.split('\n').filter((l) => !/^\s*(Compiling|Finished|Blocking)\b/.test(l)).join('\n'), stderr: '' };
  }
  let exes = built.executables;
  if (job.mode === 'test') exes = exes.filter((e) => e.test);
  else if (job.cargo) {
    exes = exes.filter((e) => !e.test && e.kind.includes(job.example ? 'example' : 'bin') && (!job.example || e.name === job.example));
    if (exes.length > 1) return { stdout: '', stderr: `the crate has ${exes.length} binaries (${exes.map((e) => e.name).join(', ')}): say bin: '…'`, code: null, timedOut: false, truncated: false, ms: 0 };
  }
  if (!exes.length) return { stdout: '', stderr: job.cargo ? 'nothing to run: the crate has no binary target' : '', code: null, timedOut: false, truncated: false, ms: 0 };
  let stdout = '';
  let stderr = '';
  let ms = 0;
  let last = null;
  const order = [...exes].sort((a, b) => Number(b.kind.includes('lib')) - Number(a.kind.includes('lib')) || String(a.name).localeCompare(String(b.name)));
  for (const e of order) {
    const args = job.mode === 'test' ? ['--test-threads=1', ...job.args] : job.args;
    const r = await exec(e.path, args, { cwd: dir, env, stdin: job.stdin, timeoutMs: job.timeoutMs, capBytes: LIMITS.maxOutputBytes });
    stdout += r.stdout;
    stderr += r.stderr;
    ms += r.ms;
    last = r;
    if (r.timedOut || r.truncated || r.code !== 0) break;
  }
  return { stdout, stderr, code: last.code, signal: last.signal, timedOut: last.timedOut, truncated: last.truncated, ms };
}

function failure(why) {
  return { engine: 'rustc', toolchain: toolchain.label, edition: EDITION, stdout: '', stderr: '', exitCode: null, compileErrors: [{ file: '', line: 0, col: 0, severity: 'error', message: why }], warnings: [], diagnosticsText: `error: ${why}\n`, timedOut: false, compileTimedOut: false, ms: { compile: 0, run: 0 }, cached: false };
}

/** Compiles once and runs `times` times (fresh process each). Returns one result per run. */
async function execute(job, times) {
  if (!toolchain.ok) return [failure(toolchain.problem)];
  const dir = realpathSync(mkdtempSync(join(tmpdir(), 'inkling-rust-')));
  try {
    writeTree(dir, job.files);
    const built = await compile(job, dir);
    const base = {
      engine: 'rustc',
      toolchain: toolchain.label,
      edition: EDITION,
      compileErrors: built.compileErrors,
      warnings: built.warnings,
      diagnosticsText: built.diagnosticsText,
      compileTimedOut: built.compileTimedOut,
      cached: false,
    };
    if (!built.ok) return [{ ...base, stdout: '', stderr: '', exitCode: null, timedOut: false, ms: { compile: built.ms, run: 0 } }];
    const out = [];
    for (let i = 0; i < times; i++) {
      const r = await runBuilt(job, dir, built);
      const stderr = normalizeText(r.stderr, dir);
      const result = { ...base, stdout: normalizeText(r.stdout, dir), stderr, exitCode: r.timedOut || r.truncated ? null : (r.code ?? (r.signal ? 128 + signalNumber(r.signal) : null)), timedOut: r.timedOut, ms: { compile: built.ms, run: r.ms } };
      if (r.signal && !r.timedOut && !r.truncated) result.signal = r.signal;
      if (r.truncated) result.truncated = true;
      const panic = parsePanic(stderr);
      if (panic) result.panic = panic;
      out.push(result);
    }
    return out;
  } catch (e) {
    return [failure(e instanceof Error ? e.message : String(e))];
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}
const SIGNALS = { SIGABRT: 6, SIGSEGV: 11, SIGBUS: 10, SIGILL: 4, SIGFPE: 8, SIGKILL: 9, SIGTRAP: 5 };
const signalNumber = (s) => SIGNALS[s] ?? 0;

/** Compile and run a spec once. Never throws for a program problem. `opts.fresh` skips the cache. */
export async function runRust(spec, opts = {}) {
  if (spec.engine === 'docs') return docsCheck(spec);
  let job;
  try {
    job = jobOf(spec);
  } catch (e) {
    return failure(e.message);
  }
  const key = keyOf(job);
  if (cacheOn(opts)) {
    const hit = cacheGet(key);
    if (hit) return { ...hit.result, cached: true, ms: { compile: 0, run: 0 } };
  }
  const [result] = await execute(job, 1);
  if (cacheOn(opts) && toolchain.ok && !result.timedOut && !result.compileTimedOut && !result.truncated) cachePut(key, { result, stable: cacheGet(key)?.stable });
  return result;
}

/**
 * Compile once and run three times in fresh processes; `stable` when all runs agree. Predict-output keys must be stable: the
 * iteration order of a HashMap or HashSet is seeded per process, and threads interleave. The verdict is cached with the result.
 */
export async function runStable(spec, opts = {}) {
  if (spec.engine === 'docs') return { first: docsCheck(spec), stable: true };
  let job;
  try {
    job = jobOf(spec);
  } catch (e) {
    const f = failure(e.message);
    return { first: f, stable: true };
  }
  const key = keyOf(job);
  if (cacheOn(opts)) {
    const hit = cacheGet(key);
    if (hit?.stable === true) {
      const r = { ...hit.result, cached: true, ms: { compile: 0, run: 0 } };
      return { first: r, second: r, stable: true };
    }
  }
  const runs = await execute(job, 3);
  const [a, ...others] = runs;
  if (runs.length === 1) return { first: a, stable: true }; // did not compile
  const same = (b) => a.stdout === b.stdout && a.stderr === b.stderr && a.exitCode === b.exitCode;
  const failed = (r) => r.timedOut || r.truncated;
  const stable = !failed(a) && others.every((b) => !failed(b) && same(b));
  const second = others.find((b) => !same(b) || failed(b)) ?? others[0];
  if (cacheOn(opts) && toolchain.ok && !failed(a)) cachePut(key, { result: a, stable });
  return { first: a, second, stable };
}

export async function stopRust() {}

/**
 * A docs-verified check is not run: `{ engine: 'docs', docs: 'https://…', claim: '…' }`. It needs a link and the sentence the
 * documentation states, and it is listed in the build report (and in content/rust/UNVERIFIED.json) so nothing is verified silently.
 */
export function docsCheck(spec) {
  const problems = [];
  if (typeof spec.docs !== 'string' || !/^https:\/\//.test(spec.docs)) problems.push('docs: an https link to the documentation page');
  if (typeof spec.claim !== 'string' || spec.claim.trim().length < 10) problems.push('claim: the sentence the documentation states (10+ characters)');
  return { engine: 'docs', docs: spec.docs, claim: spec.claim, problems };
}
