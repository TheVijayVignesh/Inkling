// Shadow's pose library (docs/DECISIONS.md, "Shadow"). Which pose Shadow takes depends on what it wears:
// - sleeping: the armour's set rest pose (bare: sitting, arms on knees);
// - cheering: the armour's set victory pose (bare: the weapon's own);
// - idle, thinking, fighting: the weapon's stance (fists when none);
// - attacks (boss fights): the weapon's keyframes, blended with `lerpPose` (rig.ts), starting from its fighting stance.
// A mount (one per set, worn with that set's armour) lifts Shadow onto it and changes the stance: see RIDE below.
import type { MascotPose } from '../../home/model';
import { lerpPose, skeleton, type Frame, type ShadowPose } from './rig';
import { shadowItem, type ShadowOutfit, type ShadowSet } from './catalog';

export type WeaponKey = 'fists' | 'sword' | 'daggers' | 'staff' | 'hammer' | 'halberd' | 'scythe';
export type Prop = 'throne';

/** Unarmed base poses (fists). Weapons and sets override them. */
export const BASE: Record<MascotPose, ShadowPose> = {
  // Ready stance: weight back, near fist low and forward, far fist guarding the chest.
  idle: {
    pelvis: [78, 102],
    torso: 6,
    head: -4,
    near: { arm: [-18, -78], leg: [-24, 6] },
    far: { arm: [22, -62], leg: [22, 8] },
    weapon: 30,
    offhand: 40,
  },
  // Victory: near fist raised high, far fist pumped at the side.
  cheering: {
    pelvis: [80, 100],
    torso: -4,
    head: -10,
    near: { arm: [-112, -138], leg: [-14, 4] },
    far: { arm: [30, 150], leg: [16, 4] },
    weapon: 58,
    offhand: -30,
  },
  // Weight on the back leg, far arm across the body, near hand at the chin; weapon planted beside.
  thinking: {
    pelvis: [80, 102],
    torso: -2,
    head: 10,
    near: { arm: [-25, 155], leg: [-16, 4] },
    far: { arm: [-10, -70], leg: [10, 2] },
    weapon: null,
    offhand: null,
    planted: { x: 122, y: 108, rot: 180 },
  },
  // Bare rest: sitting on the ground, legs forward with the knees half bent, hands on the knees, head down asleep.
  sleeping: {
    pelvis: [70, 158],
    torso: 8,
    head: 40,
    near: { arm: [-44, -50], leg: [-105, -60] },
    far: { arm: [-36, -56], leg: [-98, -52] },
    weapon: null,
    offhand: null,
    planted: { x: 128, y: 108, rot: 180 },
  },
  // Boxing guard: lead (near) fist forward at chin height, rear (far) fist by the cheek, knees bent, chin down.
  fighting: {
    pelvis: [76, 112],
    torso: 10,
    head: -6,
    near: { arm: [-40, -150], leg: [-50, 10] },
    far: { arm: [15, -165], leg: [52, 30] },
    weapon: -62,
    offhand: -100,
  },
};

type Stance = Partial<ShadowPose>;

/**
 * How each weapon is held. Two-handed weapons set `twoHand` (the far fist slides onto the haft). Paired daggers use
 * both hands. Missing poses fall back to BASE.
 */
