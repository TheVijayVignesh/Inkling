// The progress engine: XP, levels, mastery, stage unlocks, streaks, achievements and FSRS review cards, all derived by
// replaying stored attempts and events in time order. Pure and deterministic: same inputs, same snapshot.
import { createEmptyCard, fsrs, generatorParameters, Rating, type Card, type Grade } from 'ts-fsrs';
import { attemptCounts, type ContentPack, type Question, type QuestionType, type Stage } from '../types';
import { RULES, pct } from './rules';

export interface AttemptInput {
  id: number;
  questionId: string;
  score: number;
  hintsUsed: number;
  ts: number;
  review?: { conceptId: string };
  /** Rubric grade (free text): only a final one counts. */
  llm?: { status: string };
  /** Paid clarifications, in hint units. */
  assist?: number;
  /** Tagged as the daily challenge of that local day. */
  daily?: { day: number };
}
export interface EventInput {
  /** 'reveal' and 'daily' affect progress; clarification costs arrive on the attempts (`assist`); 'checkpoint' is a record only. */
  kind: 'reveal' | 'clarify' | 'daily' | 'checkpoint';
  questionId: string;
  ts: number;
  /** 'daily': the local day whose challenge this question is. */
  day?: number;
}

export interface AttemptXp {
  xp: number;
  /** Short reasons shown next to the XP ("first try +50%", "hint: max 75%"). */
  reasons: string[];
}
export interface Mastery {
  /** 0..1, or null without evidence. */
  value: number | null;
  questions: number;
  types: number;
  mastered: boolean;
}
export interface ConceptProgress extends Mastery {
  id: string;
  title: string;
  stage: Stage;
  prerequisites: string[];
  /** First time it was mastered (sticky: unlocks never relock). */
  masteredAt: number | null;
  /** Locked until these prerequisites (titles) are mastered. Prerequisites without questions never block. */
  lockedBy: string[];
  answered: number;
  total: number;
  lessonId: string | null;
}
export interface StageProgress {
  stage: Stage;
  unlocked: boolean;
  /** Average of this stage's concepts (their stage questions only), or null without evidence. */
  mastery: number | null;
  clearedAt: number | null;
  /** Unlock text for a locked stage. */
  requirement: string | null;
  hasQuestions: boolean;
  /** Each concept with questions in this stage, measured on this stage's questions only. */
  concepts: StageConcept[];
}
export interface StageConcept extends Mastery {
  id: string;
  title: string;
  masteredAt: number | null;
  answered: number;
  total: number;
  /** What this stage asks of the concept: the rule's 3 questions of 2 kinds, or fewer when the stage has fewer to ask (see masteryOf). */
  minQuestions: number;
  minTypes: number;
}
export interface Achievement {
  id: string;
  title: string;
  description: string;
  at: number | null;
}
/** Something worth a toast: level-up, concept mastered, achievement. */
export interface Milestone {
  key: string;
  text: string;
  ts: number;
}
export interface ProgressSnapshot {
  xp: { total: number; level: number; intoLevel: number; forLevel: number };
  attempts: Record<number, AttemptXp>;
  concepts: Record<string, ConceptProgress>;
  stages: StageProgress[];
  streak: { days: number; activeToday: boolean; freezeUsedThisWeek: boolean };
  reviews: { due: string[]; nextDue: number | null; cards: Record<string, { due: number; card: Card }> };
  achievements: Achievement[];
  milestones: Milestone[];
  /** A milestone happened today (the homepage mascot cheers). */
  celebrate: boolean;
}

export type Access = { kind: 'open' } | { kind: 'readonly' | 'hidden'; requirement: string };

const STAGES: Stage[] = [1, 2, 3, 4];
/** Answered by navigating the code in The Study. */
export const NAV_TYPES: ReadonlySet<QuestionType> = new Set(['click_line', 'click_function', 'ordered_trace']);
const DAY = 86_400_000;

// ---- small pure helpers (exported for tests) ----

export const hintCap = (hints: number) => Math.max(RULES.hintCapFloor, 1 - RULES.hintCapStep * hints);
/** Score that counts as evidence: each hint caps it. */
export const evidenceScore = (score: number, hints: number) => Math.min(score, hintCap(hints));

