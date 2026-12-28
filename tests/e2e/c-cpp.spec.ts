// C and C++ with a FAKE runner (engine suite, fixture app on 4173): no toolchain is ever downloaded or run. The page gets
// `window.__INKLING_C_RUNNER__` (the e2e hook of getCRunner) scripted by program text, so the tests cover the app's own work:
// the lesson Run UI, the first-run download state, compile errors with clickable lines, stdin, the build-time run shown when
// no runner exists, the predict-output states (graded run, recorded fallback, blocked), and the Study console build.
// The pack under test is tests/fixtures/content/c|cpp (written by scripts/fixtures/build-c-fixtures.mjs), deep-linked (they are also listed on Home).
import { expect, test, type Page } from '@playwright/test';

test.use({ viewport: { width: 1280, height: 900 } });

type Mode = { state?: 'cold' | 'ready'; broken?: 'predict-compile' | 'predict-timeout'; throwOnPrepare?: boolean };

/** Installs the scripted runner. `window.__cCalls` records every request. */
async function fakeRunner(page: Page, mode: Mode = {}) {
  await page.addInitScript((m) => {
    const w = window as unknown as Record<string, unknown>;
    const calls: unknown[] = [];
    w.__cCalls = calls;
    let state = m.state ?? 'cold';
    const result = (over: object) => ({ stdout: '', stderr: '', exitCode: 0, compileErrors: [], warnings: [], timedOut: false, ms: { compile: 3, run: 1 }, ...over });
    w.__INKLING_C_RUNNER__ = {
      status: () => state,
      async prepare(onProgress?: (done: number, total: number) => void) {
        if (m.throwOnPrepare) throw new Error('offline');
        state = 'cold';
        onProgress?.(1, 4);
        await new Promise((r) => setTimeout(r, 120));
        onProgress?.(4, 4);
        state = 'ready';
      },
      async compileAndRun(req: { files: Record<string, string>; stdin?: string; std: string }) {
        calls.push(req);
        const src = Object.values(req.files).join('\n');
        const first = Object.keys(req.files)[0];
        if (src.includes('syntax_error_here')) return result({ exitCode: null, compileErrors: [{ file: 'tally.c', line: 2, col: 5, severity: 'error', message: "unknown type name 'syntax_error_here'" }] });
        if (src.includes('return y;')) return result({ exitCode: null, compileErrors: [{ file: first, line: 1, col: 25, severity: 'error', message: "use of undeclared identifier 'y'" }] });
        if (src.includes('n * 5')) {
          if (m.broken === 'predict-compile') return result({ exitCode: null, compileErrors: [{ file: first, line: 4, col: 3, severity: 'error', message: 'expected expression' }] });
          if (m.broken === 'predict-timeout') return result({ exitCode: null, timedOut: true });
          return result({ stdout: '2 10\n' });
        }
        if (src.includes('scanf')) return result({ stdout: (req.stdin ?? '').trim() + '\n' });
        if (src.includes('tally_total')) return result({ stdout: 'total=2 max=2\n', warnings: [{ file: 'tally.c', line: 9, col: 1, severity: 'warning', message: 'unused variable', flag: '-Wunused' }] });
        if (src.includes('3 + 4')) return result({ stdout: '7\n' });
        return result({});
      },
      dispose() {},
    };
  }, mode);
}
/** A build without the C tools: the stub's state, whatever the app build registered (the fixture app has the real runner). */
async function noRunner(page: Page) {
  await page.addInitScript(() => {
    (window as unknown as Record<string, unknown>).__INKLING_C_RUNNER__ = {
      status: () => 'unavailable',
      prepare: async () => {},
      compileAndRun: async () => ({ stdout: '', stderr: 'The C tools are not installed in this build.', exitCode: null, compileErrors: [], warnings: [], timedOut: false, unavailable: true, ms: { compile: 0, run: 0 } }),
      dispose() {},
    };
  });
}
const calls = (page: Page) => page.evaluate(() => (window as unknown as { __cCalls: { files: Record<string, string>; entries?: string[]; std: string; stdin?: string; args?: string[] }[] }).__cCalls);
const openLesson = async (page: Page, id: string) => {
  await page.goto(`/#/lesson?id=${id}`);
  await page.getByTestId('lesson-steps').getByRole('button', { name: 'Skip the warm-up' }).click();
};
const card = (page: Page, id: string) => page.getByTestId(`check-${id}`);

