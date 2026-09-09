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

/**
 * Plays one whole attack with requestAnimationFrame, calling `onFrame` with the pose of the moment (and `undefined`
 * at the end, back in the stance). Resolves when finished; a timer finishes it in tabs that do not paint.
 */
export function playAttack(o: ShadowOutfit, onFrame: (pose: ReturnType<typeof strikePose> | undefined) => void): { done: Promise<void>; cancel: () => void } {
  let raf = 0;
  let settle: () => void = () => {};
  const done = new Promise<void>((resolve) => (settle = resolve));
  let over = false;
  const finish = () => {
    if (over) return;
    over = true;
    cancelAnimationFrame(raf);
    clearTimeout(timer);
    onFrame(undefined);
    settle();
  };
  const t0 = performance.now();
  const timer = setTimeout(finish, attackMs(o) + 250);
  const step = (now: number) => {
    const { pose, done: ended } = attackPoseAt(o, now - t0);
    if (ended) return finish();
    onFrame(pose);
    raf = requestAnimationFrame(step);
  };
  raf = requestAnimationFrame(step);
  return { done, cancel: finish };
}
