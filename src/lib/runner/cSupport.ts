// Pure helpers behind the C and C++ runner (no worker, no WASM): request validation, compiler arguments, clang
// diagnostic parsing, output normalisation and caps, a timeout wrapper, a result cache, and the adaptation of a
// `CRunResult` to the `RunResult` the rest of the app already renders (RunOutput, QuestionBody, gradePredictOutput).
// Unit-tested in Node (tests/unit/c-support.test.ts).
import type { CDiagnostic, CRunRequest, CRunResult, CStd } from './c';
import type { RunLine, RunResult } from './sandbox';
import { TRACK_META, type Language } from '../types';

export const LIMITS = {
  /** Run limit (the SQL console uses 5000, JS 3000). */
  timeoutMs: 5000,
  /** Compile limit (the browser is slower than Node: multi-file C++ compiles need headroom on low-CPU machines). */
  compileTimeoutMs: 120000,
  maxOutputBytes: 64 * 1024,
  maxOutputLines: 1000,
  /** Whole request: 256 KB across at most 32 files. */
  maxRequestBytes: 256 * 1024,
  maxFiles: 32,
  cacheSize: 20,
} as const;

export const UNAVAILABLE_MESSAGE = 'The C tools are not installed in this build.';

/** Flags every compile uses (the brief's: -O0 -g -Wall -Wextra -Wpedantic -Wshadow); no -Werror, warnings never block a run. */
export const BASE_FLAGS = ['-g', '-Wall', '-Wextra', '-Wpedantic', '-Wshadow', '-fno-color-diagnostics'] as const;

// ---------------------------------------------------------------------------------------------------------------
// Standards and files

export const C_STDS: readonly CStd[] = ['c11', 'c17', 'c23'];
export const CPP_STDS: readonly CStd[] = ['c++17', 'c++20', 'c++23'];
export const isCStd = (v: unknown): v is CStd => typeof v === 'string' && ([...C_STDS, ...CPP_STDS] as string[]).includes(v);
export const isCppStd = (std: CStd) => std.startsWith('c++');
/** The compiler front end for a standard: `clang` for C, `clang++` for C++. */
export const compilerFor = (std: CStd): 'clang' | 'clang++' => (isCppStd(std) ? 'clang++' : 'clang');
export const langOfStd = (std: CStd): Language => (isCppStd(std) ? 'cpp' : 'c');

const C_SOURCE = /\.c$/i;
const CPP_SOURCE = /\.(cpp|cc|cxx)$/i;
const isSourceFor = (std: CStd, path: string) => (isCppStd(std) ? CPP_SOURCE : C_SOURCE).test(path);
/** The language a file name belongs to by extension (headers: .h is C, .hpp/.hh/.ipp is C++), or null. */
export function langOfFile(path: string): Language | null {
  for (const l of ['c', 'cpp'] as const) if (TRACK_META[l].exts.some((e) => path.toLowerCase().endsWith(e))) return l;
  return null;
}

/** Translation units to compile: the request's `entries`, else every source file of the standard's language, sorted. */
export function entriesOf(req: Pick<CRunRequest, 'files' | 'entries' | 'std'>): string[] {
  return req.entries ?? Object.keys(req.files).filter((p) => isSourceFor(req.std, p)).sort();
}

/** A `// std=c++23` comment on the first non-blank line of a snippet overrides the track's default standard. */
export function stdFromSource(code: string): CStd | undefined {
  const first = code.split('\n').find((l) => l.trim() !== '');
  const m = first ? /^\s*\/\/\s*std=(\S+)\s*$/.exec(first) : null;
  return m && isCStd(m[1]) ? m[1] : undefined;
}

/** The standard a snippet of this language is compiled with: its `// std=` comment if valid for the language, else the track default. */
export function stdFor(lang: Language, code = ''): CStd {
  const own = stdFromSource(code);
  const fallback = TRACK_META[lang].std as CStd;
  return own && langOfStd(own) === lang ? own : fallback;
}

/** compiler name and argument list for one translation unit (the runner adds its own `-c`/output/sysroot flags). */
export function buildArgs(req: Pick<CRunRequest, 'std' | 'opt' | 'defines'>): { compiler: 'clang' | 'clang++'; args: string[] } {
  const args = [`-std=${req.std}`, `-${req.opt ?? 'O0'}`, ...BASE_FLAGS];
  // No C++ exceptions in the runner: throw/try/catch are compile errors, not link errors halfway through.
  if (isCppStd(req.std)) args.push('-fno-exceptions');
  for (const d of req.defines ?? []) args.push(`-D${d}`);
  return { compiler: compilerFor(req.std), args };
}

