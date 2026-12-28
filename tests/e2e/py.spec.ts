// Python with a FAKE runner (engine suite, fixture app on 4173): no Python runtime is ever downloaded or run. The page gets
// `window.__INKLING_PY_RUNNER__` (the e2e hook of getPyRunner) scripted by program text, so the tests cover the app's own work:
// the lesson Run UI, the first-run download state, stdin, an uncaught exception with a clickable traceback line, the run recorded
// at build time shown when no runtime exists, the predict-output states (graded run, recorded fallback, blocked), and the Study
// console (the repo's entry and arguments, an edited copy, a traceback line that opens its file). The track is listed (the fixture Home shows its tab).
// The pack under test is tests/fixtures/content/py (written by scripts/fixtures/build-py-fixtures.mjs).
import { expect, test, type Page } from '@playwright/test';

test.use({ viewport: { width: 1280, height: 900 } });

type Mode = { state?: 'cold' | 'ready'; broken?: 'predict-exception' | 'predict-timeout'; throwOnPrepare?: boolean };

/** Installs the scripted runner. `window.__pyCalls` records every request. */
async function fakeRunner(page: Page, mode: Mode = {}) {
  await page.addInitScript((m) => {
    const w = window as unknown as Record<string, unknown>;
    const calls: unknown[] = [];
    w.__pyCalls = calls;
    let state = m.state ?? 'cold';
    const result = (over: object) => ({ stdout: '', stderr: '', exitCode: 0, timedOut: false, ms: { load: 0, run: 3 }, ...over });
    const trace = (file: string, line: number, type: string, message: string) =>
      `Traceback (most recent call last):\n  File "main.py", line 3, in <module>\n    run()\n  File "${file}", line ${line}, in run\n    boom\n${type}: ${message}\n`;
    w.__INKLING_PY_RUNNER__ = {
      status: () => state,
      async prepare(onProgress?: (done: number, total: number) => void) {
        if (m.throwOnPrepare) throw new Error('offline');
        state = 'cold';
        onProgress?.(1_000_000, 4_000_000);
        await new Promise((r) => setTimeout(r, 120));
        onProgress?.(4_000_000, 4_000_000);
        state = 'ready';
      },
      async run(req: { files: Record<string, string>; entry?: string; stdin?: string; args?: string[] }) {
        calls.push(req);
        const src = Object.values(req.files).join('\n');
        if (src.includes('boom')) {
          const file = Object.keys(req.files).find((f) => req.files[f].includes('boom') && f !== 'main.py') ?? 'main.py';
          return result({ exitCode: 1, stderr: trace(file, 4, 'NameError', "name 'boom' is not defined"), error: { type: 'NameError', message: "name 'boom' is not defined", line: 4, file } });
        }
        if (src.includes('asyncio.run')) {
          const message = 'WebAssembly stack switching not supported in this JavaScript runtime';
          return result({ exitCode: 1, stderr: trace('main.py', 5, 'RuntimeError', message), error: { type: 'RuntimeError', message, line: 5, file: 'main.py' } });
        }
        if (src.includes('1 / 0')) return result({ exitCode: 1, stderr: trace('main.py', 1, 'ZeroDivisionError', 'division by zero'), error: { type: 'ZeroDivisionError', message: 'division by zero', line: 1, file: 'main.py' } });
        if (src.includes('n * 5')) {
          if (m.broken === 'predict-exception') return result({ exitCode: 1, stderr: trace('main.py', 2, 'TypeError', 'bad operand'), error: { type: 'TypeError', message: 'bad operand', line: 2, file: 'main.py' } });
          if (m.broken === 'predict-timeout') return result({ exitCode: null, timedOut: true });
          return result({ stdout: '2 10\n' });
        }
        if (src.includes('input()')) return result({ stdout: `${Number((req.stdin ?? '0').trim()) * 2}\n` });
        if (src.includes('tally')) return result({ stdout: `total 1\nlargest 2\nargs ${(req.args ?? []).join(',')}\nstdin ${(req.stdin ?? '').trim()}\n` });
        if (src.includes('print(42)')) return result({ stdout: '42\n' });
        if (src.includes('x + y')) return result({ stdout: '7\n' });
        return result({});
      },
      dispose() {},
    };
  }, mode);
}
/** A build without the Python runtime: the stub's state, whatever the app build registered (the fixture app has the real runner). */
async function noRunner(page: Page) {
  await page.addInitScript(() => {
    (window as unknown as Record<string, unknown>).__INKLING_PY_RUNNER__ = {
      status: () => 'unavailable',
      prepare: async () => {},
      run: async () => ({ stdout: '', stderr: 'The Python runtime is not installed in this build.', exitCode: null, timedOut: false, unavailable: true, ms: { load: 0, run: 0 } }),
      dispose() {},
    };
  });
}
type Call = { files: Record<string, string>; entry?: string; stdin?: string; args?: string[] };
const calls = (page: Page) => page.evaluate(() => (window as unknown as { __pyCalls: Call[] }).__pyCalls);
const openLesson = async (page: Page, id: string) => {
  await page.goto(`/#/lesson?id=${id}`);
  await page.getByTestId('lesson-steps').getByRole('button', { name: 'Skip the warm-up' }).click();
};
const card = (page: Page, id: string) => page.getByTestId(`check-${id}`);
const LESSON = 'py-lesson-fx-values';

