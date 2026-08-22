// Deterministic graders (spec §5.1; scoring rules agreed in M4, docs/DECISIONS.md).
// Pure functions: predict_output receives the sandbox's actual output rather than running code here.
import type {
  AnswerFor,
  ClickFunctionKey,
  ClickLineKey,
  FillBlankKey,
  McqKey,
  MultiSelectKey,
  OrderedTraceKey,
  Question,
  Repo,
  ShortAnswerKey,
  SpotErrorKey,
  TraceStep,
} from '../types';

export interface Grade {
  score: number; // 0..1
  correct: boolean; // score === 1
  feedback: string;
}

const grade = (score: number, feedback: string): Grade => ({ score, correct: score === 1, feedback });

export const NEAR_LINES = 3;

export function gradeMcq(key: McqKey, choice: number): Grade {
  return choice === key.correct ? grade(1, 'Correct.') : grade(0, 'Not quite.');
}

/** Every right choice must be picked. Partial: (right picks − wrong picks) / number of right choices, floored at 0. */
export function gradeMultiSelect(key: MultiSelectKey, picks: number[]): Grade {
  const chosen = new Set(picks);
  const right = new Set(key.correct);
  const hits = [...chosen].filter((c) => right.has(c)).length;
  const wrong = chosen.size - hits;
  if (hits === right.size && wrong === 0) return grade(1, 'Correct: exactly the right choices.');
  const score = Math.max(0, (hits - wrong) / right.size);
  const parts = [hits < right.size ? 'you missed at least one right choice' : '', wrong ? `${wrong} choice${wrong > 1 ? 's are' : ' is'} wrong` : '']
    .filter(Boolean)
    .join(', and ');
  return grade(Math.round(score * 100) / 100, `Not all right: ${parts}.`);
}

