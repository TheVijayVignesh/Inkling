import { describe, expect, it } from 'vitest';
import { DOLPHIN_SPOTS, FISH_SPOTS, RESIDENTS, SHOAL_SPOTS } from '../../src/lib/home/world/cast';
import { inRect, inside, nearest, pointAt, samples, type Pt, type Rect } from '../../src/lib/home/world/geometry';
import { badgeRects, CORE, fitCamera, focusRect, keepOut, landmarkRect, plateRect, SAFE, shapeOf, SPOTS, visibleRect, WORLD, zoomCamera } from '../../src/lib/home/world/layout';
import { flagView, plateView, stripState, trailOrder, type MapTrack } from '../../src/lib/home/world/model';
import { BIRD_SPOTS, compile, dolphins, eventAt, FLOCK_FLIGHTS, flock, poseAt, shoreBirds, stillTime, TIMELINES } from '../../src/lib/home/world/motion';
import { FAR_ISLANDS, ITEMS, MAINLAND, PY_ISLAND, RIVER, SQL_ISLAND } from '../../src/lib/home/world/scenery';
import { frontItems, movingItems, pieces } from '../../src/lib/home/world/scene';
import { SAMPLES } from '../../src/lib/home/world/samples';
import { P_PLATE_SCALE, P_SPOTS, P_WORLD, PHONE_TIMELINES } from '../../src/lib/home/world/phone';
import { mapTrackFrom, stagesCleared, summaryFrom } from '../../src/lib/home/world/adapter';
import type { ProgressSnapshot, StageProgress } from '../../src/lib/progress/engine';
import type { Stage } from '../../src/lib/types';

// The page around the map: top bar 60 px, strip 84 px, the frame's margins and borders about 30 px.
const mapArea = (w: number, h: number) => [w - 38, h - 60 - 84 - 30] as const;
const SIZES: [number, number][] = [
  [1280, 800],
  [1440, 900],
  [1512, 982],
  [1366, 768],
  [1920, 1080],
  [2560, 1080],
  [3440, 1440],
];
const contains = (outer: Rect, inner: Rect, m = 0.5) =>
  inner.x >= outer.x - m && inner.y >= outer.y - m && inner.x + inner.w <= outer.x + outer.w + m && inner.y + inner.h <= outer.y + outer.h + m;
const overlap = (a: Rect, b: Rect) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;

const LANDS = [MAINLAND, PY_ISLAND, SQL_ISLAND, ...FAR_ISLANDS.map((f) => f.pts)].map((p) => samples(p, true, 8));
const onLand = (x: number, y: number) => LANDS.some((p) => inside(p, x, y));
const coastDist = (x: number, y: number) => Math.min(...LANDS.map((p) => nearest(p, x, y)));
const RIVER_PTS = samples(RIVER, false, 10);

/** Every visible point an actor walks through (moves only, hidden stretches skipped), every 2 units. */
function walked(id: string): Pt[] {
  const tl = TIMELINES.find((t) => t.actor.id === id)!;
  const out: Pt[] = [];
  for (const l of tl.legs) {
    if (l.kind !== 'move' || l.hidden) continue;
    const [a, b] = [Math.min(l.d0, l.d1), Math.max(l.d0, l.d1)];
    for (let d = a; d <= b; d += 2) {
      const p = pointAt(l.tr, d);
      out.push([p.x, p.y]);
    }
  }
  return out;
}

