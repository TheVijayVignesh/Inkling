import { expect, test, type Page } from '@playwright/test';
import { shot } from './shot';
import { seedDrops, seedLegacyWardrobe, seedOwned, seedSolved } from './seed';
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
  await expect(page.getByTestId('item-hat-newsboy')).toContainText('45 Ink Drops');
  await expect(page.getByTestId('item-hat-newsboy')).toContainText('Need 45 more');
  await expect(page.getByTestId('item-hat-newsboy')).toHaveAttribute('data-tier', 'common');
  await expect(page.getByTestId('item-hat-newsboy')).toContainText('Common');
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
  await page.goto('/#/track');
  await page.getByTestId('nav-store').click();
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
  await buy(page, 'hat-newsboy', 45);
  await wear(page, 'hat-newsboy');

  await choose(page, 'shadow');
  await expect(page.getByTestId('wardrobe-preview').locator('svg.shadow')).toBeVisible();
  await buy(page, 'sword', 45);
  await wear(page, 'sword');
  const after = await balance(page);
  expect(after).toBe(start - 45 - 45);

  // Home shows the chosen character in its outfit.
  await page.goto('/#/track');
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

// Keep the full-page documentation renders out of the cross-screen purchase and persistence test.
test('Inkling replaces the cap with the crown and can wear the cap again', async ({ page }) => {
  await earn(page);
  await page.goto(WARDROBE);
  await buy(page, 'hat-newsboy', 45);
  await wear(page, 'hat-newsboy');
  await wear(page, 'hat-crown'); // one item per slot: the crown replaces the cap
  await expect(page.getByTestId('item-hat-newsboy')).toHaveAttribute('data-state', 'owned');
  await wear(page, 'hat-newsboy');
  await expect(page.getByTestId('wearing').locator('[data-slot="hat"]')).toContainText('Newsboy cap');
  await expect(page.getByTestId('wardrobe-preview').locator('svg')).toHaveAttribute('data-outfit', 'hat-newsboy');
  await page.screenshot({ path: shot('wardrobe-inkling.png'), fullPage: true });
});

test('Shadow shows the equipped sword attack and the Rest pose', async ({ page }) => {
  await earn(page);
  await page.goto(WARDROBE);
  await choose(page, 'shadow');
  await buy(page, 'sword', 45);
  await wear(page, 'sword');
  await tile(page, 'sword').click();
  await expect(page.getByTestId('item-card')).toContainText('Attack: slash');
  await closeCard(page);
  await page.getByRole('button', { name: 'Rest' }).click();
  await expect(page.getByRole('button', { name: 'Rest' })).toHaveAttribute('aria-pressed', 'true');
  await page.screenshot({ path: shot('wardrobe-shadow.png'), fullPage: true });
});

test('the Somersault is sold once the whole Heavenbreaker set is owned', async ({ page }) => {
  await earn(page);
  await page.goto(WARDROBE);
  await choose(page, 'shadow');
  await tile(page, 'wukong-cloud').click();
  await expect(page.getByTestId('card-mount-note')).toContainText('Own all four Heavenbreaker pieces');
  await expect(page.getByTestId('card-buy')).toBeDisabled();
  await closeCard(page);
  await seedOwned(page, setIds('wukong'), {});
  await seedDrops(page, 400);
  await page.goto(WARDROBE);
  await choose(page, 'shadow');
  await buy(page, 'wukong-cloud', 365);
  await wear(page, 'wukong-cloud');
  await expect(page.getByTestId('wearing').locator('[data-slot="mount"]')).toContainText('Somersault');
});

