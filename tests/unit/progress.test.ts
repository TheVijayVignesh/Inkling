import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import {
  computeProgress,
  dayNumber,
  evidenceScore,
  hintCap,
  levelFloor,
  levelFor,
  masteryOf,
  pickReviewQuestion,
  questionAccess,
  reviewPool,
  streakAt,
  type AttemptInput,
  type EventInput,
} from '../../src/lib/progress/engine';
import type { ContentPack, Question, QuestionType, Stage } from '../../src/lib/types';

const DAY = 86_400_000;
const T0 = new Date(2026, 9, 5, 10, 0).getTime(); // Monday 5 Oct 2026, 10:00 local
const at = (days: number, minutes = 0) => T0 + days * DAY + minutes * 60_000;

const q = (id: string, type: QuestionType, difficulty: number, stage: Stage = 1, conceptIds = ['c-clos']): Question =>
  ({ id, type, difficulty, stage, conceptIds, prompt: id, hints: ['h1', 'h2', 'h3'], answerKey: null }) as unknown as Question;

const pack = (questions: Question[], concepts = [
  { id: 'c-scope', language: 'js', title: 'Scope', prerequisites: [], stage: 1 },
  { id: 'c-clos', language: 'js', title: 'Closures', prerequisites: ['c-scope'], stage: 1 },
]): ContentPack =>
  ({
    language: 'js',
    concepts,
    lessons: [{ id: 'l-clos', conceptId: 'c-clos', mentalModel: '', snippet: '', gotcha: '', questionIds: [] }],
    questions,
    issues: [],
    repoIds: [],
  }) as unknown as ContentPack;

let nextId = 1;
const att = (questionId: string, score: number, ts: number, over: Partial<AttemptInput> = {}): AttemptInput => ({
  id: nextId++,
  questionId,
  score,
  hintsUsed: 0,
  ts,
  ...over,
});

const STAGE1 = [q('a', 'mcq', 1), q('b', 'predict_output', 2), q('c', 'short_answer', 3), q('d', 'spot_error', 3)];

describe('rules', () => {
  it('caps a hinted attempt at 75 / 50 / 25%', () => {
    expect([0, 1, 2, 3, 5].map(hintCap)).toEqual([1, 0.75, 0.5, 0.25, 0.25]);
    expect(evidenceScore(1, 1)).toBe(0.75);
    expect(evidenceScore(0.5, 1)).toBe(0.5);
  });
  it('uses the triangular level curve', () => {
    expect([1, 2, 3, 4, 5, 10].map(levelFloor)).toEqual([0, 100, 300, 600, 1000, 4500]);
    expect([0, 99, 100, 299, 300, 4500].map(levelFor)).toEqual([1, 1, 2, 2, 3, 10]);
  });
});

describe('rows from content that is gone', () => {
  it('are ignored: they add no XP and do not change the result', () => {
    const p = pack(STAGE1);
    const known = [att('a', 1, at(0))];
    const gone = [att('old-question', 1, at(0, 1)), att('js-s9-removed-a', 1, at(0, 2))];
    const events: EventInput[] = [{ kind: 'reveal', questionId: 'old-question', ts: at(0, 3) }];
    const base = computeProgress(p, known, [], at(0, 10));
    const withGone = computeProgress(p, [...known, ...gone], events, at(0, 10));
    expect(withGone.xp.total).toBe(base.xp.total);
    expect(withGone.concepts).toEqual(base.concepts);
    expect(withGone.attempts).toEqual(base.attempts);
  });
});