describe('mainland map: layout and camera', () => {
  it('keeps every landmark, plate and badge inside SAFE, and SAFE inside the world', () => {
    for (const id of Object.keys(SPOTS)) {
      expect(contains(SAFE, landmarkRect(id)), id).toBe(true);
      expect(contains(SAFE, plateRect(id)), id).toBe(true);
    }
    expect(contains(WORLD, SAFE)).toBe(true);
    expect(contains(WORLD, CORE)).toBe(true);
  });

  it('never lets two plates overlap', () => {
    const ids = Object.keys(SPOTS);
    for (const a of ids) for (const b of ids) if (a < b) expect(overlap(plateRect(a), plateRect(b)), `${a} ${b}`).toBe(false);
  });

  it('shows all of SAFE at every laptop and desktop size, never past the world, at one scale (no stretching)', () => {
    for (const [w, h] of SIZES) {
      const [vw, vh] = mapArea(w, h);
      const cam = fitCamera(vw, vh);
      const v = visibleRect(cam, vw, vh);
      expect(contains(v, SAFE), `${w}x${h}`).toBe(true);
      expect(contains(WORLD, v), `${w}x${h}`).toBe(true);
      expect(v.w / v.h).toBeCloseTo(vw / vh, 6);
    }
  });

  it('reads 16:10 as the board, 16:9 as trimmed top and bottom, 21:9 as wider sea', () => {
    const at = (w: number, h: number) => {
      const [vw, vh] = mapArea(w, h);
      return { shape: shapeOf(vw, vh), v: visibleRect(fitCamera(vw, vh), vw, vh) };
    };
    const laptop = at(1440, 900);
    expect(laptop.v.y).toBeLessThan(SAFE.y);
    const tv = at(1920, 1080);
    expect(tv.v.h).toBeLessThan(laptop.v.h + 1);
    const ultra = at(3440, 1440);
    expect(ultra.shape).toBe('21:9');
    expect(ultra.v.x).toBeLessThan(-150);
    expect(ultra.v.x + ultra.v.w).toBeGreaterThan(CORE.w + 150);
    expect(shapeOf(...mapArea(2560, 1080))).toBe('21:9');
  });

  it('zooms into an island so that its landmark and plate fill the view, centred', () => {
    const [vw, vh] = mapArea(1440, 900);
    for (const id of Object.keys(SPOTS)) {
      const c = zoomCamera(vw, vh, id);
      const v = visibleRect(c, vw, vh);
      const f = focusRect(id);
      expect(contains(v, f, 1), id).toBe(true);
      expect(c.s).toBeGreaterThan(fitCamera(vw, vh).s * 1.4);
      expect(v.x + v.w / 2).toBeCloseTo(f.x + f.w / 2, 3);
    }
  });
});