test('Try: one item or a whole set on the pedestal, without buying or wearing; Stop trying restores', async ({ page }) => {
  await earn(page);
  await page.goto(WARDROBE);
  const figure = page.getByTestId('wardrobe-preview').locator('svg');
  await expect(page.getByTestId('trying')).toHaveCount(0);
  await tile(page, 'hat-flower').click();
  await page.getByTestId('card-try').click();
  await expect(page.getByTestId('item-card')).toBeHidden(); // Try closes the card so the preview is in view
  await expect(page.getByTestId('wardrobe-status')).toContainText('Trying on Flower crown');
  await expect(figure).toHaveAttribute('data-outfit', 'hat-flower');
  await expect(page.getByTestId('trying')).toContainText('Flower crown');
  await expect(tile(page, 'hat-flower')).toHaveAttribute('data-state', 'buyable'); // still not bought or worn
  await expect(page.getByTestId('wearing').locator('[data-slot="hat"]')).toContainText('Flower crown');
  await expect(page.getByTestId('wearing').locator('[data-slot="hat"]')).toContainText('Trying');
  expect(await balance(page)).toBeGreaterThan(0);
  await page.getByTestId('stop-trying').click();
  await expect(figure).toHaveAttribute('data-outfit', '');
  await expect(page.getByTestId('wearing').locator('[data-slot="hat"]')).toContainText('No hat');

  await choose(page, 'shadow');
  await page.getByTestId('tryset-dragon').click();
  // A whole set includes its mount.
  await expect(page.getByTestId('wardrobe-preview').locator('svg.shadow')).toHaveAttribute('data-outfit', 'dragon-helm dragon-armour dragon-gauntlets dragon-boots dragon-mount');
  await page.getByTestId('tryset-wukong').click();
  await expect(page.getByTestId('wardrobe-preview').locator('svg.shadow')).toHaveAttribute('data-outfit', 'wukong-helm wukong-armour wukong-gauntlets wukong-boots wukong-cloud');
  await page.getByTestId('tryset-dragon').click();
  await tile(page, 'scythe').click();
  await page.getByTestId('card-try').click();
  await expect(page.getByTestId('trying')).toContainText('Scythe');
  await expect(page.getByTestId('wearing').locator('[data-slot="weapon"]')).toContainText('Scythe');
  await expect(page.getByTestId('wearing').locator('[data-slot="armour"]')).toContainText('Dragon scale armour');
  await page.getByTestId('untry-weapon').click();
  await expect(page.getByTestId('wearing').locator('[data-slot="weapon"]')).toContainText('Fists');
  await tile(page, 'scythe').click();
  await page.getByTestId('card-try').click();
  await page.screenshot({ path: shot('wardrobe-try-set.png'), fullPage: true });
  await choose(page, 'inkling'); // switching character drops the trial
  await expect(page.getByTestId('trying')).toHaveCount(0);
});

test('Fight plays the whole attack animation (Shadow with its weapon, Inkling a punch), not one frame', async ({ page }) => {
  const start = new Date();
  await page.clock.install({ time: start });
  await earn(page);
  await seedDrops(page, 200); // the hammer (115) costs more than the fixture pack pays
  await page.goto(WARDROBE);
  await choose(page, 'shadow');
  await buy(page, 'hammer', 115);
  await wear(page, 'hammer');
  // Inkling: the punch animation runs on the figure.
  await choose(page, 'inkling');
  await page.getByTestId('pose-fighting').click();
  await expect(page.getByTestId('wardrobe-preview').locator('.punch')).toHaveCount(1);
  await choose(page, 'shadow');
  const svg = page.getByTestId('wardrobe-preview').locator('svg.shadow');
  // Drive the real requestAnimationFrame callbacks independently of SVG paint and protocol latency.
  await page.clock.pauseAt(new Date(start.getTime() + 60_000));
  const before = await svg.innerHTML();
  await page.getByTestId('pose-fighting').click();
  // Sample the figure while the attack plays: several different frames, then back to the stance.
  const seen = new Set<string>();
  for (let i = 0; i < 12; i++) {
    seen.add(await svg.innerHTML());
    await page.clock.runFor(60);
  }
  expect(seen.size).toBeGreaterThan(3);
  await page.clock.runFor(1200);
  const after = await svg.innerHTML();
  await page.getByTestId('pose-fighting').click(); // replay
  await page.clock.runFor(120);
  expect(await svg.innerHTML()).not.toBe(after);
  expect(before).not.toBe(after); // idle stance vs fighting stance
});

