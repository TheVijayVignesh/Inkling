// The REAL C and C++ curricula in the shipped app (public/content/c|cpp, app on 4174): Home lists all eight tracks, a lesson deep
// link runs real code through the real toolchain (clang in WebAssembly, served from node_modules by the app build), a Stage 2
// repo opens with its briefing, and a boss arena loads with its own art. Runs in the curriculum-* projects (chromium and webkit).
import { readFileSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';
import { openIsland } from './map';
import type { ContentPack, Language, Question } from '../../src/lib/types';

test.use({ viewport: { width: 1280, height: 900 } });

const packs = Object.fromEntries(
  (['js', 'svelte', 'sql', 'c', 'cpp'] as Language[]).map((t) => [t, JSON.parse(readFileSync(`public/content/${t}/pack.json`, 'utf8')) as ContentPack]),
) as Record<Language, ContentPack>;
const deterministic = (q: Question) => q.type !== 'free_text';
const solvedUpTo = (t: Language, stage: number) => packs[t].questions.filter((q) => q.stage <= stage && deterministic(q)).map((q) => q.id);

/** Stores fully correct attempts in IndexedDB, then reloads (same shape as curriculum-tracks.spec.ts). */
async function seed(page: Page, ids: string[]) {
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

test('the world map has eight islands in order, C and C++ with their counts, and opens C and C++', async ({ page }) => {
  await page.goto('/#/');
  await expect(page.getByTestId('island-js')).toBeVisible();
  const islands = page.getByTestId('world-map').locator('[data-testid^="island-"]');
  await expect(islands).toHaveCount(8);
  expect(await islands.evaluateAll((els) => els.map((e) => e.getAttribute('data-testid')))).toEqual(['island-js', 'island-svelte', 'island-react', 'island-sql', 'island-c', 'island-cpp', 'island-rust', 'island-py']);
  // The count is in the link's accessible name (the plate itself says "Not started").
  for (const t of ['c', 'cpp'] as const) await expect(page.getByTestId(`island-${t}`)).toHaveAccessibleName(new RegExp(`, ${packs[t].concepts.length} concepts\\b`));
  await openIsland(page, 'c');
  await expect(page.getByTestId('track-title')).toHaveText('C');
  await expect(page.getByTestId('header-track')).toHaveText('C');
  await expect(page.getByTestId('continue-title')).toContainText(/Start here|Compiling and running C/);
  const gallery = page.getByTestId('boss-gallery');
  for (const i of packs.c.issues) await expect(gallery).toContainText(i.title);
  await page.goto('/#/');
  await openIsland(page, 'cpp');
  await expect(page.getByTestId('header-track')).toHaveText('C++');
  for (const i of packs.cpp.issues) await expect(gallery).toContainText(i.title);
  // Opening a track's page is not working in it: with no answers yet, no island is "You are here".
  await page.goto('/#/');
  await page.reload();
  await expect(page.getByTestId('island-cpp')).toBeVisible();
  await expect(page.getByTestId('world-map').locator('[aria-current]')).toHaveCount(0);
});

/**
 * The first lesson step that carries a recorded build-time run with output: its program's real run in the browser prints the
 * same. `nth` is its position among the steps of its kind that have a Run button (the others may precede it).
 */
const firstRun = (t: Language, lessonId: string) => {
  const steps = packs[t].lessons.find((l) => l.id === lessonId)!.steps! as unknown as { kind: string; code?: string; run?: { stdout: string } }[];
  const i = steps.findIndex((s) => s.run?.stdout);
  const step = steps[i];
  const nth = steps.slice(0, i).filter((s) => s.kind === step.kind && s.code && s.run).length;
  return { kind: step.kind, nth, stdout: step.run!.stdout.trim().split('\n')[0] };
};
const runCard = (page: Page, r: ReturnType<typeof firstRun>) =>
  page.getByTestId(`step-${r.kind}`).filter({ has: page.getByTestId('native-run-button') }).nth(r.nth);

test.describe('the real toolchain on the real curriculum', () => {
  test.setTimeout(420_000);

  for (const [t, lessonId] of [
    ['c', 'c-lesson-run'],
    ['cpp', 'cpp-lesson-compile-model'],
  ] as const) {
    test(`a ${t} lesson deep link runs its example through clang and prints what the build recorded`, async ({ page }) => {
      const r = firstRun(t, lessonId);
      await page.goto(`/#/lesson?id=${lessonId}`);
      await page.getByTestId('lesson-steps').getByRole('button', { name: 'Skip the warm-up' }).click();
      const card = runCard(page, r);
      const run = card.getByTestId('native-run-button');
      await expect(run).toHaveText(/Download the (C|C\+\+) tools and run|Run/);
      await run.click();
      await expect(card.getByTestId('c-stdout')).toContainText(r.stdout, { timeout: 360_000 });
      await expect(card.getByTestId('c-headline')).toContainText('exit');
    });
  }

  test('a cpp lesson and a c lesson share one session: the second compile of the other language reuses the downloaded tools', async ({ page }) => {
    const c = firstRun('c', 'c-lesson-variables');
    const cpp = firstRun('cpp', 'cpp-lesson-from-java-python');
    for (const [id, r] of [
      ['c-lesson-variables', c],
      ['cpp-lesson-from-java-python', cpp],
    ] as const) {
      await page.goto(`/#/lesson?id=${id}`);
      await page.getByTestId('lesson-steps').getByRole('button', { name: 'Skip the warm-up' }).click();
      const card = runCard(page, r);
      await card.getByTestId('native-run-button').click();
      await expect(card.getByTestId('c-stdout')).toContainText(r.stdout, { timeout: 360_000 });
    }
  });
});

for (const t of ['c', 'cpp'] as const) {
  test(`a ${t} Stage 2 repo opens in The Study with its briefing, listing every code file`, async ({ page }) => {
    await seed(page, solvedUpTo(t, 1));
    const repoId = packs[t].repoIds.find((r) => r.startsWith(`${t}-s2-`))!;
    await page.goto(`/#/ide?repo=${repoId}`);
    const dialog = page.getByRole('dialog', { name: 'Briefing' });
    await expect(dialog).toBeVisible();
    for (const h of ['What the code does', 'Files', 'Lessons it builds on', 'What to look for']) await expect(dialog.getByRole('heading', { name: h })).toBeVisible();
    const b = packs[t].briefings![repoId];
    for (const f of b.files) await expect(dialog).toContainText(f.path);
    await page.getByRole('button', { name: 'Start the exercises' }).click();
    await expect(page.locator('#ide-right').getByRole('list', { name: 'Questions' })).toBeVisible();
    // The repo's sources are in the editor (a C or C++ file, highlighted by CodeMirror).
    await expect(page.locator('.cm-content').first()).toContainText(/#include|int |void /);
  });

  for (const issue of packs[t].issues)
    test(`the ${t} boss "${issue.title}" loads with its own art and arena`, async ({ page }) => {
      await seed(page, solvedUpTo(t, 3));
      await page.goto(`/#/boss?id=${issue.id}`);
      await expect(page.getByRole('heading', { name: issue.title })).toBeVisible();
      await page.getByRole('button', { name: 'Start the fight' }).click();
      const bar = page.getByTestId('boss-bar');
      const arena = await bar.getAttribute('data-arena');
      expect(arena).toBeTruthy();
      await expect(bar.locator(`svg[data-scene="${arena}"]`)).toHaveCount(1);
      expect(issue.art).toBeTruthy();
      await expect(bar.locator('svg').first()).toBeVisible();
    });
}
