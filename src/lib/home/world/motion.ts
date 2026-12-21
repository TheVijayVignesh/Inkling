// Moves the cast: where every actor is, which way it faces, which drawing it shows and how visible it is at time t
// (seconds). Pure functions of t (no clocks, no randomness at run time), so a pose can be unit-tested and the scene
// can hold any instant still (reduced motion shows t = 0).
import { DOLPHIN_SPOTS, FADE, FISH_SPOTS, RESIDENTS, SHOAL_SPOTS, type Actor, type Step } from './cast';
import { hash01, inRect, pointAt, track, type Pt, type Rect, type Track } from './geometry';
import { ROADS } from './scenery';

export interface Pose {
  x: number;
  y: number;
  /** Faces left (the drawings face right). */
  flip: boolean;
  /** Sprite id without the `hm-a-` prefix. */
  sprite: string;
  opacity: number;
  /** Degrees, for things that tilt (dolphins, a jumping fish). */
  rot: number;
  /** Extra scale (ripples grow, a flock lifts). */
  scale: number;
}

type Leg =
  | { kind: 'move'; tr: Track; d0: number; d1: number; dur: number; carry: boolean; hidden: boolean; hop: number }
  | { kind: 'wait'; dur: number; pose: string; anim: boolean; hidden: boolean; face: 0 | 1 | -1 };

export interface Timeline {
  actor: Actor;
  legs: Leg[];
  /** Start time of each leg within the loop. */
  starts: number[];
  period: number;
  /** Position and facing at the start and end of each leg. */
  ends: { p0: Pt; p1: Pt; f0: boolean; f1: boolean }[];
}

const HOP_LEN = 6;

function trackOf(go: Extract<Step, { go: unknown }>['go'], smooth: boolean): { tr: Track; d0: number; d1: number } {
  if (Array.isArray(go)) {
    const tr = track(go, smooth);
    return { tr, d0: 0, d1: tr.length };
  }
  const tr = track(ROADS[go.road]);
  return { tr, d0: go.from * tr.length, d1: go.to * tr.length };
}

export function compile(actor: Actor): Timeline {
  const legs: Leg[] = [];
  let last: Extract<Leg, { kind: 'move' }> | null = null;
  for (const s of actor.steps) {
    if ('wait' in s) {
      legs.push({ kind: 'wait', dur: s.wait, pose: s.pose ?? 's', anim: !!s.anim, hidden: !!s.hidden, face: s.face ?? 0 });
      continue;
    }
    const speed = s.speed ?? actor.speed;
    let leg: Extract<Leg, { kind: 'move' }>;
    if ('back' in s) {
      if (!last) throw new Error(`${actor.id}: "back" before any "go"`);
      leg = { ...last, d0: last.d1, d1: last.d0, carry: !!s.carry, hidden: !!s.hidden, hop: s.hop ?? 0 };
      leg.dur = Math.abs(leg.d1 - leg.d0) / speed;
    } else {
      const { tr, d0, d1 } = trackOf(s.go, s.smooth ?? true);
      leg = { kind: 'move', tr, d0, d1, dur: Math.abs(d1 - d0) / speed, carry: !!s.carry, hidden: !!s.hidden, hop: s.hop ?? 0 };
      last = leg;
    }
    legs.push(leg);
  }
  const starts: number[] = [];
  let t = 0;
  for (const l of legs) {
    starts.push(t);
    t += l.dur;
  }
  return { actor, legs, starts, period: t, ends: endsOf(legs) };
}

/** Where each leg starts and ends (a wait stays where the last move ended; a hidden wait moves, unseen, to where the next move starts). */
function endsOf(legs: Leg[]): Timeline['ends'] {
  const n = legs.length;
  const moveEnd = (l: Extract<Leg, { kind: 'move' }>, which: 0 | 1) => {
    const p = pointAt(l.tr, which ? l.d1 : l.d0);
    const dir = (l.d1 - l.d0) * p.dx;
    return { p: [p.x, p.y] as Pt, left: dir < 0 };
  };
  const prevMove = (i: number) => {
    for (let k = 1; k <= n; k++) {
      const l = legs[(i - k + n) % n];
      if (l.kind === 'move') return moveEnd(l, 1);
    }
    return { p: [0, 0] as Pt, left: false };
  };
  const nextMove = (i: number) => {
    for (let k = 1; k <= n; k++) {
      const l = legs[(i + k) % n];
      if (l.kind === 'move') return moveEnd(l, 0);
    }
    return { p: [0, 0] as Pt, left: false };
  };
  return legs.map((l, i) => {
    if (l.kind === 'move') {
      const a = moveEnd(l, 0);
      const b = moveEnd(l, 1);
      return { p0: a.p, p1: b.p, f0: a.left, f1: b.left };
    }
    const before = prevMove(i);
    const after = l.hidden ? nextMove(i) : before;
    const face = l.face === 0 ? before.left : l.face < 0;
    return { p0: before.p, p1: after.p, f0: face, f1: l.hidden && l.face === 0 ? after.left : face };
  });
}

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));

