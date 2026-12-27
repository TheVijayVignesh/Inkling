import { expect, test, type Page } from '@playwright/test';
import { shot } from './shot';
import { seedOwned, seedSolved } from './seed';
import { lowContrast } from './contrast';

test.use({ viewport: { width: 1280, height: 860 } });

const BOSS = '/#/boss?id=boss-phantom-fine';
const unlockBoss = (page: Page) => seedSolved(page, (q) => q.stage <= 3);
const panel = (page: Page) => page.locator('#ide-right');
const bar = (page: Page) => page.getByTestId('boss-bar');
const gutterLine = (page: Page, n: number) => page.locator('.cm-lineNumbers .cm-gutterElement').filter({ hasText: new RegExp(`^${n}$`) });

async function openFile(page: Page, name: string) {
  await page.getByRole('tree', { name: 'Files' }).getByRole('treeitem', { name }).click();
  await expect(page.getByRole('tab', { name: new RegExp(`^${name.replace('.', '\\.')}`), selected: true })).toBeVisible();
}
async function pinLine(page: Page, file: string, line: number) {
  await openFile(page, file);
  await gutterLine(page, line).click();
  await page.keyboard.press('Alt+KeyP');
}
async function addStep(page: Page, file: string, line: number) {
  await openFile(page, file);
  await gutterLine(page, line).click();
  await panel(page).getByRole('button', { name: /^Add step/ }).click();
}
/** Spy on audio playback (records which sound played). */
const spyAudio = (page: Page) =>
  page.addInitScript(() => {
    (window as unknown as { __played: string[] }).__played = [];
    HTMLMediaElement.prototype.play = function () {
      (window as unknown as { __played: string[] }).__played.push((this as HTMLMediaElement).dataset.sound ?? '?');
      return Promise.resolve();
    };
  });
const played = (page: Page) => page.evaluate(() => (window as unknown as { __played: string[] }).__played);

test('the boss is locked until Stage 3 is cleared', async ({ page }) => {
  await page.goto('/#/track');
  await expect(page.getByTestId('boss-gallery')).toContainText('The Phantom Fine');
  await expect(page.getByTestId('boss-gallery')).toContainText('Locked: Master Stage 3 at 80%');
  await page.goto(BOSS);
  await expect(page.getByTestId('boss-intro')).toContainText('Locked: Master Stage 3 at 80%');
  await expect(page.getByRole('button', { name: 'Start the fight' })).toHaveCount(0);
  // The boss repo isn't offered for free exploration in The Study.
  await page.goto('/#/ide');
  await expect(page.locator('#repo-select option')).toHaveText(['sample-counter', 'sample-shop']);
});

