// A Python runner with scripted results, for unit tests and (through `window.__INKLING_PY_RUNNER__`) the e2e suites, so no test
// ever downloads or runs Pyodide. Results come from, in order: a matching `when(...)` rule, the next `queue(...)` entry, then the
// fallback (exit 0, no output). Every request is recorded in `calls`.
import type { PyRunner, PyRunnerStatus, PyRunRequest, PyRunResult } from './py';
import { makePyResult, pyCacheKey } from './pySupport';

export type FakePyResult = Partial<PyRunResult> | ((req: PyRunRequest) => Partial<PyRunResult>);
export type FakePyMatch = string | RegExp | ((req: PyRunRequest) => boolean);

/** A full result from the parts a test cares about. Default: ran, exit 0, nothing printed. */
export const fakePyResult = makePyResult;
/** Ran: stdout, exit code 0. */
export const okPyResult = (stdout: string, over: Partial<PyRunResult> = {}) => fakePyResult({ stdout, ...over });
/** An uncaught exception at a line of a file: the traceback on stderr, exit 1, `error` filled in. */
export const errorPyResult = (type: string, message: string, line = 1, file = 'main.py', over: Partial<PyRunResult> = {}): PyRunResult =>
  fakePyResult({
    exitCode: 1,
    stderr: `Traceback (most recent call last):\n  File "${file}", line ${line}, in <module>\n    code\n${type}: ${message}\n`,
    error: { type, message, line, file },
    ...over,
  });

export class FakePyRunner implements PyRunner {
  calls: PyRunRequest[] = [];
  state: PyRunnerStatus;
  prepared = 0;
  private rules: { match: FakePyMatch; result: FakePyResult }[] = [];
  private fifo: FakePyResult[] = [];
  private fallback: FakePyResult;

  constructor(opts: { status?: PyRunnerStatus; fallback?: FakePyResult } = {}) {
    this.state = opts.status ?? 'ready';
    this.fallback = opts.fallback ?? {};
  }

  /** Answer requests whose source contains the text / matches the pattern / satisfy the predicate. Later rules win. */
  when(match: FakePyMatch, result: FakePyResult): this {
    this.rules.unshift({ match, result });
    return this;
  }
  /** Answer the next unmatched requests in order. */
  queue(...results: FakePyResult[]): this {
    this.fifo.push(...results);
    return this;
  }
  /** The key a request has in the runner's cache. */
  static keyOf(req: PyRunRequest) {
    return pyCacheKey(req);
  }

  status() {
    return this.state;
  }
  async prepare(onProgress?: (done: number, total: number) => void) {
    this.prepared++;
    onProgress?.(1, 1);
    if (this.state === 'cold' || this.state === 'downloading') this.state = 'ready';
  }
  async run(req: PyRunRequest): Promise<PyRunResult> {
    this.calls.push(req);
    const source = Object.values(req.files).join('\n');
    const hit = this.rules.find((r) => (typeof r.match === 'string' ? source.includes(r.match) : r.match instanceof RegExp ? r.match.test(source) : r.match(req)));
    const pick = hit?.result ?? this.fifo.shift() ?? this.fallback;
    return fakePyResult(typeof pick === 'function' ? pick(req) : pick);
  }
  dispose() {
    this.state = 'cold';
  }
}