describe('XP', () => {
  const p = pack(STAGE1);
  const xpOf = (atts: AttemptInput[], events: EventInput[] = []) => {
    const s = computeProgress(p, atts, events, at(0, 600));
    return atts.map((a) => s.attempts[a.id].xp);
  };

  it('first try correct: 10 × difficulty + 50% novelty; with a hint the cap applies and no novelty', () => {
    expect(xpOf([att('c', 1, at(0))])).toEqual([45]);
    expect(xpOf([att('c', 1, at(0), { hintsUsed: 1 })])).toEqual([22]);
  });

  it('wrong then partial then right earns only the improvement, total capped at the full value', () => {
    expect(xpOf([att('c', 0, at(0, 1)), att('c', 0.5, at(0, 2)), att('c', 1, at(0, 3))])).toEqual([0, 15, 15]);
  });

  it('repeats of a solved question earn 20%, capped at 50 repeat XP per day, reset the next day', () => {
    const atts = [att('c', 1, at(0, 0)), ...Array.from({ length: 10 }, (_, i) => att('c', 1, at(0, i + 1)))];
    const xp = xpOf(atts);
    expect(xp[0]).toBe(45);
    expect(xp.slice(1).reduce((t, x) => t + x, 0)).toBe(50);
    const s = computeProgress(p, [...atts, att('c', 1, at(1))], [], at(1, 10));
    expect(Object.values(s.attempts).at(-1)!.xp).toBe(6);
    expect(s.attempts[atts[10].id].reasons).toContain('daily repeat cap reached');
  });

  it('after Show answer the question earns no XP or evidence until a review', () => {
    const atts = [att('c', 0, at(0, 1)), att('c', 1, at(0, 3))];
    const s = computeProgress(p, atts, [{ kind: 'reveal', questionId: 'c', ts: at(0, 2) }], at(0, 10));
    expect(s.attempts[atts[1].id]).toMatchObject({ xp: 0 });
    expect(s.concepts['c-clos'].value).toBe(0); // only the wrong attempt counts as evidence
  });

  it('a due review earns full XP and lifts the Show-answer block', () => {
    const first = att('c', 0, at(0));
    const review = att('c', 1, at(1), { review: { conceptId: 'c-clos' } });
    const after = att('c', 1, at(1, 5));
    const s = computeProgress(p, [first, review, after], [{ kind: 'reveal', questionId: 'c', ts: at(0, 1) }], at(1, 10));
    expect(s.attempts[review.id]).toEqual({ xp: 30, reasons: ['review'] });
    expect(s.attempts[after.id].reasons).toContain('repeat: 20%');
  });

  it('is deterministic and independent of input order', () => {
    const atts = [att('a', 1, at(0, 1)), att('b', 0.5, at(0, 2)), att('c', 1, at(0, 3), { hintsUsed: 2 })];
    const s1 = computeProgress(p, atts, [], at(0, 9));
    const s2 = computeProgress(p, [...atts].reverse(), [], at(0, 9));
    expect(s2).toEqual(s1);
    expect(s1.xp).toEqual({ total: 15 + 10 + 15, level: 1, intoLevel: 40, forLevel: 100 });
  });
});

describe('mastery', () => {
  it('needs 80% over 3 distinct questions across 2 types', () => {
    const e = (x: number, type: QuestionType, ts = 0) => ({ e: x, ts, type });
    expect(masteryOf([e(1, 'mcq'), e(1, 'mcq'), e(1, 'mcq')]).mastered).toBe(false); // one type
    expect(masteryOf([e(1, 'mcq'), e(1, 'short_answer')]).mastered).toBe(false); // two questions
    expect(masteryOf([e(1, 'mcq'), e(1, 'short_answer'), e(0.5, 'mcq')])).toMatchObject({ mastered: true, questions: 3, types: 2 });
    expect(masteryOf([e(1, 'mcq'), e(0.5, 'short_answer'), e(0.5, 'mcq')]).mastered).toBe(false);
  });

  it('asks no more than the stage has: a concept a stage asks one or two questions about is mastered by getting those right', () => {
    const e = (x: number, type: QuestionType, ts = 0) => ({ e: x, ts, type });
    expect(masteryOf([e(1, 'mcq')], { questions: 1, types: 1 }).mastered).toBe(true);
    expect(masteryOf([e(1, 'mcq'), e(1, 'short_answer')], { questions: 2, types: 2 }).mastered).toBe(true);
    expect(masteryOf([e(1, 'mcq'), e(1, 'mcq')], { questions: 2, types: 2 }).mastered).toBe(false); // the second kind is still there to be asked
    expect(masteryOf([e(0.5, 'mcq')], { questions: 1, types: 1 }).mastered).toBe(false); // still 80%
    expect(masteryOf([e(1, 'mcq'), e(1, 'mcq')], { questions: 5, types: 2 }).mastered).toBe(false); // plenty to ask: the rule holds
  });

  it('weights recent evidence more (half-life 14 days)', () => {
    const m = masteryOf([
      { e: 0, ts: 0, type: 'mcq' },
      { e: 1, ts: 14 * DAY, type: 'mcq' },
    ]);
    expect(m.value).toBeCloseTo(2 / 3);
  });

  it('a repeat replaces the evidence, so mastery can drop, but the unlock stays', () => {
    const p = pack(STAGE1);
    const good = [att('a', 1, at(0, 1)), att('b', 1, at(0, 2)), att('c', 1, at(0, 3))];
    const s1 = computeProgress(p, good, [], at(0, 9));
    expect(s1.concepts['c-clos']).toMatchObject({ mastered: true, value: 1 });
    const s2 = computeProgress(p, [...good, att('b', 0, at(0, 4)), att('c', 0, at(0, 5))], [], at(0, 9));
    expect(s2.concepts['c-clos'].mastered).toBe(false);
    expect(s2.concepts['c-clos'].masteredAt).toBe(at(0, 3));
    expect(s2.stages[1].unlocked).toBe(true);
  });
});