/** Total XP needed to reach a level (L1 0, L2 100, L3 300, ...). */
export const levelFloor = (level: number) => (RULES.levelStep * level * (level - 1)) / 2;
export function levelFor(total: number): number {
  let n = 1;
  while (levelFloor(n + 1) <= total) n++;
  return n;
}

/** Local calendar day as a day count (so day arithmetic ignores DST). */
export function dayNumber(ts: number): number {
  const d = new Date(ts);
  return Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / DAY);
}
/** Monday-based week of a day number (day 0 = Thursday 1970-01-01). */
const weekOf = (day: number) => Math.floor((day + 3) / 7);

/** Streak at `today`: active days count, a missed day uses the week's freeze, otherwise resets. Today not over yet. */
export function streakAt(activeDays: ReadonlySet<number>, today: number) {
  let days = 0;
  const frozen = new Map<number, number>();
  if (activeDays.size) {
    for (let d = Math.min(...activeDays); d <= today; d++) {
      if (activeDays.has(d)) days++;
      else if (d === today) break;
      else if (days > 0 && (frozen.get(weekOf(d)) ?? 0) < RULES.freezesPerWeek) frozen.set(weekOf(d), (frozen.get(weekOf(d)) ?? 0) + 1);
      else days = 0;
    }
  }
  return { days, activeToday: activeDays.has(today), freezeUsedThisWeek: (frozen.get(weekOf(today)) ?? 0) > 0 };
}

/**
 * What mastery asks of a concept: RULES.masteryMinQuestions questions of RULES.masteryMinTypes kinds, or fewer when the
 * place it is judged in (one stage) has fewer to ask: a Stage 2 or 3 concept practised by one or two questions is mastered
 * by getting all of them right, instead of being impossible to clear. No effect where the stage has enough (every track
 * before React and Rust).
 */
export const needOf = (available?: { questions: number; types: number }) => ({
  questions: Math.min(RULES.masteryMinQuestions, available?.questions ?? Infinity),
  types: Math.min(RULES.masteryMinTypes, available?.types ?? Infinity),
});
/** The auto-graded questions of a stage: free-text answers are graded by a tutor that may be offline, so they never gate a stage. */
const gradedOf = (qs: Question[]) => qs.filter((q) => q.type !== 'free_text');
const availableOf = (qs: Question[]) => {
  const g = gradedOf(qs);
  return { questions: g.length, types: new Set(g.map((q) => q.type)).size };
};

/** Recency-weighted mastery over each question's latest evidence. */
export function masteryOf(entries: { e: number; ts: number; type: QuestionType }[], available?: { questions: number; types: number }): Mastery {
  if (!entries.length) return { value: null, questions: 0, types: 0, mastered: false };
  const ref = Math.max(...entries.map((x) => x.ts));
  let sum = 0;
  let wsum = 0;
  for (const x of entries) {
    const w = 0.5 ** ((ref - x.ts) / (RULES.masteryHalfLifeDays * DAY));
    sum += w * x.e;
    wsum += w;
  }
  const value = sum / wsum;
  const types = new Set(entries.map((x) => x.type)).size;
  const mastered =
    value >= RULES.masteryThreshold - 1e-9 && entries.length >= needOf(available).questions && types >= needOf(available).types;
  return { value, questions: entries.length, types, mastered };
}

export const ratingFor = (e: number): Grade => (e >= 1 ? Rating.Good : e > 0 ? Rating.Hard : Rating.Again);
const scheduler = fsrs(generatorParameters({ enable_fuzz: false, enable_short_term: false }));

export const stageRequirement = (stage: Stage) => `Master Stage ${stage - 1} at ${pct(RULES.masteryThreshold)}`;
export const conceptRequirement = (titles: string[]) => `Master ${titles.join(' and ')} at ${pct(RULES.masteryThreshold)}`;

