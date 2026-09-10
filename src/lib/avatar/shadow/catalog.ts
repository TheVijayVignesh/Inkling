// Shadow's store (docs/DECISIONS.md, "Shadow"): four matching sets (head, armour, gauntlets, boots) and six weapons,
// all cosmetic. A weapon changes only the look and its boss attack animation (`attack`), never damage or grading.
// Data only; art is keyed by id in `items/index.ts`. The whole store costs 1,575 Ink Drops.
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

export interface ShadowItem {
  id: string;
  slot: ShadowSlot;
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
}

const set = (s: ShadowSet, prices: [number, number, number, number], names: [string, string, string, string], descs: [string, string, string, string]): ShadowItem[] =>
  (['head', 'armour', 'gauntlets', 'boots'] as const).map((slot, i) => ({
    id: `${s}-${['helm', 'armour', 'gauntlets', 'boots'][i]}`,
    slot,
    set: s,
    name: names[i],
    description: descs[i],
    price: prices[i],
    ...(s === 'wukong' && slot === 'head' ? { showsHair: true } : {}),
  }));

export const SHADOW_CATALOG: readonly ShadowItem[] = [
  ...set('dragon', [55, 70, 45, 45], ['Dragon helm', 'Dragon scale armour', 'Dragon claw gauntlets', 'Dragon greaves'], [
    'A dragon’s head: back-swept horns, fangs, a burning amber eye.',
    'Azure scales, gold filigree, folded dragon wings.',
    'Scaled vambraces with gold claw tips.',
    'Scaled greaves with gold knee guards.',
  ]),
  ...set('devil', [55, 70, 45, 45], ['Devil horns', 'Ember plate', 'Devil talons', 'Devil greaves'], [
    'Black iron skull helm, great horns, a red burning eye.',
    'Ember-cracked black plate, spiked pauldrons, a barbed tail.',
    'Bladed vambraces and long red talons.',
    'Horn-spiked knees and taloned feet.',
  ]),
  ...set('wukong', [60, 75, 50, 50], ['Golden circlet', 'Monkey King mail', 'Cloud bracers', 'Cloud-stepping boots'], [
    'The golden headband with two pheasant plumes.',
    'Gold chain mail, a tiger-pelt kilt and a red silk scarf.',
    'Gold bracers engraved with clouds.',
    'Curled-toe boots with a cloud at each ankle.',
  ]),
  ...set('ninja', [40, 55, 35, 35], ['Ninja hood', 'Shadow gi', 'Wrapped bracers', 'Tabi wraps'], [
    'Violet hood and mask, headband tails streaming back.',
    'Violet gi, lacquered chest plate, a trailing sash.',
    'Bound forearms under lacquer bracers.',
    'Split-toe tabi and wrapped shins.',
  ]),
  { id: 'sword', slot: 'weapon', name: 'Longsword', description: 'Steel blade, gold guard. Strikes with a slash.', price: 50, attack: 'slash', plant: { end: 'tip', reach: 65 } },
  { id: 'daggers', slot: 'weapon', name: 'Twin daggers', description: 'One in each hand. A fast double stab.', price: 55, attack: 'double-stab', paired: true, plant: { end: 'tip', reach: 28 } },
  { id: 'staff', slot: 'weapon', name: 'Iron staff', description: 'Red lacquer, gold bands. A long thrust.', price: 60, attack: 'thrust', plant: { end: 'butt', reach: 57 } },
  { id: 'hammer', slot: 'weapon', name: 'War hammer', description: 'A massive steel head. An overhead smash.', price: 70, attack: 'smash', plant: { end: 'butt', reach: 17 } },
  { id: 'halberd', slot: 'weapon', name: 'Halberd', description: 'Spear point and axe blade. A chopping cleave.', price: 70, attack: 'cleave', plant: { end: 'butt', reach: 31 } },
  { id: 'dragon-mount', slot: 'mount', set: 'dragon', name: 'River Dragon', description: 'A coiling azure river dragon carries Azure Sovereign. Needs the Dragon scale armour.', price: 90, requires: 'dragon-armour' },
  { id: 'devil-mount', slot: 'mount', set: 'devil', name: 'Bone Chariot', description: 'A skeletal chariot on hellish ground. Needs the Ember plate.', price: 90, requires: 'devil-armour' },
  { id: 'ninja-mount', slot: 'mount', set: 'ninja', name: 'Nine-Tailed Shadow Fox', description: 'A shadow fox with nine tails. Needs the Shadow gi.', price: 90, requires: 'ninja-armour' },
  { id: 'wukong-cloud', slot: 'mount', set: 'wukong', name: 'Somersault', description: 'Wukong rides a golden cloud. Needs the Monkey King mail.', price: 90, requires: 'wukong-armour' },
  { id: 'scythe', slot: 'weapon', name: 'Scythe', description: 'A great curved blade. A wide sweep.', price: 80, attack: 'sweep', plant: { end: 'butt', reach: 28 } },
];

export type ShadowOutfit = Partial<Record<ShadowSlot, string>>;
export const shadowItem = (id: string | undefined) => SHADOW_CATALOG.find((i) => i.id === id);