describe('stage gating', () => {
  const qs = [...STAGE1, q('s2a', 'click_line', 1, 2), q('s2b', 'click_function', 2, 2), q('s2c', 'short_answer', 2, 2), q('s3a', 'ordered_trace', 3, 3)];
  const p = pack(qs);

  it('opens Stage 1, makes Stage 2 readable and later stages hidden', () => {
    const s = computeProgress(p, [], [], at(0));
    expect(s.stages.map((x) => x.unlocked)).toEqual([true, false, false, false]);
    expect(s.stages[1].requirement).toBe('Master Stage 1 at 80%');
    const access = (id: string) => questionAccess(s, qs.find((x) => x.id === id)!);
    expect(access('a')).toEqual({ kind: 'open' });
    expect(access('s2a')).toEqual({ kind: 'readonly', requirement: 'Master Stage 1 at 80%' });
    expect(access('s3a')).toEqual({ kind: 'hidden', requirement: 'Master Stage 2 at 80%' });
  });

  it('unlocks Stage N+1 when each concept is mastered on its Stage N questions only', () => {
    const s1 = computeProgress(p, [att('a', 1, at(0, 1)), att('b', 1, at(0, 2)), att('c', 1, at(0, 3))], [], at(0, 9));
    expect(s1.stages.map((x) => x.unlocked)).toEqual([true, true, false, false]);
    expect(s1.stages[0]).toMatchObject({ mastery: 1, clearedAt: at(0, 3) });
    // Stage 2 evidence alone (3 questions, 2+ types) clears Stage 2 and unlocks 3.
    const s2 = computeProgress(
      p,
      [att('a', 1, at(0, 1)), att('b', 1, at(0, 2)), att('c', 1, at(0, 3)), att('s2a', 1, at(0, 4)), att('s2b', 1, at(0, 5)), att('s2c', 1, at(0, 6))],
      [],
      at(0, 9),
    );
    expect(s2.stages.map((x) => x.unlocked)).toEqual([true, true, true, false]);
  });

  it('prerequisites with questions lock a concept (read only); ones without questions never block', () => {
    const withScope = pack([...STAGE1, q('sc1', 'mcq', 1, 1, ['c-scope'])]);
    const s = computeProgress(withScope, [], [], at(0));
    expect(s.concepts['c-clos'].lockedBy).toEqual(['Scope']);
    expect(questionAccess(s, STAGE1[0])).toEqual({ kind: 'readonly', requirement: 'Master Scope at 80%' });
    const s2 = computeProgress(pack(STAGE1), [], [], at(0));
    expect(s2.concepts['c-clos'].lockedBy).toEqual([]);
  });
});

