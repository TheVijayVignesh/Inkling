// The c and cpp packs of the engine tests' fixture content (tests/fixtures/content/c|cpp, written by scripts/build-c-fixtures.mjs from
// the real content tools): they validate like any pack, route to their tracks, carry what the app's native paths read (recorded predict
// output, repo.build, step stdin, build-time runs, the symbol index), and the progress engine and graders work on them.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { validatePack, validateRepo } from '../../src/lib/content/validate';
import { gradeAnswer } from '../../src/lib/grading/graders';
import { computeProgress, type AttemptInput } from '../../src/lib/progress/engine';
import { enclosingSymbols } from '../../src/lib/ide/symbols';
import { isListed, isNative, type ContentPack, type Repo } from '../../src/lib/types';
import { trackOf } from '../../src/lib/track.svelte';

const read = (p: string) => JSON.parse(readFileSync(p, 'utf8'));
const c = validatePack(read('tests/fixtures/content/c/pack.json')) as ContentPack;
const cpp = validatePack(read('tests/fixtures/content/cpp/pack.json')) as ContentPack;
const tally = validateRepo(read('tests/fixtures/content/c/repos/c-s2-tally.json'), 'c-s2-tally') as Repo;

describe('c and cpp fixture packs', () => {
  it('validate, belong to their tracks, and stay unlisted (so the fixture Home shows no c or cpp tab)', () => {
    expect([c.language, cpp.language]).toEqual(['c', 'cpp']);
    for (const [pack, t] of [[c, 'c'], [cpp, 'cpp']] as const) {
      expect(isNative(t) && !isListed(t)).toBe(true);
      for (const id of [...pack.questions.map((q) => q.id), ...pack.lessons.map((l) => l.id), ...pack.concepts.map((x) => x.id), ...pack.repoIds]) expect(trackOf(id), id).toBe(t);
    }
  });

  it('the predict question carries its recorded output and no answer key; the other keys grade their own answers', () => {
    const predict = c.questions.find((q) => q.type === 'predict_output')!;
    expect(predict.answerKey).toBeNull();
    expect(predict.expectedOutput).toBe('2 10\n');
    expect(gradeAnswer(predict, '2 10', { actualOutput: predict.expectedOutput }).score).toBe(1);
    expect(gradeAnswer(predict, '2 11', { actualOutput: predict.expectedOutput }).score).toBe(0);
    const mcq = c.questions.find((q) => q.id === 'c-s1-fx-basics-b')!;
    expect(gradeAnswer(mcq, (mcq.answerKey as { correct: number }).correct).score).toBe(1);
  });

  it('the lesson steps carry their build-time runs, and the example that reads input carries its stdin', () => {
    const steps = c.lessons[0].steps!;
    expect(c.lessons[0].run).toMatchObject({ std: 'c17', exit: 0, stdout: '7\n' });
    expect(steps.find((s) => s.kind === 'explain')).toMatchObject({ stdin: '7\n', run: { exit: 0, stdout: '7\n' } });
    expect(steps.find((s) => s.kind === 'gotcha')).toMatchObject({ run: { exit: null, diagnostics: [{ line: 1, severity: 'error' }] } });
  });

  it('the Stage 2 repo builds from its entries, indexes C symbols with includes, and its answers can be picked in The Study', () => {
    expect(tally.build).toEqual({ entries: ['main.c', 'tally.c'], std: 'c17' });
    expect(tally.symbolIndex.files['tally.c'].symbols.map((s) => `${s.kind}:${s.name}`)).toEqual(expect.arrayContaining(['function:tally_init', 'function:tally_add', 'function:tally_total', 'function:tally_max']));
    expect(tally.symbolIndex.files['tally.h'].symbols.map((s) => s.name)).toContain('Tally');
    expect(tally.symbolIndex.files['tally.c'].imports.map((i) => i.resolvedFile)).toContain('tally.h');
    expect(tally.symbolIndex.defs.tally_total).toEqual([{ file: 'tally.c', range: [15, 17] }]);
    const lines = tally.files['tally.c'].split('\n').length;
    expect(Array.from({ length: lines }, (_, i) => enclosingSymbols(tally, 'tally.c', i + 1).at(-1)?.name)).toContain('tally_total');
    const click = c.questions.find((q) => q.id === 'c-s2-tally-q2')!;
    expect(gradeAnswer(click, click.answerKey as never, { repo: tally }).score).toBe(1);
  });

  it('the progress engine masters the fixture track from its attempts (the same path as any pack)', () => {
    const atts: AttemptInput[] = c.questions.filter((q) => q.stage === 1).map((q, i) => ({ id: i + 1, questionId: q.id, score: 1, hintsUsed: 0, ts: Date.UTC(2026, 9, 1, 9) + i * 60_000 }));
    const p = computeProgress(c, atts, [], Date.UTC(2026, 9, 2));
    expect(Object.values(p.concepts).every((x) => x.mastered)).toBe(true);
    expect(p.stages[1].unlocked).toBe(true);
  });

  it('the cpp fixture is a lesson with its own predict key', () => {
    const predict = cpp.questions.find((q) => q.type === 'predict_output')!;
    expect(typeof predict.expectedOutput).toBe('string');
    expect(cpp.lessons[0].run).toMatchObject({ exit: 0 });
    expect(cpp.lessons[0].run!.std.startsWith('c++')).toBe(true);
  });
});
