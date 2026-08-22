import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  gradeAnswer,
  gradeClickFunction,
  gradeClickLine,
  gradeFillBlank,
  gradeMcq,
  gradeMultiSelect,
  gradeOrderedTrace,
  gradeShortAnswer,
  gradePredictOutput,
  gradeSpotError,
  normalizeOutput,
  promptText,
  questionCode,
  traceDistance,
} from '../../src/lib/grading/graders';
import { ContentError, validatePack, validateRepo } from '../../src/lib/content/validate';
import type { ContentPack, Question, Repo } from '../../src/lib/types';

const read = (p: string) => JSON.parse(readFileSync(p, 'utf8'));
const pack = validatePack(read('tests/fixtures/content/js/pack.json')) as ContentPack;
const shop = validateRepo(read('tests/fixtures/content/js/repos/sample-shop.json')) as Repo;
const q = (id: string) => pack.questions.find((x) => x.id === id)!;

describe('mcq / fill_blank / spot_error', () => {
  it('mcq is all or nothing', () => {
    expect(gradeMcq({ correct: 2 }, 2)).toMatchObject({ score: 1, correct: true });
    expect(gradeMcq({ correct: 2 }, 1)).toMatchObject({ score: 0, correct: false });
  });
  it('fill_blank accepts any listed string per blank, trimmed and case-sensitive', () => {
    const key = { blanks: [['let', 'var'], ['++']] };
    expect(gradeFillBlank(key, [' var ', '++']).score).toBe(1);
    expect(gradeFillBlank(key, ['Let', '++'])).toMatchObject({ score: 0, feedback: 'Blank 1 is not right yet.' });
    expect(gradeFillBlank(key, ['const'])).toMatchObject({ score: 0, feedback: 'Blanks 1, 2 are not right yet.' });
  });
  it('spot_error matches any key line', () => {
    expect(gradeSpotError({ lines: [1, 4] }, 4).score).toBe(1);
    expect(gradeSpotError({ lines: [1, 4] }, 2).score).toBe(0);
  });
});

describe('predict_output', () => {
  it('ignores line endings, spacing within lines, blank lines and curly quotes; keeps lines and characters', () => {
    expect(normalizeOutput('3 1  \r\n\n')).toBe('3 1');
    expect(gradePredictOutput('3 1\n', '3 1').score).toBe(1);
    expect(gradePredictOutput('3  1', '3 1').score).toBe(1);
    expect(gradePredictOutput(' 3 1', '3 1').score).toBe(1);
    expect(gradePredictOutput('a\n\nb', 'a\nb').score).toBe(1);
    expect(gradePredictOutput('\u2018x\u2019', "'x'").score).toBe(1);
    expect(gradePredictOutput('a b', 'a\nb').score).toBe(0); // line structure matters
    expect(gradePredictOutput('3 2', '3 1').score).toBe(0);
    expect(gradePredictOutput('True', 'true').score).toBe(0); // case matters in output
  });
});

describe('multi_select / short_answer', () => {
  it('multi_select needs every right choice; partial = (hits - wrong) / right, floored at 0', () => {
    const key = { correct: [0, 2, 3] };
    expect(gradeMultiSelect(key, [3, 0, 2])).toMatchObject({ score: 1, correct: true });
    expect(gradeMultiSelect(key, [0, 2])).toMatchObject({ score: 0.67, feedback: 'Not all right: you missed at least one right choice.' });
    expect(gradeMultiSelect(key, [0, 2, 3, 1])).toMatchObject({ score: 0.67, feedback: 'Not all right: 1 choice is wrong.' });
    expect(gradeMultiSelect(key, [1])).toMatchObject({ score: 0 });
    expect(gradeMultiSelect(key, [0, 1, 4]).score).toBe(0); // 1 hit - 2 wrong
  });
  it('short_answer: exact, text and number modes, nothing fuzzier', () => {
    expect(gradeShortAnswer({ accept: ['undefined'], match: 'exact' }, ' undefined ').score).toBe(1);
    expect(gradeShortAnswer({ accept: ['undefined'], match: 'exact' }, 'Undefined').score).toBe(0);
    expect(gradeShortAnswer({ accept: ['lines.size'], match: 'text' }, '  LINES.SIZE ').score).toBe(1);
    expect(gradeShortAnswer({ accept: ['2443'], match: 'number' }, '2443.0').score).toBe(1);
    expect(gradeShortAnswer({ accept: ['2443'], match: 'number' }, '2_443').score).toBe(1);
    expect(gradeShortAnswer({ accept: ['0'], match: 'number' }, '').score).toBe(0);
    expect(gradeShortAnswer({ accept: ['2443'], match: 'number' }, '$24.43').score).toBe(0);
  });
});

