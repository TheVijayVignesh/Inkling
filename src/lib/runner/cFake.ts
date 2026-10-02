// A runner with scripted results, for unit tests and (through `window.__INKLING_C_RUNNER__`) the e2e suites, so no test
// ever downloads or runs a toolchain. Results come from, in order: a matching `when(...)` rule, the next `queue(...)`
// entry, then the fallback (exit 0, no output). Every request is recorded in `calls`.
import type { CDiagnostic, CRunner, CRunnerStatus, CRunRequest, CRunResult } from './c';
import { cacheKey, makeResult } from './cSupport';

export type FakeResult = Partial<CRunResult> | ((req: CRunRequest) => Partial<CRunResult>);
export type FakeMatch = string | RegExp | ((req: CRunRequest) => boolean);

/** A full result from the parts a test cares about. Default: ran, exit 0, nothing printed. */
export const fakeResult = makeResult;
/** Compiled and ran: stdout, exit code 0. */
export const okResult = (stdout: string, over: Partial<CRunResult> = {}) => fakeResult({ stdout, ...over });
/** Did not compile: one error at file:line. */
export const errorResult = (file: string, line: number, message: string, col = 1): CRunResult =>
  fakeResult({ compileErrors: [{ file, line, col, severity: 'error', message } satisfies CDiagnostic] });

export class FakeRunner implements CRunner {
  calls: CRunRequest[] = [];
  state: CRunnerStatus;
  prepared = 0;
  private rules: { match: FakeMatch; result: FakeResult }[] = [];
  private fifo: FakeResult[] = [];
  private fallback: FakeResult;

  constructor(opts: { status?: CRunnerStatus; fallback?: FakeResult } = {}) {
    this.state = opts.status ?? 'ready';
    this.fallback = opts.fallback ?? {};
  }

  /** Answer requests whose source contains the text / matches the pattern / satisfy the predicate. Later rules win. */
  when(match: FakeMatch, result: FakeResult): this {
    this.rules.unshift({ match, result });
    return this;
  }
  /** Answer the next unmatched requests in order. */
  queue(...results: FakeResult[]): this {
    this.fifo.push(...results);
    return this;
  }
  /** The key a request has in the runner's cache (what a test needs to script an exact request). */
  static keyOf(req: CRunRequest) {
    return cacheKey(req);
  }

  status() {
    return this.state;
  }
  async prepare(onProgress?: (done: number, total: number) => void) {
    this.prepared++;
    onProgress?.(1, 1);
    if (this.state === 'cold' || this.state === 'downloading') this.state = 'ready';
  }
  async compileAndRun(req: CRunRequest): Promise<CRunResult> {
    this.calls.push(req);
    const source = Object.values(req.files).join('\n');
    const hit = this.rules.find((r) => (typeof r.match === 'string' ? source.includes(r.match) : r.match instanceof RegExp ? r.match.test(source) : r.match(req)));
    const pick = hit?.result ?? this.fifo.shift() ?? this.fallback;
    return fakeResult(typeof pick === 'function' ? pick(req) : pick);
  }
  dispose() {
    this.state = 'cold';
  }
}