test('reduced motion: the strike frame shows without playback, then the stance', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await earn(page);
  await seedDrops(page, 200); // the hammer (115) costs more than the fixture pack pays
  await page.goto(WARDROBE);
  await choose(page, 'shadow');
  await buy(page, 'hammer', 115);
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

test('Reset progress keeps items and zeroes the balance', async ({ page }) => {
  await earn(page);
  await seedOwned(page, ['sword'], { weapon: 'sword' });
  await page.goto(WARDROBE);
  await expect(page.getByTestId('item-sword')).toHaveAttribute('data-state', 'equipped');
  await choose(page, 'inkling');
  await buy(page, 'hat-beret', 40);
  await wear(page, 'hat-beret');
  expect(await balance(page)).toBeGreaterThan(0);

  await openSettings(page);
  await expect(page.getByRole('group', { name: 'Character' }).getByRole('radio', { name: 'Inkling' })).toBeChecked();
  await page.getByRole('button', { name: 'Reset progress…' }).click();
  // The old header can already show zero before resetProgress calls location.reload().
  await Promise.all([
    page.waitForEvent('load'),
    page.getByRole('alertdialog').getByRole('button', { name: 'Yes, reset progress' }).click(),
  ]);
  await expect(page.getByTestId('streak')).toHaveText('Streak 0 days'); // reset done, page reloaded (the Wardrobe header shows no track XP)
  await expect(page.getByTestId('wardrobe-balance')).toBeVisible();
  expect(await balance(page)).toBe(0);
  await expect(page.getByTestId('item-hat-beret')).toHaveAttribute('data-state', 'equipped');
  await expect(page.getByTestId('item-hat-crown')).toHaveAttribute('data-state', 'owned'); // earned items stay
  await choose(page, 'shadow');
  await expect(page.getByTestId('item-sword')).toHaveAttribute('data-state', 'equipped');
});

test('Reset wardrobe clears bought, worn, and earned items when progress has none', async ({ page }) => {
  await seedOwned(page, ['sword', 'hat-beret', 'hat-crown'], { weapon: 'sword', hat: 'hat-beret' });
  await page.goto(WARDROBE);
  await expect(page.getByTestId('item-sword')).toHaveAttribute('data-state', 'equipped');

  await openSettings(page);
  await page.getByTestId('reset-wardrobe').click();
  await page.getByRole('alertdialog').getByRole('button', { name: 'Yes, reset wardrobe' }).click();
  await expect(page.getByRole('alertdialog')).toBeHidden();
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('item-sword')).toHaveAttribute('data-state', 'short');
  await choose(page, 'inkling');
  await expect(page.getByTestId('item-hat-beret')).toHaveAttribute('data-state', 'short');
  await expect(page.getByTestId('item-hat-crown')).toHaveAttribute('data-state', 'locked'); // no achievements after the reset
  await expect(page.getByTestId('wearing').locator('[data-slot="hat"]')).toContainText('No hat');
  await page.reload();
  await expect(page.getByTestId('item-hat-beret')).toHaveAttribute('data-state', 'short');
});