describe('click_line', () => {
  const key = { file: 'src/pricing.js', range: [5, 6] as [number, number] };
  it('1 inside the range, 0.5 within 3 lines, else 0; wrong file 0', () => {
    expect(gradeClickLine(key, { file: 'src/pricing.js', line: 6 }).score).toBe(1);
    expect(gradeClickLine(key, { file: 'src/pricing.js', line: 2 })).toMatchObject({ score: 0.5, feedback: 'Close, but not that line.' });
    expect(gradeClickLine(key, { file: 'src/pricing.js', line: 7 }).score).toBe(0.5);
    expect(gradeClickLine(key, { file: 'src/pricing.js', line: 10 }).score).toBe(0);
    expect(gradeClickLine(key, { file: 'src/cart.js', line: 5 }).score).toBe(0);
  });
});

describe('click_function', () => {
  it('exact 1, parent or child 0.5, same file 0.25, other file 0', () => {
    const key = { file: 'src/cart.js', name: 'subtotal' };
    expect(gradeClickFunction(key, { file: 'src/cart.js', name: 'subtotal' }, shop).score).toBe(1);
    expect(gradeClickFunction(key, { file: 'src/cart.js', name: 'createCart' }, shop)).toMatchObject({
      score: 0.5,
      feedback: 'Close: createCart is nested with the answer, but it is not the answer.',
    }); // parent
    expect(gradeClickFunction({ file: 'src/cart.js', name: 'createCart' }, { file: 'src/cart.js', name: 'add' }, shop).score).toBe(0.5); // child
    expect(gradeClickFunction(key, { file: 'src/cart.js', name: 'total' }, shop).score).toBe(0.25); // sibling
    expect(gradeClickFunction(key, { file: 'src/pricing.js', name: 'applyDiscount' }, shop).score).toBe(0);
  });
});

describe('ordered_trace', () => {
  const s = (file: string, name?: string) => ({ file, name });
  const key = { steps: [s('a', 'main'), s('b', 'f'), s('c')] };
  it('edit distance over steps; a gold step without a name matches anything in its file', () => {
    expect(traceDistance(key.steps, [s('a', 'main'), s('b', 'f'), s('c', 'whatever')])).toBe(0);
    expect(gradeOrderedTrace(key, [s('a', 'main'), s('b', 'f'), s('c', 'x')]).score).toBe(1);
  });
  it('scores 1 - distance / max(len)', () => {
    expect(gradeOrderedTrace(key, [s('b', 'f'), s('a', 'main'), s('c')])).toMatchObject({ score: 0.33, feedback: '2 steps off the path (added, missing or out of order).' });
    expect(gradeOrderedTrace(key, [s('a', 'main'), s('c')]).score).toBe(0.67); // one missing
    expect(gradeOrderedTrace(key, [s('a', 'main'), s('b', 'f'), s('c'), s('d'), s('e'), s('f')]).score).toBe(0.5); // three extra of 6
    expect(gradeOrderedTrace(key, []).score).toBe(0);
  });
});

describe('gradeAnswer on the fixture questions', () => {
  it('dispatches by type with the right context', () => {
    expect(gradeAnswer(q('q-closures-mcq'), 0).correct).toBe(true);
    expect(gradeAnswer(q('q-closures-fill'), ['let', '++']).correct).toBe(true);
    expect(gradeAnswer(q('q-closures-spot'), 1).correct).toBe(true);
    expect(gradeAnswer(q('q-closures-predict'), '3 1', { actualOutput: '3 1\n' }).correct).toBe(true);
    expect(gradeAnswer(q('q-shop-click-discount'), { file: 'src/pricing.js', line: 5 }).correct).toBe(true);
    expect(gradeAnswer(q('q-shop-click-subtotal'), { file: 'src/cart.js', name: 'subtotal' }, { repo: shop }).correct).toBe(true);
    const trace = (q('q-shop-trace-total').answerKey as { steps: { file: string; name?: string }[] }).steps;
    expect(gradeAnswer(q('q-shop-trace-total'), trace).correct).toBe(true);
  });
  it('refuses missing context and free_text', () => {
    expect(() => gradeAnswer(q('q-closures-predict'), '3 1')).toThrow(/actual output/);
    expect(() => gradeAnswer(q('q-shop-click-subtotal'), { file: 'src/cart.js', name: 'subtotal' })).toThrow(/repo/);
    expect(() => gradeAnswer({ ...q('q-closures-mcq'), type: 'free_text' } as Question, '' as never)).toThrow(/not graded/);
  });
  it('fixture keys point at real files, lines and symbols in their repos', () => {
    const navTypes = ['click_line', 'click_function', 'ordered_trace'];
    for (const x of pack.questions.filter((x) => x.codeRef?.repoId === 'sample-shop' && navTypes.includes(x.type))) {
      const key = x.answerKey as { file?: string; name?: string; range?: [number, number]; steps?: { file: string; name?: string }[] };
      const locs = key.steps ?? [{ file: key.file!, name: key.name }];
      for (const l of locs) {
        expect(shop.files[l.file], `${x.id}: ${l.file}`).toBeDefined();
        if (l.name) expect(shop.symbolIndex.files[l.file].symbols.some((sym) => sym.name === l.name), `${x.id}: ${l.name}`).toBe(true);
      }
      if (key.range) expect(key.range[1]).toBeLessThanOrEqual(shop.files[key.file!].split('\n').length);
    }
  });
});