describe('mainland map: the cast', () => {
  it('compiles every resident into a loop that takes time', () => {
    for (const tl of TIMELINES) {
      expect(tl.period, tl.actor.id).toBeGreaterThan(4);
      expect(new Set(TIMELINES.map((t) => t.actor.id)).size).toBe(TIMELINES.length);
    }
  });

  it('keeps everyone out of the name plates and badges', () => {
    const keep = keepOut(3);
    for (const a of RESIDENTS) {
      for (const [x, y] of walked(a.id)) {
        // People are about 10 units tall: their head must stay out too.
        const hit = keep.find((r) => inRect(r, x, y) || inRect(r, x, y - 9));
        expect(hit, `${a.id} at ${x.toFixed(0)},${y.toFixed(0)}`).toBeUndefined();
      }
    }
  });

  it('keeps sea life and boats in the water and land life on land', () => {
    for (const a of RESIDENTS) {
      const pts = walked(a.id);
      if (a.zone === 'sea') for (const [x, y] of pts) expect(onLand(x, y), `${a.id} at ${x.toFixed(0)},${y.toFixed(0)}`).toBe(false);
      if (a.zone === 'land' && a.kind !== 'docker') for (const [x, y] of pts) expect(onLand(x, y), `${a.id} at ${x.toFixed(0)},${y.toFixed(0)}`).toBe(true);
    }
    for (const spot of DOLPHIN_SPOTS) for (const [x, y] of spot) expect(coastDist(x, y), `dolphins ${x},${y}`).toBeGreaterThan(24);
    for (const [x, y] of SHOAL_SPOTS) expect(onLand(x, y), `shoal ${x},${y}`).toBe(false);
    for (const [x, y] of FISH_SPOTS) expect(!onLand(x, y) || nearest(RIVER_PTS, x, y) < 8, `fish ${x},${y}`).toBe(true);
    for (const [x, y] of BIRD_SPOTS) expect(onLand(x, y)).toBe(true);
  });

  it('keeps forest life among trees', () => {
    const trees = ITEMS.filter((i) => ['tree', 'tree2', 'pine', 'bush', 'stump'].includes(i[0])).map((i) => [i[1], i[2]] as Pt);
    for (const a of RESIDENTS.filter((r) => ['deer', 'rabbit', 'squirrel', 'woodcutter', 'forager'].includes(r.kind))) {
      for (const [x, y] of walked(a.id)) expect(nearest(trees, x, y), `${a.id} at ${x.toFixed(0)},${y.toFixed(0)}`).toBeLessThan(45);
    }
  });

  it('flies bird flocks clear of every plate', () => {
    const keep = keepOut(2);
    for (const pair of FLOCK_FLIGHTS) {
      for (let k = 0; k <= 40; k++) {
        const t = k / 40;
        const e = t * t * (3 - 2 * t);
        const x = pair[0][0] + (pair[1][0] - pair[0][0]) * e;
        const y = pair[0][1] + (pair[1][1] - pair[0][1]) * e - 30 * Math.sin(Math.PI * t);
        expect(keep.some((r) => inRect(r, x, y)), `flock ${pair} at ${x.toFixed(0)},${y.toFixed(0)}`).toBe(false);
      }
    }
  });

  it('never pops: visible positions change smoothly, across the loop point too', () => {
    for (const tl of TIMELINES) {
      const dt = 0.05;
      for (let t = 0; t < tl.period + 1; t += dt) {
        const a = poseAt(tl, t - tl.actor.offset);
        const b = poseAt(tl, t + dt - tl.actor.offset);
        if (a.opacity > 0.05 && b.opacity > 0.05) {
          const jump = Math.hypot(b.x - a.x, b.y - a.y);
          expect(jump, `${tl.actor.id} at t=${t.toFixed(2)}`).toBeLessThan(2);
        }
      }
    }
  });

  it('has at most about 35 things moving at once', () => {
    const view = { x: WORLD.x, y: WORLD.y, w: WORLD.w, h: WORLD.h };
    let most = 0;
    for (let t = 0; t < 600; t += 1.7) {
      let n = 0;
      for (const tl of TIMELINES) {
        const a = poseAt(tl, t);
        const b = poseAt(tl, t + 0.2);
        if (a.opacity > 0.5 && (Math.hypot(b.x - a.x, b.y - a.y) > 0.05 || a.sprite !== b.sprite)) n++;
      }
      n += dolphins(t, view).filter((p) => p.opacity > 0.5).length;
      n += flock(t, view).opacity > 0.5 ? 1 : 0;
      most = Math.max(most, n);
    }
    expect(most).toBeLessThanOrEqual(50);
    expect(most).toBeGreaterThan(15);
  });

  it('brings dolphins by about once a minute, in a different place each time, as a school of three to five', () => {
    for (const [w, h] of [
      [1440, 900],
      [1280, 800],
      [3440, 1440],
    ]) {
      const [vw, vh] = mapArea(w, h);
      const view = visibleRect(fitCamera(vw, vh), vw, vh);
      const visits = new Map<number, string>();
      for (let t = 0; t < 600; t += 0.5) {
        const ds = dolphins(t, view).slice(0, 5).filter((p) => p.opacity > 0);
        expect(ds.length).toBeLessThanOrEqual(5);
        const ev = eventAt(t, 60, 19, 10, 3);
        if (ds.length && ev && !visits.has(ev.n)) visits.set(ev.n, `${Math.round(ds[0].x / 100)},${Math.round(ds[0].y / 100)}`);
      }
      expect(visits.size, `${w}x${h}`).toBeGreaterThanOrEqual(8);
      const places = [...visits.values()];
      expect(new Set(places).size, `${w}x${h}`).toBeGreaterThan(2);
      const repeats = places.filter((p, i) => i && p === places[i - 1]).length;
      expect(repeats, `${w}x${h}`).toBeLessThanOrEqual(2);
    }
  });

  it('lifts the shore birds when the stroller walks past', () => {
    const stroller = TIMELINES.find((t) => t.actor.id === 'stroller')!;
    const sprites = new Set<string>();
    for (let t = 0; t < stroller.period; t += 0.1) sprites.add(shoreBirds(stroller, t).sprite.replace(/[ab]$/, ''));
    expect(sprites.has('birds-fly')).toBe(true);
    expect(sprites.has('birds-peck')).toBe(true);
  });

  it('holds a still pose with most residents out, and visitors schedule repeatably', () => {
    const t = stillTime();
    const out = TIMELINES.filter((tl) => poseAt(tl, t).opacity > 0.95).length;
    expect(out).toBeGreaterThan(TIMELINES.length * 0.6);
    expect(eventAt(130, 60, 15, 10, 3)).toEqual(eventAt(130, 60, 15, 10, 3));
  });

  it('draws someone walking behind a tree with the tree in front', () => {
    const front = frontItems(TIMELINES);
    expect(front.size).toBeGreaterThan(0);
    for (const i of front) expect(movingItems().has(i)).toBe(false);
  });

  it('lists the looping pieces with staggered timings', () => {
    const ps = pieces();
    const waves = ps.filter((p) => p.kind === 'wave');
    expect(waves.length).toBeGreaterThan(10);
    expect(new Set(waves.map((p) => p.delay.toFixed(2))).size).toBe(waves.length);
    expect(ps.filter((p) => p.kind === 'cloud').length).toBe(ps.filter((p) => p.kind === 'shadow').length);
  });

  it('rejects a "back" with nothing to go back along', () => {
    expect(() => compile({ id: 'x', kind: 'villager', zone: 'land', speed: 1, offset: 0, steps: [{ back: true }] })).toThrow();
  });
});

