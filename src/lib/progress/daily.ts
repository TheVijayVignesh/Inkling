// Daily challenge (M9; docs/DECISIONS.md "M9"): one short optional question a day, from material the learner has
// unlocked in the active track. Pure and deterministic: the same inputs and day give the same question; the page
// records the pick as a 'daily' event, which fixes it for the rest of the day (and is what the XP bonus checks).
//   - The kind of question rotates by day: predict the output, understand the code, spot the bug, trace the behaviour
//     (falling through to the next kind when the track has none open).
//   - The concept: one that needs reinforcement (lowest mastery) or hasn't been practised for longest; once anything
//     has been practised, only practised concepts are candidates (reinforcement, not new material).
//   - The question: unsolved before solved, then not answered recently; ties broken by a hash of the day.
import type { ContentPack, Question, QuestionType } from '../types';
import { questionAccess, type ProgressSnapshot } from './engine';

export const DAILY_KINDS: { id: string; label: string; types: QuestionType[] }[] = [
  { id: 'predict', label: 'Predict the output', types: ['predict_output'] },
  { id: 'understand', label: 'Understand the code', types: ['mcq', 'multi_select'] },
  { id: 'bug', label: 'Spot the bug', types: ['spot_error'] },
  { id: 'trace', label: 'Trace the behaviour', types: ['short_answer', 'fill_blank'] },
];

export interface DailyPick {
  questionId: string;
  conceptId: string;
  kind: (typeof DAILY_KINDS)[number];
}

/** What the picker needs to know about past answers to each question. */
export interface DailyHistory {
  /** Latest answer time per question id. */
  lastTs: Record<string, number>;
  /** Questions ever answered fully correctly. */
  solved: ReadonlySet<string>;
}

const DAY_MS = 86_400_000;

function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

/**
 * Answerable on the daily page: no repo navigation, no rubric grading, no code to fetch. A C, C++ or Python predict question is
 * graded by running the program; it is only offered when the build recorded its output too (`expectedOutput`), so it can
 * be graded even where no runner is available.
 */
export const dailyEligible = (q: Question) =>
  DAILY_KINDS.some((k) => k.types.includes(q.type)) &&
  !(q.type === 'predict_output' && q.codeRef) &&
  !(q.type === 'predict_output' && /^(c|cpp|py)-/.test(q.id) && q.expectedOutput === undefined);

export function pickDaily(pack: ContentPack, snap: Pick<ProgressSnapshot, 'concepts' | 'stages'>, history: DailyHistory, day: number, now: number): DailyPick | null {
  const open = pack.questions.filter((q) => dailyEligible(q) && questionAccess(snap, q).kind === 'open');
  if (!open.length) return null;
  const lastOfConcept = (c: string) =>
    Math.max(-Infinity, ...open.filter((q) => q.conceptIds.includes(c)).map((q) => history.lastTs[q.id] ?? -Infinity));
  for (let i = 0; i < DAILY_KINDS.length; i++) {
    const kind = DAILY_KINDS[(day + i) % DAILY_KINDS.length];
    const pool = open.filter((q) => kind.types.includes(q.type));
    if (!pool.length) continue;
    let concepts = [...new Set(pool.flatMap((q) => q.conceptIds))].filter((c) => snap.concepts[c]);
    const practised = concepts.filter((c) => Number.isFinite(lastOfConcept(c)));
    if (practised.length) concepts = practised;
    if (!concepts.length) continue;
    // Need: weak mastery counts most; days since last practice (up to two weeks) next.
    const need = (c: string) => {
      const m = snap.concepts[c].value ?? 0;
      const last = lastOfConcept(c);
      const idle = Number.isFinite(last) ? Math.min(14, (now - last) / DAY_MS) : 14;
      return (1 - m) * 2 + idle / 7;
    };
    concepts.sort((a, b) => need(b) - need(a) || hash(`${day}:${a}`) - hash(`${day}:${b}`));
    const conceptId = concepts[0];
    const qs = pool
      .filter((q) => q.conceptIds.includes(conceptId))
      .sort(
        (a, b) =>
          Number(history.solved.has(a.id)) - Number(history.solved.has(b.id)) ||
          (history.lastTs[a.id] ?? -Infinity) - (history.lastTs[b.id] ?? -Infinity) ||
          hash(`${day}:${a.id}`) - hash(`${day}:${b.id}`),
      );
    return { questionId: qs[0].id, conceptId, kind };
  }
  return null;
}

/** The kind of a question, for labelling a challenge picked earlier. */
export const dailyKindOf = (q: Question) => DAILY_KINDS.find((k) => k.types.includes(q.type)) ?? DAILY_KINDS[1];
