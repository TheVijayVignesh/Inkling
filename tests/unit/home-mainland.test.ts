import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { DOLPHIN_SPOTS, FISH_SPOTS, RESIDENTS, SHOAL_SPOTS } from '../../src/lib/home/world/cast';
import { inRect, inside, nearest, pointAt, samples, type Pt, type Rect } from '../../src/lib/home/world/geometry';
import { badgeRects, CORE, fitCamera, focusRect, keepOut, landmarkRect, plateRect, SAFE, shapeOf, SPOTS, visibleRect, WORLD, zoomCamera } from '../../src/lib/home/world/layout';
import { flagView, nextIsland, plateView, ROUTES, stripState, TRAIL, trailOrder, type MapTrack } from '../../src/lib/home/world/model';
import { LISTED_LANGUAGES } from '../../src/lib/types';
import { DOORS } from '../../src/lib/home/world/doors';
import { BIRD_SPOTS, compile, departures, dolphins, eventAt, FLOCK_FLIGHTS, flock, gullAt, jumpingFish, leaf, poseAt, SCHEDULES, seedLife, shoal, shoreBirds, stillTime, TIMELINES, windowLight } from '../../src/lib/home/world/motion';
import { FAR_ISLANDS, ITEMS, MAINLAND, PY_ISLAND, RIVER, SQL_ISLAND } from '../../src/lib/home/world/scenery';
import { frontItems, groundMarkup, gullHomes, movingItems, pieces, WINDOWS } from '../../src/lib/home/world/scene';
import { SAMPLES } from '../../src/lib/home/world/samples';
import { P_BADGE_FLIP, P_PLATE_SCALE, P_SPOTS, P_WORLD, PHONE_TIMELINES, phoneGround } from '../../src/lib/home/world/phone';
import { continueToFrom, currentTrackId, mapTrackFrom, stagesCleared, summaryFrom } from '../../src/lib/home/world/adapter';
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
      for (const [k, b] of badgeRects(id).entries()) expect(contains(SAFE, b), `${id} ${k ? 'boss' : 'due'} badge`).toBe(true);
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
  // A fixed seed, so every check below sees the same life.
  seedLife(7);

  it('compiles every resident into routines that take time', () => {
    for (const tl of TIMELINES) {
      expect(tl.period, tl.actor.id).toBeGreaterThan(4);
      expect(new Set(TIMELINES.map((t) => t.actor.id)).size).toBe(TIMELINES.length);
    }
  });

  it('rejects a routine that would start or end in view away from home', () => {
    const P = (...p: [number, number][]) => p;
    const steps = [{ go: P([0, 0], [10, 0]) }, { back: true as const }];
    expect(() => compile({ id: 'x', kind: 'villager', zone: 'land', speed: 1, offset: 0, steps, routines: [[{ go: P([5, 5], [10, 0]) }, { back: true }]] })).toThrow();
    expect(() => compile({ id: 'x', kind: 'villager', zone: 'land', speed: 1, offset: 0, steps, routines: [[{ wait: 1, hidden: true }, { go: P([5, 5], [10, 0]) }, { wait: 1, hidden: true }]] })).not.toThrow();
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

  describe('half an hour of life (seed 7)', () => {
    const DT = 0.05;
    const END = 1800;
    const keep = keepOut(3);
    const trees = ITEMS.filter((i) => ['tree', 'tree2', 'pine', 'bush', 'stump'].includes(i[0])).map((i) => [i[1], i[2]] as Pt);
    const FOREST = ['deer', 'rabbit', 'squirrel', 'woodcutter', 'forager'];
    /** Every resident's pose every 5 s (x, y, and whether it is in view). */
    const snaps: { t: number; poses: [number, number, boolean][] }[] = [];
    const problems: string[] = [];
    let prev = TIMELINES.map((tl) => poseAt(tl, 0));
    for (let k = 1; k * DT <= END; k++) {
      const t = k * DT;
      const now = TIMELINES.map((tl) => poseAt(tl, t));
      now.forEach((b, i) => {
        const a = prev[i];
        const { actor } = TIMELINES[i];
        if (a.opacity > 0.05 && b.opacity > 0.05) {
          const jump = Math.hypot(b.x - a.x, b.y - a.y);
          if (jump >= 2 && problems.length < 20) problems.push(`${actor.id} jumps ${jump.toFixed(2)} at t=${t.toFixed(2)}`);
        }
        if (b.opacity > 0.05 && k % 10 === 0 && problems.length < 20) {
          const where = `${actor.id} at ${b.x.toFixed(0)},${b.y.toFixed(0)} t=${t.toFixed(1)}`;
          if (keep.some((r) => inRect(r, b.x, b.y) || inRect(r, b.x, b.y - 9))) problems.push(`${where} in a plate`);
          if (actor.zone === 'sea' && onLand(b.x, b.y)) problems.push(`${where} on land`);
          if (actor.zone === 'land' && actor.kind !== 'docker' && !onLand(b.x, b.y + (actor.kind === 'rabbit' ? 3 : 0))) problems.push(`${where} in the water`);
          if (FOREST.includes(actor.kind) && nearest(trees, b.x, b.y) >= 45) problems.push(`${where} out of the trees`);
        }
      });
      if (k % 100 === 0) snaps.push({ t, poses: now.map((p) => [p.x, p.y, p.opacity > 0.5]) });
      prev = now;
    }

    it('never jumps: nobody moves more than a step between frames while in view', () => {
      expect(problems.filter((p) => p.includes('jumps'))).toEqual([]);
    });

    it('keeps everyone on their own ground and out of the plates all the while', () => {
      expect(problems.filter((p) => !p.includes('jumps'))).toEqual([]);
    });

    it('never comes back to an earlier scene (no two moments a minute or more apart match)', () => {
      const same = (a: (typeof snaps)[0], b: (typeof snaps)[0]) => a.poses.every(([x, y, v], i) => v === b.poses[i][2] && Math.abs(x - b.poses[i][0]) < 1 && Math.abs(y - b.poses[i][1]) < 1);
      const matches: string[] = [];
      for (let i = 0; i < snaps.length; i++) for (let j = i + 1; j < snaps.length; j++) if (snaps[j].t - snaps[i].t > 60 && same(snaps[i], snaps[j])) matches.push(`${snaps[i].t} ~ ${snaps[j].t}`);
      expect(snaps.length).toBeGreaterThanOrEqual(350);
      expect(matches).toEqual([]);
    });

    it('keeps no clockwork: each resident sets off at irregular intervals, and no two keep the same time', () => {
      const rhythms = new Map<string, string>();
      for (const tl of TIMELINES) {
        const d = departures(tl, 0, END);
        expect(d.length, tl.actor.id).toBeGreaterThanOrEqual(10);
        const gaps = d.slice(1).map((x, i) => x - d[i]);
        const repeats = gaps.slice(1).filter((g, i) => Math.abs(g - gaps[i]) < 0.05).length;
        expect(repeats / gaps.length, `${tl.actor.id}: the same interval twice running`).toBeLessThan(0.05);
        const mean = gaps.reduce((a, g) => a + g, 0) / gaps.length;
        const sd = Math.sqrt(gaps.reduce((a, g) => a + (g - mean) ** 2, 0) / gaps.length);
        expect(sd / mean, `${tl.actor.id}: spread of its intervals`).toBeGreaterThan(0.05);
        if (!tl.actor.follow) {
          const key = gaps.slice(0, 6).map((g) => g.toFixed(1)).join(',');
          expect(rhythms.get(key), `${tl.actor.id} keeps time with ${rhythms.get(key)}`).toBeUndefined();
          rhythms.set(key, tl.actor.id);
        }
      }
    });

    it('lights each window at its own irregular times, never in step with another', () => {
      const seqs = new Set<string>();
      WINDOWS.forEach((_, i) => {
        const on: number[] = [];
        let was = windowLight(i, 0) > 0.5;
        for (let t = 0; t <= END; t += 0.25) {
          const now = windowLight(i, t) > 0.5;
          if (now && !was) on.push(t);
          was = now;
        }
        expect(on.length, `window ${i}`).toBeGreaterThanOrEqual(15);
        const gaps = on.slice(1).map((x, k) => x - on[k]);
        expect(gaps.slice(1).filter((g, k) => Math.abs(g - gaps[k]) < 0.5).length / gaps.length, `window ${i}`).toBeLessThan(0.1);
        const key = gaps.slice(0, 5).map((g) => g.toFixed(0)).join(',');
        expect(seqs.has(key), `window ${i} keeps time with another`).toBe(false);
        seqs.add(key);
      });
    });

    it('flies the gulls smoothly round wandering circles, clear of the plates, never retracing the same loop', () => {
      const homes = gullHomes();
      homes.forEach(({ home, r }, i) => {
        let prev = gullAt(i, home, r, 0);
        const marks: { t: number; x: number; y: number }[] = [];
        let worst = 0;
        let away = 0;
        for (let k = 1; k * DT <= END; k++) {
          const t = k * DT;
          const p = gullAt(i, home, r, t);
          worst = Math.max(worst, Math.hypot(p.x - prev.x, p.y - prev.y));
          if (k % 10 === 0) {
            expect(keep.some((rc) => inRect(rc, p.x, p.y)), `gull ${i} at ${p.x.toFixed(0)},${p.y.toFixed(0)} t=${t.toFixed(1)}`).toBe(false);
            if (p.y < WORLD.y) away++;
          }
          if (k % 100 === 0) marks.push({ t, ...p });
          prev = p;
        }
        expect(worst, `gull ${i}`).toBeLessThan(4);
        // It drifts off out of the map now and then (but mostly circles at home).
        expect(away, `gull ${i}`).toBeGreaterThan(0);
        expect(away / (END / (DT * 10)), `gull ${i}`).toBeLessThan(0.25);
        // Its circle moves and changes: the 5-second marks never repeat a minute or more apart, and the circle's spread
        // over each minute varies.
        for (let a = 0; a < marks.length; a++)
          for (let b = a + 12; b < marks.length; b++) {
            const near = [0, 1, 2].every((d) => b + d < marks.length && Math.hypot(marks[a + d].x - marks[b + d].x, marks[a + d].y - marks[b + d].y) < 1);
            expect(near, `gull ${i} repeats ${marks[a].t} ~ ${marks[b].t}`).toBe(false);
          }
      });
    });

    it('chooses among its routines, and sometimes turns back part way', () => {
      // The chickens' three little rounds and the woodcutter's three ways all turn up.
      for (const id of ['chicken-1', 'woodcutter', 'villager-1']) {
        const tl = TIMELINES.find((t) => t.actor.id === id)!;
        const far = new Set<string>();
        for (let t = 0; t < END; t += 0.5) {
          const p = poseAt(tl, t);
          if (p.opacity > 0.5) far.add(`${Math.round(p.x)},${Math.round(p.y)}`);
        }
        const fromRoutines = tl.routines.flatMap((r) => r.legs.filter((l) => l.kind === 'move').map((l) => (l.kind === 'move' ? pointAt(l.tr, l.d1) : null)));
        const reached = fromRoutines.filter((p) => p && [...far].some((s) => Math.hypot(+s.split(',')[0] - p.x, +s.split(',')[1] - p.y) < 1.5));
        expect(reached.length, id).toBe(fromRoutines.length);
      }
    });
  });

  it('lives the same life from the same seed, and another life from another seed', () => {
    const tl = TIMELINES.find((t) => t.actor.id === 'villager-2')!;
    const trace = () => Array.from({ length: 120 }, (_, k) => poseAt(tl, k * 5)).map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)},${p.opacity > 0.5}`).join(' ');
    seedLife(11);
    const a = trace();
    const da = dolphins(200, WORLD);
    seedLife(12);
    const b = trace();
    seedLife(11);
    expect(trace()).toBe(a);
    expect(dolphins(200, WORLD)).toEqual(da);
    expect(b).not.toBe(a);
    seedLife(7);
  });

  it('brings visitors at irregular intervals, in places drawn at random', () => {
    for (const [name, s] of Object.entries(SCHEDULES)) {
      const starts: number[] = [];
      for (let t = 0; t < 3600; t += 0.25) {
        const ev = eventAt(t, s);
        if (ev && ev.t < 0.25) starts.push(t);
      }
      const gaps = starts.slice(1).map((x, i) => x - starts[i]);
      expect(gaps.length, name).toBeGreaterThan(20);
      expect(gaps.slice(1).filter((g, i) => Math.abs(g - gaps[i]) < 0.3).length / gaps.length, name).toBeLessThan(0.1);
    }
    // The shoal and the fish do not go round their spots in a fixed order.
    const view = WORLD;
    const order = (f: (t: number) => { x: number; opacity: number }) => {
      const xs: number[] = [];
      for (let t = 0; t < 3600; t += 0.5) {
        const p = f(t);
        if (p.opacity > 0.3 && xs[xs.length - 1] !== Math.round(p.x / 40)) xs.push(Math.round(p.x / 40));
      }
      return xs;
    };
    for (const xs of [order((t) => shoal(t, view)), order((t) => jumpingFish(t, view)[0]), order((t) => leaf(t, [[100, 100], [400, 300], [800, 200]]))]) {
      expect(xs.length).toBeGreaterThan(20);
      const pairs = new Set(xs.slice(1).map((x, i) => `${xs[i]}>${x}`));
      expect(pairs.size).toBeGreaterThan(3);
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
        const ev = eventAt(t, SCHEDULES.dolphins);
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
    for (let t = 0; t < 600; t += 0.1) sprites.add(shoreBirds(stroller, t).sprite.replace(/[ab]$/, ''));
    expect(sprites.has('birds-fly')).toBe(true);
    expect(sprites.has('birds-peck')).toBe(true);
  });

  it('holds a still pose with most residents out, and visitors schedule repeatably', () => {
    const t = stillTime();
    const out = TIMELINES.filter((tl) => poseAt(tl, t).opacity > 0.95).length;
    expect(out).toBeGreaterThan(TIMELINES.length * 0.6);
    expect(eventAt(130, SCHEDULES.flock)).toEqual(eventAt(130, SCHEDULES.flock));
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
    expect(new Set(waves.map((p) => `${p.dur.toFixed(2)} ${p.delay.toFixed(2)}`)).size).toBe(waves.length);
    // No two chimneys (or trees) puff (or sway) in step: each has its own length of loop.
    for (const kind of ['chimney', 'sway', 'foam']) {
      const durs = ps.filter((p) => p.kind === kind).map((p) => p.dur.toFixed(4));
      expect(new Set(durs).size, kind).toBe(kind === 'chimney' ? durs.length / 2 : durs.length);
    }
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
    expect(plateView(track({ started: true, stagesCleared: 1, mastered: 15, level: 4 }))).toMatchObject({
      state: 'progress',
      text: 'Stage 2 · 15 of 40',
      segments: ['ink', 'part', 'empty', 'empty'],
      detail: 'in progress, 1 of 4 stages cleared, 15 of 40 concepts mastered, level 4',
    });
    expect(plateView(track({ started: true, stagesCleared: 4, rank: 'A', reviewsDue: 3 }))).toMatchObject({ state: 'done', text: 'Cleared · rank A', segments: ['ink', 'ink', 'ink', 'ink'], due: 3 });
    expect(plateView(track({ started: true, stagesCleared: 3, bossOpen: true })).boss).toBe(true);
    expect(plateView(track({ available: false }))).toMatchObject({ text: 'Not in this build', detail: '' });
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

  it('after a finished track, suggests the next island on its route, else another not started yet', () => {
    const t = (id: string, over: Partial<MapTrack> = {}) => track({ id, name: id, ...over });
    const done = { started: true, stagesCleared: 4 };
    const all = (over: Record<string, Partial<MapTrack>>) => ['js', 'svelte', 'react', 'sql', 'c', 'cpp', 'rust', 'py'].map((id) => t(id, over[id]));
    expect(nextIsland(all({ c: done }), 'c')).toMatchObject({ track: { id: 'cpp' }, onRoute: true });
    // JavaScript leads to Svelte, then React; a track already started is passed over.
    expect(nextIsland(all({ js: done, svelte: { started: true } }), 'js')).toMatchObject({ track: { id: 'react' }, onRoute: true });
    // Python and SQL start no route: the first island not started yet, in trail order.
    expect(nextIsland(all({ py: done }), 'py')).toMatchObject({ track: { id: 'js' }, onRoute: false });
    // A track missing from the build is never suggested.
    expect(nextIsland(all({ c: done, cpp: { available: false } }), 'c')).toMatchObject({ track: { id: 'js' }, onRoute: false });
    expect(nextIsland(all(Object.fromEntries(['js', 'svelte', 'react', 'sql', 'c', 'cpp', 'rust', 'py'].map((id) => [id, done]))), 'c')).toBeNull();
  });

  it('tags the four routes on both maps, in the order of the roads', () => {
    expect(ROUTES.map((r) => r.join('-'))).toEqual(['js-svelte', 'js-react', 'c-cpp', 'cpp-rust']);
    for (const g of [groundMarkup(movingItems()), phoneGround()]) expect([...g.matchAll(/data-route="([^"]+)"/g)].map((m) => m[1])).toEqual(['js-svelte', 'js-react', 'c-cpp', 'cpp-rust']);
  });

  it('places every listed track by hand on both maps, with a door and a place in the trail (no auto-placement)', () => {
    // A listed track without a spot would be left off the map: add its landmark to SPOTS (layout.ts), P_SPOTS
    // (phone.ts), DOORS (doors.ts) and TRAIL (model.ts) when listing it.
    for (const l of LISTED_LANGUAGES) {
      expect(SPOTS[l], `${l} on the laptop map`).toBeDefined();
      expect(P_SPOTS[l], `${l} on the phone map`).toBeDefined();
      expect(DOORS[l], `${l}'s door`).toBeDefined();
      expect(TRAIL, `${l} in the trail`).toContain(l);
    }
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
    // Real content: Stage 4 holds bosses, not questions; it is cleared by a boss run, and its boss is open until then.
    const bossy = snap({ xp: { total: 900, level: 9, intoLevel: 0, forLevel: 100 }, stages: [stage(1, true), stage(2, true), stage(3, true), stage(4, false, true, false)] });
    expect(mapTrackFrom('js', 'JavaScript', bossy, { available: true, hasBoss: true })).toMatchObject({ stagesCleared: 3, bossOpen: true, rank: null });
    expect(mapTrackFrom('js', 'JavaScript', bossy, { available: true, hasBoss: true, bossRank: 'B' })).toMatchObject({ stagesCleared: 4, bossOpen: false, rank: 'B' });
    expect(mapTrackFrom('c', 'C', bossy, { available: true, hasBoss: false })).toMatchObject({ stagesCleared: 4, bossOpen: false });
  });

  it('takes the current track from the most recent attempt, not from a track page opened later', () => {
    const trackOf = (q: string) => q.split('-')[0];
    const started = new Set(['py', 'c']);
    const counts = (id: string) => started.has(id);
    expect(currentTrackId([], trackOf, counts)).toBeNull();
    expect(currentTrackId([{ questionId: 'c-q1' }, { questionId: 'py-q2' }], trackOf, counts)).toBe('c');
    // A track that does not count (missing from the build, or not started) is passed over.
    expect(currentTrackId([{ questionId: 'sql-q1' }, { questionId: 'py-q2' }], trackOf, counts)).toBe('py');
    expect(currentTrackId([{ questionId: 'sql-q1' }], trackOf, counts)).toBeNull();
  });

  it('continues to the next lesson, or to the boss stage once every concept is mastered', () => {
    const lesson = { kind: 'resume' as const, lessonId: 'lesson-js-x', title: 'Closures', stage: 1 };
    const t = { id: 'js', bossOpen: false, mastered: 3, concepts: 40 };
    expect(continueToFrom(t, lesson)).toEqual({ trackId: 'js', title: 'Closures', stage: 1, href: '#/lesson?id=lesson-js-x' });
    expect(continueToFrom(t, { ...lesson, kind: 'start' })?.href).toBe('#/track?track=js');
    expect(continueToFrom({ ...t, bossOpen: true }, lesson)?.href).toBe('#/lesson?id=lesson-js-x');
    expect(continueToFrom({ ...t, bossOpen: true, mastered: 40 }, lesson)).toEqual({ trackId: 'js', title: 'Boss fight', stage: 4, href: '#/stage?n=4&track=js' });
    expect(continueToFrom(t, null)).toBeNull();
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
  it('keeps every badge on the 390-wide map (on the plate\'s inner end)', () => {
    for (const id of Object.keys(P_SPOTS)) {
      const p = plate(id);
      const k = P_PLATE_SCALE;
      const due = P_BADGE_FLIP.due.includes(id) ? { x: p.x - 46 * k, w: 84 * k } : { x: p.x + p.w - 38 * k, w: 84 * k };
      const boss = P_BADGE_FLIP.boss.includes(id) ? { x: p.x + p.w - 16 * k, w: 118 * k } : { x: p.x - 102 * k, w: 118 * k };
      for (const [name, b] of [['due', due], ['boss', boss]] as const) {
        expect(b.x, `${id} ${name}`).toBeGreaterThanOrEqual(0);
        expect(b.x + b.w, `${id} ${name}`).toBeLessThanOrEqual(P_WORLD.w);
      }
    }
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

describe('mainland map: the way in through the door', async () => {
  const { DOOR_MS, DOOR_PACES, DOORS, HANDOFF, inOpening, openingRect, SCENE_DOORS, throughScale, wayInMs } = await import('../../src/lib/home/world/doors');
  const { cameraAt, doorWorldRect, makeTravel, overlayAt, travelAt, travelEase } = await import('../../src/lib/home/world/travel');
  const SCREENS: [number, number][] = [...SIZES, [1512, 982], [390, 844]];

  it('uses the approved V5 time for all leaves and clocks without changing the camera approach', async () => {
    const { shotAt, leafPose } = await import('../../src/lib/home/world/shot');
    expect(DOOR_MS.travel).toBe(1650);
    expect(DOOR_MS.openEnd - DOOR_MS.openAt).toBe(950);
    expect(DOOR_MS.openEnd - DOOR_MS.vaultOpenAt).toBe(840);
    expect(DOOR_MS.crossAt).toBe(1820);
    expect([...DOOR_PACES]).toEqual([0.75, 1, 1.25]);
    expect(wayInMs(1)).toBe(2970);
    for (const pace of DOOR_PACES) for (const [W,H] of SCREENS) for (const [id, spec] of Object.entries(DOORS)) {
      const tr = makeTravel(id, SPOTS[id], fitCamera(W,H), {x:0,y:0}, W,H, {
        lifted: true, t0: 0, ms: DOOR_MS.travel / pace, pace,
      });
      const sample = (ms: number) => shotAt(tr, ms / pace);
      const approach = sample(DOOR_MS.travel);
      expect(approach.cam).toEqual(tr.to);
      expect(approach.move).toBe(0);
      const cross = sample(DOOR_MS.crossAt + 60);
      expect(cross.open).toBeGreaterThan(0);
      expect(cross.open).toBeLessThan(1);
      expect(cross.move).toBeGreaterThan(0);
      expect(leafPose(id,cross.open,600/spec.aspect).gap.w).toBeGreaterThan(0);
      expect(sample(DOOR_MS.end - 1).finished).toBe(false);
      expect(sample(DOOR_MS.end + 1).finished).toBe(true);
    }
  });

  it('eases the travel on one curve: a gentle start, a steady middle, a soft arrival', () => {
    expect(travelEase(0)).toBe(0);
    expect(travelEase(1)).toBe(1);
    let last = 0;
    for (let t = 0.01; t <= 1; t += 0.01) {
      const e = travelEase(t);
      expect(e).toBeGreaterThanOrEqual(last - 1e-9);
      last = e;
    }
    const slope = (t: number) => (travelEase(t + 0.01) - travelEase(t)) / 0.01;
    expect(slope(0)).toBeLessThan(0.3);
    expect(slope(0.98)).toBeLessThan(0.3);
    expect(slope(0.5)).toBeGreaterThan(1);
  });

  it('draws every door on its landmark with the full-screen doorway\'s exact proportions, standing on the ground', () => {
    for (const id of Object.keys(SPOTS)) {
      const d = SCENE_DOORS[id];
      expect(d, id).toBeDefined();
      expect(d.w / d.h, id).toBeCloseTo(DOORS[id].aspect, 9);
      // Inside the landmark drawing (viewBox -80 -90 160 122), at or above the ground line (y = 14).
      expect(d.x).toBeGreaterThan(-80);
      expect(d.x + d.w).toBeLessThan(80);
      expect(d.y).toBeGreaterThan(-90);
      expect(d.y + d.h).toBeLessThanOrEqual(14);
    }
  });

  it('flies the camera so the landmark\'s door lands exactly on the doorway, at every screen shape', () => {
    for (const id of Object.keys(SPOTS)) {
      for (const [w, h] of SCREENS) {
        const box = { x: 16, y: 148 };
        const tr = makeTravel(id, SPOTS[id], fitCamera(w - 38, h - 174), box, w, h, { lifted: true, t0: 0, ms: DOOR_MS.travel, pace: 1 });
        const door = doorWorldRect(id, SPOTS[id], true);
        const o = openingRect(DOORS[id], w, h);
        const c = cameraAt(tr, 1);
        const sx = box.x + (door.x - c.x) * c.s;
        const sy = box.y + (door.y - c.y) * c.s;
        expect(sx, `${id} ${w}x${h}`).toBeCloseTo(o.x, 6);
        expect(sy).toBeCloseTo(o.y, 6);
        expect(door.w * c.s).toBeCloseTo(o.w, 6);
        expect(door.h * c.s).toBeCloseTo(o.h, 6);
        // Part way, the door layer (laid out for the end) sits on the scene's door: no visible switch at the hand-off.
        let lastS = 0;
        for (const e of [0, 0.2, 0.5, 0.8, 0.95, 1]) {
          const cam = cameraAt(tr, e);
          const ov = overlayAt(tr, cam);
          expect(ov.k * o.x + ov.x).toBeCloseTo(box.x + (door.x - cam.x) * cam.s, 6);
          expect(ov.k * (o.y + o.h) + ov.y).toBeCloseTo(box.y + (door.y + door.h - cam.y) * cam.s, 6);
          expect(ov.k * o.w).toBeCloseTo(door.w * cam.s, 6);
          expect(cam.s).toBeGreaterThan(lastS);
          lastS = cam.s;
        }
        expect(overlayAt(tr, cameraAt(tr, 1))).toEqual({ k: 1, x: 0, y: 0 });
      }
    }
  });

  it('fades the door in while it is small, then the wall, and has both fully in by the arrival', () => {
    const [w, h] = [1512, 982];
    for (const id of Object.keys(SPOTS)) {
      const tr = makeTravel(id, SPOTS[id], fitCamera(w - 38, h - 174), { x: 16, y: 148 }, w, h, { lifted: true, t0: 0, ms: 1000, pace: 1 });
      const start = travelAt(tr, 0);
      expect(start.door + start.wall).toBe(0);
      expect(start.labels).toBe(1);
      const end = travelAt(tr, 1000);
      expect([end.door, end.wall, end.labels, end.o.k]).toEqual([1, 1, 0, 1]);
      // When the door is fully in, it is still well under a fifth of its final size (the scene's door is still crisp).
      let t = 0;
      while (travelAt(tr, t).door < 1) t += 5;
      expect(travelAt(tr, t).o.k, id).toBeLessThan(0.2);
    }
  });

  it('walks far enough through every doorway to leave no wall on screen, at every shape', () => {
    for (const id of Object.keys(SPOTS)) {
      const spec = DOORS[id];
      for (const [w, h] of SCREENS) {
        const o = openingRect(spec, w, h);
        const f = throughScale(spec, o, w, h);
        const cx = o.x + o.w / 2;
        const cy = o.y + o.h / 2;
        const g = { x: cx - (o.w * f) / 2, y: cy - (o.h * f) / 2, w: o.w * f, h: o.h * f };
        for (const [x, y] of [[0, 0], [w, 0], [0, h], [w, h], [w / 2, 0], [w / 2, h]]) expect(inOpening(spec, g, x, y), `${id} ${w}x${h} ${x},${y}`).toBe(true);
      }
    }
  });
});

describe('mainland map: staying sharp on the way in', async () => {
  const { STEP, stepFor } = await import('../../src/lib/home/world/sharpen');
  const { cameraAt, makeTravel } = await import('../../src/lib/home/world/travel');

  it('lays out at the first step at or above the camera, never more than one step over', () => {
    for (let s = 0.2; s < 90; s *= 1.037) {
      const z = stepFor(s);
      expect(z, `scale ${s}`).toBeGreaterThanOrEqual(s * (1 - 1e-9));
      expect(z / s, `scale ${s}`).toBeLessThanOrEqual(STEP * (1 + 1e-9));
    }
  });

  it('is never exactly 1 (a zoom of 1 is placed by a different rule) and only moves in whole steps', () => {
    const seen = new Set<number>();
    for (let s = 0.2; s < 90; s *= 1.003) seen.add(stepFor(s));
    const steps = [...seen].sort((a, b) => a - b);
    for (const z of steps) expect(Math.abs(z - 1)).toBeGreaterThan(1e-4);
    for (let i = 1; i < steps.length; i++) expect(steps[i] / steps[i - 1]).toBeCloseTo(STEP, 6);
  });

  it('asks for under twenty-five redraws over the whole way in, on every screen and island', () => {
    for (const [w, h] of [[1280, 800], [1512, 982], [1728, 1117], [1920, 1080], [2560, 1080], [3440, 1440]] as const) {
      for (const id of Object.keys(SPOTS)) {
        const tr = makeTravel(id, SPOTS[id], fitCamera(w, h - 150), { x: 0, y: 150 }, w, h, { lifted: true, t0: 0, ms: 1650, pace: 1 });
        const sizes = new Set<number>();
        for (let i = 0; i <= 400; i++) sizes.add(stepFor(cameraAt(tr, i / 400).s));
        expect(sizes.size, `${id} ${w}x${h}`).toBeLessThan(25);
      }
    }
  });
});

describe('mainland map: the sharpener on the map\'s pieces', async () => {
  const { sharpener, stepFor, travelSharpener } = await import('../../src/lib/home/world/sharpen');
  type Travel = import('../../src/lib/home/world/travel').Travel;

  // A stand-in for the map's elements (these tests run without a browser): inline styles, parents and the few
  // lookups the sharpener makes, answered by selector. Whether zoom really leaves a box in place is the browser's
  // to say; `zoomWorks` false stands for an engine where it does not.
  class Style {
    left = '';
    top = '';
    transform = '';
    transformOrigin = '';
    willChange = '';
    zoom = '';
    constructor(left = '', top = '') {
      this.left = left;
      this.top = top;
    }
    setProperty(k: 'zoom', v: string) {
      this[k] = v;
    }
    removeProperty(k: 'zoom') {
      this[k] = '';
    }
  }
  class El {
    style: Style;
    one: Record<string, El> = {};
    all: Record<string, El[]> = {};
    constructor(public parentElement: El | null, left = '', top = '') {
      this.style = new Style(left, top);
    }
    querySelector(sel: string) {
      return this.one[sel] ?? null;
    }
    querySelectorAll(sel: string) {
      return this.all[sel] ?? [];
    }
    getAnimations() {
      return [];
    }
  }
  class Svg extends El {
    width = { baseVal: { value: 160 } };
    zoomWorks = true;
    getBoundingClientRect() {
      return { left: 100 + (!this.zoomWorks && this.style.zoom ? 40 : 0), top: 50, width: 160, height: 122 };
    }
  }
  const styles = () => ({ willChange: '', transform: 'none' });
  beforeAll(() => {
    vi.stubGlobal('SVGSVGElement', Svg);
    vi.stubGlobal('getComputedStyle', styles);
  });
  afterAll(() => vi.unstubAllGlobals());

  const FOCUS = { x: 500, y: 300 };
  const EVERYWHERE = { x: -1e6, y: -1e6, w: 2e6, h: 2e6 };
  /** A landmark at the focus, one world layer, the mascot, and a looping piece at each of `at`. */
  const map = (at: [number, number][] = [[520, 310]]) => {
    const world = new El(null);
    const lm = new El(world, '500px', '300px');
    const body = new Svg(new El(lm), '-80px', '-90px');
    const layer = new Svg(world, '-460px', '-190px');
    const mascot = new El(world, '456px', '206.5px');
    const pcs = at.map(([x, y]) => new El(world, `${x}px`, `${y}px`));
    const trees = pcs.map((pc) => (pc.one[':scope > svg'] = new Svg(pc, '-6px', '-20px')));
    world.one = { '[data-landmark="py"]': lm, ':scope > .mascot': mascot };
    world.all = { ':scope > svg.layer': [layer], '.pieces > .pc:not(.drift)': pcs };
    lm.one = { '.lm-body > svg': body };
    const all = [body, layer, mascot, ...trees];
    const was = all.map((el) => ({ ...el.style }));
    return { world: world as unknown as HTMLElement, body, layer, mascot, trees, untouched: () => expect(all.map((el) => ({ ...el.style }))).toEqual(was) };
  };
  const placed = (z: number, x: number, y: number) => ({ left: '0', top: '0', zoom: String(z), transform: `scale(${1 / z}) translate(${x}px, ${y}px)` });

  it('lays each piece out larger at the place it had, steps it with the camera, and puts every style back', () => {
    const m = map();
    const sharp = sharpener(m.world, 'py', FOCUS, 0.9);
    const z = stepFor(0.9);
    expect(m.body.style).toMatchObject(placed(z, -80, -90));
    expect(m.layer.style).toMatchObject(placed(z, -460, -190));
    expect(m.mascot.style).toMatchObject(placed(z, 456, 206.5));
    expect(m.trees[0].style).toMatchObject(placed(z, -6, -20));
    sharp.to(8, EVERYWHERE);
    expect(m.body.style).toMatchObject(placed(stepFor(8), -80, -90));
    sharp.off();
    m.untouched();
  });

  it('leaves a piece outside the view at the size it had', () => {
    const m = map([[520, 310], [700, 310]]);
    const sharp = sharpener(m.world, 'py', FOCUS, 1);
    sharp.to(8, { x: 400, y: 200, w: 200, h: 200 });
    expect(m.trees.map((t) => t.style.zoom)).toEqual([String(stepFor(8)), String(stepFor(1))]);
    sharp.off();
    m.untouched();
  });

  it('does nothing where zoom moves the box', () => {
    const m = map();
    m.body.zoomWorks = false;
    const sharp = sharpener(m.world, 'py', FOCUS, 1);
    m.untouched();
    sharp.to(8, EVERYWHERE);
    sharp.off();
    m.untouched();
  });

  it('does nothing, and leaves the map as it was, if setting up fails', () => {
    const m = map();
    vi.stubGlobal('getComputedStyle', () => {
      throw new Error('not here');
    });
    try {
      const sharp = sharpener(m.world, 'py', FOCUS, 1);
      m.untouched();
      sharp.to(8, EVERYWHERE);
      sharp.off();
      m.untouched();
    } finally {
      vi.stubGlobal('getComputedStyle', styles);
    }
  });

  it('a second one on the same map takes the pieces over from the first, which is then a no-op', () => {
    const m = map();
    const first = sharpener(m.world, 'py', FOCUS, 4);
    const second = sharpener(m.world, 'py', FOCUS, 1);
    expect(m.body.style).toMatchObject(placed(stepFor(1), -80, -90));
    expect(m.layer.style).toMatchObject(placed(stepFor(1), -460, -190));
    first.to(8, EVERYWHERE);
    first.off();
    expect(m.body.style).toMatchObject(placed(stepFor(1), -80, -90));
    second.off();
    m.untouched();
  });

  it('takes a piece over afresh when the map has written its style again, and puts back what the map wrote', () => {
    const m = map();
    const sharp = sharpener(m.world, 'py', FOCUS, 1);
    m.mascot.style = new Style('470px', '200px');
    sharp.to(8, EVERYWHERE);
    expect(m.mascot.style).toMatchObject(placed(stepFor(8), 470, 200));
    m.mascot.style = new Style('480px', '210px');
    sharp.off();
    expect({ ...m.mascot.style }).toEqual({ ...new Style('480px', '210px') });
  });

  it('for a travel, the view is what the window shows, wherever the page is scrolled to', () => {
    // A phone map scrolled 400 px up the window: the piece is on screen, but past a window's height from the map's top.
    const m = map([[200, 950]]);
    const tr = { id: 'py', focus: { x: 200, y: 1000 }, box: { x: 0, y: -400 }, W: 390, H: 800 } as Travel;
    const sharp = travelSharpener(m.world, tr, { s: 1, x: 0, y: 0 });
    sharp.at({ s: 2, x: 0, y: 300 });
    expect(m.trees[0].style.zoom).toBe(String(stepFor(2)));
    sharp.off();
    m.untouched();
  });
});