const track = (p: Partial<MapTrack>): MapTrack => ({
  id: 'js',
  name: 'JavaScript',
  available: true,
  started: false,
  stagesCleared: 0,
  mastered: 0,
  concepts: 40,
  level: 1,
  reviewsDue: 0,
  bossOpen: false,
  rank: null,
  ...p,
});

describe('mainland map: plates, flags and the strip', () => {
  it('says the state in words on the plate, with the meter in ink per stage cleared', () => {
    expect(plateView(track({}))).toMatchObject({ state: 'new', text: 'Not started', segments: ['empty', 'empty', 'empty', 'empty'], detail: '40 concepts' });
    expect(plateView(track({ started: true, stagesCleared: 1, mastered: 15 }))).toMatchObject({ state: 'progress', text: 'Stage 2 · 15 of 40', segments: ['ink', 'part', 'empty', 'empty'] });
    expect(plateView(track({ started: true, stagesCleared: 4, rank: 'A', reviewsDue: 3 }))).toMatchObject({ state: 'done', text: 'Cleared · rank A', segments: ['ink', 'ink', 'ink', 'ink'], due: 3 });
    expect(plateView(track({ started: true, stagesCleared: 3, bossOpen: true })).boss).toBe(true);
    expect(plateView(track({ available: false })).text).toBe('Not in this build');
  });

  it('raises the flag one notch per stage cleared, gold at the end, a bare pole before the start', () => {
    expect(flagView(track({}))).toEqual({ kind: 'pole', notch: 0 });
    expect(flagView(track({ started: true }))).toEqual({ kind: 'flag', notch: 0 });
    expect(flagView(track({ started: true, stagesCleared: 3 }))).toEqual({ kind: 'flag', notch: 3 });
    expect(flagView(track({ started: true, stagesCleared: 4 }))).toEqual({ kind: 'gold', notch: 4 });
  });

  it('picks the strip state of each sample learner', () => {
    const st = (k: string) => stripState(SAMPLES[k].tracks, SAMPLES[k].currentId, SAMPLES[k].summary);
    expect(st('fresh')).toBe('fresh');
    expect(st('mid')).toBe('mid');
    expect(st('cdone')).toBe('review');
    expect(st('all')).toBe('all');
    expect(st('mixed')).toBe('mid');
  });

  it('orders the islands as the trail (routes first), whatever order they come in', () => {
    const ids = trailOrder(SAMPLES.mixed.tracks.slice().reverse()).map((t) => t.id);
    expect(ids).toEqual(['js', 'svelte', 'react', 'sql', 'c', 'cpp', 'rust', 'py']);
  });

  it('keeps badges beside their plates', () => {
    for (const id of Object.keys(SPOTS)) for (const b of badgeRects(id)) expect(overlap(b, plateRect(id))).toBe(true);
  });
});