test('Python is listed: the world map has its island, and a deep link opens its lesson', async ({ page }) => {
  await page.goto('/#/');
  await expect(page.getByTestId('island-svelte')).toBeVisible();
  await expect(page.getByTestId('island-py')).toContainText('Python');
  await expect(page.getByTestId('island-py')).toHaveAttribute('href', '#/track?track=py');
  await fakeRunner(page, { state: 'ready' });
  await page.goto(`/#/lesson?id=${LESSON}`);
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await expect(page.getByText('Python', { exact: false }).first()).toBeVisible();
});

test('lesson Run: the first run downloads Python (progress), shows stdout, timing and the exit code, then runs again', async ({ page }) => {
  await fakeRunner(page);
  await openLesson(page, LESSON);
  const watch = page.getByTestId('step-watch');
  const run = watch.getByTestId('py-run-button');
  await expect(watch.getByTestId('py-note')).toContainText('downloads once (about 14 MB)');
  await expect(run).toHaveText('Download Python and run');
  await run.click();
  await expect(watch.getByTestId('py-stdout')).toHaveText('7');
  await expect(watch.getByTestId('py-headline')).toHaveText('It ran and exited with code 0.');
  await expect(watch.getByTestId('py-output')).toHaveAttribute('data-state', 'ok');
  await expect(watch.getByTestId('py-timing')).toHaveText('Ran in 3 ms.');
  await expect(run).toHaveText('Run again');
  const first = (await calls(page))[0];
  expect(Object.keys(first.files)).toEqual(['main.py']);
  expect(first.files['main.py']).toContain('x + y');
  await run.click();
  await expect(watch.getByTestId('py-stdout')).toHaveText('7');
  expect((await calls(page)).length).toBe(2);
});

test('lesson Run: the download shows its progress while it runs', async ({ page }) => {
  await fakeRunner(page);
  await openLesson(page, LESSON);
  const watch = page.getByTestId('step-watch');
  await watch.getByTestId('py-run-button').click();
  await expect(watch.getByTestId('py-progress')).toContainText('Downloading Python');
  await expect(watch.getByTestId('py-stdout')).toHaveText('7');
  await expect(watch.getByTestId('py-progress')).toHaveCount(0);
});

test('lesson Run: an example that reads input starts with its stdin and passes edits to the program', async ({ page }) => {
  await fakeRunner(page, { state: 'ready' });
  await openLesson(page, LESSON);
  const step = page.getByTestId('step-explain').filter({ has: page.getByTestId('py-stdin') });
  const stdin = step.getByTestId('py-stdin');
  await expect(stdin).toHaveValue('21\n');
  await step.getByTestId('py-run-button').click();
  await expect(step.getByTestId('py-stdout')).toHaveText('42');
  await stdin.fill('50\n');
  await step.getByTestId('py-run-button').click();
  await expect(step.getByTestId('py-stdout')).toHaveText('100');
  expect((await calls(page)).map((c) => c.stdin)).toEqual(['21\n', '50\n']);
  // The example without a declared input has no stdin box.
  await expect(page.getByTestId('step-explain').filter({ hasNot: page.getByTestId('py-stdin') }).first().getByTestId('py-stdin')).toHaveCount(0);
});

