// Shadow's store (docs/DECISIONS.md, "Shadow"): four matching sets (head, armour, gauntlets, boots) and six weapons,
// all cosmetic. A weapon changes only the look and its boss attack animation (`attack`), never damage or grading.
// Data only; art is keyed by id in `items/index.ts`. Repriced into tiers in the Market (docs/DECISIONS.md "The Market"):
// purchases made before keep the price that was paid. Eight-track repricing and 12 more items (two recolours per mount,
// two Shadow-only scenes and frames) on 2026-11-10: 38 items, 7,195 Ink Drops in all.
/** `mount` holds each set's mount (River Dragon, Bone Chariot, Nine-Tailed Shadow Fox, Somersault), shown only with that set's armour. */
export const SHADOW_SLOTS = ['head', 'armour', 'gauntlets', 'boots', 'weapon', 'mount'] as const;
export type ShadowSlot = (typeof SHADOW_SLOTS)[number];

export const SHADOW_SETS = ['dragon', 'devil', 'wukong', 'ninja'] as const;
export type ShadowSet = (typeof SHADOW_SETS)[number];
export const SET_NAMES: Record<ShadowSet, string> = {
  dragon: 'Azure Sovereign',
  devil: 'Maledictus',
  wukong: 'Heavenbreaker',
  ninja: 'Kagekiri',
};
/** Full-set aura colours (fixed, not themed). */
export const AURA: Record<ShadowSet, string> = {
  dragon: '#4fb6ff',
  devil: '#ff2a2a',
  wukong: '#ffd23f',
  ninja: '#b45cff',
};

/** Boss-bar strike drawn for the weapon (fists when none). Built in the build session; cosmetic only. */
export type Attack = 'punch' | 'slash' | 'thrust' | 'smash' | 'cleave' | 'double-stab' | 'sweep';

import type { PortraitSlot, Tier } from '../catalog';

export interface ShadowItem {
  id: string;
  /** Shadow's own slots, or a portrait slot for the Shadow-only scenes and frames (worn by Shadow alone). */
  slot: ShadowSlot | PortraitSlot;
  tier: Tier;
  set?: ShadowSet;
  name: string;
  description: string;
  price: number;
  /** Weapons: the boss attack animation. */
  attack?: Attack;
  /** Weapons: one in each hand. */
  paired?: boolean;
  /** Weapons at rest: which end goes in the ground and how far that end is from the grip (weapon-local units). */
  plant?: { end: 'tip' | 'butt'; reach: number };
  /** Head pieces that leave Shadow's hair visible (the circlet). */
  showsHair?: boolean;
  /** Only shown together with this item (a mount needs its set's armour). */
  requires?: string;
  /** Mount variations: the mount this one recolours (same rig, same rules: its set's armour to ride, the whole set to buy). */
  variantOf?: string;
  /** Mount variations: the colour filter (hue turn in degrees, saturation 0–1, brightness factor `dim` 0–1). */
  tint?: { hue?: number; sat?: number; dim?: number };
}

/** A recoloured mount: same set, same armour rule, its own name and colours. */
const variant = (of: string, set: ShadowSet, id: string, name: string, description: string, price: number, tint: NonNullable<ShadowItem['tint']>): ShadowItem => ({
  id,
  slot: 'mount',
  set,
  name,
  description,
  price,
  tier: 'rare',
  requires: `${set}-armour`,
  variantOf: of,
  tint,
});

const set = (s: ShadowSet, prices: [number, number, number, number], tiers: [Tier, Tier, Tier, Tier], names: [string, string, string, string], descs: [string, string, string, string]): ShadowItem[] =>
  (['head', 'armour', 'gauntlets', 'boots'] as const).map((slot, i) => ({
    id: `${s}-${['helm', 'armour', 'gauntlets', 'boots'][i]}`,
    slot,
    set: s,
    name: names[i],
    description: descs[i],
    price: prices[i],
    tier: tiers[i],
    ...(s === 'wukong' && slot === 'head' ? { showsHair: true } : {}),
  }));

