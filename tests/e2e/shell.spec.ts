import { expect, test, type Page } from '@playwright/test';
import { shot } from './shot';


test.use({ viewport: { width: 1280, height: 800 } });

async function sep(page: Page, name: string) {
  const el = page.getByRole('separator', { name });
  return { el, now: async () => Number(await el.getAttribute('aria-valuenow')) };
}

test('gallery renders the five core components', async ({ page }) => {
  await page.goto('/#/gallery');
  await expect(page.getByRole('heading', { name: 'Component gallery' })).toBeVisible();

  // InkButton
  await page.getByRole('button', { name: 'Primary', exact: true }).click();
  await page.getByRole('button', { name: 'Secondary', exact: true }).click();
  await expect(page.getByTestId('press-count')).toHaveText('Pressed 2 times');
  await expect(page.getByRole('button', { name: 'Disabled' })).toBeDisabled();

  // ComicBadge, PaperPanel
  await expect(page.getByText('Reward', { exact: true })).toBeVisible();
  await expect(page.getByRole('region', { name: 'PaperPanel' })).toBeVisible();

  // XPBar
  const xp = page.getByRole('progressbar', { name: 'Level 3 progress' });
  await expect(xp).toHaveAttribute('aria-valuenow', '70');
  await page.getByRole('button', { name: '+40 XP' }).click();
  await expect(xp).toHaveAttribute('aria-valuenow', '110');

  // BossHPBar
  const hp = page.getByRole('progressbar', { name: 'Demo boss HP' });
  await page.getByRole('button', { name: 'Hit −30' }).click();
  await expect(hp).toHaveAttribute('aria-valuetext', '70 of 100 HP');

  await page.getByRole('button', { name: 'Reset' }).click();
  await page.getByRole('button', { name: 'Heal' }).click();
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: shot('m2-gallery.png'), fullPage: true });
});

test('IDE panes resize by keyboard and pointer, and sizes survive reload', async ({ page }) => {
  await page.goto('/#/ide');
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await expect(page.getByTestId('editor-box')).toContainText('export function main()');
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: shot('m2-ide-default.png') });

  const left = await sep(page, 'Resize file tree');
  const right = await sep(page, 'Resize task panel');
  const bottom = await sep(page, 'Resize bottom panel');
  // The bottom pane's height is automatic until it is dragged: a share of the window, never the old fixed 180.
  const auto = await bottom.now();
  expect(auto).toBeGreaterThanOrEqual(180);
  expect([await left.now(), await right.now()]).toEqual([240, 320]);

  // Keyboard: arrows step 16px, Shift x4, Home/End jump to limits.
  await left.el.focus();
  await page.keyboard.press('ArrowRight');
  expect(await left.now()).toBe(256);
  await page.keyboard.press('Shift+ArrowLeft');
  expect(await left.now()).toBe(192);
  await page.keyboard.press('Home');
  expect(await left.now()).toBe(160);

  await right.el.focus();
  await page.keyboard.press('ArrowLeft'); // right pane grows when its splitter moves left
  expect(await right.now()).toBe(336);

  await bottom.el.focus();
  await page.keyboard.press('ArrowUp'); // bottom pane grows when its splitter moves up
  expect(await bottom.now()).toBe(auto + 16);
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('learning.ide.panes.v1') ?? '{}').bottom)).toBe(auto + 16);

  // End never squeezes the center below its minimum.
  await right.el.focus();
  await page.keyboard.press('End');
  const center = await page.getByTestId('pane-center').boundingBox();
  expect(center!.width).toBeGreaterThanOrEqual(280);
  await page.keyboard.press('Home');

  // Pointer drag.
  const box = (await left.el.boundingBox())!;
  const x = box.x + box.width / 2;
  const y = box.y + box.height / 2;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + 60, y, { steps: 5 });
  await page.mouse.up();
  expect(await left.now()).toBe(220);
  expect((await page.getByTestId('pane-left').boundingBox())!.width).toBe(220);

  await page.reload();
  expect([await left.now(), await right.now(), await bottom.now()]).toEqual([220, 220, auto + 16]);
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: shot('m2-ide-resized.png') });
});

test('settings gear opens a dialog from every screen and returns focus', async ({ page }) => {
  for (const route of ['/#/', '/#/ide', '/#/gallery']) {
    await page.goto(route);
    const gear = page.getByRole('banner').getByRole('button', { name: 'Settings' });
    await gear.click();
    const dialog = page.getByRole('dialog', { name: 'Settings' });
    await expect(dialog).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
    await expect(gear).toBeFocused();
  }
});

test('Settings returns focus to the new header when the Study finishes loading', async ({ page }) => {
  let release!: () => void;
  const loading = new Promise<void>((resolve) => (release = resolve));
  await page.route(/IdePage-.*\.js$/, async (route) => {
    await loading;
    await route.continue();
  });
  await page.goto('/#/');
  await expect(page.getByTestId('world-map')).toBeVisible();
  await page.goto('/#/ide');
  const gear = page.getByRole('banner').getByRole('button', { name: 'Settings' });
  try {
    await expect(page.locator('.route-loading')).toBeVisible();
    await gear.click();
    await expect(page.getByRole('dialog', { name: 'Settings' })).toBeVisible();
  } finally {
    release();
  }
  await expect(page.locator('header h1')).toHaveText('The Study');
  await page.keyboard.press('Escape');
  await expect(page.locator('.cm-content').first()).toBeVisible();
  await expect(gear).toBeFocused();
});

test('unknown routes show a not-found page', async ({ page }) => {
  await page.goto('/#/nope');
  await expect(page.getByRole('heading', { name: 'Page not found' })).toBeVisible();
});

test('route changes set the title, reset scroll and focus the new heading', async ({ page }) => {
  await page.goto('/#/');
  await expect(page).toHaveTitle('Inkling');
  await page.getByTestId('nav-store').click();
  await expect(page).toHaveTitle('Wardrobe · Inkling');
  await expect(page.getByTestId('nav-store')).toHaveAttribute('aria-current', 'page');
  await expect(page.getByTestId('nav-store')).toHaveText('Wardrobe');
  // The page's h1 (or its main region while it has none).
  await expect.poll(() => page.evaluate(() => document.activeElement?.tagName)).toMatch(/^(H1|MAIN)$/);
  expect(await page.evaluate(() => window.scrollY)).toBe(0);
});

test('settings has a header close button and closes when the route changes', async ({ page }) => {
  await page.goto('/#/track');
  await page.getByRole('banner').getByRole('button', { name: 'Settings' }).click();
  const dialog = page.getByRole('dialog', { name: 'Settings' });
  await dialog.getByRole('button', { name: 'Close settings' }).click();
  await expect(dialog).toBeHidden();
  await page.getByRole('banner').getByRole('button', { name: 'Settings' }).click();
  await expect(dialog).toBeVisible();
  await page.evaluate(() => (location.hash = '#/skills'));
  await expect(dialog).toBeHidden();
});

test('the header fits a 320px phone without sideways scrolling', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await page.goto('/#/track');
  await expect(page.getByTestId('header-stats')).toBeVisible();
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow).toBeLessThanOrEqual(0);
});