describe('streak', () => {
  const d0 = dayNumber(T0); // a Monday
  it('counts consecutive days; today not over yet', () => {
    expect(streakAt(new Set([d0, d0 + 1, d0 + 2]), d0 + 2)).toMatchObject({ days: 3, activeToday: true });
    expect(streakAt(new Set([d0, d0 + 1]), d0 + 2)).toMatchObject({ days: 2, activeToday: false });
  });
  it('uses one freeze per week for a missed day, then resets', () => {
    expect(streakAt(new Set([d0, d0 + 2]), d0 + 2)).toMatchObject({ days: 2, freezeUsedThisWeek: true });
    expect(streakAt(new Set([d0, d0 + 2, d0 + 4]), d0 + 4).days).toBe(1); // second gap in the same week
    expect(streakAt(new Set([d0 + 5, d0 + 7]), d0 + 7).days).toBe(2); // Sat, (Sun frozen), Mon: next week's freeze unused
    expect(streakAt(new Set([d0]), d0 + 3).days).toBe(0);
    expect(streakAt(new Set(), d0).days).toBe(0);
  });
});

describe('FSRS review cards', () => {
  const p = pack(STAGE1);
  it('a concept card starts at its first attempt; a miss is due the next day', () => {
    const s = computeProgress(p, [att('a', 0, at(0))], [], at(0, 60));
    expect(s.reviews.due).toEqual([]);
    expect(dayNumber(s.reviews.nextDue!)).toBe(dayNumber(at(1)));
    expect(computeProgress(p, [att('a', 0, at(0))], [], at(1)).reviews.due).toEqual(['c-clos']);
  });
  it('only a due review moves the card; later attempts in the lesson do not', () => {
    const base = [att('a', 0, at(0))];
    const notDue = computeProgress(p, [...base, att('b', 1, at(0, 5), { review: { conceptId: 'c-clos' } })], [], at(1));
    expect(notDue.reviews.due).toEqual(['c-clos']);
    const reviewed = computeProgress(p, [...base, att('b', 1, at(1), { review: { conceptId: 'c-clos' } })], [], at(1, 5));
    expect(reviewed.reviews.due).toEqual([]);
    expect(reviewed.reviews.nextDue!).toBeGreaterThan(at(2));
  });
  it('picks unsolved questions first, then the least recently seen', () => {
    const pool = STAGE1;
    expect(pickReviewQuestion(pool, {})!.id).toBe('a');
    const st = {
      a: { solved: true, last: { ts: 5 } },
      b: { solved: false, last: { ts: 9 } },
      c: { solved: true, last: { ts: 1 } },
    };
    expect(pickReviewQuestion(pool, st)!.id).toBe('d'); // never seen and unsolved
    expect(pickReviewQuestion(pool.slice(0, 3), st)!.id).toBe('b');
    expect(pickReviewQuestion([pool[0], pool[2]], st)!.id).toBe('c');
  });
  it('review pools skip navigation questions and locked ones', () => {
    const qs = [...STAGE1, q('nav', 'click_line', 1), q('s2', 'mcq', 1, 2)];
    const s = computeProgress(pack(qs), [], [], at(0));
    expect(reviewPool(pack(qs), s, 'c-clos').map((x) => x.id)).toEqual(['a', 'b', 'c', 'd']);
  });
});

describe('achievements and milestones', () => {
  it('first correct, first mastered, stage cleared, level-ups; celebrate only on the day', () => {
    const p = pack(STAGE1);
    const atts = [att('a', 0, at(0, 1)), att('a', 1, at(0, 2)), att('b', 1, at(0, 3)), att('c', 1, at(0, 4)), att('d', 1, at(0, 5))];
    const s = computeProgress(p, atts, [], at(0, 30));
    const got = Object.fromEntries(s.achievements.map((x) => [x.id, x.at]));
    expect(got).toMatchObject({ 'first-correct': at(0, 2), 'first-mastered': at(0, 4), 'stage-1-cleared': at(0, 4), 'streak-7': null });
    expect(s.milestones.map((m) => m.text)).toEqual([
      'Achievement: First correct answer',
      'Mastered: Closures',
      'Achievement: First concept mastered',
      'Achievement: Stage 1 cleared',
      'Level 2!', // 0 + 10 + 30 + 45 + 45 = 130 XP on the fifth answer
    ]);
    expect(s.celebrate).toBe(true);
    expect(computeProgress(p, atts, [], at(1)).celebrate).toBe(false);
  });
  it('7-day streak', () => {
    const p = pack(STAGE1);
    const atts = Array.from({ length: 7 }, (_, i) => att('a', 0, at(i)));
    const s = computeProgress(p, atts, [], at(6, 60));
    expect(s.achievements.find((x) => x.id === 'streak-7')!.at).toBe(at(6));
    expect(s.streak.days).toBe(7);
  });
});