test('lesson Run: the gotcha raises ZeroDivisionError; the headline names it and the line, the traceback line is clickable', async ({ page }) => {
  await fakeRunner(page, { state: 'ready' });
  await openLesson(page, LESSON);
  const gotcha = page.getByTestId('step-gotcha');
  await gotcha.getByTestId('py-run-button').click();
  const out = gotcha.getByTestId('py-output');
  await expect(out).toHaveAttribute('data-state', 'exception');
  await expect(gotcha.getByTestId('py-headline')).toHaveText('It stopped with ZeroDivisionError on line 1.');
  await expect(gotcha.getByTestId('py-headline')).toHaveAttribute('role', 'alert');
  await expect(gotcha.getByTestId('py-stderr')).toContainText('ZeroDivisionError: division by zero');
  const frame = gotcha.getByRole('button', { name: 'Go to line 1 of main.py' });
  await expect(frame).toBeVisible();
  await frame.click();
  await expect(out).toBeVisible(); // still showing after the click; the line is marked in the code above
});

test('no runtime in the build: the lesson says so, shows the output recorded at build time, and the part still counts as read', async ({ page }) => {
  await noRunner(page);
  await openLesson(page, LESSON);
  const watch = page.getByTestId('step-watch');
  await expect(watch.getByTestId('py-note')).toContainText('not installed');
  await expect(watch.getByTestId('py-run-button')).toHaveCount(0);
  await expect(watch.getByTestId('py-stdout')).toHaveText('7');
  await expect(watch.getByLabel('Output recorded at build time')).toBeVisible();
  await expect(watch.getByTestId('py-note-line')).toContainText('Recorded when the lesson was built (python3.14)');
  // The gotcha's recorded traceback is shown too, with its exception.
  const gotcha = page.getByTestId('step-gotcha');
  await expect(gotcha.getByTestId('py-output')).toHaveAttribute('data-state', 'exception');
  await expect(gotcha.getByTestId('py-headline')).toHaveText('It stopped with ZeroDivisionError on line 1.');
  await expect(gotcha.getByTestId('py-stderr')).toContainText('division by zero');
});

