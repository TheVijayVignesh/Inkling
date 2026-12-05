// What the Rust run UI shows, as plain data (pure, unit-tested in tests/unit/rust-output.test.ts). Rust never runs in the browser:
// the content build compiled and ran the exact code shown with the pinned rustc and recorded the result (a lesson's `BuildRun`, a
// repo's `RecordedRun`). This turns that record into a state, a headline, the compiler's text (each ` --> file:line:col` line knows
// its position, so the UI can jump there), stdout, stderr (a panic's `panicked at file:line:col` likewise), the exit code, and the
// error codes rustc named (each links to its page in the Rust error index). `RustRunOutput.svelte` only renders this.
import type { BuildRun, RecordedRun } from '../types';

export type RustState = 'ok' | 'exit' | 'panic' | 'compile-error';

export interface RustLine {
  text: string;
  /** Set for a line that points into a file (`--> src/main.rs:4:16`, `panicked at main.rs:5:21:`): the UI makes it a button. */
  file?: string;
  line?: number;
}

export interface RustView {
  state: RustState;
  /** One sentence for the state; the colour is never the only signal. */
  headline: string;
  /** What rustc (or cargo) printed while compiling, line by line. */
  compiler: RustLine[];
  stdout: string;
  stderr: RustLine[];
  /** "Exited with code 0." (null when it did not compile). */
  exitText: string | null;
  /** Error codes in the order rustc reported them, without repeats (`E0382`). */
  codes: string[];
  notes: string[];
  /** A repo run: the command it records (`cargo test`) and the input it was given. */
  command?: string;
  stdin?: string;
}

/** The Rust error index page for a code (`E0382` → https://doc.rust-lang.org/error_codes/E0382.html). */
export const errorCodeUrl = (code: string) => `https://doc.rust-lang.org/error_codes/${code}.html`;

const ARROW = /^\s*-->\s+([^\s:][^:]*):(\d+):\d+/;
const PANIC = /panicked at ([^\s:][^:]*):(\d+):\d+:?/;

/** Text as lines; a line that points into a file carries its file and line. */
export function rustLines(text: string | undefined): RustLine[] {
  const t = (text ?? '').replace(/\n+$/, '');
  if (t === '') return [];
  return t.split('\n').map((l) => {
    const m = ARROW.exec(l) ?? PANIC.exec(l);
    return m ? { text: l, file: m[1], line: Number(m[2]) } : { text: l };
  });
}

/** The panic of a run's stderr: the message's first line and where it happened. */
export function panicOf(stderr: string | undefined): { message: string; file: string; line: number } | null {
  const m = /panicked at ([^\s:][^:]*):(\d+):\d+:\n([^\n]*)/.exec(stderr ?? '');
  return m ? { file: m[1], line: Number(m[2]), message: m[3] } : null;
}

type Recorded = Pick<BuildRun, 'exit' | 'stdout' | 'stderr' | 'compiler' | 'diagnostics'> & { std?: string; toolchain?: string; command?: string; stdin?: string };

const plural = (n: number, w: string) => `${n} ${w}${n === 1 ? '' : 's'}`;
const fileOf = (f: string | undefined, entry: string) => (f && f !== entry ? ` of ${f}` : '');

/** The view of a recorded run (a lesson's `BuildRun` or a repo's `RecordedRun`). */
export function rustView(run: Recorded, opts: { entry?: string } = {}): RustView {
  const entry = opts.entry ?? 'main.rs';
  const diags = run.diagnostics ?? [];
  const errors = diags.filter((d) => d.severity === 'error');
  const warnings = diags.filter((d) => d.severity === 'warning');
  const codes = [...new Set(diags.map((d) => d.code).filter((c): c is string => !!c))];
  const label = run.toolchain ?? run.std ?? 'rustc';
  const notes = [`Recorded when this was built (${label}). Rust does not run in your browser, so this is the real result for exactly this code.`];
  const base = {
    compiler: rustLines(run.compiler),
    stdout: run.stdout ?? '',
    stderr: rustLines(run.stderr),
    codes,
    notes,
    ...(run.command ? { command: run.command } : {}),
    ...(run.stdin ? { stdin: run.stdin } : {}),
  };
  if (run.exit === null) {
    const first = errors[0] as (typeof errors)[number] & { file?: string };
    const where = first ? ` on line ${first.line}${fileOf(first.file, entry)}` : '';
    const what = errors.length ? `rustc reports ${plural(errors.length, 'error')}${first?.code ? ` (first: ${first.code})` : ''}${where}` : 'the build failed';
    return { ...base, state: 'compile-error', headline: `It does not compile: ${what}.`, exitText: null };
  }
  const warned = warnings.length ? ` (with ${plural(warnings.length, 'warning')})` : '';
  const panic = run.exit === 101 ? panicOf(run.stderr) : null;
  if (panic && !/^test result: FAILED/m.test(run.stdout ?? ''))
    return { ...base, state: 'panic', headline: `It compiled${warned}, then panicked on line ${panic.line}${fileOf(panic.file, entry)}: ${panic.message}`, exitText: 'Exited with code 101.' };
  const tests = /^test result: (ok|FAILED)\. (\d+) passed; (\d+) failed/m.exec(run.stdout ?? '');
  if (tests && run.exit !== 0) return { ...base, state: 'exit', headline: `The tests ran: ${tests[3]} failed, ${tests[2]} passed${warned}.`, exitText: `Exited with code ${run.exit}.` };
  if (run.exit !== 0) return { ...base, state: 'exit', headline: `It compiled${warned} and exited with code ${run.exit}.`, exitText: `Exited with code ${run.exit}.` };
  if (tests) return { ...base, state: 'ok', headline: `The tests ran and passed${warned}.`, exitText: 'Exited with code 0.' };
  return { ...base, state: 'ok', headline: `It compiled${warned} and ran to the end.`, exitText: 'Exited with code 0.' };
}

/** A repo's recorded run as a view (the file paths are the crate's: `src/main.rs`). */
export const recordedRunView = (r: RecordedRun) => rustView(r, { entry: 'src/main.rs' });
