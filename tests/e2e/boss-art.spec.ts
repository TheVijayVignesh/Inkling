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

test('boss animations play their frames: attack and hurt return to idle, defeat and victory hold', async ({ page }) => {
  await page.goto('/#/gallery');
  const preview = page.getByTestId('boss-art-preview');
  const sprite = preview.getByTestId('boss-sprite');
  await expect(preview.getByRole('list', { name: 'Every frame' }).getByRole('listitem')).toHaveCount(14);
  await page.screenshot({ path: shot('boss-art.png'), fullPage: true });

  // Idle loops between its two frames here (loopIdle).
  await recordFrames(page, '[data-testid="boss-art-preview"]');
  await page.waitForTimeout(1600);
  expect(new Set(await frames(page))).toEqual(new Set(['idle-a', 'idle-b']));

  for (const [state, seq, end, holds] of [
    ['attack', ['attack-windup', 'attack-slam', 'attack-recover'], 'idle', false],
    ['hurt', ['hurt-hit', 'hurt-recoil'], 'idle', false],
    ['defeated', ['hurt-hit', 'defeated-crumple', 'defeated-tear', 'defeated-poof', 'defeated-gone'], 'defeated', true],
    ['victory', ['victory-laugh-a', 'victory-laugh-b', 'victory-laugh-a', 'victory-laugh-b', 'victory-taunt'], 'victory', true],
  ] as const) {
    await recordFrames(page, '[data-testid="boss-art-preview"]');
    await preview.getByRole('button', { name: state, exact: true }).click();
    await expect(sprite).toHaveAttribute('data-boss-state', end, { timeout: 4000 });
    if (!holds) await expect(sprite).toHaveAttribute('data-frame', /^idle-/);
    else await expect(sprite).toHaveAttribute('data-frame', seq[seq.length - 1]);
    const got = (await frames(page)).slice(1).filter((f) => !f.startsWith('idle-')); // drop the frame showing before
    expect(got, state).toEqual(seq);
  }
});

test('reduced motion: no frame cycling, the key pose shows for the reaction, then idle', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/#/gallery');
  const preview = page.getByTestId('boss-art-preview');
  const sprite = preview.getByTestId('boss-sprite');
  await recordFrames(page, '[data-testid="boss-art-preview"]');
  await page.waitForTimeout(1600);
  expect(await frames(page)).toEqual(['idle-a']); // idle doesn't loop
  await preview.getByRole('button', { name: 'attack', exact: true }).click();
  await expect(sprite).toHaveAttribute('data-frame', 'attack-slam');
  await expect(sprite).toHaveAttribute('data-boss-state', 'idle', { timeout: 3000 });
  expect(await frames(page)).toEqual(['idle-a', 'attack-slam', 'idle-a']);
  await preview.getByRole('button', { name: 'victory', exact: true }).click();
  await expect(sprite).toHaveAttribute('data-frame', 'victory-taunt');
});

test('in a fight the boss attacks when you lose stamina, reels when hit, and gloats when you run out', async ({ page }) => {
  await seedSolved(page, (q) => q.stage <= 3);
  await page.goto('/#/boss?id=boss-phantom-fine');
  // The intro shows the boss idling.
  await expect(page.getByTestId('boss-sprite')).toHaveAttribute('data-boss-state', 'idle');
  await page.getByRole('button', { name: 'Start the fight' }).click();
  const bar = page.getByTestId('boss-bar');
  const sprite = bar.getByTestId('boss-sprite');
  await expect(sprite).toHaveAttribute('data-frame', 'idle-a');
  const pin = async (file: string, line: number) => {
    await page.getByRole('tree', { name: 'Files' }).getByRole('treeitem', { name: file }).click();
    await page.locator('.cm-lineNumbers .cm-gutterElement').filter({ hasText: new RegExp(`^${line}$`) }).click();
    await page.keyboard.press('Alt+KeyP');
    await page.locator('#ide-right').getByRole('button', { name: 'Submit location' }).click();
  };
  await recordFrames(page, '[data-testid="boss-bar"]');
  await pin('money.js', 2);
  await expect(sprite).toHaveAttribute('data-boss-state', 'idle', { timeout: 3000 });
  expect(await frames(page)).toEqual(['idle-a', 'attack-windup', 'attack-slam', 'attack-recover', 'idle-a']);

  await recordFrames(page, '[data-testid="boss-bar"]');
  await pin('policy.js', 8);
  await expect(sprite).toHaveAttribute('data-boss-state', 'idle', { timeout: 3000 });
  expect(await frames(page)).toEqual(['idle-a', 'hurt-hit', 'hurt-recoil', 'idle-a']);
  // No idle loop next to the editor.
  await page.waitForTimeout(1600);
  await expect(sprite).toHaveAttribute('data-frame', 'idle-a');

  // Two bad traces (under 50% costs stamina): out of stamina. The boss laughs before the debrief opens.
  const badTrace = async () => {
    await page.getByRole('tree', { name: 'Files' }).getByRole('treeitem', { name: 'money.js' }).click();
    await page.locator('#ide-right').getByRole('button', { name: /^Add step/ }).click();
    await page.locator('#ide-right').getByRole('button', { name: 'Submit trace' }).click();
  };
  await badTrace();
  await expect(bar).toContainText('Stamina 1 of 3');
  await recordFrames(page, '[data-testid="boss-bar"]');
  await badTrace();
  await expect(sprite).toHaveAttribute('data-boss-state', 'victory');
  await page.screenshot({ path: shot('boss-victory.png') });
  await expect(page).toHaveURL(/run=\d+/);
  const debriefSprite = page.getByTestId('boss-sprite');
  await expect(debriefSprite).toHaveAttribute('data-frame', 'victory-taunt', { timeout: 3000 });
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
