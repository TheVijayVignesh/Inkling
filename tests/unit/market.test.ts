// The Market's economy: tiers and price bands, milestone gates, set rewards, saved outfits, and migration of data
// written before the Market (old prices, unknown ids, a wardrobe state without saved outfits).
import { describe, expect, it } from 'vitest';
import { CATALOG, INK_SETS, INK_SET_INFO, TIER_PRICES, itemById } from '../../src/lib/avatar/catalog';
import { SHADOW_CATALOG } from '../../src/lib/avatar/shadow/catalog';
import { BODY_COLOURS, FACES, PATTERNS } from '../../src/lib/avatar/art/looks';
import { COMPANIONS } from '../../src/lib/avatar/art/companions';
import { FRAMES, SCENES } from '../../src/lib/avatar/art/portrait';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import {
  ALL_ITEMS,
  balanceOf,
  buy,
  emptyWardrobe,
  equip,
  meets,
  newlyEarned,
  noStanding,
  ownedIds,
  requirementText,
  saveOutfit,
  setComplete,
  shopItem,
  wearSaved,
  type Purchase,
  type Standing,
} from '../../src/lib/avatar/wardrobe';
import { createProgressStore, openProgressDB } from '../../src/lib/store/db';

const st = (o: Partial<Standing> = {}): Standing => ({ ...noStanding(), ...o });
let n = 0;
const freshStore = () => createProgressStore(openProgressDB(`test-market-${++n}-${Math.random()}`));

describe('art coverage', () => {
  it('draws every look, companion, scene and frame in the catalogue (and nothing unlisted)', () => {
    const drawn: Record<string, readonly string[]> = {
      body: Object.keys(BODY_COLOURS),
      pattern: PATTERNS,
      face: FACES,
      companion: COMPANIONS,
      scene: SCENES,
      frame: FRAMES,
    };
    const src: Record<string, string> = {
      pattern: readFileSync('src/lib/avatar/art/Pattern.svelte', 'utf8'),
      face: readFileSync('src/lib/avatar/art/Character.svelte', 'utf8'),
      companion: readFileSync('src/lib/avatar/art/companions/Companion.svelte', 'utf8'),
      scene: readFileSync('src/lib/avatar/art/portrait/Scene.svelte', 'utf8'),
      frame: readFileSync('src/lib/avatar/art/portrait/Frame.svelte', 'utf8'),
    };
    for (const [slot, ids] of Object.entries(drawn)) {
      expect(CATALOG.filter((i) => i.slot === slot).map((i) => i.id).sort(), slot).toEqual([...ids].sort());
      if (src[slot]) for (const id of ids) expect(src[slot].includes(`'${id}'`), id).toBe(true);
    }
  });
});

describe('tiers and prices', () => {
  it('every sold item is priced inside its tier band', () => {
    for (const i of ALL_ITEMS.filter((i) => i.price !== null)) {
      const [lo, hi] = TIER_PRICES[i.tier];
      expect(i.price, i.id).toBeGreaterThanOrEqual(lo);
      expect(i.price, i.id).toBeLessThanOrEqual(hi);
    }
  });
  it('Inkling’s Epic and Legendary items need a milestone; lower tiers never do', () => {
    for (const i of CATALOG) {
      if (i.unlock.kind !== 'shop') continue;
      const top = i.tier === 'epic' || i.tier === 'legendary';
      expect(!!i.unlock.needs, i.id).toBe(top);
    }
  });
  it('Shadow’s Epic items are the mounts, gated by their whole set', () => {
    for (const i of SHADOW_CATALOG.filter((i) => i.tier === 'epic')) expect(i.slot).toBe('mount');
  });
});