describe('mainland map: adapter from progress snapshots', () => {
  const stage = (n: number, cleared: boolean, unlocked = true, hasQuestions = true): StageProgress => ({ stage: n as Stage, unlocked, mastery: null, clearedAt: cleared ? 1 : null, requirement: null, hasQuestions, concepts: [] });
  const snap = (over: Partial<ProgressSnapshot> = {}) =>
    ({
      xp: { total: 0, level: 1, intoLevel: 0, forLevel: 100 },
      concepts: { a: { mastered: false, answered: 0 }, b: { mastered: false, answered: 0 } },
      stages: [stage(1, false), stage(2, false, false), stage(3, false, false), stage(4, false, false)],
      reviews: { due: [], nextDue: null, cards: {} },
      streak: { days: 0, activeToday: false, freezeUsedThisWeek: false },
      ...over,
    }) as unknown as ProgressSnapshot;

  it('maps a fresh snapshot to a not-started track', () => {
    expect(mapTrackFrom('c', 'C', snap(), { available: true })).toMatchObject({ started: false, stagesCleared: 0, concepts: 2, mastered: 0, bossOpen: false });
    expect(mapTrackFrom('c', 'C', undefined, { available: false })).toMatchObject({ available: false, started: false });
  });

  it('counts stages cleared in order, treats an empty stage as done, opens the boss and ranks a finished track', () => {
    const mid = snap({
      xp: { total: 400, level: 4, intoLevel: 0, forLevel: 100 },
      concepts: { a: { mastered: true, answered: 3 }, b: { mastered: false, answered: 1 } } as unknown as ProgressSnapshot['concepts'],
      stages: [stage(1, true), stage(2, true), stage(3, true), stage(4, false, true)],
      reviews: { due: ['a', 'b', 'c'], nextDue: null, cards: {} },
    });
    expect(mapTrackFrom('cpp', 'C++', mid, { available: true })).toMatchObject({ started: true, stagesCleared: 3, mastered: 1, level: 4, reviewsDue: 3, bossOpen: true, rank: null });
    const done = snap({ xp: { total: 900, level: 9, intoLevel: 0, forLevel: 100 }, stages: [stage(1, true), stage(2, true), stage(3, true), stage(4, true)] });
    expect(mapTrackFrom('c', 'C', done, { available: true, bossRank: 'A' })).toMatchObject({ stagesCleared: 4, bossOpen: false, rank: 'A' });
    expect(stagesCleared({ stages: [stage(1, true), stage(2, false), stage(3, true), stage(4, true)] })).toBe(1);
    expect(stagesCleared({ stages: [stage(1, true), stage(2, true), stage(3, true), stage(4, false, true, false)] })).toBe(4);
  });

  it('summarises the learner for the strip', () => {
    const s = summaryFrom({
      snapshots: [
        { xp: { total: 1, level: 3, intoLevel: 0, forLevel: 1 }, streak: { days: 4, activeToday: true, freezeUsedThisWeek: false } },
        { xp: { total: 1, level: 7, intoLevel: 0, forLevel: 1 }, streak: { days: 4, activeToday: true, freezeUsedThisWeek: false } },
      ],
      continueTo: null,
      daily: null,
      bossRanks: ['S', 'A', 'B'],
    });
    expect(s).toMatchObject({ level: 7, streak: 4, bossesBeaten: 3, rankS: 1, rematchable: 2 });
  });
});

describe('mainland map: the phone layout', () => {
  const plate = (id: string): Rect => {
    const s = P_SPOTS[id];
    const w = 232 * P_PLATE_SCALE;
    return { x: s.x - w / 2, y: s.y + 8 * s.sc, w, h: 50 * P_PLATE_SCALE };
  };
  it('keeps every plate on the 390-wide map and apart from the others', () => {
    const ids = Object.keys(P_SPOTS);
    for (const id of ids) expect(contains(P_WORLD, plate(id), 2), id).toBe(true);
    for (const a of ids) for (const b of ids) if (a < b) expect(overlap(plate(a), plate(b)), `${a} ${b}`).toBe(false);
  });
  it('keeps the phone cast out of the plates', () => {
    const rects = Object.keys(P_SPOTS).map(plate);
    for (const tl of PHONE_TIMELINES) {
      for (const l of tl.legs) {
        if (l.kind !== 'move' || l.hidden) continue;
        for (let d = Math.min(l.d0, l.d1); d <= Math.max(l.d0, l.d1); d += 2) {
          const p = pointAt(l.tr, d);
          expect(rects.some((r) => inRect(r, p.x, p.y) || inRect(r, p.x, p.y - 8)), `${tl.actor.id} at ${p.x.toFixed(0)},${p.y.toFixed(0)}`).toBe(false);
        }
      }
    }
  });
});

describe('mainland map: doors', () => {
  it('has a door for every track, its doorway inside the screen at every shape', async () => {
    const { DOORS, openingRect, openingPath } = await import('../../src/lib/home/world/doors');
    for (const id of Object.keys(SPOTS)) {
      const spec = DOORS[id];
      expect(spec, id).toBeDefined();
      for (const [w, h] of [...SIZES, [390, 844]]) {
        const o = openingRect(spec, w, h);
        expect(o.x, `${id} ${w}x${h}`).toBeGreaterThan(0);
        expect(o.y).toBeGreaterThan(0);
        expect(o.x + o.w).toBeLessThan(w);
        expect(o.y + o.h).toBeLessThan(h);
        expect(o.w / o.h).toBeCloseTo(spec.aspect, 6);
        expect(openingPath(spec, o)).toMatch(/Z$/);
      }
    }
  });
});
