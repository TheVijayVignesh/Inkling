import type { Language } from '../../shared/tracks.ts';
export * from '../../shared/tracks.ts';

export type Stage = 1 | 2 | 3 | 4;
export type LineRange = [start: number, end: number]; // 1-based, inclusive

export interface Concept {
  id: string;
  language: Language;
  title: string;
  prerequisites: string[]; // concept ids
  stage: Stage;
  /** (+) Chapter within the stage (`ContentPack.chapters`), M10. */
  chapter?: number;
  /** (+) Concepts this one builds on without being locked by them (Chapter 0 basics), M10. */
  buildsOn?: string[];
}

/** (+) A chapter of a stage: a short run of concepts ending in a checkpoint (M10). */
export interface Chapter {
  stage: Stage;
  n: number;
  title: string;
  blurb: string;
  /** (+) Chapters of another track to do first, suggested and never locking: chapters 0 to `upTo` of `language`. */
  needs?: { language: Language; upTo: number };
}

/** (+) One recorded step of a JavaScript run (M10): the line about to run, visible variables, output so far. */
export interface RunStep {
  line: number;
  /** [name, value as the console prints it; objects carry an identity tag like "#1"]; innermost scope first. */
  vars: [string, string][];
  /** Number of output lines printed before this step. */
  out: number;
}
export interface JsTrace {
  steps: RunStep[];
  output: string[];
  /** The run had more steps than were recorded. */
  truncated?: boolean;
}

/**
 * (+) What the content build saw when it compiled and ran a C or C++ example on the WebAssembly clang (E8): the standard,
 * the exit code (null: did not compile, trapped or timed out), the stdout, and the compile diagnostics (kept when the
 * example does not compile on purpose). Lets the lesson show the expected result while the runner is unavailable.
 */
export interface BuildRun {
  /** The language standard (`c17`, `c++23`); for Python the runtime (`python3.14`); for Rust the toolchain (`rustc 1.97.1 (edition 2024)`). */
  std: string;
  exit: number | null;
  stdout?: string;
  /** Python: the traceback (or other stderr) of the recorded run. Rust: the panic message (or other stderr). */
  stderr?: string;
  /** `code`: Rust's error code (`E0382`), when the diagnostic has one. */
  diagnostics?: { line: number; col: number; severity: 'error' | 'warning' | 'note'; message: string; code?: string }[];
  /** (+) Rust: what the compiler printed, exactly as rustc rendered it (source excerpts, carets, help), when it printed anything. */
  compiler?: string;
}

/** (+) Lesson steps (M10): guess first, explain, watch it run, watch out, recap. */
export type LessonStep =
  | { kind: 'guess'; prompt: string; code?: string; choices: string[]; correct: number; reveal: string }
  | { kind: 'explain'; title: string; text: string; code?: string; /** (+) Other files the Svelte example imports. */ files?: Record<string, string>; run?: BuildRun; /** (+) C and C++: the input the example reads; the Run UI shows a stdin box starting with it. */ stdin?: string }
  | { kind: 'watch'; text: string; code?: string; trace?: JsTrace; run?: BuildRun; stdin?: string }
  | { kind: 'gotcha'; text: string; code?: string; run?: BuildRun; stdin?: string }
  | { kind: 'recap'; points: string[] }
  /** (+) A primer's self-check question: answered like a guess, never scored. */
  | { kind: 'selfcheck'; prompt: string; code?: string; choices: string[]; correct: number; reveal: string };
export const STEP_KINDS: readonly LessonStep['kind'][] = ['guess', 'explain', 'watch', 'gotcha', 'recap', 'selfcheck'];

/** (+) A track's primer (reading before lesson 1): explain pages, then self-checks, then a recap. Never scored. */
export interface Primer {
  id: string;
  title: string;
  blurb: string;
  minutes: number;
  steps: LessonStep[];
  sources?: { title: string; url: string }[];
}

