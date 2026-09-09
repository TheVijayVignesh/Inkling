// The v1 wardrobe (docs/DECISIONS.md "Mascot v3 and the Ink Drop shop"): 6 slots × 3 items, all cosmetic. 15 are sold
// for Ink Drops, 3 are earned from achievements in any track. Art lives in `art/items/<id>.svelte`, keyed by `id`
// (`art/items/index.ts`). Data only: no Svelte imports, so the shop logic and its tests can use it in Node.
import type { MascotPose } from '../home/model';

export const SLOTS = ['hat', 'eyes', 'neck', 'gloves', 'shoes', 'held'] as const;
export type Slot = (typeof SLOTS)[number];

/** 1 Ink Drop per this many XP earned (lifetime XP of all tracks). */
export const XP_PER_INK_DROP = 10;

export const SLOT_LABELS: Record<Slot, { name: string; none: string }> = {
  hat: { name: 'Hat', none: 'No hat' },
  eyes: { name: 'Eyewear', none: 'No eyewear' },
  neck: { name: 'Neckwear', none: 'Theme kerchief' },
  gloves: { name: 'Gloves', none: 'White mittens' },
  shoes: { name: 'Shoes', none: 'Round shoes' },
  held: { name: 'Held item', none: 'Empty hands' },
};

/** Achievement ids from the progress engine (`ACHIEVEMENTS` in src/lib/progress/engine.ts). */
export type EarnedBy = 'stage-1-cleared' | 'streak-7' | 'first-mastered';

export type Unlock = { kind: 'shop'; price: number } | { kind: 'achievement'; achievement: EarnedBy };

export interface CatalogItem {
  id: ItemId;
  slot: Slot;
  name: string;
  /** One short line for the shop card. */
  description: string;
  unlock: Unlock;
  /** Poses where the item is not drawn (besides held items in poses without a free hand). */
  hideIn?: readonly MascotPose[];
}

export const ITEM_IDS = [
  'hat-newsboy',
  'hat-propeller',
  'hat-crown',
  'eyes-spectacles',
  'eyes-monocle',
  'eyes-stars',
  'neck-polka',
  'neck-stripes',
  'neck-scarf',
  'gloves-striped',
  'gloves-stars',
  'gloves-boxing',
  'shoes-spats',
  'shoes-hightops',
  'shoes-skates',
  'held-pencil',
  'held-magnifier',
  'held-quill',
] as const;
export type ItemId = (typeof ITEM_IDS)[number];

const shop = (price: number): Unlock => ({ kind: 'shop', price });
const earned = (achievement: EarnedBy): Unlock => ({ kind: 'achievement', achievement });

export const CATALOG: readonly CatalogItem[] = [
  { id: 'hat-newsboy', slot: 'hat', name: 'Newsboy cap', description: 'A soft cap with a short brim.', unlock: shop(35) },
  { id: 'hat-propeller', slot: 'hat', name: 'Propeller beanie', description: 'For thinking at speed.', unlock: shop(55) },
  { id: 'hat-crown', slot: 'hat', name: 'Paper crown', description: 'Earned by clearing Stage 1 in any track.', unlock: earned('stage-1-cleared') },
  { id: 'eyes-spectacles', slot: 'eyes', name: 'Round spectacles', description: 'Gold wire frames for close reading.', unlock: shop(25) },
  { id: 'eyes-monocle', slot: 'eyes', name: 'Monocle', description: 'One gold lens on a chain.', unlock: shop(35) },
  { id: 'eyes-stars', slot: 'eyes', name: 'Star shades', description: 'Tinted star-shaped glasses.', unlock: shop(55) },
  { id: 'neck-polka', slot: 'neck', name: 'Polka-dot kerchief', description: 'Red with white dots.', unlock: shop(20) },
  { id: 'neck-stripes', slot: 'neck', name: 'Striped kerchief', description: 'Stripes in the theme’s second colour.', unlock: shop(25) },
  { id: 'neck-scarf', slot: 'neck', name: 'Long scarf', description: 'Earned with a 7-day streak.', unlock: earned('streak-7') },
  { id: 'gloves-striped', slot: 'gloves', name: 'Striped cuffs', description: 'White gloves with red-banded cuffs.', unlock: shop(20) },
  { id: 'gloves-stars', slot: 'gloves', name: 'Star cuffs', description: 'Cuffs with a little star.', unlock: shop(30) },
  { id: 'gloves-boxing', slot: 'gloves', name: 'Boxing gloves', description: 'Big red mitts. Purely for show.', unlock: shop(60) },
  { id: 'shoes-spats', slot: 'shoes', name: 'Two-tone spats', description: 'White spats over black shoes.', unlock: shop(30) },
  { id: 'shoes-hightops', slot: 'shoes', name: 'High tops', description: 'Red sneakers with white toes.', unlock: shop(45) },
  { id: 'shoes-skates', slot: 'shoes', name: 'Roller skates', description: 'Four gold wheels.', unlock: shop(60) },
  { id: 'held-pencil', slot: 'held', name: 'Pencil', description: 'For notes in the margin.', unlock: shop(20) },
  { id: 'held-magnifier', slot: 'held', name: 'Magnifying glass', description: 'For finding bugs.', unlock: shop(45) },
  { id: 'held-quill', slot: 'held', name: 'Quill', description: 'Earned by mastering your first concept.', unlock: earned('first-mastered') },
];

/** What the mascot wears: one item per slot; a missing slot shows its default. */
export type Outfit = Partial<Record<Slot, ItemId>>;

export const itemById = (id: string): CatalogItem | undefined => CATALOG.find((i) => i.id === id);
