import { expect, test, type Page } from '@playwright/test';
import { shot } from './shot';

test.use({ viewport: { width: 1280, height: 900 } });

const card = (page: Page, id: string) => page.getByTestId(`check-${id}`);
const toasts = (page: Page) => page.getByTestId('toasts');
const DAY = 86_400_000;

async function check(page: Page, id: string) {
  await card(page, id).getByRole('button', { name: /^(Check|Lock in and run)$/ }).click();
  await expect(card(page, id).getByTestId('verdict')).toBeVisible();
}

test('XP, hint and Show-answer rules, toasts, mastery unlocking Stage 2, skill map, all kept after reload', async ({ page }) => {
  await page.goto('/#/lesson?id=lesson-js-closures');
  await expect(page.getByTestId('header-stats')).toContainText('XP 0 · LV 1');

  // First try right: 10 × difficulty 1, +50% novelty.
  await card(page, 'q-closures-predict').getByLabel('Your prediction').fill('3 1');
  await check(page, 'q-closures-predict');
  await expect(card(page, 'q-closures-predict').getByTestId('xp-earned')).toHaveText(/\+15 XP\s*first try \+50%/);
  await expect(toasts(page)).toContainText('Achievement: First correct answer');
  await expect(page.getByTestId('header-stats')).toContainText('XP 15 · LV 1');

  // A hint caps the answer at 75%: 30 × 0.75 → 22.
  const loop = card(page, 'q-closures-loop');
  await loop.getByRole('button', { name: /Show hint/ }).click();
  await loop.getByLabel('Your prediction').fill('[ 3, 3, 3 ] [ 0, 1, 2 ]');
  await check(page, 'q-closures-loop');
  await expect(loop.getByTestId('xp-earned')).toHaveText(/\+22 XP\s*hint: max 75%/);

  // Wrong, Show answer, then right: no XP until it comes back in a review.
  const mcq = card(page, 'q-closures-mcq');
  await mcq.getByLabel('b() runs before any call to a()').check();
  await check(page, 'q-closures-mcq');
  await expect(mcq.getByTestId('xp-earned')).toContainText('+0 XP');
  await mcq.getByRole('button', { name: 'Show answer' }).click();
  await mcq.getByRole('button', { name: 'Try again' }).click();
  await mcq.getByLabel('Each call to makeCounter creates a new count variable').check();
  await check(page, 'q-closures-mcq');
  await expect(mcq.getByTestId('verdict')).toContainText('Correct!');
  await expect(mcq.getByTestId('xp-earned')).toHaveText(/\+0 XP\s*no XP after Show answer until it comes back in a review/);

  // The rest of Stage 1.
  await card(page, 'q-closures-snapshot').getByLabel('Your answer').fill('2');
  await check(page, 'q-closures-snapshot');
  await card(page, 'q-closures-share').getByLabel('b()', { exact: true }).check();
  await card(page, 'q-closures-share').getByLabel('a.call(null)').check();
  await check(page, 'q-closures-share');
  await expect(toasts(page)).toContainText('Level 2!'); // 15 + 22 + 45 + 45 = 127
  const handlers = card(page, 'q-closures-handlers');
  await handlers.locator('.cm-line', { hasText: 'for (var i = 0' }).click();
  await check(page, 'q-closures-handlers');
  const spot = card(page, 'q-closures-spot');
  await spot.locator('.cm-line').first().click();
  await check(page, 'q-closures-spot');
  await expect(spot.getByTestId('verdict')).toContainText('Correct!');
  // (1 + 0.75 + 0 + 1 + 1 + 1 + 1) / 7 ≥ 80% over 7 questions of 5 kinds.
  await expect(toasts(page)).toContainText('Mastered: Closures');
  await expect(toasts(page)).toContainText('Achievement: Stage 1 cleared');
  await card(page, 'q-closures-fill').getByLabel('Blank 1').fill('let');
  await card(page, 'q-closures-fill').getByLabel('Blank 2').fill('++');
  await check(page, 'q-closures-fill');
  await expect(page.getByTestId('header-stats')).toContainText('XP 247 · LV 2');
  await expect(page.getByRole('progressbar', { name: 'Level 2 progress' })).toHaveAttribute('aria-valuetext', '147 of 200 XP');
  await page.screenshot({ path: shot('progress-lesson.png') });

  // At most 3 toasts at once, each dismissable.
  await expect(toasts(page).getByRole('button')).toHaveCount(3);
  await toasts(page).getByRole('button', { name: 'Dismiss: Achievement: Stage 1 cleared' }).click();
  await expect(toasts(page)).not.toContainText('Stage 1 cleared');

  // ---- Homepage, after a reload: XP, stage mastery and unlocks, celebrating mascot.
  await page.goto('/#/track');
  await page.reload();
  await expect(page.getByTestId('header-stats')).toContainText('XP 247 · LV 2');
  await expect(page.getByTestId('streak')).toHaveText('Streak 1 day');
  await expect(page.getByTestId('stage-1')).toContainText('Mastery 84%');
  await expect(page.getByTestId('stage-1')).toContainText('Cleared');
  await expect(page.getByTestId('stage-2')).toContainText('Open');
  await expect(page.getByTestId('stage-2')).toContainText('Mastery —');
  await expect(page.getByTestId('stage-3')).toContainText('Locked: Master Stage 2 at 80%');
  await expect(page.getByTestId('continue').locator('svg[data-pose="cheering"]')).toHaveCount(1);
  await expect(page.getByTestId('reviews')).toContainText('Nothing due. Next review');
  await expect(toasts(page).getByRole('button')).toHaveCount(0); // no toasts for old milestones
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: shot('home.png'), fullPage: true });

  // ---- Skill map.
  await page.getByRole('button', { name: 'Open skill map' }).click();
  await expect(page).toHaveURL(/#\/skills$/);
  const closures = page.getByTestId('node-js-closures');
  await expect(closures).toContainText('Mastery 84%');
  await expect(closures).toContainText('★ Mastered');
  await expect(closures).toContainText('Questions 8/23 answered');
  await expect(page.getByTestId('node-js-scope')).toContainText('No questions yet');
  const ach = page.getByTestId('achievements');
  for (const t of ['First correct answer', 'First concept mastered', 'Stage 1 cleared']) await expect(ach.locator('li.got', { hasText: t })).toContainText('Unlocked');
  await expect(ach.locator('li', { hasText: '7-day streak' })).toContainText('Not yet');
  await expect(page.getByRole('list', { name: 'Concepts' }).getByRole('listitem')).toHaveCount(2);
  await page.screenshot({ path: shot('skill-map.png'), fullPage: true });
  // A station opens its card under its line: mastery, what it needs and leads to, and a link to the lesson.
  await closures.getByRole('button', { name: 'Closures' }).click();
  const detail = page.getByTestId('station-detail');
  await expect(detail).toContainText('Mastery 84%');
  await expect(detail).toContainText('Needs');
  await expect(detail).toContainText('Leads to');
  await detail.getByRole('link', { name: /lesson.*Closures/ }).click();
  await expect(page.getByRole('heading', { name: 'Closures', level: 1 })).toBeVisible();

  // ---- The Study: Stage 2 answerable now, Stage 3 readable only.
  await page.goto('/#/ide');
  const task = page.locator('#ide-right');
  const picker = task.getByRole('list', { name: 'Questions' });
  await expect(picker.locator('li', { hasText: 'Find the function' })).not.toContainText('Locked');
  await expect(picker.locator('li', { hasText: 'Trace the path' })).toContainText('Locked · read only');
  await picker.getByRole('button', { name: /Trace how main\(\)/ }).click();
  await expect(task.getByTestId('task-prompt')).toContainText('Trace how main()');
  await expect(task).toContainText('Locked: Master Stage 2 at 80%');
  await expect(task.getByRole('button', { name: 'Submit answer' })).toHaveCount(0);
  await expect(task.getByRole('button', { name: /^Add step/ })).toHaveCount(0);
});