test('the fixture world map has all eight islands, C then C++ on one route', async ({ page }) => {
  await page.goto('/#/');
  await expect(page.getByTestId('island-svelte')).toBeVisible();
  const islands = page.getByTestId('world-map').locator('[data-testid^="island-"]');
  expect(await islands.evaluateAll((els) => els.map((e) => e.getAttribute('data-testid')))).toEqual(['island-js', 'island-svelte', 'island-react', 'island-sql', 'island-c', 'island-cpp', 'island-rust', 'island-py']);
});

test('lesson Run: first run downloads the tools, shows the output, then runs again; the gotcha shows a compile error with a clickable line', async ({ page }) => {
  await fakeRunner(page);
  await openLesson(page, 'c-lesson-fx-basics');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();

  const watch = page.getByTestId('step-watch');
  const run = watch.getByTestId('native-run-button');
  await expect(run).toHaveText('Download the C tools and run');
  await run.click();
  await expect(watch.getByTestId('c-stdout')).toHaveText('7');
  await expect(watch.getByTestId('c-headline')).toContainText('exit');
  await expect(run).toHaveText('Run again');
  const first = (await calls(page))[0];
  expect(first.std).toBe('c17');
  expect(Object.keys(first.files)).toEqual(['main.c']);
  await run.click();
  await expect(watch.getByTestId('c-stdout')).toHaveText('7');
  expect((await calls(page)).length).toBe(2);

  // The gotcha example does not compile: the headline says so, the message names the line, and the line is clickable.
  const gotcha = page.getByTestId('step-gotcha');
  await gotcha.getByTestId('native-run-button').click();
  await expect(gotcha.getByTestId('c-output')).toHaveAttribute('data-state', 'compile-error');
  await expect(gotcha.getByTestId('c-headline')).toHaveAttribute('role', 'alert');
  const diag = gotcha.getByRole('button', { name: /Go to line 1: .*undeclared identifier 'y'/ });
  await expect(diag).toBeVisible();
  await diag.click();
  await expect(gotcha.getByTestId('c-output')).toBeVisible(); // still showing after the click
});

test('lesson Run: an example that reads input starts with its stdin and passes edits to the program', async ({ page }) => {
  await fakeRunner(page, { state: 'ready' });
  await openLesson(page, 'c-lesson-fx-basics');
  const step = page.getByTestId('step-explain');
  const stdin = step.getByTestId('native-stdin');
  await expect(stdin).toHaveValue('7\n');
  await step.getByTestId('native-run-button').click();
  await expect(step.getByTestId('c-stdout')).toHaveText('7');
  await stdin.fill('42\n');
  await step.getByTestId('native-run-button').click();
  await expect(step.getByTestId('c-stdout')).toHaveText('42');
  const all = await calls(page);
  expect(all.map((c) => c.stdin)).toEqual(['7\n', '42\n']);
});

test('no runner in the build: the lesson says so, shows the output recorded at build time, and the part still counts as read', async ({ page }) => {
  await noRunner(page);
  await openLesson(page, 'c-lesson-fx-basics');
  const watch = page.getByTestId('step-watch');
  await expect(watch.getByTestId('native-note')).toContainText('not installed');
  await expect(watch.getByTestId('native-run-button')).toHaveCount(0);
  await expect(watch.getByTestId('c-stdout')).toHaveText('7');
  await expect(watch.getByLabel('Output recorded at build time')).toBeVisible();
  // The gotcha's recorded compile error is shown too, with its diagnostic.
  const gotcha = page.getByTestId('step-gotcha');
  await expect(gotcha.getByTestId('c-output')).toHaveAttribute('data-state', 'compile-error');
  await expect(gotcha.getByTestId('c-diagnostics')).toContainText('undeclared');
});

test('cpp lesson: the snippet runs as C++ through the same runner', async ({ page }) => {
  await fakeRunner(page, { state: 'ready' });
  await openLesson(page, 'cpp-lesson-fx-basics');
  const watch = page.getByTestId('step-watch');
  await watch.getByTestId('native-run-button').click();
  await expect(watch.getByTestId('c-output')).toBeVisible();
  const first = (await calls(page))[0];
  expect(first.std.startsWith('c++')).toBe(true);
  expect(Object.keys(first.files)).toEqual(['main.cpp']);
});

