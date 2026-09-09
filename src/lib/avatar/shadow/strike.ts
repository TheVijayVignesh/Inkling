// Timing for the boss fight: when Shadow's attack lands (the strike frame) and how long the whole attack lasts. The
// keyframes themselves are in poses.ts; this only says which one is the blow.
import { ATTACKS, attackFrames, attackPoseAt, weaponKey, type WeaponKey } from './poses';
import type { ShadowOutfit } from './catalog';

/** Index in `ATTACKS[weapon]` of the keyframe where the weapon (or fist) connects. */
const STRIKE: Record<WeaponKey, number> = { fists: 2, sword: 2, daggers: 1, staff: 1, hammer: 2, halberd: 1, scythe: 2 };

/** Milliseconds from the start of the attack to the blow. */
export const strikeMs = (o: ShadowOutfit): number =>
  ATTACKS[weaponKey(o)].slice(0, STRIKE[weaponKey(o)] + 1).reduce((a, k) => a + k.ms, 0);

/** Milliseconds for the whole attack, back to the stance. */
export const attackMs = (o: ShadowOutfit): number => attackFrames(o).reduce((a, f) => a + f.ms, 0);

/** The pose at the blow (shown alone when motion is reduced). */
export const strikePose = (o: ShadowOutfit) => attackPoseAt(o, strikeMs(o)).pose;
