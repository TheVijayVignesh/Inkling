import { expect, test, type Page } from '@playwright/test';
import { shot } from './shot';
import { seedSolved } from './seed';
import { lowContrast } from './contrast';

test.use({ viewport: { width: 1280, height: 860 } });

const WARDROBE = '/#/wardrobe';
const BOSS = '/#/boss?id=boss-phantom-fine';
const earn = (page: Page) => seedSolved(page, (q) => q.stage <= 3); // lots of XP, Stage 1 cleared, a first mastery
const balance = async (page: Page) => Number((await page.getByTestId('wardrobe-balance').locator('strong').innerText()).trim());
async function choose(page: Page, who: 'inkling' | 'shadow') {
  await page.locator('label.choice').filter({ has: page.getByTestId(`char-${who}`) }).click();
  await expect(page.getByTestId(`char-${who}`)).toBeChecked();
}
const openSettings = (page: Page) => page.getByRole('banner').getByRole('button', { name: 'Settings' }).click();

async function buy(page: Page, id: string, price: number) {
  const before = await balance(page);
  await page.getByTestId(`buy-${id}`).click();
  await expect(page.getByTestId('buy-dialog')).toContainText(`Price ${price} Ink Drops. You have ${before}; after buying you will have ${before - price}.`);
  await page.getByTestId('confirm-buy').click();
  await expect(page.getByTestId('buy-dialog')).toBeHidden();
  await expect(page.getByTestId(`item-${id}`)).toHaveAttribute('data-state', 'owned');
  expect(await balance(page)).toBe(before - price);
}
async function wear(page: Page, id: string) {
  await page.getByTestId(`wear-${id}`).click();
  await expect(page.getByTestId(`item-${id}`)).toHaveAttribute('data-state', 'equipped');
}