const ACHIEVEMENTS: Omit<Achievement, 'at'>[] = [
  { id: 'first-correct', title: 'First correct answer', description: 'Answer any question fully right.' },
  { id: 'first-mastered', title: 'First concept mastered', description: 'Master any concept.' },
  { id: 'stage-1-cleared', title: 'Stage 1 cleared', description: 'Master every Stage 1 concept.' },
  { id: 'stage-2-cleared', title: 'Stage 2 cleared', description: 'Master every concept in Stage 2.' },
  { id: 'stage-3-cleared', title: 'Stage 3 cleared', description: 'Master every concept in Stage 3.' },
  { id: 'streak-7', title: '7-day streak', description: `Answer something on ${RULES.streakAchievementDays} days in a row.` },
];

// ---- the replay ----

export function computeProgress(pack: ContentPack, attemptsIn: AttemptInput[], eventsIn: EventInput[], now: number): ProgressSnapshot {
  const questions = new Map(pack.questions.map((q) => [q.id, q]));
  // Pending, held and unresolved rubric grades never count (and never penalize) until they are final.
  const attempts = attemptsIn.filter((a) => questions.has(a.questionId) && attemptCounts(a)).sort((a, b) => a.ts - b.ts || a.id - b.id);
  const reveals = new Map<string, number[]>();
  // The daily challenge of each day: the first 'daily' event for that day (one per day across tracks).
  const dailyOf = new Map<number, string>();
  for (const e of [...eventsIn].sort((a, b) => a.ts - b.ts)) {
    if (e.kind === 'reveal') reveals.set(e.questionId, [...(reveals.get(e.questionId) ?? []), e.ts]);
    if (e.kind === 'daily' && e.day !== undefined && !dailyOf.has(e.day)) dailyOf.set(e.day, e.questionId);
  }
  const dailyPaid = new Set<number>();

  const questionsOf = (conceptId: string, stage?: Stage) =>
    [...questions.values()].filter((q) => q.conceptIds.includes(conceptId) && (stage === undefined || q.stage === stage));

  const best = new Map<string, number>();
  const seen = new Set<string>();
  const latest = new Map<string, { e: number; ts: number }>();
  const lastReview = new Map<string, number>();
  const repeatXpByDay = new Map<number, number>();
  const cards = new Map<string, Card>();
  const masteredAt = new Map<string, number>();
  const stageMasteredAt = new Map<string, number>();
  const activeDays = new Set<number>();
  const achieved = new Map<string, number>();
  const milestones: Milestone[] = [];
  const out: Record<number, AttemptXp> = {};
  let total = 0;

  const evidence = (qs: Question[]) =>
    qs.flatMap((q) => {
      const l = latest.get(q.id);
      return l ? [{ ...l, type: q.type }] : [];
    });
  const dueDay = (c: Card) => dayNumber(c.due.getTime());

  for (const a of attempts) {
    const q = questions.get(a.questionId)!;
    const day = dayNumber(a.ts);
    if (!activeDays.has(day)) {
      activeDays.add(day);
      if (!achieved.has('streak-7') && streakAt(activeDays, day).days >= RULES.streakAchievementDays) achieved.set('streak-7', a.ts);
    }

    const card = a.review && q.conceptIds.includes(a.review.conceptId) ? cards.get(a.review.conceptId) : undefined;
    const isReview = !!card && dueDay(card) <= day;
    const lastReveal = Math.max(-Infinity, ...(reveals.get(q.id) ?? []).filter((t) => t < a.ts));
    const blocked = !isReview && lastReveal > (lastReview.get(q.id) ?? -Infinity);
    if (isReview) lastReview.set(q.id, a.ts);
    const firstEver = !seen.has(q.id);
    seen.add(q.id);
    if (blocked) {
      out[a.id] = { xp: 0, reasons: ['no XP after Show answer until it comes back in a review'] };
      continue;
    }

    // XP
    const help = a.hintsUsed + (a.assist ?? 0);
    const e = evidenceScore(a.score, help);
    const base = RULES.xpPerDifficulty * q.difficulty;
    const prev = best.get(q.id) ?? 0;
    const reasons: string[] = [];
    let xp: number;
    if (isReview) {
      xp = Math.floor(base * e);
      reasons.push('review');
    } else if (prev >= 1) {
      const used = repeatXpByDay.get(day) ?? 0;
      const raw = Math.floor(base * e * RULES.repeatShare);
      xp = Math.max(0, Math.min(raw, RULES.repeatDailyCap - used));
      repeatXpByDay.set(day, used + xp);
      reasons.push(`repeat: ${pct(RULES.repeatShare)}`);
      if (xp < raw) reasons.push('daily repeat cap reached');
    } else {
      const firstTry = firstEver && e >= 1;
      xp = Math.floor(base * Math.max(0, e - prev) * (firstTry ? 1 + RULES.noveltyBonus : 1));
      if (firstTry) reasons.push(`first try +${pct(RULES.noveltyBonus)}`);
      else if (prev > 0) reasons.push('improvement only');
    }
    // Daily challenge: +bonus once per day, for a fully correct answer to that day's question, given that day.
    if (a.daily && a.daily.day === day && dailyOf.get(day) === q.id && a.score === 1 && !dailyPaid.has(day)) {
      dailyPaid.add(day);
      xp += RULES.dailyBonus;
      reasons.push(`daily challenge +${RULES.dailyBonus}`);
    }
    if (a.hintsUsed > 0 && !a.assist) reasons.push(`hint${a.hintsUsed > 1 ? 's' : ''}: max ${pct(hintCap(a.hintsUsed))}`);
    else if (a.assist) reasons.push(`${a.hintsUsed ? 'hints and ' : ''}clarifications: max ${pct(hintCap(help))}`);
    out[a.id] = { xp, reasons };
    const before = levelFor(total);
    total += xp;
    const after = levelFor(total);
    for (let l = before + 1; l <= after; l++) milestones.push({ key: `level:${l}`, text: `Level ${l}!`, ts: a.ts });

    best.set(q.id, Math.max(prev, e));
    latest.set(q.id, { e, ts: a.ts });
    if (a.score === 1 && !achieved.has('first-correct')) achieved.set('first-correct', a.ts);

    // FSRS: a concept's card starts at its first attempt; afterwards only due reviews move it.
    for (const c of q.conceptIds) {
      const existing = cards.get(c);
      if (!existing) cards.set(c, scheduler.next(createEmptyCard(new Date(a.ts)), new Date(a.ts), ratingFor(e)).card);
      else if (isReview && c === a.review!.conceptId) cards.set(c, scheduler.next(existing, new Date(a.ts), ratingFor(e)).card);
    }

    // Mastery (sticky first-mastered times for unlocks).
    for (const c of q.conceptIds) {
      if (!masteredAt.has(c) && masteryOf(evidence(questionsOf(c))).mastered) {
        masteredAt.set(c, a.ts);
        const title = pack.concepts.find((x) => x.id === c)?.title ?? c;
        milestones.push({ key: `mastered:${c}`, text: `Mastered: ${title}`, ts: a.ts });
      }
      const k = `${c}|${q.stage}`;
      if (!stageMasteredAt.has(k)) {
        const inStage = questionsOf(c, q.stage);
        if (masteryOf(evidence(inStage), availableOf(inStage)).mastered) stageMasteredAt.set(k, a.ts);
      }
    }
  }

  // Concepts
  const concepts: Record<string, ConceptProgress> = {};
  const hasQuestions = (c: string) => questionsOf(c).length > 0;
  for (const c of pack.concepts) {
    const qs = questionsOf(c.id);
    const m = masteryOf(evidence(qs));
    concepts[c.id] = {
      ...m,
      id: c.id,
      title: c.title,
      stage: c.stage,
      prerequisites: c.prerequisites,
      masteredAt: masteredAt.get(c.id) ?? null,
      lockedBy: c.prerequisites
        .filter((p) => hasQuestions(p) && !masteredAt.has(p))
        .map((p) => pack.concepts.find((x) => x.id === p)?.title ?? p),
      answered: qs.filter((q) => seen.has(q.id)).length,
      total: qs.length,
      lessonId: pack.lessons.find((l) => l.conceptId === c.id)?.id ?? null,
    };
  }

  // Stages
  const stages: StageProgress[] = [];
  for (const s of STAGES) {
    // A concept is practised in a stage when the stage has an auto-graded question on it (free-text-only concepts do not gate).
    const inStage = pack.concepts.filter((c) => gradedOf(questionsOf(c.id, s)).length > 0);
    const times = inStage.map((c) => stageMasteredAt.get(`${c.id}|${s}`));
    const cleared = times.every((t) => t !== undefined);
    const clearedAt = inStage.length && cleared ? Math.max(...(times as number[])) : null;
    const stageConcepts: StageConcept[] = inStage.map((c) => {
      const qs = questionsOf(c.id, s);
      const need = needOf(availableOf(qs));
      return {
        ...masteryOf(evidence(qs), availableOf(qs)),
        id: c.id,
        title: c.title,
        masteredAt: stageMasteredAt.get(`${c.id}|${s}`) ?? null,
        answered: qs.filter((q) => seen.has(q.id)).length,
        total: qs.length,
        minQuestions: need.questions,
        minTypes: need.types,
      };
    });
    const values = stageConcepts.map((c) => c.value);
    const prev = stages[stages.length - 1];
    // Stages without questions never block (cleared = vacuously true).
    const unlocked = s === 1 || (!!prev && prev.unlocked && (prev.clearedAt !== null || !prev.hasQuestions));
    stages.push({
      stage: s,
      unlocked,
      mastery: values.some((v) => v !== null) ? values.reduce<number>((t, v) => t + (v ?? 0), 0) / values.length : null,
      clearedAt,
      requirement: unlocked ? null : stageRequirement(s),
      hasQuestions: inStage.length > 0,
      concepts: stageConcepts,
    });
    if (clearedAt !== null && s <= 3) achieved.set(`stage-${s}-cleared`, clearedAt);
  }

  const firstMastered = Math.min(...masteredAt.values());
  if (Number.isFinite(firstMastered)) achieved.set('first-mastered', firstMastered);
  const achievements = ACHIEVEMENTS.map((x) => ({ ...x, at: achieved.get(x.id) ?? null }));
  for (const x of achievements) if (x.at !== null) milestones.push({ key: `achievement:${x.id}`, text: `Achievement: ${x.title}`, ts: x.at });
  milestones.sort((a, b) => a.ts - b.ts);

  // Reviews: due when the card's due day has come and the concept has a question the review screen can ask.
  const today = dayNumber(now);
  const partial = { concepts, stages } as Pick<ProgressSnapshot, 'concepts' | 'stages'>;
  const reviewCards: ProgressSnapshot['reviews']['cards'] = {};
  for (const [c, card] of cards) if (concepts[c] && reviewPool(pack, partial, c).length) reviewCards[c] = { due: card.due.getTime(), card };
  const entries = Object.entries(reviewCards).sort((a, b) => a[1].due - b[1].due || a[0].localeCompare(b[0]));
  const due = entries.filter(([, v]) => dayNumber(v.due) <= today).map(([c]) => c);
  const upcoming = entries.find(([, v]) => dayNumber(v.due) > today);

  const level = levelFor(total);
  return {
    xp: { total, level, intoLevel: total - levelFloor(level), forLevel: levelFloor(level + 1) - levelFloor(level) },
    attempts: out,
    concepts,
    stages,
    streak: streakAt(activeDays, today),
    reviews: { due, nextDue: upcoming ? upcoming[1].due : null, cards: reviewCards },
    achievements,
    milestones,
    celebrate: milestones.some((m) => dayNumber(m.ts) === today),
  };
}