test.describe('predict_output', () => {
  const predict = (page: Page) => card(page, 'py-s1-fx-values-a');
  const answer = async (page: Page, text: string) => {
    await predict(page).getByLabel('Your prediction').fill(text);
    await predict(page).getByRole('button', { name: 'Lock in and run' }).click();
  };

  test('graded against a real run when a runner is ready', async ({ page }) => {
    await fakeRunner(page, { state: 'ready' });
    await page.goto(`/#/lesson?id=${LESSON}`);
    await expect(predict(page).getByTestId('predict-native-note')).toContainText('run for real');
    await answer(page, '2 11');
    await expect(predict(page).getByTestId('verdict')).toContainText('Not quite');
    await expect(predict(page).getByText('Real output', { exact: true }).first()).toBeVisible();
    await expect(predict(page).getByTestId('run-output')).toHaveText('2 10');
    await predict(page).getByRole('button', { name: 'Try again' }).click();
    await predict(page).getByLabel('Your prediction').fill('2   10');
    await predict(page).getByRole('button', { name: 'Lock in and run' }).click();
    await expect(predict(page).getByTestId('verdict')).toContainText('Correct!');
  });

  test('a cold runtime is downloaded by the first Lock in and run', async ({ page }) => {
    await fakeRunner(page, { state: 'cold' });
    await page.goto(`/#/lesson?id=${LESSON}`);
    await answer(page, '2 10');
    await expect(predict(page).getByTestId('verdict')).toContainText('Correct!');
    await expect(predict(page).getByText('Real output', { exact: true }).first()).toBeVisible();
  });

  test('with no runtime the recorded output grades it and says where it came from', async ({ page }) => {
    await noRunner(page);
    await page.goto(`/#/lesson?id=${LESSON}`);
    await answer(page, '2 10');
    await expect(predict(page).getByTestId('verdict')).toContainText('Correct!');
    await expect(predict(page).getByText('Expected output (recorded when the lesson was built)')).toBeVisible();
    await expect(page.getByTestId('predict-blocked')).toHaveCount(0);
  });

  test('a program that times out falls back to the recorded output', async ({ page }) => {
    await fakeRunner(page, { state: 'ready', broken: 'predict-timeout' });
    await page.goto(`/#/lesson?id=${LESSON}`);
    await answer(page, '2 10');
    await expect(predict(page).getByTestId('verdict')).toContainText('Correct!');
    await expect(predict(page).getByText('Expected output (recorded when the lesson was built)')).toBeVisible();
  });

  test('a download that fails falls back to the recorded output', async ({ page }) => {
    await fakeRunner(page, { state: 'cold', throwOnPrepare: true });
    await page.goto(`/#/lesson?id=${LESSON}`);
    await answer(page, '2 10');
    await expect(predict(page).getByTestId('verdict')).toContainText('Correct!');
    await expect(predict(page).getByText('Expected output (recorded when the lesson was built)')).toBeVisible();
  });

  test('a program that stops with an exception blocks the answer and shows the traceback', async ({ page }) => {
    await fakeRunner(page, { state: 'ready', broken: 'predict-exception' });
    await page.goto(`/#/lesson?id=${LESSON}`);
    await answer(page, '2 10');
    await expect(page.getByTestId('predict-blocked')).toContainText('stops with TypeError');
    await expect(predict(page).getByTestId('run-output')).toContainText('TypeError: bad operand');
    await expect(predict(page).getByTestId('verdict')).toHaveCount(0);
  });

  test('without a runtime and without a recorded output the question cannot be graded and says so', async ({ page }) => {
    await noRunner(page);
    await page.route('**/content/py/pack.json', async (route) => {
      const res = await route.fetch();
      const pack = await res.json();
      for (const q of pack.questions) delete q.expectedOutput;
      await route.fulfill({ response: res, json: pack });
    });
    await page.goto(`/#/lesson?id=${LESSON}`);
    await answer(page, '2 10');
    await expect(page.getByTestId('predict-blocked')).toContainText("can't be checked without a run");
    await expect(page.getByTestId('predict-blocked')).toContainText('Python runtime');
    await expect(predict(page).getByTestId('verdict')).toHaveCount(0);
  });
});

test('the lesson Experiment console runs the snippet as main.py with its own stdin box', async ({ page }) => {
  await fakeRunner(page, { state: 'ready' });
  await openLesson(page, LESSON);
  const con = page.getByTestId('lesson-console').getByTestId('py-console');
  await con.scrollIntoViewIfNeeded();
  await expect(con.getByTestId('pyc-code')).toHaveValue(/x = 3/);
  await expect(con.getByTestId('pyc-file')).toHaveCount(0); // one file: no picker
  await con.getByTestId('pyc-code').fill('print(42)\n');
  await con.getByTestId('pyc-stdin').fill('7\n');
  await con.getByTestId('pyc-run').click();
  await expect(con.getByTestId('py-stdout')).toHaveText('42');
  const req = (await calls(page)).at(-1)!;
  expect(req).toMatchObject({ files: { 'main.py': 'print(42)\n' }, entry: 'main.py', stdin: '7\n' });
});