test('fresh start: Stage 2 questions are readable but not answerable, Stage 3 shows only the lock', async ({ page }) => {
  await page.goto('/#/ide');
  const task = page.locator('#ide-right');
  const picker = task.getByRole('list', { name: 'Questions' });
  await expect(picker.locator('li', { hasText: 'Find the function' })).toContainText('Locked · read only');
  // Stage 3: no prompt, no button, just the requirement.
  await expect(task.getByTestId('locked-q-shop-trace-total')).toContainText('Locked: Master Stage 2 at 80%');
  await expect(task.getByTestId('locked-q-shop-trace-total')).not.toContainText('Trace how');
  await expect(picker.getByRole('button', { name: /Trace how main/ })).toHaveCount(0);

  // A readable non-navigation question: prompt shown, fields disabled, no Check or hints.
  await picker.getByRole('button', { name: /what value does the variable current/ }).click();
  await expect(task).toContainText('Locked: Master Stage 1 at 80%');
  await expect(task.getByLabel('Your answer')).toBeDisabled();
  await expect(task.getByRole('button', { name: 'Check' })).toHaveCount(0);
  await expect(task.getByRole('button', { name: /Show hint/ })).toHaveCount(0);

  // A hidden question opened by URL shows only the lock line.
  await page.goto('/#/ide?repo=sample-shop&q=q-shop-trace-total');
  await expect(task).toContainText('Locked: Master Stage 2 at 80%');
  await expect(task.getByTestId('task-prompt')).toHaveCount(0);
  await page.screenshot({ path: shot('study-locked.png') });
});

