import { expect, test } from '@playwright/test';
import { seedSolved } from './seed';

// The start page is a world map: one island per listed track (the fixture build has JavaScript, C, C++ and Python;
// Svelte and SQL are listed but their packs are missing, so their islands say "Not available in this build").
test.use({ viewport: { width: 1280, height: 800 } });
// Screenshots for review go to test-results (never docs/screenshots).
const shot = (name: string) => `test-results/world-map-${test.info().project.name}/${name}`;

const ORDER = ['island-js', 'island-svelte', 'island-react', 'island-sql', 'island-c', 'island-cpp', 'island-rust', 'island-py'];

test('the app opens on the world map: islands in trail order, routes, mascot, no track switcher', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1, name: 'Your map' })).toBeVisible();
  await expect(page).toHaveTitle('Inkling');
  const map = page.getByTestId('world-map');
  const islands = map.locator('[data-testid^="island-"]');
  await expect(islands).toHaveCount(8);
  expect(await islands.evaluateAll((els) => els.map((e) => e.getAttribute('data-testid')))).toEqual(ORDER);
  // Real links with accessible names; unavailable tracks are shown, not hidden, and are not links.
  await expect(map.getByRole('link', { name: /JavaScript/ })).toHaveAttribute('href', '#/track?track=js');
  await expect(map.getByRole('link')).toHaveCount(6); // js, c, cpp, py, react, rust: the engine build has no Svelte or SQL pack
  await expect(page.getByTestId('island-svelte')).toContainText('Not available in this build');
  await expect(page.getByTestId('island-cpp')).toContainText('after C');
  // Suggested order is shown by the routes only; nothing is locked.
  await expect(map.locator('[data-route]')).toHaveCount(4);
  for (const r of ['js-svelte', 'js-react', 'c-cpp', 'cpp-rust']) await expect(map.locator(`[data-route="${r}"]`)).toHaveCount(1);
  await expect(map).not.toContainText('Locked');
  // The mascot stands on the track used last (JavaScript for a new learner).
  await expect(page.getByTestId('island-js')).toHaveAttribute('aria-current', 'location');
  await expect(page.getByTestId('island-js').getByTestId('map-mascot')).toHaveCount(1);
  await expect(page.getByTestId('island-js')).toContainText('Not started');
  // Top bar: brand, Wardrobe, streak, Ink Drops; no track tabs and no one track's XP bar.
  await expect(page.locator('[data-testid^="lang-"]')).toHaveCount(0);
  await expect(page.getByTestId('streak')).toHaveText('Streak 0 days');
  await expect(page.getByRole('banner').getByRole('progressbar')).toHaveCount(0);
  await expect(page.getByTestId('nav-store')).toBeVisible();
  await expect(page.getByTestId('ink-drops')).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: shot('world-map.png'), fullPage: true });
});