export interface Lesson {
  id: string;
  conceptId: string;
  mentalModel: string;
  snippet: string;
  gotcha: string;
  questionIds: string[];
  /** (+) The lesson as steps (M10); older lessons without steps show mental model, snippet and gotcha. */
  steps?: LessonStep[];
  /** (+) Further reading from reputable references (MDN, javascript.info, svelte.dev, postgresql.org), M10. */
  sources?: { title: string; url: string }[];
  /** (+) C and C++: the build's run of `snippet` (E8). */
  run?: BuildRun;
  /** (+) C and C++: the input the snippet reads (the Run UI shows a stdin box starting with it). */
  stdin?: string;
}

export type QuestionType =
  | 'mcq'
  | 'multi_select'
  | 'short_answer'
  | 'predict_output'
  | 'fill_blank'
  | 'spot_error'
  | 'click_line'
  | 'click_function'
  | 'ordered_trace'
  | 'free_text';

export const QUESTION_TYPES: readonly QuestionType[] = [
  'mcq',
  'multi_select',
  'short_answer',
  'predict_output',
  'fill_blank',
  'spot_error',
  'click_line',
  'click_function',
  'ordered_trace',
  'free_text',
];

export interface RubricItem {
  id: string;
  point: string;
  weight: number;
}
export type Rubric = RubricItem[];

export interface CodeRef {
  repoId: string;
  file: string;
  range?: LineRange;
}

// Answer keys per question type.
export interface McqKey {
  correct: number; // index into choices
}
export interface MultiSelectKey {
  correct: number[]; // every right choice; the learner must find all of them
}
export interface ShortAnswerKey {
  accept: string[]; // accepted answers
  /** exact: trimmed, case-sensitive (code). text: also case/space-insensitive. number: compared as numbers. */
  match: 'exact' | 'text' | 'number';
}
export interface FillBlankKey {
  blanks: string[][]; // accepted strings per blank; the prompt marks blanks with ___ (3+ underscores)
}
export interface SpotErrorKey {
  lines: number[]; // 1-based lines in the question's code (codeRef, else the lesson snippet)
}
export type PredictOutputKey = null; // the real sandbox run is the key
export interface ClickLineKey {
  file: string;
  range: LineRange;
}
export interface ClickFunctionKey {
  file: string;
  name: string;
}
export interface TraceStep {
  file: string;
  name?: string; // omitted: any location in the file matches
}
export interface OrderedTraceKey {
  steps: TraceStep[];
}

/** What a learner submits, per question type. */
export type AnswerFor = {
  mcq: number;
  multi_select: number[];
  short_answer: string;
  fill_blank: string[];
  spot_error: number;
  predict_output: string;
  click_line: { file: string; line: number };
  click_function: { file: string; name: string };
  ordered_trace: TraceStep[];
  free_text: string;
};

export interface Question {
  id: string;
  conceptIds: string[];
  stage: Stage;
  type: QuestionType;
  prompt: string;
  codeRef?: CodeRef;
  choices?: string[];
  answerKey: unknown; // shape depends on type; defined per grader in M4
  /**
   * (+) C and C++ predict_output: the output the build's real run produced (copied from `src/keys.json` at publish, E9).
   * The browser grades against a fresh run when a runner exists; this is the fallback when none does. `answerKey` stays null.
   */
  expectedOutput?: string;
  rubric?: Rubric;
  hints: string[]; // pre-written, progressively revealing
  difficulty: 1 | 2 | 3 | 4 | 5;
  /** (+) free_text: which grading task (prompt, schema, context builder) grades it (M7). */
  task?: FreeTextTask;
  /** (+) free_text: extra code the grader sees, e.g. the functions on a data-flow path (M7). */
  graderContext?: CodeSpan[];
}

/** (+) The free-text grading tasks (M7). */
export type FreeTextTask = 'explain-function' | 'explain-file' | 'codebase-summary' | 'data-flow';
export const FREE_TEXT_TASKS: readonly FreeTextTask[] = ['explain-function', 'explain-file', 'codebase-summary', 'data-flow'];

/** (+) A piece of a repo given to a grader: a named symbol, a line range, or (neither) the whole file. */
export interface CodeSpan {
  file: string;
  name?: string;
  range?: LineRange;
}

