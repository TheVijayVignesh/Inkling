// The real JavaScript curriculum (public/content/js) in the shipped app: lessons, grading and XP, persistence, stage
// unlocking, The Study with its console, flexible short answers, the bosses with their own art, and the one-time
// reset of fixture-era progress. Runs in the curriculum-* projects (app on 4174, its own proxy on 8789).
import { readFileSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';
import { shot } from './shot';
import { openIsland } from './map';
import type { ContentPack, Question } from '../../src/lib/types';
import { lowContrast } from './contrast';

test.use({ viewport: { width: 1280, height: 900 } });

const pack = JSON.parse(readFileSync('public/content/js/pack.json', 'utf8')) as ContentPack;
const card = (page: Page, id: string) => page.getByTestId(`check-${id}`);
const task = (page: Page) => page.locator('#ide-right');
const gutterLine = (page: Page, n: number) => page.locator('.cm-lineNumbers .cm-gutterElement').filter({ hasText: new RegExp(`^${n}$`) });

/** Stores fully correct attempts for the chosen questions in IndexedDB, then reloads (unlocks later stages). */
async function seedSolved(page: Page, pick: (q: Question) => boolean, extra: string[] = []) {
  const ids = [...pack.questions.filter(pick).map((q) => q.id), ...extra];
  await page.goto('/#/track');
  await expect(page.getByTestId('header-stats')).toContainText('LV');
  await page.evaluate(async (ids) => {
    const db = await new Promise<IDBDatabase>((res, rej) => {
      const r = indexedDB.open('learning');
      r.onsuccess = () => res(r.result);
      r.onerror = () => rej(r.error);
    });
    const tx = db.transaction('attempts', 'readwrite');
    let ts = Date.now() - 60_000;
    for (const questionId of ids)
      tx.objectStore('attempts').add({ questionId, answer: null, score: 1, hintsUsed: 0, timeMs: 1, gradedBy: 'deterministic', ts: ts++ });
    await new Promise((r) => (tx.oncomplete = r));
    db.close();
  }, ids);
  await page.reload();
  await expect(page.getByTestId('header-stats')).toContainText('LV');
}
const deterministic = (q: Question) => q.type !== 'free_text';

test('home shows the JavaScript curriculum; Svelte and SQL are live tracks; Stage 1 is a chapter list', async ({ page }) => {
  await page.goto('/#/');
  await expect(page.getByTestId('island-js')).toHaveAccessibleName(/, 40 concepts\b/);
  await expect(page.getByTestId('island-svelte')).toHaveAccessibleName(/, 34 concepts\b/);
  await expect(page.getByTestId('island-sql')).toHaveAccessibleName(/, 32 concepts\b/);
  // A new learner has no current track: the strip invites a first island instead.
  await expect(page.getByTestId('continue-strip')).toHaveAttribute('data-state', 'fresh');
  await openIsland(page, 'js');
  await expect(page.getByTestId('track-title')).toHaveText('JavaScript');
  // New learners start at Chapter 0, with the primer first.
  await expect(page.getByTestId('continue-title')).toHaveText('Start here: What programming is');
  await expect(page.getByTestId('continue')).toContainText('Up next · Chapter 0, First steps');
  await expect(page.getByTestId('continue')).toContainText('lesson 1: Running code and console.log');
  await expect(page.getByRole('button', { name: /First steps/ })).toHaveAttribute('aria-expanded', 'true');
  await expect(page.getByTestId('stage-1')).toContainText('0/');
  await expect(page.getByTestId('lock-2')).toContainText('Master Stage 1 at 80%');
  const gallery = page.getByTestId('boss-gallery');
  for (const t of ['The Missing Footnote', 'The Vanishing Context', 'The Flattened Choices']) await expect(gallery).toContainText(t);
  await page.screenshot({ path: shot('m10-home.png'), fullPage: true });

  // Stage 1: one row per concept, grouped by chapter; a chapter opens from its line (or from ?ch=); each ends in a checkpoint.
  const ch1 = page.getByTestId('chapter-1');
  await expect(ch1.getByRole('button', { name: /Values and types/ })).toHaveAttribute('aria-expanded', 'false');
  await ch1.getByRole('button', { name: /Values and types/ }).click();
  await expect(ch1.getByRole('button', { name: /Values and types/ })).toHaveAttribute('aria-expanded', 'true');
  await expect(page.getByTestId('chapter-0').getByRole('button', { name: /First steps/ })).toHaveAttribute('aria-expanded', 'true');
  await expect(ch1).toContainText('Primitive types and typeof');
  await expect(ch1).toContainText('Chapter checkpoint');
  await page.goto('/#/stage?n=1&ch=1');
  await expect(page.getByTestId('chapter-1')).toBeInViewport();
  await expect(page.getByTestId('chapter-1').getByRole('button', { name: /Values and types/ })).toHaveAttribute('aria-expanded', 'true');
  await page.screenshot({ path: shot('m10-stage-1.png'), fullPage: true });
  await page.goto('/#/checkpoint?ch=1');
  await expect(page.getByRole('heading', { name: 'Values and types', level: 1 })).toBeVisible();
  await expect(page.locator('[data-testid^="checkpoint-q"]')).toHaveCount(5);
  await expect(page.getByTestId('checkpoint-result')).toContainText('0 of 5 answered');
});

test('the primer: reading pages, unscored self-checks, then lesson 1; listed first in Chapter 0', async ({ page }) => {
  await page.goto('/#/track');
  await page.getByRole('link', { name: 'Read the primer' }).click();
  await expect(page.getByRole('heading', { name: 'What programming is', level: 1 })).toBeVisible();
  await expect(page.getByTestId('step-explain').first()).toContainText('A program is a list of instructions');
  await expect(page.getByTestId('gate')).toHaveCount(0);
  const self = page.getByTestId('step-selfcheck').first();
  await expect(self).toContainText('Not scored');
  await self.getByRole('button', { name: 'one, three' }).click();
  await expect(self.getByTestId('guess-verdict')).toContainText('You got it!');
  await page.getByRole('button', { name: 'Finish the primer ✓' }).click();
  await page.getByRole('link', { name: 'Start lesson 1: Running code and console.log →' }).click();
  await expect(page.getByRole('heading', { name: 'Running code and console.log', level: 1 })).toBeVisible();
  // The stage page lists it first in Chapter 0, with the parts done.
  await page.goto('/#/stage?n=1&ch=0');
  await expect(page.getByTestId('primer-row')).toContainText('Start here: What programming is');
  await expect(page.getByTestId('primer-row')).toContainText(/\b([2-9]|1[0-3]) of 13 parts read/);
});

test('wide lessons show the program before asking for a prediction', async ({ page }) => {
  await page.setViewportSize({ width: 1920, height: 900 });
  await page.goto('/#/lesson?id=js-lesson-run');
  await page.getByTestId('next-part').click();
  await page.getByRole('button', { name: '6, then 10 - 4' }).click();
  await page.getByRole('navigation', { name: 'Lesson outline' }).getByRole('button', { name: 'Reading an error' }).click();
  await page.getByTestId('next-part').click();

  const predict = card(page, 'js-s1-run-a');
  const code = predict.getByLabel('Code for this question');
  await expect(code).toBeVisible();
  await expect(code.locator('.cm-line')).toHaveText(pack.lessons.find((l) => l.id === 'js-lesson-run')!.snippet.split('\n'));
  await expect(predict.getByLabel('Your prediction')).toBeVisible();
  await expect(predict.getByTestId('run-output')).toHaveCount(0);
});

test('a step lesson: one page in phases with an outline; the warm-up gates the rest; parts count as read; resumes; checks at the end', async ({ page }) => {
  await page.goto('/#/track');
  await page.getByRole('link', { name: 'lesson 1: Running code and console.log' }).click();
  await expect(page.getByRole('heading', { name: 'Running code and console.log', level: 1 })).toBeVisible();

  // Every part is on the page, grouped into Learn, See it and Check, with the checks already there at the end.
  const steps = page.getByTestId('lesson-steps');
  await expect(page.getByTestId('chapter-strip')).toContainText('Ch 0 · First steps');
  await expect(page.getByTestId('step-explain').first()).toContainText('Running code here');
  for (const phase of ['Learn', 'See it', 'Check']) await expect(steps.getByRole('heading', { name: phase, level: 2, exact: true })).toBeVisible();
  await expect(page.getByTestId('checks-waiting')).toHaveCount(0);
  await expect(card(page, 'js-s1-run-b')).toBeAttached();
  // The warm-up guess is not scored; the parts after it stay dimmed until it is answered.
  await expect(page.getByTestId('step-guess')).toContainText('Not scored');
  await expect(page.getByTestId('gate')).toBeVisible();
  await expect(steps.locator('.part.gated').first()).toBeAttached();
  await steps.getByRole('button', { name: '6, then 10 - 4' }).click();
  await expect(page.getByTestId('guess-verdict')).toContainText('You got it!');
  await expect(page.getByTestId('gate')).toHaveCount(0);
  await expect(steps.locator('.part.gated')).toHaveCount(0);
  // The outline jumps to a part; parts count as read once they have been on screen for a moment.
  await steps.getByRole('navigation', { name: 'Lesson outline' }).getByRole('button', { name: 'Top to bottom' }).click();
  await expect(page.getByTestId('step-explain').nth(1)).toBeInViewport();
  await expect(page.getByTestId('parts-done')).toHaveText(/^([2-9]|10) of 10 parts read$/);

  // Coming back resumes after the furthest part read.
  await page.reload();
  await expect(page.getByTestId('resume-note')).toContainText('carrying on from part');
  await expect(page.getByTestId('gate')).toHaveCount(0);

  // The predict-then-run card comes right before "Watch it run".
  const predict = card(page, 'js-s1-run-a');
  await expect(predict.getByLabel('Code for this question')).toBeVisible();
  await predict.getByLabel('Your prediction').fill('nothing');
  await predict.getByRole('button', { name: 'Lock in and run' }).click();
  await expect(predict.getByTestId('verdict')).toContainText('Not quite');
  await expect(predict.getByTestId('run-output')).toHaveText('Hello!\n5\n2 + 3\nTotal: 40');
  await predict.getByRole('button', { name: 'Try again' }).click();
  // Spacing within a line does not matter to the grader.
  await predict.getByLabel('Your prediction').fill('Hello!\n5\n2  +  3\nTotal: 40');
  await predict.getByRole('button', { name: 'Lock in and run' }).click();
  await expect(predict.getByTestId('verdict')).toContainText('Correct!');
  await expect(page.getByTestId('step-watch')).toBeVisible();
  await expect(page.getByTestId('step-gotcha')).toContainText('Quotes change everything');
  await expect(page.getByTestId('step-recap')).toContainText('// comments never run;');
  await expect(page.getByTestId('lesson-sources').getByRole('link', { name: /MDN: console\.log\(\)/ })).toHaveAttribute('href', /developer\.mozilla\.org/);

  const mcq = card(page, 'js-s1-run-b');
  await expect(mcq).toContainText('Check 2 of 6');
  await mcq.getByLabel('2', { exact: true }).check();
  await mcq.getByRole('button', { name: 'Check' }).click();
  await expect(mcq.getByTestId('verdict')).toContainText('Correct!');

  // The stage page and the home skill map show the progress straight away.
  await page.goto('/#/stage?n=1&ch=0');
  await expect(page.getByTestId('lesson-js-lesson-run')).toContainText('2/6 checks');
  await page.goto('/#/skills');
  await expect(page.getByTestId('node-js-run').locator('.dot')).not.toHaveAttribute('style', /--fill: 0%/);
  await page.goto('/#/lesson?id=js-lesson-run');

  await expect(page.getByTestId('header-stats')).not.toContainText('XP 0 ·');
  const xp = await page.getByTestId('header-stats').innerText();
  await page.screenshot({ path: shot('m10-lesson.png'), fullPage: true });

  await page.reload();
  await expect(card(page, 'js-s1-run-b').getByTestId('verdict')).toContainText('Correct!');
  await expect(page.getByTestId('header-stats')).toHaveText(xp);
});

test('lesson console runs in the sandbox; the two-file modules lesson has no watch step', async ({ page }) => {
  await page.goto('/#/lesson?id=js-lesson-values-copy');
  const box = page.getByTestId('lesson-console');
  await box.getByLabel('JavaScript to run').fill('const a = { n: 1 }; const b = { ...a }; b.n = 2; console.log(a.n, b.n)');
  await box.getByRole('button', { name: 'Run' }).click();
  await expect(box.getByTestId('run-output')).toHaveText('1 2');
  await box.getByText('How to use the console').click();
  await expect(box.getByTestId('console-help')).toContainText('Each run starts fresh');

  await page.goto('/#/lesson?id=js-lesson-modules');
  await page.getByTestId('lesson-steps').getByRole('button', { name: 'Skip the warm-up' }).click();
  await expect(page.getByTestId('step-recap')).toBeVisible();
  await expect(page.getByTestId('step-watch')).toHaveCount(0);
  await expect(page.getByTestId('step-gotcha')).toContainText('Two module systems behave differently');
});

test('mastering Stage 1 opens Stage 2 with its five files; a Stage 2 locate is graded in The Study', async ({ page }) => {
  await seedSolved(page, (q) => q.stage === 1 && deterministic(q));
  await expect(page.getByTestId('stage-1')).toContainText('Cleared');
  await expect(page.getByTestId('stage-2')).toContainText('Open');
  await expect(page.getByTestId('lock-3')).toContainText('Master Stage 2 at 80%');

  await page.goto('/#/stage?n=2');
  for (const r of ['js-s2-agenda', 'js-s2-ingest', 'js-s2-orchard', 'js-s2-sessions', 'js-s2-tasks']) await expect(page.getByTestId(`repo-${r}`)).toBeVisible();
  await page.screenshot({ path: shot('m8-stage-2.png'), fullPage: true });

  await page.goto('/#/ide?repo=js-s2-agenda&q=js-s2-agenda-q4');
  await page.getByRole('button', { name: 'Start the exercises' }).click();
  await expect(task(page)).toContainText('displayed order');
  await gutterLine(page, 20).click();
  await task(page).getByRole('button', { name: 'Submit answer' }).click();
  await expect(task(page).getByTestId('verdict')).toContainText('Close, but not that line.');
  await task(page).getByRole('button', { name: 'Try again' }).click();
  await gutterLine(page, 21).click();
  await task(page).getByRole('button', { name: 'Submit answer' }).click();
  await expect(task(page).getByTestId('verdict')).toContainText('Correct!');

  // The console imports the repo's files and reproduces the symptom.
  await page.getByRole('tab', { name: 'Console' }).click();
  await page.getByLabel('JavaScript to run').fill(
    "import { sortSlots } from './src/index.js';\nconsole.log(sortSlots([{ id: 'b', start: '2025-03-01T01:00:00+02:00' }, { id: 'a', start: '2025-02-28T23:30:00Z' }]).map((s) => s.id).join(','))",
  );
  await page.getByRole('button', { name: 'Run', exact: true }).click();
  await expect(page.locator('#bpanel-console').getByTestId('run-output')).toHaveText('a,b');
  await page.screenshot({ path: shot('m8-study.png') });
});

test('a repo briefing opens before the first exercise, links its lessons and files, and reopens from the header', async ({ page }) => {
  await seedSolved(page, (q) => q.stage === 1 && deterministic(q));
  await page.goto('/#/ide?repo=js-s2-agenda&q=js-s2-agenda-q4');
  const dialog = page.getByRole('dialog', { name: 'Briefing' });
  await expect(dialog).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Briefing' })).toBeFocused();
  for (const h of ['What the code does', 'Files', 'Lessons it builds on', 'What to look for']) await expect(dialog.getByRole('heading', { name: h })).toBeVisible();
  const b = pack.briefings!['js-s2-agenda'];
  await expect(dialog.getByRole('listitem')).toHaveCount(b.files.length + b.lessons.length + b.lookFor.length);
  const dates = pack.lessons.find((l) => l.conceptId === 'js-dates')!;
  await expect(dialog.getByRole('link', { name: 'Dates, time zones, and instants' })).toHaveAttribute('href', `#/lesson?id=${dates.id}`);
  await expect(lowContrast(page)).resolves.toEqual([]);
  await page.screenshot({ path: shot('scope-c-briefing.png') });

  // Keyboard: Escape closes; the header button reopens it (also mid-question); a file in the map opens in the editor.
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await expect(task(page)).toContainText('displayed order');
  await page.getByRole('banner').getByRole('button', { name: 'Briefing' }).click();
  await dialog.getByRole('button', { name: /^src\/index\.js\s*: open in the editor$/ }).click();
  await expect(dialog).toBeHidden();
  await expect(page.getByRole('tab', { name: /index\.js/ })).toBeVisible();

  // Seen once: entering again goes straight to the exercises; a lesson link opens the Stage 1 lesson.
  await page.goto('/#/ide?repo=js-s2-agenda');
  await expect(task(page).getByRole('list', { name: 'Questions' })).toBeVisible();
  await expect(dialog).toBeHidden();
  await page.getByRole('banner').getByRole('button', { name: 'Briefing' }).click();
  await dialog.getByRole('button', { name: 'Start the exercises' }).focus();
  await page.keyboard.press('Enter');
  await expect(dialog).toBeHidden();
  await page.getByRole('banner').getByRole('button', { name: 'Briefing' }).click();
  await dialog.getByRole('link', { name: 'Dates, time zones, and instants' }).click();
  await expect(page).toHaveURL(new RegExp(`#/lesson\\?id=${dates.id}$`));
  await expect(dialog).toBeHidden();

  // Dark mode and phone width: readable, inside the screen.
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto('/#/ide?repo=js-s2-agenda');
  await page.getByRole('banner').getByRole('button', { name: 'Briefing' }).click();
  const box = (await dialog.boundingBox())!;
  expect(box.x).toBeGreaterThanOrEqual(0);
  expect(box.x + box.width).toBeLessThanOrEqual(375);
  expect(box.y + box.height).toBeLessThanOrEqual(812);
  await expect(lowContrast(page)).resolves.toEqual([]);
});

test('short answers forgive spacing and line breaks (Stage 3)', async ({ page }) => {
  await seedSolved(page, (q) => q.stage <= 2 && deterministic(q));
  await page.goto('/#/ide?repo=js-s3-dispatch&q=js-s3-dispatch-q5');
  await page.getByRole('button', { name: 'Start the exercises' }).click();
  const answer = task(page).getByRole('textbox', { name: 'Your answer' });
  await answer.click();
  await expect(answer).toBeFocused();
  await answer.fill('1=ready  1=undefined ready');
  await expect(answer).toHaveValue('1=ready  1=undefined ready');
  await task(page).getByRole('button', { name: 'Check' }).click();
  await expect(task(page).getByTestId('verdict')).toContainText('Correct!');
});

for (const [id, art, arena, title] of [
  ['js-boss-qs-01', 'knotmonger', 'noodle-mill', 'The Flattened Choices'],
  ['js-boss-marked-01', 'unbound-folio', 'reading-room', 'The Missing Footnote'],
  ['js-boss-multer-01', 'ronin', 'rain-station', 'The Vanishing Context'],
] as const) {
  test(`boss ${title}: its own art and arena`, async ({ page }) => {
    await seedSolved(page, (q) => q.stage <= 3 && deterministic(q));
    await page.goto(`/#/boss?id=${id}`);
    await expect(page.getByRole('heading', { name: title })).toBeVisible();
    await page.getByRole('button', { name: 'Start the fight' }).click();
    const bar = page.getByTestId('boss-bar');
    await expect(bar).toHaveAttribute('data-arena', arena);
    await expect(bar.locator(`svg[data-scene="${arena}"]`)).toHaveCount(1);
    await expect(bar.getByTestId('boss-sprite')).toHaveAttribute('data-boss-state', 'idle');
    expect(Object.keys(pack.issues.find((i) => i.id === id)!)).toContain('art');
    expect(pack.issues.find((i) => i.id === id)!.art).toBe(art);
    await page.screenshot({ path: shot(`m8-boss-${art}.png`) });
  });
}

test('boss fight on real content: a right pin deals damage, a wrong one costs a life; the console runs CommonJS', async ({ page }) => {
  await seedSolved(page, (q) => q.stage <= 3 && deterministic(q));
  await page.goto('/#/boss?id=js-boss-qs-01');
  await page.getByRole('button', { name: 'Start the fight' }).click();
  const bar = page.getByTestId('boss-bar');
  const tree = page.getByRole('tree', { name: 'Files' });
  const pin = async (file: string, line: number) => {
    await tree.getByRole('treeitem', { name: file }).first().click();
    await expect(page.getByRole('tab', { name: file, selected: true })).toBeVisible();
    // CodeMirror virtualizes its gutter. Centre the requested row before clicking so
    // scrolling and a viewport redraw cannot move another line under the pointer.
    await page.locator('.cm-scroller').first().evaluate((el, n) => {
      const row = el.querySelector('.cm-line')!;
      el.scrollTop = (n - 1) * row.getBoundingClientRect().height - el.clientHeight / 2;
    }, line);
    const number = gutterLine(page, line);
    await expect(number).toBeInViewport();
    await number.click();
    await expect(number).toHaveClass(/cm-activeLineGutter/);
    await page.keyboard.press('Alt+KeyP');
    await task(page).getByRole('button', { name: 'Submit location' }).click();
  };
  await pin('formats.js', 3);
  await expect(task(page).getByTestId('feedback-files')).toHaveText('The bug is not there. −1 life.');
  await expect(bar.getByTestId('lives')).toHaveAttribute('aria-label', 'Lives: 2 of 3');
  await pin('parse.js', 89);
  await expect(task(page).getByTestId('feedback-files')).toHaveText("That's where it goes wrong.");
  await expect(bar).toContainText('BOSS HP 85/100');

  await page.getByRole('tab', { name: 'Console' }).click();
  await expect(page.getByTestId('console-limits')).toContainText('npm packages');
  await page.getByLabel('JavaScript to run').fill("const qs = require('./lib');\nconsole.log(JSON.stringify(qs.parse('foo[]=1,2,3&foo[]=4,5,6', { comma: true })))");
  await page.getByRole('button', { name: 'Run', exact: true }).click();
  await expect(page.locator('#bpanel-console').getByTestId('run-output')).toHaveText('{"foo":["1","2","3","4","5","6"]}');

  // Reload mid-fight: the run is kept.
  await page.reload();
  await expect(bar).toContainText('BOSS HP 85/100');
  await expect(bar.getByTestId('lives')).toHaveAttribute('aria-label', 'Lives: 2 of 3');
});

test('answers on question ids the content no longer has are ignored and never reset the rest', async ({ page }) => {
  const first = pack.questions.find(deterministic)!.id;
  await seedSolved(page, (q) => q.id === first, ['q-closures-mcq', 'q-shop-click-subtotal']);
  await expect(page.getByTestId('header-stats')).not.toContainText('XP 0 ·');
  const kept = await page.getByTestId('header-stats').innerText();
  await page.reload();
  await expect(page.getByTestId('header-stats')).toHaveText(kept);
  await expect(page.getByTestId('toasts')).not.toContainText('reset');
  const stored = await page.evaluate(async () => {
    const db = await new Promise<IDBDatabase>((res, rej) => {
      const r = indexedDB.open('learning');
      r.onsuccess = () => res(r.result);
      r.onerror = () => rej(r.error);
    });
    const n = await new Promise<number>((res) => {
      const q = db.transaction('attempts').objectStore('attempts').count();
      q.onsuccess = () => res(q.result);
    });
    db.close();
    return n;
  });
  expect(stored).toBe(3);
});