// ---- gating and review selection ----

/**
 * Whether a question can be answered: open; readonly (the next locked stage, or a concept whose prerequisites are
 * not mastered: prompt shown, no answer form); hidden (two or more stages ahead: only the lock line).
 */
export function questionAccess(snap: Pick<ProgressSnapshot, 'concepts' | 'stages'>, q: Question): Access {
  const firstLocked = snap.stages.find((s) => !s.unlocked)?.stage;
  if (firstLocked !== undefined && q.stage >= firstLocked) {
    return { kind: q.stage === firstLocked ? 'readonly' : 'hidden', requirement: stageRequirement(q.stage) };
  }
  const blockers = [...new Set(q.conceptIds.flatMap((c) => snap.concepts[c]?.lockedBy ?? []))];
  return blockers.length ? { kind: 'readonly', requirement: conceptRequirement(blockers) } : { kind: 'open' };
}

/** Questions the review screen can ask for a concept: open, answerable without the editor. */
export function reviewPool(pack: ContentPack, snap: Pick<ProgressSnapshot, 'concepts' | 'stages'>, conceptId: string): Question[] {
  return pack.questions.filter(
    (q) => q.conceptIds.includes(conceptId) && q.type !== 'free_text' && !NAV_TYPES.has(q.type) && questionAccess(snap, q).kind === 'open',
  );
}

