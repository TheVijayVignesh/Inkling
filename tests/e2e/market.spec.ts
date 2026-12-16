// The Market (docs/DECISIONS.md "The Market"): browse by category and filter, try on before buying, buy with clear
// feedback, wear, can't afford, locked by a milestone, set rewards, saved outfits, and data from before the Market.
import { expect, test, type Page } from '@playwright/test';
import { seedDrops, seedLegacyWardrobe, seedSolved } from './seed';
import { lowContrast } from './contrast';

test.use({ viewport: { width: 1280, height: 860 } });

const WARDROBE = '/#/wardrobe';
const earn = (page: Page) => seedSolved(page, (q) => q.stage <= 3); // ~990 XP: ~99 Ink Drops, Stage 1 cleared
const balance = async (page: Page) => Number((await page.getByTestId('wardrobe-balance').locator('strong').innerText()).trim());
const tile = (page: Page, id: string) => page.getByTestId(`item-${id}`);
const preview = (page: Page) => page.getByTestId('wardrobe-preview');
const out = (name: string) => `test-results/market-${test.info().project.name}-${name}`;

test('browse: categories and filters narrow the Market, and say why an item is locked', async ({ page }) => {
  await earn(page);
  await page.goto('/#/market'); // the alias opens the same page
  await expect(page.getByTestId('wardrobe')).toBeVisible();
  await expect(page.getByTestId('owned-count')).toContainText('of 95 Inkling items owned');

  await page.getByTestId('cat-companion').click();
  await expect(page.getByTestId('cat-companion')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('[data-testid^="section-"]')).toHaveCount(1);
  await expect(tile(page, 'companion-kitten')).toBeVisible();
  await expect(tile(page, 'hat-newsboy')).toHaveCount(0);

  // Locked: a Legendary companion needs an S rank; a set reward needs its set. The reason is on the tile.
  await page.getByTestId('filter-locked').click();
  await expect(tile(page, 'companion-dragonling')).toHaveAttribute('data-state', 'locked');
  await expect(tile(page, 'companion-dragonling')).toContainText('Beat any boss with rank S');
  await expect(tile(page, 'companion-parrot')).toContainText('Own every piece of Bug Buccaneer');
  await expect(tile(page, 'companion-kitten')).toHaveCount(0);

  // Can buy now: everything shown is affordable; Owned: the earned crown and quill.
  // The fixture pack clears Stage 3 (a finished track), so Gold ink is unlocked but still too dear.
  await page.getByTestId('cat-all').click();
  await page.getByTestId('filter-all').click();
  await expect(tile(page, 'body-gold')).toHaveAttribute('data-state', 'short');
  await page.getByTestId('filter-affordable').click();
  const drops = await balance(page);
  for (const t of await page.locator('button.tile').all()) await expect(t).toHaveAttribute('data-state', 'buyable');
  await expect(tile(page, 'hat-party')).toBeVisible();
  expect(drops).toBeLessThan(150);
  await expect(tile(page, 'hat-tophat')).toHaveCount(0); // 150
  await page.getByTestId('filter-owned').click();
  await expect(tile(page, 'hat-crown')).toBeVisible();
  await expect(tile(page, 'held-quill')).toBeVisible();
  await expect(page.locator('button.tile')).toHaveCount(2);

  // Sorting by price puts the cheapest first.
  await page.getByTestId('filter-all').click();
  await page.getByTestId('cat-hat').click();
  await page.getByTestId('sort').selectOption('price-up');
  await expect(page.locator('button.tile').first()).toHaveAttribute('data-testid', 'item-hat-party');
  await page.getByTestId('sort').selectOption('price-down');
  await expect(page.locator('button.tile').first()).toHaveAttribute('data-testid', 'item-hat-laurel');
  await page.screenshot({ path: out('browse.png') });
});

