// "Run this program for a predict-output question", whatever the track (E7). JavaScript runs in the sandbox as before.
// C and C++ run through the runner registry; when no runner can run them (no toolchain in this build, a failed
// download, a run that timed out or trapped) the output the content build recorded (`Question.expectedOutput`) stands in,
// and when there is none the question says it cannot be graded here. A program that does not compile blocks the answer and
// shows its diagnostics: the code is read-only, so the learner could not fix it anyway. Python behaves the same way, with an
// uncaught exception in the place of a compile error: the traceback is shown and the answer is blocked. Rust has no runner in
// the browser: the output the build recorded (rustc, natively) is the answer, and a question without one is blocked.
import type { Language } from '../types';
import { hasRuntime, isPython, isReact, isRust } from '../types';
import { runCode, type RunResult } from './sandbox';
import { runnerFor, runNative, runPython } from './registry';
import { UNAVAILABLE_MESSAGE } from './cSupport';
import { PY_UNAVAILABLE_MESSAGE } from './pySupport';
import { runReactSnippet } from './react';

export interface PredictRun {
  /** What to show as the real output. */
  result: RunResult;
  /** The text the prediction is graded against; null when `blocked`. */
  actual: string | null;
  /** `run`: a real run here. `recorded`: the build's recorded output (no runner could run it). */
  source: 'run' | 'recorded';
  /** Why the answer cannot be submitted (does not compile, or no way to get the output), else undefined. */
  blocked?: string;
}

export interface PredictOptions {
  /** Repo files for a JS driver that imports them. */
  modules?: Record<string, string>;
  /** The output the content build recorded for this program (`Question.expectedOutput`). */
  expected?: string;
  /** The toolchain is being downloaded (progress), for the UI. */
  onProgress?: (done: number, total: number) => void;
}

const lines = (text: string): RunResult['lines'] => (text === '' ? [] : text.replace(/\n$/, '').split('\n').map((t) => ({ level: 'log' as const, text: t })));

/** The recorded output shown like a run's output. */
export const recordedResult = (expected: string): RunResult => ({ lines: lines(expected), output: expected, status: 'ok', ms: 0 });

const recorded = (opts: PredictOptions, why: string): PredictRun =>
  opts.expected !== undefined
    ? { result: recordedResult(opts.expected), actual: opts.expected, source: 'recorded' }
    : { result: { lines: [{ level: 'info', text: why }], output: '', status: 'error', ms: 0 }, actual: null, source: 'recorded', blocked: `${why} This question can't be checked without a run, so try it on a build that has the C tools.` };

/** Run `code` for the track's predict_output grading. Never rejects. */
export async function runForTrack(lang: Language, code: string, opts: PredictOptions = {}): Promise<PredictRun> {
  if (isPython(lang)) return runForPython(code, opts);
  if (isReact(lang)) {
    // React: the component is rendered in a hidden sandbox frame; the console.log lines it printed by the time it went quiet are the output.
    const result = await runReactSnippet(code);
    if (result.status !== 'ok')
      return { result, actual: null, source: 'run', blocked: result.status === 'timeout' ? 'The component stopped responding, so there is no output to predict.' : 'This component throws an error, so there is no complete output to predict. The error is shown below.' };
    return { result, actual: result.output, source: 'run' };
  }
  if (isRust(lang)) return recordedRust(opts);
  if (!hasRuntime(lang)) {
    const result = await runCode(code, opts.modules ? { modules: opts.modules } : {});
    // A stopped run may have printed nothing or only some lines, so it can't grade a prediction. An uncaught error still can: some questions predict it.
    if (result.status === 'timeout') return { result, actual: null, source: 'run', blocked: 'The code ran out of time here, so your answer was not checked. Try again.' };
    return { result, actual: result.output, source: 'run' };
  }
  const runner = runnerFor(lang);
  if (!runner || runner.status() === 'unavailable') return recorded(opts, UNAVAILABLE_MESSAGE);
  if (runner.status() === 'cold') {
    try {
      await runner.prepare(opts.onProgress);
    } catch (e) {
      return recorded(opts, `The C tools could not be downloaded (${e instanceof Error ? e.message : String(e)}).`);
    }
  }
  const { raw, result } = await runNative(lang, code);
  if (raw.unavailable) return recorded(opts, UNAVAILABLE_MESSAGE);
  if (raw.compileErrors.length) return { result, actual: null, source: 'run', blocked: 'This program does not compile, so there is no output to predict. The compiler messages are shown below.' };
  if (raw.timedOut || raw.trap) return recorded(opts, raw.timedOut ? 'The program ran out of time here.' : `The program crashed here (WebAssembly trap: ${raw.trap}).`);
  return { result, actual: result.output, source: 'run' };
}

/** Rust never runs in the browser: the content build compiled and ran this exact program (rustc, natively) and recorded what it printed. */
export const RUST_RECORDED_NOTE = 'Rust does not run in your browser: this is what the program printed when rustc compiled and ran it for the lesson.';
function recordedRust(opts: PredictOptions): PredictRun {
  if (opts.expected !== undefined) return { result: recordedResult(opts.expected), actual: opts.expected, source: 'recorded' };
  const why = 'No run of this program was recorded when the lesson was built.';
  return { result: { lines: [{ level: 'info', text: why }], output: '', status: 'error', ms: 0 }, actual: null, source: 'recorded', blocked: `${why} This question can't be checked here.` };
}

const NO_PY_RUN = 'This question can\'t be checked without a run, so try it on a build that has the Python runtime.';

const recordedPy = (opts: PredictOptions, why: string): PredictRun =>
  opts.expected !== undefined
    ? { result: recordedResult(opts.expected), actual: opts.expected, source: 'recorded' }
    : { result: { lines: [{ level: 'info', text: why }], output: '', status: 'error', ms: 0 }, actual: null, source: 'recorded', blocked: `${why} ${NO_PY_RUN}` };

async function runForPython(code: string, opts: PredictOptions): Promise<PredictRun> {
  const runner = runnerFor('py');
  if (!runner || runner.status() === 'unavailable') return recordedPy(opts, PY_UNAVAILABLE_MESSAGE);
  if (runner.status() === 'cold') {
    try {
      await runner.prepare(opts.onProgress);
    } catch (e) {
      return recordedPy(opts, `Python could not be downloaded (${e instanceof Error ? e.message : String(e)}).`);
    }
  }
  const { raw, result } = await runPython(code);
  if (raw.unavailable) return recordedPy(opts, PY_UNAVAILABLE_MESSAGE);
  if (raw.timedOut) return recordedPy(opts, 'The program ran out of time here.');
  if (raw.crashed) return recordedPy(opts, `The Python runtime stopped here (${raw.crashed.split('\n')[0]}).`);
  if (raw.error) return { result, actual: null, source: 'run', blocked: `This program stops with ${raw.error.type}, so there is no complete output to predict. The traceback is shown below.` };
  return { result, actual: result.output, source: 'run' };
}
