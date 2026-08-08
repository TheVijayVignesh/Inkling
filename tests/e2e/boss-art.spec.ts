import { expect, test, type Page } from '@playwright/test';
import { shot } from './shot';
import { seedSolved } from './seed';

test.use({ viewport: { width: 1280, height: 900 } });

/** Records every frame a boss sprite shows, in order (MutationObserver on data-frame). */
async function recordFrames(page: Page, scope: string) {
  await page.evaluate((scope) => {
    const el = document.querySelector(`${scope} [data-testid="boss-sprite"]`)!;
    const w = window as unknown as { __frames: string[] };
    w.__frames = [el.getAttribute('data-frame')!];
    new MutationObserver(() => {
      const f = el.getAttribute('data-frame')!;
      if (w.__frames[w.__frames.length - 1] !== f) w.__frames.push(f);
    }).observe(el, { attributes: true, attributeFilter: ['data-frame'] });
  }, scope);
}
const frames = (page: Page) => page.evaluate(() => (window as unknown as { __frames: string[] }).__frames);

test('boss poses: attack and hurt return to idle, defeat and victory hold; idle stays still', async ({ page }) => {
  await page.goto('/#/gallery');
  const preview = page.getByTestId('boss-art-preview');
  const sprite = preview.getByTestId('boss-sprite');
  await expect(preview.getByRole('list', { name: 'Every frame' }).getByRole('listitem')).toHaveCount(6);
  await page.screenshot({ path: shot('boss-art.png'), fullPage: true });

  // Idle is a single still pose: no motion while idle.
  await recordFrames(page, '[data-testid="boss-art-preview"]');
  await page.waitForTimeout(1500);
  expect(await frames(page)).toEqual(['idle']);

  for (const [state, seq, holds] of [
    ['attack', ['attack-windup', 'attack'], false],
    ['hurt', ['hurt'], false],
    ['defeated', ['hurt', 'defeated'], true],
    ['victory', ['victory'], true],
  ] as const) {
    await recordFrames(page, '[data-testid="boss-art-preview"]');
    await preview.getByRole('button', { name: state, exact: true }).click();
    if (!holds) {
      await expect(sprite).toHaveAttribute('data-frame', seq[seq.length - 1]);
      await expect(sprite).toHaveAttribute('data-frame', 'idle', { timeout: 3000 });
    } else await expect(sprite).toHaveAttribute('data-frame', seq[seq.length - 1], { timeout: 3000 });
    const got = (await frames(page)).slice(1).filter((f) => f !== 'idle');
    expect(got, state).toEqual(seq);
  }
});

test('reduced motion: no frame cycling, the key pose shows for the reaction, then idle', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/#/gallery');
  const preview = page.getByTestId('boss-art-preview');
  const sprite = preview.getByTestId('boss-sprite');
  await recordFrames(page, '[data-testid="boss-art-preview"]');
  await preview.getByRole('button', { name: 'attack', exact: true }).click();
  await expect(sprite).toHaveAttribute('data-frame', 'attack');
  await expect(sprite).toHaveAttribute('data-boss-state', 'idle', { timeout: 3000 });
  expect(await frames(page)).toEqual(['idle', 'attack', 'idle']); // the key pose only, no wind-up frame
  await preview.getByRole('button', { name: 'defeated', exact: true }).click();
  await expect(sprite).toHaveAttribute('data-frame', 'defeated');
});

