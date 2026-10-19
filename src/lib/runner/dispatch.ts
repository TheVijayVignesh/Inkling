// "Run this program for a predict-output question", whatever the track (E7). JavaScript runs in the sandbox as before.
// C and C++ run through the runner registry; when no runner can run them (no toolchain in this build, a failed
// download, a run that timed out or trapped) the output the content build recorded (`Question.expectedOutput`) stands in,
// and when there is none the question says it cannot be graded here. A program that does not compile blocks the answer and
// shows its diagnostics: the code is read-only, so the learner could not fix it anyway.
import type { Language } from '../types';
import { isNative } from '../types';
import { runCode, type RunResult } from './sandbox';
import { runnerFor, runNative } from './registry';
import { UNAVAILABLE_MESSAGE } from './cSupport';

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
  if (!isNative(lang)) {
    const result = await runCode(code, opts.modules ? { modules: opts.modules } : {});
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
