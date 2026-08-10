import { expect, test } from '@playwright/test';

test('content loads and an attempt survives a page reload', async ({ page }) => {
  await page.goto('/#/dev/m1');
  await expect(page.getByTestId('pack-summary')).toContainText('2 concepts · 1 lessons · 23 questions · 3 repos');
  await expect(page.getByTestId('repo-summary')).toContainText('sample-counter: 1 file(s)');
  await expect(page.getByTestId('attempt-count')).toHaveText('0');

  await page.getByRole('button', { name: 'Each call to makeCounter creates a new count variable' }).click();
  await page.getByRole('button', { name: 'count is reset to 0 on every call of the returned function' }).click();
  await expect(page.getByTestId('attempt-count')).toHaveText('2');

  await page.reload();
  await expect(page.getByTestId('attempt-count')).toHaveText('2');
  const items = page.getByTestId('attempt-list').getByRole('listitem');
  await expect(items).toHaveCount(2);
  await expect(items.nth(0)).toContainText('answer 2 · score 0');
  await expect(items.nth(1)).toContainText('answer 0 · score 1');
});
