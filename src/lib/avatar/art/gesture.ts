// The tour guide's moving body: Inkling walking, talking with its hands, pointing, waving and cheering, and the
// cartoon moves between stops: a dash (`run`), a jump and a fall.
//
// The wardrobe poses (rig.ts) are still drawings: each has its own hand and foot anchors and hand-written limb curves.
// A gesture here is the same rig in motion. A `Frame` is one moment of the body as plain numbers (where each hand and
// foot is, how the body is lifted and leaning), so two frames blend, and `motionOf` turns a frame into what
// Character.svelte draws: a pose rig and the two limb curves, worked out from the anchors the way the still poses'
// curves were drawn (out from the shoulder, into the glove along the cuff). Pure: the clock is passed in.
//
// Drawn facing the viewer's right: the right arm (x > 80) is the one that points and waves. The guide mirrors the
// whole drawing to face left.
import type { Anchor, PoseRig } from './rig';

export const GESTURES = ['idle', 'walk', 'talk', 'point', 'wave', 'cheer', 'run', 'jump', 'fall'] as const;
export type Gesture = (typeof GESTURES)[number];
export type Aim = 'up' | 'level' | 'down';
/**
 * Gestures only the tour's doorway uses: `stride` is a walk straight toward or away from the viewer (upright, the
 * feet lifting in turn where they stand), `shuffle` the small steps of turning round on the spot, `push` a hand
 * laid flat on the door (drawn from behind). The sideways `walk`, with its lean, is for crossing a page.
 */
export type DoorGesture = 'stride' | 'shuffle' | 'push';

/** A hand or a foot: x, y and rotation in degrees, in the rig's 160 x 180 box (feet in ground coordinates). */
export type Limb = readonly [number, number, number];

export interface Frame {
  /** The body's lift (negative is up) and lean in degrees about the feet (positive leans to the viewer's right). */
  y: number;
  tilt: number;
  handL: Limb;
  handR: Limb;
  footL: Limb;
  footR: Limb;
  /** Which way the left shoe points: -1 outward as when standing, +1 the way it walks. */
  toe: number;
  /** Where the eyes look: 0 at the viewer, 1 the way Inky faces. */
  look: number;
  /** How far the mouth is open: 0 a closed smile, 1 the wide open one of the still poses. */
  mouth: number;
  /** Above a half, the eyes are shut (a blink). */
  blink: number;
  /** Above a half, the face of a fall: the mouth a small round "o" and the eyes wide (absent: the usual face). */
  oh?: number;
}

const TAU = Math.PI * 2;
const wave = (t: number, ms: number, shift = 0) => Math.sin((t / ms) * TAU + shift);
const mix = (a: number, b: number, k: number) => a + (b - a) * k;
/** Between two angles the short way round (the numbers may differ by whole turns). */
const turn = (a: number, b: number, k: number) => a + (((((b - a) % 360) + 540) % 360) - 180) * k;
const mix3 = (a: Limb, b: Limb, k: number): Limb => [mix(a[0], b[0], k), mix(a[1], b[1], k), turn(a[2], b[2], k)];
const smooth = (k: number) => k * k * (3 - 2 * k);
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

const SHOULDER_L = [42, 104] as const;
const SHOULDER_R = [118, 102] as const;
const HIP_L = [72, 136] as const;
const HIP_R = [88, 136] as const;
const FOOT_L: Limb = [60, 165, 4];
const FOOT_R: Limb = [101, 165, 4];
/** Arms hanging loose, a little out from the body. */
const DOWN_L: Limb = [31, 138, 188];
const DOWN_R: Limb = [129, 138, 172];
/** A hand on the hip (the left one is the idle wardrobe pose), while the other does the work. */
const HIP: Limb = [41, 123, 100];
const HIP_HAND_R: Limb = [119, 123, 260];
const AIMS: Record<Aim, Limb> = { up: [147, 60, 48], level: [155, 99, 90], down: [147, 135, 132] };
const STAND = { footL: FOOT_L, footR: FOOT_R, toe: -1 };