describe('question code and prompt text', () => {
  it('uses a fenced block in the prompt, else the lesson snippet', () => {
    expect(questionCode(q('q-closures-spot'))!.split('\n')[0]).toBe('let count = 0;');
    expect(questionCode(q('q-closures-predict'), 'SNIPPET')).toBe('SNIPPET');
    expect(promptText(q('q-closures-spot'))).toBe('a and b should count independently, but b() prints 3. Click the line that causes it.');
  });
});

describe('answer key validation', () => {
  const base = read('tests/fixtures/content/js/pack.json');
  const withQ = (patch: Record<string, unknown>) => {
    const p = structuredClone(base);
    p.questions = [{ ...p.questions.find((x: { id: string }) => x.id === 'q-closures-mcq'), ...patch }];
    p.lessons = [];
    return p;
  };
  const problems = (p: unknown) => {
    try {
      validatePack(p);
      return [];
    } catch (e) {
      return (e as ContentError).problems;
    }
  };
  it('reports wrong shapes per type', () => {
    expect(problems(withQ({ answerKey: 0 }))).toContain('questions[0].answerKey: mcq needs { correct: index }');
    expect(problems(withQ({ answerKey: { correct: 9 } }))).toContain('questions[0].answerKey.correct: out of range of choices');
    expect(problems(withQ({ type: 'fill_blank', prompt: 'x ___', answerKey: { blanks: [['a'], ['b']] } }))).toContain(
      'questions[0]: prompt has 1 blank(s) (___) but answerKey has 2',
    );
    expect(problems(withQ({ type: 'click_line', answerKey: { file: 'a.js', range: [3, 1] } }))[0]).toMatch(/click_line needs/);
    expect(problems(withQ({ type: 'ordered_trace', answerKey: { steps: [] } }))[0]).toMatch(/ordered_trace needs/);
    expect(problems(withQ({ type: 'predict_output', answerKey: 'out' }))[0]).toMatch(/predict_output needs null/);
  });
  it('requires a code source and a repo where the type needs one', () => {
    expect(problems(withQ({ type: 'click_function', answerKey: { file: 'a.js', name: 'f' } }))).toContain(
      'question q-closures-mcq: click_function needs a codeRef (the repo it is answered in)',
    );
    expect(problems(withQ({ type: 'spot_error', answerKey: { lines: [1] } }))).toContain(
      'question q-closures-mcq: spot_error needs a fenced code block in the prompt or a lesson snippet',
    );
    expect(problems(withQ({ type: 'spot_error', prompt: 'x\n\n```js\na\nb\n```', answerKey: { lines: [3] } }))).toContain(
      'question q-closures-mcq: spot_error line beyond the code (2 lines)',
    );
  });
});

describe('flexible short answers (2026-10-13)', () => {
  const sa = (accept: string[], match: 'exact' | 'text' | 'number', a: string) => gradeShortAnswer({ accept, match }, a).score;
  it('exact: code values keep case; spacing, line breaks, comma spacing, quotes and wrapping quotes do not matter', () => {
    expect(sa(['1=ready\n1=undefined\nready'], 'exact', '1=ready 1=undefined ready')).toBe(1);
    expect(sa(['ok=1, hold=1'], 'exact', 'ok=1,hold=1')).toBe(1);
    expect(sa(['undefined'], 'exact', '`undefined`')).toBe(1);
    expect(sa(['RangeError'], 'exact', ' RangeError ')).toBe(1);
    expect(sa(['RangeError'], 'exact', 'rangeerror')).toBe(0);
    expect(sa(['x no failed true'], 'exact', 'x no failed false')).toBe(0);
  });
  it('text: also case and a trailing full stop do not matter', () => {
    expect(sa(['Saved Cab fare for review.'], 'text', 'saved cab fare for review')).toBe(1);
    expect(sa(['No notifications match.'], 'text', '\u201cNo notifications match\u201d')).toBe(1);
    expect(sa(['Design, Research'], 'text', 'design,research')).toBe(1);
    expect(sa(['Design, Research'], 'text', 'Research, Design')).toBe(0);
  });
  it('number: units, currency, Unicode minus and thousands separators are fine', () => {
    expect(sa(['6'], 'number', '6 hours')).toBe(1);
    expect(sa(['-30.00'], 'number', '\u221230')).toBe(1);
    expect(sa(['21.00'], 'number', '$21')).toBe(1);
    expect(sa(['3000000000'], 'number', '3,000,000,000')).toBe(1);
    expect(sa(['6'], 'number', '6/10')).toBe(0);
    expect(sa(['6'], 'number', '')).toBe(0);
  });
});
