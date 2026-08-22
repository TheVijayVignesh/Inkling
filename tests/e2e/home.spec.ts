import { expect, test } from '@playwright/test';
import { shot } from './shot';

test.use({ viewport: { width: 1280, height: 800 } });

test('homepage shows the dashboard with Continue as the hero', async ({ page }) => {
  await page.goto('/#/');
  await expect(page).toHaveTitle('Inkling');
  await expect(page.getByRole('link', { name: 'Inkling' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'The Study' })).toBeVisible();

  const hero = page.getByTestId('continue');
  await expect(page.getByTestId('continue-title')).toHaveText('Start: Closures');
  await expect(hero.getByRole('button', { name: 'Start lesson' })).toBeEnabled();
  await expect(hero.locator('svg[data-pose="idle"]')).toHaveCount(1);

  // Locked items: visible, dimmed, with lock + requirement.
  await expect(page.getByTestId('lang-svelte')).toContainText('Locked: Not available in this build');
  await expect(page.getByTestId('lang-sql')).toContainText('Locked: Not available in this build');
  await expect(page.getByTestId('stage-1')).toContainText('Open');
  for (const n of [2, 3, 4]) {
    await expect(page.getByTestId(`stage-${n}`)).toContainText(`Locked: Master Stage ${n - 1} at 80%`);
  }

  for (const name of ['Reviews due', 'Daily challenge', 'Boss gallery', 'Skill map', 'Provider quotas']) {
    await expect(page.getByRole('heading', { name })).toBeVisible();
  }
  await expect(page.getByTestId('header-stats')).toContainText('XP 0 · LV 1');
  await expect(page.getByTestId('streak')).toHaveText('Streak 0 days');
  await expect(page.getByRole('progressbar', { name: 'Level 1 progress' })).toHaveAttribute('aria-valuetext', '0 of 100 XP');
  await expect(page.getByTestId('reviews-due')).toHaveText('0');
  await expect(page.getByTestId('skill-map-card').getByRole('button', { name: 'Open skill map' })).toBeEnabled();

  // Production build: dev links hidden.
  await expect(page.getByRole('link', { name: 'Component gallery' })).toHaveCount(0);
  await expect(page.getByRole('link', { name: 'Gallery' })).toHaveCount(0);

  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: shot('home.png'), fullPage: true });
});

test('footer Settings button opens the shared settings dialog', async ({ page }) => {
  await page.goto('/#/');
  const btn = page.getByRole('main').getByRole('button', { name: 'Settings' });
  await btn.click();
  await expect(page.getByRole('dialog', { name: 'Settings' })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(btn).toBeFocused();
});

test('Continue resumes the lesson of the latest attempt; mascot sleeps after a past-day attempt', async ({ page }) => {
  await page.goto('/#/dev/m1');
  await page.getByRole('button', { name: 'Each call to makeCounter creates a new count variable' }).click();
  await expect(page.getByTestId('attempt-count')).toHaveText('1');
  await page.goto('/#/');
  await expect(page.getByTestId('continue-title')).toHaveText('Pick up: Closures');
  await expect(page.getByRole('button', { name: 'Continue lesson' })).toBeEnabled();
  // A first correct answer is an achievement: the mascot cheers for the rest of that day.
  await expect(page.getByTestId('continue').locator('svg[data-pose="cheering"]')).toHaveCount(1);

  // Same attempt seen from two days later: nothing done "today".
  await page.clock.install({ time: Date.now() + 2 * 24 * 3600 * 1000 });
  await page.reload();
  await expect(page.getByTestId('continue').locator('svg[data-pose="sleeping"]')).toHaveCount(1);
});
