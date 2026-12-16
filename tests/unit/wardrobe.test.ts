// The Ink Drop shop: balance, buying, equipping, earned items, resets and the cloud rule.
import { describe, expect, it } from 'vitest';
import {
  shopItem,
  afterProgressReset,
  balanceOf,
  buy,
  clearedWardrobe,
  emptyWardrobe,
  equip,
  inkDropsEarned,
  newlyEarned,
  ownedIds,
  unequip,
  type Purchase,
} from '../../src/lib/avatar/wardrobe';
import { onCloud } from '../../src/lib/avatar/shadow/poses';
import { createProgressStore, openProgressDB } from '../../src/lib/store/db';

const p = (itemId: string, price: number, ts: number, character: 'inkling' | 'shadow' = 'inkling'): Purchase => ({ itemId, character, price, ts });
let n = 0;
const freshStore = () => createProgressStore(openProgressDB(`test-wardrobe-${++n}-${Math.random()}`));

describe('balance', () => {
  it('is 1 Ink Drop per 10 XP, rounded down', () => {
    expect(inkDropsEarned(0)).toBe(0);
    expect(inkDropsEarned(9)).toBe(0);
    expect(inkDropsEarned(10)).toBe(1);
    expect(inkDropsEarned(129)).toBe(12);
  });
  it('counts XP from all tracks once the app sums them, and subtracts purchases', () => {
    const total = 1200 + 800 + 95; // JavaScript + Svelte + SQL
    expect(balanceOf(total, [], 0)).toBe(209);
    expect(balanceOf(total, [p('hat-newsboy', 35, 5), p('sword', 50, 6, 'shadow')], 0)).toBe(124);
  });
  it('restarts after a progress reset: only later purchases are charged', () => {
    const bought = [p('hat-newsboy', 35, 100)];
    expect(balanceOf(500, bought, 200)).toBe(50);
    expect(balanceOf(500, [...bought, p('eyes-monocle', 35, 300)], 200)).toBe(15);
  });
  it('is never below 0', () => {
    expect(balanceOf(100, [p('sword', 50, 1), p('staff', 60, 2)], 0)).toBe(0);
    expect(balanceOf(-5, [], 0)).toBe(0);
  });
});

describe('buying', () => {
  const none = new Set<string>();
  it('succeeds with enough Ink Drops and records the price and character', () => {
    const r = buy('hat-propeller', 105, none, 42);
    expect(r).toEqual({ ok: true, purchase: { itemId: 'hat-propeller', character: 'inkling', price: 105, ts: 42 } });
    expect(buy('sword', 50, none, 1)).toMatchObject({ ok: true, purchase: { character: 'shadow', price: 45 } });
  });
  it('fails when short, when owned, for earned items and for unknown ids', () => {
    expect(buy('hat-propeller', 104, none, 1)).toEqual({ ok: false, reason: 'poor' });
    expect(buy('hat-propeller', 199, new Set(['hat-propeller']), 1)).toEqual({ ok: false, reason: 'owned' });
    expect(buy('hat-crown', 999, none, 1)).toEqual({ ok: false, reason: 'not-for-sale' });
    expect(buy('nope', 999, none, 1)).toEqual({ ok: false, reason: 'unknown' });
  });
});

describe('equipping', () => {
  const owned = new Set(['hat-newsboy', 'hat-propeller', 'sword', 'dragon-helm']);
  it('wears an owned item, one per slot, and takes it off', () => {
    let s = equip(emptyWardrobe(), 'hat-newsboy', owned);
    expect(s.equipped.inkling).toEqual({ hat: 'hat-newsboy' });
    s = equip(s, 'hat-propeller', owned);
    expect(s.equipped.inkling).toEqual({ hat: 'hat-propeller' });
    s = equip(s, 'sword', owned);
    expect(s.equipped.shadow).toEqual({ weapon: 'sword' });
    s = unequip(s, 'inkling', 'hat');
    expect(s.equipped.inkling).toEqual({});
    expect(s.equipped.shadow).toEqual({ weapon: 'sword' });
  });
  it('ignores items that are not owned', () => {
    const s = emptyWardrobe();
    expect(equip(s, 'hat-crown', owned)).toBe(s);
    expect(equip(s, 'daggers', owned)).toBe(s);
  });
});

describe('earned items', () => {
  it('are owned once their achievement is seen, in any track, and stay when it is gone', () => {
    const earned = newlyEarned(new Set(['first-correct', 'stage-1-cleared', 'first-mastered']), []);
    expect(earned.sort()).toEqual(['held-quill', 'hat-crown'].sort());
    expect(newlyEarned(new Set(['stage-1-cleared']), ['hat-crown'])).toEqual([]);
    // After a progress reset no achievement is unlocked, but the recorded items stay owned.
    const after = afterProgressReset({ ...emptyWardrobe(), earned }, 1000);
    expect(after.earned).toEqual(earned);
    expect(ownedIds([], after.earned).has('hat-crown')).toBe(true);
    expect(newlyEarned(new Set(['streak-7']), [])).toEqual(['neck-scarf']);
  });
});

