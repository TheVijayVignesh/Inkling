// Pure helpers behind the Python runner (no worker, no WebAssembly): request validation, output caps, a result cache key,
// the parsing of an uncaught exception's traceback, and the adaptation of a `PyRunResult` to the `RunResult` the rest of the
// app already renders (RunOutput, QuestionBody, gradePredictOutput). Unit-tested in Node (tests/unit/py-support.test.ts).
// Streams, caps and the LRU are the C runner's (`cSupport.ts`): the same limits, so a lesson behaves the same on every track.
import type { PyError, PyRunRequest, PyRunResult } from './py';
import { capOutput, hash53, LruCache, normalizeStream } from './cSupport';
import type { RunLine, RunResult } from './sandbox';

export const PY_LIMITS = {
  /** Run limit in ms (counted from the moment the interpreter is up; the same as the content tools' 5 s). */
  timeoutMs: 5000,
  maxOutputBytes: 64 * 1024,
  maxOutputLines: 1000,
  /** Whole request: 256 KB across at most 32 files. */
  maxRequestBytes: 256 * 1024,
  maxFiles: 32,
  cacheSize: 20,
} as const;

export const PY_ENTRY = 'main.py';
export const PY_UNAVAILABLE_MESSAGE = 'The Python runtime is not installed in this build.';

export { LruCache };

// ---------------------------------------------------------------------------------------------------------------
// Requests

const isPySource = (path: string) => /\.py$/i.test(path);

/** The script a request runs: its `entry`, else `main.py`. */
export const entryOf = (req: Pick<PyRunRequest, 'files' | 'entry'>) => req.entry ?? PY_ENTRY;

/** The first problem with a request (the runner is never called with one), or null. */
export function validatePyRequest(req: PyRunRequest): string | null {
  const paths = Object.keys(req.files);
  if (!paths.length) return 'No files to run.';
  if (paths.length > PY_LIMITS.maxFiles) return `Too many files (${paths.length}; the limit is ${PY_LIMITS.maxFiles}).`;
  const bad = paths.find((p) => p === '' || p.startsWith('/') || p.split('/').includes('..') || p.split('/').includes('.'));
  if (bad !== undefined) return `File path "${bad}" must be relative and stay inside the program's folder.`;
  const bytes = paths.reduce((n, p) => n + new TextEncoder().encode(req.files[p]).length, 0);
  if (bytes > PY_LIMITS.maxRequestBytes) return `The program is too large (${Math.round(bytes / 1024)} KB; the limit is ${PY_LIMITS.maxRequestBytes / 1024} KB).`;
  const entry = entryOf(req);
  if (!isPySource(entry)) return `The entry "${entry}" is not a .py file.`;
  if (!(entry in req.files)) return `The entry file "${entry}" is not among the files.`;
  if (req.args !== undefined && !(Array.isArray(req.args) && req.args.every((a) => typeof a === 'string'))) return 'args must be a list of strings.';
  if (req.timeoutMs !== undefined && !(Number.isFinite(req.timeoutMs) && req.timeoutMs > 0)) return 'timeoutMs must be a positive number.';
  return null;
}

/** A full result from the parts that matter. Default: ran, exit 0, nothing printed (exit code null when it did not run to the end). */
export function makePyResult(over: Partial<PyRunResult> = {}): PyRunResult {
  const ended = over.timedOut || over.unavailable || over.crashed;
  return { stdout: '', stderr: '', exitCode: ended ? null : 0, timedOut: false, ms: { load: 0, run: 0 }, ...over };
}

/** A result that says the request itself was refused (nothing ran): exit code null and the problem on stderr. */
export const refusedResult = (problem: string): PyRunResult => makePyResult({ stderr: problem, crashed: problem });