describe('economy targets (docs/DECISIONS.md "The Market", eight-track repricing)', () => {
  // A finished track pays ~1,500 Ink Drops (first-try ceiling 1,270-1,630 over the eight published packs).
  const TRACK = 1500;
  const sold = ALL_ITEMS.filter((i) => i.price !== null);
  const total = sold.reduce((a, i) => a + i.price!, 0);
  /** What the published curriculum pays: every question solved first try, then reviewed once (Ink Drops). */
  const curriculum = () => {
    let xp = 0;
    for (const t of readdirSync('public/content')) {
      if (!existsSync(`public/content/${t}/pack.json`)) continue;
      const pack = JSON.parse(readFileSync(`public/content/${t}/pack.json`, 'utf8')) as { questions: { difficulty: number }[] };
      for (const q of pack.questions) xp += Math.floor(10 * q.difficulty * 1.5) + 10 * q.difficulty;
    }
    return Math.floor(xp / 10);
  };
  it('the whole catalogue costs about what the full eight-track curriculum pays with a review each, not one track', () => {
    expect(total).toBe(21005);
    expect(total / TRACK).toBeGreaterThan(12);
    // Six tracks paid ~15,000 this way against a 15,900 catalogue (1.06); eight pay ~19,800. Keep that ratio within
    // reason; a big change in the curriculum should make someone look at the prices again.
    const ratio = total / curriculum();
    expect(ratio).toBeGreaterThan(0.95);
    expect(ratio).toBeLessThan(1.2);
  });
  it('keeps the six-track ladder’s shape: every band ×1.14, rounded to 5', () => {
    const SIX: Record<string, [number, number]> = { common: [25, 45], uncommon: [60, 110], rare: [140, 260], epic: [300, 450], legendary: [600, 900] };
    for (const [tier, [lo, hi]] of Object.entries(SIX)) {
      const r5 = (x: number) => 5 * Math.round((x * 1.14) / 5);
      expect(TIER_PRICES[tier as keyof typeof TIER_PRICES]).toEqual([r5(lo), r5(hi)]);
    }
  });
  it('one finished track buys a quarter to a third of the items (cheapest first, ungated)', () => {
    let left = TRACK;
    let n = 0;
    for (const i of sold.filter((i) => !i.needs && i.slot !== 'mount').sort((a, b) => a.price! - b.price!))
      if (i.price! <= left) (left -= i.price!), n++;
    expect(n / ALL_ITEMS.length).toBeGreaterThanOrEqual(0.25);
    expect(n / ALL_ITEMS.length).toBeLessThanOrEqual(0.36);
  });
  it('the first purchase fits one session (~60 Ink Drops), with several choices', () => {
    expect(sold.filter((i) => i.price! <= 50 && !i.needs).length).toBeGreaterThanOrEqual(25);
  });
  it('prices the new Shadow items like their neighbours', () => {
    const price = (id: string) => shopItem(id)!.price!;
    // Mount recolours: Rare, below the mount they recolour.
    for (const v of SHADOW_CATALOG.filter((i) => i.variantOf)) expect(v.price, v.id).toBeLessThan(price(v.variantOf!));
    // Shadow-only scenes and frames: inside the price range of the shared ones of the same tier.
    for (const v of SHADOW_CATALOG.filter((i) => i.slot === 'scene' || i.slot === 'frame')) {
      const same = CATALOG.filter((i) => i.slot === v.slot && i.tier === v.tier && i.unlock.kind === 'shop').map((i) => price(i.id));
      expect(same.length, v.id).toBeGreaterThan(0);
      expect(v.price, v.id).toBeGreaterThanOrEqual(Math.min(...same));
      expect(v.price, v.id).toBeLessThanOrEqual(Math.max(...same));
    }
  });
  it('catalogue size: 95 Inkling items (18 in v1) and 38 Shadow items', () => {
    expect(CATALOG).toHaveLength(95);
    expect(SHADOW_CATALOG).toHaveLength(38);
  });
});