/** A blink every few seconds, on its own beat so it never lines up with a gesture's loop. */
const blinkAt = (t: number) => ((((t + 1900) % 3700) + 3700) % 3700 < 130 ? 1 : 0);

// ---- walking
/** One full step cycle of the walk (both feet), in ms. */
export const STEP_MS = 460;
/** How far a foot reaches ahead of, and trails behind, its place under the body (rig units). */
const REACH = 24;
/**
 * The ground one step cycle covers, in the rig's units. A planted foot goes back under the body at a steady speed
 * from REACH ahead to REACH behind, and each foot is planted for half the cycle: moving the whole drawing forward by
 * STRIDE per STEP_MS keeps that foot still on the ground.
 */
export const STRIDE = REACH * 4;
/** Where each foot sits under the body while walking (closer together than standing: it is going sideways). */
const WALK_L = 74;
const WALK_R = 88;

/** The time (ms) to walk `distance` px at a height of `size` px without the feet sliding. */
export function walkTime(distance: number, size: number): number {
  return (Math.abs(distance) / ((STRIDE * size) / 180)) * STEP_MS;
}

/**
 * One foot through a step, `p` in 0..1 from its heel strike: the first half planted (heel down first, flat as the
 * body passes over, heel up as it pushes off the toe), the second half swinging forward through the air.
 */
function step(p: number, cx: number): Limb {
  if (p < 0.5) {
    const u = p * 2;
    const push = u > 0.7 ? (u - 0.7) / 0.3 : 0;
    return [cx + REACH * (1 - 2 * u), 165 - 3 * push, u < 0.2 ? mix(-20, 0, u / 0.2) : 24 * push];
  }
  const u = (p - 0.5) * 2;
  return [cx - REACH + 2 * REACH * smooth(u), 165 - 3 * (1 - u) - 11 * Math.sin(Math.PI * u), mix(24, -20, u)];
}

function walk(t: number): Frame {
  const p = (((t / STEP_MS) % 1) + 1) % 1;
  const footR = step(p, WALK_R);
  const footL = step((p + 0.5) % 1, WALK_L);
  // The arms follow the legs a moment late (the feet a twentieth of a cycle ago), and the wrists later still: the
  // swing carries through instead of stopping with the foot.
  const late = (q: number, cx: number) => (step((((q % 1) + 1) % 1), cx)[0] - cx) / REACH;
  const fr = late(p - 0.05, WALK_R);
  const fl = late(p + 0.45, WALK_L);
  const wr = late(p - 0.11, WALK_R);
  const wl = late(p + 0.39, WALK_L);
  return {
    // Lowest as a heel lands, highest as the other leg passes.
    y: -4 * Math.abs(Math.sin(p * TAU)),
    // Leaning into it, and nodding a little into each step.
    tilt: 7 + 1.3 * Math.cos(p * 2 * TAU),
    // Each arm swings against the leg on its own side.
    handL: [36 + 17 * fr, 132 - 7 * Math.abs(fr), 188 - 26 * fr - 14 * wr],
    handR: [124 + 17 * fl, 132 - 7 * Math.abs(fl), 172 - 26 * fl - 14 * wl],
    footL,
    footR,
    toe: 1,
    look: 1,
    mouth: 1,
    blink: blinkAt(t),
  };
}

// ---- the cartoon moves between stops (the tour layer does the travel, the squash and the dust)
/** One cycle of the dash, in ms: far quicker than the ground it covers, as a cartoon's legs are. */
export const RUN_MS = 260;

