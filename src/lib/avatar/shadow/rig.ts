// Shadow's skeleton. A pose is a pelvis position plus angles; every joint is derived, so armour and weapons drawn in
// a body part's local coordinates follow the limbs in every pose (and later in attack animations).
//
// Angles are SVG rotations in degrees of a segment that points straight down (+y) when the angle is 0: positive
// swings the lower end toward −x (behind Shadow, who faces right), negative toward +x (in front).
//
// Part-local coordinates (what items draw in):
// - torso, back: pelvis at 0,0, neck at 0,−TORSO; Shadow faces +x. `back` is drawn behind the far limbs.
// - head: centre of the head at 0,0, face toward +x.
// - upperArm, forearm, thigh, shin: the joint at 0,0, the segment runs down +y for its length (LEN).
// - hand: wrist at 0,0, fist centre at 0,4; turns with the forearm.
// - foot: ankle at 0,0, sole at y ≈ 6, toe toward +x; kept level with the ground.
// - weapon: the grip at 0,0 in the near hand; the weapon's "up" (blade, head) is −y. `rot` is its absolute angle.

export const LEN = { upperArm: 23, forearm: 21, thigh: 33, shin: 33 } as const;
export const TORSO = 44;
/** Half-widths at the joint and at the far end of each segment. */

export type Side = 'far' | 'near';
/** `back` is torso-local but drawn behind everything (wings, capes, sheaths). */
export type Part = 'back' | 'torso' | 'head' | 'upperArm' | 'forearm' | 'hand' | 'thigh' | 'shin' | 'foot';

export interface Frame {
  x: number;
  y: number;
  rot: number;
}

export interface Limb {
  /** Upper arm / thigh angle, forearm / shin angle. */
  arm: [number, number];
  leg: [number, number];
}
export interface ShadowPose {
  pelvis: [number, number];
  torso: number;
  /** Relative to the torso. */
  head: number;
  near: Limb;
  far: Limb;
  /** Absolute weapon angle (0 = blade up), or null when the pose puts the weapon away (sheathed on the back). */
  weapon: number | null;
  /** Second weapon (twin daggers) in the far hand. */
  offhand: number | null;
  /** Where the weapon rests when it is not in hand (planted in the ground beside Shadow). */
  planted?: Frame;
  /**
   * Two-handed hold: the far hand grips the haft this far below the near hand (weapon-local units, toward +y). The far
   * arm's angles are then solved (two-bone IK) and the `far.arm` values are ignored.
   */
  twoHand?: number;
}

/** Torso-local attachment points. */
const NECK: [number, number] = [1, -TORSO];
const SHOULDER: Record<Side, [number, number]> = { near: [7, -38], far: [-8, -39] };
const HIP: Record<Side, [number, number]> = { near: [4, -2], far: [-4, -3] };

const rad = (d: number) => (d * Math.PI) / 180;
/** Rotate a local point by `deg` and add an origin. */
function place(o: [number, number], p: [number, number], deg: number): [number, number] {
  const c = Math.cos(rad(deg));
  const s = Math.sin(rad(deg));
  return [o[0] + p[0] * c - p[1] * s, o[1] + p[0] * s + p[1] * c];
}
/** End of a segment of length `len` hanging from `o` at angle `deg`. */
const end = (o: [number, number], len: number, deg: number) => place(o, [0, len], deg);

export interface Skeleton {
  torso: Frame;
  head: Frame;
  parts: Record<Side, { upperArm: Frame; forearm: Frame; hand: Frame; thigh: Frame; shin: Frame; foot: Frame }>;
  weapon: Frame | null;
  offhand: Frame | null;
}

export function skeleton(p: ShadowPose): Skeleton {
  const pelvis = p.pelvis;
  const neck = place(pelvis, NECK, p.torso);
  const side = (s: Side) => {
    const l = p[s];
    const shoulder = place(pelvis, SHOULDER[s], p.torso);
    const elbow = end(shoulder, LEN.upperArm, l.arm[0]);
    const wrist = end(elbow, LEN.forearm, l.arm[1]);
    const hip = place(pelvis, HIP[s], p.torso);
    const knee = end(hip, LEN.thigh, l.leg[0]);
    const ankle = end(knee, LEN.shin, l.leg[1]);
    return {
      upperArm: { x: shoulder[0], y: shoulder[1], rot: l.arm[0] },
      forearm: { x: elbow[0], y: elbow[1], rot: l.arm[1] },
      hand: { x: wrist[0], y: wrist[1], rot: l.arm[1] },
      thigh: { x: hip[0], y: hip[1], rot: l.leg[0] },
      shin: { x: knee[0], y: knee[1], rot: l.leg[1] },
      foot: { x: ankle[0], y: ankle[1], rot: 0 },
    };
  };
  const grip = (h: Frame, r: number | null): Frame | null => (r === null ? null : { ...xy(place([h.x, h.y], [0, 4], h.rot)), rot: r });
  const nearParts = side('near');
  const main = grip(nearParts.hand, p.weapon);
  if (main && p.twoHand != null) {
    // Far fist on the haft: solve the far arm so its wrist lands there.
    const fist = place([main.x, main.y], [0, p.twoHand], main.rot);
    p = { ...p, far: { ...p.far, arm: reach(place(pelvis, SHOULDER.far, p.torso), [fist[0], fist[1] - 4]) } };
  }
  const parts = { near: nearParts, far: side('far') };
  return {
    torso: { x: pelvis[0], y: pelvis[1], rot: p.torso },
    head: { ...xy(place(neck, [1, -10], p.torso + p.head)), rot: p.torso + p.head },
    parts,
    weapon: grip(parts.near.hand, p.weapon),
    offhand: grip(parts.far.hand, p.offhand),
  };
}
const xy = (p: [number, number]) => ({ x: p[0], y: p[1] });