/**
 * (+) table, view, cte, trigger, column: SQL objects, also inside SQL strings in JS/TS (M9).
 * (+) struct, enum, typedef, macro (C and C++), namespace, template (C++): struct/union/enum tags, `typedef` names,
 * `#define` names. Classes and methods reuse `class` and `method`; members stay `variable` with a `parent`.
 * (+) trait (Rust): a `trait` item; Rust reuses struct, enum, typedef, macro (`macro_rules!`), namespace (inline `mod`) and method.
 */
export type SymbolKind =
  | 'function' | 'class' | 'method' | 'variable' | 'component' | 'table' | 'view' | 'cte' | 'trigger' | 'column'
  | 'struct' | 'enum' | 'typedef' | 'macro' | 'namespace' | 'template' | 'trait';

export interface FileSymbols {
  symbols: {
    name: string;
    kind: SymbolKind;
    range: LineRange;
    exported: boolean;
    parent?: string;
  }[];
  imports: { source: string; names: string[]; resolvedFile?: string }[];
  refs: { name: string; line: number; col: number }[];
}

export interface SymbolIndex {
  files: Record<string, FileSymbols>;
  defs: Record<string, { file: string; range: LineRange }[]>;
}

export interface Repo {
  id: string;
  language: Language;
  sizeTier: 'file' | 'small' | 'medium';
  files: Record<string, string>;
  symbolIndex: SymbolIndex; // precomputed at ingestion
  summaryRubric?: Rubric;
  /** (+) SQL: repo files the console runs, in order, to build its database (schema, seed, routines) (M9). */
  setup?: string[];
  /** (+) specifiers the console can load from content/<language>/vendor/<id>.json: npm packages and Node stand-ins (M9). */
  packages?: string[];
  /** (+) TypeScript files as plain JavaScript, for the console only; the editor shows `files` (M9). */
  transpiled?: Record<string, string>;
  /** (+) C and C++: how the console builds the repo (E6). */
  build?: RepoBuild;
  /** (+) Python: how the console runs the repo (the analogue of `build`): the entry script, run as `__main__`, and its `sys.argv[1:]`. */
  run?: RepoRun;
  /** (+) Rust: the runs the content build made of the repo (cargo, natively), which the Study's console shows. At least one. */
  recorded?: RecordedRun[];
}

/**
 * (+) Rust repos: one run the content build made with cargo (offline, the pinned toolchain) and what it saw. Rust does not run in
 * the browser, so the console shows these for the repo exactly as published.
 */
export interface RecordedRun {
  /** The command as a learner would type it in the crate's directory: `cargo run`, `cargo test`, `cargo run -- --limit 3`. */
  command: string;
  /** The toolchain, `rustc 1.97.1 (edition 2024)`. */
  toolchain: string;
  /** The exit code (101: a panic or a failing test; null: did not compile). */
  exit: number | null;
  stdin?: string;
  stdout?: string;
  stderr?: string;
  /** What the compiler printed (rendered by rustc), when it printed anything. */
  compiler?: string;
  diagnostics?: { file: string; line: number; col: number; severity: 'error' | 'warning'; message: string; code?: string }[];
}

/** (+) Python repos: what "Run" executes. */
export interface RepoRun {
  /** The script to run as `__main__`, a `.py` file in the repo's files. */
  entry: string;
  /** `sys.argv[1:]`. */
  args?: string[];
}

/** (+) C and C++ repos: what "Build and run" compiles. */
export interface RepoBuild {
  /** Translation units to compile (the source files with `main` and the ones they need), as repo paths. Default: main.c / main.cpp. */
  entries: string[];
  /** The language standard (`c17`, `c++20`, …); default is the track's. */
  std?: string;
  /** Macros for `-D`: `NAME` or `NAME=value`. */
  defines?: string[];
  /** Repo files (data) the program may open, copied next to it. Default: none. */
  library?: string[];
}

