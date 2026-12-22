import { expect, test, type Page } from '@playwright/test';
import { shot } from './shot';
import { lowContrast } from './contrast';
import { fixturePackOf, seedAttempts, unlockThroughStage3 } from './seed';

test.use({ viewport: { width: 1280, height: 860 } });

const mode = (page: Page) => page.evaluate(() => document.documentElement.dataset.mode);
const openSettings = (page: Page) => page.getByRole('banner').getByRole('button', { name: 'Settings' }).click();

test('Light / Dark / System: switches live, persists, System follows the device, works in The Study', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light' });
  await page.goto('/#/track');
  expect(await mode(page)).toBe('light');
  await openSettings(page);
  const group = page.getByRole('group', { name: 'Appearance' });
  await expect(group.getByRole('radio', { name: 'System' })).toBeChecked();
  await group.getByText('Dark', { exact: true }).click();
  expect(await mode(page)).toBe('dark');
  await expect(page.locator('body')).toHaveCSS('background-color', 'rgb(61, 50, 9)');
  await page.keyboard.press('Escape');

  await page.reload();
  expect(await mode(page)).toBe('dark');
  await page.goto('/#/ide');
  await expect(page.locator('.cm-editor')).toHaveCSS('background-color', 'rgb(23, 22, 28)');
  await expect(page.locator('.cm-content')).toHaveCSS('color', 'rgb(236, 230, 214)');

  // Palettes keep working in dark mode (their dark variant).
  await openSettings(page);
  await page.getByRole('group', { name: 'Color theme' }).getByText('Mint').click();
  await expect(page.locator('body')).toHaveCSS('background-color', 'rgb(18, 58, 50)');
  // System follows the device, live.
  await page.getByRole('group', { name: 'Appearance' }).getByText('System', { exact: true }).click();
  expect(await mode(page)).toBe('light');
  await page.emulateMedia({ colorScheme: 'dark' });
  await expect.poll(() => mode(page)).toBe('dark');
  await expect(page.getByRole('dialog', { name: 'Settings' })).toContainText('now dark');
  await page.keyboard.press('Escape');
  await page.reload();
  expect(await mode(page)).toBe('dark');
  await expect(page.locator('body')).toHaveCSS('background-color', 'rgb(18, 58, 50)');
});

test('dark mode: every visible text passes contrast on every screen, in every color theme; screenshots', async ({ page }) => {
  test.setTimeout(120_000);
  await page.emulateMedia({ colorScheme: 'dark' });
  await unlockThroughStage3(page); // so stage pages, Study and the skill map show real progress
  // C cleared too, so the home map shows every kind of plate: in progress, cleared (gold), not started, not in this build.
  await seedAttempts(page, fixturePackOf('c').questions.map((q) => q.id));
  const screens: [string, string, (p: Page) => Promise<void>][] = [
    ['world-map', '/#/', async (p) => void (await p.getByTestId('continue-link').waitFor())],
    ['home', '/#/track', async (p) => void (await p.getByTestId('continue-title').waitFor())],
    ['stage', '/#/stage?n=3', async (p) => void (await p.getByTestId('stage-status').waitFor())],
    ['stage-1', '/#/stage?n=1', async (p) => void (await p.getByTestId('stage-lessons').waitFor())],
    ['lesson', '/#/lesson?id=lesson-js-closures', async (p) => void (await p.getByTestId('lesson-progress').waitFor())],
    [
      'study',
      '/#/ide?repo=sample-shop&q=q-shop-predict-mixed',
      async (p) => {
        await p.locator('.cm-content').first().waitFor();
        await p.getByLabel('Your prediction').waitFor();
      },
    ],
    ['skill-map', '/#/skills', async (p) => void (await p.getByTestId('achievements').waitFor())],
  ];
  const themes = ['Sunday Comics', 'Pastel Green', 'Lavender', 'Sky Blue', 'Peach', 'Pink', 'Mint', 'Cream'];
  for (const t of themes) {
    await page.goto('/#/track');
    await openSettings(page);
    await page.getByRole('group', { name: 'Color theme' }).getByText(t, { exact: true }).click();
    if (t === 'Sunday Comics') {
      expect(await lowContrast(page), 'settings dialog').toEqual([]);
      await page.screenshot({ path: shot('dark-settings.png') });
    }
    await page.keyboard.press('Escape');
    for (const [name, url, ready] of screens) {
      await page.goto(url);
      await ready(page);
      await page.waitForTimeout(200);
      expect(await lowContrast(page), `${t} · ${name}`).toEqual([]);
      if (t === 'Sunday Comics') {
        await page.evaluate(() => document.fonts.ready);
        await page.screenshot({ path: shot(`dark-${name}.png`), fullPage: name !== 'study' });
      }
    }
    // The home map's plates and strip in this theme's light variant too.
    await page.emulateMedia({ colorScheme: 'light' });
    await page.goto('/#/');
    await page.getByTestId('continue-link').waitFor();
    await page.waitForTimeout(200);
    await expect(page.getByTestId('island-c').locator('.plate')).toHaveAttribute('data-state', 'done');
    expect(await lowContrast(page), `${t} · light · world-map`).toEqual([]);
    await page.emulateMedia({ colorScheme: 'dark' });
  }
  // Interactive states in dark mode: answered checks (picked choice, verdicts, XP badges), toasts, quick-open, console.
  await page.goto('/#/track');
  await openSettings(page);
  await page.getByRole('group', { name: 'Color theme' }).getByText('Sunday Comics', { exact: true }).click();
  await page.keyboard.press('Escape');
  await page.goto('/#/lesson?id=lesson-js-closures');
  const mcq = page.getByTestId('check-q-closures-mcq');
  await mcq.getByRole('button', { name: 'Answer again' }).click();
  await mcq.getByLabel('b() runs before any call to a()').check();
  await mcq.getByRole('button', { name: 'Check' }).click();
  await mcq.getByRole('button', { name: 'Show answer' }).click();
  const fill = page.getByTestId('check-q-closures-fill');
  await fill.getByRole('button', { name: 'Answer again' }).click();
  await fill.getByLabel('Blank 1').fill('var');
  await expect(mcq.getByTestId('xp-earned')).toBeVisible();
  expect(await lowContrast(page), 'answered lesson').toEqual([]);
  await mcq.scrollIntoViewIfNeeded();
  await page.screenshot({ path: shot('dark-answered.png') });
  await page.goto('/#/ide');
  await page.locator('.cm-content').first().waitFor();
  await page.getByRole('tab', { name: 'Console' }).click();
  await page.getByLabel('JavaScript to run').fill("console.log({ a: 1 }); console.warn('careful'); throw new Error('boom')");
  await page.keyboard.press('ControlOrMeta+Enter');
  await expect(page.locator('#bpanel-console .run').last().getByTestId('run-output')).toContainText('boom');
  expect(await lowContrast(page), 'console').toEqual([]);
  await page.keyboard.press('ControlOrMeta+KeyP');
  await page.keyboard.type('cart');
  expect(await lowContrast(page), 'quick open').toEqual([]);
  await page.keyboard.press('Escape');

  // The same scan in light mode (the default theme) guards against regressions from the token split.
  await page.emulateMedia({ colorScheme: 'light' });
  for (const [name, url, ready] of screens) {
    await page.goto(url);
    await ready(page);
    expect(await lowContrast(page), `light · ${name}`).toEqual([]);
  }
});
