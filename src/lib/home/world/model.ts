// What the mainland map shows for each track and for the learner, from plain props. Pure, so it is unit-tested.
//
// Progress is shown two ways and only these two (activity on the map never depends on it):
// - a small flag at each landmark: a bare pole with a "Start" sign before the track is started, a flag one notch
//   higher per stage cleared while in progress, a gold flag with a star once all four stages are cleared;
// - the name plate: a four-segment meter that fills with ink per stage cleared, one line of text, plain paper before
//   the start and a gold stamp at the end; reviews due and an open boss are small badges on it.

export interface MapTrack {
  id: string;
  name: string;
  /** False when the track's content is missing from this build (shown, but not a link). */
  available: boolean;
  /** Any XP or answer in the track. */
  started: boolean;
  /** Stages cleared, 0 to 4. */
  stagesCleared: number;
  /** Concepts mastered and the track's total. */
  mastered: number;
  concepts: number;
  level: number;
  reviewsDue: number;
  /** Stage 4 is open and its boss not yet beaten. */
  bossOpen: boolean;
  /** Best boss rank once the track is finished (S, A, B or C), else null. */
  rank: string | null;
}

export interface ContinueTo {
  trackId: string;
  /** "Read a file" (the next lesson's or chapter's title). */
  title: string;
  /** Stage number of the next lesson. */
  stage: number;
  href: string;
}

export interface LearnerSummary {
  level: number;
  streak: number;
  /** Where Continue goes (the learner's track's next lesson), or null for a fresh learner. */
  continueTo: ContinueTo | null;
  daily: { href: string; bonus: number; done: boolean } | null;
  bossesBeaten: number;
  /** Bosses beaten at rank S. */
  rankS: number;
  /** Bosses beaten below rank S (a rematch could raise them). */
  rematchable: number;
}

export type TrackState = 'new' | 'progress' | 'done';

export const trackState = (t: MapTrack): TrackState => (t.stagesCleared >= 4 ? 'done' : t.started ? 'progress' : 'new');

/** Meter segment: cleared (ink), the stage being worked on (hatched), or empty. */
export type Segment = 'ink' | 'part' | 'empty';

export interface PlateView {
  state: TrackState;
  segments: Segment[];
  /** "Not started", "Stage 2 · 15 of 40", "Cleared · rank A". */
  text: string;
  /** Read out with the plate, after the text. */
  detail: string;
  due: number;
  boss: boolean;
}

export function plateView(t: MapTrack): PlateView {
  const state = trackState(t);
  const cleared = Math.max(0, Math.min(4, Math.floor(t.stagesCleared)));
  const segments: Segment[] = [0, 1, 2, 3].map((i) => (i < cleared ? 'ink' : i === cleared && state === 'progress' ? 'part' : 'empty'));
  const text = !t.available
    ? 'Not in this build'
    : state === 'new'
      ? 'Not started'
      : state === 'done'
        ? `Cleared${t.rank ? ` · rank ${t.rank}` : ''}`
        : `Stage ${cleared + 1} · ${t.mastered} of ${t.concepts}`;
  // Read out after the name and the plate's text, so the link's name says the track, its state and its progress.
  const concepts = `${t.concepts} ${t.concepts === 1 ? 'concept' : 'concepts'}`;
  const detail = !t.available
    ? ''
    : state === 'new'
      ? concepts
      : state === 'progress'
        ? `in progress, ${cleared} of 4 stages cleared, ${t.mastered} of ${concepts} mastered, level ${t.level}`
        : `all 4 stages cleared, ${concepts}, level ${t.level}`;
  return { state, segments, text, detail, due: t.reviewsDue, boss: t.bossOpen && state !== 'done' };
}

export interface FlagView {
  kind: 'pole' | 'flag' | 'gold';
  /** Notch 0 (bottom) to 3; the gold flag flies at the top. */
  notch: number;
}

export function flagView(t: MapTrack): FlagView {
  const state = trackState(t);
  if (state === 'new') return { kind: 'pole', notch: 0 };
  if (state === 'done') return { kind: 'gold', notch: 4 };
  return { kind: 'flag', notch: Math.max(0, Math.min(3, Math.floor(t.stagesCleared))) };
}

/** The strip above the map, in the board's four states. */
export type StripState = 'fresh' | 'mid' | 'review' | 'all';