describe('fixture pack', () => {
  it('answering every fixture question right clears Stages 1–3 and unlocks the boss stage', () => {
    const fixture = JSON.parse(readFileSync('tests/fixtures/content/js/pack.json', 'utf8')) as ContentPack;
    const atts = fixture.questions.map((x, i) => att(x.id, 1, at(0, i)));
    const s = computeProgress(fixture, atts, [], at(0, 120));
    expect(s.stages.map((x) => x.unlocked)).toEqual([true, true, true, true]);
    expect(s.concepts['js-closures'].mastered).toBe(true);
    expect(s.concepts['js-scope']).toMatchObject({ total: 0, value: null, lockedBy: [] });
    expect(s.xp.level).toBeGreaterThanOrEqual(4);
  });
});

describe('stage overview', () => {
  const fixture = JSON.parse(readFileSync('tests/fixtures/content/js/pack.json', 'utf8')) as ContentPack;
  it('fresh: Stage 1 open with its lesson, Stage 2 readable with repo exercises, Stage 3 hidden, Stage 4 empty', async () => {
    const { stageOverview } = await import('../../src/lib/progress/engine');
    const s = computeProgress(fixture, [], [], at(0));
    const s1 = stageOverview(fixture, s, 1);
    expect(s1.view).toBe('open');
    expect(s1.lessons.map((l) => [l.id, l.questionIds.length])).toEqual([['lesson-js-closures', 9]]);
    expect(s1.exercises).toEqual([]);
    const s2 = stageOverview(fixture, s, 2);
    expect(s2.view).toBe('readonly');
    expect(s2.exercises.map((e) => [e.repoId, e.questions.map((q) => q.id)])).toEqual([
      ['sample-counter', ['q-counter-click-increment']],
      ['sample-shop', ['q-shop-click-subtotal', 'q-shop-click-discount', 'q-shop-current', 'q-shop-explain-cart']],
    ]);
    expect(s2.stage.concepts.map((c) => [c.id, c.total, c.value])).toEqual([['js-closures', 5, null]]);
    expect(stageOverview(fixture, s, 3).view).toBe('hidden');
    expect(stageOverview(fixture, s, 3).exercises[0].questions.map((q) => q.difficulty)).toEqual([3, 3, 4, 4, 4, 4, 4, 5, 5]);
    const s4 = stageOverview(fixture, s, 4);
    expect([s4.lessons.length, s4.exercises.length, s4.questionIds.length]).toEqual([0, 0, 0]);
  });
  it('per-stage concept mastery only counts that stage’s questions', () => {
    const s = computeProgress(fixture, [att('q-shop-current', 1, at(0)), att('q-closures-mcq', 0, at(0, 1))], [], at(0, 5));
    expect(s.stages[0].concepts[0]).toMatchObject({ value: 0, answered: 1, total: 9 });
    expect(s.stages[1].concepts[0]).toMatchObject({ value: 1, answered: 1, total: 5, mastered: false });
  });
});