/** The dash: legs wheeling under a body thrown forward, arms pumping, eyes on where it is going. */
function run(t: number): Frame {
  const a = (t / RUN_MS) * TAU;
  // A foot goes round a wheel: back along the ground, up behind with the heel kicked high, forward through the air.
  const wheel = (ang: number, cx: number): Limb => [cx - 27 * Math.sin(ang), 165 - 13 * (1 - Math.cos(ang)), 6 + 34 * Math.sin(ang)];
  const s = Math.sin(a);
  // How far forward each foot is (-1..1): the arm on a side pumps against its own leg.
  const pump = (fwd: number, x: number, rot: number, side: number): Limb => [x + 19 * fwd, 119 - 13 * Math.max(0, fwd) + 4 * Math.max(0, -fwd), rot - side * 58 * fwd];
  return {
    // Both feet are off the ground twice a cycle.
    y: -5 - 3 * Math.abs(Math.cos(a)),
    tilt: 16 + 1.5 * Math.cos(2 * a),
    handL: pump(-s, 40, 196, 1),
    handR: pump(s, 124, 164, 1),
    footL: wheel(a + Math.PI, WALK_L - 3),
    footR: wheel(a, WALK_R - 3),
    toe: 1,
    look: 1,
    mouth: 1,
    blink: 0,
  };
}

/** In the air, going up or along: knees tucked, both arms flung up, the body all but still. */
function jump(t: number): Frame {
  const w = wave(t, 520);
  const y = -2 + 1.2 * w;
  const kick = 2 * wave(t, 380, 1);
  return {
    y,
    tilt: 1.5 * wave(t, 760),
    handL: [27 - 2 * w, 41 + 2 * w, 344 - 6 * w],
    handR: [133 + 2 * w, 41 + 2 * w, 16 + 6 * w],
    // Tucked under the body (given in ground coordinates, so the lift is put back).
    footL: [47 - kick, 147 + y, 26],
    footR: [113 + kick, 147 + y, 26],
    toe: -1,
    look: 0.5,
    mouth: 1,
    blink: 0,
  };
}

/** In the air, going down: hands and feet left behind above it, fluttering, and the face of someone who looked. */
function fall(t: number): Frame {
  const y = 1.5 * wave(t, 300);
  const fl = wave(t, 150);
  const fr = wave(t, 150, 2);
  return {
    y,
    tilt: 3 * wave(t, 420),
    // The arms streaming straight up past the head, the gloves flapping at the wrist.
    handL: [25 + 2 * fr, 32 + 3 * fl, 350 + 16 * fl],
    handR: [135 - 2 * fl, 32 + 3 * fr, 10 - 16 * fr],
    // The legs trailing out and up behind the fall.
    footL: [31 - 2 * fl, 127 + y + 2.5 * fr, 62 + 12 * fl],
    footR: [129 + 2 * fr, 127 + y + 2.5 * fl, 62 + 12 * fr],
    toe: -1,
    look: 0,
    mouth: 0.5,
    blink: 0,
    oh: 1,
  };
}

// ---- talking: a loop of phrases, each a pose reached quickly and held, with rests between
interface Beat {
  l: Limb;
  r: Limb;
  tilt: number;
  y: number;
  /** ms to reach the pose, then ms held there. */
  move: number;
  hold: number;
  /** The mouth runs while this beat is held (a rest keeps it shut). */
  speak: boolean;
  /** The right hand ticks points off in the air during the hold. */
  ticks?: number;
}
const REST: Pick<Beat, 'l' | 'r' | 'tilt' | 'y'> = { l: [34, 131, 202], r: [126, 131, 158], tilt: 0, y: 0 };
const BEATS: readonly Beat[] = [
  // An open hand offered toward the listener.
  { l: HIP, r: [147, 102, 68], tilt: 4, y: 0, move: 340, hold: 760, speak: true },
  // Both hands apart: "this big".
  { l: [19, 90, 328], r: [141, 90, 32], tilt: 0, y: -2, move: 360, hold: 700, speak: true },
  { ...REST, move: 380, hold: 520, speak: false },
  // Ticking points off with the right hand, the left on the hip.
  { l: HIP, r: [137, 70, 18], tilt: 3, y: -1, move: 320, hold: 900, speak: true, ticks: 3 },
  // A hand to the chest.
  { l: [27, 121, 248], r: [97, 113, 300], tilt: -2, y: 0, move: 340, hold: 640, speak: true },
  // The left hand's turn to lead.
  { l: [15, 101, 292], r: HIP_HAND_R, tilt: -3, y: -1, move: 360, hold: 760, speak: true },
  { ...REST, move: 380, hold: 600, speak: false },
];
/** The length of the talking loop, in ms. */
export const TALK_MS = BEATS.reduce((n, b) => n + b.move + b.hold, 0);

