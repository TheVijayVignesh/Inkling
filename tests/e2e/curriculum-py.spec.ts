// The REAL Python runtime in the shipped app (app on 4174, runs in the curriculum-* projects: chromium and webkit): a lesson deep link
// runs real Python through the real Pyodide (CPython 3.14 on WebAssembly, served from node_modules by the app build) and prints what
// the content build recorded; the Study console runs a repo, `asyncio.run`, input, an uncaught exception, an infinite loop that is
// stopped at the limit and replaced, and a reload that starts from the Cache API.
// The Python track is unlisted and its pack may not be published yet (`public/content/py`): then the fixture pack stands in, served
// to the page by a route (the real pack is used as soon as it exists, with no change here).
import { existsSync, readFileSync } from 'node:fs';
import { extname, join } from 'node:path';
import { expect, test, type Page } from '@playwright/test';
import type { ContentPack, Lesson, LessonStep, Repo } from '../../src/lib/types';

test.use({ viewport: { width: 1280, height: 900 } });

const REAL = existsSync('public/content/py/pack.json');
const ROOT = REAL ? 'public/content/py' : 'tests/fixtures/content/py';
const pack = JSON.parse(readFileSync(`${ROOT}/pack.json`, 'utf8')) as ContentPack;

/** The fixture pack, served as /content/py/* when the real pack is not published yet. */
async function servePack(page: Page) {
  if (REAL) return;
  await page.route('**/content/py/**', (route) => {
    const rel = new URL(route.request().url()).pathname.replace(/^.*\/content\/py\//, '');
    const file = join(ROOT, rel);
    if (rel.includes('..') || !existsSync(file)) return route.fulfill({ status: 404, body: 'not found' });
    return route.fulfill({ status: 200, contentType: extname(file) === '.json' ? 'application/json' : 'text/plain', body: readFileSync(file) });
  });
}

type Target = { lesson: Lesson; kind: 'explain' | 'watch' | 'gotcha'; code: string; stdout: string };
/** A step whose example runs to exit 0 with recorded output and no input, clock or randomness: the page must print the same. */
function findTarget(): Target | null {
  for (const lesson of pack.lessons) {
    const steps = (lesson.steps ?? []) as LessonStep[];
    for (const s of steps) {
      if (s.kind !== 'explain' && s.kind !== 'watch' && s.kind !== 'gotcha') continue;
      const code = s.code ?? lesson.snippet ?? '';
      const run = s.run ?? (s.code === undefined ? lesson.run : undefined);
      if (!run || run.exit !== 0 || !run.stdout || s.stdin || /input\(|import (random|time|datetime)|\bid\(|hash\(/.test(code)) continue;
      return { lesson, kind: s.kind, code, stdout: run.stdout };
    }
  }
  return null;
}
async function findRepo(): Promise<string | null> {
  for (const id of pack.repoIds ?? []) {
    const file = `${ROOT}/repos/${id}.json`;
    if (!existsSync(file)) continue;
    const repo = JSON.parse(readFileSync(file, 'utf8')) as Repo;
    if (repo.run) return id;
  }
  return null;
}

test.describe('the real Python runtime', () => {
  test.setTimeout(240_000);

  test('downloads Python on the first Run only, runs a lesson example, a repo, asyncio, input, an exception and an infinite loop, and starts from the cache on reload', async ({ page }, info) => {
    const target = findTarget();
    const repoId = await findRepo();
    test.skip(!target || !repoId, `the Python pack (${REAL ? 'real' : 'fixture'}) has no runnable lesson example or repo yet`);
    console.log(`[${info.project.name}] pack: ${REAL ? 'public/content/py' : 'fixture (the real pack is not published yet)'}; lesson ${target!.lesson.id}; repo ${repoId}`);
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
    await servePack(page);

    // Nothing is downloaded on Home, and nothing on a Python page until Run is pressed.
    await page.goto('/#/');
    await expect(page.getByTestId('lang-svelte')).toBeVisible();
    expect(await fetched()).toBe(0);
    const openLesson = async () => {
      await page.goto(`/#/lesson?id=${target!.lesson.id}`);
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
      const skip = page.getByTestId('lesson-steps').getByRole('button', { name: 'Skip the warm-up' });
      if (await skip.isVisible()) await skip.click();
      const firstLine = target!.code.split('\n').find((l) => l.trim())!.trim();
      return page.getByTestId(`step-${target!.kind}`).filter({ hasText: firstLine }).first();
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
    await page.goto('/#/');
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