test('try on, buy (with feedback and focus), wear; cannot afford; locked by a milestone', async ({ page }) => {
  await earn(page);
  await page.goto(WARDROBE);
  const start = await balance(page);
  const svg = preview(page).locator('svg.mascot');

  // Try on an ink colour: the preview changes, nothing is bought.
  await tile(page, 'body-crimson').click();
  await expect(page.getByTestId('card-tier')).toHaveText('Uncommon');
  await page.getByTestId('card-try').click();
  await expect(page.getByTestId('item-card')).toBeHidden();
  await expect(svg).toHaveAttribute('data-outfit', 'body-crimson');
  await expect(page.getByTestId('trying')).toContainText('Crimson ink');
  await expect(page.getByTestId('trying')).toContainText('cost 90 Ink Drops');
  expect(await balance(page)).toBe(start);

  // Buy it: Bought! feedback, the balance drops, focus lands on Wear.
  await tile(page, 'body-crimson').click();
  await page.getByTestId('card-buy').click();
  await page.getByTestId('card-confirm').click();
  await expect(page.getByTestId('bought')).toContainText(`Bought! Crimson ink is yours. ${start - 90} Ink Drops left.`);
  await expect(page.getByTestId('card-wear')).toBeFocused();
  await expect(page.getByTestId('toasts')).toContainText('Bought Crimson ink!');
  await page.keyboard.press('Enter');
  await expect(page.getByTestId('card-state')).toContainText('Equipped');
  await page.getByTestId('card-close').click();
  await expect(svg).toHaveAttribute('data-outfit', 'body-crimson');
  await expect(page.getByTestId('wearing').locator('[data-slot="body"]')).toContainText('Crimson ink');
  expect(await balance(page)).toBe(start - 90);

  // Cannot afford: Buy is disabled and the shortfall is shown.
  await tile(page, 'scene-circuit').click();
  await expect(page.getByTestId('card-state')).toContainText(`Need ${230 - (start - 90)} more`);
  await expect(page.getByTestId('card-buy')).toBeDisabled();
  await page.getByTestId('card-close').click();

  // Locked by a milestone: no Buy button, the requirement in words, Try still works.
  await seedDrops(page, 2000);
  await page.goto(WARDROBE);
  await tile(page, 'pattern-galaxy').click();
  await expect(page.getByTestId('card-state')).toContainText('Locked');
  await expect(page.getByTestId('card-lock')).toContainText('Locked: Reach level 23. You can still try it on.');
  await expect(page.getByTestId('card-buy')).toHaveCount(0);
  await page.getByTestId('card-try').click();
  await expect(svg).toHaveAttribute('data-outfit', /pattern-galaxy/);
  await page.screenshot({ path: out('locked-try.png') });

  // Kept after a reload.
  await page.reload();
  await expect(tile(page, 'body-crimson')).toHaveAttribute('data-state', 'equipped');
});

test('a whole set gives its reward free; scenes and frames go on either character', async ({ page }) => {
  await earn(page);
  await seedDrops(page, 300);
  await page.goto(WARDROBE);
  await page.getByTestId('cat-sets').click();
  await expect(page.getByTestId('setprog-set-newsroom')).toHaveText('0 of 3 pieces owned');
  await page.getByTestId('tryset-newsroom').click();
  await expect(preview(page).locator('[data-scene="scene-newsroom"]').first()).toBeVisible();
  await expect(preview(page).locator('[data-frame="frame-newsprint"]').first()).toBeVisible(); // the reward is tried too
  await page.getByTestId('stop-trying').click();

  for (const id of ['hat-newsboy', 'held-pencil']) {
    await tile(page, id).click();
    await page.getByTestId('card-buy').click();
    await page.getByTestId('card-confirm').click();
    await expect(page.getByTestId('bought')).toBeVisible();
    await expect(page.getByTestId('set-reward')).toHaveCount(0);
    await page.getByTestId('card-close').click();
  }
  await tile(page, 'scene-newsroom').click();
  await page.getByTestId('card-buy').click();
  await page.getByTestId('card-confirm').click();
  await expect(page.getByTestId('set-reward')).toContainText('Set complete! Front page added free.');
  await page.getByTestId('card-close').click();
  await expect(page.getByTestId('setprog-set-newsroom')).toHaveText('3 of 3 pieces owned');
  await expect(tile(page, 'frame-newsprint')).toHaveAttribute('data-state', 'owned');

  // Wear the scene and the frame on Inkling, then on Shadow too (owned once, worn by either).
  for (const id of ['scene-newsroom', 'frame-newsprint']) {
    await tile(page, id).click();
    await page.getByTestId('card-wear').click();
    await page.getByTestId('card-close').click();
  }
  await expect(preview(page).locator('[data-scene="scene-newsroom"]').first()).toBeVisible();
  await page.locator('label.choice').filter({ has: page.getByTestId('char-shadow') }).click();
  await expect(preview(page).locator('[data-scene]')).toHaveCount(0);
  await page.getByTestId('cat-scene').click();
  await expect(tile(page, 'scene-newsroom')).toHaveAttribute('data-state', 'owned');
  await tile(page, 'scene-newsroom').click();
  await page.getByTestId('card-wear').click();
  await page.getByTestId('card-close').click();
  await expect(preview(page).locator('[data-scene="scene-newsroom"]').first()).toBeVisible();
  await expect(preview(page).locator('svg.shadow')).toBeVisible();
  await page.screenshot({ path: out('shadow-scene.png') });

  // Outside the Wardrobe: the track page's Continue panel stands the character in what it wears.
  await page.goto('/#/track');
  await expect(page.getByTestId('continue').locator('[data-scene="scene-newsroom"]').first()).toBeVisible();
  await expect(page.getByTestId('continue').locator('svg.shadow')).toBeVisible();
});