export const STANCES: Record<Exclude<WeaponKey, 'fists'>, Partial<Record<'idle' | 'cheering' | 'fighting', Stance>>> = {
  // A longsword, two hands on the grip: point forward from the hips in idle (plough guard); raised beside the head,
  // blade up, to fight (roof guard).
  sword: {
    idle: { near: { arm: [-25, -75], leg: [-24, 6] }, weapon: 40, twoHand: 7 },
    fighting: { near: { arm: [60, -160], leg: [-50, 10] }, weapon: -15, twoHand: 7, torso: 12 },
  },
  // Reverse grip, blades down along the forearms; crouched with both arms forward to fight.
  daggers: {
    idle: { near: { arm: [-24, -96], leg: [-24, 6] }, far: { arm: [10, -80], leg: [22, 8] }, weapon: 205, offhand: 200 },
    fighting: {
      pelvis: [76, 116],
      torso: 22,
      near: { arm: [-50, -120], leg: [-54, 14] },
      far: { arm: [-80, -150], leg: [50, 36] },
      weapon: 210,
      offhand: 190,
    },
  },
  // Held across the body at the middle, both hands on it; level and pointed forward to fight.
  staff: {
    idle: { near: { arm: [-20, -80], leg: [-24, 6] }, weapon: 50, twoHand: 18 },
    cheering: { near: { arm: [-150, -170], leg: [-14, 4] }, weapon: 90, twoHand: 30 },
    fighting: { near: { arm: [-40, -90], leg: [-50, 10] }, weapon: 84, twoHand: 22, torso: 10 },
  },
  // Head resting on the near shoulder in idle; raised high behind with both hands to fight.
  hammer: {
    idle: { near: { arm: [-8, -150], leg: [-24, 6] }, weapon: -40, twoHand: 11 },
    fighting: { near: { arm: [-30, -120], leg: [-50, 10] }, weapon: -50, twoHand: 14 },
  },
  // Upright beside Shadow in idle; lowered, point forward, both hands to fight.
  halberd: {
    idle: { near: { arm: [-14, -64], leg: [-24, 6] }, weapon: 8, twoHand: 20 },
    fighting: { near: { arm: [-30, -84], leg: [-50, 10] }, weapon: 66, twoHand: 22 },
  },
  // Blade above and behind in idle; reaping stance (blade forward, both hands) to fight.
  scythe: {
    idle: { near: { arm: [-20, -110], leg: [-24, 6] }, weapon: -14, twoHand: 22 },
    fighting: { near: { arm: [-20, -70], leg: [-50, 10] }, weapon: -35, twoHand: 22 },
  },
};

