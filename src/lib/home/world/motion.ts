// Moves the cast: where every actor is, which way it faces, which drawing it shows and how visible it is at time t
// (seconds).
//
// Nobody runs on a fixed loop. Each resident lives one routine after another (cast.ts: its usual `steps` or one of its
// `routines`, chosen at random each time), with every pause and pace stretched a little, sometimes turning back part
// way or stopping for a look on the way, and with a few idle actions at home in between. Visitors (dolphins, fish,
// shoals, flocks, leaves) turn up at irregular intervals at a spot picked at random. So the scene never comes back to
// an earlier state, and no two actors fall into step.
//
// All of it comes from one seed (seedLife): the same seed gives the same life, so tests and screenshots are
// reproducible (#/dev/map?seed=7), while a normal page load picks a new seed. A pose is still a function of t: each
// actor's life is written ahead lazily and looked up, so the scene can hold any instant still (reduced motion).
import { DOLPHIN_SPOTS, FADE, FISH_SPOTS, IDLES, LINGER, RESIDENTS, SHOAL_SPOTS, type Actor, type Idle, type Step } from './cast';
import { hash01, inRect, pointAt, track, type Pt, type Rect, type Track } from './geometry';
import { WORLD } from './layout';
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

// ---------------------------------------------------------------- the seed

function initialSeed(): number {
  const hash = (globalThis as { location?: { hash?: string } }).location?.hash ?? '';
  const m = /[?&]seed=(\d+)/.exec(hash);
  if (m) return Number(m[1]) >>> 0;
  return typeof window === 'undefined' ? 1 : (Math.random() * 2 ** 32) >>> 0;
}

let SEED = initialSeed();
/** Bumped on every reseed, so lives written under the old seed are thrown away. */
let EPOCH = 0;

/** Starts the map's life over from this seed (the same seed always gives the same life). */
export function seedLife(seed: number): void {
  SEED = seed >>> 0;
  EPOCH++;
  for (const s of Object.values(SCHEDULES)) s.starts.length = 0;
  TOGGLES.clear();
  GULL_TRIPS.clear();
}

/** A value in [0, 1) for these numbers under the current seed (for the scenery's own timings: sway, smoke...). */
export const lifeRandom = (...ns: number[]) => rnd(...ns);
export const lifeSeed = () => SEED;

/** An integer hash of a few numbers (mixed with the seed). */
function mix(...ns: number[]): number {
  let h = SEED ^ 0x2545f491;
  for (const n of ns) {
    h = Math.imul(h ^ (n | 0), 0x9e3779b1);
    h ^= h >>> 15;
  }
  return h | 0;
}
/** A value in [0, 1) for these numbers, under the current seed. */
const rnd = (...ns: number[]) => hash01(mix(...ns));
const idNum = (id: string) => [...id].reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 16777619), 2166136261) | 0;