test('the Ink Drop count shows in the top bar; short on drops means a disabled Buy with the shortfall', async ({ page }) => {
  await page.goto(WARDROBE);
  await expect(page.getByTestId('ink-drops')).toHaveAccessibleName('Ink Drops: 0. Open the wardrobe');
  await expect(page.getByTestId('item-hat-newsboy')).toHaveAttribute('data-state', 'short');
  await expect(page.getByTestId('item-hat-newsboy')).toContainText('35 Ink Drops · Need 35 more');
  await expect(page.getByTestId('buy-hat-newsboy')).toBeDisabled();
  await expect(page.getByTestId('item-hat-crown')).toHaveAttribute('data-state', 'locked');
  await expect(page.getByTestId('item-hat-crown')).toContainText('Locked');
  await page.goto('/#/');
  await page.getByTestId('home-wardrobe').click();
  await expect(page).toHaveURL(/#\/wardrobe$/);
});

test('earn, buy and wear for both characters; they show on home and in a boss fight (Shadow attacks with its weapon); all kept after reload', async ({ page }) => {
  await earn(page);
  await page.goto(WARDROBE);
  await expect(page.getByTestId('ink-drops')).toBeVisible();
  const start = await balance(page);
  expect(start).toBeGreaterThanOrEqual(85); // the test-fixture pack is small: about 990 XP
  await expect(page.getByTestId('ink-drops')).toContainText(String(start));
  // Earned items arrive with their achievements (Stage 1 cleared, first concept mastered).
  await expect(page.getByTestId('item-hat-crown')).toHaveAttribute('data-state', 'owned');
  await expect(page.getByTestId('item-held-quill')).toHaveAttribute('data-state', 'owned');
  await expect(page.getByTestId('item-neck-scarf')).toHaveAttribute('data-state', 'locked');

  // Inkling.
  await buy(page, 'hat-newsboy', 35);
  await wear(page, 'hat-newsboy');
  await wear(page, 'hat-crown'); // one item per slot: the crown replaces the cap
  await expect(page.getByTestId('item-hat-newsboy')).toHaveAttribute('data-state', 'owned');
  await wear(page, 'hat-newsboy');
  await expect(page.getByTestId('wearing').locator('[data-slot="hat"]')).toContainText('Newsboy cap');
  await expect(page.getByTestId('wardrobe-preview').locator('svg')).toHaveAttribute('data-outfit', 'hat-newsboy');
  await page.screenshot({ path: shot('wardrobe-inkling.png'), fullPage: true });

  // Shadow: the cloud can be bought any time but needs the Monkey King mail.
  await choose(page, 'shadow');
  await expect(page.getByTestId('wardrobe-preview').locator('svg.shadow')).toBeVisible();
  await buy(page, 'sword', 50);
  await wear(page, 'sword');
  await expect(page.getByTestId('shadow-notes')).toContainText('Attack in boss fights: slash.');
  await page.getByRole('button', { name: 'Rest' }).click();
  await expect(page.getByRole('button', { name: 'Rest' })).toHaveAttribute('aria-pressed', 'true');
  await page.screenshot({ path: shot('wardrobe-shadow.png'), fullPage: true });
  const after = await balance(page);
  expect(after).toBe(start - 35 - 50);

  // Home shows the chosen character in its outfit.
  await page.goto('/#/');
  await expect(page.getByTestId('continue').locator('svg.shadow')).toHaveAttribute('data-outfit', /sword/);
  await expect(page.getByTestId('ink-drops')).toContainText(String(after));

  // Boss fight: the hit plays Shadow's slash.
  await page.goto(BOSS);
  await page.getByRole('button', { name: /Start the fight|Fight again/ }).click();
  const bar = page.getByTestId('boss-bar');
  await expect(bar.locator('svg.shadow[data-pose="fighting"]')).toHaveCount(1);
  await page.getByRole('tree', { name: 'Files' }).getByRole('treeitem', { name: 'policy.js' }).click();
  await page.locator('.cm-lineNumbers .cm-gutterElement').filter({ hasText: /^8$/ }).click();
  await page.keyboard.press('Alt+KeyP');
  await page.locator('#ide-right').getByRole('button', { name: 'Submit location' }).click();
  await expect(bar.locator('[data-anim="strike"]')).toHaveCount(1);
  await expect(bar).toContainText('BOSS HP 85/100');
  await expect(bar.locator('[data-anim="punch"]')).toHaveCount(0);
  await page.screenshot({ path: shot('wardrobe-boss-shadow.png') });

  // Everything is kept after a reload.
  await page.goto(WARDROBE);
  await page.reload();
  await expect(page.getByTestId('char-shadow')).toBeChecked();
  await expect.poll(() => balance(page)).toBe(after);
  await expect(page.getByTestId('item-sword')).toHaveAttribute('data-state', 'equipped');
  await choose(page, 'inkling');
  await expect(page.getByTestId('item-hat-newsboy')).toHaveAttribute('data-state', 'equipped');
});

test('the Somersault Cloud can be bought any time but says it needs the Monkey King mail', async ({ page }) => {
  await earn(page);
  await page.goto(WARDROBE);
  await choose(page, 'shadow');
  await expect(page.getByTestId('item-wukong-cloud')).toContainText('Needs Monkey King mail.');
  await buy(page, 'wukong-cloud', 90);
  await wear(page, 'wukong-cloud');
  await expect(page.getByTestId('shadow-notes')).toContainText('only shows with the Monkey King mail');
  await expect(page.getByTestId('wearing').locator('[data-slot="mount"]')).toContainText('Somersault Cloud');
});

test('reduced motion: the strike frame shows without playback, then the stance', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await earn(page);
  await page.goto(WARDROBE);
  await choose(page, 'shadow');
  await buy(page, 'hammer', 70);
  await wear(page, 'hammer');
  await page.goto(BOSS);
  await page.getByRole('button', { name: /Start the fight|Fight again/ }).click();
  await page.getByRole('tree', { name: 'Files' }).getByRole('treeitem', { name: 'policy.js' }).click();
  await page.locator('.cm-lineNumbers .cm-gutterElement').filter({ hasText: /^8$/ }).click();
  await page.keyboard.press('Alt+KeyP');
  await page.locator('#ide-right').getByRole('button', { name: 'Submit location' }).click();
  await expect(page.getByTestId('boss-bar')).toContainText('POW!');
  await expect(page.getByTestId('boss-bar').locator('svg.shadow')).toHaveCount(1);
});