function talk(t: number): Frame {
  let at = ((t % TALK_MS) + TALK_MS) % TALK_MS;
  let i = 0;
  while (at >= BEATS[i].move + BEATS[i].hold) at -= BEATS[i].move + BEATS[i++].hold;
  const b = BEATS[i];
  const from = BEATS[(i + BEATS.length - 1) % BEATS.length];
  const k = at < b.move ? smooth(at / b.move) : 1;
  const held = at < b.move ? 0 : (at - b.move) / b.hold;
  // A nod into each new phrase, and the smallest drift while it is held, so a hold is never a freeze.
  const nod = Math.sin(Math.PI * k) * 1.6;
  const drift = wave(t, 1900);
  const tick = b.ticks && held > 0 ? 8 * Math.sin(Math.PI * held * b.ticks) ** 2 : 0;
  const r = mix3(from.r, b.r, k);
  const l = mix3(from.l, b.l, k);
  // Speech: the mouth opens and shuts in uneven bursts while a phrase is held, and rests shut between phrases.
  const speaking = b.speak ? k : from.speak ? 1 - k : 0;
  const flap = 0.2 + 0.8 * Math.abs(Math.sin(t * 0.0135)) * (0.62 + 0.38 * Math.sin(t * 0.0041));
  return {
    y: mix(from.y, b.y, k) + nod,
    tilt: mix(from.tilt, b.tilt, k) + 0.6 * drift,
    handL: [l[0] + 0.8 * drift, l[1] + 0.8 * wave(t, 1500, 1), l[2]],
    handR: [r[0] - 0.8 * drift, r[1] + tick + 0.8 * wave(t, 1700), r[2]],
    ...STAND,
    look: 0.6,
    mouth: mix(0.12, flap, speaking),
    blink: blinkAt(t),
  };
}

/** One step (one foot up and down) of the straight walk and of the turn, in ms. */
const PACE_MS = 190;