test.describe('predict_output', () => {
  const predict = (page: Page) => card(page, 'c-s1-fx-basics-a');
  const answer = async (page: Page, text: string) => {
    await predict(page).getByLabel('Your prediction').fill(text);
    await predict(page).getByRole('button', { name: 'Lock in and run' }).click();
  };

  test('graded against a real run when a runner is ready', async ({ page }) => {
    await fakeRunner(page, { state: 'ready' });
    await page.goto('/#/lesson?id=c-lesson-fx-basics');
    await answer(page, '2 11');
    await expect(predict(page).getByTestId('verdict')).toContainText('Not quite');
    await expect(predict(page).getByText('Real output', { exact: true }).first()).toBeVisible();
    await expect(predict(page).getByTestId('run-output')).toHaveText('2 10');
    await predict(page).getByRole('button', { name: 'Try again' }).click();
    await predict(page).getByLabel('Your prediction').fill('2   10');
    await predict(page).getByRole('button', { name: 'Lock in and run' }).click();
    await expect(predict(page).getByTestId('verdict')).toContainText('Correct!');
  });

  test('with no runner the recorded output grades it and says where it came from', async ({ page }) => {
    await noRunner(page);
    await page.goto('/#/lesson?id=c-lesson-fx-basics');
    await answer(page, '2 10');
    await expect(predict(page).getByTestId('verdict')).toContainText('Correct!');
    await expect(predict(page).getByText('Expected output (recorded when the lesson was built)')).toBeVisible();
    await expect(page.getByTestId('predict-blocked')).toHaveCount(0);
  });

  test('a program that times out falls back to the recorded output', async ({ page }) => {
    await fakeRunner(page, { state: 'ready', broken: 'predict-timeout' });
    await page.goto('/#/lesson?id=c-lesson-fx-basics');
    await answer(page, '2 10');
    await expect(predict(page).getByTestId('verdict')).toContainText('Correct!');
    await expect(predict(page).getByText('Expected output (recorded when the lesson was built)')).toBeVisible();
  });

  test('a download that fails falls back to the recorded output', async ({ page }) => {
    await fakeRunner(page, { state: 'cold', throwOnPrepare: true });
    await page.goto('/#/lesson?id=c-lesson-fx-basics');
    await answer(page, '2 10');
    await expect(predict(page).getByTestId('verdict')).toContainText('Correct!');
    await expect(predict(page).getByText('Expected output (recorded when the lesson was built)')).toBeVisible();
  });

  test('a program that does not compile blocks the answer and shows the compiler message', async ({ page }) => {
    await fakeRunner(page, { state: 'ready', broken: 'predict-compile' });
    await page.goto('/#/lesson?id=c-lesson-fx-basics');
    await answer(page, '2 10');
    await expect(page.getByTestId('predict-blocked')).toContainText('does not compile');
    await expect(predict(page).getByTestId('verdict')).toHaveCount(0);
  });

  test('without a runner and without a recorded output the question cannot be graded and says so', async ({ page }) => {
    await noRunner(page);
    await page.route('**/content/c/pack.json', async (route) => {
      const res = await route.fetch();
      const pack = await res.json();
      for (const q of pack.questions) delete q.expectedOutput;
      await route.fulfill({ response: res, json: pack });
    });
    await page.goto('/#/lesson?id=c-lesson-fx-basics');
    await answer(page, '2 10');
    await expect(page.getByTestId('predict-blocked')).toContainText("can't be checked without a run");
    await expect(predict(page).getByTestId('verdict')).toHaveCount(0);
  });
});