/** A seeded stream of values in [0, 1) (mulberry32). */
function stream(...ns: number[]): () => number {
  let a = mix(...ns);
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ---------------------------------------------------------------- routines

export type Leg =
  | { kind: 'move'; tr: Track; d0: number; d1: number; dur: number; carry: boolean; hidden: boolean; hop: number }
  | { kind: 'wait'; dur: number; pose: string; anim: boolean; hidden: boolean; face: 0 | 1 | -1 };
type Move = Extract<Leg, { kind: 'move' }>;

interface Routine {
  legs: Leg[];
  /** A walk out and back with only waits between (indices of the two moves), which can be cut short. */
  outBack: [number, number] | null;
}

export interface Timeline {
  actor: Actor;
  /** Every leg of every routine it can choose (for the tests and the scenery drawn in front). */
  legs: Leg[];
  routines: Routine[];
  /** Length of its usual routine as written (its lives are never this regular). */
  period: number;
  /** The resident it follows (the dog's villager). */
  lead?: Timeline;
  /** Its life so far, written ahead as needed. */
  life: Life | null;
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

function compileSteps(actor: Actor, steps: Step[]): Routine {
  const legs: Leg[] = [];
  let last: Move | null = null;
  for (const s of steps) {
    if ('wait' in s) {
      legs.push({ kind: 'wait', dur: s.wait, pose: s.pose ?? 's', anim: !!s.anim, hidden: !!s.hidden, face: s.face ?? 0 });
      continue;
    }
    const speed = s.speed ?? actor.speed;
    let leg: Move;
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
  let outBack: Routine['outBack'] = null;
  for (let i = 0; i < legs.length && !outBack; i++) {
    const a = legs[i];
    if (a.kind !== 'move' || a.hidden) continue;
    for (let j = i + 1; j < legs.length; j++) {
      const b = legs[j];
      if (b.kind === 'wait') continue;
      if (b.tr === a.tr && b.d0 === a.d1 && b.d1 === a.d0 && !b.hidden) outBack = [i, j];
      break;
    }
  }
  return { legs, outBack };
}

const at = (l: Move, d: number): Pt => {
  const p = pointAt(l.tr, d);
  return [p.x, p.y];
};
const near = (a: Pt, b: Pt, m = 1.5) => Math.hypot(a[0] - b[0], a[1] - b[1]) <= m;

export function compile(actor: Actor): Timeline {
  const routines = [actor.steps, ...(actor.routines ?? [])].map((s) => compileSteps(actor, s));
  // Every routine starts and ends at the same home, or out of sight: so one can follow another anywhere, unseen.
  const firstMove = (r: Routine) => r.legs.find((l): l is Move => l.kind === 'move');
  const lastMove = (r: Routine) => [...r.legs].reverse().find((l): l is Move => l.kind === 'move');
  const home0 = firstMove(routines[0]);
  if (!home0) throw new Error(`${actor.id}: a routine with no move`);
  const home = at(home0, home0.d0);
  for (const r of routines) {
    const a = firstMove(r);
    const b = lastMove(r);
    if (!a || !b) throw new Error(`${actor.id}: a routine with no move`);
    if (!r.legs[0].hidden && !near(at(a, a.d0), home)) throw new Error(`${actor.id}: a routine that starts in view away from home`);
    if (!r.legs[r.legs.length - 1].hidden && !near(at(b, b.d1), home)) throw new Error(`${actor.id}: a routine that ends in view away from home`);
  }
  const period = routines[0].legs.reduce((a, l) => a + l.dur, 0);
  return { actor, legs: routines.flatMap((r) => r.legs), routines, period, life: null };
}

// ---------------------------------------------------------------- a life, written ahead

/** One stretch of an actor's life, at absolute times. */
interface Live {
  t0: number;
  dur: number;
  hidden: boolean;
  move: Move | null;
  d0: number;
  d1: number;
  pose: string;
  anim: boolean;
  /** Where it is (and which way it faces) at the start and end. */
  p0: Pt;
  p1: Pt;
  f0: boolean;
  f1: boolean;
}

interface Life {
  epoch: number;
  legs: Live[];
  /** Time written up to. */
  end: number;
  pos: Pt;
  left: boolean;
  rng: () => number;
  /** Hidden waits still waiting to learn where it comes back into view. */
  pending: Live[];
  last: number;
  /** Some of the past has been forgotten. */
  pruned: boolean;
}

const between = (r: () => number, a: number, b: number) => a + (b - a) * r();

function newLife(tl: Timeline): Life {
  const rng = stream(idNum(tl.actor.id), 7);
  const m = tl.routines[0].legs.find((l): l is Move => l.kind === 'move')!;
  const p = pointAt(m.tr, m.d0);
  const life: Life = { epoch: EPOCH, legs: [], end: 0, pos: [p.x, p.y], left: (m.d1 - m.d0) * p.dx < 0, rng, pending: [], last: 0, pruned: false };
  // Start somewhere in the middle of things: a random way into a first routine, written from a little before.
  life.end = -60 - tl.actor.offset - rng() * (tl.period + 30);
  return life;
}

function pushWait(life: Life, dur: number, pose: string, anim: boolean, hidden: boolean, face: boolean | null) {
  if (dur <= 0) return;
  if (!hidden) settle(life, life.pos);
  const f = face ?? life.left;
  const leg: Live = { t0: life.end, dur, hidden, move: null, d0: 0, d1: 0, pose, anim, p0: life.pos, p1: life.pos, f0: f, f1: f };
  life.legs.push(leg);
  life.end += dur;
  if (hidden) life.pending.push(leg);
  else life.left = f;
}

/** Hidden waits come back into view where the next thing in view happens. */
function settle(life: Life, p: Pt, left = life.left) {
  for (const h of life.pending) {
    h.p1 = p;
    h.f1 = left;
  }
  life.pending = [];
  life.pos = p;
}

function pushMove(life: Life, m: Move, d0: number, d1: number, speed: number, hidden = m.hidden) {
  const len = Math.abs(d1 - d0);
  if (len <= 0) return;
  const a = pointAt(m.tr, d0);
  const b = pointAt(m.tr, d1);
  const p0: Pt = [a.x, a.y];
  const p1: Pt = [b.x, b.y];
  const l0 = (d1 - d0) * a.dx < 0;
  const l1 = (d1 - d0) * b.dx < 0;
  settle(life, p0, l0);
  const dur = (len / Math.abs(m.d1 - m.d0)) * m.dur * speed;
  life.legs.push({ t0: life.end, dur, hidden, move: m, d0, d1, pose: '', anim: false, p0, p1, f0: l0, f1: l1 });
  life.end += dur;
  life.pos = p1;
  life.left = l1;
}

/** A move, perhaps with a stop part way for a look round. */
function walk(tl: Timeline, life: Life, m: Move, d0: number, d1: number) {
  const r = life.rng;
  const pace = between(r, 0.86, 1.16);
  const linger = tl.actor.linger ?? LINGER[tl.actor.kind] ?? 0;
  if (!m.hidden && Math.abs(d1 - d0) > 18 && r() < linger) {
    const dm = d0 + (d1 - d0) * between(r, 0.3, 0.7);
    pushMove(life, m, d0, dm, pace);
    pushWait(life, between(r, 0.8, 2.2), 's', false, false, null);
    if (r() < 0.5) pushWait(life, between(r, 0.8, 1.8), 's', false, false, !life.left);
    pushMove(life, m, dm, d1, between(r, 0.86, 1.16));
  } else pushMove(life, m, d0, d1, pace);
}

function idle(life: Life, i: Idle) {
  pushWait(life, between(life.rng, i.min, i.max), i.pose, !!i.anim, false, i.turn ? !life.left : null);
}

/** One routine, varied: pauses and paces stretched, perhaps cut short or with a look round. */
function live(tl: Timeline, life: Life) {
  const r = life.rng;
  const { routines, actor } = tl;
  const rt = routines[r() < 0.45 || routines.length === 1 ? 0 : 1 + Math.floor(r() * (routines.length - 1))];
  const legs = rt.legs;
  const idles = actor.idles ?? IDLES[actor.kind];
  // Between routines: if it is in view at home, a few idle things first; if out of sight, a while longer there.
  const first = life.legs.length === 0;
  const shown = !first && !life.legs[life.legs.length - 1].hidden;
  if (shown && !legs[0].hidden) {
    const n = Math.floor(r() * 3);
    for (let k = 0; k < n; k++) idle(life, idles[Math.floor(r() * idles.length)]);
  } else if (!first) {
    const away = legs.reduce((a, l) => a + (l.hidden && l.kind === 'wait' ? l.dur : 0), 0);
    pushWait(life, r() * Math.min(20, Math.max(4, away * 0.8)), 's', false, true, null);
  }
  const cut = rt.outBack && r() < (actor.turnBack ?? 0) ? rt.outBack : null;
  for (let i = 0; i < legs.length; i++) {
    const l = legs[i];
    if (cut && i === cut[0] && l.kind === 'move') {
      // Turn back part way: a look round, and back the way it came (the far end skipped this time).
      const dm = l.d0 + (l.d1 - l.d0) * between(r, 0.3, 0.75);
      const back = legs[cut[1]] as Move;
      pushMove(life, l, l.d0, dm, between(r, 0.86, 1.16));
      idle(life, idles[Math.floor(r() * idles.length)]);
      if (r() < 0.5) idle(life, idles[Math.floor(r() * idles.length)]);
      pushMove(life, back, dm, back.d1, between(r, 0.86, 1.16));
      i = cut[1];
      continue;
    }
    if (l.kind === 'move') {
      walk(tl, life, l, l.d0, l.d1);
      continue;
    }
    const face = l.face === 0 ? null : l.face < 0;
    if (l.hidden) {
      pushWait(life, l.dur * between(r, 0.55, 1.9), l.pose, l.anim, true, face);
    } else if (l.pose === 's' && !l.anim && l.dur >= 2.5 && r() < 0.4) {
      // A plain pause becomes a look round: stand, turn, turn back.
      const d = l.dur * between(r, 0.7, 1.5);
      const f = face ?? life.left;
      pushWait(life, d * 0.45, 's', false, false, f);
      pushWait(life, d * 0.3, 's', false, false, !f);
      pushWait(life, d * 0.25, 's', false, false, f);
    } else {
      pushWait(life, l.dur * between(r, 0.6, 1.5), l.pose, l.anim, false, face);
    }
  }
}

/** Its life up to (at least) a little past `time`. */
function lifeTo(tl: Timeline, time: number): Life {
  let life = tl.life;
  if (!life || life.epoch !== EPOCH || (life.pruned && time < life.legs[0].t0)) life = tl.life = newLife(tl);
  // Write ahead, so that a hidden wait round about now already knows where it comes back into view.
  while (life.end < time + 2 || (life.pending.length && life.pending[0].t0 <= time + 2)) live(tl, life);
  // Forget the distant past now and then (a query from before it starts the life again from its seed).
  if (life.legs.length > 4000) {
    const keep = life.legs.findIndex((l) => l.t0 + l.dur >= time - 900);
    if (keep > 0) {
      life.legs.splice(0, keep);
      life.pruned = true;
    }
  }
  return life;
}

function find(legs: Live[], t: number, hint: number): number {
  if (hint < legs.length && legs[hint].t0 <= t && t < legs[hint].t0 + legs[hint].dur) return hint;
  let lo = 0;
  let hi = legs.length - 1;
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1;
    if (legs[mid].t0 <= t) lo = mid;
    else hi = mid - 1;
  }
  return lo;
}

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));