/** The body at time `t` (ms, any steady clock) in a gesture. Loops are continuous in `t`. */
export function frameOf(g: Gesture | DoorGesture, aim: Aim, t: number): Frame {
  switch (g) {
    case 'walk':
      return walk(t);
    case 'run':
      return run(t);
    case 'jump':
      return jump(t);
    case 'fall':
      return fall(t);
    case 'stride': {
      // Seen from the front or the back: no lean, the feet lifting in turn, the arms swinging fore and aft (which
      // from here is a little up and down), the body dipping as each foot lands.
      const s = wave(t, PACE_MS * 2);
      const lift = (v: number): Limb => [0, 165 - 9 * Math.max(0, v), 4];
      return {
        y: -2.5 * Math.abs(s),
        tilt: 0,
        handL: [DOWN_L[0] + 2 * s, DOWN_L[1] - 3 - 6 * s, DOWN_L[2]],
        handR: [DOWN_R[0] + 2 * s, DOWN_R[1] - 3 + 6 * s, DOWN_R[2]],
        footL: [FOOT_L[0], lift(s)[1], 4],
        footR: [FOOT_R[0], lift(-s)[1], 4],
        toe: -1,
        look: 0,
        mouth: 1,
        blink: 0,
      };
    }
    case 'shuffle': {
      // Turning round where it stands: two quick small steps, the arms a little out for balance.
      const s = wave(t, PACE_MS * 1.5);
      return {
        y: -1.5 * Math.abs(s),
        tilt: 0,
        handL: [DOWN_L[0] - 3, DOWN_L[1] - 6, 205],
        handR: [DOWN_R[0] + 3, DOWN_R[1] - 6, 155],
        footL: [FOOT_L[0] + 3, 165 - 6 * Math.max(0, s), 4],
        footR: [FOOT_R[0] - 3, 165 - 6 * Math.max(0, -s), 4],
        toe: -1,
        look: 0,
        mouth: 1,
        blink: 0,
      };
    }
    case 'push': {
      // A hand flat on the door beside its head, and the weight going into it: up on the toes a little, tipped
      // toward the hand, the push carried through for a beat.
      const through = 2 * wave(t, 900);
      return { y: -3, tilt: 2.5, handL: [DOWN_L[0], DOWN_L[1] - 4, DOWN_L[2]], handR: [137, 63 - through, 6], ...STAND, look: 0, mouth: 1, blink: 0 };
    }
    case 'talk':
      return talk(t);
    case 'point': {
      const [x, y, r] = AIMS[aim];
      // Held, with a small push along the finger so it stays alive.
      const push = 2 * wave(t, 1100);
      const rad = (r * Math.PI) / 180;
      return { y: 0, tilt: 3, handL: HIP, handR: [x + push * Math.sin(rad), y - push * Math.cos(rad), r], ...STAND, look: 1, mouth: 1, blink: blinkAt(t) };
    }
    case 'wave': {
      const w = wave(t, 440);
      return { y: -0.8 * wave(t, 880), tilt: 1.5, handL: HIP, handR: [136 + 6 * w, 56, 12 + 22 * w], ...STAND, look: 0, mouth: 1, blink: blinkAt(t) };
    }
    case 'cheer': {
      // The cheering wardrobe pose (arms up, feet tucked), hopping.
      const y = -6 - 9 * Math.abs(wave(t, 1280));
      const shake = 2 * wave(t, 320);
      return { y, tilt: 0, handL: [28 - shake, 42, 350], handR: [132 + shake, 42, 10], footL: [41, 146 + y, 25], footR: [119, 146 + y, 25], toe: -1, look: 0, mouth: 1, blink: 0 };
    }
    default: {
      // A quiet breath: the body rises a touch and the hands follow a moment later.
      const b = wave(t, 3200);
      const lag = 0.8 * wave(t, 3200, -0.7);
      return { y: -b, tilt: 0, handL: [DOWN_L[0], DOWN_L[1] - lag, DOWN_L[2]], handR: [DOWN_R[0], DOWN_R[1] - lag, DOWN_R[2]], ...STAND, look: 0, mouth: 1, blink: blinkAt(t) };
    }
  }
}

/** The moment of each gesture that reads best as a still (reduced motion, and before the first frame). */
export const STILL_T: Record<Gesture | DoorGesture, number> = { idle: 400, walk: STEP_MS * 0.12, talk: 700, point: 400, wave: 240, cheer: 320, run: RUN_MS * 0.2, jump: 130, fall: 40, stride: PACE_MS * 0.5, shuffle: PACE_MS * 0.4, push: 225 };

/** The frame `k` of the way (0..1) from `a` to `b`. */
export function blend(a: Frame, b: Frame, k: number): Frame {
  if (k <= 0) return a;
  if (k >= 1) return b;
  return {
    y: mix(a.y, b.y, k),
    tilt: mix(a.tilt, b.tilt, k),
    handL: mix3(a.handL, b.handL, k),
    handR: mix3(a.handR, b.handR, k),
    footL: mix3(a.footL, b.footL, k),
    footR: mix3(a.footR, b.footR, k),
    toe: mix(a.toe, b.toe, k),
    look: mix(a.look, b.look, k),
    mouth: mix(a.mouth, b.mouth, k),
    blink: mix(a.blink, b.blink, k),
    oh: mix(a.oh ?? 0, b.oh ?? 0, k),
  };
}