/** Same files, entry, stdin and args give the same key (file order does not matter). */
export function pyCacheKey(req: PyRunRequest): string {
  const files = Object.keys(req.files).sort().map((p) => [p, req.files[p]]);
  return hash53(JSON.stringify([files, entryOf(req), req.stdin ?? '', req.args ?? []]));
}

/**
 * A program whose output may change from run to run is not cached ("Run again" runs it again). A cheap source check, not a
 * proof: random, time, dates, ids and hashes of strings are the usual causes.
 */
export const isNondeterministic = (files: Record<string, string>) =>
  Object.values(files).some((s) => /\b(?:import|from)\s+(?:random|secrets|uuid|time|datetime)\b|\bos\.(?:urandom|getpid)\b|\bid\s*\(|\bhash\s*\(/.test(s));

// ---------------------------------------------------------------------------------------------------------------
// Tracebacks

const FRAME = /^\s*File "([^"]+)", line (\d+)(?:, in (.*))?$/;
const HEADER = 'Traceback (most recent call last):';
const TYPE_LINE = /^([A-Za-z_]\w*(?:\.[A-Za-z_]\w*)*)(?::(?: (.*))?)?$/;

/** A frame in the learner's own files: a relative path (`main.py`, `pkg/util.py`). Library frames are absolute (`/lib/python314.zip/json/decoder.py`) and `<frozen ...>` / `<string>` are internal. */
export const isLearnerFile = (file: string) => !file.startsWith('/') && !file.startsWith('<');

export interface TraceFrame {
  file: string;
  line: number;
  name?: string;
}

/** Every `File "x", line n, in f` frame of a text, in order. */
export function framesOf(text: string): TraceFrame[] {
  const out: TraceFrame[] = [];
  for (const raw of text.split('\n')) {
    const m = FRAME.exec(raw.replace(/\r$/, ''));
    if (m) out.push({ file: m[1], line: Number(m[2]), name: m[3] });
  }
  return out;
}

/**
 * The uncaught exception at the end of a program's stderr, or undefined when the text does not end with one (a
 * `sys.exit("bye")` message, a warning, the report of `unittest`, a traceback the program printed and recovered from).
 * Chained exceptions: the last traceback is the one that ended the program. `line` and `file` are the innermost frame in the
 * learner's own files; a SyntaxError names the line the compiler stopped at.
 */
export function parseTraceback(stderr: string): PyError | undefined {
  const lines = stderr.replace(/\r\n?/g, '\n').replace(/\n+$/, '').split('\n');
  let at = -1;
  for (let i = lines.length - 1; i >= 0; i--) if (lines[i] === HEADER) { at = i; break; }
  // A SyntaxError in the entry has no header: the position, the source line, the caret, then the exception line.
  let from = at;
  if (at < 0) {
    let i = lines.length - 1;
    while (i >= 0 && !/^\s*File "[^"]+", line \d+$/.test(lines[i])) i--;
    if (i < 0 || !lines.slice(i + 1).some((l) => /^(?:Syntax|Indentation|Tab)Error\b/.test(l))) return parseGroup(lines);
    from = i - 1;
  }
  let typeAt = -1;
  for (let i = from + 1; i < lines.length; i++) {
    const l = lines[i];
    if (l === '' || /^\s/.test(l) || l.startsWith('[')) continue;
    if (l.startsWith('During handling') || l.startsWith('The above exception')) continue;
    typeAt = i;
    break;
  }
  if (typeAt < 0) return undefined;
  const m = TYPE_LINE.exec(lines[typeAt]);
  if (!m) return undefined;
  // Anything after the exception line must be part of it (a note, the rest of a message): a blank line means the program went on.
  if (lines.slice(typeAt + 1).includes('')) return undefined;
  const error: PyError = { type: m[1].split('.').pop()!, message: [m[2] ?? '', ...lines.slice(typeAt + 1)].join('\n').replace(/^\n/, '') };
  const frames = framesOf(lines.slice(Math.max(from, 0), typeAt).join('\n')).filter((f) => isLearnerFile(f.file));
  const inner = frames[frames.length - 1];
  if (inner) {
    error.line = inner.line;
    error.file = inner.file;
  }
  return error;
}

