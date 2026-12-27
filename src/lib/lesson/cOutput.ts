// What the C / C++ run UI shows, as plain data (pure, unit-tested in tests/unit/c-output.test.ts): a run result (or the
// run the content build recorded) becomes a state, a headline, the diagnostics with the editor line each one points to,
// and the streams. `CRunOutput.svelte` only renders this.
import type { CDiagnostic, CRunnerStatus, CRunResult } from '../runner/c';
import { describeTrap, formatDiagnostic, LIMITS } from '../runner/cSupport';
import type { BuildRun } from '../types';

export type NativeState = 'ok' | 'exit' | 'compile-error' | 'timeout' | 'trap' | 'unavailable';

export interface DiagView {
  severity: CDiagnostic['severity'];
  /** `file:line:col: severity: message`, as clang prints it. */
  text: string;
  file: string;
  /** The line to jump to in the code shown (the listing line for a multi-file snippet), or null when there is none. */
  line: number | null;
}

export interface NativeView {
  state: NativeState;
  /** One sentence for the state; the colour is never the only signal. */
  headline: string;
  diagnostics: DiagView[];
  stdout: string;
  stderr: string;
  /** "Exited with code 3." when the program ended with a non-zero status. */
  exitText: string | null;
  /** "WebAssembly trap: unreachable" when the program crashed: the engine's name for what the headline explains. */
  trapText?: string;
  notes: string[];
  /** From the content build, not from a run here. */
  recorded?: boolean;
}

export interface ViewOptions {
  /** Multi-file snippet: file name -> listing lines before the file (see `nativeListing`). */
  offsets?: Record<string, number>;
  /** The file bare diagnostics (no file name) belong to. */
  entry?: string;
}

const lineIn = (d: { file: string; line: number }, o: ViewOptions): number | null => {
  if (!(d.line >= 1)) return null;
  if (o.offsets) return d.file in o.offsets ? o.offsets[d.file] + d.line : null;
  return d.line;
};

const diagView = (d: CDiagnostic, o: ViewOptions): DiagView => ({ severity: d.severity, text: formatDiagnostic(d), file: d.file, line: lineIn(d, o) });

/** Compile errors first (notes follow their error), then warnings. */
export function viewOf(r: CRunResult, o: ViewOptions = {}): NativeView {
  const diagnostics = [...r.compileErrors, ...r.warnings].map((d) => diagView(d, o));
  const base = { diagnostics, stdout: r.stdout, stderr: r.stderr, notes: r.truncated ? ['Output cut at 64 KB or 1,000 lines.'] : [] as string[] };
  if (r.unavailable)
    return { ...base, state: 'unavailable', headline: 'The C tools are not installed in this build.', diagnostics: [], stdout: '', stderr: '', exitText: null };
  if (r.compileErrors.length) {
    const n = r.compileErrors.filter((d) => d.severity !== 'note').length;
    return { ...base, state: 'compile-error', headline: `It did not compile: ${n} error${n === 1 ? '' : 's'}. Nothing ran.`, stdout: '', stderr: '', exitText: null };
  }
  if (r.timedOut) return { ...base, state: 'timeout', headline: `The program was stopped after ${LIMITS.timeoutMs / 1000} seconds (time limit).`, exitText: null };
  if (r.trap) {
    const t = describeTrap(r.trap, r.stderr);
    return { ...base, state: 'trap', headline: t.headline, trapText: t.detail, exitText: null };
  }
  if (r.exitCode !== null && r.exitCode !== 0) return { ...base, state: 'exit', headline: `It ran and exited with code ${r.exitCode}.`, exitText: `Exited with code ${r.exitCode}.` };
  return { ...base, state: 'ok', headline: r.warnings.length ? `It ran, with ${r.warnings.filter((d) => d.severity === 'warning').length} warning(s).` : 'It ran and exited with code 0.', exitText: null };
}

/**
 * The run the content build recorded (`lesson.run` / `step.run`), shown when no runner can run the code here.
 * Null when the build recorded nothing.
 */
export function buildView(run: BuildRun | undefined, o: ViewOptions = {}): NativeView | null {
  if (!run) return null;
  const diagnostics: DiagView[] = (run.diagnostics ?? []).map((d) => {
    const file = o.entry ?? '';
    return { severity: d.severity, file, line: lineIn({ file, line: d.line }, o), text: `${file ? `${file}:` : ''}${d.line}${d.col ? `:${d.col}` : ''}: ${d.severity}: ${d.message}` };
  });
  const errors = diagnostics.filter((d) => d.severity === 'error').length;
  const stdout = run.stdout ?? '';
  const notes = [`Recorded when the lesson was built (${run.std}); it was not run in your browser.`];
  if (run.exit === null) {
    return { state: 'compile-error', headline: errors ? `This does not compile: ${errors} error${errors === 1 ? '' : 's'}.` : 'This did not run to the end.', diagnostics, stdout, stderr: '', exitText: null, notes, recorded: true };
  }
  const exitText = run.exit === 0 ? null : `Exited with code ${run.exit}.`;
  return { state: run.exit === 0 ? 'ok' : 'exit', headline: run.exit === 0 ? 'It ran and exited with code 0.' : `It ran and exited with code ${run.exit}.`, diagnostics, stdout, stderr: '', exitText, notes, recorded: true };
}

/** What to tell the learner about the toolchain before a run (null when it is ready). */
export function toolsNote(status: CRunnerStatus, stored = false): string | null {
  // Already saved in this browser: nothing to say (the button reads "Run", then "Starting…").
  if (stored && (status === 'cold' || status === 'downloading')) return null;
  switch (status) {
    case 'unavailable':
      return 'The C tools are not installed in this build, so this code cannot run here. Read it with the mental model above.';
    case 'cold':
      return 'The C tools download once (about 100 MB, 27 MB compressed), then run in your browser, offline.';
    case 'downloading':
      return 'Downloading the C tools…';
    default:
      return null;
  }
}
