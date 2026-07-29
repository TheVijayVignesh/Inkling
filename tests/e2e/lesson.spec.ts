import { expect, test } from '@playwright/test';

test.use({ viewport: { width: 1280, height: 900 } });

test('a full lesson: predict then run, gotcha, checks with retry/answer, attempts recorded', async ({ page }) => {
  await page.goto('/#/');
  await page.getByRole('button', { name: 'Start lesson' }).click();
  await expect(page.getByRole('heading', { name: 'Closures', level: 1 })).toBeVisible();
  await expect(page.getByText('Run the snippet first; the gotcha appears after you see the real output.')).toBeVisible();

  // Predict wrong, see the real output, gotcha unlocks; retry right.
  const predict = page.getByTestId('check-q-closures-predict');
  await predict.getByLabel('Your prediction').fill('1 1');
  await predict.getByRole('button', { name: 'Lock in and run' }).click();
  await expect(predict.getByTestId('verdict')).toContainText('Not quite');
  await expect(predict.getByTestId('run-output')).toHaveText('3 1');
  await expect(page.getByTestId('gotcha')).toContainText('do not share state');
  await predict.getByRole('button', { name: 'Try again' }).click();
  await predict.getByLabel('Your prediction').fill('3 1\n');
  await predict.getByRole('button', { name: 'Lock in and run' }).click();
  await expect(predict.getByTestId('verdict')).toContainText('Correct!');

  // MCQ: wrong, hint, show answer, retry.
  const mcq = page.getByTestId('check-q-closures-mcq');
  await mcq.getByLabel('b() runs before any call to a()').check();
  await mcq.getByRole('button', { name: 'Check' }).click();
  await expect(mcq.getByTestId('verdict')).toContainText('Not quite');
  await mcq.getByRole('button', { name: 'Show answer' }).click();
  await expect(mcq.locator('.choice.right')).toContainText('Each call to makeCounter creates a new count variable');
  await mcq.getByRole('button', { name: 'Try again' }).click();
  await mcq.getByRole('button', { name: /Show hint/ }).click();
  await expect(mcq.getByRole('list', { name: 'Hints' })).toContainText('executed');
  await mcq.getByLabel('Each call to makeCounter creates a new count variable').check();
  await mcq.getByRole('button', { name: 'Check' }).click();
  await expect(mcq.getByTestId('verdict')).toContainText('Correct!');

  // Fill in the blanks.
  const fill = page.getByTestId('check-q-closures-fill');
  await fill.getByLabel('Blank 1').fill('const');
  await fill.getByLabel('Blank 2').fill('++');
  await fill.getByRole('button', { name: 'Check' }).click();
  await expect(fill.getByTestId('verdict')).toContainText('Blank 1 is not right yet.');
  await fill.getByRole('button', { name: 'Try again' }).click();
  await fill.getByLabel('Blank 1').fill('let');
  await fill.getByRole('button', { name: 'Check' }).click();
  await expect(fill.getByTestId('verdict')).toContainText('Correct!');

  // Spot the error: keyboard picks a line.
  const spot = page.getByTestId('check-q-closures-spot');
  await spot.locator('.cm-line', { hasText: 'count += 1;' }).click();
  await expect(spot.getByText('Selected line 4.')).toBeVisible();
  await page.keyboard.press('ArrowUp');
  await page.keyboard.press('ArrowUp');
  await page.keyboard.press('ArrowUp');
  await expect(spot.getByText('Selected line 1.')).toBeVisible();
  await expect(spot.locator('.cm-picked-line')).toHaveText('let count = 0;');
  await spot.getByRole('button', { name: 'Check' }).click();
  await expect(spot.getByTestId('verdict')).toContainText('Correct!');

  await expect(page.getByTestId('lesson-progress')).toContainText('4 of 4 correct');
  await page.screenshot({ path: 'test-results/screenshots-${test.info().project.name}/lesson.png', fullPage: true });

  // Every submission was stored (2 + 2 + 2 + 1), with hints counted.
  await page.goto('/#/dev/m1');
  await expect(page.getByTestId('attempt-count')).toHaveText('7');
  await page.goto('/#/');
  await expect(page.getByTestId('continue-title')).toHaveText('Pick up: Closures');
});