export function poseAt(tl: Timeline, time: number): Pose {
  const { actor, legs, starts, period, ends } = tl;
  const t = (((time + actor.offset) % period) + period) % period;
  let i = legs.length - 1;
  while (i > 0 && starts[i] > t) i--;
  const leg = legs[i];
  const tau = t - starts[i];
  const prevHidden = legs[(i - 1 + legs.length) % legs.length].hidden;
  const nextHidden = legs[(i + 1) % legs.length].hidden;
  let opacity = 1;
  if (leg.hidden) {
    const fade = leg.kind === 'move' ? 0.3 : FADE;
    const out = prevHidden ? 0 : clamp01(1 - tau / fade);
    const back = nextHidden ? 0 : clamp01(1 - (leg.dur - tau) / fade);
    opacity = Math.max(out, back);
  }
  const base = { rot: 0, scale: actor.scale ?? 1, opacity };
  if (leg.kind === 'wait') {
    const e = ends[i];
    const second = tau > leg.dur / 2;
    const [x, y] = second ? e.p1 : e.p0;
    const sprite = leg.anim ? `${actor.kind}-${leg.pose}${Math.floor(time * 2) % 2 ? 'b' : 'a'}` : `${actor.kind}-${leg.pose}`;
    return { ...base, x, y, flip: second ? e.f1 : e.f0, sprite };
  }
  const f = leg.dur > 0 ? tau / leg.dur : 1;
  const d = leg.d0 + (leg.d1 - leg.d0) * f;
  const p = pointAt(leg.tr, d);
  const walked = Math.abs(d - leg.d0);
  const stride = actor.stride ?? 2.2;
  const frame = Math.floor(walked / stride) % 2 ? 'b' : 'a';
  const left = (leg.d1 - leg.d0) * p.dx < 0;
  // Hops land exactly at both ends: a whole number of hops per move.
  const len = Math.abs(leg.d1 - leg.d0);
  const hops = Math.max(1, Math.round(len / HOP_LEN));
  const lift = leg.hop && len > 0 ? leg.hop * Math.abs(Math.sin((Math.PI * walked * hops) / len)) : 0;
  return { ...base, x: p.x, y: p.y - lift, flip: left, sprite: `${actor.kind}-${leg.carry ? 'c' : ''}${frame}` };
}

// ---------------------------------------------------------------- shore birds
// Three birds peck along the JavaScript beach's waterline, at whichever of two spots is away from the stroller; when
// the stroller crosses the middle of the beach they lift off, flutter out over the water and land at the other spot.

export const BIRD_SPOTS: [Pt, Pt] = [
  [38, 404],
  [42, 468],
];
const BIRD_SPLIT = 436;
const BIRD_FLIGHT = 2.4;

export function shoreBirds(stroller: Timeline, time: number): Pose {
  const half = (t: number) => poseAt(stroller, t).y < BIRD_SPLIT;
  const now = half(time);
  // Find the stroller's last crossing within the flight time (sampled every 0.1 s).
  let crossed = -1;
  for (let k = 1; k <= BIRD_FLIGHT * 10; k++) {
    if (half(time - k / 10) !== now) {
      crossed = (k - 0.5) / 10;
      break;
    }
  }
  const home = now ? BIRD_SPOTS[1] : BIRD_SPOTS[0];
  const base = { rot: 0, scale: 1, opacity: 1 };
  if (crossed < 0) {
    const look = hash01(Math.floor(time / 1.3) + 7) < 0.4;
    return { ...base, x: home[0], y: home[1], flip: hash01(Math.floor(time / 3.1)) < 0.5, sprite: look ? 'birds-look' : 'birds-peck' };
  }
  const from = now ? BIRD_SPOTS[0] : BIRD_SPOTS[1];
  const p = crossed / BIRD_FLIGHT;
  const arc = Math.sin(Math.PI * p);
  return {
    ...base,
    x: from[0] + (home[0] - from[0]) * p - 16 * arc,
    y: from[1] + (home[1] - from[1]) * p - 12 * arc,
    flip: true,
    sprite: Math.floor(time * 8) % 2 ? 'birds-flyb' : 'birds-flya',
  };
}

// ---------------------------------------------------------------- visitors
// Each visitor turns up once per `every` seconds (give or take `jitter`), at a spot chosen from the spots on screen.

export interface VisitorEvent {
  /** Seconds since the event began. */
  t: number;
  /** Index of the event (for repeatable choices). */
  n: number;
  /** Chosen spot index among the candidates. */
  spot: number;
}

