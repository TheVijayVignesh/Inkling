// Frame-based boss animation: each state is a list of timed frames (poses). Pure, so timing is unit-tested.
export type BossAnimState = 'idle' | 'attack' | 'hurt' | 'defeated' | 'victory';
export const BOSS_STATES: BossAnimState[] = ['idle', 'attack', 'hurt', 'defeated', 'victory'];

export interface FrameStep {
  frame: string;
  ms: number;
}
export interface Anim {
  frames: FrameStep[];
  /** idle loops; attack/hurt play once then return to idle; defeated/victory play once and hold the last frame. */
  after: 'loop' | 'idle' | 'hold';
}
export interface BossArtSpec {
  id: string;
  name: string;
  animations: Record<BossAnimState, Anim>;
  /** The single pose shown for a state when reduced motion is on (no frame cycling). */
  keyFrame: Record<BossAnimState, string>;
}

export const duration = (a: Anim) => a.frames.reduce((t, f) => t + f.ms, 0);

/** Which frame shows `elapsed` ms into an animation, and whether a one-shot has finished. */
export function frameAt(a: Anim, elapsed: number): { frame: string; done: boolean } {
  const total = duration(a);
  if (a.after === 'loop' && total > 0) elapsed %= total;
  let t = 0;
  for (const f of a.frames) {
    t += f.ms;
    if (elapsed < t) return { frame: f.frame, done: false };
  }
  return { frame: a.frames[a.frames.length - 1].frame, done: a.after !== 'loop' };
}

/** Every frame a spec references (each must exist in its artwork). */
export const framesOf = (spec: BossArtSpec) => [
  ...new Set([...Object.values(spec.animations).flatMap((a) => a.frames.map((f) => f.frame)), ...Object.values(spec.keyFrame)]),
];
