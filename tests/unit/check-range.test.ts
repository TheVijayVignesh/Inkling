// A Stage 1 concept can carry 4 to 8 checks (the content build and audit enforce the range): the app's validator and
// the progress engine accept any count, so a concept with 6 checks validates, lists all six and gates on all six.
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { validatePack } from '../../src/lib/content/validate';
import { computeProgress, stageOverview } from '../../src/lib/progress/engine';
import type { ContentPack, Question } from '../../src/lib/types';

const base = JSON.parse(readFileSync('tests/fixtures/content/js/pack.json', 'utf8')) as ContentPack;
const lesson = base.lessons[0];
const concept = lesson.conceptId;
const stage1 = base.questions.filter((q) => lesson.questionIds.includes(q.id));

/** The fixture lesson cut or padded to n checks (copies of its own questions under new ids). */
const withChecks = (n: number): ContentPack => {
  const qs: Question[] = Array.from({ length: n }, (_, i) => ({ ...stage1[i % stage1.length], id: `${lesson.id}-x${i}` }));
  return {
    ...base,
    lessons: [{ ...lesson, questionIds: qs.map((q) => q.id) }, ...base.lessons.slice(1)],
    questions: [...qs, ...base.questions.filter((q) => !lesson.questionIds.includes(q.id))],
  };
};

describe('a Stage 1 concept with 4 to 8 checks', () => {
  it.each([4, 6, 8])('%i checks validate and are all listed on the stage page', (n) => {
    const pack = validatePack(withChecks(n)) as ContentPack;
    const s = computeProgress(pack, [], [], Date.UTC(2026, 9, 1));
    const row = stageOverview(pack, s, 1).lessons.find((l) => l.conceptId === concept)!;
    expect(row.questionIds).toHaveLength(n);
  });

  it('six checks all count towards mastery of the concept', () => {
    const pack = withChecks(6);
    const attempts = pack.lessons[0].questionIds.map((id, i) => ({ id: i + 1, questionId: id, score: 1, hintsUsed: 0, ts: Date.UTC(2026, 9, 1) + i * 60_000 }));
    const s = computeProgress(pack, attempts, [], Date.UTC(2026, 9, 2));
    expect(s.concepts[concept].answered).toBe(6);
  });
});