/** Attack keyframes from the fighting stance: [pose, ms to reach it]. The last frame returns to the stance. */
export type Ease = 'in' | 'out' | 'inOut' | 'linear';
export interface Keyframe {
  pose: Stance;
  ms: number;
  /** Timing into this frame: strikes accelerate ('in'), recoveries settle ('out'). Default 'inOut'. */
  ease?: Ease;
}
const EASE: Record<Ease, (t: number) => number> = {
  in: (t) => t * t,
  out: (t) => 1 - (1 - t) * (1 - t),
  inOut: (t) => t * t * (3 - 2 * t),
  linear: (t) => t,
};
export const ATTACKS: Record<WeaponKey, Keyframe[]> = {
  // Jab with the lead (near) fist, back to guard, then a cross from the rear (far) fist: hip turns, weight forward.
  fists: [
    { pose: { near: { arm: [-92, -90], leg: [-52, 10] }, pelvis: [79, 112], torso: 14 }, ms: 90, ease: 'out' },
    { pose: {}, ms: 110 },
    { pose: { far: { arm: [-80, -88], leg: [46, 36] }, pelvis: [82, 112], torso: 24, head: -2 }, ms: 120, ease: 'out' },
    { pose: { far: { arm: [-80, -88], leg: [46, 36] }, pelvis: [82, 112], torso: 24, head: -2 }, ms: 70, ease: 'linear' },
  ],

  // Longsword, from the roof guard: draw back, bring the blade up over the top, step in and cut diagonally down through
  // the target, follow through low, then recover up to the guard.
  sword: [
    { pose: { near: { arm: [80, -170], leg: [-50, 10] }, weapon: -35, torso: 4, pelvis: [72, 112], head: -10 }, ms: 140 },
    { pose: { near: { arm: [170, -175], leg: [-54, 12] }, weapon: 20, torso: 10, pelvis: [78, 111] }, ms: 90, ease: 'in' },
    { pose: { near: { arm: [255, -95], leg: [-62, 16] }, far: { arm: [0, 0], leg: [58, 40] }, weapon: 100, torso: 22, pelvis: [90, 113] }, ms: 90, ease: 'linear' },
    { pose: { near: { arm: [300, -40], leg: [-62, 16] }, far: { arm: [0, 0], leg: [58, 40] }, weapon: 165, torso: 28, pelvis: [92, 115] }, ms: 150, ease: 'out' },
    { pose: { near: { arm: [20, -120], leg: [-54, 12] }, weapon: 60, torso: 14, pelvis: [82, 112] }, ms: 180 },
  ],

  // Both hands stab: near low thrust, then far high thrust, alternating.
  daggers: [
    { pose: { near: { arm: [-84, -96], leg: [-56, 14] }, weapon: 270, pelvis: [84, 116] }, ms: 110 },
    { pose: { far: { arm: [-100, -110], leg: [50, 36] }, near: { arm: [10, -150], leg: [-56, 14] }, offhand: 280, weapon: 210, pelvis: [88, 116], torso: 26 }, ms: 110 },
    { pose: { near: { arm: [-90, -84], leg: [-58, 14] }, weapon: 270, far: { arm: [0, -150], leg: [50, 36] }, offhand: 200, pelvis: [90, 116] }, ms: 110 },
  ],
  // Draw back, then drive the staff straight forward with both hands.
  staff: [
    { pose: { near: { arm: [-10, -60], leg: [-50, 10] }, weapon: 86, pelvis: [70, 112] }, ms: 150 },
    { pose: { near: { arm: [-80, -92], leg: [-60, 14] }, weapon: 90, pelvis: [90, 114], torso: 20 }, ms: 110 },
  ],
  // Raise the hammer overhead (back arched), whip it over the top and down into a deep, knee-bent smash, hold on
  // impact, then lift it back to the shoulder.
  hammer: [
    { pose: { near: { arm: [-175, 160], leg: [-40, 6] }, weapon: -110, torso: -10, pelvis: [72, 110], head: -14 }, ms: 240 },
    { pose: { near: { arm: [-150, -170], leg: [-50, 10] }, weapon: 10, torso: 0, pelvis: [78, 110] }, ms: 100, ease: 'in' },
    { pose: { near: { arm: [-55, -30], leg: [-72, 22] }, far: { arm: [0, 0], leg: [60, 44] }, weapon: 165, torso: 36, pelvis: [90, 118], head: 6 }, ms: 110, ease: 'in' },
    { pose: { near: { arm: [-55, -30], leg: [-72, 22] }, far: { arm: [0, 0], leg: [60, 44] }, weapon: 165, torso: 36, pelvis: [90, 119], head: 8 }, ms: 100, ease: 'linear' },
    { pose: { near: { arm: [-80, -140], leg: [-56, 12] }, weapon: 60, torso: 18, pelvis: [82, 113] }, ms: 200, ease: 'out' },
  ],

  // Raise the halberd and chop down with the axe blade, both hands.
  halberd: [
    { pose: { near: { arm: [-140, -120], leg: [-50, 10] }, weapon: -40, torso: 4 }, ms: 200 },
    { pose: { near: { arm: [-70, -60], leg: [-58, 14] }, weapon: 120, pelvis: [86, 116], torso: 26 }, ms: 130 },
  ],
  // Turn away to wind up with the blade high behind, swing it over and through, reap down, and pull the blade back
  // toward the body as a scythe is used; then recover.
  scythe: [
    { pose: { near: { arm: [40, -40], leg: [-46, 8] }, weapon: -75, torso: -8, pelvis: [72, 112], head: -10 }, ms: 240 },
    { pose: { near: { arm: [-60, -100], leg: [-56, 12] }, weapon: 30, torso: 14, pelvis: [84, 112] }, ms: 130, ease: 'in' },
    { pose: { near: { arm: [-100, -110], leg: [-58, 14] }, weapon: 95, torso: 22, pelvis: [90, 114] }, ms: 110, ease: 'linear' },
    { pose: { near: { arm: [-50, -20], leg: [-60, 16] }, weapon: 140, torso: 30, pelvis: [86, 117], head: 6 }, ms: 150, ease: 'out' },
    { pose: { near: { arm: [-40, -90], leg: [-54, 12] }, weapon: 40, torso: 16, pelvis: [80, 113] }, ms: 220 },
  ],

};