test('an island opens its track page; the way back leads to the map, which remembers the track', async ({ page }) => {
  await page.goto('/#/');
  await page.getByTestId('island-py').click();
  await expect(page).toHaveURL(/#\/track\?track=py$/);
  await expect(page.getByTestId('track-title')).toHaveText('Python');
  await expect(page.getByTestId('header-track')).toHaveText('Python');
  await page.getByTestId('back-to-map').click();
  await expect(page).toHaveURL(/#\/$/);
  await expect(page.getByTestId('island-py')).toHaveAttribute('aria-current', 'location');
  await expect(page.getByTestId('island-py').getByTestId('map-mascot')).toHaveCount(1);
  // Keyboard: the islands are reachable and open with Enter.
  await page.getByTestId('island-c').focus();
  await page.keyboard.press('Enter');
  await expect(page.getByTestId('track-title')).toHaveText('C');
  // The brand link also returns to the map.
  await page.getByRole('banner').getByRole('link', { name: 'Inkling' }).click();
  await expect(page.getByTestId('island-c')).toHaveAttribute('aria-current', 'location');
});

test('old deep links keep working and pick their track', async ({ page }) => {
  await page.goto('/#/stage?n=1&track=cpp');
  await expect(page.getByTestId('header-track')).toHaveText('C++');
  await page.goto('/#/skills');
  await expect(page.getByRole('heading', { level: 1, name: 'Skill map' })).toBeVisible();
  await expect(page.getByTestId('header-track')).toHaveText('C++');
});

test('continue strip: start, then continue the latest lesson; today items across tracks', async ({ page }) => {
  await page.goto('/#/');
  const strip = page.getByTestId('continue-strip');
  await expect(page.getByTestId('continue-link')).toHaveText('Start JavaScript · Closures');
  await expect(page.getByTestId('continue-link')).toHaveAttribute('href', '#/track?track=js');
  await expect(strip.getByTestId('today-reviews')).toHaveText('No reviews due');
  await expect(strip.getByTestId('today-daily')).not.toContainText('Checking');

  await page.goto('/#/dev/m1');
  await page.getByRole('button', { name: 'Each call to makeCounter creates a new count variable' }).click();
  await expect(page.getByTestId('attempt-count')).toHaveText('1');
  await page.goto('/#/');
  await expect(page.getByTestId('continue-link')).toHaveText('Continue JavaScript · Closures');
  await expect(page.getByTestId('continue-link')).toHaveAttribute('href', /#\/lesson\?id=/);
  await expect(page.getByTestId('island-js')).toContainText('In progress');
  await expect(page.getByTestId('island-js')).toContainText(/Level 1 · Stage 1/);
  await expect(page.getByTestId('streak')).toHaveText('Streak 1 day');
});

test('islands show real progress: level, stage and percent', async ({ page }) => {
  await seedSolved(page, (q) => q.stage === 1);
  await page.goto('/#/');
  const js = page.getByTestId('island-js');
  await expect(js).toContainText(/Level \d+ · Stage 2/);
  await expect(js).toContainText(/In progress · \d+%|Complete/);
  await expect(page.getByTestId('island-c')).toContainText('Not started');
});

test('narrow screens: a vertical trail of the same islands, no sideways scroll; dark mode', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/#/');
  await expect(page.getByTestId('island-js')).toBeVisible();
  // Routes are not drawn on the trail; chained islands are indented under the one they follow.
  await expect(page.locator('[data-route="c-cpp"]')).toBeHidden();
  const boxes = await Promise.all(ORDER.map((id) => page.getByTestId(id).boundingBox()));
  for (let k = 1; k < boxes.length; k++) expect(boxes[k]!.y).toBeGreaterThan(boxes[k - 1]!.y + boxes[k - 1]!.height - 1);
  expect(boxes[4]!.x).toBeGreaterThan(boxes[3]!.x + 10); // C++ hangs off C
  for (const b of boxes) expect(b!.width).toBeGreaterThan(250);
  const overflow = () => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(await overflow()).toBeLessThanOrEqual(0);
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: shot('world-map-narrow.png'), fullPage: true });
  await page.getByTestId('island-cpp').click();
  await expect(page.getByTestId('track-title')).toHaveText('C++');

  await page.setViewportSize({ width: 320, height: 700 });
  await page.goto('/#/');
  await expect(page.getByTestId('island-js')).toBeVisible();
  expect(await overflow()).toBeLessThanOrEqual(0);

  await page.setViewportSize({ width: 1280, height: 800 });
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.goto('/#/');
  await expect(page.getByTestId('continue-link')).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: shot('world-map-dark.png'), fullPage: true });

  // Another colour theme (light): the sea and sand follow the theme.
  await page.emulateMedia({ colorScheme: 'light' });
  await page.getByRole('banner').getByRole('button', { name: 'Settings' }).click();
  await page.getByRole('group', { name: 'Color theme' }).getByText('Lavender', { exact: true }).click();
  await page.keyboard.press('Escape');
  await page.screenshot({ path: shot('world-map-lavender.png'), fullPage: true });
});

test('reduced motion: islands do not move on hover', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/#/');
  const plaque = page.getByTestId('island-js').locator('.plaque');
  await page.getByTestId('island-js').hover();
  await expect(plaque).toHaveCSS('transform', 'none');
});