/** `ExceptionGroup` output is drawn in a box (`  | ExceptionGroup: ...`): report the group itself. */
function parseGroup(lines: string[]): PyError | undefined {
  if (!lines.some((l) => /^\s*\+ Exception Group Traceback/.test(l))) return undefined;
  const l = lines.map((x) => /^\s*\| ([A-Za-z_][\w.]*): (.*)$/.exec(x)).find((x) => x && /Group$/.test(x[1]));
  if (!l) return undefined;
  const frames = framesOf(lines.map((x) => x.replace(/^\s*\|\s?/, '')).join('\n')).filter((f) => isLearnerFile(f.file));
  const inner = frames[0];
  return { type: l[1], message: l[2], ...(inner ? { line: inner.line, file: inner.file } : {}) };
}

/** The last frame in the learner's own files of a traceback text, or undefined. */
export function lastLearnerFrame(text: string): TraceFrame | undefined {
  return framesOf(text).filter((f) => isLearnerFile(f.file)).pop();
}

// ---------------------------------------------------------------------------------------------------------------
// Output

/** A runner's raw result made safe to show: streams normalised and capped, `truncated` set, `error` parsed when the runner gave none. */
export function adaptPyResult(raw: PyRunResult): PyRunResult {
  const out = capOutput(normalizeStream(raw.stdout), PY_LIMITS.maxOutputLines, PY_LIMITS.maxOutputBytes);
  const err = capOutput(normalizeStream(raw.stderr), PY_LIMITS.maxOutputLines, PY_LIMITS.maxOutputBytes);
  const error = raw.error ?? (raw.exitCode === 1 && !raw.timedOut ? parseTraceback(err.text) : undefined);
  const { error: _drop, ...rest } = raw;
  return { ...rest, stdout: out.text, stderr: err.text, truncated: raw.truncated || out.truncated || err.truncated || undefined, ...(error ? { error } : {}) };
}

const textLines = (t: string): string[] => (t === '' ? [] : t.replace(/\n$/, '').split('\n'));

/** `Exited with code 3.` / the timeout sentence, for the lesson UIs. */
export const exitSentence = (code: number) => `Exited with code ${code}.`;

/**
 * The common currency of the lesson UIs: stdout lines are `log`, stderr lines `error`. `output` is stdout only, which is what
 * `gradePredictOutput` compares against a learner's prediction.
 */
export function toRunResult(r: PyRunResult): RunResult {
  const ms = Math.round(r.ms.load + r.ms.run);
  if (r.unavailable) return { lines: [{ level: 'info', text: PY_UNAVAILABLE_MESSAGE }], output: '', status: 'error', ms };
  const lines: RunLine[] = [];
  for (const t of textLines(r.stdout)) lines.push({ level: 'log', text: t });
  for (const t of textLines(r.stderr)) lines.push({ level: 'error', text: t });
  if (r.timedOut) lines.push({ level: 'info', text: `The program was stopped after ${PY_LIMITS.timeoutMs / 1000} seconds (time limit).` });
  else if (r.crashed) lines.push({ level: 'info', text: `The Python runtime stopped: ${r.crashed}` });
  else if (r.truncated && r.exitCode === null) lines.push({ level: 'info', text: 'The program was stopped: it printed more than the output limit (64 KB or 1,000 lines).' });
  else if (r.exitCode !== null && r.exitCode !== 0 && !r.error) lines.push({ level: 'info', text: exitSentence(r.exitCode) });
  const status: RunResult['status'] = r.timedOut ? 'timeout' : r.error || r.crashed || (r.exitCode !== null && r.exitCode !== 0) ? 'error' : r.truncated ? 'truncated' : 'ok';
  return { lines, output: r.stdout, status, ms };
}