/** (+) A Stage 2–3 repo's briefing, shown before its first exercise (scope C). */
export interface RepoBriefing {
  /** What the code does: the app's purpose and main flow, in plain words. */
  about: string;
  /** Every code file, one line on its job. */
  files: { path: string; role: string }[];
  /** Concept ids of the Stage 1 lessons the repo builds on. */
  lessons: string[];
  /** The ideas and traps the exercises are about, never their answers. */
  lookFor: string[];
}

export interface Issue {
  id: string;
  repoId: string;
  text: string;
  goldFiles: string[];
  goldFunctions: { file: string; name: string }[];
  goldRanges: { file: string; range: LineRange }[];
  rootCauseRubric: Rubric;
  fixRubric: Rubric;
  referenceDiff: string; // from the merged PR
  /** (+) Boss name shown on cards and the fight screen. */
  title: string;
  /** (+) Progressive hints; each one lowers the rank. */
  hints: string[];
  /** (+) Data-flow objective: what to trace, and the gold path in run order. */
  tracePrompt: string;
  goldTrace: TraceStep[];
  /** (+) Regression-test objective rubric (graded in M7). */
  regressionRubric: Rubric;
  /** (+) Boss artwork id (src/lib/boss/art); generic art when missing. */
  art?: string;
  /** (+) The file the fight opens on; without it, the language's entry rule picks (src/lib/ide/entry.ts). Never a gold file. */
  entry?: string;
  /** (+) Extra code each written objective's grader sees, beyond the gold location (M7). */
  graderContext?: { rootCause?: CodeSpan[]; fix?: CodeSpan[]; regressionTest?: CodeSpan[] };
}

export interface Attempt {
  questionId: string;
  answer: unknown;
  score: number; // 0..1
  hintsUsed: number;
  timeMs: number;
  gradedBy: 'deterministic' | 'llm';
  feedback?: string;
  ts: number; // epoch ms
  /** (+) Answered in a review session for this concept's FSRS card (M5). */
  review?: { conceptId: string };
  /** (+) Rubric grade of a free-text answer (M7). Only a final grade counts toward XP and mastery. */
  llm?: import('./grading/llm/types').LlmGrading;
  /** (+) Paid AI clarifications before this attempt, in hint units (they cap the score like hints do). */
  assist?: number;
  /** (+) Answered as that local day's daily challenge (M9): the first fully correct one that day earns the bonus. */
  daily?: { day: number };
}

/** (+) Whether an attempt counts toward XP, mastery and solved status: deterministic, or a final rubric grade (M7). */
export const attemptCounts = (a: { llm?: { status: string } }) => !a.llm || a.llm.status === 'final';

/**
 * (+) Things that happen around attempts and matter to progress. 'reveal': "Show answer" was used (M5). 'clarify': an
 * AI clarification was delivered for the question (its cost counts toward the next attempt).
 */
export type ProgressEvent =
  | { kind: 'reveal'; questionId: string; ts: number }
  /** (+) The daily challenge for that local day was fixed to this question (the first one recorded counts) (M9). */
  | { kind: 'daily'; questionId: string; day: number; ts: number }
  /** (M10) A finished chapter checkpoint (`questionId` = `<track>-checkpoint-<chapter>`); no effect on XP or mastery. */
  | { kind: 'checkpoint'; questionId: string; stars: number; right: number; of: number; ts: number }
  | ({ kind: 'clarify'; questionId: string } & import('./grading/llm/types').Clarification);

/** Spec §8.4: file + line range marked as suspect, with a one-line note. Also the boss location submission (M6). */
export interface Pin {
  repoId: string;
  file: string;
  range: LineRange;
  note: string;
  ts: number; // epoch ms, creation time
}

/** A content pack for one language: everything the app loads for it. */
export interface ContentPack {
  language: Language;
  concepts: Concept[];
  lessons: Lesson[];
  questions: Question[];
  issues: Issue[];
  repoIds: string[]; // repos are loaded lazily via loadRepo()
  /** (+) Chapters of Stage 1 (M10), in order. */
  chapters?: Chapter[];
  /** (+) Reading before lesson 1, shown first in Chapter 0. */
  primer?: Primer;
  /** (+) Stage 2–3 repo briefings by repo id. */
  briefings?: Record<string, RepoBriefing>;
}
