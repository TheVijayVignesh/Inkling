import { describe, expect, it } from 'vitest';
import { agoText, continueTarget, firstSentence, mascotPose, repoName, stageCards, weekActivity } from '../../src/lib/home/model';
import { rowAction, rowMark, rowSub } from '../../src/lib/home/chapters';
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

describe('track page helpers', () => {
  it('weekActivity counts answers per local day, oldest first', () => {
    const now = new Date(2026, 5, 10, 12).getTime();
    const week = weekActivity([now, now - 1000, now - 2 * 86_400_000], now);
    expect(week).toHaveLength(7);
    expect(week[6]).toMatchObject({ active: true, count: 2 });
    expect(week[4]).toMatchObject({ active: true, count: 1 });
    expect(week[5]).toMatchObject({ active: false, count: 0 });
  });

  it('agoText says how long ago in a few words', () => {
    const now = new Date(2026, 5, 10, 12).getTime();
    expect(agoText(now - 20_000, now)).toBe('just now');
    expect(agoText(now - 12 * 60_000, now)).toBe('12 min');
    expect(agoText(now - 3 * 3_600_000, now)).toBe('3 h');
    expect(agoText(now - 30 * 3_600_000, now)).toBe('yesterday');
    expect(agoText(now - 5 * 86_400_000, now)).toBe('5 days');
  });

  it('repoName drops the track and stage prefix; firstSentence the code marks and full stop', () => {
    expect(repoName('py-s2-humanize')).toBe('humanize');
    expect(repoName('cpp-s3-tiny-json')).toBe('tiny-json');
    expect(firstSentence('A package for `1.2.0` versions. It also does more.')).toBe('A package for 1.2.0 versions');
    expect(firstSentence(undefined)).toBe('');
  });
});

describe('Stage 1 rows', () => {
  const c = (over: object) => ({ id: 'c', title: 'C', masteredAt: null, answered: 0, total: 8, minQuestions: 3, minTypes: 2, value: null, questions: 0, types: 0, mastered: false, ...over });
  const row = (concept: object | undefined, lockedBy: string[] = []) => ({ id: 'l', title: 'L', conceptId: 'c', concept: concept as never, lockedBy, questionIds: ['a', 'b'], steps: 10 });

  it('has one button per row: Review, Continue, Start, or Read where answering is not open', () => {
    expect(rowAction(row(c({ mastered: true, value: 0.9, questions: 3 })), 'open', 0, 0)).toBe('Review');
    expect(rowAction(row(c({ answered: 1 })), 'open', 1, 0)).toBe('Continue');
    expect(rowAction(row(c({})), 'open', 0, 2)).toBe('Continue');
    expect(rowAction(row(c({})), 'open', 0, 0)).toBe('Start');
    expect(rowAction(row(c({}), ['Loops']), 'open', 0, 0)).toBe('Read');
    expect(rowAction(row(c({})), 'readonly', 0, 0)).toBe('Read');
  });

  it('marks and sub-lines: mastery, reading progress, and "after <prerequisite>"', () => {
    expect(rowMark(row(c({ mastered: true })), 8, 0)).toBe('mastered');
    expect(rowMark(row(c({})), 0, 3)).toBe('progress');
    expect(rowMark(row(c({})), 0, 0)).toBe('todo');
    expect(rowSub(row(c({ mastered: true, value: 0.85, questions: 3 })), 0)).toBe('Mastery 85%');
    expect(rowSub(row(c({ answered: 3, value: 0.4, questions: 3 })), 0)).toBe('Mastery 40% · needs 80%');
    expect(rowSub(row(c({})), 2)).toBe('Read 20%');
    expect(rowSub(row(c({}), ['Loops']), 0)).toBe('after Loops');
    expect(rowSub(row(c({})), 0)).toBe('');
  });
});
