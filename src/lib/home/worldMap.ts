// The world map home page: one island per listed track. Pure (no DOM, no stores), so it is unit-tested.
//
// Islands come from the track list (TRACK_META, its `listed` flag) plus the layout table below. Adding a language is one
// entry in ISLAND_LAYOUT; a listed track without an entry still gets an island in a free slot (autoPlace), never none.
// Paths (`after`) show a suggested order only: every island is open from the start (DECISIONS.md).
import type { ProgressSnapshot } from '../progress/engine';

/** Landmark drawn on an island (src/lib/home/IslandArt.svelte). `hut` is the default for auto-placed islands. */
export type IslandArt = 'palms' | 'lighthouse' | 'windmill' | 'library' | 'mountain' | 'castle' | 'volcano' | 'jungle' | 'hut';

export interface IslandLayout {
  /** Island centre in map units (the map is MAP_WIDTH wide; its height grows to fit auto-placed islands). */
  x: number;
  y: number;
  art: IslandArt;
  /** Tracks this one builds on: a path is drawn from each of them to this island (when both exist). */
  after?: string[];
}

export const MAP_WIDTH = 1000;
export const MAP_HEIGHT = 700;
/** Closest two island centres may be (an island with its plaque is about 180 wide and 200 tall in map units: the landmark above the centre, the plaque below). */
export const MIN_GAP = 200;

/**
 * One entry per language. Keys are track ids as strings, so tracks that do not exist yet (react, rust) can be declared
 * now and appear by themselves once they are in TRACK_META and listed.
 */
export const ISLAND_LAYOUT: Readonly<Record<string, IslandLayout>> = {
  js: { x: 120, y: 110, art: 'palms' },
  svelte: { x: 370, y: 100, art: 'lighthouse', after: ['js'] },
  react: { x: 380, y: 315, art: 'windmill', after: ['js'] },
  py: { x: 640, y: 110, art: 'jungle' },
  sql: { x: 880, y: 130, art: 'library' },
  c: { x: 120, y: 520, art: 'mountain' },
  cpp: { x: 400, y: 530, art: 'castle', after: ['c'] },
  rust: { x: 680, y: 520, art: 'volcano', after: ['cpp'] },
};

/** Free spots for listed tracks without a layout entry, in the order they are used. */
export const AUTO_SLOTS: readonly { x: number; y: number }[] = [
  { x: 125, y: 315 },
  { x: 640, y: 320 },
  { x: 880, y: 330 },
  { x: 880, y: 540 },
];

export interface PlacedIsland {
  id: string;
  name: string;
  x: number;
  y: number;
  art: IslandArt;
  /** Ids of islands on the map this one builds on (a path is drawn from each). */
  after: string[];
  /** No layout entry: the island was placed in a free slot. */
  auto: boolean;
}

export interface MapPath {
  from: string;
  to: string;
}

export interface WorldMap {
  islands: PlacedIsland[];
  paths: MapPath[];
  width: number;
  height: number;
}

const far = (a: { x: number; y: number }, b: { x: number; y: number }) => Math.hypot(a.x - b.x, a.y - b.y) >= MIN_GAP;

/**
 * Lays out the given tracks (in display order). Tracks with an entry use it; the rest take the first AUTO_SLOTS spot
 * that keeps MIN_GAP from every island, then rows added below the map. Never drops a track.
 */
export function buildWorldMap(tracks: readonly { id: string; name: string }[], layout: Readonly<Record<string, IslandLayout>> = ISLAND_LAYOUT): WorldMap {
  const placed: PlacedIsland[] = [];
  const ids = new Set(tracks.map((t) => t.id));
  for (const t of tracks) {
    const l = layout[t.id];
    if (l) placed.push({ id: t.id, name: t.name, x: l.x, y: l.y, art: l.art, after: (l.after ?? []).filter((a) => ids.has(a) && a !== t.id), auto: false });
  }
  let height = MAP_HEIGHT;
  const free = [...AUTO_SLOTS];
  for (const t of tracks) {
    if (layout[t.id]) continue;
    let spot = free.find((s) => placed.every((p) => far(p, s)));
    if (spot) free.splice(free.indexOf(spot), 1);
    else {
      // A new row under the map: three columns per row.
      for (let row = 0; !spot; row++) {
        const y = MAP_HEIGHT + 40 + row * MIN_GAP;
        spot = [200, 500, 800].map((x) => ({ x, y })).find((s) => placed.every((p) => far(p, s)));
      }
    }
    height = Math.max(height, spot.y + 130);
    placed.push({ id: t.id, name: t.name, x: spot.x, y: spot.y, art: 'hut', after: [], auto: true });
  }
  return { islands: trailOrder(placed), paths: placed.flatMap((i) => i.after.map((from) => ({ from, to: i.id }))), width: MAP_WIDTH, height };
}