/** Victory poses unlocked by each set's armour. The weapon stays in the near hand (one-handed here). */
export const VICTORY: Record<ShadowSet, ShadowPose> = {
  // Weapon raised to the sky, chest out, roaring.
  dragon: {
    pelvis: [80, 100],
    torso: -6,
    head: -24,
    near: { arm: [-160, -172], leg: [-16, 4] },
    far: { arm: [40, -20], leg: [18, 4] },
    weapon: 20,
    offhand: 30,
  },
  // Arms flung wide, head thrown back in a laugh.
  devil: {
    pelvis: [80, 100],
    torso: -10,
    head: -30,
    near: { arm: [-112, -100], leg: [-18, 4] },
    far: { arm: [110, 130], leg: [16, 4] },
    weapon: 60,
    offhand: -60,
  },
  // Crane stance on one leg, staff (or weapon) held overhead with both hands.
  wukong: {
    pelvis: [80, 100],
    torso: 0,
    head: -6,
    near: { arm: [-150, -176], leg: [-96, 30] },
    far: { arm: [0, 0], leg: [4, 0] },
    weapon: 90,
    offhand: 90,
    twoHand: 30,
  },
  // Still and ready: one hand raised before the face, the other holding the weapon reversed at the side.
  ninja: {
    pelvis: [80, 102],
    torso: 2,
    head: 4,
    near: { arm: [-10, -20], leg: [-10, 4] },
    far: { arm: [-30, 168], leg: [12, 2] },
    weapon: 190,
    offhand: 200,
  },
};

/** Rest poses unlocked by each set's armour (bare Shadow sits: BASE.sleeping). */
export const REST: Record<ShadowSet, ShadowPose & { prop?: Prop }> = {
  // Kneeling on one knee, head bowed, weapon planted.
  dragon: {
    pelvis: [80, 132],
    torso: 10,
    head: 28,
    near: { arm: [-25, -15], leg: [-80, 4] },
    far: { arm: [-15, -25], leg: [8, 86] },
    weapon: null,
    offhand: null,
    planted: { x: 128, y: 108, rot: 180 },
  },
  // Lounging on a throne of bones: legs crossed, leaning back, cheek on the far fist, near hand on the armrest skull.
  devil: {
    pelvis: [80, 134],
    torso: -12,
    head: 20,
    near: { arm: [-10, -84], leg: [-84, -40] },
    far: { arm: [-40, 160], leg: [-92, 6] },
    weapon: null,
    offhand: null,
    planted: { x: 132, y: 108, rot: 180 },
    prop: 'throne',
  },
  // Seated cross-legged in meditation, hands on the knees, head bowed; the weapon across the lap.
  wukong: {
    pelvis: [80, 150],
    torso: 2,
    head: 18,
    near: { arm: [-14, -62], leg: [-84, 112] },
    far: { arm: [-4, -58], leg: [-70, 120] },
    weapon: 90,
    offhand: 92,
  },
  // Low crouch on the balls of the feet, one hand down on the ground, head bowed; weapon planted beside.
  ninja: {
    pelvis: [74, 140],
    torso: 30,
    head: 30,
    near: { arm: [-20, -6], leg: [-112, 10] },
    far: { arm: [10, -40], leg: [-40, 120] },
    weapon: null,
    offhand: null,
    planted: { x: 124, y: 108, rot: 0 },
  },
};

