// Inkling's catalogue (docs/DECISIONS.md "Mascot v3 and the Ink Drop shop", then "The Market"). All cosmetic: nothing
// here changes learning, grading, unlocks or XP. Items are sold for Ink Drops in five tiers; the top two tiers also need
// a milestone (`needs`), some are earned from achievements, and four sets give a reward item when every piece is owned.
// Art: hat/eyes/neck/gloves/shoes/held in `art/items/<id>.svelte` (registry `art/items/index.ts`); body colours,
// patterns and eyes in `art/looks.ts`; companions in `art/companions.ts`; scenes and frames in `art/portrait.ts`.
// Data only: no Svelte imports, so the shop logic and its tests can use it in Node.
import type { MascotPose } from '../home/model';
import type { Hold } from './art/rig';

/** Inkling's own slots, in the order the Wardrobe lists them. */
export const SLOTS = ['body', 'pattern', 'face', 'hat', 'eyes', 'neck', 'gloves', 'shoes', 'held', 'companion'] as const;
export type Slot = (typeof SLOTS)[number];
/** Portrait slots: behind and around whichever character is shown. Owned once, worn by either character. */
export const PORTRAIT_SLOTS = ['scene', 'frame'] as const;
export type PortraitSlot = (typeof PORTRAIT_SLOTS)[number];

/** 1 Ink Drop per this many XP earned (lifetime XP of all tracks). Unchanged since v1: prices are the lever. */
export const XP_PER_INK_DROP = 10;

export const SLOT_LABELS: Record<Slot | PortraitSlot, { name: string; none: string }> = {
  body: { name: 'Ink colour', none: 'Classic ink' },
  pattern: { name: 'Pattern', none: 'Plain' },
  face: { name: 'Eyes', none: 'Pie-cut eyes' },
  hat: { name: 'Hat', none: 'No hat' },
  eyes: { name: 'Eyewear', none: 'No eyewear' },
  neck: { name: 'Neckwear', none: 'Theme kerchief' },
  gloves: { name: 'Gloves', none: 'White mittens' },
  shoes: { name: 'Shoes', none: 'Round shoes' },
  held: { name: 'Held item', none: 'Empty hands' },
  companion: { name: 'Companion', none: 'No companion' },
  scene: { name: 'Scene', none: 'Pedestal' },
  frame: { name: 'Frame', none: 'No frame' },
};

export const TIERS = ['common', 'uncommon', 'rare', 'epic', 'legendary'] as const;
export type Tier = (typeof TIERS)[number];
export const TIER_NAMES: Record<Tier, string> = { common: 'Common', uncommon: 'Uncommon', rare: 'Rare', epic: 'Epic', legendary: 'Legendary' };
/** Price band per tier (inclusive). Tests hold every price inside its band. */
// Eight-track economy (2026-11-10, Market follow-up): every band and price ×1.14 (rounded to 5) from the six-track
// ladder, so the ladder keeps its shape and the whole catalogue stays about what the whole curriculum pays.
export const TIER_PRICES: Record<Tier, [number, number]> = {
  common: [30, 50],
  uncommon: [70, 125],
  rare: [160, 295],
  epic: [340, 515],
  legendary: [685, 1025],
};

/** Achievement ids from the progress engine (`ACHIEVEMENTS` in src/lib/progress/engine.ts). */
export type EarnedBy = 'stage-1-cleared' | 'streak-7' | 'first-mastered';

/**
 * A milestone an Epic or Legendary item needs before it can be bought (it can always be seen and tried on). Read from
 * progress, never written: a learner who later resets progress keeps what they bought.
 */
export type Requirement =
  | { kind: 'level'; level: number }
  | { kind: 'stage'; stage: 2 | 3 }
  | { kind: 'tracks'; count: number }
  | { kind: 'boss'; rank: 'S' | 'A' | 'B' };

export const INK_SETS = ['newsroom', 'detective', 'pirate', 'wizard'] as const;
export type InkSet = (typeof INK_SETS)[number];

export type Unlock =
  | { kind: 'shop'; price: number; needs?: Requirement }
  | { kind: 'achievement'; achievement: EarnedBy }
  | { kind: 'set'; set: InkSet };

export interface CatalogItem {
  id: string;
  slot: Slot | PortraitSlot;
  name: string;
  /** One short line for the shop card. */
  description: string;
  tier: Tier;
  unlock: Unlock;
  /** The set this item is a piece of (INK_SET_INFO lists the pieces). */
  set?: InkSet;
  /** Poses where the item is not drawn (besides held items in poses without a free hand). */
  hideIn?: readonly MascotPose[];
  /** Held items: how the item hangs from the fist (art/rig.ts `Hold`); a rigid grip when absent. */
  hold?: Hold;
}