test('Reset progress keeps items and zeroes the balance; Reset wardrobe clears them', async ({ page }) => {
  await earn(page);
  await page.goto(WARDROBE);
  await buy(page, 'hat-propeller', 55);
  await wear(page, 'hat-propeller');
  await choose(page, 'shadow');
  await buy(page, 'ninja-helm', 40);
  await wear(page, 'ninja-helm');
  await choose(page, 'inkling');

  await openSettings(page);
  await expect(page.getByRole('group', { name: 'Character' }).getByRole('radio', { name: 'Inkling' })).toBeChecked();
  await page.getByRole('button', { name: 'Reset progress…' }).click();
  await page.getByRole('alertdialog').getByRole('button', { name: 'Yes, reset progress' }).click();
  await expect(page.getByTestId('header-stats')).toContainText('XP 0 · LV 1'); // reset done, page reloaded
  await page.goto(WARDROBE);
  expect(await balance(page)).toBe(0);
  await expect(page.getByTestId('item-hat-propeller')).toHaveAttribute('data-state', 'equipped');
  await expect(page.getByTestId('item-hat-crown')).toHaveAttribute('data-state', 'owned'); // earned items stay
  await choose(page, 'shadow');
  await expect(page.getByTestId('item-ninja-helm')).toHaveAttribute('data-state', 'equipped');

  await openSettings(page);
  await page.getByTestId('reset-wardrobe').click();
  await page.getByRole('alertdialog').getByRole('button', { name: 'Yes, reset wardrobe' }).click();
  await expect(page.getByRole('alertdialog')).toBeHidden();
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('item-ninja-helm')).toHaveAttribute('data-state', 'short');
  await choose(page, 'inkling');
  await expect(page.getByTestId('item-hat-propeller')).toHaveAttribute('data-state', 'short');
  await expect(page.getByTestId('item-hat-crown')).toHaveAttribute('data-state', 'locked'); // no achievements after the reset
  await expect(page.getByTestId('wearing').locator('[data-slot="hat"]')).toContainText('No hat');
  await page.reload();
  await expect(page.getByTestId('item-hat-propeller')).toHaveAttribute('data-state', 'short');
});

test('Settings: the character choice applies at once and is kept', async ({ page }) => {
  await page.goto('/#/');
  await expect(page.getByTestId('continue').locator('svg.mascot')).toHaveCount(1);
  await openSettings(page);
  await page.getByTestId('settings-char-shadow').check({ force: true });
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('continue').locator('svg.shadow')).toHaveCount(1);
  await page.reload();
  await expect(page.getByTestId('continue').locator('svg.shadow')).toHaveCount(1);
});

test('keyboard: a card can be bought and worn without a mouse', async ({ page }) => {
  await earn(page);
  await page.goto(WARDROBE);
  await page.getByTestId('buy-eyes-spectacles').focus();
  await page.keyboard.press('Enter');
  await expect(page.getByTestId('buy-dialog')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Cancel' })).toBeFocused();
  await page.getByTestId('confirm-buy').focus(); // Safari does not Tab to buttons by default
  await page.keyboard.press('Enter');
  await expect(page.getByTestId('item-eyes-spectacles')).toHaveAttribute('data-state', 'owned');
  await page.getByTestId('wear-eyes-spectacles').focus();
  await page.keyboard.press('Enter');
  await expect(page.getByTestId('item-eyes-spectacles')).toHaveAttribute('data-state', 'equipped');
});

test('the wardrobe passes the contrast scan in dark and light mode, both characters, and fits 375 px', async ({ page }) => {
  await earn(page);
  for (const scheme of ['dark', 'light'] as const) {
    await page.emulateMedia({ colorScheme: scheme });
    await page.goto(WARDROBE);
    for (const who of ['inkling', 'shadow'] as const) {
      await choose(page, who);
      await page.evaluate(() => document.fonts.ready);
      expect(await lowContrast(page), `${scheme} ${who}`).toEqual([]);
    }
    await openSettings(page);
    expect(await lowContrast(page), `${scheme} settings`).toEqual([]);
    await page.keyboard.press('Escape');
  }
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.goto(WARDROBE);
  await page.screenshot({ path: shot('dark-wardrobe.png'), fullPage: true });

  await page.setViewportSize({ width: 375, height: 800 });
  for (const who of ['inkling', 'shadow'] as const) {
    await choose(page, who);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow, `${who} horizontal overflow`).toBeLessThanOrEqual(0);
    await expect(page.getByTestId('ink-drops')).toBeVisible();
  }
  await page.screenshot({ path: shot('wardrobe-375.png'), fullPage: true });
});
