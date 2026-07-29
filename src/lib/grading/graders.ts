// Deterministic graders (spec §5.1; scoring rules agreed in M4, docs/DECISIONS.md).
// Pure functions: predict_output receives the sandbox's actual output rather than running code here.
import type {
  AnswerFor,
  ClickFunctionKey,
  ClickLineKey,
  FillBlankKey,
  McqKey,
  OrderedTraceKey,
  Question,
  Repo,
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

export function gradeFillBlank(key: FillBlankKey, answers: string[]): Grade {
  const results = key.blanks.map((accepted, i) => accepted.includes((answers[i] ?? '').trim()));
  const wrong = results.flatMap((ok, i) => (ok ? [] : [i + 1]));
  return wrong.length === 0
    ? grade(1, 'Correct.')
    : grade(0, `Blank${wrong.length > 1 ? 's' : ''} ${wrong.join(', ')} ${wrong.length > 1 ? 'are' : 'is'} not right yet.`);
}

export function gradeSpotError(key: SpotErrorKey, line: number): Grade {
  return key.lines.includes(line) ? grade(1, 'Correct, that line causes it.') : grade(0, `Line ${line} is not the cause.`);
}

/** Line endings normalized, trailing spaces per line and trailing blank lines ignored. */
export function normalizeOutput(text: string): string {
  return text
    .replace(/\r\n?/g, '\n')
    .split('\n')
    .map((l) => l.trimEnd())
    .join('\n')
    .replace(/\n+$/, '');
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
  return distance <= NEAR_LINES ? grade(0.5, `Close: ${distance} line${distance === 1 ? '' : 's'} away.`) : grade(0, 'Not that line.');
}

export function gradeClickFunction(key: ClickFunctionKey, at: { file: string; name: string }, repo: Repo): Grade {
  if (at.file === key.file && at.name === key.name) return grade(1, 'Correct function.');
  if (at.file !== key.file) return grade(0, 'Wrong file.');
  const symbols = repo.symbolIndex.files[key.file]?.symbols ?? [];
  const parentOf = (name: string) => symbols.find((s) => s.name === name)?.parent;
  if (parentOf(key.name) === at.name) return grade(0.5, `Close: the answer is inside ${at.name}.`);
  if (parentOf(at.name) === key.name) return grade(0.5, `Close: ${at.name} is inside the answer.`);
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
