// Homepage view model. Pure, so it can be unit-tested without the DOM.
// Stage locks and mastery come from the progress engine; bosses are placeholders until M6.
import type { Attempt, ContentPack, Stage } from '../types';
import { dayNumber, stageRequirement, type ConceptProgress, type StageProgress } from '../progress/engine';

export type MascotPose = 'idle' | 'cheering' | 'thinking' | 'sleeping' | 'fighting';

export interface StageCard {
  stage: Stage;
  title: string;
  locked: boolean;
  /** No progress snapshot yet: the card is a neutral placeholder, neither locked nor open. */
  loading: boolean;
  /** Shown on locked stages. */
  requirement?: string;
  /** 0-100, or null without evidence. */
  mastery: number | null;
  cleared: boolean;
}

export interface ContinueTarget {
  /** start: nothing done yet; resume: the last lesson isn't finished; next: the last one is mastered, so the next. */
  kind: 'start' | 'resume' | 'next';
  lessonId: string;
  title: string;
  stage: Stage;
  /** (M10) The lesson's chapter and its place in it, when the pack has chapters. */
  chapter?: number;
  position?: { index: number; of: number };
}

export const STAGE_TITLES: Record<Stage, string> = {
  1: 'Concepts',
  2: 'Read a file',
  3: 'Small codebase',
  4: 'Boss fight',
};

/**
 * Stage panels from the progress snapshot. Before it loads they are neutral placeholders: guessing Stage 2-4 as
 * locked would flash a lock note at returning learners who have them open.
 */
export function stageCards(stages?: StageProgress[]): StageCard[] {
  return ([1, 2, 3, 4] as Stage[]).map((stage) => {
    const s = stages?.find((x) => x.stage === stage);
    const loading = !stages;
    const locked = s ? !s.unlocked : false;
    return {
      stage,
      title: STAGE_TITLES[stage],
      locked,
      loading,
      requirement: locked ? stageRequirement(stage) : undefined,
      mastery: s?.mastery == null ? null : Math.round(s.mastery * 100),
      cleared: s?.clearedAt != null,
    };
  });
}

/**
 * Resume the lesson of the most recent attempt; once its concept is mastered (when progress is given), the next lesson
 * in course order whose concept isn't mastered. Without history, the first lesson.
 */
export function continueTarget(
  pack: ContentPack,
  recent: Pick<Attempt, 'questionId'>[],
  concepts?: Record<string, Pick<ConceptProgress, 'mastered'>>,
): ContinueTarget | null {
  const conceptOf = (conceptId: string) => pack.concepts.find((c) => c.id === conceptId);
  const target = (kind: ContinueTarget['kind'], at: number): ContinueTarget | null => {
    const lesson = pack.lessons[at];
    const concept = lesson && conceptOf(lesson.conceptId);
    if (!lesson || !concept) return null;
    const t: ContinueTarget = { kind, lessonId: lesson.id, title: concept.title, stage: concept.stage };
    if (concept.chapter !== undefined) {
      const same = pack.lessons.filter((l) => {
        const c = conceptOf(l.conceptId);
        return c?.stage === concept.stage && c.chapter === concept.chapter;
      });
      t.chapter = concept.chapter;
      t.position = { index: same.indexOf(lesson) + 1, of: same.length };
    }
    return t;
  };
  for (const a of recent) {
    const at = pack.lessons.findIndex((l) => l.questionIds.includes(a.questionId));
    if (at < 0 || !conceptOf(pack.lessons[at].conceptId)) continue;
    if (!concepts?.[pack.lessons[at].conceptId]?.mastered) return target('resume', at);
    const order = [...pack.lessons.keys()];
    const next = [...order.slice(at + 1), ...order.slice(0, at)].find((i) => !concepts[pack.lessons[i].conceptId]?.mastered);
    return next === undefined ? target('resume', at) : target('next', next);
  }
  return target('start', 0);
}