export function poseAt(tl: Timeline, time: number): Pose {
  const { actor } = tl;
  const f = actor.follow;
  const src = f ? (tl.lead ?? tl) : tl;
  const t = f && tl.lead ? time - f.lag : time;
  const life = lifeTo(src, t);
  const legs = life.legs;
  const i = find(legs, t, life.last);
  life.last = i;
  const leg = legs[i];
  const tau = Math.max(0, Math.min(leg.dur, t - leg.t0));
  const prevHidden = i > 0 ? legs[i - 1].hidden : leg.hidden;
  const nextHidden = i + 1 < legs.length ? legs[i + 1].hidden : leg.hidden;
  const [dx, dy] = f && tl.lead ? [f.dx, f.dy] : [0, 0];
  let opacity = 1;
  if (leg.hidden) {
    const fade = leg.move ? 0.3 : FADE;
    const out = prevHidden ? 0 : clamp01(1 - tau / fade);
    const back = nextHidden ? 0 : clamp01(1 - (leg.dur - tau) / fade);
    opacity = Math.max(out, back);
  }
  const base = { rot: 0, scale: actor.scale ?? 1, opacity };
  if (!leg.move) {
    const second = tau > leg.dur / 2;
    const [x, y] = second ? leg.p1 : leg.p0;
    const sprite = leg.anim ? `${actor.kind}-${leg.pose}${Math.floor(time * 2) % 2 ? 'b' : 'a'}` : `${actor.kind}-${leg.pose}`;
    return { ...base, x: x + dx, y: y + dy, flip: second ? leg.f1 : leg.f0, sprite };
  }
  const m = leg.move;
  const fr = leg.dur > 0 ? tau / leg.dur : 1;
  const d = leg.d0 + (leg.d1 - leg.d0) * fr;
  const p = pointAt(m.tr, d);
  const walked = Math.abs(d - leg.d0);
  const stride = actor.stride ?? 2.2;
  const frame = Math.floor(walked / stride) % 2 ? 'b' : 'a';
  const left = (leg.d1 - leg.d0) * p.dx < 0;
  // Hops land exactly at both ends: a whole number of hops per move.
  const len = Math.abs(leg.d1 - leg.d0);
  const hops = Math.max(1, Math.round(len / HOP_LEN));
  const lift = m.hop && len > 0 ? m.hop * Math.abs(Math.sin((Math.PI * walked * hops) / len)) : 0;
  return { ...base, x: p.x + dx, y: p.y - lift + dy, flip: left, sprite: `${actor.kind}-${m.carry ? 'c' : ''}${frame}` };
}

