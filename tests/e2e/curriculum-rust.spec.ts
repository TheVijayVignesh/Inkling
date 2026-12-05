// The REAL Rust curriculum in the shipped app (public/content/rust, app on 4174, curriculum-* projects). Rust does not run in the
// browser: every run is recorded when the content is built, so this covers what the learner sees of those records. The island and
// its Today page (no bosses yet), a lesson whose code and checks render, the recorded compiler message of a program that does not
// compile, a predict check graded against the recorded output, and a Stage 2 repo that opens in The Study with its recorded cargo runs.
import { readFileSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';
import type { ContentPack, Question, Repo } from '../../src/lib/types';

test.use({ viewport: { width: 1280, height: 900 } });

const ROOT = 'public/content/rust';
const pack = JSON.parse(readFileSync(`${ROOT}/pack.json`, 'utf8')) as ContentPack;
const card = (page: Page, id: string) => page.getByTestId(`check-${id}`);

test('Rust is on the world map after C++ and opens its page: no bosses yet, and Stage 4 says so too', async ({ page }) => {
  await page.goto('/#/');
  await expect(page.getByTestId('island-rust')).toContainText(`${pack.concepts.length} concepts`);
  await expect(page.getByTestId('island-rust')).toContainText('after C++');
  await page.getByTestId('island-rust').click();
  await expect(page.getByTestId('track-title')).toHaveText('Rust');
  expect(pack.issues).toHaveLength(0);
  await expect(page.getByTestId('boss-gallery')).toContainText('No bosses yet.');
  await page.goto('/#/stage?track=rust&n=4');
  await expect(page.getByTestId('stage-bosses')).toContainText('No bosses yet.');
  await page.goto('/#/skills?track=rust');
  await expect(page.getByRole('heading', { name: 'Skill map' })).toBeVisible();
});

test('a Rust lesson shows its code and checks, the recorded compiler message of a typo, and grades a predict check against the recorded output', async ({ page }) => {
  await page.goto('/#/lesson?id=rust-lesson-hello');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  const skip = page.getByTestId('lesson-steps').getByRole('button', { name: 'Skip the warm-up' });
  if (await skip.isVisible()) await skip.click();
  const lesson = pack.lessons.find((l) => l.id === 'rust-lesson-hello')!;
  for (const id of lesson.questionIds) await expect(card(page, id)).toBeVisible();
  await expect(page.locator('.cm-content').filter({ hasText: 'fn main' }).first()).toBeVisible();
  // The step with the typo: "Show what the compiler said" reveals rustc's own message with its error code.
  const typo = page.getByTestId('step-explain').filter({ hasText: 'nme' }).first();
  await typo.getByRole('button', { name: 'Show what the compiler said' }).click();
  await expect(typo.getByTestId('rust-output')).toHaveAttribute('data-state', 'compile-error');
  await expect(typo.getByTestId('rust-compiler')).toContainText('error[E0425]: cannot find value `nme` in this scope');
  await expect(typo.getByTestId('rust-codes')).toContainText('E0425');
  // A predict check is graded against the output recorded at build time.
  const predict = card(page, 'rust-s1-hello-a');
  await predict.getByLabel('Your prediction').fill('a\n6');
  await predict.getByRole('button', { name: 'Lock in and check' }).click();
  await expect(predict.getByTestId('verdict')).toContainText('Not quite');
  await predict.getByRole('button', { name: 'Try again' }).click();
  await predict.getByLabel('Your prediction').fill('a\n6\nb 6\n');
  await predict.getByRole('button', { name: 'Lock in and check' }).click();
  await expect(predict.getByTestId('verdict')).toContainText('Correct!');
});

test('a Rust Stage 2 repo opens in The Study and its console shows the recorded cargo runs, one tab each', async ({ page }) => {
  const repoId = 'rust-s2-todo';
  const repo = JSON.parse(readFileSync(`${ROOT}/repos/${repoId}.json`, 'utf8')) as Repo;
  expect(repo.recorded!.length).toBeGreaterThanOrEqual(2);
  await page.goto(`/#/ide?repo=${repoId}`);
  await expect(page.getByRole('dialog', { name: 'Briefing' })).toBeVisible();
  await page.getByRole('button', { name: 'Start the exercises' }).click();
  await expect(page.locator('#ide-right').getByRole('list', { name: 'Questions' })).toBeVisible();
  await expect(page.locator('.cm-content').first()).toContainText('fn ');
  await page.getByRole('tab', { name: 'Console' }).click();
  const con = page.getByTestId('rust-console');
  await expect(con).toBeVisible();
  await expect(con.getByTestId('rustc-tab')).toHaveCount(repo.recorded!.length);
  await expect(con.getByTestId('rust-command')).toContainText(`$ ${repo.recorded![0].command}`);
  await expect(con.getByTestId('rust-output')).toHaveAttribute('data-state', 'ok');
  await expect(con.getByTestId('rust-stdout')).toContainText(repo.recorded![0].stdout!.split('\n')[0]);
  await con.getByTestId('rustc-tab').last().click();
  await expect(con.getByTestId('rust-command')).toContainText(repo.recorded!.at(-1)!.command);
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

test('answering every auto-graded question opens each stage in turn (a concept a stage asks little about needs all of it), and Stage 4 opens onto "No bosses yet"', async ({ page }) => {
  await seedUpTo(page, 3);
  await page.goto('/#/stage?track=rust&n=3');
  await expect(page.getByTestId('stage-status')).toContainText(/Cleared/i);
  await page.goto('/#/stage?track=rust&n=4');
  await expect(page.getByTestId('stage-status')).not.toContainText(/LOCKED/);
  await expect(page.getByTestId('stage-bosses')).toContainText('No bosses yet.');
  await page.goto('/#/track?track=rust');
  await expect(page.getByTestId('boss-gallery')).toContainText('No bosses yet.');
});