test.describe('the Study console', () => {
  const openConsole = async (page: Page) => {
    await page.goto('/#/ide?repo=py-s2-tally');
    // The repo's briefing opens first (it lists every Python file of the repo); close it to reach the panel.
    await expect(page.getByTestId('repo-briefing')).toContainText('tally.py');
    await page.getByRole('button', { name: 'Start the exercises' }).click();
    await page.getByRole('tab', { name: 'Console' }).click();
    await expect(page.getByTestId('py-console')).toBeVisible();
  };

  test('Run sends every repo file with the repo entry, passes args and stdin, and shows the output and timing', async ({ page }) => {
    await fakeRunner(page, { state: 'ready' });
    await openConsole(page);
    const con = page.getByTestId('py-console');
    await con.getByTestId('pyc-args').fill('one "two words"');
    await con.getByTestId('pyc-stdin').fill('hello\n');
    await con.getByTestId('pyc-run').click();
    await expect(con.getByTestId('py-stdout')).toHaveText('total 1\nlargest 2\nargs one,two words\nstdin hello');
    await expect(con.getByTestId('py-timing')).toHaveText('Ran in 3 ms.');
    await expect(con.getByText('Ran main.py')).toBeVisible();
    const req = (await calls(page))[0];
    expect(req.entry).toBe('main.py');
    expect(req.args).toEqual(['one', 'two words']);
    expect(req.stdin).toBe('hello\n');
    expect(Object.keys(req.files).sort()).toEqual(['README.md', 'main.py', 'tally.py']); // all files, not only .py
  });

  test('an edited copy is what runs, the repo itself is unchanged, and a traceback line opens its file and line in the editor', async ({ page }) => {
    await fakeRunner(page, { state: 'ready' });
    await openConsole(page);
    const con = page.getByTestId('py-console');
    await con.getByTestId('pyc-file').selectOption('tally.py');
    await con.getByTestId('pyc-code').fill('def run():\n    pass\n\nboom\n');
    await expect(con.getByTestId('pyc-file').locator('option', { hasText: 'tally.py (edited)' })).toHaveCount(1);
    await con.getByTestId('pyc-run').click();
    await expect(con.getByTestId('py-output')).toHaveAttribute('data-state', 'exception');
    await expect(con.getByTestId('py-headline')).toHaveText('It stopped with NameError on line 4 of tally.py.');
    const req = (await calls(page))[0];
    expect(req.files['tally.py']).toContain('boom');
    expect(req.files['main.py']).toContain('Tally');
    await con.getByRole('button', { name: 'Go to line 4 of tally.py' }).click();
    await expect(page.getByRole('tablist', { name: 'Open files' }).getByRole('tab', { selected: true })).toHaveText('tally.py');
    // The editor still shows the repo's own text (the copy lives in the console only).
    await expect(page.getByTestId('editor').or(page.locator('.cm-content')).first()).not.toContainText('boom');
    await con.getByRole('button', { name: 'Reset my copy' }).click();
    await con.getByTestId('pyc-run').click();
    await expect(con.getByTestId('py-stdout')).toContainText('total 1');
  });

  test('a browser that cannot switch stacks says what asyncio.run needs', async ({ page }) => {
    await fakeRunner(page, { state: 'ready' });
    await openConsole(page);
    const con = page.getByTestId('py-console');
    await con.getByTestId('pyc-code').fill('import asyncio\nasyncio.run(main())\n');
    await con.getByTestId('pyc-run').click();
    await expect(con.getByTestId('py-headline')).toHaveText('It stopped with RuntimeError on line 5.');
    await expect(con.getByTestId('py-note-line')).toContainText('cannot pause Python');
  });

  test('the first Run downloads Python once (progress shown), later runs do not', async ({ page }) => {
    await fakeRunner(page);
    await openConsole(page);
    const con = page.getByTestId('py-console');
    await expect(con.getByTestId('pyc-run')).toHaveText('Download Python and run');
    await con.getByTestId('pyc-run').click();
    await expect(con.getByTestId('py-stdout')).toContainText('total 1');
    await expect(con.getByTestId('pyc-run')).toHaveText('Run');
    await con.getByTestId('pyc-run').click();
    await expect(con.getByTestId('py-stdout')).toContainText('total 1');
  });

  test('with no runtime the console says Python is not installed and the Run button is disabled', async ({ page }) => {
    await noRunner(page);
    await openConsole(page);
    const con = page.getByTestId('py-console');
    await expect(con.getByTestId('py-console-note')).toContainText('not installed');
    await expect(con.getByTestId('pyc-run')).toBeDisabled();
  });
});
