// Maps the app's real progress (the engine's snapshots, src/lib/progress/engine.ts) to the mainland map's plain props.
// Written and tested ahead of wiring the map into the start page; nothing uses it yet.
import type { ProgressSnapshot } from '../../progress/engine';
import type { ContinueTo, LearnerSummary, MapTrack } from './model';

type Snap = Pick<ProgressSnapshot, 'xp' | 'concepts' | 'stages' | 'reviews'>;

export interface TrackExtras {
  /** The track's content is in this build. */
  available: boolean;
  /** Best rank of a finished boss run in this track, or null before one. */
  bossRank?: string | null;
}

/**
 * Stages cleared, counted in order from Stage 1: a stage counts once cleared, and a stage with no questions counts as
 * soon as the ones before it do (nothing to clear). So a track whose last stage has no questions finishes with the rest.
 */
export function stagesCleared(snap: Pick<ProgressSnapshot, 'stages'>): number {
  let n = 0;
  for (const stage of [1, 2, 3, 4]) {
    const s = snap.stages.find((x) => x.stage === stage);
    if (s && (s.clearedAt !== null || !s.hasQuestions)) n++;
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
  const cleared = started ? stagesCleared(snap) : 0;
  const boss = snap.stages.find((s) => s.stage === 4);
  const rank = extras.bossRank ?? null;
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
    bossOpen: !!boss?.unlocked && !!boss.hasQuestions && !rank && cleared < 4,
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
