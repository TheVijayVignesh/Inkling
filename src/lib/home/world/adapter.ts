// Maps the app's real progress (the engine's snapshots, src/lib/progress/engine.ts) to the mainland map's plain props.
// The start page (src/routes/WorldMapPage.svelte) feeds the map, the strip and the nav streak through these.
import type { ProgressSnapshot } from '../../progress/engine';
import type { ContinueTo, LearnerSummary, MapTrack } from './model';

type Snap = Pick<ProgressSnapshot, 'xp' | 'concepts' | 'stages' | 'reviews'>;

export interface TrackExtras {
  /** The track's content is in this build. */
  available: boolean;
  /** Best rank of a finished boss run in this track, or null before one. */
  bossRank?: string | null;
  /** The track has bosses (its pack's issues). Stage 4 holds no questions, so it is cleared by a boss run, not by answers. */
  hasBoss?: boolean;
}

/**
 * Stages cleared, counted in order from Stage 1: a stage counts once cleared, and a stage with no questions counts as
 * soon as the ones before it do (nothing to clear), except a boss stage still waiting for its first boss run
 * (`bossPending`): with real content Stage 4 holds bosses, not questions, so it is cleared by beating one.
 */
export function stagesCleared(snap: Pick<ProgressSnapshot, 'stages'>, bossPending = false): number {
  let n = 0;
  for (const stage of [1, 2, 3, 4]) {
    const s = snap.stages.find((x) => x.stage === stage);
    if (s && (s.clearedAt !== null || (!s.hasQuestions && !(stage === 4 && bossPending)))) n++;
    else break;
  }
  return n;
}

export function mapTrackFrom(id: string, name: string, snap: Snap | undefined, extras: TrackExtras): MapTrack {
  if (!snap) {
    return { id, name, available: extras.available, started: false, stagesCleared: 0, mastered: 0, concepts: 0, level: 1, reviewsDue: 0, bossOpen: false, rank: null };
  }
  const concepts = Object.values(snap.concepts);
  const started = snap.xp.total > 0 || concepts.some((c) => c.answered > 0);
  const rank = extras.bossRank ?? null;
  const cleared = started ? stagesCleared(snap, !!extras.hasBoss && !rank) : 0;
  const boss = snap.stages.find((s) => s.stage === 4);
  return {
    id,
    name,
    available: extras.available,
    started,
    stagesCleared: cleared,
    mastered: concepts.filter((c) => c.mastered).length,
    concepts: concepts.length,
    level: snap.xp.level,
    reviewsDue: snap.reviews.due.length,
    // The boss stage is open and no run has finished with a rank yet.
    bossOpen: !!boss?.unlocked && (boss.hasQuestions || !!extras.hasBoss) && !rank && cleared < 4,
    rank: cleared >= 4 ? rank : null,
  };
}

export interface SummaryInput {
  snapshots: readonly Pick<ProgressSnapshot, 'xp' | 'streak'>[];
  continueTo: ContinueTo | null;
  daily: LearnerSummary['daily'];
  /** Best rank per beaten boss, across tracks. */
  bossRanks: readonly string[];
}

/** The learner's strip summary: highest level and longest streak across tracks (the streak counts any track). */
export function summaryFrom(i: SummaryInput): LearnerSummary {
  return {
    level: Math.max(1, ...i.snapshots.map((s) => s.xp.level)),
    streak: Math.max(0, ...i.snapshots.map((s) => s.streak.days)),
    continueTo: i.continueTo,
    daily: i.daily,
    bossesBeaten: i.bossRanks.length,
    rankS: i.bossRanks.filter((r) => r === 'S').length,
    rematchable: i.bossRanks.filter((r) => r !== 'S').length,
  };
}

/**
 * The learner's current track: the track of their most recent attempt, among the tracks that count (in this build and
 * started). Not the last track page opened: looking at a track is not working in it. Null for a learner with no
 * attempts, who is invited to pick a first island instead.
 * `recent` is most recent first; `trackOf` reads a track from a question id.
 */
export function currentTrackId(recent: readonly { questionId: string }[], trackOf: (questionId: string) => string, counts: (id: string) => boolean): string | null {
  for (const a of recent) {
    const id = trackOf(a.questionId);
    if (counts(id)) return id;
  }
  return null;
}

/**
 * Where Continue goes in the current track: the next lesson (`lesson`, from home/model continueTarget), or, once every
 * concept is mastered and the boss is open, the boss stage (going back to the last lesson would teach nothing new).
 */
export function continueToFrom(
  t: Pick<MapTrack, 'id' | 'bossOpen' | 'mastered' | 'concepts'>,
  lesson: { kind: 'start' | 'resume' | 'next'; lessonId: string; title: string; stage: number } | null,
): ContinueTo | null {
  if (t.bossOpen && t.concepts > 0 && t.mastered >= t.concepts) return { trackId: t.id, title: 'Boss fight', stage: 4, href: `#/stage?n=4&track=${t.id}` };
  if (!lesson) return null;
  return { trackId: t.id, title: lesson.title, stage: lesson.stage, href: lesson.kind === 'start' ? `#/track?track=${t.id}` : `#/lesson?id=${lesson.lessonId}` };
}
