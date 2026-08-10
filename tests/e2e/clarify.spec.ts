// AI clarifications in a real browser, through the real proxy and the mock provider (markers in the learner's
// question script the tutor's level and the leak check). Free conceptual help, cost shown before paid help, decline
// costs nothing, refusals cost nothing, costs feed XP and the boss rank, history persists, contrast holds.
import { expect, test, type Page } from '@playwright/test';
import { shot } from './shot';
import { seedSolved, STAGE_2_SEED } from './seed';
import { lowContrast } from './contrast';

const LESSON = '/#/lesson?id=lesson-js-closures';
const mcq = (page: Page) => page.getByTestId('check-q-closures-mcq');
const tag = () => `(${test.info().project.name} ${Date.now()})`;
// Both browsers share one e2e proxy, whose clarification history per question is shared on purpose (cumulative leak
// checks, escalating costs), so a paid clarification may cost one escalation step more in the second browser. The
// exact cost rules are pinned by tests/unit/clarify.test.ts.
const HALF_OR_MORE = /Costs (½|¾) hint: your score on this question would be capped at (88|81)% \(now 100%\)\./;

async function ask(scope: ReturnType<Page['locator']>, text: string) {
  const box = scope.getByTestId('ask-clarify');
  const toggle = box.getByRole('button', { name: 'Ask the tutor a question…' });
  const field = box.getByLabel('Ask about a concept, or what some code does');
  await expect(toggle.or(field)).toBeVisible();
  if (await toggle.isVisible()) await toggle.click();
  await field.fill(text);
  await box.getByRole('button', { name: 'Ask', exact: true }).click();
  return box;
}

test('lesson: conceptual help is free; paid help shows its cost first; declining costs nothing; accepted help caps the score', async ({ page }) => {
  await page.goto(LESSON);
  const card = mcq(page);
  let box = await ask(card, `What is a closure, in general? [lvl:0] ${tag()}`);
  await expect(box.getByTestId('clarify-message')).toHaveText('Free: a conceptual clarification.');
  await expect(box).toContainText('Mock tutor: a level 0 explanation for your question.');
  await expect(box.getByText('Free', { exact: true })).toBeVisible();

  // A guide-level answer: the offer shows the cost and its effect, and nothing else.
  box = await ask(card, `How do two counters relate to each other here? [lvl:2] ${tag()}`);
  const offer = box.getByTestId('clarify-offer');
  await expect(offer).toContainText('Mock help, level 2 (guidance on what to check).');
  await expect(offer).toContainText(HALF_OR_MORE);
  await expect(box).not.toContainText('a level 2 explanation');
  await page.screenshot({ path: shot('clarify-offer.png') });
  await offer.getByRole('button', { name: 'No thanks' }).click();
  await expect(box.getByTestId('clarify-message')).toHaveText('No problem: nothing was charged.');
  await expect(box).not.toContainText('a level 2 explanation');

  box = await ask(card, `How do two counters relate to each other here, again? [lvl:2] ${tag()}`);
  await box.getByRole('button', { name: /^Show it \((½|¾) hint\)$/ }).click();
  await expect(box.getByTestId('clarify-message')).toHaveText(/^Charged (½|¾) hint\.$/);
  await expect(box).toContainText('Mock tutor: a level 2 explanation for your question.');
  await expect(box.getByText(/^Cost (½|¾) hint$/)).toBeVisible();

  // Answering right now: the clarification caps the score like half a hint.
  await card.getByLabel('Each call to makeCounter creates a new count variable').check();
  await card.getByRole('button', { name: 'Check' }).click();
  await expect(card.getByTestId('verdict')).toContainText('Correct!');
  await expect(card.getByTestId('xp-earned')).toContainText(/\+(8|7) XP/); // 10 × 87.5% (or 81.25%), not the first-try 15
  await expect(card.getByTestId('xp-earned')).toContainText(/clarifications: max (88|81)%/);

  // The history survives a reload.
  await page.reload();
  await expect(mcq(page).getByTestId('ask-clarify')).toContainText('Mock tutor: a level 2 explanation for your question.');
  await expect(mcq(page).getByTestId('ask-clarify')).toContainText('Mock tutor: a level 0 explanation for your question.');
});

