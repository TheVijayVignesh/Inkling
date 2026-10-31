import { expect, test } from '@playwright/test';
import { shot } from './shot';
import { seedSolved } from './seed';

test.use({ viewport: { width: 1280, height: 900 } });

test('the path opens stage overviews: lessons, exercises, status and unlock requirements', async ({ page }) => {
  await page.goto('/#/track');
  // The stage you are in is open on the path; the card under the track links to its overview.
  await expect(page.getByTestId('stage-1').getByRole('button')).toHaveAttribute('aria-expanded', 'true');
  await page.getByTestId('path-card').getByRole('link', { name: 'View stage 1' }).click();
  await expect(page).toHaveURL(/#\/stage\?n=1$/);
  await expect(page.getByRole('heading', { name: 'Concepts', level: 1 })).toBeVisible();
  await expect(page.getByTestId('stage-status')).toContainText('Open');
  await expect(page.getByTestId('stage-status')).toContainText('0 of 9 questions solved');
  await expect(page.getByTestId('stage-lessons')).toContainText('Closures');
  await expect(page.getByTestId('stage-lessons')).toContainText('0 of 9 checks solved');
  await expect(page.getByTestId('chapter-all')).toHaveAttribute('open', '');
  await expect(page.getByTestId('stage-lessons')).toContainText('Up next');
  await page.getByTestId('stage-lessons').getByRole('link', { name: /^Start\b.*Closures/ }).click();
  await expect(page.getByRole('heading', { name: 'Closures', level: 1 })).toBeVisible();

  // A locked stage explains how to unlock it; its questions can be read, not answered.
  // Choosing a locked stage's diamond opens it on the path, with its lock and the way to its overview.
  await page.goto('/#/track');
  await page.getByTestId('stage-2').getByRole('button').click();
  await expect(page.getByTestId('path-card')).toContainText('Stage 2: Read a file is locked: master Stage 1 at 80% to open it.');
  await page.getByTestId('path-card').getByRole('link', { name: 'View stage 2' }).click();
  await expect(page).toHaveURL(/#\/stage\?n=2$/);
  const status = page.getByTestId('stage-status');
  await expect(status).toContainText('Locked: Master Stage 1 at 80%');
  await expect(status).toContainText('Closures: needs 80% over 3+ questions of 2+ kinds (now 0 questions, 0 kinds)');
  await expect(status).toContainText("You can read this stage's questions now");
  const shop = page.getByTestId('stage-exercises-sample-shop');
  await expect(shop.getByRole('link', { name: /^Read/ })).toHaveCount(4);
  await expect(shop).toContainText('Which function adds up the cart');
  await shop.getByRole('link', { name: /^Read.*Which function/ }).click();
  await expect(page).toHaveURL(/q=q-shop-click-subtotal/);
  await expect(page.locator('#ide-right')).toContainText('Locked: Master Stage 1 at 80%');

  // Two stages ahead: lock lines only, no prompts.
  await page.goto('/#/stage?n=3');
  await expect(page.getByTestId('stage-status')).toContainText('Its questions stay hidden');
  const s3 = page.getByTestId('stage-exercises-sample-shop');
  await expect(s3.getByText('Locked: Master Stage 2 at 80%').first()).toBeVisible();
  await expect(s3).not.toContainText('Trace how');
  await expect(s3.getByRole('link')).toHaveCount(0);

  // Pager and the boss stage placeholder.
  await page.getByRole('navigation', { name: 'Stages' }).getByRole('link', { name: /Stage 4/ }).click();
  await expect(page.getByRole('heading', { name: 'Boss fight', level: 1 })).toBeVisible();
  await expect(page.getByTestId('stage-bosses')).toContainText('The Phantom Fine');
  await expect(page.getByTestId('stage-bosses')).toContainText('Locked: Master Stage 3 at 80%');
  await page.goto('/#/stage?n=9');
  await expect(page.getByRole('heading', { name: 'Stage not found' })).toBeVisible();
});

test('after clearing Stage 1, Stage 2 is answerable from its overview and shows per-concept progress', async ({ page }) => {
  await seedSolved(page, (q) => q.stage === 1);
  await expect(page.getByTestId('stage-1')).toContainText('Cleared');
  // Stage 2 is now the one you are in, so the path opens it.
  await expect(page.getByTestId('stage-2').getByRole('button')).toHaveAttribute('aria-expanded', 'true');
  await page.getByTestId('path-card').getByRole('link', { name: 'View stage 2' }).click();
  await expect(page.getByTestId('stage-status')).toContainText('Open');
  await expect(page.getByTestId('stage-status')).toContainText('Clearing it unlocks Stage 3: Small codebase');
  await expect(page.getByTestId('stage-concepts')).toContainText('0 of 5 questions answered');
  await expect(page.getByTestId('stage-exercises-sample-shop').getByRole('link', { name: /^Answer/ })).toHaveCount(4);
  await page.getByTestId('stage-exercises-sample-shop').getByRole('link', { name: 'Open in The Study' }).click();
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
  await expect(page.getByTestId('stage-1')).toContainText('Mastery —');
  await expect(page.getByTestId('stage-2')).toContainText('Locked: Master Stage 1 at 80%');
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