export function eventAt(time: number, every: number, dur: number, jitter: number, salt: number): { t: number; n: number } | null {
  const n = Math.floor(time / every);
  for (const k of [n, n - 1]) {
    const start = k * every + (hash01(k * 31 + salt) - 0.5) * 2 * jitter + jitter;
    if (time >= start && time < start + dur) return { t: time - start, n: k };
  }
  return null;
}

const HIDDEN: Pose = { x: 0, y: 0, flip: false, sprite: 'ripple', opacity: 0, rot: 0, scale: 1 };

/** Spots whose whole run is on screen (with a margin), so a visitor is never wasted off the edge. */
export const onScreen = (pts: readonly Pt[], view: Rect, m = 30) => pts.every(([x, y]) => inRect({ x: view.x + m, y: view.y + m, w: view.w - 2 * m, h: view.h - 2 * m }, x, y));

/** A candidate for event n: walks the list in a shuffled order, so the same place never comes twice in a row (within a round). */
function pick<T>(cands: T[], n: number, salt: number): T | null {
  const k = cands.length;
  if (!k) return null;
  const round = Math.floor(n / k);
  return cands[(n + Math.floor(hash01(round * 17 + salt) * k)) % k];
}

export const DOLPHINS_MAX = 5;
const DOLPHIN = { every: 60, dur: 15, jitter: 10, jumps: 4, air: 0.5, height: 16 };