/** Compiles a cast and links the followers to whom they follow. */
export function compileAll(actors: readonly Actor[]): Timeline[] {
  const tls = actors.map(compile);
  for (const tl of tls) if (tl.actor.follow) tl.lead = tls.find((o) => o.actor.id === tl.actor.follow!.id);
  return tls;
}

/** Start times of each routine leg in a life (for tests): when it sets off on a visible walk. */
export function departures(tl: Timeline, from: number, to: number): number[] {
  const life = lifeTo(tl, to);
  const out: number[] = [];
  let prev: Live | null = null;
  for (const l of life.legs) {
    if (l.t0 >= from && l.t0 < to && l.move && !l.hidden && (!prev || !prev.move)) out.push(l.t0);
    prev = l;
  }
  return out;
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
    const look = rnd(71, Math.floor(time / 1.3)) < 0.4;
    return { ...base, x: home[0], y: home[1], flip: rnd(73, Math.floor(time / 3.1)) < 0.5, sprite: look ? 'birds-look' : 'birds-peck' };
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
// Each kind of visitor turns up now and then: the gap before the next visit is drawn at random (between `gap[0]` and
// `gap[1]` seconds after the last one ends), and the spot is drawn at random among the spots on screen, never the
// same as last time.

export interface Schedule {
  /** Seconds a visit lasts. */
  dur: number;
  /** Seconds between one visit's end and the next one's start. */
  gap: [number, number];
  salt: number;
  /** Start times written so far. */
  starts: number[];
}

const sched = (dur: number, gap: [number, number], salt: number): Schedule => ({ dur, gap, salt, starts: [] });
/** About once a minute (start to start: 41 to 79 s), a school of dolphins; a fish every 10 to 36 s, and so on. */
export const SCHEDULES = {
  dolphins: sched(19, [22, 60], 3),
  fish: sched(2.2, [8, 34], 11),
  shoal: sched(7, [10, 40], 21),
  flock: sched(13, [14, 50], 41),
  leaf: sched(5, [4, 22], 61),
};

/** The visit under way at `time` (`t` seconds into it, `n` its number), or null. */
export function eventAt(time: number, s: Schedule): { t: number; n: number } | null {
  const { starts } = s;
  if (!starts.length) starts.push(-rnd(s.salt, -1) * (s.gap[1] + s.dur));
  while (starts[starts.length - 1] <= time) {
    const n = starts.length;
    starts.push(starts[n - 1] + s.dur + s.gap[0] + (s.gap[1] - s.gap[0]) * rnd(s.salt, n));
  }
  if (time < starts[0]) return null;
  let lo = 0;
  let hi = starts.length - 1;
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1;
    if (starts[mid] <= time) lo = mid;
    else hi = mid - 1;
  }
  const t = time - starts[lo];
  return t < s.dur ? { t, n: lo } : null;
}