export function stripState(tracks: readonly MapTrack[], currentId: string | null, s: LearnerSummary): StripState {
  const live = tracks.filter((t) => t.available);
  if (live.length && live.every((t) => trackState(t) === 'done')) return 'all';
  if (!live.some((t) => t.started) || !currentId) return 'fresh';
  const cur = tracks.find((t) => t.id === currentId);
  if (cur && trackState(cur) === 'done') return 'review';
  return s.continueTo ? 'mid' : 'fresh';
}

/** The suggested-order routes, drawn as roads on the map (scenery.ts ROADS, in the same order). */
export const ROUTES: readonly (readonly [string, string])[] = [
  ['js', 'svelte'],
  ['js', 'react'],
  ['c', 'cpp'],
  ['cpp', 'rust'],
];

/**
 * Where a learner who has just cleared `fromId` goes next: the first track not started yet that a route leads to
 * from it (JavaScript: Svelte, then React; C: C++; C++: Rust), else, where no route leads out or every one is
 * taken, the first track not started yet in trail order. Only tracks in this build count. Null when none is left.
 */
export function nextIsland(tracks: readonly MapTrack[], fromId: string): { track: MapTrack; onRoute: boolean } | null {
  const open = (t: MapTrack | undefined): t is MapTrack => !!t && t.available && t.id !== fromId && trackState(t) === 'new';
  const routed = ROUTES.filter(([a]) => a === fromId).map(([, b]) => tracks.find((t) => t.id === b)).find(open);
  if (routed) return { track: routed, onRoute: true };
  const any = trailOrder(tracks).find(open);
  return any ? { track: any, onRoute: false } : null;
}

/** Reading and tab order: each route in order, then the islands (JavaScript, Svelte, React, SQL, C, C++, Rust, Python). */
export const TRAIL: readonly string[] = ['js', 'svelte', 'react', 'sql', 'c', 'cpp', 'rust', 'py'];

export function trailOrder<T extends { id: string }>(tracks: readonly T[]): T[] {
  const rank = (id: string) => {
    const i = TRAIL.indexOf(id);
    return i < 0 ? TRAIL.length : i;
  };
  return [...tracks].sort((a, b) => rank(a.id) - rank(b.id));
}

/** The islands suggested to a newcomer, best first (the strip offers the same two). */
export const FIRST_ISLANDS: readonly string[] = ['py', 'js'];

export interface NextStep {
  /** True for a learner with nothing started: "Get started" rather than "Get back into it". */
  fresh: boolean;
  href: string;
  /** What the link leads to, in a few words. */
  note: string;
}

/**
 * Where the learner goes next, by the same rule as the strip's main link in each of its states: a newcomer to the
 * first suggested island in this build, mid-track to Continue, after a cleared track to its reviews or the next
 * island, and with everything cleared to whatever is due.
 */
export function nextStep(tracks: readonly MapTrack[], currentId: string | null, s: LearnerSummary): NextStep {
  const state = stripState(tracks, currentId, s);
  const cur = tracks.find((t) => t.id === currentId);
  const due = tracks.filter((t) => t.reviewsDue > 0);
  const plural = (n: number) => `${n} ${n === 1 ? 'review' : 'reviews'} due`;
  if (state === 'mid' && cur && s.continueTo) return { fresh: false, href: s.continueTo.href, note: `${cur.name} · Stage ${s.continueTo.stage} · ${s.continueTo.title}` };
  if (state === 'review' && cur) {
    if (cur.reviewsDue > 0) return { fresh: false, href: `#/review?track=${cur.id}`, note: `${cur.name} · ${plural(cur.reviewsDue)}` };
    const next = nextIsland(tracks, cur.id)?.track;
    return { fresh: false, href: `#/track?track=${next?.id ?? cur.id}`, note: next ? `On to ${next.name}` : `${cur.name}, cleared` };
  }
  if (state === 'all') {
    if (due.length) return { fresh: false, href: `#/review?track=${due[0].id}`, note: `${due[0].name} · ${plural(due[0].reviewsDue)}` };
    if (s.daily && !s.daily.done) return { fresh: false, href: s.daily.href, note: 'The daily challenge' };
    return { fresh: false, href: '#/gallery/bosses', note: 'The boss gallery, for a rematch' };
  }
  const live = tracks.filter((t) => t.available);
  const first = FIRST_ISLANDS.map((id) => live.find((t) => t.id === id)).find((t) => !!t) ?? live[0];
  return { fresh: true, href: first ? `#/track?track=${first.id}` : '#/', note: first ? `${first.name}: ${first.id === 'py' ? 'the gentlest start' : 'a good place to start'}` : 'Pick any island' };
}