test('a full fight: wrong pin costs stamina, hints, damage with POW, trace, debrief with rank and paths, all kept after reload', async ({ page }) => {
  await spyAudio(page);
  await unlockBoss(page);
  // Sound on.
  await page.getByRole('banner').getByRole('button', { name: 'Settings' }).click();
  await page.getByLabel('Sound effects (answers, level-ups, boss hits)').check();
  await page.keyboard.press('Escape');

  await page.getByTestId('boss-gallery').getByRole('link', { name: 'Fight' }).click();
  await expect(page).toHaveURL(/#\/boss\?id=boss-phantom-fine$/);
  await page.getByRole('button', { name: 'Start the fight' }).click();

  await expect(bar(page)).toContainText('BOSS HP 100/100');
  await expect(bar(page).getByTestId('lives')).toHaveAttribute('aria-label', 'Lives: 3 of 3');
  await expect(bar(page)).not.toContainText('Stamina');
  await expect(bar(page).getByLabel('Boss')).toContainText('BOSS HP 100/100');
  await expect(bar(page).locator('svg[data-pose="fighting"]')).toHaveCount(1);
  await expect(panel(page).getByTestId('issue-text')).toContainText('Staff are being charged late fees');
  for (const id of ['rootCause', 'fix', 'regressionTest'])
    await expect(panel(page).getByTestId(`objective-${id}`)).toContainText('Written answers never cost a life.');
  // Nothing in the panel navigates: the entry file is open, nothing selected or marked.
  await expect(page.getByRole('tab', { name: /^index\.js/, selected: true })).toBeVisible();

  // Investigate: a search and a wrong suspect.
  await page.getByLabel('Search all files').fill('due');
  await page.waitForTimeout(1000);
  await pinLine(page, 'fees.js', 6);
  await panel(page).getByRole('button', { name: 'Submit location' }).click();
  await expect(panel(page).getByTestId('feedback-files')).toHaveText('The bug is not there. −1 life.');
  await expect(bar(page).getByTestId('lives')).toHaveAttribute('aria-label', 'Lives: 2 of 3');
  await expect(bar(page).locator('[data-anim="hurt"]')).toHaveCount(1);
  await expect(bar(page)).toContainText('BOSS HP 100/100');
  expect(await played(page)).toEqual(['stamina']);

  // Reload mid-fight: stamina, pins and feedback come back.
  await page.reload();
  await expect(bar(page).getByTestId('lives')).toHaveAttribute('aria-label', 'Lives: 2 of 3');
  await expect(panel(page).getByTestId('feedback-files')).toContainText('The bug is not there.');
  await expect(panel(page).getByRole('list', { name: 'Your pins' })).toContainText('src/fees.js, line 6');

  // A hint (costs rank points, never blocks).
  await panel(page).getByRole('button', { name: /Show hint \(3 left/ }).click();
  await expect(panel(page)).toContainText('The fee arithmetic in lateFee() is correct');

  // The real cause.
  await pinLine(page, 'policy.js', 8);
  await panel(page).getByRole('button', { name: 'Submit location' }).click();
  await expect(panel(page).getByTestId('feedback-files')).toHaveText("That's where it goes wrong.");
  await expect(bar(page)).toContainText('BOSS HP 85/100');
  await expect(bar(page).getByTestId('pow')).toHaveText('POW! −15');
  await expect(bar(page).locator('[data-anim="punch"]')).toHaveCount(1);
  await expect(panel(page).getByTestId('objective-files')).toContainText('Done · 15/15 HP');
  await page.screenshot({ path: shot('boss-fight.png') });

  // Trace the data flow.
  await addStep(page, 'index.js', 9);
  await addStep(page, 'loans.js', 11);
  await addStep(page, 'policy.js', 8);
  await addStep(page, 'dates.js', 8);
  await addStep(page, 'loans.js', 16);
  await addStep(page, 'fees.js', 6);
  await addStep(page, 'dates.js', 13);
  await expect(panel(page).getByRole('list', { name: 'Your trace' }).getByRole('listitem')).toHaveCount(7);
  await panel(page).getByRole('button', { name: 'Submit trace' }).click();
  await expect(bar(page)).toContainText('BOSS HP 65/100');
  await expect(page).not.toHaveURL(/run=\d+/); // the written objectives are still to do

  // The three written answers (graded by the mock provider through the real proxy): the boss goes down.
  for (const [id, hp] of [
    ['rootCause', 35],
    ['fix', 15],
    ['regressionTest', 0],
  ] as const) {
    const o = panel(page).getByTestId(`objective-${id}`);
    await o.getByLabel('Your answer').fill(`A complete written answer for ${id} that covers every point in the grader's list [all]. ${test.info().project.name}`);
    await o.getByRole('button', { name: 'Submit for grading' }).click();
    await expect(bar(page)).toContainText(`BOSS HP ${hp}/100`);
  }
  await expect(bar(page).getByTestId('boss-sprite')).toHaveAttribute('data-frame', 'defeated'); // reachable since M7

  // Every objective cleared at 0 HP: the result card says the boss is defeated, and its button opens the debrief.
  const card = page.getByTestId('fight-result');
  await expect(card).toContainText('Boss defeated!');
  await expect(card.getByRole('button', { name: 'See the debrief' })).toBeFocused();
  await card.getByRole('button', { name: 'See the debrief' }).click();
  await expect(page).toHaveURL(/run=\d+/);
  const result = page.getByTestId('debrief-result');
  await expect(result).toContainText('You defeated the boss: every objective fully cleared.');
  // 100 damage − 5 hint − 5 lives + 10 efficiency (5 needed / 5 opened) = 100 → S.
  await expect(page.getByTestId('rank')).toHaveText('Rank S');
  await expect(result).toContainText('Boss HP 0/100');
  await expect(page.getByTestId('debrief-rootCause')).toContainText('30/30 HP · 1 try');
  await expect(page.getByTestId('debrief-rootCause')).toContainText('Points you made');
  await expect(result.getByRole('table', { name: 'Rank breakdown' })).toContainText('Efficiency (5 needed / 5 opened)');
  await expect(page.getByTestId('debrief-location')).toContainText('src/policy.js, lines 7–9');
  await expect(page.getByTestId('debrief-location')).toContainText("return member.role === 'staff'");
  await expect(page.getByTestId('debrief-trace').getByText('✗ off the path')).toHaveCount(0);
  const path = page.getByTestId('debrief-path');
  await expect(path).toContainText('Searches: “due”.');
  await expect(path).toContainText('Missed files: none.');
  await expect(path.getByRole('listitem').first()).toContainText('src/index.js');
  // No visit is counted twice in a row (the reload restored fees.js without a new visit).
  const visits = (await path.getByRole('list').first().getByRole('listitem').allInnerTexts()).map((t) => t.split(' ')[0]);
  expect(visits.some((v, i) => i > 0 && v === visits[i - 1])).toBe(false);
  await expect(page.getByTestId('debrief-cause')).toContainText('loanDays() reads member.role');
  await expect(page.getByTestId('debrief-diff')).toContainText("+  return member.type === 'staff'");
  expect(await played(page)).toEqual(['hit', 'hit', 'hit', 'hit', 'hit', 'fight-end']); // since the reload: location, trace, 3 written, end
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: shot('boss-debrief.png'), fullPage: true });

  // Reload keeps the debrief; the homepage shows the best rank.
  await page.reload();
  await expect(page.getByTestId('rank')).toHaveText('Rank S');
  await page.goto('/#/track');
  await expect(page.getByTestId('boss-gallery')).toContainText('Best rank S');
  await expect(page.getByTestId('boss-gallery').getByRole('link', { name: 'Fight again' })).toBeVisible();
  await page.goto('/#/stage?n=4');
  await expect(page.getByTestId('boss-gallery')).toBeInViewport();
  await expect(page.getByTestId('boss-gallery')).toContainText('Best rank S');
});