export interface ChapterCard {
  n: number;
  title: string;
  blurb: string;
  mastered: number;
  /** Concepts with at least one answer. */
  started: number;
  total: number;
}

/** Stage 1 chapters with their progress (empty when the pack has no chapters). */
export function chapterCards(pack: ContentPack, concepts?: Record<string, Pick<ConceptProgress, 'mastered' | 'answered'>>): ChapterCard[] {
  return (pack.chapters ?? [])
    .filter((h) => h.stage === 1)
    .map((h) => {
      const cs = pack.concepts.filter((c) => c.stage === 1 && c.chapter === h.n);
      return {
        n: h.n,
        title: h.title,
        blurb: h.blurb,
        mastered: cs.filter((c) => concepts?.[c.id]?.mastered).length,
        started: cs.filter((c) => (concepts?.[c.id]?.answered ?? 0) > 0).length,
        total: cs.length,
      };
    });
}

/** The last 7 days, oldest first: whether anything was answered that day (local days, like the streak). */
export function weekActivity(attemptTimes: number[], now: number): { day: number; label: string; active: boolean; count: number }[] {
  const perDay = new Map<number, number>();
  for (const t of attemptTimes) perDay.set(dayNumber(t), (perDay.get(dayNumber(t)) ?? 0) + 1);
  const today = dayNumber(now);
  return Array.from({ length: 7 }, (_, k) => {
    const day = today - 6 + k;
    const date = new Date(now - (6 - k) * 86_400_000);
    return { day, label: date.toLocaleDateString(undefined, { weekday: 'narrow' }), active: perDay.has(day), count: perDay.get(day) ?? 0 };
  });
}

/** What each of Stages 2 to 4 is, in one line (the track page's "Coming up"). */
export const STAGE_BLURBS: Record<2 | 3 | 4, string> = {
  2: 'Questions about one real file at a time in The Study.',
  3: 'Questions that span a small repo in The Study.',
  4: 'Find, trace and explain a real bug in an open-source project.',
};

/** A repo id without its track and stage prefix: "py-s2-humanize" is "humanize". */
export const repoName = (id: string) => id.replace(/^[a-z0-9+]+-s\d-/, '');

/** The first sentence of a briefing, without code markers or the closing full stop. */
export function firstSentence(text?: string): string {
  return text ? text.split(/\.\s/)[0].replaceAll('`', '').replace(/\.$/, '') : '';
}

/** How long ago, in the few words a recent-answers line has room for. */
export function agoText(ts: number, now: number): string {
  const min = Math.max(0, Math.round((now - ts) / 60_000));
  if (min < 1) return 'just now';
  if (min < 60) return `${min} min`;
  if (min < 24 * 60 && sameLocalDay(ts, now)) return `${Math.round(min / 60)} h`;
  const days = dayNumber(now) - dayNumber(ts);
  return days <= 1 ? 'yesterday' : `${days} days`;
}

export function sameLocalDay(a: number, b: number): boolean {
  const x = new Date(a);
  const y = new Date(b);
  return x.getFullYear() === y.getFullYear() && x.getMonth() === y.getMonth() && x.getDate() === y.getDate();
}

export interface PoseInput {
  totalAttempts: number;
  lastAttemptTs?: number;
  reviewsDue: number;
  /** A level-up or streak milestone just happened (M5). */
  celebrate: boolean;
  now: number;
}

/**
 * cheering: something to celebrate; thinking: reviews are due;
 * sleeping: has history but nothing done today; idle: otherwise (including a first visit).
 */
export function mascotPose(p: PoseInput): MascotPose {
  if (p.celebrate) return 'cheering';
  if (p.reviewsDue > 0) return 'thinking';
  if (p.totalAttempts > 0 && (p.lastAttemptTs === undefined || !sameLocalDay(p.lastAttemptTs, p.now))) return 'sleeping';
  return 'idle';
}
