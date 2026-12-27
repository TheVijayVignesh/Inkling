// What the Python run UI shows, as plain data (pure, unit-tested in tests/unit/py-output.test.ts): a run result (or the run the
// content build recorded) becomes a state, a headline, the streams, the traceback lines (each learner frame knows its file and
// line, so the UI can jump to it), the exit code and the timing. `PyRunOutput.svelte` only renders this.
import type { PyError, PyRunResult, PyRunnerStatus } from '../runner/py';
import { framesOf, isLearnerFile, parseTraceback, PY_LIMITS, PY_UNAVAILABLE_MESSAGE } from '../runner/pySupport';
import type { BuildRun } from '../types';

export type PyState = 'ok' | 'exit' | 'exception' | 'timeout' | 'truncated' | 'crash' | 'unavailable';

export interface TraceLine {
  text: string;
  /** Set for a `File "x.py", line n` line in the learner's own files: the UI makes it a button. */
  file?: string;
  line?: number;
}

export interface PyView {
  state: PyState;
  /** One sentence for the state; the colour is never the only signal. */
  headline: string;
  stdout: string;
  stderr: string;
  /** `stderr` split into lines, the learner's frames carrying their position. */
  trace: TraceLine[];
  error?: PyError;
  /** The exit code line: "Exited with code 0." / "…1." / "…3." (null when the program did not end: timeout, crash, unavailable). */
  exitText: string | null;
  /** "Ran in 12 ms." */
  timing?: string;
  notes: string[];
  /** From the content build, not from a run here. */
  recorded?: boolean;
}

/** stderr as lines; a `File "main.py", line 3, in f` line in the learner's files carries its file and line. */
export function traceLines(stderr: string): TraceLine[] {
  const text = stderr.replace(/\n$/, '');
  if (text === '') return [];
  return text.split('\n').map((t) => {
    const f = framesOf(t)[0];
    return f && isLearnerFile(f.file) ? { text: t, file: f.file, line: f.line } : { text: t };
  });
}

const timingOf = (ms: PyRunResult['ms']) => {
  const run = Math.max(1, Math.round(ms.run));
  return `Ran in ${run} ms${ms.load >= 150 ? `, after ${(ms.load / 1000).toFixed(1)} s to start Python` : ''}.`;
};

/** `asyncio.run` needs WebAssembly stack switching (JSPI); a browser without it fails with this message, so the page says what it means. */
const NO_JSPI = /stack switching not supported/;
export const NO_JSPI_NOTE = 'This browser cannot pause Python (WebAssembly stack switching, "JSPI"), so asyncio.run() and other awaiting code cannot run here. Current Chrome, Edge and Safari can; the rest of Python works.';

const where = (e: PyError) => (e.line !== undefined ? ` on line ${e.line}${e.file && e.file !== 'main.py' ? ` of ${e.file}` : ''}` : '');

export function viewOf(r: PyRunResult): PyView {
  const notes = r.truncated ? ['Output cut at 64 KB or 1,000 lines.'] : ([] as string[]);
  if (r.error && NO_JSPI.test(r.error.message)) notes.push(NO_JSPI_NOTE);
  const base = { stdout: r.stdout, stderr: r.stderr, trace: traceLines(r.stderr), notes, error: r.error };
  if (r.unavailable) return { ...base, state: 'unavailable', headline: PY_UNAVAILABLE_MESSAGE, stdout: '', stderr: '', trace: [], exitText: null };
  if (r.timedOut) return { ...base, state: 'timeout', headline: `The program was stopped after ${PY_LIMITS.timeoutMs / 1000} seconds (time limit).`, exitText: null };
  // The runtime stops a program that prints past the limit (it cannot be asked to stop): it did not run to the end.
  if (r.truncated && r.exitCode === null && !r.crashed) return { ...base, state: 'truncated', headline: 'The program was stopped: it printed more than the output limit (64 KB or 1,000 lines).', exitText: null };
  if (r.crashed) return { ...base, state: 'crash', headline: `The Python runtime stopped: ${r.crashed.split('\n')[0]}`, exitText: null };
  const timing = timingOf(r.ms);
  if (r.error) return { ...base, state: 'exception', headline: `It stopped with ${r.error.type}${where(r.error)}.`, exitText: r.exitCode !== null ? `Exited with code ${r.exitCode}.` : null, timing };
  if (r.exitCode !== null && r.exitCode !== 0) return { ...base, state: 'exit', headline: `It ran and exited with code ${r.exitCode}.`, exitText: `Exited with code ${r.exitCode}.`, timing };
  return { ...base, state: 'ok', headline: 'It ran and exited with code 0.', exitText: 'Exited with code 0.', timing };
}

/**
 * The run the content build recorded (`lesson.run` / `step.run`), shown when no runtime can run the code here.
 * Null when the build recorded nothing.
 */
export function recordedView(run: BuildRun | undefined): PyView | null {
  if (!run) return null;
  const stdout = run.stdout ?? '';
  const stderr = run.stderr ?? '';
  const notes = [`Recorded when the lesson was built (${run.std}); it was not run in your browser.`];
  const base = { stdout, stderr, trace: traceLines(stderr), notes, recorded: true as const };
  if (run.exit === null) return { ...base, state: 'crash', headline: 'This did not run to the end.', exitText: null };
  const error = run.exit === 1 ? parseTraceback(stderr) : undefined;
  if (error) return { ...base, state: 'exception', headline: `It stopped with ${error.type}${where(error)}.`, exitText: 'Exited with code 1.', error };
  if (run.exit !== 0) return { ...base, state: 'exit', headline: `It ran and exited with code ${run.exit}.`, exitText: `Exited with code ${run.exit}.` };
  return { ...base, state: 'ok', headline: 'It ran and exited with code 0.', exitText: 'Exited with code 0.' };
}

/** What to tell the learner about the runtime before a run (null when it is ready). */
export function runtimeNote(status: PyRunnerStatus, stored = false): string | null {
  // Already saved in this browser: nothing to say (the button reads "Run", then "Starting…").
  if (stored && (status === 'cold' || status === 'downloading')) return null;
  switch (status) {
    case 'unavailable':
      return 'The Python runtime is not installed in this build, so this code cannot run here. Read it with the mental model above.';
    case 'cold':
      return 'Python downloads once (about 14 MB), then runs in your browser, offline.';
    case 'downloading':
      return 'Downloading Python…';
    default:
      return null;
  }
}
