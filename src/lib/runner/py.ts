// The Python runner contract (ENGINE-PY-2). Everything that runs Python goes through a `PyRunner`; the rest of the app
// only knows this file, `pySupport.ts` (pure helpers) and `registry.ts` (dispatch by language). Three implementations sit
// behind `getPyRunner()`, the same shape as the C runner (`c.ts`):
//   stub   (pyStub.ts)  nothing installed: every run says so. The default when the build has no Pyodide.
//   fake   (pyFake.ts)  scripted results, for unit and e2e tests (`window.__INKLING_PY_RUNNER__`).
//   real   (pyWasm.ts)  CPython 3.14 on WebAssembly (Pyodide), registered by src/main.ts through `registerPyRunnerFactory`.
// Nothing outside the real runner may import Pyodide.
import { createPyStub } from './pyStub';

export interface PyRunRequest {
  /** path -> source. Any text file the program may open() sits next to the entry. At most 32 files / 256 KB. */
  files: Record<string, string>;
  /** The script to run as `__main__` (default `main.py`); a .py file among `files`. */
  entry?: string;
  stdin?: string;
  /** `sys.argv[1:]`; `sys.argv[0]` is the entry as given. */
  args?: string[];
  /** Run limit in ms (default 5000; the load is not counted). */
  timeoutMs?: number;
}

/** The uncaught exception of a run, parsed from the traceback (learner frames only). */
export interface PyError {
  /** `ZeroDivisionError`, `SyntaxError`... */
  type: string;
  message: string;
  /** The innermost frame in the learner's own files (a `File "main.py", line 3` frame), else the SyntaxError position. */
  line?: number;
  file?: string;
}

export interface PyRunResult {
  stdout: string;
  stderr: string;
  /** null = no exit code (timeout, crash, runner unavailable). 1 for an uncaught exception; `sys.exit(n)` is n. */
  exitCode: number | null;
  timedOut: boolean;
  /** stdout or stderr hit the output cap (64 KB / 1,000 lines). */
  truncated?: boolean;
  /** Set by the stub runner: the Python runtime is not installed in this build. UIs show the code plus a note. */
  unavailable?: boolean;
  /** The interpreter itself stopped (out of memory, a runtime fault): what the runner reported. */
  crashed?: string;
  error?: PyError;
  /** `load` is the time to start (or restore) the interpreter for this run, `run` the program. */
  ms: { load: number; run: number };
}

export type PyRunnerStatus = 'unavailable' | 'cold' | 'downloading' | 'ready';

export interface PyRunner {
  status(): PyRunnerStatus;
  /** Download and cache the runtime, then start it. */
  prepare(onProgress?: (done: number, total: number) => void): Promise<void>;
  run(req: PyRunRequest): Promise<PyRunResult>;
  dispose(): void;
}

let injected: PyRunner | null = null;
let realFactory: (() => PyRunner) | null = null;
let real: PyRunner | null = null;
let stub: PyRunner | null = null;

/** Tests: use this runner until `setPyRunner(null)`. */
export function setPyRunner(r: PyRunner | null) {
  injected = r;
}

/** The real runner registers itself here (lazily constructed on first use). */
export function registerPyRunnerFactory(f: (() => PyRunner) | null) {
  real?.dispose();
  real = null;
  realFactory = f;
}

/** The e2e suites set `window.__INKLING_PY_RUNNER__` (Playwright `addInitScript`) so no runtime is ever downloaded. */
declare global {
  var __INKLING_PY_RUNNER__: PyRunner | undefined;
}

/** The runner in use: an injected one (tests, e2e), else the real one if registered, else the stub. */
export function getPyRunner(): PyRunner {
  if (injected) return injected;
  const e2e = (globalThis as { __INKLING_PY_RUNNER__?: PyRunner }).__INKLING_PY_RUNNER__;
  if (e2e) return e2e;
  if (realFactory) return (real ??= realFactory());
  return (stub ??= createPyStub());
}