describe('AI clarifications', () => {
  const fixture = JSON.parse(readFileSync('tests/fixtures/content/js/pack.json', 'utf8')) as ContentPack;
  it('paid clarification units cap the attempt like hints (XP and evidence), alone or with hints', () => {
    const plain = computeProgress(fixture, [att('q-closures-mcq', 1, at(0), { id: 9101 })], [], at(0, 5));
    const quarter = computeProgress(fixture, [att('q-closures-mcq', 1, at(0), { id: 9102, assist: 0.25 })], [], at(0, 5));
    const mixed = computeProgress(fixture, [att('q-closures-mcq', 1, at(0), { id: 9103, hintsUsed: 1, assist: 0.5 })], [], at(0, 5));
    expect(plain.attempts[9101].xp).toBe(15); // 10 × difficulty 1, first try +50%
    expect(quarter.attempts[9102]).toEqual({ xp: 9, reasons: ['clarifications: max 94%'] }); // ¼ hint = ¼ of a 25% step: 10 × 0.9375
    expect(mixed.attempts[9103]).toEqual({ xp: 6, reasons: ['hints and clarifications: max 63%'] }); // 10 × 0.625
    expect(quarter.concepts['js-closures'].value).toBeCloseTo(0.9375);
  });
  it('free clarifications and clarify events alone change nothing', () => {
    const a = computeProgress(fixture, [att('q-closures-mcq', 1, at(0), { id: 9104, assist: 0 })], [], at(0, 5));
    const b = computeProgress(fixture, [att('q-closures-mcq', 1, at(0), { id: 9105 })], [{ kind: 'clarify', questionId: 'q-closures-mcq', ts: at(0) - 1 }], at(0, 5));
    expect(a.attempts[9104].xp).toBe(15);
    expect(b.attempts[9105].xp).toBe(15);
  });
});

describe('free-text grades (M7)', () => {
  const fixture = JSON.parse(readFileSync('tests/fixtures/content/js/pack.json', 'utf8')) as ContentPack;
  const llm = (status: string) => ({ llm: { status } });
  it('only final rubric grades earn XP and evidence; pending, held and unresolved ones never count or penalize', () => {
    const mcq = att('q-closures-mcq', 1, at(0), { id: 9001 });
    const base = computeProgress(fixture, [mcq], [], at(0, 5));
    for (const status of ['pending', 'held', 'unresolved']) {
      const s = computeProgress(fixture, [mcq, att('q-closures-explain', 0, at(0, 1), { id: 9002, ...llm(status) })], [], at(0, 5));
      expect(s.xp.total, status).toBe(base.xp.total);
      expect(s.attempts[9002], status).toBeUndefined();
      expect(s.concepts['js-closures'].questions, status).toBe(1);
    }
    const fin = computeProgress(fixture, [mcq, att('q-closures-explain', 1, at(0, 1), { id: 9003, ...llm('final') })], [], at(0, 5));
    expect(fin.attempts[9003].xp).toBe(30); // 10 × difficulty 2 × first-try novelty 1.5
    expect(fin.concepts['js-closures'].questions).toBe(2);
    expect(fin.concepts['js-closures'].types).toBe(2);
  });
  it('free-text questions are not used for reviews (each would cost a grading call)', async () => {
    const { reviewPool } = await import('../../src/lib/progress/engine');
    const s = computeProgress(fixture, [], [], at(0));
    expect(reviewPool(fixture, s, 'js-closures').some((q) => q.type === 'free_text')).toBe(false);
  });
});

describe('developer unlock', () => {
  it('opens every stage and lifts concept locks without changing XP or mastery', async () => {
    const { unlockAll } = await import('../../src/lib/progress/engine');
    const p = pack([...STAGE1, q('sc1', 'mcq', 1, 1, ['c-scope']), q('s3', 'click_line', 1, 3)]);
    const s = computeProgress(p, [att('a', 1, at(0))], [], at(0, 5));
    const u = unlockAll(s);
    expect(s.stages.map((x) => x.unlocked)).toEqual([true, false, false, false]);
    expect(u.stages.every((x) => x.unlocked && x.requirement === null)).toBe(true);
    expect(questionAccess(u, p.questions.find((x) => x.id === 's3')!)).toEqual({ kind: 'open' });
    expect(questionAccess(u, STAGE1[0])).toEqual({ kind: 'open' });
    expect(u.xp).toEqual(s.xp);
    expect(u.concepts['c-clos'].value).toBe(s.concepts['c-clos'].value);
  });
});
