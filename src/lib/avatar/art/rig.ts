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
//   over it. `null` means the pose has no free hand (fighting): held items are hidden there.
import type { MascotPose } from '../../home/model';

export interface Anchor {
  x: number;
  y: number;
  rot?: number;
  s?: number;
  flip?: boolean;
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
  return `translate(${a.x} ${a.y}) rotate(${a.rot ?? 0}) scale(${(a.flip ? -1 : 1) * (a.s ?? 1)} ${a.s ?? 1})`;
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
    held: { x: 33, y: 145, rot: 232 },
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
