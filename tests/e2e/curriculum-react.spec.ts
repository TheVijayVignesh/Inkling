// The REAL React curriculum in the shipped app (public/content/react, app on 4174, curriculum-* projects): its island on the world
// map and its Today page with its three bosses, a Stage 1 lesson that renders its code and its
// checks and renders a snippet in the sandbox frame, a predict check graded against a real render, and a Stage 2 repo that opens in
// The Study with the React console (a repo component rendered in the preview); each boss arena loads with its own art, and a boss console renders its
// driver and shows the bug.
import { readFileSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';
import { openIsland } from './map';
import type { ContentPack, Question, Repo } from '../../src/lib/types';

test.use({ viewport: { width: 1280, height: 900 } });

const ROOT = 'public/content/react';
const pack = JSON.parse(readFileSync(`${ROOT}/pack.json`, 'utf8')) as ContentPack;
const card = (page: Page, id: string) => page.getByTestId(`check-${id}`);

test('React is on the world map with its counts and opens its page: its three bosses in the gallery and on Stage 4', async ({ page }) => {
  await page.goto('/#/');
  await expect(page.getByTestId('island-react')).toHaveAccessibleName(new RegExp(`, ${pack.concepts.length} concepts\\b`));
  // After JavaScript: the road from JavaScript leads to it.
  await expect(page.getByTestId('world-map').locator('[data-route="js-react"]')).toHaveCount(1);
  await openIsland(page, 'react');
  await expect(page.getByTestId('track-title')).toHaveText('React');
  await expect(page.getByTestId('continue-title')).toContainText(/Start here/);
  expect(pack.issues).toHaveLength(3);
  for (const i of pack.issues) await expect(page.getByTestId('boss-gallery')).toContainText(i.title);
  await page.goto('/#/stage?track=react&n=4');
  for (const i of pack.issues) await expect(page.getByTestId('stage-bosses')).toContainText(i.title);
  await page.goto('/#/skills?track=react');
  await expect(page.getByRole('heading', { name: 'Skill map' })).toBeVisible();
});

test('a React lesson shows its code and its checks, renders a snippet, and grades a predict check against a real render', async ({ page }) => {
  await page.goto('/#/lesson?id=react-lesson-jsx');
  await expect(page.getByRole('heading', { level: 1, name: 'JSX' })).toBeVisible();
  const skip = page.getByTestId('lesson-steps').getByRole('button', { name: 'Skip the warm-up' });
  if (await skip.isVisible()) await skip.click();
  const lesson = pack.lessons.find((l) => l.id === 'react-lesson-jsx')!;
  expect(lesson.questionIds.length).toBeGreaterThanOrEqual(4);
  for (const id of lesson.questionIds) await expect(card(page, id)).toBeVisible();
  // A step's code is on the page, and "Render the snippet" mounts it in the sandbox frame.
  const step = page.getByTestId('step-explain').first();
  await expect(step.locator('.cm-content')).toContainText('export default function App');
  await step.getByRole('button', { name: 'Render the snippet' }).click();
  await expect(step.getByTestId('snippet-preview').locator('iframe, *').first()).toBeVisible();
  // The predict check: wrong, then right (graded against what the component prints when it really renders).
  const predict = card(page, 'react-s1-jsx-c');
  await predict.getByLabel('Your prediction').fill('nothing');
  await predict.getByRole('button', { name: 'Lock in and run' }).click();
  await expect(predict.getByTestId('verdict')).toContainText('Not quite', { timeout: 30_000 });
  await expect(predict.getByTestId('run-output')).toHaveText('object h1 Hi');
  await predict.getByRole('button', { name: 'Try again' }).click();
  await predict.getByLabel('Your prediction').fill('object h1 Hi');
  await predict.getByRole('button', { name: 'Lock in and run' }).click();
  await expect(predict.getByTestId('verdict')).toContainText('Correct!', { timeout: 30_000 });
});

test('a React Stage 2 repo opens in The Study with its briefing and files, and the console renders one of its components', async ({ page }) => {
  test.setTimeout(120_000);
  const repoId = pack.repoIds.find((r) => r.startsWith('react-s2-'))!;
  const repo = JSON.parse(readFileSync(`${ROOT}/repos/${repoId}.json`, 'utf8')) as Repo;
  await page.goto(`/#/ide?repo=${repoId}`);
  const dialog = page.getByRole('dialog', { name: 'Briefing' });
  await expect(dialog).toBeVisible();
  for (const f of pack.briefings![repoId].files) await expect(dialog).toContainText(f.path);
  await page.getByRole('button', { name: 'Start the exercises' }).click();
  await expect(page.locator('#ide-right').getByRole('list', { name: 'Questions' })).toBeVisible();
  await expect(page.locator('.cm-content').first()).toBeVisible();
  await page.getByRole('tab', { name: 'Console' }).click();
  const con = page.getByTestId('react-console');
  await expect(con).toBeVisible();
  const component = 'src/Cart.jsx';
  expect(Object.keys(repo.files)).toContain(component);
  await con.getByLabel('Render a repo component').selectOption(component);
  await con.getByRole('button', { name: 'Run', exact: true }).click();
  // The component is rendered in a sandboxed frame inside the preview.
  await expect(con.frameLocator('iframe[title="Component preview"]').getByRole('heading', { name: 'Tea shop' })).toBeVisible({ timeout: 60_000 });
});

/** Fully correct attempts for every auto-graded question up to a stage (stored in IndexedDB, then reload). */
async function seedUpTo(page: Page, stage: number) {
  const ids = pack.questions.filter((q: Question) => q.stage <= stage && q.type !== 'free_text').map((q) => q.id);
  await page.goto('/#/track');
  await expect(page.getByTestId('header-stats')).toContainText('LV');
  await page.evaluate(async (ids) => {
    const db = await new Promise<IDBDatabase>((res, rej) => {
      const r = indexedDB.open('learning');
      r.onsuccess = () => res(r.result);
      r.onerror = () => rej(r.error);
    });
    const tx = db.transaction(['attempts'], 'readwrite');
    let ts = Date.now() - 60_000;
    for (const questionId of ids) tx.objectStore('attempts').add({ questionId, answer: null, score: 1, hintsUsed: 0, timeMs: 1, gradedBy: 'deterministic', ts: ts++ });
    await new Promise((r) => (tx.oncomplete = r));
    db.close();
  }, ids);
  await page.reload();
  await expect(page.getByTestId('header-stats')).toContainText('LV');
}

test('answering every auto-graded question opens each stage in turn (a concept a stage asks little about needs all of it), and Stage 4 opens onto its bosses', async ({ page }) => {
  await seedUpTo(page, 3);
  await page.goto('/#/stage?track=react&n=3');
  await expect(page.getByTestId('stage-status')).toContainText(/Cleared/i);
  await page.goto('/#/stage?track=react&n=4');
  await expect(page.getByTestId('stage-status')).not.toContainText(/LOCKED/);
  for (const i of pack.issues) await expect(page.getByTestId('stage-bosses')).toContainText(i.title);
});

for (const issue of pack.issues)
  test(`the react boss "${issue.title}" loads with its own art and arena`, async ({ page }) => {
    await seedUpTo(page, 3);
    await page.goto(`/#/boss?id=${issue.id}`);
    await expect(page.getByRole('heading', { name: issue.title })).toBeVisible();
    await page.getByRole('button', { name: 'Start the fight' }).click();
    // The fight opens on the Inkling driver, not on LICENSE (the first file by name).
    await expect(page.getByRole('tablist', { name: 'Open files' }).getByRole('tab', { selected: true })).toHaveAttribute('title', 'inkling-driver.jsx');
    const bar = page.getByTestId('boss-bar');
    const arena = await bar.getAttribute('data-arena');
    expect(arena).toBeTruthy();
    await expect(bar.locator(`svg[data-scene="${arena}"]`)).toHaveCount(1);
    expect(issue.art).toBeTruthy();
    await expect(bar.locator('svg').first()).toBeVisible();
  });

test('in a React boss fight the console renders the Inkling driver, and the browser frame shows the bug the build recorded', async ({ page }) => {
  test.setTimeout(120_000);
  // jotai #3371: the driver shims `process` for the frame; the second reader of the label misses the onMount update.
  await seedUpTo(page, 3);
  await page.goto('/#/boss?id=react-boss-jotai-3371');
  await page.getByRole('button', { name: 'Start the fight' }).click();
  await page.getByRole('tab', { name: 'Console' }).click();
  const con = page.getByTestId('react-console');
  await con.getByLabel('Render a repo component').selectOption('inkling-driver.jsx');
  await con.getByRole('button', { name: 'Run', exact: true }).click();
  const frame = con.frameLocator('iframe[title="Component preview"]');
  await expect(frame.getByText('Header: Ada is online')).toBeVisible({ timeout: 60_000 });
  await expect(frame.getByText('Footer: Ada is checking')).toBeVisible();
});
