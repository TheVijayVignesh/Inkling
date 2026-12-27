import { expect, test, type Page } from '@playwright/test';
import { fixturePack, fixturePackOf, seedAttempts, seedBossRun, seedSolved } from './seed';
import { openIsland } from './map';

// The start page is the mainland map (src/lib/home/world): an 80 px strip over the map, one landmark and name plate
// per listed track. The engine build has JavaScript, C, C++, Python, React and Rust; Svelte and SQL are listed but
// their packs are missing, so their plates say "Not in this build" and are not links.
test.use({ viewport: { width: 1280, height: 800 } });
// Screenshots for review go to test-results (never docs/screenshots).
const shot = (name: string) => `test-results/world-map-${test.info().project.name}/${name}`;

const ORDER = ['island-js', 'island-svelte', 'island-react', 'island-sql', 'island-c', 'island-cpp', 'island-rust', 'island-py'];
const LINKS = ['island-js', 'island-react', 'island-c', 'island-cpp', 'island-rust', 'island-py'];
const ids = (track: string) => fixturePackOf(track).questions.map((q) => q.id);
const strip = (page: Page) => page.getByTestId('continue-strip');

test('a fresh learner: eight islands in trail order, four routes, no "You are here", an invitation to a first island', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1, name: 'Your map' })).toBeAttached();
  await expect(page).toHaveTitle('Inkling');
  const map = page.getByTestId('world-map');
  const list = map.getByRole('list', { name: 'Languages' });
  await expect(list.getByRole('listitem')).toHaveCount(8);
  const islands = map.locator('[data-testid^="island-"]');
  expect(await islands.evaluateAll((els) => els.map((e) => e.getAttribute('data-testid')))).toEqual(ORDER);
  // Real links with full accessible names (track, state, progress); unavailable tracks are shown, not hidden, and are not links.
  await expect(map.getByRole('link')).toHaveCount(6);
  expect(await map.getByRole('link').evaluateAll((els) => els.map((e) => e.getAttribute('data-testid')))).toEqual(LINKS);
  for (const id of LINKS) await expect(page.getByTestId(id)).toHaveAttribute('href', `#/track?track=${id.slice(7)}`);
  await expect(page.getByTestId('island-js')).toHaveAccessibleName(new RegExp(`^JavaScript\\s*Not started\\s*,\\s*${fixturePack.concepts.length} concepts\\s*Start here$`));
  await expect(page.getByTestId('island-c')).toHaveAccessibleName(/^C\s*Not started\s*,\s*1 concept$/);
  for (const id of ['island-svelte', 'island-sql']) {
    await expect(page.getByTestId(id)).not.toHaveAttribute('href');
    await expect(page.getByTestId(id)).toContainText('Not in this build');
  }
  // The suggested order is the four roads; nothing is locked.
  await expect(map.locator('[data-route]')).toHaveCount(4);
  for (const r of ['js-svelte', 'js-react', 'c-cpp', 'cpp-rust']) await expect(map.locator(`[data-route="${r}"]`)).toHaveCount(1);
  await expect(map).not.toContainText('Locked');
  // All the drawing is hidden from screen readers; only the plates speak.
  expect(await page.getByTestId('mainland-map').locator('.world > :not([aria-hidden="true"])').count()).toBe(0);

  // No current track: no "You are here", no mascot on the map, no Continue.
  await expect(map.locator('[aria-current]')).toHaveCount(0);
  await expect(page.getByTestId('map-mascot')).toHaveCount(0);
  await expect(page.getByTestId('continue-link')).toHaveCount(0);
  // The invitation: Python and JavaScript, tagged "Start here" on the map too.
  await expect(strip(page)).toHaveAttribute('data-state', 'fresh');
  await expect(strip(page).getByRole('heading', { name: 'Pick your first island' })).toBeVisible();
  await expect(page.getByTestId('strip-start-py')).toHaveAttribute('href', '#/track?track=py');
  await expect(page.getByTestId('strip-start-js')).toHaveAttribute('href', '#/track?track=js');
  await expect(map.getByText('Start here')).toHaveCount(2);
  // Reviews, streak and the daily challenge are hidden until the first answer.
  await expect(page.getByTestId('strip-reviews')).toHaveCount(0);
  await expect(page.getByTestId('strip-daily')).toHaveCount(0);
  await expect(page.getByTestId('streak')).toHaveCount(0);
  await expect(strip(page)).not.toContainText('review');
  // Top bar: brand, Wardrobe, Ink Drops; no track tabs and no one track's XP bar.
  await expect(page.locator('[data-testid^="lang-"]')).toHaveCount(0);
  await expect(page.getByRole('banner').getByRole('progressbar')).toHaveCount(0);
  await expect(page.getByTestId('nav-store')).toBeVisible();
  await expect(page.getByTestId('ink-drops')).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: shot('fresh.png') });
});