const HIDDEN: Pose = { x: 0, y: 0, flip: false, sprite: 'ripple', opacity: 0, rot: 0, scale: 1 };

/** Spots whose whole run is on screen (with a margin), so a visitor is never wasted off the edge. */
export const onScreen = (pts: readonly Pt[], view: Rect, m = 30) => pts.every(([x, y]) => inRect({ x: view.x + m, y: view.y + m, w: view.w - 2 * m, h: view.h - 2 * m }, x, y));

/** A candidate for visit n, drawn at random but never the one chosen for the visit before. */
function pick<T>(cands: T[], n: number, salt: number): T | null {
  const k = cands.length;
  if (!k) return null;
  const choose = (m: number, depth: number): number => {
    const raw = Math.floor(rnd(salt, m) * k);
    if (depth === 0 || k === 1 || m <= 0) return raw;
    const prev = choose(m - 1, depth - 1);
    return raw !== prev ? raw : (raw + 1 + Math.floor(rnd(salt + 1, m) * (k - 1))) % k;
  };
  return cands[choose(n, 6)];
}

export const DOLPHINS_MAX = 5;
const DOLPHIN = { dur: 15, jumps: 4, air: 0.5, height: 16 };

/** The school of dolphins: one pose per dolphin and one per ripple (2 x DOLPHINS_MAX poses). */
export function dolphins(time: number, view: Rect, spots: readonly (readonly [Pt, Pt])[] = DOLPHIN_SPOTS): Pose[] {
  const out: Pose[] = Array.from({ length: DOLPHINS_MAX * 2 }, () => HIDDEN);
  const ev = eventAt(time, SCHEDULES.dolphins);
  if (!ev) return out;
  const spot = pick(
    spots.filter((s) => onScreen(s, view, 12)),
    ev.n,
    5,
  );
  if (!spot) return out;
  // Either way along the spot's run.
  const [[x0, y0], [x1, y1]] = rnd(9, ev.n) < 0.5 ? spot : [spot[1], spot[0]];
  const size = 3 + Math.floor(rnd(13, ev.n) * 3);
  const len = Math.hypot(x1 - x0, y1 - y0);
  const ux = (x1 - x0) / len;
  const uy = (y1 - y0) / len;
  const left = x1 < x0;
  for (let i = 0; i < size; i++) {
    const lag = i * 0.75 + rnd(7, ev.n, i) * 0.3;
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

const FISH = { dur: 1.2 };

/** A fish jumping (river or sea): the fish and its splash ripple. */
export function jumpingFish(time: number, view: Rect): [Pose, Pose] {
  const ev = eventAt(time, SCHEDULES.fish);
  if (!ev) return [HIDDEN, HIDDEN];
  const spot = pick(
    FISH_SPOTS.filter((p) => onScreen([p], view)),
    ev.n,
    13,
  );
  if (!spot) return [HIDDEN, HIDDEN];
  const left = rnd(2, ev.n) < 0.5;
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

const SHOAL = { dur: SCHEDULES.shoal.dur };

/** A shoal shimmering in the shallows: fades in, drifts a little, fades out. */
export function shoal(time: number, view: Rect): Pose {
  const ev = eventAt(time, SCHEDULES.shoal);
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
const FLOCK = { dur: SCHEDULES.flock.dur };

export function flock(time: number, view: Rect): Pose {
  const ev = eventAt(time, SCHEDULES.flock);
  if (!ev) return HIDDEN;
  const pair = pick(
    FLOCK_FLIGHTS.filter((p) => onScreen(p, view)),
    ev.n,
    43,
  );
  if (!pair) return HIDDEN;
  const [[ax, ay], [bx, by]] = rnd(3, ev.n) < 0.5 ? pair : [pair[1], pair[0]];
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
  const ev = eventAt(time, SCHEDULES.leaf);
  if (!ev || !trees.length) return HIDDEN;
  const [tx, ty] = trees[Math.floor(rnd(1, ev.n) * trees.length)];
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

// ---------------------------------------------------------------- window lights
// Each window lights up and goes dark at its own irregular times: dark for 12 to 75 s, lit for 6 to 45 s, fading
// over a second either way.

const TOGGLES = new Map<number, number[]>();
const LIGHT_FADE = 1.2;

/** How lit window i is at `time` (0 dark, 1 lit). */
export function windowLight(i: number, time: number): number {
  let b = TOGGLES.get(i);
  if (!b) {
    // Boundaries: b[0] it lights, b[1] it goes dark, b[2] lights again...; starting a random way into the first gap.
    b = [-rnd(81, i, -1) * 75 - 10];
    TOGGLES.set(i, b);
  }
  while (b[b.length - 1] <= time + LIGHT_FADE) {
    const k = b.length;
    const lit = k % 2 === 1;
    b.push(b[k - 1] + (lit ? between(() => rnd(83, i, k), 6, 45) : between(() => rnd(85, i, k), 12, 75)));
  }
  if (time < b[0]) return 0;
  let lo = 0;
  let hi = b.length - 1;
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1;
    if (b[mid] <= time) lo = mid;
    else hi = mid - 1;
  }
  const on = lo % 2 === 0;
  const since = time - b[lo];
  const ramp = clamp01(since / LIGHT_FADE);
  return on ? ramp : 1 - ramp;
}

// ---------------------------------------------------------------- gulls
// A gull circles where it likes: the centre of its circle wanders, the circle grows and shrinks, its pace changes, and
// now and then it drifts off out of the top of the map and comes back. Smooth noise, never periodic.

const GULL_TRIPS = new Map<number, Schedule>();

/** Smooth noise in [-1, 1]: random values every `span` seconds, eased between. */
function noise(salt: number, i: number, time: number, span: number): number {
  const k = Math.floor(time / span);
  const f = time / span - k;
  const e = f * f * (3 - 2 * f);
  const a = rnd(salt, i, k) * 2 - 1;
  const b = rnd(salt, i, k + 1) * 2 - 1;
  return a + (b - a) * e;
}

/** Where gull i is at `time`, circling about `home` (radius about r). */
export function gullAt(i: number, home: Pt, r: number, time: number): { x: number; y: number } {
  const cx = home[0] + noise(91, i, time, 17) * r * 0.8;
  const cy = home[1] + noise(92, i, time, 23) * r * 0.25;
  const rx = r * (0.75 + 0.3 * noise(93, i, time, 19));
  const ry = rx * (0.22 + 0.08 * noise(94, i, time, 29));
  // About one turn every 8 to 12 s, its pace easing up and down.
  const theta = (2 * Math.PI * time) / (8 + 4 * rnd(96, i)) + 2.6 * noise(95, i, time, 11) + 1.3 * noise(98, i, time, 37);
  let x = cx + rx * Math.cos(theta);
  let y = cy + ry * Math.sin(theta);
  // Off and back: up out of the top of the map, a little to one side.
  let trip = GULL_TRIPS.get(i);
  if (!trip) GULL_TRIPS.set(i, (trip = sched(36, [50, 160], 100 + i)));
  const ev = eventAt(time, trip);
  if (ev) {
    const u = ev.t / trip.dur;
    const e = Math.sin(Math.PI * u) ** 2;
    const side = rnd(97, i, ev.n) < 0.5 ? -1 : 1;
    x += side * 90 * e;
    y -= (home[1] - WORLD.y + 70) * e;
  }
  return { x, y };
}

/** Every resident's timeline, compiled once. */
export const TIMELINES: Timeline[] = compileAll(RESIDENTS);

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