/** The school of dolphins: one pose per dolphin and one per ripple (2 x DOLPHINS_MAX poses). */
export function dolphins(time: number, view: Rect, spots: readonly (readonly [Pt, Pt])[] = DOLPHIN_SPOTS): Pose[] {
  const out: Pose[] = Array.from({ length: DOLPHINS_MAX * 2 }, () => HIDDEN);
  const ev = eventAt(time, DOLPHIN.every, DOLPHIN.dur + 4, DOLPHIN.jitter, 3);
  if (!ev) return out;
  const spot = pick(
    spots.filter((s) => onScreen(s, view, 12)),
    ev.n,
    5,
  );
  if (!spot) return out;
  const [[x0, y0], [x1, y1]] = spot;
  const size = 3 + Math.floor(hash01(ev.n * 13 + 1) * 3);
  const len = Math.hypot(x1 - x0, y1 - y0);
  const ux = (x1 - x0) / len;
  const uy = (y1 - y0) / len;
  const left = x1 < x0;
  for (let i = 0; i < size; i++) {
    const lag = i * 0.75 + hash01(ev.n * 7 + i) * 0.3;
    const side = (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 7;
    const u = (ev.t - lag) / DOLPHIN.dur;
    if (u < 0 || u > 1) continue;
    const jf = u * DOLPHIN.jumps;
    const j = Math.floor(jf);
    const ph = (jf - j) / DOLPHIN.air; // 0..1 while in the air
    const along = u * len;
    const bx = x0 + ux * along - uy * side;
    const by = y0 + uy * along + ux * side * 0.4;
    if (ph <= 1) {
      const h = DOLPHIN.height * Math.sin(Math.PI * ph);
      const tilt = (ph - 0.5) * 70;
      out[i] = { x: bx, y: by - h, flip: left, sprite: 'dolphin', opacity: 1, rot: left ? -tilt : tilt, scale: 1 };
    }
    // A ripple where it surfaced and where it dived, each fading over 0.9 s.
    const sinceUp = (jf - j) * (DOLPHIN.dur / DOLPHIN.jumps);
    const sinceDown = sinceUp - DOLPHIN.air * (DOLPHIN.dur / DOLPHIN.jumps);
    const age = sinceDown >= 0 ? sinceDown : sinceUp;
    if (age < 0.9) {
      const at = ((j + (sinceDown >= 0 ? DOLPHIN.air : 0)) / DOLPHIN.jumps) * len;
      const rx = x0 + ux * at - uy * side;
      const ry = y0 + uy * at + ux * side * 0.4;
      out[DOLPHINS_MAX + i] = { x: rx, y: ry + 1, flip: false, sprite: 'ripple', opacity: 1 - age / 0.9, rot: 0, scale: 0.6 + age };
    }
  }
  return out;
}

const FISH = { every: 23, dur: 1.2, jitter: 6 };

/** A fish jumping (river or sea): the fish and its splash ripple. */
export function jumpingFish(time: number, view: Rect): [Pose, Pose] {
  const ev = eventAt(time, FISH.every, FISH.dur + 1, FISH.jitter, 11);
  if (!ev) return [HIDDEN, HIDDEN];
  const spot = pick(
    FISH_SPOTS.filter((p) => onScreen([p], view)),
    ev.n,
    13,
  );
  if (!spot) return [HIDDEN, HIDDEN];
  const left = hash01(ev.n * 5 + 2) < 0.5;
  const dir = left ? -1 : 1;
  const ph = ev.t / FISH.dur;
  const fish: Pose =
    ph <= 1
      ? { x: spot[0] + dir * (ph - 0.5) * 12, y: spot[1] - 13 * Math.sin(Math.PI * ph), flip: left, sprite: 'fish', opacity: 1, rot: dir * (ph - 0.5) * 120, scale: 1 }
      : HIDDEN;
  const since = ph <= 1 ? ev.t : ev.t - FISH.dur;
  const at = ph <= 1 ? spot[0] - dir * 6 : spot[0] + dir * 6;
  const ripple: Pose = since < 0.9 ? { x: at, y: spot[1] + 1, flip: false, sprite: 'ripple', opacity: 1 - since / 0.9, rot: 0, scale: 0.5 + since * 0.8 } : HIDDEN;
  return [fish, ripple];
}

const SHOAL = { every: 31, dur: 7, jitter: 8 };

/** A shoal shimmering in the shallows: fades in, drifts a little, fades out. */
export function shoal(time: number, view: Rect): Pose {
  const ev = eventAt(time, SHOAL.every, SHOAL.dur, SHOAL.jitter, 21);
  if (!ev) return HIDDEN;
  const spot = pick(
    SHOAL_SPOTS.filter((p) => onScreen([p], view)),
    ev.n,
    23,
  );
  if (!spot) return HIDDEN;
  const ph = ev.t / SHOAL.dur;
  const flick = 0.75 + 0.25 * Math.sin(ev.t * 9);
  return { x: spot[0] + ph * 10, y: spot[1] + Math.sin(ev.t * 1.3) * 1.5, flip: false, sprite: 'shoal', opacity: Math.sin(Math.PI * ph) * flick, rot: 0, scale: 1 };
}

/** Bird flights between treetops (lift off, fly, settle into the trees). Pairs avoid every plate (tested). */
export const FLOCK_FLIGHTS: [Pt, Pt][] = [
  [
    [128, 472],
    [236, 470],
  ],
  [
    [470, 330],
    [600, 362],
  ],
  [
    [770, 92],
    [652, 112],
  ],
  [
    [884, 470],
    [916, 446],
  ],
  [
    [540, 590],
    [454, 600],
  ],
  [
    [214, 116],
    [330, 150],
  ],
];
const FLOCK = { every: 43, dur: 13, jitter: 9 };

export function flock(time: number, view: Rect): Pose {
  const ev = eventAt(time, FLOCK.every, FLOCK.dur, FLOCK.jitter, 41);
  if (!ev) return HIDDEN;
  const pair = pick(
    FLOCK_FLIGHTS.filter((p) => onScreen(p, view)),
    ev.n,
    43,
  );
  if (!pair) return HIDDEN;
  const [[ax, ay], [bx, by]] = hash01(ev.n * 3 + 9) < 0.5 ? pair : [pair[1], pair[0]];
  const ph = ev.t / FLOCK.dur;
  const lift = 30 * Math.sin(Math.PI * ph);
  const ease = ph * ph * (3 - 2 * ph);
  return {
    x: ax + (bx - ax) * ease,
    y: ay + (by - ay) * ease - lift,
    flip: bx < ax,
    sprite: Math.floor(time * 6) % 2 ? 'flock-b' : 'flock-a',
    opacity: clamp01(Math.min(ph / 0.1, (1 - ph) / 0.12)),
    rot: 0,
    scale: 0.5 + 0.5 * clamp01(Math.min(ph / 0.15, (1 - ph) / 0.15)),
  };
}

/** A leaf drifting down from one of the swaying trees now and then. */
export function leaf(time: number, trees: readonly Pt[]): Pose {
  const ev = eventAt(time, 17, 5, 5, 61);
  if (!ev || !trees.length) return HIDDEN;
  const [tx, ty] = trees[Math.floor(hash01(ev.n * 3 + 1) * trees.length)];
  const ph = ev.t / 5;
  return {
    x: tx + 6 + Math.sin(ev.t * 2.4) * 3 + ph * 6,
    y: ty - 26 + ph * 24,
    flip: false,
    sprite: 'leaf',
    opacity: clamp01(Math.min(ph / 0.1, (1 - ph) / 0.2)),
    rot: Math.sin(ev.t * 2.4) * 50,
    scale: 1,
  };
}

/** Every resident's timeline, compiled once. */
export const TIMELINES: Timeline[] = RESIDENTS.map(compile);

/** The instant shown under reduced motion: the one (in the first two minutes) with the most residents out and about. */
export function stillTime(timelines: readonly Timeline[] = TIMELINES): number {
  let best = 0;
  let most = -1;
  for (let t = 0; t < 120; t += 0.5) {
    const n = timelines.reduce((a, tl) => a + (poseAt(tl, t).opacity > 0.95 ? 1 : 0), 0);
    if (n > most) {
      most = n;
      best = t;
    }
  }
  return best;
}
