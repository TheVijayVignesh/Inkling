import { describe, expect, it } from 'vitest';
import { continueTarget, mascotPose, stageCards } from '../../src/lib/home/model';
import type { ContentPack } from '../../src/lib/types';

const pack = {
  language: 'js',
  concepts: [
    { id: 'c-scope', language: 'js', title: 'Scope', prerequisites: [], stage: 1 },
    { id: 'c-clos', language: 'js', title: 'Closures', prerequisites: ['c-scope'], stage: 1 },
  ],
  lessons: [
    { id: 'l-scope', conceptId: 'c-scope', mentalModel: '', snippet: '', gotcha: '', questionIds: ['q1'] },
    { id: 'l-clos', conceptId: 'c-clos', mentalModel: '', snippet: '', gotcha: '', questionIds: ['q2', 'q3'] },
  ],
  questions: [],
  issues: [],
  repoIds: [],
} as unknown as ContentPack;

describe('continueTarget', () => {
  it('starts the first lesson when there is no history', () => {
    expect(continueTarget(pack, [])).toEqual({ kind: 'start', lessonId: 'l-scope', title: 'Scope', stage: 1 });
  });
  it("resumes the most recent attempt's lesson, skipping unknown questions", () => {
    expect(continueTarget(pack, [{ questionId: 'gone' }, { questionId: 'q3' }, { questionId: 'q1' }])).toMatchObject({
      kind: 'resume',
      lessonId: 'l-clos',
      title: 'Closures',
    });
  });
  it('returns null for a pack with no lessons', () => {
    expect(continueTarget({ ...pack, lessons: [] }, [])).toBeNull();
  });
});

describe('stageCards', () => {
  it('before progress loads: neutral placeholders, nothing locked and no unlock requirement', () => {
    const cards = stageCards();
    expect(cards.every((c) => c.loading && !c.locked && c.requirement === undefined)).toBe(true);
    expect(cards.every((c) => c.mastery === null && !c.cleared)).toBe(true);
  });
  it('follows the progress snapshot: mastery %, cleared and unlocks', () => {
    const st = (stage: 1 | 2 | 3 | 4, unlocked: boolean, mastery: number | null, clearedAt: number | null) => ({
      stage,
      unlocked,
      mastery,
      clearedAt,
      requirement: null,
      hasQuestions: true,
      concepts: [],
    });
    const cards = stageCards([st(1, true, 0.862, 5), st(2, true, 0.4, null), st(3, false, null, null), st(4, false, null, null)]);
    expect(cards.map((c) => [c.locked, c.mastery, c.cleared])).toEqual([
      [false, 86, true],
      [false, 40, false],
      [true, null, false],
      [true, null, false],
    ]);
    expect(cards.some((c) => c.loading)).toBe(false);
    expect(cards[2].requirement).toBe('Master Stage 2 at 80%');
  });
});

describe('mascotPose', () => {
  const now = new Date(2026, 9, 12, 15, 0).getTime();
  const base = { totalAttempts: 0, reviewsDue: 0, celebrate: false, now };
  it('is idle on a first visit', () => expect(mascotPose(base)).toBe('idle'));
  it('is idle after activity today', () =>
    expect(mascotPose({ ...base, totalAttempts: 3, lastAttemptTs: new Date(2026, 9, 12, 8).getTime() })).toBe('idle'));
  it('sleeps when there is history but nothing today', () =>
    expect(mascotPose({ ...base, totalAttempts: 3, lastAttemptTs: new Date(2026, 9, 11, 23).getTime() })).toBe('sleeping'));
  it('thinks when reviews are due', () => expect(mascotPose({ ...base, reviewsDue: 2 })).toBe('thinking'));
  it('cheering wins over everything', () =>
    expect(mascotPose({ ...base, reviewsDue: 2, totalAttempts: 1, lastAttemptTs: 0, celebrate: true })).toBe('cheering'));
});