test('a missed concept comes back the next day as a review with a fresh question; streak counts both days', async ({ page }) => {
  const now = Date.now();
  await page.clock.install({ time: now });
  await page.goto('/#/lesson?id=lesson-js-closures');
  await card(page, 'q-closures-predict').getByLabel('Your prediction').fill('1 1');
  await check(page, 'q-closures-predict');
  await expect(card(page, 'q-closures-predict').getByTestId('verdict')).toContainText('Not quite');
  await page.goto('/#/track');
  await expect(page.getByTestId('reviews-due')).toHaveText('0');
  await expect(page.getByTestId('reviews')).toContainText('Nothing due. Next review');

  // Next day.
  await page.clock.setSystemTime(now + DAY);
  await page.reload();
  await expect(page.getByTestId('reviews-due')).toHaveText('1');
  await expect(page.getByTestId('continue').locator('svg[data-pose="thinking"]')).toHaveCount(1);
  await page.getByTestId('reviews').getByRole('link', { name: '1 review due' }).click();
  await expect(page.getByTestId('review-position')).toHaveText('Review 1 of 1 · Closures');
  // Unsolved and never seen first: the easiest such question (the MCQ), with a blank form and the snippet above.
  const q = page.getByTestId('review-question');
  await expect(q).toContainText('Why does b() return 1?');
  await expect(q.getByRole('radio', { checked: true })).toHaveCount(0);
  await expect(page.getByRole('heading', { name: 'The snippet' })).toBeVisible();
  await q.getByLabel('Each call to makeCounter creates a new count variable').check();
  await q.getByRole('button', { name: 'Check' }).click();
  await expect(q.getByTestId('verdict')).toContainText('Correct!');
  await expect(q.getByTestId('xp-earned')).toHaveText(/\+10 XP\s*review/);
  await page.screenshot({ path: shot('review.png') });
  await page.getByRole('button', { name: 'Finish' }).click();
  await expect(page.getByTestId('review-done')).toContainText('You reviewed 1 concept.');
  await expect(page.getByTestId('review-done')).toContainText('Next review:');

  await page.goto('/#/track');
  await expect(page.getByTestId('reviews-due')).toHaveText('0');
  await expect(page.getByTestId('streak')).toHaveText('Streak 2 days');

  // Reloading the review screen: nothing left.
  await page.goto('/#/review');
  await page.reload();
  await expect(page.getByTestId('review-done')).toContainText('Nothing to review');
});
