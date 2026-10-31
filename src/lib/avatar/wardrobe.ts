// The Ink Drop shop's rules (docs/DECISIONS.md "Mascot v3 and the Ink Drop shop"). Pure data in, data out: the balance
// is derived (never stored), buying and equipping return the next state, and storage (store/db.ts) and the reactive
// wrapper (wardrobe.svelte.ts) sit on top. No Svelte imports, so the unit tests run it in Node.
import {
  CATALOG,
  INK_SETS,
  INK_SET_INFO,
  PORTRAIT_SLOTS,
  SLOTS,
  XP_PER_INK_DROP,
  isPortraitSlot,
  itemById,
  type EarnedBy,
  type InkSet,
  type Outfit,
  type PortraitSlot,
  type Requirement,
  type Slot,
  type Tier,
} from './catalog';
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

/** A saved look: what one character wears (portrait slots included), under a name. */
export interface SavedOutfit {
  name: string;
  character: Character;
  outfit: Record<string, string>;
}
export const SAVED_OUTFIT_SLOTS = 3;

export interface WardrobeState {
  active: Character;
  /** Achievement and set-reward items, recorded the first time they are earned (they survive a progress reset). */
  earned: string[];
  equipped: { inkling: Outfit; shadow: ShadowOutfit & Partial<Record<PortraitSlot, string>> };
  /** When progress was last reset (0 = never): only purchases made after it are charged against the balance. */
  resetAt: number;
  /** Saved outfits per character, `SAVED_OUTFIT_SLOTS` each (null = empty). Added with the Market; older data has none. */
  saved?: { inkling: (SavedOutfit | null)[]; shadow: (SavedOutfit | null)[] };
}

export const emptyWardrobe = (): WardrobeState => ({ active: 'inkling', earned: [], equipped: { inkling: {}, shadow: {} }, resetAt: 0 });

/**
 * Where the learner stands, read from progress (never written by the shop): overall level from lifetime XP, the
 * achievements unlocked in any track, how many tracks have their last stage cleared, and the best boss rank.
 */
export interface Standing {
  level: number;
  achievements: ReadonlySet<string>;
  tracksFinished: number;
  bestRank: string | null;
}
export const noStanding = (): Standing => ({ level: 1, achievements: new Set(), tracksFinished: 0, bestRank: null });

const RANKS = ['S', 'A', 'B', 'C'];
/** Is a milestone met? Cosmetic gate only. */
export function meets(req: Requirement | undefined, st: Standing): boolean {
  if (!req) return true;
  switch (req.kind) {
    case 'level':
      return st.level >= req.level;
    case 'stage':
      return st.achievements.has(`stage-${req.stage}-cleared`);
    case 'tracks':
      return st.tracksFinished >= req.count;
    case 'boss':
      return st.bestRank !== null && RANKS.indexOf(st.bestRank) >= 0 && RANKS.indexOf(st.bestRank) <= RANKS.indexOf(req.rank);
  }
}

/** The requirement in words, for the card and the tile ("Reach level 10"). */
export function requirementText(req: Requirement): string {
  switch (req.kind) {
    case 'level':
      return `Reach level ${req.level}`;
    case 'stage':
      return `Clear Stage ${req.stage} in any track`;
    case 'tracks':
      return req.count === 1 ? 'Finish a whole track (clear its Stage 3)' : `Finish ${req.count} whole tracks`;
    case 'boss':
      return req.rank === 'S' ? 'Beat any boss with rank S' : `Beat any boss with rank ${req.rank} or better`;
  }
}

/** One catalogue entry, whichever character it belongs to. Portrait items (scene, frame) belong to both: 'any'. */
export interface ShopItem {
  id: string;
  character: Character | 'any';
  slot: Slot | PortraitSlot | ShadowSlot;
  name: string;
  description: string;
  tier: Tier;
  /** Ink Drops, or null for items that are earned (an achievement or a set reward). */
  price: number | null;
  /** A milestone needed before buying (Epic and Legendary items). */
  needs?: Requirement;
  earnedBy?: EarnedBy;
  /** The set whose completion gives this item. */
  rewardOf?: InkSet;
  /** Inkling: the set this item is a piece of. */
  set?: InkSet;
  /** Shadow only: the piece it only shows with. */
  requires?: string;
}

