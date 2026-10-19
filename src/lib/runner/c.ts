// The C and C++ runner contract (engine plan section 1). Everything that compiles and runs C or C++ goes through a
// `CRunner`; the rest of the app only knows this file, `cSupport.ts` (pure helpers) and `registry.ts` (dispatch by
// language). Three implementations sit behind `getCRunner()`:
//   StubRunner  (cStub.ts)  nothing installed: every run says so. The default until the WASM runner (step E11) lands.
//   FakeRunner  (cFake.ts)  scripted results, for unit and e2e tests.
//   the real runner         clang compiled to WebAssembly, registered by E11 through `registerCRunnerFactory`.
// Nothing outside the real runner may import the toolchain.
import { createStubRunner } from './cStub';

export type CStd = 'c11' | 'c17' | 'c23' | 'c++17' | 'c++20' | 'c++23';

export interface CRunRequest {
  /** path -> source. A header and its .c/.cpp may be sent together. */
  files: Record<string, string>;
  /** Translation units to compile (default: every .c file for a C standard, every .cpp/.cc/.cxx for C++; sorted). */
  entries?: string[];
  stdin?: string;
  /** argv[1..]; argv[0] is "main". */
  args?: string[];
  std: CStd;
  /** Macros for `-D` (`NAME` or `NAME=value`), for a repo that builds with them. */
  defines?: string[];
  /** Default O0: predictable, and undefined-behaviour demos behave like -O0. */
  opt?: 'O0' | 'O1' | 'O2';
  /** Run limit in ms (default 5000). */
  timeoutMs?: number;
  /** Compile limit in ms (default 60000: the first C++ compile with <iostream> is slow). */
  compileTimeoutMs?: number;
}

export interface CDiagnostic {
  file: string;
  line: number;
  col: number;
  severity: 'error' | 'warning' | 'note';
  message: string;
  /** The warning or error flag clang names, for example `-Wshadow`. */
  flag?: string;
}

/** WebAssembly's names for the traps (the spec's wording where it has one); `trapOf` maps each browser's text onto these. */
export type CTrap =
  | 'unreachable'
  | 'out of bounds memory access'
  | 'integer divide by zero'
  | 'integer overflow'
  | 'invalid indirect call'
  | 'stack overflow'
  | 'out of memory';

export interface CRunResult {
  stdout: string;
  stderr: string;
  /** null = no exit code (trap, timeout, compile failure, runner unavailable). */
  exitCode: number | null;
  /** Non-empty means "did not compile"; warnings alone never go here. Notes follow the error they belong to. */
  compileErrors: CDiagnostic[];
  /** Compiled, with these warnings (and their notes). */
  warnings: CDiagnostic[];
  timedOut: boolean;
  trap?: CTrap;
  /** stdout or stderr hit the output cap. */
  truncated?: boolean;
  /** Set by the stub runner: the C tools are not installed in this build. UIs show the code plus a note. */
  unavailable?: boolean;
  ms: { compile: number; run: number };
}

export type CRunnerStatus = 'unavailable' | 'cold' | 'downloading' | 'ready';

export interface CRunner {
  status(): CRunnerStatus;
  /** Download and cache the toolchain. */
  prepare(onProgress?: (done: number, total: number) => void): Promise<void>;
  compileAndRun(req: CRunRequest): Promise<CRunResult>;
  dispose(): void;
}

let injected: CRunner | null = null;
let realFactory: (() => CRunner) | null = null;
let real: CRunner | null = null;
let stub: CRunner | null = null;

/** Tests: use this runner until `setCRunner(null)`. */
export function setCRunner(r: CRunner | null) {
  injected = r;
}

/** Step E11: the real runner registers itself here (lazily constructed on first use). */
export function registerCRunnerFactory(f: (() => CRunner) | null) {
  real?.dispose();
  real = null;
  realFactory = f;
}

/** The e2e suites set `window.__INKLING_C_RUNNER__` (Playwright `addInitScript`) so no toolchain is ever downloaded. */
declare global {
  var __INKLING_C_RUNNER__: CRunner | undefined;
}

/** The runner in use: an injected one (tests, e2e), else the real one if registered, else the stub. */
export function getCRunner(): CRunner {
  if (injected) return injected;
  const e2e = (globalThis as { __INKLING_C_RUNNER__?: CRunner }).__INKLING_C_RUNNER__;
  if (e2e) return e2e;
  if (realFactory) return (real ??= realFactory());
  return (stub ??= createStubRunner());
}