describe('milestone gates', () => {
  it('reads level, stage clears, finished tracks and boss rank', () => {
    expect(meets(undefined, st())).toBe(true);
    expect(meets({ kind: 'level', level: 10 }, st({ level: 9 }))).toBe(false);
    expect(meets({ kind: 'level', level: 10 }, st({ level: 10 }))).toBe(true);
    expect(meets({ kind: 'stage', stage: 2 }, st({ achievements: new Set(['stage-1-cleared']) }))).toBe(false);
    expect(meets({ kind: 'stage', stage: 2 }, st({ achievements: new Set(['stage-2-cleared']) }))).toBe(true);
    expect(meets({ kind: 'tracks', count: 2 }, st({ tracksFinished: 1 }))).toBe(false);
    expect(meets({ kind: 'tracks', count: 2 }, st({ tracksFinished: 2 }))).toBe(true);
    expect(meets({ kind: 'boss', rank: 'B' }, st({ bestRank: 'C' }))).toBe(false);
    expect(meets({ kind: 'boss', rank: 'B' }, st({ bestRank: 'A' }))).toBe(true);
    expect(meets({ kind: 'boss', rank: 'S' }, st({ bestRank: 'A' }))).toBe(false);
    expect(meets({ kind: 'boss', rank: 'S' }, st({ bestRank: null }))).toBe(false);
  });
  it('volume gates scale with the eight-track curriculum; quality and single-track gates do not', () => {
    const needs = CATALOG.flatMap((i) => (i.unlock.kind === 'shop' && i.unlock.needs ? [i.unlock.needs] : []));
    const levels = needs.flatMap((n) => (n.kind === 'level' ? [n.level] : []));
    const tracks = needs.flatMap((n) => (n.kind === 'tracks' ? [n.count] : []));
    // Level gates: the XP behind level 10 and 20 times the curriculum's growth (×1.315), to the nearest level.
    expect([...new Set(levels)].sort((a, b) => a - b)).toEqual([11, 23]);
    expect([...new Set(tracks)].sort()).toEqual([1, 3]);
    expect(needs.some((n) => n.kind === 'stage' && n.stage === 2)).toBe(true);
    expect(needs.some((n) => n.kind === 'boss' && n.rank === 'B')).toBe(true);
    expect(needs.some((n) => n.kind === 'boss' && n.rank === 'S')).toBe(true);
  });
  it('says what to do in words', () => {
    expect(requirementText({ kind: 'level', level: 20 })).toBe('Reach level 20');
    expect(requirementText({ kind: 'boss', rank: 'S' })).toBe('Beat any boss with rank S');
    expect(requirementText({ kind: 'tracks', count: 1 })).toMatch(/Finish a whole track/);
  });
  it('a gated item cannot be bought until its milestone is met, whatever the balance', () => {
    const gated = CATALOG.find((i) => i.unlock.kind === 'shop' && i.unlock.needs);
    if (!gated || gated.unlock.kind !== 'shop' || !gated.unlock.needs) return; // none in this catalogue yet
    expect(buy(gated.id, 99999, new Set(), 1, st())).toEqual({ ok: false, reason: 'locked' });
    const ok = st({ level: 99, tracksFinished: 9, bestRank: 'S', achievements: new Set(['stage-2-cleared', 'stage-3-cleared']) });
    expect(buy(gated.id, 99999, new Set(), 1, ok).ok).toBe(true);
  });
});

describe('set rewards', () => {
  it('every set names existing-or-planned pieces and a reward that is not for sale', () => {
    for (const s of INK_SETS) {
      const info = INK_SET_INFO[s];
      expect(info.pieces.length).toBeGreaterThanOrEqual(3);
      const r = itemById(info.reward);
      if (r) expect(r.unlock).toEqual({ kind: 'set', set: s });
      for (const id of info.pieces) if (itemById(id)) expect(itemById(id)!.set).toBe(s);
    }
  });
  it('the reward is earned once every piece is owned, and only then', () => {
    for (const s of INK_SETS) {
      const info = INK_SET_INFO[s];
      if (!info.pieces.every((id) => itemById(id)) || !itemById(info.reward)) continue;
      const most = new Set(info.pieces.slice(0, -1));
      expect(setComplete(s, most)).toBe(false);
      expect(newlyEarned(new Set(), [], most)).not.toContain(info.reward);
      const all = new Set(info.pieces);
      expect(newlyEarned(new Set(), [], all)).toContain(info.reward);
      expect(newlyEarned(new Set(), [info.reward], all)).not.toContain(info.reward);
      expect(buy(info.reward, 99999, new Set(), 1)).toEqual({ ok: false, reason: 'not-for-sale' });
    }
  });
});