test('in a fight the boss attacks when you lose stamina, reels when hit, and gloats when you run out', async ({ page }) => {
  await seedSolved(page, (q) => q.stage <= 3);
  await page.goto('/#/boss?id=boss-phantom-fine');
  // The intro shows the boss.
  await expect(page.getByTestId('boss-sprite')).toHaveAttribute('data-frame', 'idle');
  await page.getByRole('button', { name: 'Start the fight' }).click();
  const bar = page.getByTestId('boss-bar');
  const sprite = bar.getByTestId('boss-sprite');
  await expect(sprite).toHaveAttribute('data-frame', 'idle');
  const pin = async (file: string, line: number) => {
    await page.getByRole('tree', { name: 'Files' }).getByRole('treeitem', { name: file }).click();
    await page.locator('.cm-lineNumbers .cm-gutterElement').filter({ hasText: new RegExp(`^${line}$`) }).click();
    await page.keyboard.press('Alt+KeyP');
    await page.locator('#ide-right').getByRole('button', { name: 'Submit location' }).click();
  };
  await recordFrames(page, '[data-testid="boss-bar"]');
  await pin('money.js', 2);
  await expect(sprite).toHaveAttribute('data-boss-state', 'idle', { timeout: 3000 });
  expect(await frames(page)).toEqual(['idle', 'attack-windup', 'attack', 'idle']);

  await recordFrames(page, '[data-testid="boss-bar"]');
  await pin('policy.js', 8);
  await expect(sprite).toHaveAttribute('data-boss-state', 'idle', { timeout: 3000 });
  expect(await frames(page)).toEqual(['idle', 'hurt', 'idle']);
  // Idle stays still next to the editor.
  await page.waitForTimeout(1600);
  await expect(sprite).toHaveAttribute('data-frame', 'idle');

  // Two bad traces (under 50% costs stamina): out of stamina. The boss laughs before the debrief opens.
  const badTrace = async () => {
    await page.getByRole('tree', { name: 'Files' }).getByRole('treeitem', { name: 'money.js' }).click();
    await page.locator('#ide-right').getByRole('button', { name: /^Add step/ }).click();
    await page.locator('#ide-right').getByRole('button', { name: 'Submit trace' }).click();
  };
  await badTrace();
  await expect(bar.getByTestId('lives')).toHaveAttribute('aria-label', 'Lives: 1 of 3');
  await recordFrames(page, '[data-testid="boss-bar"]');
  await badTrace();
  await expect(sprite).toHaveAttribute('data-boss-state', 'victory');
  await page.screenshot({ path: shot('boss-victory.png') });
  await expect(page).toHaveURL(/run=\d+/);
  const debriefSprite = page.getByTestId('boss-sprite');
  await expect(debriefSprite).toHaveAttribute('data-frame', 'victory', { timeout: 3000 });
});

test('developer unlock: lifts every gate for testing, shows it, and switches off cleanly', async ({ page }) => {
  await page.goto('/#/');
  await expect(page.getByTestId('stage-4')).toContainText('Locked');
  // Production build: no Developer section until the switch is on.
  await page.getByRole('banner').getByRole('button', { name: 'Settings' }).click();
  await expect(page.getByRole('group', { name: 'Developer' })).toHaveCount(0);
  await page.keyboard.press('Escape');

  await page.evaluate(() => localStorage.setItem('inkling.dev.unlockAll.v1', 'on'));
  await page.reload();
  await expect(page.getByTestId('dev-unlock-flag')).toHaveText('Dev: all unlocked');
  for (const n of [2, 3, 4]) await expect(page.getByTestId(`stage-${n}`)).not.toContainText('Locked');
  await expect(page.getByTestId('boss-gallery').getByRole('button', { name: 'Fight' })).toBeVisible();
  await expect(page.getByTestId('header-stats')).toContainText('XP 0 · LV 1'); // progress itself is untouched
  await page.goto('/#/ide?repo=sample-shop&q=q-shop-trace-total');
  await expect(page.locator('#ide-right').getByRole('button', { name: /^Add step/ })).toBeVisible();
  await page.goto('/#/boss?id=boss-phantom-fine');
  await expect(page.getByRole('button', { name: 'Start the fight' })).toBeVisible();

  // Switch off from Settings: gates return.
  await page.goto('/#/');
  await page.getByRole('banner').getByRole('button', { name: 'Settings' }).click();
  const dev = page.getByRole('group', { name: 'Developer' });
  await dev.getByLabel('Unlock all stages and bosses (testing)').click();
  await expect(dev.getByLabel('Unlock all stages and bosses (testing)')).not.toBeChecked();
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('dev-unlock-flag')).toHaveCount(0);
  await expect(page.getByTestId('stage-4')).toContainText('Locked');
  await page.reload();
  await expect(page.getByTestId('stage-2')).toContainText('Locked: Master Stage 1 at 80%');
});