export const weaponKey = (o: ShadowOutfit): WeaponKey => (shadowItem(o.weapon)?.id as WeaponKey | undefined) ?? 'fists';
/** The armour's set: it decides the rest and victory poses. */
export const armourSet = (o: ShadowOutfit): ShadowSet | undefined => shadowItem(o.armour)?.set;
/** All four pieces of one set: the aura. */
export function fullSet(o: ShadowOutfit): ShadowSet | undefined {
  const s = armourSet(o);
  return s && (['head', 'gauntlets', 'boots'] as const).every((k) => shadowItem(o[k])?.set === s) ? s : undefined;
}
/** The set whose mount Shadow rides, only when the mount's required armour is worn. */
export function mountSet(o: ShadowOutfit): ShadowSet | undefined {
  const m = shadowItem(o.mount);
  return m && m.slot === 'mount' && m.requires === o.armour ? m.set : undefined;
}
/** Wukong's cloud: only with the Wukong armour. */
export const onCloud = (o: ShadowOutfit) => mountSet(o) === 'wukong';

/**
 * Riding. A mount changes every pose to suit it: pelvis, lean, head and legs (and, where the weapon's own arms look
 * wrong on that mount, the arms or weapon angle). The whole scene (mount and Shadow) is drawn at the mount's `scale`
 * about the ground point, so big mounts fit the frame. `lift` is not hand-tuned: it is computed from the skeleton so
 * Shadow's lowest contact (a sole, a kneeling knee, the seat) lands exactly on the mount's `deck` for that pose. Attacks
 * keep the weapon's arm motion but not its footwork (`attackFrames`). Numbers are tuned against the gallery
 * (#/gallery/avatar?only=mounts).
 */