describe('portrait items and saved outfits', () => {
  it('saves what is worn and puts it back, skipping ids no longer owned or unknown', () => {
    const owned = new Set(['hat-newsboy', 'eyes-monocle']);
    let s = equip(equip(emptyWardrobe(), 'hat-newsboy', owned), 'eyes-monocle', owned);
    s = saveOutfit(s, 'inkling', 0, '  Reader  ');
    expect(s.saved!.inkling[0]).toEqual({ name: 'Reader', character: 'inkling', outfit: { hat: 'hat-newsboy', eyes: 'eyes-monocle' } });
    const bare = { ...s, equipped: { inkling: {}, shadow: {} } };
    expect(wearSaved(bare, 'inkling', 0, owned).equipped.inkling).toEqual({ hat: 'hat-newsboy', eyes: 'eyes-monocle' });
    const tampered = { ...bare, saved: { inkling: [{ name: 'x', character: 'inkling' as const, outfit: { hat: 'hat-gone', eyes: 'eyes-monocle' } }], shadow: [] } };
    expect(wearSaved(tampered, 'inkling', 0, owned).equipped.inkling).toEqual({ eyes: 'eyes-monocle' });
    expect(wearSaved(bare, 'inkling', 0, new Set(['hat-newsboy'])).equipped.inkling).toEqual({ hat: 'hat-newsboy' });
    expect(saveOutfit(s, 'inkling', 5, 'nope')).toBe(s);
  });
  it('portrait items are worn by the character in use', () => {
    const scene = CATALOG.find((i) => i.slot === 'scene' && i.unlock.kind === 'shop');
    if (!scene) return;
    expect(shopItem(scene.id)!.character).toBe('any');
    const owned = new Set([scene.id]);
    expect(equip({ ...emptyWardrobe(), active: 'shadow' }, scene.id, owned).equipped.shadow).toEqual({ scene: scene.id });
    expect(equip(emptyWardrobe(), scene.id, owned).equipped.inkling).toEqual({ scene: scene.id });
  });
});

describe('migration of data from before the Market', () => {
  const old: Purchase[] = [
    { itemId: 'hat-propeller', character: 'inkling', price: 55, ts: 10 }, // v1 price, now 90
    { itemId: 'sword', character: 'shadow', price: 50, ts: 11 }, // v1 price, now 40
    { itemId: 'item-from-the-future', character: 'inkling', price: 30, ts: 12 },
  ];
  it('keeps old items owned at the price that was paid; the balance never goes negative', () => {
    expect(ownedIds(old, []).has('hat-propeller')).toBe(true);
    expect(balanceOf(1350, old, 0)).toBe(135 - 55 - 50 - 30);
    expect(balanceOf(0, old, 0)).toBe(0);
    expect(buy('hat-propeller', 999, ownedIds(old, []), 1)).toEqual({ ok: false, reason: 'owned' });
  });
  it('loads an old wardrobe state (no saved outfits, unknown ids worn) without a wipe', async () => {
    const store = freshStore();
    await store.saveWardrobe({ active: 'inkling', earned: ['hat-crown', 'mystery'], equipped: { inkling: { hat: 'hat-propeller', eyes: 'eyes-unknown' }, shadow: {} }, resetAt: 0 });
    for (const p of old) await store.recordPurchase(p, (await store.wardrobe()).state);
    const w = await store.wardrobe();
    expect(w.state.earned).toEqual(['hat-crown', 'mystery']);
    expect(w.state.equipped.inkling).toEqual({ hat: 'hat-propeller', eyes: 'eyes-unknown' });
    expect(w.purchases.map((p) => p.itemId)).toEqual(['hat-propeller', 'sword', 'item-from-the-future']);
    expect(shopItem('eyes-unknown')).toBeUndefined();
    // Saving an outfit on old data works and keeps the unknown ids where they are.
    const next = saveOutfit(w.state, 'inkling', 1, 'Old look');
    expect(next.saved!.inkling[1]!.outfit).toEqual({ hat: 'hat-propeller', eyes: 'eyes-unknown' });
    await store.close();
  });
});
