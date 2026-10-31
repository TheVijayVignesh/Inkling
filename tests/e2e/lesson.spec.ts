import { expect, test, type Page } from '@playwright/test';
import { shot } from './shot';

test.use({ viewport: { width: 1280, height: 900 } });

const card = (page: Page, id: string) => page.getByTestId(`check-${id}`);

test('a lesson: predict then run, harder checks, retry/answer, and everything restores after reload', async ({ page }) => {
  await page.goto('/#/track');
  await page.getByRole('button', { name: 'Start lesson' }).click();
  await expect(page.getByRole('heading', { name: 'Closures', level: 1 })).toBeVisible();
  await expect(page.getByTestId('lesson-progress')).toContainText('0 of 9 solved');
  await expect(page.getByText('Run the snippet first; the gotcha appears after you see the real output.')).toBeVisible();

  // Predict wrong, see the real output, gotcha unlocks; retry right.
  const predict = card(page, 'q-closures-predict');
  await predict.getByLabel('Your prediction').fill('1 1');
  await predict.getByRole('button', { name: 'Lock in and run' }).click();
  await expect(predict.getByTestId('verdict')).toContainText('Not quite');
  await expect(predict.getByTestId('run-output')).toHaveText('3 1');
  await expect(page.getByTestId('gotcha')).toContainText('do not share state');
  await predict.getByRole('button', { name: 'Try again' }).click();
  await predict.getByLabel('Your prediction').fill('3 1\n');
  await predict.getByRole('button', { name: 'Lock in and run' }).click();
  await expect(predict.getByTestId('verdict')).toContainText('Correct!');

  // Checks are ordered easiest first.
  const titles = await page.locator('[data-testid^="check-"] .level').allTextContents();
  const levels = titles.slice(1).map((t) => Number(t.replace(/Difficulty (\d)\/5/, '$1')));
  expect(levels.length).toBe(8);
  expect(levels.every(Number.isInteger)).toBe(true);
  expect(levels).toEqual([...levels].sort((a, b) => a - b));

  // MCQ: wrong, show answer, then right.
  const mcq = card(page, 'q-closures-mcq');
  await mcq.getByLabel('b() runs before any call to a()').check();
  await mcq.getByRole('button', { name: 'Check' }).click();
  await expect(mcq.getByTestId('verdict')).toBeFocused(); // the Check button is gone: focus moves to the result
  await mcq.getByRole('button', { name: 'Show answer' }).click();
  await expect(mcq.locator('.choice.right')).toContainText('Each call to makeCounter creates a new count variable');
  await mcq.getByRole('button', { name: 'Try again' }).click();
  await expect(mcq.getByRole('radio', { checked: true })).toBeFocused(); // and back to the answer on retry
  await mcq.getByLabel('Each call to makeCounter creates a new count variable').check();
  await mcq.getByRole('button', { name: 'Check' }).click();
  await expect(mcq.getByTestId('verdict')).toContainText('Correct!');

  // Predict with its own code (var vs let loops).
  const loop = card(page, 'q-closures-loop');
  await loop.getByLabel('Your prediction').fill('[ 3, 3, 3 ] [ 0, 1, 2 ]');
  await loop.getByRole('button', { name: 'Lock in and run' }).click();
  await expect(loop.getByTestId('verdict')).toContainText('Correct!');

  // Short answer: the snapshot trap.
  const snap = card(page, 'q-closures-snapshot');
  await snap.getByLabel('Your answer').fill('4');
  await snap.getByRole('button', { name: 'Check' }).click();
  await expect(snap.getByTestId('verdict')).toContainText('Not that value.');
  await snap.getByRole('button', { name: 'Try again' }).click();
  await snap.getByLabel('Your answer').fill('2');
  await snap.getByRole('button', { name: 'Check' }).click();
  await expect(snap.getByTestId('verdict')).toContainText('Correct!');

  // Multi-select: partial, then exact.
  const share = card(page, 'q-closures-share');
  await share.getByLabel('b()', { exact: true }).check();
  await share.getByRole('button', { name: 'Check' }).click();
  await expect(share.getByTestId('verdict')).toContainText('Partly right · 50%');
  await share.getByRole('button', { name: 'Try again' }).click();
  await share.getByLabel('a.call(null)').check();
  await share.getByRole('button', { name: 'Check' }).click();
  await expect(share.getByTestId('verdict')).toContainText('Correct!');

  // Spot the error by keyboard.
  const spot = card(page, 'q-closures-handlers');
  await spot.locator('.cm-line', { hasText: "return 'clicked '" }).click();
  await page.keyboard.press('ArrowUp');
  await page.keyboard.press('ArrowUp');
  await expect(spot.getByText('Selected line 3.')).toBeVisible();
  await spot.getByRole('button', { name: 'Check' }).click();
  await expect(spot.getByTestId('verdict')).toContainText('Correct!');

  // Leave two unanswered/wrong to check partial restore: fill_blank wrong.
  const fill = card(page, 'q-closures-fill');
  await fill.getByLabel('Blank 1').fill('const');
  await fill.getByLabel('Blank 2').fill('++');
  await fill.getByRole('button', { name: 'Check' }).click();
  await expect(fill.getByTestId('verdict')).toContainText('Blank 1 is not right yet.');

  await expect(page.getByTestId('lesson-progress')).toContainText('6 of 9 solved');
  await page.screenshot({ path: shot('lesson.png'), fullPage: true });

  // ---- Reload: results, answers, progress and the gotcha all come back.
  await page.reload();
  await expect(page.getByTestId('lesson-progress')).toContainText('6 of 9 solved');
  await expect(page.getByTestId('gotcha')).toBeVisible();
  await expect(card(page, 'q-closures-predict').getByTestId('restored')).toContainText('Your last answer');
  await expect(card(page, 'q-closures-predict').getByTestId('restored')).toContainText('2 attempts');
  await expect(card(page, 'q-closures-predict').getByLabel('Your prediction')).toHaveValue('3 1\n');
  await expect(card(page, 'q-closures-predict').getByTestId('run-output')).toHaveText('3 1');
  await expect(card(page, 'q-closures-mcq').getByLabel('Each call to makeCounter creates a new count variable')).toBeChecked();
  await expect(card(page, 'q-closures-snapshot').getByLabel('Your answer')).toHaveValue('2');
  await expect(card(page, 'q-closures-share').getByLabel('a.call(null)')).toBeChecked();
  await expect(card(page, 'q-closures-handlers').locator('.cm-picked-line')).toContainText('for (var i = 0');
  await expect(card(page, 'q-closures-handlers').getByText('Solved')).toBeVisible();
  await expect(card(page, 'q-closures-fill').getByTestId('verdict')).toContainText('Blank 1 is not right yet.');
  await expect(card(page, 'q-closures-fill').getByLabel('Blank 1')).toHaveValue('const');
  await expect(card(page, 'q-closures-spot').getByTestId('verdict')).toHaveCount(0); // never answered

  // Solving the restored wrong one updates progress.
  await card(page, 'q-closures-fill').getByRole('button', { name: 'Try again' }).click();
  await card(page, 'q-closures-fill').getByLabel('Blank 1').fill('let');
  await card(page, 'q-closures-fill').getByRole('button', { name: 'Check' }).click();
  await expect(page.getByTestId('lesson-progress')).toContainText('7 of 9 solved');

  // Navigating away and back keeps it too.
  await page.goto('/#/track');
  await expect(page.getByTestId('continue-title')).toHaveText('Closures');
  await page.getByRole('button', { name: 'Continue lesson' }).click();
  await expect(page.getByTestId('lesson-progress')).toContainText('7 of 9 solved');
});