/** A `-D` argument: NAME or NAME=value (no spaces or shell characters; the value is a token). */
export const DEFINE = /^[A-Za-z_]\w*(?:=[\w.+\-"'()]*)?$/;

/** The first problem with a request (the runner is never called with one), or null. */
export function validateRequest(req: CRunRequest): string | null {
  const paths = Object.keys(req.files);
  if (!paths.length) return 'No files to compile.';
  if (paths.length > LIMITS.maxFiles) return `Too many files (${paths.length}; the limit is ${LIMITS.maxFiles}).`;
  const bad = paths.find((p) => p.startsWith('/') || p.split('/').includes('..') || p === '');
  if (bad !== undefined) return `File path "${bad}" must be relative and stay inside the program's folder.`;
  const bytes = paths.reduce((n, p) => n + new TextEncoder().encode(req.files[p]).length, 0);
  if (bytes > LIMITS.maxRequestBytes) return `The program is too large (${Math.round(bytes / 1024)} KB; the limit is ${LIMITS.maxRequestBytes / 1024} KB).`;
  if (!isCStd(req.std)) return `Unknown language standard "${String(req.std)}".`;
  const entries = entriesOf(req);
  if (!entries.length) return `No ${isCppStd(req.std) ? '.cpp' : '.c'} file to compile.`;
  const missing = entries.find((e) => !(e in req.files));
  if (missing !== undefined) return `Entry file "${missing}" is not among the files.`;
  const wrong = entries.find((e) => !isSourceFor(req.std, e));
  if (wrong !== undefined) return `"${wrong}" is not a ${isCppStd(req.std) ? 'C++' : 'C'} source file for -std=${req.std}.`;
  const badDefine = req.defines?.find((d) => !DEFINE.test(d));
  if (badDefine !== undefined) return `"${badDefine}" is not a macro definition (NAME or NAME=value).`;
  for (const k of ['timeoutMs', 'compileTimeoutMs'] as const) {
    const v = req[k];
    if (v !== undefined && !(Number.isFinite(v) && v > 0)) return `${k} must be a positive number.`;
  }
  return null;
}

/** A full result from the parts that matter. Default: ran, exit 0, nothing printed (exit code null when it did not run to the end). */
export function makeResult(over: Partial<CRunResult> = {}): CRunResult {
  const ended = (over.compileErrors?.length ?? 0) > 0 || over.timedOut || over.trap || over.unavailable;
  return { stdout: '', stderr: '', exitCode: ended ? null : 0, compileErrors: [], warnings: [], timedOut: false, ms: { compile: 0, run: 0 }, ...over };
}

// ---------------------------------------------------------------------------------------------------------------
// Diagnostics

const DIAG = /^(.+?):(\d+)(?::(\d+))?: (fatal error|error|warning|note|remark): (.*)$/;
const FLAG = /\s\[(-W[\w+-]+|-pedantic[\w-]*)(?:,[^\]]*)?\]$/;
// Lines with no location: the driver ("clang: error: ..."), the linker ("wasm-ld: error: ...", "ld: error: ...").
const BARE = /^(?:(clang(?:\+\+)?|wasm-ld|ld|lld)): (fatal error|error|warning): (.*)$/;

/** Strip a leading "./" or the build directory so file names match the learner's editor tabs. */
export function relativeFile(file: string, root = ''): string {
  let f = file.replace(/\\/g, '/');
  if (root && f.startsWith(root.endsWith('/') ? root : `${root}/`)) f = f.slice(root.endsWith('/') ? root.length : root.length + 1);
  return f.replace(/^\.\//, '');
}

/**
 * Parse clang's text diagnostics (`file:line:col: severity: message [-Wflag]`). Source excerpts, carets, fix-it lines and
 * "N errors generated." are skipped. Driver and linker errors without a location become diagnostics at file "" line 0.
 * Behaves the same for clang 21 (Apple) and clang 22 messages; it never depends on the message wording.
 */
export function parseDiagnostics(text: string, opts: { root?: string } = {}): CDiagnostic[] {
  const out: CDiagnostic[] = [];
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.replace(/\s+$/, '');
    const m = DIAG.exec(line);
    if (m) {
      const sev = m[4];
      let message = m[5];
      const f = FLAG.exec(message);
      if (f) message = message.slice(0, f.index);
      const d: CDiagnostic = {
        file: relativeFile(m[1], opts.root),
        line: Number(m[2]),
        col: m[3] ? Number(m[3]) : 0,
        severity: sev === 'warning' || sev === 'remark' ? (sev === 'remark' ? 'note' : 'warning') : sev === 'note' ? 'note' : 'error',
        message,
      };
      if (f) d.flag = f[1];
      out.push(d);
      continue;
    }
    const b = BARE.exec(line);
    if (b) out.push({ file: '', line: 0, col: 0, severity: b[2] === 'warning' ? 'warning' : 'error', message: b[3] });
  }
  return out;
}

/**
 * Split diagnostics into errors and warnings. Each note stays with the diagnostic before it. When there is any error,
 * the program did not compile: warnings still come back (they help explain it) but `compileErrors` is non-empty.
 */
export function splitDiagnostics(diags: CDiagnostic[]): { compileErrors: CDiagnostic[]; warnings: CDiagnostic[] } {
  const compileErrors: CDiagnostic[] = [];
  const warnings: CDiagnostic[] = [];
  let bucket = warnings;
  for (const d of diags) {
    if (d.severity === 'error') bucket = compileErrors;
    else if (d.severity === 'warning') bucket = warnings;
    bucket.push(d);
  }
  // Leading notes with no owner (a note before any diagnostic) would sit in warnings alone: drop them.
  while (warnings.length && warnings[0].severity === 'note') warnings.shift();
  return { compileErrors, warnings };
}

/** `main.c:5:3: error: message` as the learner reads it (line numbers match the editor). */
export const formatDiagnostic = (d: CDiagnostic) => (d.file ? `${d.file}:${d.line}${d.col ? `:${d.col}` : ''}: ${d.severity}: ${d.message}` : `${d.severity}: ${d.message}`);

// ---------------------------------------------------------------------------------------------------------------
// Output

const ANSI = /\u001b\[[0-9;?]*[ -/]*[@-~]/g;

/** Line endings folded to \n, NUL bytes and terminal colour codes removed. */
export const normalizeStream = (raw: string) => raw.replace(/\r\n?/g, '\n').replace(/\u0000/g, '').replace(ANSI, '');

/** Cut text to at most `maxLines` lines and `maxBytes` UTF-8 bytes (on a character boundary). */
export function capOutput(text: string, maxLines: number = LIMITS.maxOutputLines, maxBytes: number = LIMITS.maxOutputBytes): { text: string; truncated: boolean } {
  let out = text;
  let truncated = false;
  const lines = out.split('\n');
  const count = lines[lines.length - 1] === '' ? lines.length - 1 : lines.length;
  if (count > maxLines) {
    out = lines.slice(0, maxLines).join('\n') + '\n';
    truncated = true;
  }
  const bytes = new TextEncoder().encode(out);
  if (bytes.length > maxBytes) {
    let i = maxBytes;
    while (i > 0 && (bytes[i] & 0xc0) === 0x80) i--; // never end inside a multi-byte character
    out = new TextDecoder().decode(bytes.slice(0, i));
    truncated = true;
  }
  return { text: out, truncated };
}

/** A runner's raw result made safe to show: streams normalised and capped, `truncated` set. */
export function adaptResult(raw: CRunResult): CRunResult {
  const out = capOutput(normalizeStream(raw.stdout));
  const err = capOutput(normalizeStream(raw.stderr));
  return { ...raw, stdout: out.text, stderr: err.text, truncated: raw.truncated || out.truncated || err.truncated || undefined };
}

const textLines = (t: string): string[] => (t === '' ? [] : t.replace(/\n$/, '').split('\n'));

/**
 * The common currency of the lesson UIs: stdout lines are `log`, warnings `warn`, stderr, compile errors and traps
 * `error`. `output` is stdout only, which is what `gradePredictOutput` compares against a learner's prediction.
 */
export function toRunResult(r: CRunResult): RunResult {
  const lines: RunLine[] = [];
  const ms = Math.round(r.ms.compile + r.ms.run);
  if (r.unavailable) return { lines: [{ level: 'info', text: UNAVAILABLE_MESSAGE }], output: '', status: 'error', ms };
  for (const d of r.warnings) lines.push({ level: d.severity === 'note' ? 'info' : 'warn', text: formatDiagnostic(d) });
  for (const d of r.compileErrors) lines.push({ level: d.severity === 'note' ? 'info' : 'error', text: formatDiagnostic(d) });
  const compiled = r.compileErrors.length === 0;
  if (compiled) {
    for (const t of textLines(r.stdout)) lines.push({ level: 'log', text: t });
    for (const t of textLines(r.stderr)) lines.push({ level: 'error', text: t });
    if (r.trap) {
      const t = describeTrap(r.trap, r.stderr);
      lines.push({ level: 'error', text: t.headline }, { level: 'info', text: t.detail });
    }
    else if (r.exitCode !== null && r.exitCode !== 0 && !r.timedOut) lines.push({ level: 'info', text: `Exited with code ${r.exitCode}.` });
  }
  const status: RunResult['status'] = r.timedOut ? 'timeout' : !compiled || r.trap ? 'error' : r.truncated ? 'truncated' : 'ok';
  return { lines, output: compiled ? r.stdout : '', status, ms };
}

/**
 * What a crash means to a learner. `trap` is the name `trapOf` gave the browser's WebAssembly error (anything it does not
 * know comes through as its own text); `stderr` is what the program printed to the error stream before it stopped. The
 * headline says what went wrong in C terms; `detail` keeps the engine's name for it so nothing is hidden.
 */
export function describeTrap(trap: string, stderr = ''): { headline: string; detail: string } {
  const headline = ((): string => {
    switch (trap) {
      case 'unreachable':
        // abort(), a failed assert and __builtin_trap() all end here; assert and the C++ library print their reason first.
        return stderr.trim()
          ? 'The program crashed: it stopped itself (abort(), a failed assert, or the C++ library stopping on an error). The error output below explains why.'
          : 'The program crashed: it called abort() or hit a trap (a failed assert, __builtin_trap(), or the C++ library stopping on an error).';
      case 'integer divide by zero':
        return 'The program crashed: integer division by zero.';
      case 'integer overflow':
        return 'The program crashed: an integer result did not fit its type (INT_MIN / -1, or a conversion out of range).';
      case 'out of bounds memory access':
        // Chrome reports a 512 KiB stack running out as this trap too (the stack sits at the bottom of memory).
        return 'The program crashed: it read or wrote memory it does not own (a wild pointer, a bad index, or a stack overflow from deep recursion or a huge local array).';
      case 'stack overflow':
        return 'The program crashed: stack overflow (recursion too deep, or a very large local array?).';
      case 'out of memory':
        return 'The program crashed: it ran out of memory (the limit here is 64 MiB).';
      case 'invalid indirect call':
        return 'The program crashed: it called a function through a pointer that is null, garbage or the wrong type.';
      default:
        return 'The program crashed.';
    }
  })();
  return { headline, detail: `WebAssembly trap: ${trap}` };
}

// ---------------------------------------------------------------------------------------------------------------
// Time and cache

/** Resolves with the value, or with `{ timedOut: true }` once `ms` have passed (then `onTimeout` runs, e.g. to terminate a worker). Rejections pass through. */
export function withTimeout<T>(work: Promise<T>, ms: number, onTimeout?: () => void): Promise<{ timedOut: false; value: T } | { timedOut: true }> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      resolve({ timedOut: true });
      onTimeout?.();
    }, ms);
    work.then(
      (value) => {
        clearTimeout(timer);
        resolve({ timedOut: false, value });
      },
      (e) => {
        clearTimeout(timer);
        reject(e);
      },
    );
  });
}

