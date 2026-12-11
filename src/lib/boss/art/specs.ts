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

/** The Phantom Fine's timing pattern for another boss: one still idle pose, a wind-up + strike, a brief reel. */
const standard = (id: string, name: string, windupMs = 160, strikeMs = 560): BossArtSpec => ({
  id,
  name,
  animations: {
    idle: { after: 'loop', frames: [{ frame: 'idle', ms: 1000 }] },
    attack: {
      after: 'idle',
      frames: [
        { frame: 'attack-windup', ms: windupMs },
        { frame: 'attack', ms: strikeMs },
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
});

// The arena waits 160 ms for the wind-up before the projectile leaves, so every wind-up is 160 ms.
export const RONIN = standard('ronin', 'The Ronin of the Lost Crest', 160, 520);
export const KNOTMONGER = standard('knotmonger', 'The Knotmonger');
export const FOLIO = standard('unbound-folio', 'The Unbound Folio');
export const SNUFFER = standard('snuffer', 'The Snuffer');
export const PORTER = standard('teetering-porter', 'The Teetering Porter');
export const LATCH = standard('late-latch', 'The Late Latch');
export const CLERK = standard('keyhole-clerk', 'The Keyhole Clerk');
export const TWINS = standard('twin-conductor', 'The Twin Conductor');
export const METRONOME = standard('short-fuse-metronome', 'The Short-Fuse Metronome', 160, 480);

// The C and C++ bosses.
export const ARCHIVIST = standard('stork-archivist', 'The Stork Archivist');
export const MAGICIAN = standard('ribbon-magician', 'The Ribbon Magician');
export const ABACUS = standard('bracket-abacus', 'The Bracket Peeler');
export const PROOFREADER = standard('blind-eye-proofreader', 'The Blind-Eye Proofreader');
export const ATTENDANT = standard('cloakroom-attendant', 'The Cloakroom Attendant');
export const CONJURER = standard('trunk-conjurer', 'The Trunk Conjurer');

// The Python bosses.
export const COMMENT_CLERK = standard('comment-clerk', 'The Comment Clerk');
export const CARD_ARCHIVIST = standard('card-archivist', 'The Card Archivist');
export const NESTING_BUTLER = standard('nesting-butler', 'The Nesting Butler');

// The React bosses.
export const DOUBLE_TICKET = standard('double-ticket', 'The Double Ticket');
export const STALLED_HOURGLASS = standard('stalled-hourglass', 'The Stalled Hourglass');
export const EARLY_HERALD = standard('early-herald', 'The Early Herald');

// The Rust bosses.
export const CROOKED_SCALE = standard('crooked-scale', 'The Crooked Scale');
export const OVERWOUND_WATCH = standard('overwound-watch', 'The Overwound Watch');
export const STUBBORN_SWITCHMAN = standard('stubborn-switchman', 'The Stubborn Switchman');