test('saved outfits: save what is worn, change, put it back on', async ({ page }) => {
  await earn(page);
  await page.goto(WARDROBE);
  for (const id of ['hat-party', 'eyes-spectacles']) {
    await tile(page, id).click();
    await page.getByTestId('card-buy').click();
    await page.getByTestId('card-confirm').click();
    await page.getByTestId('card-wear').click();
    await page.getByTestId('card-close').click();
  }
  await page.getByTestId('outfit-name-0').fill('Reader');
  await page.getByTestId('outfit-save-0').click();
  await expect(page.getByTestId('wardrobe-status')).toContainText('Saved as Reader.');
  await page.getByTestId('takeoff-hat').click();
  await page.getByTestId('takeoff-eyes').click();
  await expect(preview(page).locator('svg.mascot')).toHaveAttribute('data-outfit', '');
  await page.getByTestId('outfit-wear-0').click();
  await expect(preview(page).locator('svg.mascot')).toHaveAttribute('data-outfit', /hat-party/);
  await expect(preview(page).locator('svg.mascot')).toHaveAttribute('data-outfit', /eyes-spectacles/);
  await page.reload();
  await expect(page.getByTestId('outfit-wear-0')).toHaveAccessibleName('Wear Reader');
  await page.getByTestId('outfit-delete-0').click();
  await expect(page.getByTestId('outfit-wear-0')).toHaveCount(0);
});

test('data from before the Market loads unchanged: old prices kept, unknown ids ignored, never deleted', async ({ page }) => {
  await earn(page);
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await seedLegacyWardrobe(
    page,
    [
      { itemId: 'hat-propeller', character: 'inkling', price: 55 }, // the v1 price (now 105)
      { itemId: 'retired-item', character: 'inkling', price: 20 },
    ],
    { hat: 'hat-propeller', eyes: 'retired-eyes' },
  );
  await page.goto(WARDROBE);
  await expect(tile(page, 'hat-propeller')).toHaveAttribute('data-state', 'equipped');
  await expect(preview(page).locator('svg.mascot')).toHaveAttribute('data-outfit', /hat-propeller/);
  await expect(page.getByTestId('wearing').locator('[data-slot="eyes"]')).toContainText('No eyewear');
  const drops = await balance(page);
  expect(drops).toBeGreaterThanOrEqual(0);
  // The unknown records are still in the database.
  const kept = await page.evaluate(async () => {
    const db = await new Promise<IDBDatabase>((res) => {
      const r = indexedDB.open('learning');
      r.onsuccess = () => res(r.result);
    });
    const all = await new Promise<{ itemId: string; price: number }[]>((res) => {
      const q = db.transaction('purchases').objectStore('purchases').getAll();
      q.onsuccess = () => res(q.result);
    });
    const state = await new Promise<{ equipped: { inkling: Record<string, string> } }>((res) => {
      const q = db.transaction('wardrobe').objectStore('wardrobe').get('state');
      q.onsuccess = () => res(q.result);
    });
    db.close();
    return { ids: all.map((p) => `${p.itemId}:${p.price}`), eyes: state.equipped.inkling.eyes };
  });
  expect(kept.ids).toEqual(['hat-propeller:55', 'retired-item:20']);
  expect(kept.eyes).toBe('retired-eyes');
  expect(errors).toEqual([]);
});

test('the Market passes the contrast scan in dark and light mode and fits 375 px', async ({ page }) => {
  await earn(page);
  for (const scheme of ['dark', 'light'] as const) {
    await page.emulateMedia({ colorScheme: scheme });
    await page.goto(WARDROBE);
    await page.getByTestId('filter-locked').click();
    await page.evaluate(() => document.fonts.ready);
    expect(await lowContrast(page), `${scheme} locked`).toEqual([]);
    await page.getByTestId('filter-all').click();
    await tile(page, 'companion-dragonling').click();
    expect(await lowContrast(page), `${scheme} legendary card`).toEqual([]);
    await page.keyboard.press('Escape');
  }
  await page.setViewportSize({ width: 375, height: 800 });
  await page.goto(WARDROBE);
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow).toBeLessThanOrEqual(0);
  await page.screenshot({ path: out('375.png'), fullPage: false });
});
