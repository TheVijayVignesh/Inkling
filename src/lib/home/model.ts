// Homepage view model. Pure, so it can be unit-tested without the DOM.
// Stage locks and mastery come from the progress engine; bosses are placeholders until M6.
import type { Attempt, ContentPack, Stage } from '../types';
import { stageRequirement, type StageProgress } from '../progress/engine';

export type MascotPose = 'idle' | 'cheering' | 'thinking' | 'sleeping' | 'fighting';

export interface StageCard {
  stage: Stage;
  title: string;
  locked: boolean;
  /** Shown on locked stages. */
  requirement?: string;
  /** 0-100, or null without evidence. */
  mastery: number | null;
  cleared: boolean;
}

export interface ContinueTarget {
  kind: 'start' | 'resume';
  lessonId: string;
  title: string;
  stage: Stage;
}

export const STAGE_TITLES: Record<Stage, string> = {
  1: 'Concepts',
  2: 'Read a file',
  3: 'Small codebase',
  4: 'Boss fight',
};

/** Stage panels from the progress snapshot; before it loads, only Stage 1 shows as open. */
export function stageCards(stages?: StageProgress[]): StageCard[] {
  return ([1, 2, 3, 4] as Stage[]).map((stage) => {
    const s = stages?.find((x) => x.stage === stage);
    const locked = s ? !s.unlocked : stage > 1;
    return {
      stage,
      title: STAGE_TITLES[stage],
      locked,
      requirement: locked ? stageRequirement(stage) : undefined,
      mastery: s?.mastery == null ? null : Math.round(s.mastery * 100),
      cleared: s?.clearedAt != null,
    };
  });
}

/** Resume the lesson of the most recent attempt; otherwise start the first lesson. */
export function continueTarget(pack: ContentPack, recent: Pick<Attempt, 'questionId'>[]): ContinueTarget | null {
  const titleOf = (conceptId: string) => pack.concepts.find((c) => c.id === conceptId);
  for (const a of recent) {
    const lesson = pack.lessons.find((l) => l.questionIds.includes(a.questionId));
    const concept = lesson && titleOf(lesson.conceptId);
    if (lesson && concept) return { kind: 'resume', lessonId: lesson.id, title: concept.title, stage: concept.stage };
  }
  const first = pack.lessons[0];
  const concept = first && titleOf(first.conceptId);
  return first && concept ? { kind: 'start', lessonId: first.id, title: concept.title, stage: concept.stage } : null;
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