/** Each set: its pieces (all must be owned) and the reward item added free when they are. */
export const INK_SET_INFO: Record<InkSet, { name: string; pieces: readonly string[]; reward: string }> = {
  newsroom: { name: 'Evening Edition', pieces: ['hat-newsboy', 'held-pencil', 'scene-newsroom'], reward: 'frame-newsprint' },
  detective: { name: 'Case Closed', pieces: ['hat-deerstalker', 'eyes-monocle', 'held-magnifier'], reward: 'frame-casefile' },
  pirate: { name: 'Bug Buccaneer', pieces: ['hat-tricorn', 'eyes-patch', 'held-spyglass'], reward: 'companion-parrot' },
  wizard: { name: 'Spellchecker', pieces: ['hat-wizard', 'held-wand', 'pattern-stars'], reward: 'companion-owl' },
};

const shop = (price: number, needs?: Requirement): Unlock => (needs ? { kind: 'shop', price, needs } : { kind: 'shop', price });
const earned = (achievement: EarnedBy): Unlock => ({ kind: 'achievement', achievement });
const reward = (set: InkSet): Unlock => ({ kind: 'set', set });
const level = (n: number): Requirement => ({ kind: 'level', level: n });
const stage = (n: 2 | 3): Requirement => ({ kind: 'stage', stage: n });
const tracks = (n: number): Requirement => ({ kind: 'tracks', count: n });
const boss = (rank: 'S' | 'A' | 'B'): Requirement => ({ kind: 'boss', rank });

type Row = Omit<CatalogItem, 'slot'>;
const rows = (slot: CatalogItem['slot'], items: Row[]): CatalogItem[] => items.map((i) => ({ ...i, slot }));