export interface Seat {
  pelvis: [number, number];
  torso?: number;
  head?: number;
  /** [thigh, shin] angles. */
  near: [number, number];
  far: [number, number];
  /** Arm overrides ([upper arm, forearm]) when the weapon's or armour's own arms look wrong on this mount. */
  nearArm?: [number, number];
  farArm?: [number, number];
  weapon?: number | null;
  offhand?: number | null;
  twoHand?: number;
  /** Where the weapon rests in `thinking` (viewBox, before lift), or null to keep it in hand. */
  planted?: Frame | null;
  /** The weapon is put away (not drawn): no room to plant it, nothing to hold it with. */
  stow?: boolean;
  /** Seated astride: the seat (not the soles, which hang down the mount's flank) lands on the deck. */
  astride?: boolean;
}
export interface Mount {
  /** Scene scale about (80, 171). */
  scale: number;
  /** viewBox y (before scale) that Shadow's lowest contact lands on, per pose. */
  deck: Record<MascotPose, number>;
  seat: Record<MascotPose, Seat>;
}
export const RIDE: Record<ShadowSet, Mount> = {
  // Standing on the flat of the coil, feet apart, knees soft, weight over the legs.
  dragon: {
    scale: 0.76,
    deck: { idle: 137, thinking: 137, fighting: 137, cheering: 137, sleeping: 137 },
    seat: {
      idle: { pelvis: [74, 102], torso: 6, near: [-22, 6], far: [20, 8] },
      thinking: { pelvis: [74, 102], torso: 0, head: 12, near: [-14, 4], far: [12, 4], planted: null },
      fighting: { pelvis: [72, 108], torso: 12, near: [-40, 14], far: [40, 28] },
      cheering: { pelvis: [74, 100], torso: -6, head: -22, near: [-16, 4], far: [18, 4] },
      sleeping: { pelvis: [74, 132], torso: 10, head: 28, near: [-80, 4], far: [8, 86], planted: { x: 116, y: 108, rot: 180 } },
    },
  },
  // A charioteer braced in the car: front foot forward, rear foot back, upright.
  devil: {
    scale: 0.8,
    deck: { idle: 126, thinking: 126, fighting: 126, cheering: 126, sleeping: 115 },
    seat: {
      idle: { pelvis: [76, 104], torso: 4, near: [-30, 10], far: [26, 14] },
      thinking: { pelvis: [76, 104], torso: 0, head: 10, near: [-24, 8], far: [20, 10], planted: null },
      fighting: { pelvis: [74, 108], torso: 12, near: [-42, 14], far: [40, 24] },
      cheering: { pelvis: [76, 100], torso: -8, head: -26, near: [-22, 6], far: [22, 8] },
      sleeping: { pelvis: [56, 108], torso: -22, head: 24, near: [-130, -62], far: [-122, -48], nearArm: [-6, -60], farArm: [-40, 160], planted: { x: 100, y: 108, rot: 180 } },
    },
  },
  // Seated astride the fox's back, just behind the shoulders, like a rider on a horse (2026-11-10: the old seat was a
  // squat with both feet on the back, which read as perched, not riding). The seat sinks into the fur of the back
  // (`deck` is the back line under the seat, +1); thighs run forward and down the near flank, shins tuck back toward
  // the belly, the far leg a little behind the near one. Upright with a slight forward lean; low and forward to fight;
  // leaning into the fox as it rears (cheering), legs turned with its body. Asleep: sitting against the curled fox.
  ninja: {
    scale: 0.8,
    deck: { idle: 114, thinking: 114, fighting: 124.5, cheering: 110, sleeping: 170 },
    seat: {
      idle: { pelvis: [77, 104], torso: 8, head: -6, near: [-80, 46], far: [-72, 40], astride: true },
      thinking: { pelvis: [77, 104], torso: 2, head: 12, near: [-78, 48], far: [-70, 42], planted: null, astride: true },
      fighting: { pelvis: [78, 106], torso: 22, head: -18, near: [-86, 52], far: [-78, 46], astride: true },
      cheering: { pelvis: [71, 100], torso: 14, head: -10, near: [-96, 30], far: [-88, 26], astride: true },
      sleeping: { pelvis: [58, 158], torso: -8, head: 34, near: [-96, -40], far: [-88, -34], nearArm: [-40, -56], farArm: [-30, -62], stow: true },
    },
  },
  // The Somersault: a soft knees-bent float, a lunge to fight, the crane in victory, cross-legged meditation at rest.
  wukong: {
    scale: 0.94,
    deck: { idle: 157, thinking: 157, fighting: 158, cheering: 156, sleeping: 160 },
    seat: {
      idle: { pelvis: [80, 104], torso: 4, head: -4, near: [-26, 16], far: [16, 20] },
      thinking: { pelvis: [80, 104], torso: 2, head: 12, near: [-20, 14], far: [12, 16], planted: null },
      fighting: { pelvis: [78, 112], torso: 14, near: [-62, 20], far: [52, 34] },
      cheering: { pelvis: [80, 101], torso: 0, head: -6, near: [-98, 34], far: [8, 4] },
      sleeping: { pelvis: [80, 150], torso: 2, head: 18, near: [-84, 112], far: [-70, 120] },
    },
  },
};

/** Lowest point Shadow rests on: the soles, a knee on the ground, or the seat (viewBox y, before lift). */
export function contactY(p: ShadowPose): number {
  const sk = skeleton(p);
  const ys = (['near', 'far'] as const).flatMap((s) => [sk.parts[s].foot.y + 6.5, sk.parts[s].shin.y + 4.8]);
  return Math.max(...ys, p.pelvis[1] + 7);
}

/** The underside of the seat (viewBox y, before lift). */
export const seatY = (p: ShadowPose): number => p.pelvis[1] + 7;
/** What a pose rests on the mount's deck with: the seat when astride, else the lowest contact. */
export const restY = (p: ShadowPose & { ride?: { astride: boolean } }): number => (p.ride?.astride ? seatY(p) : contactY(p));

const merge = (base: ShadowPose, s: Stance | undefined): ShadowPose => (s ? { ...base, ...s } : base);