test.describe('the Study console', () => {
  const openConsole = async (page: Page) => {
    await page.goto('/#/ide?repo=c-s2-tally');
    // The repo's briefing opens first (it lists every C file of the repo); close it to reach the panel.
    await expect(page.getByTestId('repo-briefing')).toContainText('tally.h');
    await page.getByRole('button', { name: 'Start the exercises' }).click();
    await page.getByRole('tab', { name: 'Console' }).click();
    await expect(page.getByTestId('c-console')).toBeVisible();
  };

  test('Build and run sends the repo build (entries, standard), shows warnings and output, and passes args and stdin', async ({ page }) => {
    await fakeRunner(page, { state: 'ready' });
    await openConsole(page);
    const con = page.getByTestId('c-console');
    await con.getByTestId('c-args').fill('one two');
    await con.getByTestId('c-stdin').fill('hello\n');
    await con.getByTestId('c-build').click();
    await expect(con.getByTestId('c-stdout')).toHaveText('total=2 max=2');
    await expect(con.getByTestId('c-diagnostics')).toContainText('unused variable');
    await expect(con.getByText('Built main.c, tally.c')).toBeVisible();
    const req = (await calls(page))[0];
    expect(req.entries).toEqual(['main.c', 'tally.c']);
    expect(req.std).toBe('c17');
    expect(req.args).toEqual(['one', 'two']);
    expect(req.stdin).toBe('hello\n');
    expect(Object.keys(req.files).sort()).toEqual(['main.c', 'tally.c', 'tally.h']); // sources and headers, not the README
  });

  test('an edited copy is what gets built, the repo itself is unchanged, and a compile error opens its file and line in the editor', async ({ page }) => {
    await fakeRunner(page, { state: 'ready' });
    await openConsole(page);
    const con = page.getByTestId('c-console');
    await con.getByTestId('c-file').selectOption('tally.c');
    await con.getByTestId('c-code').fill('#include "tally.h"\nsyntax_error_here;\n');
    await expect(con.getByTestId('c-file').locator('option', { hasText: 'tally.c (edited)' })).toHaveCount(1);
    await con.getByTestId('c-build').click();
    await expect(con.getByTestId('c-output')).toHaveAttribute('data-state', 'compile-error');
    const req = (await calls(page))[0];
    expect(req.files['tally.c']).toContain('syntax_error_here');
    expect(req.files['main.c']).toContain('tally_total');
    await con.getByRole('button', { name: /Go to line 2: .*syntax_error_here/ }).click();
    await expect(page.getByRole('tablist', { name: 'Open files' }).getByRole('tab', { selected: true })).toHaveText('tally.c');
    // The editor still shows the repo's own text (the copy lives in the console only).
    await expect(page.getByTestId('editor').or(page.locator('.cm-content')).first()).not.toContainText('syntax_error_here');
    await con.getByRole('button', { name: 'Reset my copy' }).click();
    await con.getByTestId('c-build').click();
    await expect(con.getByTestId('c-stdout')).toHaveText('total=2 max=2');
  });

  test('the first Build and run downloads the tools once (progress shown), later runs do not', async ({ page }) => {
    await fakeRunner(page);
    await openConsole(page);
    const con = page.getByTestId('c-console');
    await expect(con.getByTestId('c-build')).toHaveText('Download the C tools and run');
    await con.getByTestId('c-build').click();
    await expect(con.getByTestId('c-stdout')).toHaveText('total=2 max=2');
    await expect(con.getByTestId('c-build')).toHaveText('Build and run');
    await con.getByTestId('c-build').click();
    await expect(con.getByTestId('c-stdout')).toHaveText('total=2 max=2');
  });

  test('with no runner the console says the tools are not installed and the Build button is disabled', async ({ page }) => {
    await noRunner(page);
    await openConsole(page);
    const con = page.getByTestId('c-console');
    await expect(con.getByTestId('native-console-note')).toContainText('not installed');
    await expect(con.getByTestId('c-build')).toBeDisabled();
  });
});

