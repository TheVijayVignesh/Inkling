// The REAL Python curriculum in the shipped app (public/content/py, app on 4174, curriculum-* projects: chromium and webkit): Home
// lists all eight tracks and switches to Python; a Stage 1 lesson deep link runs real Python through the real Pyodide (CPython 3.14 on
// WebAssembly, served from node_modules by the app build) and prints what the content build recorded; a Stage 2 repo opens in The
// Study with its briefing and the console runs `main.py`; each boss arena loads with its own art. The long test also covers the
// console: `asyncio.run`, input, an uncaught exception, an infinite loop stopped at the limit and replaced, and a reload that starts
// from the Cache API.
import { readFileSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';
import { openIsland } from './map';
import type { ContentPack, Lesson, LessonStep, Question, Repo } from '../../src/lib/types';

test.use({ viewport: { width: 1280, height: 900 } });

const ROOT = 'public/content/py';
const pack = JSON.parse(readFileSync(`${ROOT}/pack.json`, 'utf8')) as ContentPack;
const deterministic = (q: Question) => q.type !== 'free_text';
const solvedUpTo = (stage: number) => pack.questions.filter((q) => q.stage <= stage && deterministic(q)).map((q) => q.id);

/** Stores fully correct attempts in IndexedDB, then reloads (same shape as curriculum-c.spec.ts). */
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

test('the world map has eight islands in order, Python with its counts, and opens Python', async ({ page }) => {
  await page.goto('/#/');
  await expect(page.getByTestId('island-js')).toBeVisible();
  const islands = page.getByTestId('world-map').locator('[data-testid^="island-"]');
  await expect(islands).toHaveCount(8);
  expect(await islands.evaluateAll((els) => els.map((e) => e.getAttribute('data-testid')))).toEqual(['island-js', 'island-svelte', 'island-react', 'island-sql', 'island-c', 'island-cpp', 'island-rust', 'island-py']);
  await expect(page.getByTestId('island-py')).toHaveAccessibleName(new RegExp(`, ${pack.concepts.length} concepts\\b`));
  await openIsland(page, 'py');
  await expect(page.getByTestId('track-title')).toHaveText('Python');
  await expect(page.getByTestId('header-track')).toHaveText('Python');
  await expect(page.getByTestId('continue-title')).toContainText(/Start here/);
  const gallery = page.getByTestId('boss-gallery');
  for (const i of pack.issues) await expect(gallery).toContainText(i.title);
  // Opening a track's page is not working in it: with no answers yet, no island is "You are here".
  await page.goto('/#/');
  await page.reload();
  await expect(page.getByTestId('island-py')).toBeVisible();
  await expect(page.getByTestId('world-map').locator('[aria-current]')).toHaveCount(0);
});

test('a Python Stage 2 repo opens in The Study with its briefing, lists every file, opens main.py first and runs it in the console', async ({ page }) => {
  test.setTimeout(240_000);
  await seed(page, solvedUpTo(1));
  const repoId = pack.repoIds.find((r) => r.startsWith('py-s2-'))!;
  const repo = JSON.parse(readFileSync(`${ROOT}/repos/${repoId}.json`, 'utf8')) as Repo;
  await page.goto(`/#/ide?repo=${repoId}`);
  const dialog = page.getByRole('dialog', { name: 'Briefing' });
  await expect(dialog).toBeVisible();
  for (const h of ['What the code does', 'Files', 'Lessons it builds on', 'What to look for']) await expect(dialog.getByRole('heading', { name: h })).toBeVisible();
  const b = pack.briefings![repoId];
  for (const f of b.files) await expect(dialog).toContainText(f.path);
  await page.getByRole('button', { name: 'Start the exercises' }).click();
  await expect(page.locator('#ide-right').getByRole('list', { name: 'Questions' })).toBeVisible();
  // The entry opens first (not README or the first file by name), highlighted by CodeMirror.
  await expect(page.getByRole('tablist', { name: 'Open files' }).getByRole('tab', { selected: true })).toHaveAttribute('title', repo.run!.entry);
  await expect(page.locator('.cm-content').first()).toContainText(repo.files[repo.run!.entry].split('\n').find((l) => l.trim())!.trim());
  await page.getByRole('tab', { name: 'Console' }).click();
  const con = page.getByTestId('py-console');
  await con.getByTestId('pyc-run').click();
  await expect(con.getByTestId('py-output')).toHaveAttribute('data-state', 'ok', { timeout: 200_000 });
  await expect(con.getByTestId('py-exit')).toHaveText('Exited with code 0.');
  await expect(con).toContainText(`Ran ${repo.run!.entry}`);
});

for (const issue of pack.issues)
  test(`the python boss "${issue.title}" loads with its own art and arena`, async ({ page }) => {
    await seed(page, solvedUpTo(3));
    await page.goto(`/#/boss?id=${issue.id}`);
    await expect(page.getByRole('heading', { name: issue.title })).toBeVisible();
    await page.getByRole('button', { name: 'Start the fight' }).click();
    // The fight opens on the Inkling driver (the repo's run entry), not on LICENSE (the first file by name).
    const repo = JSON.parse(readFileSync(`${ROOT}/repos/${issue.repoId}.json`, 'utf8')) as Repo;
    await expect(page.getByRole('tablist', { name: 'Open files' }).getByRole('tab', { selected: true })).toHaveAttribute('title', repo.run!.entry);
    const bar = page.getByTestId('boss-bar');
    const arena = await bar.getAttribute('data-arena');
    expect(arena).toBeTruthy();
    await expect(bar.locator(`svg[data-scene="${arena}"]`)).toHaveCount(1);
    expect(issue.art).toBeTruthy();
    await expect(bar.locator('svg').first()).toBeVisible();
  });

type Target = { lesson: Lesson; kind: 'explain' | 'watch' | 'gotcha'; code: string; stdout: string };
/** A step whose example runs to exit 0 with recorded output and no input, clock or randomness: the page must print the same. */
function findTarget(): Target | null {
  for (const lesson of pack.lessons) {
    const steps = (lesson.steps ?? []) as LessonStep[];
    for (const s of steps) {
      if (s.kind !== 'explain' && s.kind !== 'watch' && s.kind !== 'gotcha') continue;
      // Only a step that shows a runnable program: an explain or gotcha with its own code, or a watch (its code, else the lesson snippet).
      if (s.code === undefined && s.kind !== 'watch') continue;
      const code = s.code ?? lesson.snippet ?? '';
      const run = s.run;
      if (!run || run.exit !== 0 || !run.stdout || s.stdin || /input\(|import (random|time|datetime)|\bid\(|hash\(/.test(code)) continue;
      return { lesson, kind: s.kind, code, stdout: run.stdout };
    }
  }
  return null;
}
/** The first Stage 2 repo: its entry is main.py. */
const findRepo = (): string => pack.repoIds.find((r) => r.startsWith('py-s2-'))!;

test.describe('the real Python runtime', () => {
  test.setTimeout(240_000);

  test('downloads Python on the first Run only, runs a lesson example, a repo, asyncio, input, an exception and an infinite loop, and starts from the cache on reload', async ({ page }, info) => {
    const target = findTarget();
    const repoId = findRepo();
    expect(target, 'the pack has a Stage 1 lesson example that runs to exit 0 with recorded output').not.toBeNull();
    console.log(`[${info.project.name}] lesson ${target!.lesson.id}; repo ${repoId}`);
    const timings: Record<string, number> = {};
    const timed = async (name: string, f: () => Promise<void>) => {
      const t0 = Date.now();
      await f();
      timings[name] = Date.now() - t0;
    };
    const marks = () => page.evaluate(() => performance.getEntriesByType('measure').filter((e) => e.name.startsWith('inkling-py ')).map((e) => `${e.name.slice(11)}=${Math.round(e.duration)}`));
    // Requests of the page and of its workers (the runtime is fetched by a worker, which the page's resource timing does not list).
    const pyodideRequests: string[] = [];
    page.on('request', (r) => r.url().includes('/pyodide/') && pyodideRequests.push(r.url()));
    const fetched = () => Promise.resolve(pyodideRequests.length);

    // Nothing is downloaded on Home, and nothing on a Python page until Run is pressed.
    await page.goto('/#/');
    await expect(page.getByTestId('island-svelte')).toBeVisible();
    expect(await fetched()).toBe(0);
    const openLesson = async () => {
      await page.goto(`/#/lesson?id=${target!.lesson.id}`);
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
      const skip = page.getByTestId('lesson-steps').getByRole('button', { name: 'Skip the warm-up' });
      if (await skip.isVisible()) await skip.click();
      // Several steps of a lesson start with the same line (print('Start')): the step is the one whose code starts and ends with ours.
      const lines = target!.code.split('\n').map((l) => l.trim()).filter(Boolean);
      const esc = (t: string) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      return page.getByTestId(`step-${target!.kind}`).filter({ hasText: new RegExp(`${esc(lines[0])}[\\s\\S]*${esc(lines.at(-1)!)}`) }).first();
    };
    let step = await openLesson();
    await expect(step.getByTestId('py-run-button')).toHaveText('Download Python and run');
    expect(await fetched()).toBe(0);

    // First run: download + start Python + run.
    await timed('cold-download-and-first-run', async () => {
      await step.getByTestId('py-run-button').click();
      await expect(step.getByTestId('py-stdout')).toHaveText(target!.stdout.replace(/\n$/, ''), { timeout: 200_000 });
    });
    await expect(step.getByTestId('py-run-button')).toHaveText('Run again');
    expect(pyodideRequests.some((u) => u.endsWith('/pyodide.asm.wasm'))).toBe(true);
    expect(pyodideRequests.every((u) => /\/pyodide\/[\d.]+\/(pyodide\.mjs|pyodide\.asm\.mjs|pyodide\.asm\.wasm|python_stdlib\.zip|pyodide-lock\.json)$/.test(u))).toBe(true);
    console.log(`[${info.project.name}] marks after the first run: ${(await marks()).join(' ')}`);
    await timed('warm-run-again', async () => {
      await step.getByTestId('py-run-button').click();
      await expect(step.getByTestId('py-timing')).toBeVisible();
    });

    // The Study console on a repo: its own entry, then programs typed over the entry file (an edited copy; the repo is untouched).
    await page.goto(`/#/ide?repo=${repoId}`);
    await page.getByRole('button', { name: 'Start the exercises' }).click();
    await page.getByRole('tab', { name: 'Console' }).click();
    const con = page.getByTestId('py-console');
    await expect(con).toBeVisible();
    await timed('repo-run', async () => {
      await con.getByTestId('pyc-run').click();
      await expect(con.getByTestId('py-output')).toHaveAttribute('data-state', 'ok');
    });
    const entryText = await con.getByTestId('pyc-code').inputValue();
    expect(entryText.length).toBeGreaterThan(0);
    const entry = (await con.getByTestId('pyc-file').inputValue().catch(() => '')) || 'main.py';
    const program = async (code: string, stdin = '') => {
      await con.getByTestId('pyc-code').fill(code);
      await con.getByTestId('pyc-stdin').fill(stdin);
      await con.getByTestId('pyc-run').click();
    };
    console.log(`[${info.project.name}] console entry file: ${entry}`);

    await program('import asyncio\nasync def main():\n    await asyncio.sleep(0.01)\n    return "async ok"\nprint(asyncio.run(main()))\n');
    await expect(con.getByTestId('py-stdout')).toHaveText('async ok');
    await program('n = int(input())\nprint(n * 2)\n', '21\n');
    await expect(con.getByTestId('py-stdout')).toHaveText('42');
    await program('print("héllo ✓")\nimport sys\nprint("to stderr", file=sys.stderr)\nsys.exit(3)\n');
    await expect(con.getByTestId('py-output')).toHaveAttribute('data-state', 'exit');
    await expect(con.getByTestId('py-stdout')).toHaveText('héllo ✓');
    await expect(con.getByTestId('py-stderr')).toHaveText('to stderr');
    await expect(con.getByTestId('py-exit')).toHaveText('Exited with code 3.');
    await program('def f(x):\n    return 1 / x\n\nprint("before")\nf(0)\n');
    await expect(con.getByTestId('py-output')).toHaveAttribute('data-state', 'exception');
    await expect(con.getByTestId('py-headline')).toHaveText('It stopped with ZeroDivisionError on line 2.');
    await expect(con.getByTestId('py-stdout')).toHaveText('before');
    await expect(con.getByRole('button', { name: 'Go to line 2 of ' + entry })).toBeVisible();
    await program('import threading\nthreading.Thread(target=print).start()\n');
    await expect(con.getByTestId('py-headline')).toHaveText(/It stopped with RuntimeError/);
    // Nothing leaks from one run into the next: every program starts in a fresh interpreter.
    await program('import json, builtins\njson.leak = 1\nbuiltins.leak = 1\nprint("set")\n');
    await expect(con.getByTestId('py-stdout')).toHaveText('set');
    await program('import json, builtins\nprint(hasattr(json, "leak"), hasattr(builtins, "leak"))\n');
    await expect(con.getByTestId('py-stdout')).toHaveText('False False');

    // A program that never ends is stopped at the limit, and the next run is not slower for it.
    await timed('infinite-loop-stopped', async () => {
      await program('while True:\n    pass\n');
      await expect(con.getByTestId('py-output')).toHaveAttribute('data-state', 'timeout', { timeout: 30_000 });
    });
    expect(timings['infinite-loop-stopped']).toBeLessThan(15_000);
    await timed('run-after-the-loop', async () => {
      await program('print("alive")\n');
      await expect(con.getByTestId('py-stdout')).toHaveText('alive');
    });
    await program('for i in range(100000):\n    print(i)\n');
    await expect(con.getByTestId('py-output')).toHaveAttribute('data-state', /truncated|ok/);
    await program('print("after the flood")\n');
    await expect(con.getByTestId('py-stdout')).toHaveText('after the flood');
    console.log(`[${info.project.name}] marks after the console: ${(await marks()).join(' ')}`);

    // A new page load in the same browser: the runtime files come from the Cache API, not the network.
    await page.goto('/#/track');
    await page.reload();
    // Chromium: from here on the network may not serve any runtime file, the Cache API must. (Playwright's WebKit runs an ephemeral
    // session that drops every Cache API entry on a reload, so there the files simply download again; real Safari keeps them.)
    if (info.project.name.endsWith('chromium')) await page.route('**/pyodide/**/*.{wasm,zip,json}', (route) => route.abort());
    step = await openLesson();
    await timed('cached-load-and-first-run', async () => {
      await step.getByTestId('py-run-button').click();
      await expect(step.getByTestId('py-stdout')).toHaveText(target!.stdout.replace(/\n$/, ''), { timeout: 120_000 });
    });
    console.log(`[${info.project.name}] marks after the cached load: ${(await marks()).join(' ')}`);
    const cached = await page.evaluate(async () => (await caches.keys()).length);
    console.log(`[${info.project.name}] timings ms: ${JSON.stringify(timings)} cacheEntries=${cached} jspi=${await page.evaluate(() => typeof (WebAssembly as unknown as { Suspending?: unknown }).Suspending)}`);
    info.annotations.push({ type: 'timings', description: JSON.stringify(timings) });
  });
});