/** Unsolved questions first, then the least recently seen; ties by stage, difficulty, id. */
export function pickReviewQuestion(
  pool: Question[],
  status: Record<string, { solved: boolean; last: { ts: number } } | undefined>,
): Question | null {
  const key = (q: Question) => [status[q.id]?.solved ? 1 : 0, status[q.id]?.last.ts ?? -Infinity, q.stage, q.difficulty] as const;
  const sorted = [...pool].sort((a, b) => {
    const x = key(a);
    const y = key(b);
    for (let i = 0; i < x.length; i++) if (x[i] !== y[i]) return x[i] < y[i] ? -1 : 1;
    return a.id.localeCompare(b.id);
  });
  return sorted[0] ?? null;
}

// ---- stage overview ----

export interface StageOverview {
  stage: StageProgress;
  /** open: answerable; readonly: the next locked stage; hidden: further ahead (only lock lines). */
  view: 'open' | 'readonly' | 'hidden';
  lessons: { id: string; conceptId: string; title: string; questionIds: string[]; lockedBy: string[] }[];
  /** Questions answered in The Study, grouped by repo, easiest first. */
  exercises: { repoId: string; questions: Question[] }[];
  questionIds: string[];
}

/** What a stage contains and how far along it is. Scales with content: everything is found by stage. */
export function stageOverview(pack: ContentPack, snap: Pick<ProgressSnapshot, 'concepts' | 'stages'>, n: Stage): StageOverview {
  const stage = snap.stages.find((s) => s.stage === n)!;
  const firstLocked = snap.stages.find((s) => !s.unlocked)?.stage;
  const view = stage.unlocked ? 'open' : n === firstLocked ? 'readonly' : 'hidden';
  const inStage = pack.questions.filter((q) => q.stage === n);
  const inLesson = new Set(pack.lessons.flatMap((l) => l.questionIds));
  const lessons = pack.lessons
    .filter((l) => {
      const concept = pack.concepts.find((c) => c.id === l.conceptId);
      const qs = inStage.filter((q) => l.questionIds.includes(q.id));
      return qs.length > 0 || (concept?.stage === n && !l.questionIds.length);
    })
    .map((l) => ({
      id: l.id,
      conceptId: l.conceptId,
      title: pack.concepts.find((c) => c.id === l.conceptId)?.title ?? l.conceptId,
      questionIds: l.questionIds.filter((id) => inStage.some((q) => q.id === id)),
      lockedBy: snap.concepts[l.conceptId]?.lockedBy ?? [],
    }));
  const byRepo = new Map<string, Question[]>();
  for (const q of inStage) if (q.codeRef && !inLesson.has(q.id)) byRepo.set(q.codeRef.repoId, [...(byRepo.get(q.codeRef.repoId) ?? []), q]);
  const exercises = [...byRepo].map(([repoId, qs]) => ({
    repoId,
    questions: qs.sort((a, b) => a.difficulty - b.difficulty || a.id.localeCompare(b.id)),
  }));
  return { stage, view, lessons, exercises, questionIds: inStage.map((q) => q.id) };
}

// ---- developer unlock ----

/**
 * Testing aid: every stage open and no concept locks, so any lesson, question or boss can be played. Mastery, XP and
 * everything else are computed exactly as usual; only the gates are lifted.
 */
export function unlockAll(snap: ProgressSnapshot): ProgressSnapshot {
  return {
    ...snap,
    stages: snap.stages.map((s) => ({ ...s, unlocked: true, requirement: null })),
    concepts: Object.fromEntries(Object.entries(snap.concepts).map(([k, c]) => [k, { ...c, lockedBy: [] }])),
  };
}
