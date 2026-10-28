import { expect, test } from '@playwright/test';
import { shot } from './shot';

test.use({ viewport: { width: 1280, height: 800 } });

test('homepage "Today": Continue hero, Today checklist, path, bosses, skill map', async ({ page }) => {
  await page.goto('/#/');
  await expect(page).toHaveTitle('Inkling');
  await expect(page.getByRole('link', { name: 'Inkling' })).toBeVisible();
  await expect(page.getByRole('banner').getByRole('link', { name: 'The Study' })).toHaveCount(0); // opened from exercises instead

  const hero = page.getByTestId('continue');
  await expect(page.getByTestId('continue-title')).toHaveText('Closures');
  await expect(hero.getByRole('button', { name: 'Start lesson' })).toBeEnabled();
  await expect(hero.locator('svg[data-pose="idle"]')).toHaveCount(1);

  // Locked items: visible, dimmed, with lock + requirement.
  await expect(page.getByTestId('lang-svelte')).toContainText('Locked: Not available in this build');
  await expect(page.getByTestId('lang-sql')).toContainText('Locked: Not available in this build');
  await expect(page.getByTestId('stage-1')).toContainText('Open');
  for (const n of [2, 3, 4]) {
    await expect(page.getByTestId(`stage-${n}`)).toContainText(`Locked: Master Stage ${n - 1} at 80%`);
  }

  for (const name of ['Continue', 'Today', 'Your path', 'Boss gallery', 'Skill map', 'Recent']) {
    await expect(page.getByRole('heading', { name })).toBeVisible();
  }
  await expect(page.getByTestId('header-stats')).toContainText('XP 0 · LV 1');
  await expect(page.getByTestId('streak')).toHaveText('Streak 0 days');
  await expect(page.getByRole('progressbar', { name: 'Level 1 progress' })).toHaveAttribute('aria-valuetext', '0 of 100 XP');
  await expect(page.getByTestId('reviews-due')).toHaveText('0');
  await expect(page.getByTestId('skill-map-card')).toContainText('0 of 2 concepts mastered.');
  await expect(page.getByTestId('skill-map-card').getByRole('button', { name: 'Open skill map' })).toBeEnabled();
  await expect(page.getByRole('list', { name: 'This week' }).getByRole('listitem')).toHaveCount(7);
  await expect(page.getByTestId('quota-card')).toHaveCount(0);

  // Production build: dev links hidden.
  await expect(page.getByRole('link', { name: 'Component gallery' })).toHaveCount(0);
  await expect(page.getByRole('link', { name: 'Gallery' })).toHaveCount(0);

  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: shot('home.png'), fullPage: true });
});

test('the track tabs list all six tracks in order: the fixture build has js, c, cpp and py, and locks svelte and sql', async ({ page }) => {
  await page.goto('/#/');
  const tabs = page.getByRole('group', { name: 'Choose a track' }).locator('[data-testid^="lang-"]');
  await expect(tabs).toHaveCount(6);
  expect(await tabs.evaluateAll((els) => els.map((e) => e.getAttribute('data-testid')))).toEqual(['lang-js', 'lang-svelte', 'lang-sql', 'lang-c', 'lang-cpp', 'lang-py']);
  await expect(page.getByTestId('lang-js')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByTestId('lang-py')).toContainText('Python');
  await expect(page.getByTestId('lang-py')).toHaveAttribute('title', /Read and debug modern Python/);
  await page.getByTestId('lang-py').click();
  await expect(page.getByTestId('header-track')).toHaveText('Python');
});

test('Continue resumes the lesson of the latest attempt; mascot sleeps after a past-day attempt', async ({ page }) => {
  await page.goto('/#/dev/m1');
  await page.getByRole('button', { name: 'Each call to makeCounter creates a new count variable' }).click();
  await expect(page.getByTestId('attempt-count')).toHaveText('1');
  await page.goto('/#/');
  await expect(page.getByTestId('continue-title')).toHaveText('Closures');
  await expect(page.getByRole('button', { name: 'Continue lesson' })).toBeEnabled();
  // A first correct answer is an achievement: the mascot cheers for the rest of that day.
  await expect(page.getByTestId('continue').locator('svg[data-pose="cheering"]')).toHaveCount(1);

  // Same attempt seen from two days later: nothing done "today".
  await page.clock.install({ time: Date.now() + 2 * 24 * 3600 * 1000 });
  await page.reload();
  await expect(page.getByTestId('continue').locator('svg[data-pose="sleeping"]')).toHaveCount(1);
});