test('running out of stamina ends the fight with the debrief and no rank; a new fight starts clean', async ({ page }) => {
  await spyAudio(page);
  await unlockBoss(page);
  await page.goto(BOSS);
  await page.getByRole('button', { name: 'Start the fight' }).click();
  for (const [file, line] of [
    ['money.js', 2],
    ['notices.js', 5],
    ['catalog.js', 9],
  ] as const) {
    await pinLine(page, file, line);
    await panel(page).getByRole('button', { name: 'Submit location' }).click();
  }
  await expect(page.getByTestId('fight-result')).toContainText('Out of lives');
  await page.getByTestId('fight-result').getByRole('button', { name: 'See the debrief' }).click();
  await expect(page).toHaveURL(/run=\d+/);
  await expect(page.getByTestId('debrief-result')).toContainText('Out of lives');
  await expect(page.getByTestId('rank')).toHaveText('No rank: the fight ended when you ran out of lives.');
  await expect(page.getByTestId('debrief-location')).toContainText('src/policy.js, lines 7–9');
  expect(await played(page)).toEqual([]); // sound is off by default

  // Fight again: pins from the last fight are gone, full stamina.
  await page.getByRole('button', { name: 'Fight again' }).click();
  await expect(bar(page).getByTestId('lives')).toHaveAttribute('aria-label', 'Lives: 3 of 3');
  await expect(panel(page)).toContainText('No pins yet.');
  await expect(page.getByRole('tab', { name: /^Pins \(0\)/ })).toBeVisible();
  // Ending early keeps the damage and ranks it.
  await pinLine(page, 'policy.js', 8);
  await panel(page).getByRole('button', { name: 'Submit location' }).click();
  await panel(page).getByRole('button', { name: 'End fight…' }).click();
  await page.getByRole('alertdialog', { name: 'End the fight now?' }).getByRole('button', { name: 'End fight' }).click();
  await expect(page.getByTestId('debrief-result')).toContainText('You ended the fight early.');
  await expect(page.getByTestId('rank')).toHaveText('Rank C'); // 15 of 100 + efficiency
  await page.goto(BOSS);
  await expect(page.getByTestId('boss-runs').getByRole('listitem')).toHaveCount(2);
  await expect(page.getByTestId('boss-runs')).toContainText('Best rank: C');
});