export const SHADOW_CATALOG: readonly ShadowItem[] = [
  ...set('dragon', [170, 230, 105, 105], ['rare', 'rare', 'uncommon', 'uncommon'], ['Dragon helm', 'Dragon scale armour', 'Dragon claw gauntlets', 'Dragon greaves'], [
    'A dragon’s head: back-swept horns, fangs, a burning amber eye.',
    'Azure scales, gold filigree, folded dragon wings.',
    'Scaled vambraces with gold claw tips.',
    'Scaled greaves with gold knee guards.',
  ]),
  ...set('devil', [170, 230, 105, 105], ['rare', 'rare', 'uncommon', 'uncommon'], ['Devil horns', 'Ember plate', 'Devil talons', 'Devil greaves'], [
    'Black iron skull helm, great horns, a red burning eye.',
    'Ember-cracked black plate, spiked pauldrons, a barbed tail.',
    'Bladed vambraces and long red talons.',
    'Horn-spiked knees and taloned feet.',
  ]),
  ...set('wukong', [180, 250, 115, 115], ['rare', 'rare', 'uncommon', 'uncommon'], ['Golden circlet', 'Monkey King mail', 'Cloud bracers', 'Cloud-stepping boots'], [
    'The golden headband with two pheasant plumes.',
    'Gold chain mail, a tiger-pelt kilt and a red silk scarf.',
    'Gold bracers engraved with clouds.',
    'Curled-toe boots with a cloud at each ankle.',
  ]),
  ...set('ninja', [80, 115, 70, 70], ['uncommon', 'uncommon', 'uncommon', 'uncommon'], ['Ninja hood', 'Shadow gi', 'Wrapped bracers', 'Tabi wraps'], [
    'Violet hood and mask, headband tails streaming back.',
    'Violet gi, lacquered chest plate, a trailing sash.',
    'Bound forearms under lacquer bracers.',
    'Split-toe tabi and wrapped shins.',
  ]),
  { id: 'sword', slot: 'weapon', name: 'Longsword', description: 'Steel blade, gold guard. Strikes with a slash.', price: 45, tier: 'common', attack: 'slash', plant: { end: 'tip', reach: 65 } },
  { id: 'daggers', slot: 'weapon', name: 'Twin daggers', description: 'One in each hand. A fast double stab.', price: 80, tier: 'uncommon', attack: 'double-stab', paired: true, plant: { end: 'tip', reach: 28 } },
  { id: 'staff', slot: 'weapon', name: 'Iron staff', description: 'Red lacquer, gold bands. A long thrust.', price: 90, tier: 'uncommon', attack: 'thrust', plant: { end: 'butt', reach: 57 } },
  { id: 'hammer', slot: 'weapon', name: 'War hammer', description: 'A massive steel head. An overhead smash.', price: 115, tier: 'uncommon', attack: 'smash', plant: { end: 'butt', reach: 17 } },
  { id: 'halberd', slot: 'weapon', name: 'Halberd', description: 'Spear point and axe blade. A chopping cleave.', price: 125, tier: 'uncommon', attack: 'cleave', plant: { end: 'butt', reach: 31 } },
  { id: 'dragon-mount', slot: 'mount', set: 'dragon', name: 'River Dragon', description: 'A coiling azure river dragon carries Azure Sovereign. Needs the Dragon scale armour.', price: 365, tier: 'epic', requires: 'dragon-armour' },
  { id: 'devil-mount', slot: 'mount', set: 'devil', name: 'Bone Chariot', description: 'A demon’s iron war chariot, drawn by a burning nightmare. Needs the Ember plate.', price: 365, tier: 'epic', requires: 'devil-armour' },
  { id: 'ninja-mount', slot: 'mount', set: 'ninja', name: 'Nine-Tailed Shadow Fox', description: 'A shadow fox with nine tails. Needs the Shadow gi.', price: 365, tier: 'epic', requires: 'ninja-armour' },
  { id: 'wukong-cloud', slot: 'mount', set: 'wukong', name: 'Somersault', description: 'Wukong rides a golden cloud. Needs the Monkey King mail.', price: 365, tier: 'epic', requires: 'wukong-armour' },
  { id: 'scythe', slot: 'weapon', name: 'Scythe', description: 'A great curved blade. A wide sweep.', price: 205, tier: 'rare', attack: 'sweep', plant: { end: 'butt', reach: 28 } },
  // Mount variations (Market follow-up, 2026-11-10): two recolours per mount.
  variant('dragon-mount', 'dragon', 'dragon-mount-jade', 'Jade River Dragon', 'The river dragon in jade green. Needs the Dragon scale armour.', 275, { hue: -70 }),
  variant('dragon-mount', 'dragon', 'dragon-mount-crimson', 'Crimson River Dragon', 'The river dragon in crimson and gold. Needs the Dragon scale armour.', 275, { hue: 150 }),
  variant('devil-mount', 'devil', 'devil-mount-soulfire', 'Soulfire Chariot', 'The bone chariot burning with cold blue fire. Needs the Ember plate.', 275, { hue: 190 }),
  variant('devil-mount', 'devil', 'devil-mount-venom', 'Venom Chariot', 'The bone chariot dripping green venom. Needs the Ember plate.', 275, { hue: 100 }),
  variant('ninja-mount', 'ninja', 'ninja-mount-ember', 'Ember Fox', 'The nine-tailed fox in ember orange. Needs the Shadow gi.', 275, { hue: 110 }),
  variant('ninja-mount', 'ninja', 'ninja-mount-frost', 'Frost Fox', 'The nine-tailed fox in frost blue. Needs the Shadow gi.', 275, { hue: -70 }),
  variant('wukong-cloud', 'wukong', 'wukong-cloud-storm', 'Storm cloud', 'A grey thundercloud to ride. Needs the Monkey King mail.', 275, { sat: 0.1, dim: 0.62 }),
  variant('wukong-cloud', 'wukong', 'wukong-cloud-rose', 'Rose cloud', 'A sunset-pink cloud to ride. Needs the Monkey King mail.', 275, { hue: -60 }),
  // Shadow-only portrait items: worn by Shadow alone (the shared scenes and frames are in ../catalog.ts).
  { id: 'scene-bamboo', slot: 'scene', name: 'Bamboo grove', description: 'Moonlight through tall bamboo. Shadow only.', price: 115, tier: 'uncommon' },
  { id: 'scene-rooftops', slot: 'scene', name: 'Temple rooftops', description: 'Curved roofs under a red moon. Shadow only.', price: 205, tier: 'rare' },
  { id: 'frame-scroll', slot: 'frame', name: 'Ink scroll', description: 'A hanging scroll with a red seal. Shadow only.', price: 90, tier: 'uncommon' },
  { id: 'frame-iron', slot: 'frame', name: 'Forged iron', description: 'Black iron, rivets and corner spikes. Shadow only.', price: 250, tier: 'rare' },
];

export type ShadowOutfit = Partial<Record<ShadowSlot, string>>;
export const shadowItem = (id: string | undefined) => SHADOW_CATALOG.find((i) => i.id === id);