const n = (v: number) => Math.round(v * 10) / 10;

/** A noodle arm from the shoulder into the glove's cuff: out sideways from the body, in along the cuff. */
function arm(sh: readonly [number, number], [hx, hy, rot]: Limb, side: -1 | 1): string {
  const r = (rot * Math.PI) / 180;
  const dx = -Math.sin(r);
  const dy = Math.cos(r);
  const cx = hx + 6.5 * dx;
  const cy = hy + 6.5 * dy;
  const d = Math.hypot(cx - sh[0], cy - sh[1]);
  const out = clamp(0.4 * d, 12, 18);
  const into = clamp(0.35 * d, 10, 16);
  return `M${sh[0]} ${sh[1]} C${n(sh[0] + side * out)} ${sh[1]} ${n(cx + into * dx)} ${n(cy + into * dy)} ${n(cx)} ${n(cy)}`;
}

/**
 * A leg from the hip to the ankle (the shoe's heel side). A tucked foot (the cheer) bends the knee out and comes up
 * from below; a foot lifted in a walk (`stride` 0..1 says how much this is a walk) bends the knee forward.
 */
function leg(hip: readonly [number, number], fx: number, fy: number, toe: number, stride: number): string {
  const ax = fx - 4.5 * toe;
  const ay = fy - 3;
  const tucked = clamp((158 - ay) / 14, 0, 1) * (1 - stride);
  const knee = stride * clamp((162 - ay) * 1.3, 0, 13);
  return `M${hip[0]} ${hip[1]} C${n(hip[0] + (ax - hip[0]) * 0.3 + knee)} ${hip[1] + 14} ${n(ax + (hip[0] - ax) * 0.25 * tucked - 3 * toe * (1 - tucked) + knee * 0.35)} ${n(ay + mix(-5, 6, tucked))} ${n(ax)} ${n(ay)}`;
}

/** What Character.svelte draws for a moving body: the rig for this moment and the limb curves that reach it. */
export interface BodyMotion {
  rig: PoseRig;
  legs: string;
  arms: string;
  /** The right glove points a finger (the pointing gesture). */
  point: boolean;
  /** The face for this moment: where the eyes look (0..1 toward the facing side), the mouth (0..1 open), a blink. */
  face: { look: number; mouth: number; blink: boolean; oh?: boolean };
}

/** `f` as a rig and limb curves. Feet are given in ground coordinates, so the body's lift is taken out of them. */
export function motionOf(f: Frame, point = false): BodyMotion {
  const hand = ([x, y, rot]: Limb, flip: boolean): Anchor => ({ x: n(x), y: n(y), rot: n(rot), flip });
  const footL: Anchor = { x: n(f.footL[0]), y: n(f.footL[1] - f.y), rot: n(f.footL[2]), sx: n(f.toe) };
  const footR: Anchor = { x: n(f.footR[0]), y: n(f.footR[1] - f.y), rot: n(f.footR[2]) };
  const stride = clamp((f.toe + 1) / 2, 0, 1);
  return {
    rig: {
      body: `translate(0 ${n(f.y)}) rotate(${n(f.tilt)} 80 166)`,
      head: { x: 80, y: 50 },
      eyes: { x: 80, y: 82 },
      neck: { x: 80, y: 120 },
      handL: hand(f.handL, true),
      handR: hand(f.handR, false),
      footL,
      footR,
      held: null,
    },
    legs: `${leg(HIP_L, footL.x, footL.y, f.toe, stride)} ${leg(HIP_R, footR.x, footR.y, 1, stride)}`,
    arms: `${arm(SHOULDER_L, f.handL, -1)} ${arm(SHOULDER_R, f.handR, 1)}`,
    point,
    face: { look: n(f.look), mouth: Math.round(f.mouth * 100) / 100, blink: f.blink > 0.5, ...((f.oh ?? 0) > 0.5 ? { oh: true } : {}) },
  };
}
