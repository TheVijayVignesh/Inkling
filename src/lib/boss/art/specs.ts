// Animation timing per boss artwork. Artwork components render a named frame (see PhantomFine.svelte).
import type { BossArtSpec } from './anim';

export const PHANTOM_FINE: BossArtSpec = {
  id: 'phantom-fine',
  name: 'The Phantom Fine',
  animations: {
    idle: { after: 'loop', frames: [{ frame: 'idle-a', ms: 700 }, { frame: 'idle-b', ms: 700 }] },
    attack: {
      after: 'idle',
      frames: [
        { frame: 'attack-windup', ms: 220 },
        { frame: 'attack-slam', ms: 320 },
        { frame: 'attack-recover', ms: 220 },
      ],
    },
    hurt: {
      after: 'idle',
      frames: [
        { frame: 'hurt-hit', ms: 260 },
        { frame: 'hurt-recoil', ms: 320 },
      ],
    },
    defeated: {
      after: 'hold',
      frames: [
        { frame: 'hurt-hit', ms: 220 },
        { frame: 'defeated-crumple', ms: 380 },
        { frame: 'defeated-tear', ms: 380 },
        { frame: 'defeated-poof', ms: 420 },
        { frame: 'defeated-gone', ms: 1 },
      ],
    },
    victory: {
      after: 'hold',
      frames: [
        { frame: 'victory-laugh-a', ms: 240 },
        { frame: 'victory-laugh-b', ms: 240 },
        { frame: 'victory-laugh-a', ms: 240 },
        { frame: 'victory-laugh-b', ms: 240 },
        { frame: 'victory-taunt', ms: 1 },
      ],
    },
  },
  keyFrame: { idle: 'idle-a', attack: 'attack-slam', hurt: 'hurt-hit', defeated: 'defeated-gone', victory: 'victory-taunt' },
};

/** Stand-in for a boss without its own artwork yet. */
export const GENERIC_BOSS: BossArtSpec = {
  id: 'generic',
  name: 'Unknown boss',
  animations: {
    idle: { after: 'loop', frames: [{ frame: 'idle', ms: 1000 }] },
    attack: { after: 'idle', frames: [{ frame: 'attack', ms: 500 }] },
    hurt: { after: 'idle', frames: [{ frame: 'hurt', ms: 500 }] },
    defeated: { after: 'hold', frames: [{ frame: 'defeated', ms: 1 }] },
    victory: { after: 'hold', frames: [{ frame: 'victory', ms: 1 }] },
  },
  keyFrame: { idle: 'idle', attack: 'attack', hurt: 'hurt', defeated: 'defeated', victory: 'victory' },
};