const deg = (r: number) => (r * 180) / Math.PI;
/** Two-bone IK: upper-arm and forearm angles that put the wrist at `t` (or as close as the arm reaches), elbow low. */
export function reach(s: [number, number], t: [number, number]): [number, number] {
  const L1 = LEN.upperArm;
  const L2 = LEN.forearm;
  const dx = t[0] - s[0];
  const dy = t[1] - s[1];
  const d = Math.min(L1 + L2 - 0.01, Math.max(Math.abs(L1 - L2) + 0.01, Math.hypot(dx, dy)));
  const phi = Math.atan2(dy, dx);
  const alpha = Math.acos((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d));
  const options = [phi + alpha, phi - alpha].map((psi1) => {
    const e: [number, number] = [s[0] + L1 * Math.cos(psi1), s[1] + L1 * Math.sin(psi1)];
    const psi2 = Math.atan2(s[1] + dy - e[1], s[0] + dx - e[0]);
    return { e, a: [deg(psi1) - 90, deg(psi2) - 90] as [number, number] };
  });
  return (options[0].e[1] >= options[1].e[1] ? options[0] : options[1]).a;
}

/** Shortest-path angle blend: swings never take the long way round. Big arcs use intermediate keyframes instead. */
const turn = (a: number, b: number, t: number) => a + ((((b - a + 540) % 360) - 180) * t);

/** Blend two poses (attack keyframes): positions linearly, angles the short way round; flags from the nearer pose. */
export function lerpPose(a: ShadowPose, b: ShadowPose, t: number): ShadowPose {
  const n = (x: number, y: number) => x + (y - x) * t;
  const pair = (x: [number, number], y: [number, number]): [number, number] => [turn(x[0], y[0], t), turn(x[1], y[1], t)];
  const limb = (x: Limb, y: Limb): Limb => ({ arm: pair(x.arm, y.arm), leg: pair(x.leg, y.leg) });
  const opt = (x: number | null, y: number | null) => (x === null || y === null ? (t < 0.5 ? x : y) : turn(x, y, t));
  const near = t < 0.5 ? a : b;
  return {
    ...near,
    pelvis: [n(a.pelvis[0], b.pelvis[0]), n(a.pelvis[1], b.pelvis[1])],
    torso: turn(a.torso, b.torso, t),
    head: turn(a.head, b.head, t),
    near: limb(a.near, b.near),
    far: limb(a.far, b.far),
    weapon: opt(a.weapon, b.weapon),
    offhand: opt(a.offhand, b.offhand),
  };
}

export const frameTransform = (f: Frame) => `translate(${f.x.toFixed(2)} ${f.y.toFixed(2)}) rotate(${f.rot.toFixed(1)})`;

/** Muscled limb outlines in segment-local coordinates (front of the limb is +x when it hangs down). */
export const MUSCLE = {
  // Deltoid cap, biceps, rounded elbow.
  upperArm: 'M-5.6 0 C-7.2 6 -6.6 14 -4.2 23 A4 4 0 0 0 4 23 C6 15 6.8 7 5.6 0 A5.6 5.6 0 0 0 -5.6 0 Z',
  // Thick below the elbow, tapering to the wrist.
  forearm: 'M-4.4 0 C-5.8 5 -4.6 13 -3 21 L3 21 C4 14 5.8 6 4.4 0 A4.4 4.4 0 0 0 -4.4 0 Z',
  // Quadriceps bulge in front, narrowing to the knee.
  thigh: 'M-7.4 0 C-8.4 10 -7 22 -4.8 33 A4.8 4.8 0 0 0 4.8 33 C7.4 24 9.6 12 7.4 0 A7.4 7.4 0 0 0 -7.4 0 Z',
  // Calf bulge behind, slim ankle.
  shin: 'M-4.8 0 C-7.4 8 -6 18 -3.2 33 L3.2 33 C4 22 5.2 10 4.8 0 A4.8 4.8 0 0 0 -4.8 0 Z',
} as const;