test('refusals are free: asking for the answer, the tutor flagging it, a draft naming the target line, a leaking draft', async ({ page }) => {
  await seedSolved(page, (q) => q.stage === 1 || STAGE_2_SEED.has(q.id));
  await page.goto('/#/ide?repo=sample-shop&q=q-shop-click-discount');
  const task = page.locator('#ide-right');
  let box = await ask(task, 'Which line is the bug on?');
  await expect(box.getByTestId('clarify-message')).toContainText('That asks for the answer');
  box = await ask(task, `Hmm, what number does it compare against? [seek] ${tag()}`);
  await expect(box.getByTestId('clarify-message')).toContainText('That would give the answer away. Try asking what the code measures instead.');
  box = await ask(task, `What should I look at first? [lvl:1] [leakline] ${tag()}`);
  await expect(box.getByTestId('clarify-message')).toContainText('A helpful reply to that would give part of the answer away.');
  box = await ask(task, `What does applyDiscount do? [lvl:1] [judge:reveals] ${tag()}`);
  await expect(box.getByTestId('clarify-message')).toContainText('give part of the answer away');
  await expect(box.getByText('Your clarifications')).toHaveCount(0);
  // A draft the judge says narrows the search costs at least half a hint.
  box = await ask(task, `What does applyDiscount do with its arguments? [lvl:1] [judge:narrows] ${tag()}`);
  await expect(box.getByTestId('clarify-offer')).toContainText('Costs ½ hint');
  // Asking never navigates: the target file wasn't opened.
  await expect(page.getByRole('tab', { name: /^pricing\.js/ })).toHaveCount(0);
});

test('boss: a tutor box per objective; clarifications cost rank points, shown first; the debrief lists them', async ({ page }) => {
  await seedSolved(page, (q) => q.stage <= 3);
  await page.goto('/#/boss?id=boss-phantom-fine');
  await page.getByRole('button', { name: /Start the fight|Fight again/ }).click();
  const panel = page.locator('#ide-right');
  for (const id of ['files', 'dataFlow', 'rootCause', 'fix', 'regressionTest'])
    await expect(panel.getByTestId(`objective-${id}`).getByTestId('ask-clarify')).toHaveCount(1);
  const objective = panel.getByTestId('objective-dataFlow');
  const box = await ask(objective, `How are due dates worked out in general? [lvl:3] ${tag()}`);
  await expect(box.getByTestId('clarify-offer')).toContainText(/Costs 1¼? hints?: −(5|6\.25) rank points \(clarifications so far: −0\)\./);
  await box.getByRole('button', { name: /^Show it \(1¼? hints?\)$/ }).click();
  await expect(box).toContainText('Mock tutor: a level 3 explanation');
  await page.reload(); // kept on the run, under its own objective only
  await expect(panel.getByTestId('objective-dataFlow').getByTestId('ask-clarify')).toContainText('Mock tutor: a level 3 explanation');
  await expect(panel.getByTestId('objective-rootCause').getByTestId('ask-clarify')).not.toContainText('Mock tutor');
  await panel.getByRole('button', { name: 'End fight…' }).click();
  await page.getByRole('alertdialog').getByRole('button', { name: 'End fight' }).click();
  await expect(page.getByTestId('debrief-result').getByRole('table', { name: 'Rank breakdown' })).toContainText(/Clarifications \(1, 1¼? hints?\)\s*−(5|6)/);
});

test('off-topic questions are refused for free (tutor or judge)', async ({ page }) => {
  await page.goto(LESSON);
  let box = await ask(mcq(page), `How do I center a div in CSS? [offtopic] ${tag()}`);
  await expect(box.getByTestId('clarify-message')).toContainText("That isn't about this question.");
  await expect(box.getByTestId('clarify-message')).toContainText('Nothing was charged.');
  box = await ask(mcq(page), `What is a monad? [lvl:1] [judge:offtopic] ${tag()}`);
  await expect(box.getByTestId('clarify-message')).toContainText("That isn't about this question.");
  await expect(box.getByText('Your clarifications')).toHaveCount(0);
});

test('tutor offline: nothing is charged', async ({ page }) => {
  await page.route('**/api/clarify', (r) => r.abort());
  await page.goto(LESSON);
  const box = await ask(mcq(page), 'What is a closure?');
  await expect(box.getByTestId('clarify-message')).toContainText("The AI tutor isn't reachable, so nothing was charged.");
});

test('the clarification UI passes the contrast scan in dark and light mode', async ({ page }) => {
  const spot = () => page.getByTestId('check-q-closures-spot');
  for (const scheme of ['dark', 'light'] as const) {
    await page.emulateMedia({ colorScheme: scheme });
    await page.goto(LESSON);
    await page.reload();
    const box = await ask(spot(), `What does a closure keep? [lvl:0] ${tag()} ${scheme}`);
    await expect(box.getByTestId('clarify-message')).toBeVisible();
    await ask(spot(), `How do the counters relate? [lvl:1] ${tag()} ${scheme}`);
    await expect(box.getByTestId('clarify-offer')).toBeVisible();
    await box.scrollIntoViewIfNeeded();
    expect(await lowContrast(page), scheme).toEqual([]);
    if (scheme === 'dark') await spot().screenshot({ path: shot('dark-clarify.png') });
    await box.getByRole('button', { name: 'No thanks' }).click();
  }
});
