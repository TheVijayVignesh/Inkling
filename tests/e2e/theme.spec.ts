import { expect, test } from '@playwright/test';

test.use({ viewport: { width: 1280, height: 800 } });

const bgOf = (page: import('@playwright/test').Page) =>
  page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--bg').trim());

test('color theme switches live, applies on every screen, and persists', async ({ page }) => {
  await page.goto('/#/');
  expect(await bgOf(page)).toBe('#ffd84a');

  await page.getByRole('banner').getByRole('button', { name: 'Settings' }).click();
  const group = page.getByRole('group', { name: 'Color theme' });
  await expect(group.getByRole('radio')).toHaveCount(8);
  await expect(group.getByRole('radio', { name: 'Sunday Comics' })).toBeChecked();

  await group.getByText('Lavender').click();
  await expect(group.getByRole('radio', { name: 'Lavender' })).toBeChecked();
  expect(await bgOf(page)).toBe('#dccdf6');

  // Keyboard: arrows move through the radio group.
  await group.getByRole('radio', { name: 'Lavender' }).focus();
  await page.keyboard.press('ArrowRight');
  await expect(group.getByRole('radio', { name: 'Sky Blue' })).toBeChecked();
  expect(await bgOf(page)).toBe('#acdcf5');
  await page.keyboard.press('Escape');

  // The XP fill and primary buttons follow --reward.
  const reward = await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--reward').trim());
  expect(reward).toBe('#ffd84a');

  await page.reload();
  expect(await bgOf(page)).toBe('#acdcf5');
  await page.goto('/#/ide');
  expect(await bgOf(page)).toBe('#acdcf5');
  await expect(page.locator('body')).toHaveCSS('background-color', 'rgb(172, 220, 245)');

  await page.getByRole('banner').getByRole('button', { name: 'Settings' }).click();
  await expect(page.getByRole('radio', { name: 'Sky Blue' })).toBeChecked();
  await page.getByText('Cream').click();
  await page.keyboard.press('Escape');
  await expect(page.locator('body')).toHaveCSS('background-color', 'rgb(245, 236, 215)');
  await page.screenshot({ path: 'test-results/screenshots-${test.info().project.name}/theme-cream-ide.png' });
});

test('mascot poses render for review', async ({ page }) => {
  await page.goto('/#/gallery');
  for (const pose of ['idle', 'cheering', 'thinking', 'sleeping']) {
    await expect(page.locator(`.poses svg[data-pose="${pose}"]`)).toBeVisible();
  }
  await page.locator('.poses').screenshot({ path: 'test-results/screenshots-${test.info().project.name}/mascot-poses.png' });
});