/** Curly quotes and the Unicode minus typed as their plain forms. */
const plain = (s: string) => s.replace(/[\u2018\u2019\u201b\u2032]/g, "'").replace(/[\u201c\u201d\u2033]/g, '"').replace(/\u2212/g, '-');
/** Strips one layer of matching quotes or backticks around the whole answer. */
const unquote = (s: string) => (/^(["'`]).*\1$/s.test(s) && s.length >= 2 ? s.slice(1, -1).trim() : s);

/**
 * How short answers are compared (agreed 2026-10-13: punctuation, spacing or case that doesn't change the meaning
 * never costs a mark). exact (code values): case-sensitive; whitespace runs and line breaks collapse, a space after
 * a comma is optional, curly quotes count as straight ones, one layer of wrapping quotes is ignored. text: also
 * case-insensitive and a trailing . ! or ? is ignored.
 */
export function normalizeAnswer(s: string, mode: 'exact' | 'text'): string {
  let a = unquote(plain(s).trim().replace(/\s+/g, ' ')).replace(/\s*,\s*/g, ',');
  if (mode === 'text') a = a.toLowerCase().replace(/\s*[.!?]+$/, '');
  return a;
}

/** A number as typed: a Unicode minus, thousands separators, a currency sign or a trailing unit word are allowed. */
export function parseNumberAnswer(s: string): number {
  const a = plain(s).trim().replace(/^[$€£]\s*/, '').replace(/_/g, '');
  const m = /^([-+]?(?:\d{1,3}(?:,\d{3})+|\d*)(?:\.\d+)?(?:e[-+]?\d+)?)\s*(?:[a-z%]+\.?)?$/i.exec(a);
  if (!m || !/\d/.test(m[1])) return NaN;
  return Number(m[1].replace(/,/g, ''));
}

/** Short answers (a value, a name, a short phrase). Never fuzzy beyond the declared match mode. */
export function gradeShortAnswer(key: ShortAnswerKey, answer: string): Grade {
  let ok: boolean;
  if (key.match === 'number') {
    const n = parseNumberAnswer(answer);
    ok = key.accept.some((x) => parseNumberAnswer(x) === n);
  } else {
    const mode = key.match;
    const a = normalizeAnswer(answer, mode);
    ok = key.accept.some((x) => normalizeAnswer(x, mode) === a);
  }
  return ok ? grade(1, 'Correct.') : grade(0, 'Not that value.');
}

export function gradeFillBlank(key: FillBlankKey, answers: string[]): Grade {
  const results = key.blanks.map((accepted, i) => accepted.some((x) => normalizeAnswer(x, 'exact') === normalizeAnswer(answers[i] ?? '', 'exact')));
  const wrong = results.flatMap((ok, i) => (ok ? [] : [i + 1]));
  return wrong.length === 0
    ? grade(1, 'Correct.')
    : grade(0, `Blank${wrong.length > 1 ? 's' : ''} ${wrong.join(', ')} ${wrong.length > 1 ? 'are' : 'is'} not right yet.`);
}

export function gradeSpotError(key: SpotErrorKey, line: number): Grade {
  return key.lines.includes(line) ? grade(1, 'Correct, that line causes it.') : grade(0, `Line ${line} is not the cause.`);
}

/**
 * Line endings normalized; spacing within a line, blank lines and curly quotes don't matter. Line order and the
 * characters themselves still do.
 */
export function normalizeOutput(text: string): string {
  return plain(text)
    .replace(/\r\n?/g, '\n')
    .split('\n')
    .map((l) => l.trim().replace(/[ \t]+/g, ' '))
    .filter((l) => l !== '')
    .join('\n');
}

export function gradePredictOutput(prediction: string, actualOutput: string): Grade {
  return normalizeOutput(prediction) === normalizeOutput(actualOutput)
    ? grade(1, 'Your prediction matches the real output.')
    : grade(0, 'The real output is different.');
}

export function gradeClickLine(key: ClickLineKey, at: { file: string; line: number }): Grade {
  if (at.file !== key.file) return grade(0, 'Wrong file.');
  const [a, b] = key.range;
  if (at.line >= a && at.line <= b) return grade(1, 'Correct line.');
  const distance = at.line < a ? a - at.line : at.line - b;
  // Partial credit, but the feedback does not say how close: that would give the answer away.
  return distance <= NEAR_LINES ? grade(0.5, 'Close, but not that line.') : grade(0, 'Not that line.');
}

export function gradeClickFunction(key: ClickFunctionKey, at: { file: string; name: string }, repo: Repo): Grade {
  if (at.file === key.file && at.name === key.name) return grade(1, 'Correct function.');
  if (at.file !== key.file) return grade(0, 'Wrong file.');
  const symbols = repo.symbolIndex.files[key.file]?.symbols ?? [];
  const parentOf = (name: string) => symbols.find((s) => s.name === name)?.parent;
  // Does not say which way (inside/outside), so the feedback is not a map to the answer.
  if (parentOf(key.name) === at.name || parentOf(at.name) === key.name)
    return grade(0.5, `Close: ${at.name} is nested with the answer, but it is not the answer.`);
  return grade(0.25, 'Right file, wrong function.');
}

const stepEq = (gold: TraceStep, got: TraceStep) => gold.file === got.file && (gold.name === undefined || gold.name === got.name);

/** Levenshtein distance over steps (insert, delete, substitute all cost 1). */
export function traceDistance(gold: TraceStep[], got: TraceStep[]): number {
  let prev = Array.from({ length: got.length + 1 }, (_, j) => j);
  for (let i = 1; i <= gold.length; i++) {
    const cur = [i];
    for (let j = 1; j <= got.length; j++)
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (stepEq(gold[i - 1], got[j - 1]) ? 0 : 1));
    prev = cur;
  }
  return prev[got.length];
}

export function gradeOrderedTrace(key: OrderedTraceKey, steps: TraceStep[]): Grade {
  const d = traceDistance(key.steps, steps);
  const score = Math.max(0, 1 - d / Math.max(key.steps.length, steps.length, 1));
  return d === 0
    ? grade(1, 'Correct path.')
    : grade(Math.round(score * 100) / 100, `${d} step${d === 1 ? '' : 's'} off the path (added, missing or out of order).`);
}

export interface GradeContext {
  repo?: Repo; // click_function needs the symbol index
  actualOutput?: string; // predict_output needs the sandbox run
}

/** Grade any deterministic question. Throws for free_text (LLM-graded, M7) or missing context. */
export function gradeAnswer<T extends Question['type']>(q: Question & { type: T }, answer: AnswerFor[T], ctx: GradeContext = {}): Grade {
  const a = answer as never;
  switch (q.type) {
    case 'mcq':
      return gradeMcq(q.answerKey as McqKey, a);
    case 'multi_select':
      return gradeMultiSelect(q.answerKey as MultiSelectKey, a);
    case 'short_answer':
      return gradeShortAnswer(q.answerKey as ShortAnswerKey, a);
    case 'fill_blank':
      return gradeFillBlank(q.answerKey as FillBlankKey, a);
    case 'spot_error':
      return gradeSpotError(q.answerKey as SpotErrorKey, a);
    case 'predict_output':
      if (ctx.actualOutput === undefined) throw new Error('predict_output needs the actual output');
      return gradePredictOutput(a, ctx.actualOutput);
    case 'click_line':
      return gradeClickLine(q.answerKey as ClickLineKey, a);
    case 'click_function':
      if (!ctx.repo) throw new Error('click_function needs the repo');
      return gradeClickFunction(q.answerKey as ClickFunctionKey, a, ctx.repo);
    case 'ordered_trace':
      return gradeOrderedTrace(q.answerKey as OrderedTraceKey, a);
    default:
      throw new Error(`${q.type} is not graded deterministically`);
  }
}

/** The question's code, for types that show code: a fenced block in the prompt, else the lesson snippet. */
export function questionCode(q: Question, lessonSnippet?: string): string | undefined {
  const m = /```[a-z]*\n([\s\S]*?)```/.exec(q.prompt);
  return m ? m[1].replace(/\n$/, '') : lessonSnippet;
}

/** Prompt text without its fenced code block. */
export function promptText(q: Question): string {
  return q.prompt.replace(/```[a-z]*\n[\s\S]*?```/, '').trim();
}
