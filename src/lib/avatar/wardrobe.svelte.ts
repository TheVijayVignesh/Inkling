// The learner's wardrobe as reactive state: which character is shown, what it wears, what is owned, and the Ink Drop
// balance. The rules are in wardrobe.ts, storage in store/db.ts. Progress feeds it XP and achievements (`feed`), so
// this module does not import the progress state (which imports it).
import { createProgressStore, type ProgressStore } from '../store/db';
import type { Outfit } from './catalog';
import type { ShadowOutfit } from './shadow/catalog';
import {
  balanceOf,
  buy,
  deleteSaved,
  emptyWardrobe,
  equip,
  newlyEarned,
  noStanding,
  ownedIds,
  saveOutfit,
  shopItem,
  unequip,
  wearSaved,
  type BuyResult,
  type Character,
  type Purchase,
  type Standing,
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
  /** Milestones read from progress (level, achievements, tracks finished, best boss rank): gates only. */
  standing = $state.raw<Standing>(noStanding());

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

  /**
   * The progress state calls this after every refresh: total XP and where the learner stands (achievements unlocked
   * in any track, overall level, tracks finished, best boss rank).
   */
  feed(totalXp: number, standing: Standing) {
    this.totalXp = totalXp;
    this.standing = standing;
    void this.ensure().then(() => this.earn());
  }

  /** Records earned items (achievement items, set rewards) the first time they are earned. */
  private async earn() {
    const fresh = newlyEarned(this.standing.achievements, this.state.earned, this.owned);
    if (!fresh.length) return;
    this.lastEarned = fresh;
    await this.save({ ...this.state, earned: [...this.state.earned, ...fresh] });
  }
  /** The items earned by the latest set completion or achievement (the page announces them). */
  lastEarned = $state.raw<string[]>([]);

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

  async saveOutfit(index: number, name: string) {
    await this.ensure();
    await this.save(saveOutfit(this.state, this.active, index, name));
  }

  async wearOutfit(index: number) {
    await this.ensure();
    await this.save(wearSaved(this.state, this.active, index, this.owned));
  }

  async deleteOutfit(index: number) {
    await this.ensure();
    await this.save(deleteSaved(this.state, this.active, index));
  }

  async takeOff(character: Character, slot: string) {
    await this.ensure();
    await this.save(unequip(this.state, character, slot));
  }

  /** Buys (never wears) an item; the card then offers Wear. */
  async buy(itemId: string): Promise<BuyResult> {
    await this.ensure();
    const result = buy(itemId, this.balance, this.owned, Date.now(), this.standing, this.active);
    if (!result.ok) return result;
    this.store ??= createProgressStore();
    const stored = await this.store.recordPurchase(result.purchase, this.state);
    this.purchases = [...this.purchases, stored];
    await this.earn(); // the last piece of a set brings its reward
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
