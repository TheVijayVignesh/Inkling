// Today's daily challenge (M9): fixed by the first 'daily' event of the local day (recorded here when the home page or
// the daily page first asks), so it never changes during the day, across tracks, tabs or reloads. Completion is read
// from the attempts tagged with today's day; the engine pays the XP bonus (src/lib/progress/engine.ts).
import type { ContentPack, Question } from '../types';
import type { ProgressStore } from '../store/db';
import { dayNumber, type ProgressSnapshot } from './engine';
import { dailyKindOf, pickDaily } from './daily';

export interface TodayDaily {
  day: number;
  question: Question;
  kind: ReturnType<typeof dailyKindOf>;
  /** Fully correct today (the bonus was earned). */
  done: boolean;
  /** Answered today, not (yet) fully correct. */
  tried: boolean;
}

/**
 * Today's challenge: the recorded one, or a new pick from the active track's open material (recorded now).
 * `packs` are every loaded track's packs (the recorded question may be in another track than the active one).
 */
export async function todayDaily(
  store: ProgressStore,
  packs: ContentPack[],
  active: { pack: ContentPack; snapshot: Pick<ProgressSnapshot, 'concepts' | 'stages'> },
  now = Date.now(),
): Promise<TodayDaily | null> {
  const day = dayNumber(now);
  const findQ = (id: string) => packs.flatMap((p) => p.questions).find((q) => q.id === id);
  const [events, attempts] = await Promise.all([store.allEvents(), store.allAttempts()]);
  let question = events
    .filter((e) => e.kind === 'daily' && e.day === day)
    .map((e) => findQ(e.questionId))
    .find((q): q is Question => !!q);
  if (!question) {
    const lastTs: Record<string, number> = {};
    const solved = new Set<string>();
    for (const a of attempts) {
      lastTs[a.questionId] = Math.max(lastTs[a.questionId] ?? 0, a.ts);
      if (a.score === 1) solved.add(a.questionId);
    }
    const pick = pickDaily(active.pack, active.snapshot, { lastTs, solved }, day, now);
    if (!pick) return null;
    question = findQ(pick.questionId)!;
    await store.recordEvent({ kind: 'daily', questionId: question.id, day, ts: now });
  }
  const today = attempts.filter((a) => a.questionId === question!.id && a.daily?.day === day);
  return { day, question, kind: dailyKindOf(question), done: today.some((a) => a.score === 1), tried: today.length > 0 };
}
