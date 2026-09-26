// The Ink Drop shop's rules (docs/DECISIONS.md "Mascot v3 and the Ink Drop shop"). Pure data in, data out: the balance
// is derived (never stored), buying and equipping return the next state, and storage (store/db.ts) and the reactive
// wrapper (wardrobe.svelte.ts) sit on top. No Svelte imports, so the unit tests run it in Node.
import { CATALOG, SLOTS, XP_PER_INK_DROP, itemById, type EarnedBy, type Outfit, type Slot } from './catalog';
import { SHADOW_CATALOG, SHADOW_SLOTS, shadowItem, type ShadowOutfit, type ShadowSet, type ShadowSlot } from './shadow/catalog';

export type Character = 'inkling' | 'shadow';
export const CHARACTERS: readonly Character[] = ['inkling', 'shadow'];
export const CHARACTER_NAMES: Record<Character, string> = { inkling: 'Inkling', shadow: 'Shadow' };

export interface Purchase {
  itemId: string;
  character: Character;
  price: number;
  ts: number;
}

export interface WardrobeState {
  active: Character;
  /** Inkling's achievement items, recorded the first time the achievement is seen (they survive a progress reset). */
  earned: string[];
  equipped: { inkling: Outfit; shadow: ShadowOutfit };
  /** When progress was last reset (0 = never): only purchases made after it are charged against the balance. */
  resetAt: number;
}

export const emptyWardrobe = (): WardrobeState => ({ active: 'inkling', earned: [], equipped: { inkling: {}, shadow: {} }, resetAt: 0 });

/** One catalogue entry, whichever character it belongs to. */
export interface ShopItem {
  id: string;
  character: Character;
  slot: Slot | ShadowSlot;
  name: string;
  description: string;
  /** Ink Drops, or null for items earned from an achievement. */
  price: number | null;
  earnedBy?: EarnedBy;
  /** Shadow only: the piece it only shows with. */
  requires?: string;
}

export function shopItem(id: string): ShopItem | undefined {
  const i = itemById(id);
  if (i) {
    return {
      id: i.id,
      character: 'inkling',
      slot: i.slot,
      name: i.name,
      description: i.description,
      price: i.unlock.kind === 'shop' ? i.unlock.price : null,
      earnedBy: i.unlock.kind === 'achievement' ? i.unlock.achievement : undefined,
    };
  }
  const s = shadowItem(id);
  return s && { id: s.id, character: 'shadow', slot: s.slot, name: s.name, description: s.description, price: s.price, requires: s.requires };
}

/** Ink Drops earned so far: 1 per XP_PER_INK_DROP of lifetime XP across all tracks. */
export const inkDropsEarned = (totalXp: number) => Math.floor(Math.max(0, totalXp) / XP_PER_INK_DROP);

/** Ink Drops spent on purchases made since the last progress reset. */
export const spentSince = (purchases: readonly Purchase[], resetAt: number) =>
  purchases.filter((p) => p.ts >= resetAt).reduce((a, p) => a + p.price, 0);

export const balanceOf = (totalXp: number, purchases: readonly Purchase[], resetAt: number) =>
  Math.max(0, inkDropsEarned(totalXp) - spentSince(purchases, resetAt));

/** Everything the learner owns: bought items (any time) and earned ones. */
export const ownedIds = (purchases: readonly Purchase[], earned: readonly string[]): Set<string> =>
  new Set([...purchases.map((p) => p.itemId), ...earned]);

/** The achievement-gated items whose achievement is among `unlocked` and that are not recorded yet. */
export function newlyEarned(unlocked: ReadonlySet<string>, earned: readonly string[]): string[] {
  return CATALOG.filter((i) => i.unlock.kind === 'achievement' && unlocked.has(i.unlock.achievement) && !earned.includes(i.id)).map((i) => i.id);
}

/** The four armour slots a mount's set must fill. */
export const SET_PIECE_SLOTS = ['head', 'armour', 'gauntlets', 'boots'] as const;

export type BuyResult = { ok: true; purchase: Purchase } | { ok: false; reason: 'unknown' | 'not-for-sale' | 'owned' | 'needs-set' | 'poor' };

/** A mount is sold only to a player who owns all four pieces (head, armour, gauntlets, boots) of its set. */
export function ownsFullSet(set: ShadowSet, owned: ReadonlySet<string>): boolean {
  return SET_PIECE_SLOTS.every((slot) => SHADOW_CATALOG.some((i) => i.set === set && i.slot === slot && owned.has(i.id)));
}

export function buy(itemId: string, balance: number, owned: ReadonlySet<string>, now: number): BuyResult {
  const item = shopItem(itemId);
  if (!item) return { ok: false, reason: 'unknown' };
  if (item.price === null) return { ok: false, reason: 'not-for-sale' };
  if (owned.has(itemId)) return { ok: false, reason: 'owned' };
  const set = shadowItem(itemId);
  if (set?.slot === 'mount' && set.set && !ownsFullSet(set.set, owned)) return { ok: false, reason: 'needs-set' };
  if (balance < item.price) return { ok: false, reason: 'poor' };
  return { ok: true, purchase: { itemId, character: item.character, price: item.price, ts: now } };
}

const slotsOf = (c: Character): readonly string[] => (c === 'inkling' ? SLOTS : SHADOW_SLOTS);

/** Wears an owned item in its slot (replacing what was there). Returns the same state when it can't be worn. */
export function equip(state: WardrobeState, itemId: string, owned: ReadonlySet<string>): WardrobeState {
  const item = shopItem(itemId);
  if (!item || !owned.has(itemId) || !slotsOf(item.character).includes(item.slot)) return state;
  return { ...state, equipped: { ...state.equipped, [item.character]: { ...state.equipped[item.character], [item.slot]: itemId } } };
}

/** Takes off whatever is worn in a slot; the slot shows its default again. */
export function unequip(state: WardrobeState, character: Character, slot: string): WardrobeState {
  const rest = { ...state.equipped[character] } as Record<string, string | undefined>;
  delete rest[slot];
  return { ...state, equipped: { ...state.equipped, [character]: rest } };
}

/** Reset wardrobe: nothing worn, nothing bought or earned (earned items return with their achievements). */
export const clearedWardrobe = (state: WardrobeState): WardrobeState => ({
  ...state,
  earned: [],
  equipped: { inkling: {}, shadow: {} },
});

/** Reset progress: the balance restarts at 0; items and outfits stay. */
export const afterProgressReset = (state: WardrobeState, now: number): WardrobeState => ({ ...state, resetAt: now });

export const ALL_ITEM_IDS: readonly string[] = [...CATALOG.map((i) => i.id), ...SHADOW_CATALOG.map((i) => i.id)];