describe('resets', () => {
  it('Reset progress keeps items and outfits and zeroes the balance; Reset wardrobe clears them', async () => {
    const store = freshStore();
    const own = new Set<string>();
    const first = buy('hat-newsboy', 400, own, 10);
    if (!first.ok) throw new Error('buy failed');
    let state = equip({ ...emptyWardrobe(), earned: ['hat-crown'] }, 'hat-newsboy', new Set(['hat-newsboy']));
    await store.recordPurchase(first.purchase, state);

    await store.resetProgress();
    let w = await store.wardrobe();
    expect(w.state.resetAt).toBeGreaterThan(0);
    expect(w.state.equipped.inkling).toEqual({ hat: 'hat-newsboy' });
    expect(w.state.earned).toEqual(['hat-crown']);
    expect(w.purchases.map((x) => x.itemId)).toEqual(['hat-newsboy']);
    expect(balanceOf(0, w.purchases, w.state.resetAt)).toBe(0);

    state = await store.resetWardrobe();
    w = await store.wardrobe();
    expect(w.purchases).toEqual([]);
    expect(state).toEqual({ ...clearedWardrobe(w.state) });
    expect(w.state.saved).toEqual({ inkling: [], shadow: [] });
    expect(w.state.equipped).toEqual({ inkling: {}, shadow: {} });
    expect(w.state.earned).toEqual([]);
    await store.close();
  });
  it('persists the active character', async () => {
    const store = freshStore();
    await store.saveWardrobe({ ...emptyWardrobe(), active: 'shadow' });
    expect((await store.wardrobe()).state.active).toBe('shadow');
    await store.close();
  });
});

describe('Somersault', () => {
  it('can be bought once the Heavenbreaker set is owned, and only shows with the Wukong armour', () => {
    expect(buy('wukong-cloud', 365, new Set(), 1)).toEqual({ ok: false, reason: 'needs-set' });
    expect(buy('wukong-cloud', 365, new Set(['wukong-helm', 'wukong-armour', 'wukong-gauntlets']), 1)).toEqual({ ok: false, reason: 'needs-set' });
    expect(buy('wukong-cloud', 365, new Set(['wukong-helm', 'wukong-armour', 'wukong-gauntlets', 'wukong-boots']), 1).ok).toBe(true);
    expect(buy('wukong-cloud', 365, new Set(['dragon-helm', 'dragon-armour', 'dragon-gauntlets', 'dragon-boots']), 1)).toEqual({ ok: false, reason: 'needs-set' });
    const owned = new Set(['wukong-cloud', 'wukong-armour', 'dragon-armour']);
    const s = equip(emptyWardrobe(), 'wukong-cloud', owned);
    expect(s.equipped.shadow).toEqual({ mount: 'wukong-cloud' });
    expect(onCloud(s.equipped.shadow)).toBe(false);
    expect(onCloud(equip(s, 'dragon-armour', owned).equipped.shadow)).toBe(false);
    expect(onCloud(equip(s, 'wukong-armour', owned).equipped.shadow)).toBe(true);
  });
  it('a recolour follows the same rules: the whole set to buy, the armour to ride', () => {
    const set = new Set(['wukong-helm', 'wukong-armour', 'wukong-gauntlets', 'wukong-boots']);
    expect(buy('wukong-cloud-storm', 999, new Set(), 1)).toEqual({ ok: false, reason: 'needs-set' });
    expect(buy('wukong-cloud-storm', 999, set, 1).ok).toBe(true);
    const owned = new Set([...set, 'wukong-cloud-storm']);
    const s = equip(equip(emptyWardrobe(), 'wukong-armour', owned, 'shadow'), 'wukong-cloud-storm', owned, 'shadow');
    expect(onCloud(s.equipped.shadow)).toBe(true);
  });
  it('Shadow-only scenes and frames are worn by Shadow alone', () => {
    const owned = new Set(['scene-bamboo', 'frame-iron']);
    expect(shopItem('scene-bamboo')?.character).toBe('shadow');
    expect(equip(emptyWardrobe(), 'scene-bamboo', owned, 'inkling').equipped.inkling).toEqual({});
    expect(equip(emptyWardrobe(), 'frame-iron', owned, 'shadow').equipped.shadow).toEqual({ frame: 'frame-iron' });
  });
});

describe('boss attack timing', () => {
  it('the blow lands inside every weapon’s attack', async () => {
    const { attackMs, strikeMs } = await import('../../src/lib/avatar/shadow/strike');
    for (const weapon of [undefined, 'sword', 'daggers', 'staff', 'hammer', 'halberd', 'scythe']) {
      const o = { weapon };
      expect(strikeMs(o)).toBeGreaterThan(0);
      expect(strikeMs(o)).toBeLessThan(attackMs(o));
    }
  });
});
