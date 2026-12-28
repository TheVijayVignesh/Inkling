import { ALL_ITEMS, shopItem, type Character, type ShopItem } from './wardrobe';
import { INK_SETS, INK_SET_INFO, PORTRAIT_SLOTS, SLOTS, SLOT_LABELS, type InkSet } from './catalog';
import { SET_NAMES, SHADOW_CATALOG, type ShadowSet, type ShadowSlot } from './shadow/catalog';

const SHADOW_SLOT_LABELS: Record<ShadowSlot, { name: string; none: string }> = {
  head: { name: 'Head', none: 'Bare head' },
  armour: { name: 'Armour', none: 'Bare chest' },
  gauntlets: { name: 'Gauntlets', none: 'Bare hands' },
  boots: { name: 'Boots', none: 'Bare feet' },
  weapon: { name: 'Weapon', none: 'Fists' },
  mount: { name: 'Mount', none: 'On foot' },
};
export const labelOf = (slot: string) =>
  slot in SLOT_LABELS ? SLOT_LABELS[slot as keyof typeof SLOT_LABELS] : SHADOW_SLOT_LABELS[slot as ShadowSlot];

export interface Section {
  key: string;
  title: string;
  items: ShopItem[];
  inkSet?: InkSet;
  shadowSet?: ShadowSet;
}
export const forChar = (c: Character) => ALL_ITEMS.filter((i) => i.character === c || i.character === 'any');
export const slotSections = (c: Character): Section[] => {
  const slots = c === 'inkling' ? [...SLOTS, ...PORTRAIT_SLOTS] : ['weapon', ...PORTRAIT_SLOTS];
  return slots
    .map((s) => ({
      key: s,
      title: c === 'shadow' && s === 'weapon' ? 'Weapons' : labelOf(s).name,
      items: forChar(c).filter((i) => i.slot === s),
    }))
    .filter((s) => s.items.length);
};
// Heavenbreaker (Wukong) comes last, and its fifth item is the Somersault (the cloud).
const SET_ORDER: ShadowSet[] = ['dragon', 'devil', 'ninja', 'wukong'];
export const shadowSets: Section[] = SET_ORDER.map((s) => ({
  key: `set-${s}`,
  title: SET_NAMES[s],
  shadowSet: s,
  items: SHADOW_CATALOG.filter((i) => i.set === s).map((i) => shopItem(i.id)!),
}));
export const inkSets: Section[] = INK_SETS.map((s) => ({
  key: `set-${s}`,
  title: INK_SET_INFO[s].name,
  inkSet: s,
  items: [...INK_SET_INFO[s].pieces, INK_SET_INFO[s].reward].map((id) => shopItem(id)).filter((i): i is ShopItem => !!i),
})).filter((s) => s.items.length);
