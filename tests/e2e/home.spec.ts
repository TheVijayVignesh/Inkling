import { expect, test } from '@playwright/test';
import { shot } from './shot';

test.use({ viewport: { width: 1280, height: 800 } });

test('a track page: Continue panel, the four stages, the Stage 1 index and Coming up', async ({ page }) => {
  await page.goto('/#/track');
  await expect(page.getByTestId('track-title')).toHaveText('JavaScript');
  await expect(page).toHaveTitle('JavaScript · Inkling');
  await expect(page.getByTestId('back-to-map')).toHaveAttribute('href', '#/');
  await expect(page.getByRole('link', { name: 'Inkling' })).toBeVisible();
  await expect(page.getByRole('banner').getByRole('link', { name: 'The Study' })).toHaveCount(0); // opened from exercises instead

  const hero = page.getByTestId('continue');
  await expect(page.getByTestId('continue-title')).toHaveText('Closures');
  await expect(hero.getByRole('link', { name: 'Start lesson' })).toHaveAttribute('href', '#/lesson?id=lesson-js-closures');
  await expect(hero.locator('svg[data-pose="idle"]')).toHaveCount(1);

  // Locked items: visible, dimmed, with lock + requirement. No track switcher in the top bar any more.
  await expect(page.locator('[data-testid^="lang-"]')).toHaveCount(0);
  await expect(page.getByTestId('stage-1')).toContainText('0/1 mastered');
  for (const n of [2, 3, 4]) {
    await expect(page.getByTestId(`stage-${n}`)).toContainText('Opens');
    await expect(page.getByTestId(`lock-${n}`)).toHaveText(new RegExp(`^Locked: Master Stage ${n - 1} at 80%`));
  }

  for (const name of ['Stage 1 · Concepts', 'Coming up', 'Stage 2 · Read a file', 'Stage 3 · Small codebase', 'Stage 4 · Boss fight']) {
    await expect(page.getByRole('heading', { name })).toBeVisible();
  }
  await expect(page.getByTestId('daily-card')).toContainText('+25 XP');
  await expect(page.getByTestId('daily-card').getByRole('link', { name: 'Play' })).toHaveAttribute('href', '#/daily');
  await expect(page.getByTestId('recent')).toContainText('Your answers show up here.');
  await expect(page.getByTestId('header-stats')).toContainText('XP 0 · LV 1');
  await expect(page.getByTestId('streak')).toHaveText('Streak 0 days');
  await expect(page.getByRole('progressbar', { name: 'Level 1 progress' })).toHaveAttribute('aria-valuetext', '0 of 100 XP');
  await expect(page.getByTestId('reviews-due')).toHaveText('0');
  await expect(page.getByTestId('s1-count')).toContainText('0/1 concepts mastered');
  await expect(page.getByRole('list', { name: 'This week' }).getByRole('listitem')).toHaveCount(7);
  await expect(page.getByTestId('quota-card')).toHaveCount(0);

  // Production build: dev links hidden.
  await expect(page.getByRole('link', { name: 'Component gallery' })).toHaveCount(0);
  await expect(page.getByRole('link', { name: 'Gallery' })).toHaveCount(0);

  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: shot('home.png'), fullPage: true });
});

test('the header names the track (a link to its page); a track page is chosen by ?track=', async ({ page }) => {
  await page.goto('/#/track?track=py');
  await expect(page.getByTestId('track-title')).toHaveText('Python');
  await expect(page.getByTestId('header-track')).toHaveText('Python');
  await expect(page.getByTestId('header-track')).toHaveAttribute('href', '#/track?track=py');
  // The choice sticks: pages about one track without ?track= show the one used last.
  await page.goto('/#/skills');
  await expect(page.getByTestId('header-track')).toHaveText('Python');
});

test('Continue resumes the lesson of the latest attempt; mascot sleeps after a past-day attempt', async ({ page }) => {
  await page.goto('/#/dev/m1');
  await page.getByRole('button', { name: 'Each call to makeCounter creates a new count variable' }).click();
  await expect(page.getByTestId('attempt-count')).toHaveText('1');
  await page.goto('/#/track');
  await expect(page.getByTestId('continue-title')).toHaveText('Closures');
  await expect(page.getByRole('link', { name: 'Continue lesson' })).toBeVisible();
  // A first correct answer is an achievement: the mascot cheers for the rest of that day.
  await expect(page.getByTestId('continue').locator('svg[data-pose="cheering"]')).toHaveCount(1);

  // Same attempt seen from two days later: nothing done "today".
  await page.clock.install({ time: Date.now() + 2 * 24 * 3600 * 1000 });
  await page.reload();
  await expect(page.getByTestId('continue').locator('svg[data-pose="sleeping"]')).toHaveCount(1);
});

test('the mastery rule opens from the ? button and closes on Escape or a click elsewhere; stage cards scroll to their section', async ({ page }) => {
  await page.goto('/#/track');
  const help = page.getByRole('button', { name: 'How mastery works' });
  await expect(help).toHaveAttribute('aria-expanded', 'false');
  await help.click();
  await expect(help).toHaveAttribute('aria-expanded', 'true');
  await expect(page.getByRole('dialog', { name: 'How mastery works' })).toContainText('80%');
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog', { name: 'How mastery works' })).toHaveCount(0);
  await expect(help).toBeFocused();
  await help.click();
  await page.getByTestId('track-title').click();
  await expect(page.getByRole('dialog', { name: 'How mastery works' })).toHaveCount(0);

  await page.getByTestId('stage-3').click();
  await expect(page.getByTestId('section-3')).toBeInViewport();
  await page.getByTestId('stage-1').click();
  await expect(page.getByTestId('stage-lessons')).toBeInViewport();
});