/**
 * Reading and tab order (and the narrow trail): each island that builds on nothing, in display order, followed by the
 * islands that build on it, depth first. So JavaScript, Svelte, React, … C, C++, Rust: a chain is never split.
 */
export function trailOrder(islands: PlacedIsland[]): PlacedIsland[] {
  const out: PlacedIsland[] = [];
  const seen = new Set<string>();
  const visit = (i: PlacedIsland) => {
    if (seen.has(i.id)) return;
    seen.add(i.id);
    out.push(i);
    for (const next of islands) if (next.after[0] === i.id) visit(next);
  };
  for (const i of islands) if (!i.after.length) visit(i);
  for (const i of islands) visit(i); // islands in a cycle, or whose first "after" is missing, still appear
  return out;
}

export type IslandState = 'not-started' | 'in-progress' | 'complete';

export interface IslandProgress {
  state: IslandState;
  level: number;
  /** Share of the track's concepts mastered, 0-100. */
  percent: number;
  /** The furthest open stage with questions. */
  stage: number;
  mastered: number;
  concepts: number;
}

export const STATE_WORDS: Record<IslandState, string> = { 'not-started': 'Not started', 'in-progress': 'In progress', complete: 'Complete' };

/**
 * Not started: no XP and no answers in the track. Complete: every stage that has questions is cleared. Otherwise in
 * progress. Percent is mastered concepts over all concepts (a track with no concepts is 0%).
 */
export function islandProgress(snap: Pick<ProgressSnapshot, 'xp' | 'concepts' | 'stages'>): IslandProgress {
  const concepts = Object.values(snap.concepts);
  const mastered = concepts.filter((c) => c.mastered).length;
  const started = snap.xp.total > 0 || concepts.some((c) => c.answered > 0);
  const withQuestions = snap.stages.filter((s) => s.hasQuestions);
  const complete = started && withQuestions.length > 0 && withQuestions.every((s) => s.clearedAt !== null);
  const open = withQuestions.filter((s) => s.unlocked).map((s) => s.stage);
  return {
    state: complete ? 'complete' : started ? 'in-progress' : 'not-started',
    level: snap.xp.level,
    percent: concepts.length ? Math.round((mastered / concepts.length) * 100) : 0,
    stage: open.length ? Math.max(...open) : 1,
    mastered,
    concepts: concepts.length,
  };
}

/** Where the mascot stands: the current track's island, else the first island that is available. */
export function mascotIsland(islands: readonly { id: string }[], current: string, available: (id: string) => boolean): string | null {
  if (islands.some((i) => i.id === current) && available(current)) return current;
  return islands.find((i) => available(i.id))?.id ?? null;
}

/** A path's curve from one island centre to another, cut short at both ends so it starts and ends at the shores. */
export function pathCurve(a: { x: number; y: number }, b: { x: number; y: number }, inset = 95): string {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len = Math.hypot(dx, dy) || 1;
  const ux = dx / len;
  const uy = dy / len;
  const cut = Math.min(inset, len / 3);
  const s = { x: a.x + ux * cut, y: a.y + uy * cut };
  const e = { x: b.x - ux * cut, y: b.y - uy * cut };
  // Bend to one side by a sixth of the length: a sea route, not a ruler line.
  const bend = len / 6;
  const c = { x: (s.x + e.x) / 2 - uy * bend, y: (s.y + e.y) / 2 + ux * bend };
  const r = (n: number) => Math.round(n * 10) / 10;
  return `M${r(s.x)} ${r(s.y)} Q${r(c.x)} ${r(c.y)} ${r(e.x)} ${r(e.y)}`;
}