export function shopItem(id: string): ShopItem | undefined {
  const i = itemById(id);
  if (i) {
    const u = i.unlock;
    return {
      id: i.id,
      character: isPortraitSlot(i.slot) ? 'any' : 'inkling',
      slot: i.slot,
      name: i.name,
      description: i.description,
      tier: i.tier,
      price: u.kind === 'shop' ? u.price : null,
      ...(u.kind === 'shop' && u.needs ? { needs: u.needs } : {}),
      ...(u.kind === 'achievement' ? { earnedBy: u.achievement } : {}),
      ...(u.kind === 'set' ? { rewardOf: u.set } : {}),
      ...(i.set ? { set: i.set } : {}),
    };
  }
  const s = shadowItem(id);
  return s && { id: s.id, character: 'shadow', slot: s.slot, name: s.name, description: s.description, tier: s.tier, price: s.price, requires: s.requires };
}

/** Every item of both catalogues, as shop items. */
export const ALL_ITEMS: readonly ShopItem[] = [...CATALOG.map((i) => shopItem(i.id)!), ...SHADOW_CATALOG.map((i) => shopItem(i.id)!)];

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

/** A set is complete when every piece is owned (and every piece and the reward exist in the catalogue). */
export function setComplete(set: InkSet, owned: ReadonlySet<string>): boolean {
  const info = INK_SET_INFO[set];
  return !!itemById(info.reward) && info.pieces.every((id) => !!itemById(id) && owned.has(id));
}

/**
 * Items earned and not recorded yet: achievement items whose achievement is among `unlocked`, and the reward of every
 * complete set (`owned` = bought and earned items).
 */
export function newlyEarned(unlocked: ReadonlySet<string>, earned: readonly string[], owned: ReadonlySet<string> = new Set()): string[] {
  const has = new Set([...owned, ...earned]);
  const fromAchievements = CATALOG.filter((i) => i.unlock.kind === 'achievement' && unlocked.has(i.unlock.achievement) && !has.has(i.id)).map((i) => i.id);
  const fromSets = INK_SETS.filter((s) => setComplete(s, has) && !has.has(INK_SET_INFO[s].reward)).map((s) => INK_SET_INFO[s].reward);
  return [...fromAchievements, ...fromSets];
}

/** The four armour slots a mount's set must fill. */
export const SET_PIECE_SLOTS = ['head', 'armour', 'gauntlets', 'boots'] as const;

export type BuyResult = { ok: true; purchase: Purchase } | { ok: false; reason: 'unknown' | 'not-for-sale' | 'owned' | 'needs-set' | 'locked' | 'poor' };

/** A mount is sold only to a player who owns all four pieces (head, armour, gauntlets, boots) of its set. */
export function ownsFullSet(set: ShadowSet, owned: ReadonlySet<string>): boolean {
  return SET_PIECE_SLOTS.every((slot) => SHADOW_CATALOG.some((i) => i.set === set && i.slot === slot && owned.has(i.id)));
}

/**
 * Buys an item: it must exist, be for sale, not be owned, have its milestone met (`standing`), and (Shadow's mounts)
 * have its whole set owned. `character` records who was shown when a portrait item was bought.
 */
export function buy(itemId: string, balance: number, owned: ReadonlySet<string>, now: number, standing: Standing = noStanding(), character: Character = 'inkling'): BuyResult {
  const item = shopItem(itemId);
  if (!item) return { ok: false, reason: 'unknown' };
  if (item.price === null) return { ok: false, reason: 'not-for-sale' };
  if (owned.has(itemId)) return { ok: false, reason: 'owned' };
  const set = shadowItem(itemId);
  if (set?.slot === 'mount' && set.set && !ownsFullSet(set.set, owned)) return { ok: false, reason: 'needs-set' };
  if (!meets(item.needs, standing)) return { ok: false, reason: 'locked' };
  if (balance < item.price) return { ok: false, reason: 'poor' };
  return { ok: true, purchase: { itemId, character: item.character === 'any' ? character : item.character, price: item.price, ts: now } };
}