test('after the first answer: Continue, "You are here", the mascot, the streak and the daily challenge', async ({ page }) => {
  await page.goto('/#/dev/m1');
  await page.getByRole('button', { name: 'Each call to makeCounter creates a new count variable' }).click();
  await expect(page.getByTestId('attempt-count')).toHaveText('1');
  await page.goto('/#/');
  await expect(strip(page)).toHaveAttribute('data-state', 'mid');
  const go = page.getByTestId('continue-link');
  await expect(go).toContainText('Continue JavaScript');
  await expect(go).toContainText('Stage 1 · Closures');
  await expect(go).toHaveAttribute('href', /#\/lesson\?id=/);
  await expect(page.getByTestId('island-js')).toHaveAttribute('aria-current', 'location');
  await expect(page.getByTestId('island-js')).toHaveAccessibleName(/^JavaScript\s*Stage 1 · 0 of 2\s*,\s*in progress, 0 of 4 stages cleared, 0 of 2 concepts mastered, level 1, you are here$/);
  await expect(page.getByTestId('world-map').locator('[aria-current]')).toHaveCount(1);
  await expect(page.getByTestId('map-mascot')).toHaveCount(1);
  await expect(page.getByTestId('world-map').getByText('Start here')).toHaveCount(0);
  await expect(page.getByTestId('streak')).toHaveText('Streak 1 day');
  await expect(page.getByTestId('strip-daily')).toContainText('Daily challenge');
  await expect(page.getByTestId('strip-daily')).toHaveAttribute('href', '#/daily');
  await expect(page.getByTestId('strip-reviews')).toHaveCount(0); // nothing due: no chip at all
});

test('the current track is the one with the most recent attempt, not the last track page opened', async ({ page }) => {
  await seedAttempts(page, [ids('js')[0], ids('py')[0]]);
  await page.goto('/#/');
  await expect(page.getByTestId('island-py')).toHaveAttribute('aria-current', 'location');
  await expect(page.getByTestId('continue-link')).toContainText('Continue Python');
  // Opening another track's page does not move the learner there.
  await page.goto('/#/track?track=c');
  await expect(page.getByTestId('track-title')).toHaveText('C');
  await page.goto('/#/');
  await expect(page.getByTestId('island-py')).toHaveAttribute('aria-current', 'location');
  await expect(page.getByTestId('island-c')).not.toHaveAttribute('aria-current');
  // Answering in JavaScript does.
  await seedAttempts(page, [ids('js')[1]]);
  await page.goto('/#/');
  await expect(page.getByTestId('island-js')).toHaveAttribute('aria-current', 'location');
  await expect(page.getByTestId('continue-link')).toContainText('Continue JavaScript');
});

test('islands show real progress: stages cleared on the meter, the words and the flag', async ({ page }) => {
  await seedSolved(page, (q) => q.stage === 1);
  await page.goto('/#/');
  const js = page.getByTestId('island-js');
  await expect(js).toContainText(/Stage 2 · \d+ of 2/);
  await expect(js).toHaveAccessibleName(/in progress, 1 of 4 stages cleared/);
  await expect(js.locator('[data-seg]')).toHaveCount(4);
  await expect(js.locator('[data-seg="ink"]')).toHaveCount(1);
  await expect(js.locator('[data-seg="part"]')).toHaveCount(1);
  await expect(page.getByTestId('island-c')).toContainText('Not started');
});

test('a finished track: a gold plate, then on along its route; reviews due lead the strip', async ({ page }) => {
  const now = Date.now();
  await page.clock.install({ time: now });
  // C cleared (its last stages have no questions in the fixture build), with one Python question missed first.
  await seedAttempts(page, ids('py').slice(0, 1), 0);
  await seedAttempts(page, ids('c'));
  await page.goto('/#/');
  await expect(strip(page)).toHaveAttribute('data-state', 'review');
  await expect(page.getByTestId('island-c')).toHaveAttribute('aria-current', 'location');
  await expect(page.getByTestId('island-c')).toContainText('Cleared');
  await expect(page.getByTestId('island-c').locator('.plate')).toHaveAttribute('data-state', 'done');
  await expect(page.getByTestId('island-c')).toHaveAccessibleName(/all 4 stages cleared/);
  // No reviews due yet: the next island on the route is the main action.
  await expect(page.getByTestId('continue-link')).toContainText('On to C++');
  await expect(page.getByTestId('continue-link')).toHaveAttribute('href', '#/track?track=cpp');
  await page.screenshot({ path: shot('finished-track.png') });

  // Days later, reviews are due: Review leads, the route moves to a chip, and the other track's reviews get a chip.
  await page.clock.setSystemTime(now + 6 * 86_400_000);
  await page.reload();
  await expect(page.getByTestId('continue-link')).toContainText(/Review C · \d+ cards? due/);
  await expect(page.getByTestId('continue-link')).toHaveAttribute('href', '#/review?track=c');
  await expect(page.getByTestId('strip-next')).toHaveText(/Next on the route: C\+\+/);
  await expect(page.getByTestId('strip-reviews')).toContainText('Python');
  await expect(page.getByTestId('island-c')).toContainText(/\d+ due/);
});

test('reviews due show as a chip while a track is in progress', async ({ page }) => {
  const now = Date.now();
  await page.clock.install({ time: now });
  await seedAttempts(page, [ids('js')[0]], 0);
  await page.goto('/#/');
  await expect(strip(page)).toHaveAttribute('data-state', 'mid');
  await expect(page.getByTestId('strip-reviews')).toHaveCount(0);
  await page.clock.setSystemTime(now + 86_400_000);
  await page.reload();
  await expect(page.getByTestId('strip-reviews')).toHaveText(/JavaScript · 1 review due/);
  await expect(page.getByTestId('strip-reviews')).toHaveAttribute('href', '#/review?track=js');
  await expect(page.getByTestId('continue-link')).toContainText('Continue JavaScript');
});

test('a track with a boss: Stage 4 stays open (Boss open) until a boss run ranks it; then Cleared with the rank', async ({ page }) => {
  await seedAttempts(page, ids('js'));
  await page.goto('/#/');
  const js = page.getByTestId('island-js');
  await expect(js).toContainText('Boss open');
  await expect(js).toContainText(/Stage 4 · /);
  await expect(js.locator('[data-seg="ink"]')).toHaveCount(3);
  await expect(strip(page)).toHaveAttribute('data-state', 'mid');
  await seedBossRun(page, fixturePack.issues[0].id);
  await page.goto('/#/');
  await expect(js).toContainText('Cleared · rank C');
  await expect(js).not.toContainText('Boss open');
  await expect(strip(page)).toHaveAttribute('data-state', 'review');
});

test('everything finished: a banner, every plate gold, and what is left to do', async ({ page }) => {
  await seedAttempts(page, ['js', 'react', 'c', 'cpp', 'rust', 'py'].flatMap(ids));
  await seedBossRun(page, fixturePack.issues[0].id);
  await page.goto('/#/');
  await expect(strip(page)).toHaveAttribute('data-state', 'all');
  await expect(strip(page).getByRole('heading')).toHaveText('All 6 islands cleared');
  for (const id of LINKS) await expect(page.getByTestId(id).locator('.plate')).toHaveAttribute('data-state', 'done');
  await expect(page.getByTestId('strip-daily')).toBeVisible();
  // The one boss beaten ranks below S: a rematch is offered.
  await expect(page.getByTestId('strip-rematch')).toContainText('Rematch for rank S (1 boss)');
  await page.screenshot({ path: shot('all-finished.png') });
});

test('the way in: the door plays and opens onto the track page, focus lands on its heading; the way back pulls back', async ({ page }) => {
  await page.goto('/#/');
  const t0 = Date.now();
  await page.getByTestId('island-c').focus();
  await page.keyboard.press('Enter');
  const door = page.getByTestId('door-layer');
  await expect(door).toHaveAttribute('data-door', 'c');
  await expect(door).toHaveAttribute('aria-hidden', 'true');
  // The actual, loaded route is mounted behind the closed door before the shot.
  await expect(page).toHaveURL(/#\/track\?track=c$/, { timeout: 6000 });
  const destination = page.locator('[data-door-destination]');
  await expect(destination.locator('[data-track-ready="true"]')).toHaveCount(1);
  await expect(destination).toHaveAttribute('inert', '');
  await expect(page.getByTestId('world-map')).toHaveCount(1);
  await expect(door).toHaveAttribute('data-phase', 'open');
  await expect(destination).toHaveCSS('clip-path', /^polygon\(/);
  await expect(page.getByTestId('track-title')).toHaveCount(1);
  await expect(door).toHaveCount(0, { timeout: 6000 });
  const took = Date.now() - t0;
  expect(took).toBeGreaterThan(2500); // played, not skipped
  await expect(page.getByTestId('track-title')).toHaveText('C');
  await expect(page.getByTestId('track-title')).toBeFocused();

  await expect(destination).not.toHaveAttribute('inert');
  await expect(destination).toHaveCSS('clip-path', 'none');
  await expect(page.getByTestId('world-map')).toHaveCount(0);

  // Back: no door; the map pulls back from the island, then focus returns to it (it was chosen from the keyboard).
  await page.getByTestId('back-to-map').click();
  await expect(page).toHaveURL(/#\/$/);
  await expect(page.locator('.hm.zoomed')).toHaveCount(1);
  await expect(door).toHaveCount(0);
  await expect(page.locator('.hm.zoomed')).toHaveCount(0, { timeout: 3000 });
  await expect(page.getByTestId('island-c')).toBeFocused();
  await expect(door).toHaveCount(0);
});

test('phone: the same route and aperture stay aligned, and Back returns to the old scroll position', async ({ page }) => {
  await page.setViewportSize({width:390,height:844});
  await page.goto('/#/');
  const island = page.getByTestId('island-cpp');
  await expect(island).toBeVisible();
  await island.scrollIntoViewIfNeeded();
  const before = await page.evaluate(() => scrollY);
  expect(before).toBeGreaterThan(0);
  await island.click();
  await expect(page.getByTestId('door-layer')).toHaveAttribute('data-phase','open');
  await expect(page.locator('[data-door-destination]')).toHaveCSS('clip-path', /^polygon\(/);
  await expect(page.getByTestId('door-layer')).toHaveCount(0);
  await expect(page.getByTestId('track-title')).toHaveText('C++');
  await page.getByTestId('back-to-map').click();
  await expect(island).toBeVisible();
  await expect.poll(async () => Math.abs((await page.evaluate(() => scrollY)) - before)).toBeLessThan(10);
});

test('browser back cancels an in-flight shot and the next island can still be opened', async ({ page }) => {
  await page.goto('/#/');
  await page.getByTestId('island-c').click();
  await expect(page.getByTestId('door-layer')).toHaveAttribute('data-door', 'c');
  await page.goBack();
  await expect(page).toHaveURL(/#\/$/);
  await expect(page.getByTestId('door-layer')).toHaveCount(0);
  await expect(page.locator('.hm.shooting')).toHaveCount(0);
  await page.getByTestId('island-react').click();
  await expect(page.getByTestId('door-layer')).toHaveAttribute('data-door', 'react');
  await page.getByRole('button', { name: 'Skip entrance' }).click();
  await expect(page.getByTestId('door-layer')).toHaveCount(0);
  await expect(page.getByTestId('track-title')).toHaveText('React');
});

test('the way in can be skipped with any key or click, and Enter on an island takes it too', async ({ page }) => {
  await page.goto('/#/');
  await page.getByTestId('island-cpp').focus();
  await page.keyboard.press('Enter');
  const door = page.getByTestId('door-layer');
  await expect(door).toHaveAttribute('data-door', 'cpp');
  await page.waitForTimeout(300);
  const t0 = Date.now();
  await page.keyboard.press('Space');
  await expect(page).toHaveURL(/#\/track\?track=cpp$/, { timeout: 1000 });
  await expect(door).toHaveCount(0);
  expect(Date.now() - t0).toBeLessThan(1000);
  await expect(page.getByTestId('track-title')).toHaveText('C++');

  await page.goto('/#/');
  await page.getByTestId('island-rust').click();
  await expect(door).toHaveAttribute('data-door', 'rust');
  await page.waitForTimeout(300);
  await page.mouse.click(20, 400);
  await expect(page).toHaveURL(/#\/track\?track=rust$/, { timeout: 1000 });
  await expect(door).toHaveCount(0);
  await expect(page.getByTestId('track-title')).toHaveText('Rust');
  // Chosen with the mouse: back on the map, focus stays with the page heading.
  await page.getByTestId('back-to-map').click();
  await expect(page.locator('.hm.zoomed')).toHaveCount(0, { timeout: 3000 });
  await page.waitForTimeout(200);
  await expect(page.getByTestId('island-rust')).not.toBeFocused();
});

test('reduced motion: the map holds still, an island opens its page at once, with no door', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/#/');
  await expect(page.locator('.hm.calm')).toHaveCount(1);
  // The app's reduced-motion rule leaves no visible transition (a plate lifts on hover without gliding).
  expect(parseFloat(await page.getByTestId('island-js').locator('.plate').evaluate((el) => getComputedStyle(el).transitionDuration))).toBeLessThan(0.01);
  await page.getByTestId('island-py').focus();
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/#\/track\?track=py$/, { timeout: 500 });
  await expect(page.getByTestId('door-layer')).toHaveCount(0);
  await expect(page.getByTestId('track-title')).toHaveText('Python');
  await page.getByTestId('back-to-map').click();
  await expect(page.locator('.hm.zoomed')).toHaveCount(0);
  await expect(page.getByTestId('island-py')).toBeFocused();
});

test('keyboard: the strip first, then the islands in trail order', async ({ page, browserName }) => {
  // Safari moves focus to links with Option+Tab (plain Tab skips them unless the user turns that on).
  const tab = browserName === 'webkit' ? 'Alt+Tab' : 'Tab';
  await seedAttempts(page, [ids('js')[0]]);
  await page.goto('/#/');
  await page.getByTestId('continue-link').focus();
  const order: string[] = [];
  for (let k = 0; k < 12 && order.length < LINKS.length; k++) {
    await page.keyboard.press(tab);
    const id = await page.evaluate(() => document.activeElement?.getAttribute('data-testid') ?? '');
    if (id.startsWith('island-')) order.push(id);
  }
  expect(order).toEqual(LINKS);
  await openIsland(page, 'react', 'key');
  await expect(page.getByTestId('track-title')).toHaveText('React');
});

test('old deep links keep working and pick their track', async ({ page }) => {
  await page.goto('/#/stage?n=1&track=cpp');
  await expect(page.getByTestId('header-track')).toHaveText('C++');
  await page.goto('/#/skills');
  await expect(page.getByRole('heading', { level: 1, name: 'Skill map' })).toBeVisible();
  await expect(page.getByTestId('header-track')).toHaveText('C++');
});

test('the animation stops when the tab is hidden and when the map is not the page', async ({ page }) => {
  await page.goto('/#/');
  await page.getByTestId('island-js').waitFor();
  const cast = () => page.locator('.hm .cast').evaluate((el) => [...el.children].map((c) => (c as HTMLElement).style.transform).join('|'));
  const a = await cast();
  await page.waitForTimeout(400);
  expect(await cast()).not.toBe(a); // alive
  await page.evaluate(() => {
    Object.defineProperty(document, 'hidden', { configurable: true, get: () => true });
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await expect(page.locator('.hm.paused')).toHaveCount(1);
  const b = await cast();
  await page.waitForTimeout(400);
  expect(await cast()).toBe(b);
  await page.evaluate(() => {
    Object.defineProperty(document, 'hidden', { configurable: true, get: () => false });
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await expect(page.locator('.hm.paused')).toHaveCount(0);
  // Another route: the map is gone, and with it every frame callback it had.
  await page.evaluate(() => {
    const w = window as unknown as { __frames: number };
    w.__frames = 0;
    const raf = window.requestAnimationFrame.bind(window);
    window.requestAnimationFrame = (cb) => {
      w.__frames++;
      return raf(cb);
    };
  });
  await page.goto('/#/wardrobe');
  await expect(page.locator('.hm')).toHaveCount(0);
  await page.waitForTimeout(300);
  const before = await page.evaluate(() => (window as unknown as { __frames: number }).__frames);
  await page.waitForTimeout(500);
  expect(await page.evaluate(() => (window as unknown as { __frames: number }).__frames) - before).toBeLessThan(5);
});

test('phones: the portrait map, no sideways scroll, islands open their pages', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/#/');
  await expect(page.locator('.hm.phone')).toHaveCount(1);
  const islands = page.getByTestId('world-map').locator('[data-testid^="island-"]');
  expect(await islands.evaluateAll((els) => els.map((e) => e.getAttribute('data-testid')))).toEqual(ORDER);
  await expect(page.getByTestId('world-map').locator('[data-route]')).toHaveCount(4);
  const overflow = () => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(await overflow()).toBeLessThanOrEqual(0);
  for (const id of ORDER) {
    const b = (await page.getByTestId(id).boundingBox())!;
    expect(b.x).toBeGreaterThanOrEqual(0);
    expect(b.x + b.width).toBeLessThanOrEqual(390);
  }
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: shot('phone.png'), fullPage: true });
  await openIsland(page, 'cpp');
  await expect(page.getByTestId('track-title')).toHaveText('C++');

  await page.setViewportSize({ width: 320, height: 700 });
  await page.goto('/#/');
  await expect(page.getByTestId('island-js')).toBeVisible();
  expect(await overflow()).toBeLessThanOrEqual(0);
});