test('arena: lives sit with Inkling, BOSS HP with the boss; hearts fully visible and wobble before emptying; collapse persists', async ({ page }) => {
  await seedSolved(page, (q) => q.stage <= 3);
  await page.goto('/#/boss?id=boss-phantom-fine');
  await page.getByRole('button', { name: /Start the fight|Fight again/ }).click();
  const arena = page.getByTestId('boss-bar');
  const you = arena.getByLabel('You', { exact: true });
  const boss = arena.getByLabel('Boss', { exact: true });
  await expect(you.getByTestId('lives')).toHaveAttribute('aria-label', 'Lives: 3 of 3');
  await expect(you.locator('svg[data-pose="fighting"]')).toHaveCount(1);
  await expect(boss.getByRole('progressbar', { name: 'The Phantom Fine HP' })).toBeVisible();
  await expect(boss).toContainText('BOSS HP 100/100');
  await expect(boss.getByTestId('boss-sprite')).toBeVisible();
  await expect(you.getByTestId('lives')).not.toContainText('Stamina');

  // Every heart is fully inside the arena (none cut off).
  const box = (await arena.boundingBox())!;
  for (const h of await you.locator('.heart').all()) {
    const b = (await h.boundingBox())!;
    expect(b.y).toBeGreaterThanOrEqual(box.y);
    expect(b.y + b.height).toBeLessThanOrEqual(box.y + box.height);
  }
  // The boss dominates: much bigger than Inkling.
  const bossH = (await boss.getByTestId('boss-sprite').boundingBox())!.height;
  const youH = (await you.locator('svg[data-pose="fighting"]').boundingBox())!.height;
  expect(bossH).toBeGreaterThan(youH * 1.6);
  await page.screenshot({ path: shot('boss-arena.png') });

  // Losing a life: the third heart wobbles while still red, then empties.
  await page.getByRole('tree', { name: 'Files' }).getByRole('treeitem', { name: 'money.js' }).click();
  await page.locator('.cm-lineNumbers .cm-gutterElement').filter({ hasText: /^2$/ }).click();
  await page.keyboard.press('Alt+KeyP');
  await page.locator('#ide-right').getByRole('button', { name: 'Submit location' }).click();
  const third = you.locator('.heart').nth(2);
  await expect(third).toHaveClass(/wobble/);
  await expect(third).toHaveAttribute('data-full', 'true');
  await expect(third).toHaveAttribute('data-full', 'false', { timeout: 2000 });
  await expect(third).not.toHaveClass(/wobble/);
  await expect(you.getByTestId('lives')).toHaveAttribute('aria-label', 'Lives: 2 of 3');

  // Collapse to a slim strip (more room for code), kept after reload; expand again.
  const editorBefore = (await page.getByTestId('editor-box').boundingBox())!.height;
  await arena.getByRole('button', { name: 'Hide arena ▴' }).click();
  await expect(arena.getByRole('button', { name: 'Show arena ▾' })).toHaveAttribute('aria-expanded', 'false');
  await expect(boss).toContainText('BOSS HP 100/100');
  await expect(you.getByTestId('lives')).toBeVisible();
  const editorAfter = (await page.getByTestId('editor-box').boundingBox())!.height;
  expect(editorAfter).toBeGreaterThan(editorBefore + 100);
  expect((await arena.boundingBox())!.height).toBeLessThan(90);
  await page.screenshot({ path: shot('boss-arena-collapsed.png') });
  await page.reload();
  await expect(arena.getByRole('button', { name: 'Show arena ▾' })).toBeVisible();
  await arena.getByRole('button', { name: 'Show arena ▾' }).click();
  await expect(arena.getByRole('button', { name: 'Hide arena ▴' })).toHaveAttribute('aria-expanded', 'true');
});