test('boss screens pass the contrast scan in dark and light mode; reset clears boss runs', async ({ page }) => {
  await unlockBoss(page);
  for (const scheme of ['dark', 'light'] as const) {
    await page.emulateMedia({ colorScheme: scheme });
    await page.goto(BOSS);
    await page.getByRole('button', { name: /Start the fight|Fight again/ }).click();
    await pinLine(page, 'policy.js', 8);
    await panel(page).getByRole('button', { name: 'Submit location' }).click();
    await panel(page).getByRole('button', { name: /Show hint/ }).click();
    await page.waitForTimeout(1100); // let the POW burst finish
    expect(await lowContrast(page), `${scheme} fight`).toEqual([]);
    if (scheme === 'dark') await page.screenshot({ path: shot('dark-boss-fight.png') });
    await panel(page).getByRole('button', { name: 'End fight…' }).click();
    await page.getByRole('alertdialog').getByRole('button', { name: 'End fight' }).click();
    await expect(page.getByTestId('debrief-result')).toBeVisible();
    expect(await lowContrast(page), `${scheme} debrief`).toEqual([]);
    if (scheme === 'dark') await page.screenshot({ path: shot('dark-boss-debrief.png'), fullPage: true });
  }
  await page.getByRole('banner').getByRole('button', { name: 'Settings' }).click();
  await page.getByRole('button', { name: 'Reset progress…' }).click();
  await page.getByRole('alertdialog').getByRole('button', { name: 'Yes, reset progress' }).click();
  await expect(page.getByTestId('header-stats')).toContainText('XP 0 · LV 1'); // reset done, page reloaded
  await page.goto(BOSS);
  await expect(page.getByTestId('boss-runs')).toHaveCount(0);
});

/**
 * A dressed character in the arena: inside the arena, never over the lives or the HP bar, and the boss in view, with
 * Maledictus on the chariot (the biggest mount, a scythe that reaches past the figure) at desktop and phone widths.
 */
async function arenaLayout(page: Page) {
  return page.evaluate(() => {
    const arena = document.querySelector('[data-testid="boss-bar"]')!.getBoundingClientRect();
    const fig = document.querySelector('[data-testid="boss-bar"] .mascot-wrap svg')!.getBoundingClientRect();
    const boss = document.querySelector('[data-testid="boss-bar"] .stage svg')!.getBoundingClientRect();
    const svg = document.querySelector('[data-testid="boss-bar"] .mascot-wrap svg')!;
    // Points on the hearts and the HP bar: what is drawn there must be the hearts or the bar, not the character.
    const targets = [...document.querySelectorAll('[data-testid="boss-bar"] [data-testid="lives"] svg, [data-testid="boss-bar"] [role="progressbar"]')];
    const covered = targets.flatMap((t) => {
      const r = t.getBoundingClientRect();
      return [0.2, 0.5, 0.8].map((f) => document.elementFromPoint(r.left + r.width * f, r.top + r.height / 2)).filter((e) => e && svg.contains(e));
    }).length;
    const inside = (r: DOMRect) => r.left >= arena.left - 1 && r.right <= arena.right + 1 && r.top >= arena.top - 1 && r.bottom <= arena.bottom + 1;
    return { figInside: inside(fig), bossInside: inside(boss) && boss.right <= innerWidth + 1, targets: targets.length, covered };
  });
}

test('a fully dressed rider stays inside the arena, clear of the lives and HP bar, on desktop and phone', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await unlockBoss(page);
  const set = ['devil-helm', 'devil-armour', 'devil-gauntlets', 'devil-boots'];
  await seedOwned(page, [...set, 'scythe', 'devil-mount', 'frame-iron'], { head: 'devil-helm', armour: 'devil-armour', gauntlets: 'devil-gauntlets', boots: 'devil-boots', weapon: 'scythe', mount: 'devil-mount', frame: 'frame-iron' });
  await page.goto(BOSS);
  await page.getByRole('button', { name: 'Start the fight' }).click();
  await expect(bar(page).locator('svg.shadow[data-ride="devil"]')).toHaveCount(1);
  for (const width of [1280, 390]) {
    await page.setViewportSize({ width, height: 860 });
    await expect.poll(() => arenaLayout(page), { message: `${width} px` }).toEqual({ figInside: true, bossInside: true, targets: 4, covered: 0 });
  }
  // A blow lands with the mount on (the hit and the lives change still play).
  await page.setViewportSize({ width: 1280, height: 860 });
  await pinLine(page, 'money.js', 2);
  await panel(page).getByRole('button', { name: 'Submit location' }).click();
  await expect(bar(page).getByTestId('lives')).toHaveAttribute('aria-label', 'Lives: 2 of 3');
  await expect(bar(page).locator('svg.shadow[data-ride="devil"]')).toHaveCount(1);
  expect(await arenaLayout(page)).toEqual({ figInside: true, bossInside: true, targets: 4, covered: 0 });
  // The arena is the scene: the chariot's own hell backdrop is not drawn there.
  expect(await bar(page).locator('svg.shadow rect[width="240"]').count()).toBe(0);
});