export const CATALOG: readonly CatalogItem[] = [
  ...rows('body', [
    { id: 'body-indigo', name: 'Indigo ink', description: 'Deep blue-black, like a fresh fountain pen.', tier: 'common', unlock: shop(45) },
    { id: 'body-cocoa', name: 'Cocoa ink', description: 'A warm brown, the colour of old ledgers.', tier: 'common', unlock: shop(50) },
    { id: 'body-crimson', name: 'Crimson ink', description: 'Red-pen red, for the editor in you.', tier: 'uncommon', unlock: shop(90) },
    { id: 'body-forest', name: 'Forest ink', description: 'A deep green, like a library lamp.', tier: 'uncommon', unlock: shop(90) },
    { id: 'body-plum', name: 'Plum ink', description: 'Royal purple with a soft sheen.', tier: 'uncommon', unlock: shop(105) },
    { id: 'body-teal', name: 'Teal ink', description: 'Sea-glass teal, cool and calm.', tier: 'uncommon', unlock: shop(105) },
    // Precious metals (2026-11-10): polished, glinting and sparkling, so each tops its own tier's band, gold above silver.
    { id: 'body-silver', name: 'Silver ink', description: 'Polished silver that glints and sparkles.', tier: 'epic', unlock: shop(515, level(11)) },
    { id: 'body-gold', name: 'Gold ink', description: 'Glittering gold, for finishing a whole track.', tier: 'legendary', unlock: shop(1025, tracks(1)) },
  ]),
  ...rows('pattern', [
    { id: 'pattern-freckles', name: 'Freckles', description: 'A sprinkle of dots on each cheek.', tier: 'common', unlock: shop(30) },
    { id: 'pattern-spots', name: 'Spots', description: 'Soft pale spots, like a dalmatian of ink.', tier: 'common', unlock: shop(40) },
    { id: 'pattern-stripes', name: 'Stripes', description: 'Faint bands top and bottom.', tier: 'common', unlock: shop(40) },
    { id: 'pattern-halftone', name: 'Halftone', description: 'Newsprint dots across the lower half.', tier: 'uncommon', unlock: shop(80) },
    { id: 'pattern-stars', name: 'Starry', description: 'Little stars in the theme colour.', tier: 'uncommon', unlock: shop(105), set: 'wizard' },
    { id: 'pattern-lightning', name: 'Lightning', description: 'A bolt down one side. Fast reader.', tier: 'rare', unlock: shop(205) },
    { id: 'pattern-galaxy', name: 'Galaxy', description: 'A whole night sky inside the drop.', tier: 'legendary', unlock: shop(800, level(23)) },
  ]),
  ...rows('face', [
    { id: 'face-blush', name: 'Rosy cheeks', description: 'A little blush, in every pose.', tier: 'common', unlock: shop(30) },
    { id: 'face-lashes', name: 'Lashes', description: 'Two flicks at each eye, open or closed.', tier: 'common', unlock: shop(35) },
    { id: 'face-button', name: 'Button eyes', description: 'Round pupils with a bright glint.', tier: 'common', unlock: shop(40) },
    { id: 'face-hearts', name: 'Heart eyes', description: 'For code you love.', tier: 'uncommon', unlock: shop(85) },
    { id: 'face-stars', name: 'Star eyes', description: 'Starstruck pupils in the theme colour.', tier: 'uncommon', unlock: shop(85) },
    { id: 'face-sparkle', name: 'Sparkle eyes', description: 'Big shining pupils, full of wonder.', tier: 'rare', unlock: shop(180) },
  ]),
  ...rows('hat', [
    { id: 'hat-newsboy', name: 'Newsboy cap', description: 'A soft cap with a short brim.', tier: 'common', unlock: shop(45), set: 'newsroom' },
    { id: 'hat-propeller', name: 'Propeller beanie', description: 'For thinking at speed.', tier: 'uncommon', unlock: shop(105) },
    { id: 'hat-party', name: 'Party hat', description: 'A striped paper cone with a pom-pom.', tier: 'common', unlock: shop(35) },
    { id: 'hat-beret', name: 'Beret', description: 'Red felt, worn at an artistic angle.', tier: 'common', unlock: shop(40) },
    { id: 'hat-flower', name: 'Flower crown', description: 'Five blossoms on a green band.', tier: 'uncommon', unlock: shop(90) },
    { id: 'hat-deerstalker', name: 'Deerstalker', description: 'A checked cap with two brims.', tier: 'uncommon', unlock: shop(115), set: 'detective' },
    { id: 'hat-tricorn', name: 'Tricorn', description: 'Three corners, gold trim, a bug on the front.', tier: 'uncommon', unlock: shop(125), set: 'pirate' },
    { id: 'hat-tophat', name: 'Top hat', description: 'Tall black silk with a red band.', tier: 'rare', unlock: shop(170) },
    { id: 'hat-wizard', name: 'Wizard hat', description: 'A tall floppy cone covered in stars.', tier: 'rare', unlock: shop(250), set: 'wizard' },
    { id: 'hat-laurel', name: 'Laurel wreath', description: 'Gold leaves for beating a boss at rank B or better.', tier: 'epic', unlock: shop(455, boss('B')) },
    { id: 'hat-crown', name: 'Paper crown', description: 'Earned by clearing Stage 1 in any track.', tier: 'rare', unlock: earned('stage-1-cleared') },
  ]),
  ...rows('eyes', [
    { id: 'eyes-spectacles', name: 'Round spectacles', description: 'Gold wire frames for close reading.', tier: 'common', unlock: shop(35) },
    { id: 'eyes-monocle', name: 'Monocle', description: 'One gold lens on a chain.', tier: 'common', unlock: shop(50), set: 'detective' },
    { id: 'eyes-3d', name: '3D glasses', description: 'One red lens, one blue. Code jumps off the page.', tier: 'common', unlock: shop(40) },
    { id: 'eyes-patch', name: 'Eye patch', description: 'A black patch with white stitching.', tier: 'common', unlock: shop(45), set: 'pirate' },
    { id: 'eyes-heart', name: 'Heart shades', description: 'Heart-shaped red lenses.', tier: 'uncommon', unlock: shop(80) },
    { id: 'eyes-goggles', name: 'Aviator goggles', description: 'Brass rims and a leather strap.', tier: 'rare', unlock: shop(170) },
    { id: 'eyes-stars', name: 'Star shades', description: 'Tinted star-shaped glasses.', tier: 'uncommon', unlock: shop(95) },
  ]),
  ...rows('neck', [
    { id: 'neck-polka', name: 'Polka-dot kerchief', description: 'Red with white dots.', tier: 'common', unlock: shop(35) },
    { id: 'neck-stripes', name: 'Striped kerchief', description: 'Stripes in the theme’s second colour.', tier: 'common', unlock: shop(35) },
    { id: 'neck-tie', name: 'Necktie', description: 'Red with gold stripes, for serious reviews.', tier: 'common', unlock: shop(40) },
    { id: 'neck-lei', name: 'Flower lei', description: 'A garland of bright blossoms.', tier: 'uncommon', unlock: shop(80) },
    { id: 'neck-pendant', name: 'Ink-drop pendant', description: 'A tiny gold ink drop on a fine chain.', tier: 'rare', unlock: shop(205) },
    { id: 'neck-medal', name: 'Gold medal', description: 'For clearing Stage 2 in any track.', tier: 'epic', unlock: shop(400, stage(2)) },
    { id: 'neck-scarf', name: 'Long scarf', description: 'Earned with a 7-day streak.', tier: 'rare', unlock: earned('streak-7') },
  ]),
  ...rows('gloves', [
    { id: 'gloves-striped', name: 'Striped cuffs', description: 'White gloves with red-banded cuffs.', tier: 'common', unlock: shop(35) },
    { id: 'gloves-stars', name: 'Star cuffs', description: 'Cuffs with a little star.', tier: 'common', unlock: shop(45) },
    { id: 'gloves-garden', name: 'Gardening gloves', description: 'Leaf green, for growing a codebase.', tier: 'common', unlock: shop(40) },
    { id: 'gloves-lab', name: 'Lab gloves', description: 'Clean latex for careful experiments.', tier: 'common', unlock: shop(40) },
    { id: 'gloves-gold', name: 'Golden mitts', description: 'Solid gold, for reaching level 11.', tier: 'epic', unlock: shop(480, level(11)) },
    { id: 'gloves-boxing', name: 'Boxing gloves', description: 'Big red mitts. Purely for show.', tier: 'uncommon', unlock: shop(115) },
  ]),
  ...rows('shoes', [
    { id: 'shoes-spats', name: 'Two-tone spats', description: 'White spats over black shoes.', tier: 'common', unlock: shop(45) },
    { id: 'shoes-hightops', name: 'High tops', description: 'Red sneakers with white toes.', tier: 'uncommon', unlock: shop(80) },
    { id: 'shoes-rain', name: 'Rain boots', description: 'Puddle-proof, in the theme colour.', tier: 'common', unlock: shop(45) },
    { id: 'shoes-slippers', name: 'Bunny slippers', description: 'For reviewing code in comfort.', tier: 'uncommon', unlock: shop(90) },
    { id: 'shoes-cowboy', name: 'Cowboy boots', description: 'Stitched leather and a gold spur.', tier: 'uncommon', unlock: shop(115) },
    { id: 'shoes-winged', name: 'Winged sandals', description: 'Little wings at the heel. Very fast reading.', tier: 'rare', unlock: shop(275) },
    { id: 'shoes-skates', name: 'Roller skates', description: 'Four gold wheels.', tier: 'uncommon', unlock: shop(125) },
  ]),
  ...rows('held', [
    { id: 'held-pencil', name: 'Pencil', description: 'For notes in the margin.', tier: 'common', unlock: shop(30), set: 'newsroom' },
    { id: 'held-magnifier', name: 'Magnifying glass', description: 'For finding bugs.', tier: 'uncommon', unlock: shop(80), set: 'detective' },
    { id: 'held-balloon', name: 'Balloon', description: 'A red balloon on a string.', tier: 'common', unlock: shop(35), hold: 'float' },
    { id: 'held-wrench', name: 'Wrench', description: 'For tightening loose code.', tier: 'common', unlock: shop(45) },
    { id: 'held-duck', name: 'Rubber duck', description: 'Explain the bug to it. It always helps.', tier: 'common', unlock: shop(50) },
    { id: 'held-book', name: 'Book', description: 'A red hardback with a ribbon bookmark.', tier: 'uncommon', unlock: shop(75) },
    { id: 'held-umbrella', name: 'Umbrella', description: 'For when it rains error messages.', tier: 'uncommon', unlock: shop(90) },
    { id: 'held-net', name: 'Bug net', description: 'For catching bugs alive.', tier: 'uncommon', unlock: shop(95) },
    { id: 'held-spyglass', name: 'Spyglass', description: 'A brass telescope in three sections.', tier: 'uncommon', unlock: shop(105), set: 'pirate' },
    { id: 'held-lantern', name: 'Lantern', description: 'A warm light for dark corners of the repo.', tier: 'uncommon', unlock: shop(115), hold: 'hang' },
    { id: 'held-wand', name: 'Wand', description: 'Black with a white tip and a gold star.', tier: 'rare', unlock: shop(230), set: 'wizard' },
    { id: 'held-quill', name: 'Quill', description: 'Earned by mastering your first concept.', tier: 'rare', unlock: earned('first-mastered') },
  ]),
  ...rows('companion', [
    { id: 'companion-snail', name: 'Snail', description: 'Slow and steady reads the whole file.', tier: 'uncommon', unlock: shop(105) },
    { id: 'companion-bookworm', name: 'Bookworm', description: 'Lives in a red book. Wears tiny glasses.', tier: 'uncommon', unlock: shop(115) },
    { id: 'companion-ladybug', name: 'Ladybug', description: 'The first bug you ever fixed, now a friend.', tier: 'rare', unlock: shop(170) },
    { id: 'companion-crane', name: 'Paper crane', description: 'Folded from a printed stack trace.', tier: 'rare', unlock: shop(180) },
    { id: 'companion-kitten', name: 'Kitten', description: 'Sits on the keyboard at the worst moment.', tier: 'rare', unlock: shop(250) },
    { id: 'companion-robot', name: 'Robo-buddy', description: 'A tiny test runner with a blinking light.', tier: 'rare', unlock: shop(295) },
    { id: 'companion-parrot', name: 'Parrot', description: 'Reward for the whole Bug Buccaneer set.', tier: 'rare', unlock: reward('pirate') },
    { id: 'companion-owl', name: 'Owl', description: 'Reward for the whole Spellchecker set.', tier: 'rare', unlock: reward('wizard') },
    { id: 'companion-dragonling', name: 'Dragonling', description: 'A baby dragon, for an S rank on any boss.', tier: 'legendary', unlock: shop(1025, boss('S')) },
  ]),
  ...rows('scene', [
    { id: 'scene-burst', name: 'Sunburst', description: 'Halftone rays in the theme colour.', tier: 'common', unlock: shop(50) },
    { id: 'scene-newsroom', name: 'Newsroom', description: 'Clippings on the wall, a desk, a deadline.', tier: 'uncommon', unlock: shop(90), set: 'newsroom' },
    { id: 'scene-beach', name: 'Beach', description: 'Sun, sea and a sandcastle of a codebase.', tier: 'uncommon', unlock: shop(115) },
    { id: 'scene-library', name: 'Library', description: 'Shelves of colourful spines.', tier: 'uncommon', unlock: shop(125) },
    { id: 'scene-night', name: 'Night sky', description: 'A crescent moon and a few stars.', tier: 'rare', unlock: shop(180) },
    { id: 'scene-city', name: 'City', description: 'A skyline at sunset.', tier: 'rare', unlock: shop(205) },
    { id: 'scene-circuit', name: 'Circuit board', description: 'Inside the machine, on a green board.', tier: 'rare', unlock: shop(230) },
    { id: 'scene-lair', name: 'Boss lair', description: 'A glowing cave with a bug in the dark.', tier: 'epic', unlock: shop(515, boss('B')) },
  ]),
  ...rows('frame', [
    { id: 'frame-comic', name: 'Comic panel', description: 'A heavy panel border with a POW corner.', tier: 'common', unlock: shop(45) },
    { id: 'frame-stamp', name: 'Postage stamp', description: 'Perforated edges. Ten cents.', tier: 'uncommon', unlock: shop(90) },
    { id: 'frame-film', name: 'Film strip', description: 'Sprocket holes down both sides.', tier: 'uncommon', unlock: shop(115) },
    { id: 'frame-gold', name: 'Gilt frame', description: 'A gallery frame in the theme’s gold.', tier: 'rare', unlock: shop(250) },
    { id: 'frame-newsprint', name: 'Front page', description: 'Reward for the whole Evening Edition set.', tier: 'rare', unlock: reward('newsroom') },
    { id: 'frame-casefile', name: 'Case file', description: 'Reward for the whole Case Closed set.', tier: 'rare', unlock: reward('detective') },
    { id: 'frame-laurel', name: 'Laurel wreath', description: 'For finishing three whole tracks.', tier: 'legendary', unlock: shop(855, tracks(3)) },
  ]),
];

/** What the mascot wears: one item per slot; a missing slot shows its default. Scene and frame are portrait slots. */
export type Outfit = Partial<Record<Slot | PortraitSlot, string>>;

export const itemById = (id: string | undefined): CatalogItem | undefined => (id ? CATALOG.find((i) => i.id === id) : undefined);
export const isPortraitSlot = (slot: string): slot is PortraitSlot => (PORTRAIT_SLOTS as readonly string[]).includes(slot);
