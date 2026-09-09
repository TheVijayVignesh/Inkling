// The learner's wardrobe as reactive state: which character is shown, what it wears, what is owned, and the Ink Drop
// balance. The rules are in wardrobe.ts, storage in store/db.ts. Progress feeds it XP and achievements (`feed`), so
// this module does not import the progress state (which imports it).
import { createProgressStore, type ProgressStore } from '../store/db';
import type { Outfit } from './catalog';
import type { ShadowOutfit } from './shadow/catalog';
import {
  balanceOf,
  buy,
  emptyWardrobe,
  equip,
  newlyEarned,
  ownedIds,
  shopItem,
  unequip,
  type BuyResult,
  type Character,
  type Purchase,
  type WardrobeState,
} from './wardrobe';

class Wardrobe {
  state = $state.raw<WardrobeState>(emptyWardrobe());
  purchases = $state.raw<Purchase[]>([]);
  /** Lifetime XP of all tracks, fed by the progress state. */
  totalXp = $state(0);
  loaded = $state(false);
  error = $state<string | null>(null);
  private store: ProgressStore | null = null;
  private loading: Promise<void> | null = null;
  private unlocked = new Set<string>();

  get active(): Character {
    return this.state.active;
  }
  get inklingOutfit(): Outfit {
    return this.state.equipped.inkling;
  }
  get shadowOutfit(): ShadowOutfit {
    return this.state.equipped.shadow;
  }
  /** The outfit of the character that is shown. */
  get outfit(): Outfit | ShadowOutfit {
    return this.state.equipped[this.active];
  }
  get balance(): number {
    return balanceOf(this.totalXp, this.purchases, this.state.resetAt);
  }
  get owned(): Set<string> {
    return ownedIds(this.purchases, this.state.earned);
  }

  ensure(): Promise<void> {
    this.loading ??= this.load();
    return this.loading;
  }

  private async load() {
    try {
      this.store ??= createProgressStore();
      const { state, purchases } = await this.store.wardrobe();
      this.state = state;
      this.purchases = purchases;
      this.error = null;
      await this.earn();
    } catch (e) {
      this.error = e instanceof Error ? e.message : String(e);
    } finally {
      this.loaded = true;
    }
  }

  /** The progress state calls this after every refresh: total XP and the achievements unlocked in any track. */
  feed(totalXp: number, unlockedAchievements: ReadonlySet<string>) {
    this.totalXp = totalXp;
    this.unlocked = new Set(unlockedAchievements);
    void this.ensure().then(() => this.earn());
  }

  /** Records earned items the first time their achievement is seen. */
  private async earn() {
    const fresh = newlyEarned(this.unlocked, this.state.earned);
    if (!fresh.length) return;
    await this.save({ ...this.state, earned: [...this.state.earned, ...fresh] });
  }

  private async save(next: WardrobeState) {
    this.state = next;
    this.store ??= createProgressStore();
    await this.store.saveWardrobe(next);
  }

  async setActive(character: Character) {
    await this.ensure();
    await this.save({ ...this.state, active: character });
  }

  async wear(itemId: string) {
    await this.ensure();
    await this.save(equip(this.state, itemId, this.owned));
  }

  async takeOff(character: Character, slot: string) {
    await this.ensure();
    await this.save(unequip(this.state, character, slot));
  }

  /** Buys (never wears) an item; the card then offers Wear. */
  async buy(itemId: string): Promise<BuyResult> {
    await this.ensure();
    const result = buy(itemId, this.balance, this.owned, Date.now());
    if (!result.ok) return result;
    this.store ??= createProgressStore();
    const stored = await this.store.recordPurchase(result.purchase, this.state);
    this.purchases = [...this.purchases, stored];
    return result;
  }

  /** Reset wardrobe: everything off and unowned; earned items return from the achievements. */
  async reset() {
    await this.ensure();
    this.store ??= createProgressStore();
    this.state = await this.store.resetWardrobe();
    this.purchases = [];
    await this.earn();
  }

  itemName(id: string) {
    return shopItem(id)?.name ?? id;
  }
}

export const wardrobe = new Wardrobe();