export interface Ride {
  set: ShadowSet;
  pose: MascotPose;
  /** translate-y of the figure (feet onto the deck). */
  lift: number;
  scale: number;
  /** Shadow's ground line in figure coordinates (where a planted weapon's end rests). */
  ground: number;
  /** Seated astride: the seat rests on the deck. */
  astride: boolean;
}
type Resolved = ShadowPose & { prop?: Prop; ride?: Ride };

/** The pose Shadow takes for a mascot state, given what it wears (and rides). */
export function resolvePose(pose: MascotPose, o: ShadowOutfit): Resolved {
  const set = armourSet(o);
  const ride = mountSet(o);
  const w = weaponKey(o);
  let p: Resolved;
  if (pose === 'sleeping') {
    p = set ? REST[set] : BASE.sleeping;
    // The mount replaces the bone throne.
    if (ride) p = { ...p, prop: undefined };
  } else if (pose === 'cheering' && set) p = VICTORY[set];
  else if (pose === 'thinking') p = BASE.thinking;
  else p = merge(BASE[pose], w === 'fists' ? undefined : STANCES[w][pose]);
  if (!ride) return p;
  const m = RIDE[ride];
  const s = m.seat[pose];
  p = {
    ...p,
    pelvis: s.pelvis,
    torso: s.torso ?? p.torso,
    head: s.head ?? p.head,
    near: { arm: s.nearArm ?? p.near.arm, leg: s.near },
    far: { arm: s.farArm ?? p.far.arm, leg: s.far },
    ...(s.weapon !== undefined ? { weapon: s.weapon } : {}),
    ...(s.offhand !== undefined ? { offhand: s.offhand } : {}),
    ...(s.twoHand !== undefined ? { twoHand: s.twoHand } : {}),
  };
  if (s.stow) p = { ...p, planted: undefined, weapon: null, offhand: null };
  // Not planted (no ground to plant it in): the weapon rests on the shoulder, held by the hand at the chin.
  if (s.planted !== undefined) p = s.planted ? { ...p, planted: s.planted } : { ...p, planted: undefined, weapon: s.weapon ?? -38, offhand: s.offhand ?? -30 };
  const ground = s.astride ? seatY(p) : contactY(p);
  return { ...p, ride: { set: ride, pose, lift: m.deck[pose] - ground, scale: m.scale, ground, astride: !!s.astride } };
}

/** One attack as timed poses, starting and ending in the weapon's fighting stance (for the boss bar). */
export function attackFrames(o: ShadowOutfit): { pose: ShadowPose; ms: number; ease: Ease }[] {
  const stance = resolvePose('fighting', o);
  const riding = !!mountSet(o);
  // Riding: keep the weapon's arm motion, torso and head, but not its footwork (legs and pelvis stay on the mount).
  const arms = (k: Stance): Stance => {
    if (!riding) return k;
    const { pelvis: _p, near, far, ...rest } = k;
    return { ...rest, ...(near ? { near: { arm: near.arm, leg: stance.near.leg } } : {}), ...(far ? { far: { arm: far.arm, leg: stance.far.leg } } : {}) };
  };
  const frames = ATTACKS[weaponKey(o)].map((k) => ({ pose: merge(stance, arms(k.pose)), ms: k.ms, ease: k.ease ?? ('inOut' as Ease) }));
  return [{ pose: stance, ms: 0, ease: 'linear' }, ...frames, { pose: stance, ms: 240, ease: 'inOut' }];
}

/** The attack pose at `t` ms into the attack (for previews; the boss bar may drive it the same way). */
export function attackPoseAt(o: ShadowOutfit, t: number): { pose: ShadowPose; done: boolean } {
  const f = attackFrames(o);
  let acc = 0;
  for (let i = 1; i < f.length; i++) {
    if (t <= acc + f[i].ms) return { pose: lerpPose(f[i - 1].pose, f[i].pose, EASE[f[i].ease]((t - acc) / f[i].ms)), done: false };
    acc += f[i].ms;
  }
  return { pose: f[f.length - 1].pose, done: true };
}
