// Animation timing per boss artwork. Artwork components render a named frame (see PhantomFine.svelte).
import type { BossArtSpec } from './anim';

export const PHANTOM_FINE: BossArtSpec = {
  id: 'phantom-fine',
  name: 'The Phantom Fine',
  // Few, distinct poses and short holds: the silhouette carries the menace, not constant motion.
  animations: {
    idle: { after: 'loop', frames: [{ frame: 'idle', ms: 1000 }] },
    attack: {
      after: 'idle',
      frames: [
        { frame: 'attack-windup', ms: 160 },
        { frame: 'attack', ms: 560 },
      ],
    },
    hurt: { after: 'idle', frames: [{ frame: 'hurt', ms: 600 }] },
    defeated: {
      after: 'hold',
      frames: [
        { frame: 'hurt', ms: 300 },
        { frame: 'defeated', ms: 1 },
      ],
    },
    victory: { after: 'hold', frames: [{ frame: 'victory', ms: 1 }] },
  },
  keyFrame: { idle: 'idle', attack: 'attack', hurt: 'hurt', defeated: 'defeated', victory: 'victory' },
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
