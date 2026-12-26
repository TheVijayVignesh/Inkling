// Mascot v3 rig: where each slot sits in each pose, in the shared 160 × 180 viewBox.
//
// Every item is drawn in its slot's local coordinates (origin and "up" below) and placed by the pose's anchor:
// `translate(x y) rotate(rot) scale(s)`, plus a horizontal mirror when `flip` is set. The pose's `body` transform
// (a jump, a tilt) wraps everything except the ground shadow and the pose effects, so anchors are written in the
// unmoved body's coordinates.
//
// Local origins:
// - head: centre of the hat brim, which sits on the drop's head; the hat is drawn upward (negative y).
// - eyes: midpoint between the two eyes (eye centres at x −14 and +14).
// - neck: centre of the kerchief's top edge.
// - handL / handR: centre of the glove's palm; fingers point to −y, cuff to +y. The left (viewer's left) hand is
//   mirrored so the thumb faces the same way on both sides.
// - footL / footR: centre of the shoe; toe toward +x. The left foot is mirrored so both toes point outward.
// - held: the grip point inside the fist; the item extends upward (−y). Drawn under the gloves so the fist closes
//   over it. `null` means the pose has no free hand (fighting): held items are hidden there. Items that hang or
//   float (`Hold`, below) are placed by `heldAnchor` and move with `heldMotion`.
import type { MascotPose } from '../../home/model';

export interface Anchor {
  x: number;
  y: number;
  rot?: number;
  s?: number;
  flip?: boolean;
  /** A horizontal scale on top of `s` and `flip` (a shoe turning from outward to the way it walks: gesture.ts). */
  sx?: number;
}

export interface PoseRig {
  body: string;
  head: Anchor;
  eyes: Anchor;
  neck: Anchor;
  handL: Anchor;
  handR: Anchor;
  footL: Anchor;
  footR: Anchor;
  held: Anchor | null;
}

export const POSES: readonly MascotPose[] = ['idle', 'cheering', 'thinking', 'sleeping', 'fighting'];

/**
 * Back to front. Base parts are drawn by the character; slot items replace the default part of their slot (gloves,
 * shoes, neck) or are added (hat, eyes, held). In the sleeping pose the default hat is the nightcap.
 */
export const LAYERS = [
  'shadow',
  'legs',
  'shoes',
  'arms',
  'curl',
  'body',
  'face',
  'eyes',
  'neck',
  'hat',
  'held',
  'gloves',
  'effects',
] as const;

export function anchorTransform(a: Anchor): string {
  return `translate(${a.x} ${a.y}) rotate(${a.rot ?? 0}) scale(${(a.flip ? -1 : 1) * (a.s ?? 1) * (a.sx ?? 1)} ${a.s ?? 1})`;
}

const STANDING = { footL: { x: 60, y: 165, rot: 4, flip: true }, footR: { x: 101, y: 165, rot: 4 } };

export const RIGS: Record<MascotPose, PoseRig> = {
  idle: {
    body: '',
    head: { x: 80, y: 50 },
    eyes: { x: 80, y: 82 },
    neck: { x: 80, y: 120 },
    handL: { x: 41, y: 123, rot: 100, flip: true },
    handR: { x: 134, y: 58, rot: 12 },
    ...STANDING,
    held: { x: 40, y: 122, rot: -28 },
  },
  cheering: {
    body: 'translate(0 -8)',
    head: { x: 80, y: 50 },
    eyes: { x: 80, y: 80 },
    neck: { x: 80, y: 120 },
    handL: { x: 28, y: 42, rot: 10, flip: true },
    handR: { x: 132, y: 42, rot: 10 },
    footL: { x: 41, y: 146, rot: 25, flip: true },
    footR: { x: 119, y: 146, rot: 25 },
    held: { x: 28, y: 42, rot: -32, s: 0.85 },
  },
  thinking: {
    body: '',
    head: { x: 80, y: 48, rot: -6 },
    eyes: { x: 80, y: 82 },
    neck: { x: 80, y: 120 },
    handL: { x: 41, y: 123, rot: 100, flip: true },
    handR: { x: 100, y: 116, rot: -70 },
    ...STANDING,
    held: { x: 40, y: 122, rot: -28 },
  },
  sleeping: {
    body: 'rotate(-6 80 166)',
    head: { x: 80, y: 48, rot: -4 },
    eyes: { x: 80, y: 86 },
    neck: { x: 80, y: 120 },
    handL: { x: 33, y: 144, rot: 180, flip: true },
    handR: { x: 127, y: 144, rot: 180 },
    ...STANDING,
    // Rest pose: the loose fist hangs at the side and the item stands up out of it, tilted away from the body
    // (it used to follow the fingers down, which hung every item upside down).
    held: { x: 33, y: 145, rot: -14 },
  },
  fighting: {
    body: '',
    head: { x: 80, y: 50 },
    eyes: { x: 80, y: 86 },
    neck: { x: 80, y: 120 },
    handL: { x: 34, y: 80, rot: 20, flip: true },
    handR: { x: 130, y: 72, rot: 20 },
    footL: { x: 41, y: 165, rot: 12, flip: true },
    footR: { x: 119, y: 165, rot: 12 },
    held: null,
  },
};

/**
 * How a held item hangs from the fist:
 * - grip: a rigid tool held by its handle (pencil, wand, book…); it points where the pose's `held` anchor says.
 * - hang: carried by a ring at its top (lantern); drawn with the ring at the origin and the item below (+y), it keeps
 *   to gravity: always upright, whatever the hand's angle, and it swings like a pendulum.
 * - float: tied to the fist by a string (balloon); always rises, tilted a little away from the body.
 */
export const HOLDS = ['grip', 'hang', 'float'] as const;
export type Hold = (typeof HOLDS)[number];

/** The body tilt of each pose in degrees (the `rotate` in `body`), so gravity-bound items can undo it. */
export const BODY_TILT: Record<MascotPose, number> = { idle: 0, cheering: 0, thinking: 0, sleeping: -6, fighting: 0 };

/**
 * Where a held item sits in a pose. `null` when the pose has no free hand. Grip items follow the hand's anchor;
 * hanging and floating items sit at the same grip point but stay upright in the world (the body tilt undone), and
 * a hanging item is a little smaller in the rest pose so it clears the ground.
 */
export function heldAnchor(pose: MascotPose, hold: Hold = 'grip'): Anchor | null {
  const a = RIGS[pose].held;
  if (!a || hold === 'grip') return a;
  const upright = -BODY_TILT[pose];
  if (hold === 'float') return { x: a.x, y: a.y, s: a.s, rot: upright - 8 };
  return { x: a.x, y: a.y, s: pose === 'sleeping' ? 0.75 : a.s, rot: upright };
}

/**
 * The idle motion of a held item, pivoting on the grip point: an amplitude (degrees either side) and a period (ms)
 * per hold, slower and smaller in the rest pose (breathing pace). A settle on every pose change (a damped swing of
 * `settle` degrees) makes the item follow the hand into its new place. Matches the existing idle loops (Shadow's
 * fox sways 2.5° over 2.8 s, ease-in-out, alternate).
 */
export function heldMotion(pose: MascotPose, hold: Hold = 'grip'): { amp: number; ms: number; settle: number } {
  const base = hold === 'hang' ? { amp: 6, ms: 2200, settle: 16 } : hold === 'float' ? { amp: 5, ms: 3200, settle: 12 } : { amp: 1.5, ms: 2800, settle: 7 };
  return pose === 'sleeping' ? { amp: base.amp * 0.6, ms: Math.round(base.ms * 1.6), settle: base.settle * 0.6 } : base;
}