test('Settings: the character choice applies at once and is kept', async ({ page }) => {
  await page.goto('/#/track');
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

test('the wardrobe passes the contrast scan in dark and light mode, both characters', async ({ page }) => {
  await earn(page);
  for (const scheme of ['dark', 'light'] as const) {
    await page.emulateMedia({ colorScheme: scheme });
    await page.goto(WARDROBE);
    await expect(page.locator('html')).toHaveAttribute('data-mode', scheme);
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
});

test('the wardrobe fits 375 px for both characters', async ({ page }) => {
  await earn(page);
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.goto(WARDROBE);
  await expect(page.locator('html')).toHaveAttribute('data-mode', 'dark');
  await expect(page.getByTestId('wardrobe')).toBeVisible();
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

const MOUNTS = { dragon: 'dragon-mount', devil: 'devil-mount', ninja: 'ninja-mount', wukong: 'wukong-cloud' } as const;
const SET_LABEL = { dragon: 'Azure Sovereign', devil: 'Maledictus', ninja: 'Kagekiri', wukong: 'Heavenbreaker' } as const;
const setIds = (s: string) => [`${s}-helm`, `${s}-armour`, `${s}-gauntlets`, `${s}-boots`];
const figure = (page: Page) => page.getByTestId('wardrobe-preview').locator('svg.shadow');

test('mounts: buy one, the card says what it needs, it shows only with its armour; Try the whole set rides every mount', async ({ page }) => {
  test.setTimeout(120_000); // WebKit: ~20 clicks at ~0.6 s each alone (31 s), over 60 s when four workers load the machine
  await earn(page);
  await seedOwned(page, setIds('ninja'), {}); // the ninja set is owned (not worn), so only its mount can be bought
  await seedDrops(page, 400); // a mount is Epic (365); the fixture pack pays ~99
  await page.goto(WARDROBE);
  await choose(page, 'shadow');
  for (const [s, id] of Object.entries(MOUNTS)) {
    await tile(page, id).click();
    await expect(page.getByTestId('card-mount-note')).toContainText(`Own all four ${SET_LABEL[s as keyof typeof MOUNTS]} pieces`);
    await expect(page.getByTestId('card-needs')).toHaveCount(0);
    if (s === 'ninja') await expect(page.getByTestId('card-buy')).toBeEnabled();
    else await expect(page.getByTestId('card-buy')).toBeDisabled(); // the set is not owned yet
    // Try is blocked until the whole set is on; the reason shows inline and does not cover the buttons.
    await page.getByTestId('card-try').click({ force: true }); // aria-disabled, but still clickable: it explains why
    await expect(page.getByTestId('try-notice')).toContainText('Try the whole set');
    await expect(page.getByTestId('card-try')).toHaveAttribute('aria-pressed', 'false');
    await expect(page.getByTestId('card-close')).toBeVisible();
    await expect(page.getByTestId('card-lore')).not.toBeEmpty();
    await closeCard(page);
  }
  await buy(page, 'ninja-mount', 365);
  await wear(page, 'ninja-mount');
  await expect(figure(page)).toHaveAttribute('data-outfit', /ninja-mount/);
  await expect(figure(page)).not.toHaveAttribute('data-ride', /./); // no Shadow gi yet: not riding
  for (const s of Object.keys(MOUNTS)) {
    await page.getByTestId(`tryset-${s}`).click();
    await expect(figure(page)).toHaveAttribute('data-ride', s);
    await expect(page.getByTestId('wearing').locator('[data-slot="mount"]')).toContainText(/Dragon|Chariot|Fox|Somersault/);
    // A mount with its own ground replaces the pedestal; the cloud floats over it.
    await expect(page.locator('.pedestal')).toHaveCount(s === 'wukong' ? 1 : 0);
    for (const pose of ['cheering', 'sleeping', 'fighting', 'idle'] as const) {
      await page.getByTestId(`pose-${pose}`).click();
      await expect(figure(page)).toHaveAttribute('data-ride', s);
    }
    await page.getByTestId('stop-trying').click();
    await expect(figure(page)).not.toHaveAttribute('data-ride', /./);
  }
});

async function equipMountedShadow(page: Page) {
  await earn(page); // unlocks the boss
  await seedOwned(page, [...setIds('ninja'), 'daggers', 'ninja-mount'], { head: 'ninja-helm', armour: 'ninja-armour', gauntlets: 'ninja-gauntlets', boots: 'ninja-boots', weapon: 'daggers', mount: 'ninja-mount' });
}

test('a mounted Shadow fights a boss (96 px and collapsed); reduced motion stills it', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await equipMountedShadow(page);
  await page.goto(BOSS);
  await page.getByRole('button', { name: /Start the fight|Fight again/ }).click();
  const bar = page.getByTestId('boss-bar');
  await expect(bar.locator('svg.shadow[data-ride="ninja"]')).toHaveCount(1);
  const box = await bar.locator('svg.shadow').boundingBox();
  // A rider gets a bigger box (96 × 1.25 / the mount scale 0.8), so the fox and its rider read next to the boss.
  expect(box!.width).toBeCloseTo(150, 0);
  // Reduced motion: no mount animation runs.
  expect(await bar.locator('svg.shadow .sway').evaluateAll((els) => els.every((e) => getComputedStyle(e).animationName === 'none'))).toBe(true);
  await page.getByRole('tree', { name: 'Files' }).getByRole('treeitem', { name: 'policy.js' }).click();
  await page.locator('.cm-lineNumbers .cm-gutterElement').filter({ hasText: /^8$/ }).click();
  await page.keyboard.press('Alt+KeyP');
  await page.locator('#ide-right').getByRole('button', { name: 'Submit location' }).click();
  await expect(bar).toContainText('POW!');
  await expect(bar.locator('svg.shadow[data-ride="ninja"]')).toHaveCount(1);
  await page.screenshot({ path: shot('wardrobe-boss-mount.png') });
  await bar.getByRole('button', { name: 'Hide arena ▴' }).click();
  await expect(bar.locator('svg.shadow[data-ride="ninja"]')).toHaveCount(1);
  await expect.poll(async () => Math.round((await bar.locator('svg.shadow').boundingBox())!.width)).toBe(40);
  await page.screenshot({ path: shot('wardrobe-boss-mount-collapsed.png') });
  await bar.getByRole('button', { name: 'Show arena ▾' }).click();
  await expect(bar.getByRole('button', { name: 'Hide arena ▴' })).toBeVisible();
});

for (const scheme of ['dark', 'light'] as const) {
  test(`the wardrobe passes the contrast scan with each mount and fits a phone in ${scheme} mode`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce', colorScheme: scheme === 'dark' ? 'light' : 'dark' });
    await equipMountedShadow(page);
    // Exercise the original boss-to-wardrobe transition while changing the system theme.
    await page.goto(BOSS);
    await page.getByRole('button', { name: /Start the fight|Fight again/ }).click();
    await expect(page.getByTestId('boss-bar').locator('svg.shadow[data-ride="ninja"]')).toHaveCount(1);
    await page.emulateMedia({ colorScheme: scheme, reducedMotion: 'reduce' });
    await page.goto(WARDROBE);
    await expect(page.locator('html')).toHaveAttribute('data-mode', scheme);
    await expect(page.getByTestId('wardrobe')).toBeVisible();
    await page.evaluate(() => document.fonts.ready);
    for (const s of Object.keys(MOUNTS)) {
      await page.getByTestId(`tryset-${s}`).click();
      await expect(figure(page)).toHaveAttribute('data-ride', s);
      await expect.poll(() => lowContrast(page), { message: `${scheme} ${s}` }).toEqual([]);
      await page.getByTestId('stop-trying').click();
      await expect(page.getByTestId(`tryset-${s}`)).toHaveAttribute('aria-pressed', 'false');
    }
    await page.setViewportSize({ width: 375, height: 800 });
    await page.getByTestId('tryset-devil').click();
    await expect(figure(page)).toHaveAttribute('data-ride', 'devil');
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);
  });
}

for (const s of Object.keys(MOUNTS)) {
  for (const scheme of ['light', 'dark'] as const) {
    test(`mount filmstrips: ${s} on every pose, ${scheme} (docs screenshots)`, async ({ page }) => {
      await page.emulateMedia({ colorScheme: scheme, reducedMotion: 'reduce' });
      await page.goto(`/#/gallery/avatar?only=mounts&row=poses&mount=${s}&size=160`);
      await expect(page.locator('html')).toHaveAttribute('data-mode', scheme);
      const row = page.getByTestId(`mount-${s}`).locator('[data-row="poses"]');
      await expect(row.locator('svg.shadow')).toHaveCount(5);
      await expect(row.locator(`svg.shadow[data-ride="${s}"]`)).toHaveCount(5);
      await row.screenshot({ path: shot(`shadow-mounts-${s}-${scheme}.png`) });
    });
  }
}
