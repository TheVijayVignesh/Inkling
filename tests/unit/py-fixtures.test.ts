// The py pack of the engine tests' fixture content (tests/fixtures/content/py, written by scripts/fixtures/build-py-fixtures.mjs from the real
// content tools): it validates like any pack, routes to its track, is listed, and carries what the Python paths read (recorded
// predict output, repo.run, step stdin and runs, the symbol index from Python's ast).
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { validatePack, validateRepo } from '../../src/lib/content/validate';
import { gradeAnswer } from '../../src/lib/grading/graders';
import { computeProgress, type AttemptInput } from '../../src/lib/progress/engine';
import { enclosingSymbols } from '../../src/lib/ide/symbols';
import { hasRuntime, isListed, isNative, isPython, type ContentPack, type Repo } from '../../src/lib/types';
import { trackOf } from '../../src/lib/track.svelte';

const read = (p: string) => JSON.parse(readFileSync(p, 'utf8'));
const py = validatePack(read('tests/fixtures/content/py/pack.json')) as ContentPack;
const tally = validateRepo(read('tests/fixtures/content/py/repos/py-s2-tally.json'), 'py-s2-tally') as Repo;

describe('py fixture pack', () => {
  it('validates, belongs to the py track, which has a runtime but is not native, and is listed', () => {
    expect(py.language).toBe('py');
    expect(isPython('py') && hasRuntime('py') && !isNative('py') && isListed('py')).toBe(true);
    for (const id of [...py.questions.map((q) => q.id), ...py.lessons.map((l) => l.id), ...py.concepts.map((x) => x.id), ...py.repoIds]) expect(trackOf(id), id).toBe('py');
  });

  it('predict questions carry their recorded output and no answer key; the other keys grade their own answers', () => {
    const predict = py.questions.find((q) => q.id === 'py-s1-fx-values-a')!;
    expect(predict.answerKey).toBeNull();
    expect(predict.expectedOutput).toBe('2 10\n');
    expect(gradeAnswer(predict, '2 10', { actualOutput: predict.expectedOutput }).score).toBe(1);
    expect(gradeAnswer(predict, '2 11', { actualOutput: predict.expectedOutput }).score).toBe(0);
    const mcq = py.questions.find((q) => q.id === 'py-s1-fx-values-b')!;
    expect(gradeAnswer(mcq, (mcq.answerKey as { correct: number }).correct).score).toBe(1);
    expect(py.questions.filter((q) => q.type === 'predict_output').every((q) => typeof q.expectedOutput === 'string')).toBe(true);
  });

  it('the lesson steps carry their build-time runs (stdout, a traceback on stderr), and the example that reads input carries its stdin', () => {
    const lesson = py.lessons[0];
    expect(lesson.run).toEqual({ std: 'python3.14', exit: 0, stdout: '7\n' });
    const steps = lesson.steps!;
    expect(steps.find((s) => s.kind === 'explain' && 'stdin' in s)).toMatchObject({ stdin: '21\n', run: { exit: 0, stdout: '42\n' } });
    const gotcha = steps.find((s) => s.kind === 'gotcha') as { run: { exit: number; stderr: string } };
    expect(gotcha.run.exit).toBe(1);
    expect(gotcha.run.stderr).toContain('ZeroDivisionError: division by zero');
  });

  it('the Stage 2 repo runs main.py, indexes Python symbols (methods with parents, imports resolved), and its answers can be picked in The Study', () => {
    expect(tally.run).toEqual({ entry: 'main.py' });
    expect(tally.build).toBeUndefined();
    expect(tally.symbolIndex.files['tally.py'].symbols.map((s) => `${s.kind}:${s.parent ?? ''}.${s.name}`)).toEqual(
      expect.arrayContaining(['class:.Tally', 'method:Tally.__init__', 'method:Tally.add', 'method:Tally.total', 'method:Tally.largest']),
    );
    expect(tally.symbolIndex.files['main.py'].imports.map((i) => i.resolvedFile)).toEqual(['tally.py']);
    expect(tally.symbolIndex.files['main.py'].symbols.map((s) => s.name)).toEqual(['main']);
    const lines = tally.files['tally.py'].split('\n').length;
    // Trace steps and clicked methods are the innermost symbol at the cursor.
    expect(Array.from({ length: lines }, (_, i) => enclosingSymbols(tally, 'tally.py', i + 1).at(-1)?.name)).toEqual(expect.arrayContaining(['total', 'add', '__init__', 'largest']));
    const trace = py.questions.find((q) => q.id === 'py-s2-tally-q2')!;
    expect(gradeAnswer(trace, (trace.answerKey as { steps: never[] }).steps, { repo: tally }).score).toBe(1);
    const click = py.questions.find((q) => q.id === 'py-s2-tally-q1')!;
    expect(click.answerKey).toEqual({ file: 'tally.py', range: [15, 15] });
  });

  it('the progress engine masters the fixture track from its attempts (the same path as any pack)', () => {
    const atts: AttemptInput[] = py.questions.filter((q) => q.stage === 1).map((q, i) => ({ id: i + 1, questionId: q.id, score: 1, hintsUsed: 0, ts: Date.UTC(2026, 9, 1, 9) + i * 60_000 }));
    const p = computeProgress(py, atts, [], Date.UTC(2026, 9, 2));
    expect(Object.values(p.concepts).every((x) => x.mastered)).toBe(true);
    expect(p.stages[1].unlocked).toBe(true);
  });
});