// The REAL toolchain (clang in WebAssembly, served from node_modules by the app build): no fake. One test per browser, one download
// (each test's browser context starts with an empty Cache API). Chromium and WebKit (the Safari proxy) both run it.
test.describe('the real C and C++ runner', () => {
  test.setTimeout(420_000);

  test('downloads the tools on the first Run, compiles and runs C and C++, reports compile errors, stops an infinite loop, and starts from the cache on reload', async ({ page }, info) => {
    const timings: Record<string, number> = {};
    const timed = async (name: string, f: () => Promise<void>) => {
      const t0 = Date.now();
      await f();
      timings[name] = Date.now() - t0;
    };
    const watch = page.getByTestId('step-watch');
    const marks = () => page.evaluate(() => performance.getEntriesByType('measure').filter((e) => e.name.startsWith('inkling-c ')).map((e) => `${e.name.slice(10)}=${Math.round(e.duration)}`));
    const calledTools = () => page.evaluate(() => performance.getEntriesByType('resource').filter((e) => e.name.includes('/clang/')).length);

    // Nothing is downloaded on Home, and nothing on a C page until Run is pressed.
    await page.goto('/#/');
    await expect(page.getByTestId('island-svelte')).toBeVisible();
    await openLesson(page, 'c-lesson-fx-basics');
    await expect(watch.getByTestId('native-run-button')).toHaveText('Download the C tools and run');
    expect(await calledTools()).toBe(0);

    // First C run: download + start clang + compile + run.
    await timed('c-cold-download-and-first-run', async () => {
      await watch.getByTestId('native-run-button').click();
      await expect(watch.getByTestId('c-stdout')).toHaveText('7', { timeout: 360_000 });
    });
    await expect(watch.getByTestId('native-run-button')).toHaveText('Run again');
    console.log(`[${info.project.name}] marks after the first C run: ${(await marks()).join(' ')}`);

    // The gotcha: a real compile error, with the line.
    const gotcha = page.getByTestId('step-gotcha');
    await timed('c-warm-compile-error', async () => {
      await gotcha.getByTestId('native-run-button').click();
      await expect(gotcha.getByTestId('c-output')).toHaveAttribute('data-state', 'compile-error');
    });
    await expect(gotcha.getByTestId('c-diagnostics')).toContainText("undeclared identifier 'y'");

    // C++ through the same runner (the first C++ compile parses libc++).
    await openLesson(page, 'cpp-lesson-fx-basics');
    await timed('cpp-first-compile-and-run', async () => {
      await watch.getByTestId('native-run-button').click();
      await expect(watch.getByTestId('c-stdout')).toHaveText('7', { timeout: 120_000 });
    });
    // A second <iostream> program: the warm C++ compile.
    const cppExplain = page.getByTestId('step-explain');
    await timed('cpp-warm-compile-and-run', async () => {
      await cppExplain.getByTestId('native-run-button').click();
      await expect(cppExplain.getByTestId('c-stdout')).toHaveText('42', { timeout: 60_000 });
    });
    console.log(`[${info.project.name}] marks after C++: ${(await marks()).join(' ')}`);
    const cppGotcha = page.getByTestId('step-gotcha');
    await cppGotcha.getByTestId('native-run-button').click();
    await expect(cppGotcha.getByTestId('c-diagnostics')).toContainText('exceptions disabled');

    // The Study console: a multi-file build, a program that never ends (stopped at the limit), and a trap.
    await page.goto('/#/ide?repo=c-s2-tally');
    await page.getByRole('button', { name: 'Start the exercises' }).click();
    await page.getByRole('tab', { name: 'Console' }).click();
    const con = page.getByTestId('c-console');
    await timed('c-warm-multi-file-build', async () => {
      await con.getByTestId('c-build').click();
      await expect(con.getByTestId('c-stdout')).toHaveText('total=1 max=2');
    });
    await con.getByTestId('c-file').selectOption('tally.c');
    await con.getByTestId('c-code').fill('#include "tally.h"\nvoid tally_init(Tally *t) { (void)t; for (;;) {} }\nvoid tally_add(Tally *t, int b) { (void)t; (void)b; }\nint tally_total(const Tally *t) { (void)t; return 0; }\nint tally_max(const Tally *t) { (void)t; return 0; }\n');
    await timed('c-infinite-loop-stopped', async () => {
      await con.getByTestId('c-build').click();
      await expect(con.getByTestId('c-output')).toHaveAttribute('data-state', 'timeout', { timeout: 30_000 });
    });
    expect(timings['c-infinite-loop-stopped']).toBeLessThan(15_000);
    await con.getByTestId('c-code').fill('#include "tally.h"\nvoid tally_init(Tally *t) { (void)t; __builtin_trap(); }\nvoid tally_add(Tally *t, int b) { (void)t; (void)b; }\nint tally_total(const Tally *t) { (void)t; return 0; }\nint tally_max(const Tally *t) { (void)t; return 0; }\n');
    await con.getByTestId('c-build').click();
    await expect(con.getByTestId('c-output')).toHaveAttribute('data-state', 'trap');

    // A new page load in the same browser: the tools come from the Cache API, not the network.
    await page.goto('/#/track');
    await page.reload();
    // Chromium: from here on the network may not serve any toolchain file, the Cache API must. (Playwright's WebKit runs an ephemeral
    // session that drops every Cache API entry on a reload, so there the tools simply download again; real Safari keeps them.)
    if (info.project.name === 'chromium') await page.route('**/clang/**/*.{wasm,tar}', (route) => route.abort());
    await page.goto('/#/lesson?id=c-lesson-fx-basics');
    const showAll = page.getByTestId('lesson-steps').getByRole('button', { name: 'Skip the warm-up' });
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    if (await showAll.isVisible()) await showAll.click(); // an earlier visit may already have answered or skipped it
    await timed('c-cached-load-and-first-run', async () => {
      await watch.getByTestId('native-run-button').click();
      await expect(watch.getByTestId('c-stdout')).toHaveText('7', { timeout: 120_000 });
    });
    console.log(`[${info.project.name}] marks after the cached load: ${(await marks()).join(' ')}`);
    const cached = await page.evaluate(async () => (await caches.keys()).length);
    console.log(`[${info.project.name}] timings ms: ${JSON.stringify(timings)} cacheEntries=${cached}`);
    info.annotations.push({ type: 'timings', description: JSON.stringify(timings) });
  });
});
