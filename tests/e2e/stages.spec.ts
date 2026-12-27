import { expect, test } from '@playwright/test';
import { shot } from './shot';
import { seedSolved } from './seed';

test.use({ viewport: { width: 1280, height: 900 } });

test('the track page: Stage 1 lessons, then Stages 2 to 4 with what unlocks them; locked questions are read-only or hidden', async ({ page }) => {
  await page.goto('/#/track');
  // Stage 1: a pack without chapters is one open group; each lesson has its checks and one button, and the next one is tagged.
  const lessons = page.getByTestId('stage-lessons');
  await expect(page.getByTestId('chapter-all')).toBeVisible();
  await expect(lessons).toContainText('Closures');
  await expect(lessons).toContainText('0/9 checks');
  await expect(lessons).toContainText('up next');
  await lessons.getByRole('link', { name: /^Start\b.*Closures/ }).click();
  await expect(page.getByRole('heading', { name: 'Closures', level: 1 })).toBeVisible();

  // Stage 2 is locked: one line says what opens it, and its questions can be read, not answered.
  // The old stage address now opens this page at that section.
  await page.goto('/#/stage?n=2');
  const s2 = page.getByTestId('section-2');
  await expect(s2).toBeInViewport();
  await expect(page.getByTestId('lock-2')).toContainText('Locked: Master Stage 1 at 80%');
  await expect(page.getByTestId('lock-2')).toContainText('read-only until then');
  await expect(s2).toContainText('Closures: needs 80% over 3+ questions of 2+ kinds (now 0 questions, 0 kinds)');
  const shop = s2.getByTestId('repo-sample-shop');
  await shop.getByRole('button', { name: 'Questions in sample-shop' }).click();
  await expect(shop.getByRole('link', { name: /^Read/ })).toHaveCount(4);
  await expect(shop).toContainText('Which function adds up the cart');
  await shop.getByRole('link', { name: /^Read.*Which function/ }).click();
  await expect(page).toHaveURL(/q=q-shop-click-subtotal/);
  await expect(page.locator('#ide-right')).toContainText('Locked: Master Stage 1 at 80%');

  // Two stages ahead: lock lines only, no prompts and no way in.
  await page.goto('/#/stage?n=3');
  const s3 = page.getByTestId('section-3');
  await expect(s3).toBeInViewport();
  await expect(page.getByTestId('lock-3')).toContainText('Locked: Master Stage 2 at 80%');
  await expect(s3.getByTestId('repo-sample-shop')).toBeVisible();
  await expect(s3).not.toContainText('Trace how');
  await expect(s3.getByRole('link')).toHaveCount(0);
  await expect(s3.getByRole('button')).toHaveCount(0);

  // The stage cards scroll to their section; the boss stage lists its bosses behind the lock.
  await page.goto('/#/track');
  await page.getByTestId('stage-4').click();
  await expect(page.getByTestId('boss-gallery')).toBeInViewport();
  await expect(page.getByTestId('boss-gallery')).toContainText('The Phantom Fine');
  await expect(page.getByTestId('boss-gallery')).toContainText('Locked: Master Stage 3 at 80%');
  await expect(page.getByTestId('boss-gallery').getByRole('link', { name: /Fight/ })).toHaveCount(0);

  // A stage number that does not exist is just the track page.
  await page.goto('/#/stage?n=9');
  await expect(page.getByTestId('track-title')).toHaveText('JavaScript');
});

test('after clearing Stage 1, Stage 2 is answerable from the track page and shows its questions answered', async ({ page }) => {
  await seedSolved(page, (q) => q.stage === 1);
  await expect(page.getByTestId('stage-1')).toContainText('Cleared');
  await expect(page.getByTestId('stage-2')).toContainText('Open');
  await expect(page.getByTestId('lock-2')).toHaveCount(0);
  await expect(page.getByTestId('section-2')).toContainText('0 of 5 solved');
  const shop = page.getByTestId('section-2').getByTestId('repo-sample-shop');
  await expect(shop).toContainText('0/4');
  await shop.getByRole('button', { name: 'Questions in sample-shop' }).click();
  await expect(shop.getByRole('link', { name: /^Answer/ })).toHaveCount(4);
  await shop.getByRole('link', { name: 'Open sample-shop in The Study' }).click();
  await expect(page).toHaveURL(/#\/ide\?repo=sample-shop$/);
});

test('Reset progress: confirmation, wipes XP, mastery, attempts, streak, achievements and reviews; keeps theme and pins', async ({ page }) => {
  await seedSolved(page, (q) => q.stage === 1);
  // A pin and a theme that must survive.
  await page.goto('/#/ide');
  await page.locator('.cm-lineNumbers .cm-gutterElement').filter({ hasText: /^2$/ }).click();
  await page.keyboard.press('Alt+KeyP');
  await expect(page.getByRole('tab', { name: 'Pins (1)' })).toBeVisible();
  await page.getByRole('banner').getByRole('button', { name: 'Settings' }).click();
  await page.getByRole('group', { name: 'Color theme' }).getByText('Peach').click();
  await page.getByRole('group', { name: 'Appearance' }).getByText('Dark', { exact: true }).click();
  await page.keyboard.press('Escape');

  await page.goto('/#/track');
  await expect(page.getByTestId('header-stats')).not.toContainText('XP 0 ·');
  await expect(page.getByTestId('stage-1')).toContainText('Cleared');

  // Cancel keeps everything.
  await page.getByRole('banner').getByRole('button', { name: 'Settings' }).click();
  await page.getByRole('button', { name: 'Reset progress…' }).click();
  const confirm = page.getByRole('alertdialog', { name: 'Reset all progress?' });
  await expect(confirm).toBeVisible();
  await expect(confirm.getByRole('button', { name: 'Cancel' })).toBeFocused();
  await page.screenshot({ path: shot('dark-reset-confirm.png') });
  await confirm.getByRole('button', { name: 'Cancel' }).click();
  await expect(confirm).toBeHidden();
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('stage-1')).toContainText('Cleared');

  // Confirm wipes progress.
  await page.getByRole('banner').getByRole('button', { name: 'Settings' }).click();
  await page.getByRole('button', { name: 'Reset progress…' }).click();
  await page.getByRole('alertdialog').getByRole('button', { name: 'Yes, reset progress' }).click();
  await expect(page.getByTestId('header-stats')).toContainText('XP 0 · LV 1');
  await expect(page.getByTestId('streak')).toHaveText('Streak 0 days');
  await expect(page.getByTestId('stage-1')).toContainText('0/1 mastered');
  await expect(page.getByTestId('lock-2')).toContainText('Locked: Master Stage 1 at 80%');
  await expect(page.getByTestId('reviews-due')).toHaveText('0');
  await expect(page.getByTestId('continue-title')).toHaveText('Closures');
  await page.reload();
  await expect(page.getByTestId('header-stats')).toContainText('XP 0 · LV 1');
  await page.goto('/#/skills');
  await expect(page.getByTestId('achievements').locator('li.got')).toHaveCount(0);
  await page.goto('/#/lesson?id=lesson-js-closures');
  await expect(page.getByTestId('lesson-progress')).toContainText('0 of 9 solved');

  // Kept: theme, mode, pins.
  expect(await page.evaluate(() => [document.documentElement.dataset.palette, document.documentElement.dataset.mode])).toEqual(['peach', 'dark']);
  await page.goto('/#/ide');
  await expect(page.getByRole('tab', { name: 'Pins (1)' })).toBeVisible();
});