export const slotsOf = (c: Character): readonly string[] => (c === 'inkling' ? [...SLOTS, ...PORTRAIT_SLOTS] : [...SHADOW_SLOTS, ...PORTRAIT_SLOTS]);
/** Who wears an item: its own character, or (portrait items) the given one. */
const wearer = (item: ShopItem, c: Character): Character => (item.character === 'any' ? c : item.character);

/**
 * Wears an owned item in its slot (replacing what was there). Portrait items go on `character` (default: the one in
 * use). Returns the same state when it can't be worn.
 */
export function equip(state: WardrobeState, itemId: string, owned: ReadonlySet<string>, character: Character = state.active): WardrobeState {
  const item = shopItem(itemId);
  if (!item || !owned.has(itemId)) return state;
  const who = wearer(item, character);
  if (!slotsOf(who).includes(item.slot)) return state;
  return { ...state, equipped: { ...state.equipped, [who]: { ...state.equipped[who], [item.slot]: itemId } } };
}

/** Saves what a character wears now into saved slot `index` under `name`. */
export function saveOutfit(state: WardrobeState, character: Character, index: number, name: string): WardrobeState {
  if (index < 0 || index >= SAVED_OUTFIT_SLOTS) return state;
  const saved = state.saved ?? { inkling: [], shadow: [] };
  const list = Array.from({ length: SAVED_OUTFIT_SLOTS }, (_, i) => saved[character][i] ?? null);
  const outfit = Object.fromEntries(Object.entries(state.equipped[character]).filter((e): e is [string, string] => typeof e[1] === 'string'));
  list[index] = { name: name.trim().slice(0, 24) || `Outfit ${index + 1}`, character, outfit };
  return { ...state, saved: { ...saved, [character]: list } };
}

/** Puts a saved outfit on: owned items only (an id that is unknown or no longer owned is skipped, never an error). */
export function wearSaved(state: WardrobeState, character: Character, index: number, owned: ReadonlySet<string>): WardrobeState {
  const s = state.saved?.[character]?.[index];
  if (!s) return state;
  const slots = slotsOf(character);
  const outfit = Object.fromEntries(Object.entries(s.outfit).filter(([slot, id]) => slots.includes(slot) && owned.has(id) && shopItem(id)?.slot === slot));
  return { ...state, equipped: { ...state.equipped, [character]: outfit } };
}

export function deleteSaved(state: WardrobeState, character: Character, index: number): WardrobeState {
  const list = [...(state.saved?.[character] ?? [])];
  if (!list[index]) return state;
  list[index] = null;
  return { ...state, saved: { inkling: state.saved?.inkling ?? [], shadow: state.saved?.shadow ?? [], [character]: list } };
}

/** Takes off whatever is worn in a slot; the slot shows its default again. */
export function unequip(state: WardrobeState, character: Character, slot: string): WardrobeState {
  const rest = { ...state.equipped[character] } as Record<string, string | undefined>;
  delete rest[slot];
  return { ...state, equipped: { ...state.equipped, [character]: rest } };
}

/** Reset wardrobe: nothing worn, nothing bought or earned, no saved outfits (earned items return with their achievements). */
export const clearedWardrobe = (state: WardrobeState): WardrobeState => ({
  ...state,
  earned: [],
  equipped: { inkling: {}, shadow: {} },
  saved: { inkling: [], shadow: [] },
});

/** Reset progress: the balance restarts at 0; items and outfits stay. */
export const afterProgressReset = (state: WardrobeState, now: number): WardrobeState => ({ ...state, resetAt: now });

export const ALL_ITEM_IDS: readonly string[] = ALL_ITEMS.map((i) => i.id);
