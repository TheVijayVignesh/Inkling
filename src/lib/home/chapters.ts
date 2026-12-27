// The Stage 1 concept index as data: lessons grouped by chapter (one group for a pack without chapters), each row with
// its state, sub-line and the one button it gets. Pure, so the rules can be unit-tested without the DOM.
import { RULES } from '../progress/rules';
import type { StageConcept, StageOverview } from '../progress/engine';
import type { Chapter, ContentPack } from '../types';

export type RowAction = 'Review' | 'Continue' | 'Start' | 'Read';
export type RowMark = 'mastered' | 'progress' | 'todo';

export interface LessonRow {
  id: string;
  title: string;
  conceptId: string;
  concept?: StageConcept;
  lockedBy: string[];
  questionIds: string[];
  /** Lesson parts in it (steps), and checks solved of its questions. */
  steps: number;
}

export interface ChapterGroup {
  /** Null for a pack without chapters: a single group, "All concepts". */
  n: number | null;
  title: string;
  blurb: string;
  needs?: Chapter['needs'];
  rows: LessonRow[];
  /** Questions in the chapter checkpoint. */
  checks: number;
}

/** Stage 1's lessons, grouped by chapter. */
export function chapterGroups(pack: ContentPack, ov: StageOverview, checkpointSize: (chapter: number) => number): ChapterGroup[] {
  const rows: (LessonRow & { chapter?: number })[] = ov.lessons.map((l) => ({
    id: l.id,
    title: l.title,
    conceptId: l.conceptId,
    concept: ov.stage.concepts.find((c) => c.id === l.conceptId),
    lockedBy: l.lockedBy,
    questionIds: l.questionIds,
    steps: pack.lessons.find((x) => x.id === l.id)?.steps?.length ?? 0,
    chapter: pack.concepts.find((c) => c.id === l.conceptId)?.chapter,
  }));
  const chs = (pack.chapters ?? []).filter((h) => h.stage === 1);
  if (!chs.length) return [{ n: null, title: 'All concepts', blurb: '', rows, checks: 0 }];
  return chs.map((h) => ({ n: h.n, title: h.title, blurb: h.blurb, needs: h.needs, rows: rows.filter((r) => r.chapter === h.n), checks: checkpointSize(h.n) }));
}

export const isMastered = (r: LessonRow) => !!r.concept?.mastered;

/** In progress: something answered or read. */
export const isStarted = (r: LessonRow, solved: number, partsRead: number) => !!r.concept?.answered || solved > 0 || partsRead > 0;

export function rowMark(r: LessonRow, solved: number, partsRead: number): RowMark {
  return isMastered(r) ? 'mastered' : isStarted(r, solved, partsRead) ? 'progress' : 'todo';
}

/** The one button: Review once mastered; Read where answering is not open yet (the stage or a prerequisite is locked). */
export function rowAction(r: LessonRow, view: StageOverview['view'], solved: number, partsRead: number): RowAction {
  if (view !== 'open' || r.lockedBy.length) return 'Read';
  if (isMastered(r)) return 'Review';
  return isStarted(r, solved, partsRead) ? 'Continue' : 'Start';
}

const pct = (v: number | null) => (v === null ? null : `${Math.round(v * 100)}%`);
export const threshold = `${Math.round(RULES.masteryThreshold * 100)}%`;

/** Mastery %, shown once there is enough evidence for it to mean something (one right answer is not "100%"). */
export function shownMastery(c?: Pick<StageConcept, 'mastered' | 'questions' | 'value' | 'minQuestions'>): string | null {
  return c && (c.mastered || c.questions >= c.minQuestions) ? pct(c.value) : null;
}

/** The small line under a lesson's title. */
export function rowSub(r: LessonRow, partsRead: number): string {
  const m = shownMastery(r.concept);
  if (isMastered(r)) return m ? `Mastery ${m}` : 'Mastered';
  if (m) return `Mastery ${m} · needs ${threshold}`;
  if (r.concept?.answered) {
    const c = r.concept;
    return `Needs ${threshold} over ${c.minQuestions} checks${c.minTypes > 1 ? ` of ${c.minTypes} kinds` : ''} · ${c.questions} answered`;
  }
  if (partsRead > 0 && r.steps > 0) return `Read ${Math.round(Math.min(1, partsRead / r.steps) * 100)}%`;
  return r.lockedBy.length ? `after ${r.lockedBy.join(' and ')}` : '';
}