/** A stable 53-bit hash (cyrb53) as hex. */
export function hash53(s: string, seed = 0): string {
  let h1 = 0xdeadbeef ^ seed;
  let h2 = 0x41c6ce57 ^ seed;
  for (let i = 0; i < s.length; i++) {
    const ch = s.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(16);
}

/** Same files, entries, standard, optimisation, stdin and args give the same key (file order does not matter). */
export function cacheKey(req: CRunRequest): string {
  const files = Object.keys(req.files).sort().map((p) => [p, req.files[p]]);
  return hash53(JSON.stringify([files, entriesOf(req), req.std, req.opt ?? 'O0', req.stdin ?? '', req.args ?? [], req.defines ?? []]));
}

/** A small least-recently-used map (QuestionBody re-runs every restored predict card on mount; the cache makes that free). */
export class LruCache<V> {
  private map = new Map<string, V>();
  constructor(private readonly size: number = LIMITS.cacheSize) {}
  get(key: string): V | undefined {
    const v = this.map.get(key);
    if (v !== undefined) {
      this.map.delete(key);
      this.map.set(key, v);
    }
    return v;
  }
  set(key: string, value: V) {
    this.map.delete(key);
    this.map.set(key, value);
    if (this.map.size > this.size) this.map.delete(this.map.keys().next().value as string);
  }
  get length() {
    return this.map.size;
  }
}
