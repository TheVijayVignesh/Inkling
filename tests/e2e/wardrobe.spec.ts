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

const tile = (page: Page, id: string) => page.getByTestId(`item-${id}`);
const closeCard = (page: Page) => page.getByTestId('card-close').click();

async function buy(page: Page, id: string, price: number) {
  const before = await balance(page);
  await tile(page, id).click();
  await page.getByTestId('card-buy').click();
  await expect(page.getByTestId('buy-text')).toContainText(`for ${price} Ink Drops? You have ${before}; after buying you will have ${before - price}.`);
  await page.getByTestId('card-confirm').click();
  await expect(page.getByTestId('card-state')).toContainText('Owned');
  await closeCard(page);
  await expect(tile(page, id)).toHaveAttribute('data-state', 'owned');
  expect(await balance(page)).toBe(before - price);
}
async function wear(page: Page, id: string) {
  await tile(page, id).click();
  await page.getByTestId('card-wear').click();
  await closeCard(page);
  await expect(tile(page, id)).toHaveAttribute('data-state', 'equipped');
}

test('the Ink Drop count shows in the top bar; short on drops means a disabled Buy with the shortfall', async ({ page }) => {
  await page.goto(WARDROBE);
  await expect(page.getByTestId('ink-drops')).toHaveAccessibleName('Ink Drops: 0. Open the wardrobe');
  await expect(page.getByTestId('item-hat-newsboy')).toHaveAttribute('data-state', 'short');
  await expect(page.getByTestId('item-hat-newsboy')).toContainText('35 Ink Drops');
  await expect(page.getByTestId('item-hat-newsboy')).toContainText('Need 35 more');
  await page.getByTestId('item-hat-newsboy').click();
  await expect(page.getByTestId('card-buy')).toBeDisabled();
  await expect(page.getByTestId('card-try')).toBeEnabled();
  await expect(page.getByTestId('card-lore')).not.toBeEmpty();
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('item-hat-crown')).toHaveAttribute('data-state', 'locked');
  await expect(page.getByTestId('item-hat-crown')).toContainText('Locked');
  await page.getByTestId('item-hat-crown').click();
  await expect(page.getByTestId('item-card')).toContainText('Earned by clearing Stage 1');
  await page.keyboard.press('Escape');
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
  await tile(page, 'sword').click();
  await expect(page.getByTestId('item-card')).toContainText('Attack: slash');
  await closeCard(page);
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

test('the Somersault can be bought any time but says it needs the Monkey King mail', async ({ page }) => {
  await earn(page);
  await page.goto(WARDROBE);
  await choose(page, 'shadow');
  await tile(page, 'wukong-cloud').click();
  await expect(page.getByTestId('item-card')).toContainText('Needs Monkey King mail to show.');
  await closeCard(page);
  await buy(page, 'wukong-cloud', 90);
  await wear(page, 'wukong-cloud');
  await expect(page.getByTestId('wearing').locator('[data-slot="mount"]')).toContainText('Somersault');
});

test('Try: one item or a whole set on the pedestal, without buying or wearing; Stop trying restores', async ({ page }) => {
  await earn(page);
  await page.goto(WARDROBE);
  const figure = page.getByTestId('wardrobe-preview').locator('svg');
  await expect(page.getByTestId('trying')).toHaveCount(0);
  await tile(page, 'hat-propeller').click();
  await page.getByTestId('card-try').click();
  await closeCard(page);
  await expect(figure).toHaveAttribute('data-outfit', 'hat-propeller');
  await expect(page.getByTestId('trying')).toContainText('Propeller beanie');
  await expect(tile(page, 'hat-propeller')).toHaveAttribute('data-state', 'buyable'); // still not bought or worn
  await expect(page.getByTestId('wearing').locator('[data-slot="hat"]')).toContainText('Propeller beanie');
  await expect(page.getByTestId('wearing').locator('[data-slot="hat"]')).toContainText('Trying');
  expect(await balance(page)).toBeGreaterThan(0);
  await page.getByTestId('stop-trying').click();
  await expect(figure).toHaveAttribute('data-outfit', '');
  await expect(page.getByTestId('wearing').locator('[data-slot="hat"]')).toContainText('No hat');

  await choose(page, 'shadow');
  await page.getByTestId('tryset-dragon').click();
  await expect(page.getByTestId('wardrobe-preview').locator('svg.shadow')).toHaveAttribute('data-outfit', 'dragon-helm dragon-armour dragon-gauntlets dragon-boots');
  await page.getByTestId('tryset-wukong').click(); // the whole Wukong set includes the Somersault
  await expect(page.getByTestId('wardrobe-preview').locator('svg.shadow')).toHaveAttribute('data-outfit', 'wukong-helm wukong-armour wukong-gauntlets wukong-boots wukong-cloud');
  await page.getByTestId('tryset-dragon').click();
  await tile(page, 'scythe').click();
  await page.getByTestId('card-try').click();
  await closeCard(page);
  await expect(page.getByTestId('trying')).toContainText('Scythe');
  await expect(page.getByTestId('wearing').locator('[data-slot="weapon"]')).toContainText('Scythe');
  await expect(page.getByTestId('wearing').locator('[data-slot="armour"]')).toContainText('Dragon scale armour');
  await page.getByTestId('untry-weapon').click();
  await expect(page.getByTestId('wearing').locator('[data-slot="weapon"]')).toContainText('Fists');
  await tile(page, 'scythe').click();
  await page.getByTestId('card-try').click();
  await closeCard(page);
  await page.screenshot({ path: shot('wardrobe-try-set.png'), fullPage: true });
  await choose(page, 'inkling'); // switching character drops the trial
  await expect(page.getByTestId('trying')).toHaveCount(0);
});

test('Fight plays the whole attack animation (Shadow with its weapon, Inkling a punch), not one frame', async ({ page }) => {
  await earn(page);
  await page.goto(WARDROBE);
  await choose(page, 'shadow');
  await buy(page, 'hammer', 70);
  await wear(page, 'hammer');
  // Inkling: the punch animation runs on the figure.
  await choose(page, 'inkling');
  await page.getByTestId('pose-fighting').click();
  await expect(page.getByTestId('wardrobe-preview').locator('.punch')).toHaveCount(1);
  await choose(page, 'shadow');
  const svg = page.getByTestId('wardrobe-preview').locator('svg.shadow');
  const before = await svg.innerHTML();
  await page.getByTestId('pose-fighting').click();
  // Sample the figure while the attack plays: several different frames, then back to the stance.
  const seen = new Set<string>();
  for (let i = 0; i < 12; i++) {
    seen.add(await svg.innerHTML());
    await page.waitForTimeout(60);
  }
  expect(seen.size).toBeGreaterThan(3);
  await page.waitForTimeout(1200);
  const after = await svg.innerHTML();
  await page.getByTestId('pose-fighting').click(); // replay
  await page.waitForTimeout(120);
  expect(await svg.innerHTML()).not.toBe(after);
  expect(before).not.toBe(after); // idle stance vs fighting stance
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

test('keyboard: an item can be opened, bought and worn without a mouse', async ({ page }) => {
  await earn(page);
  await page.goto(WARDROBE);
  await tile(page, 'eyes-spectacles').focus(); // Safari does not Tab to buttons by default
  await page.keyboard.press('Enter');
  await expect(page.getByTestId('item-card')).toBeVisible();
  await page.getByTestId('card-buy').focus();
  await page.keyboard.press('Enter');
  await page.getByTestId('card-confirm').focus();
  await page.keyboard.press('Enter');
  await expect(page.getByTestId('card-state')).toContainText('Owned');
  await page.getByTestId('card-wear').focus();
  await page.keyboard.press('Enter');
  await expect(page.getByTestId('card-state')).toContainText('Equipped');
  await page.keyboard.press('Escape');
  await expect(tile(page, 'eyes-spectacles')).toBeFocused();
  await expect(tile(page, 'eyes-spectacles')).toHaveAttribute('data-state', 'equipped');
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
    await choose(page, 'inkling');
    await tile(page, 'hat-propeller').click();
    expect(await lowContrast(page), `${scheme} item card`).toEqual([]);
    await page.keyboard.press('Escape');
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
