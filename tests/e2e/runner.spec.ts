import { expect, test, type Page } from '@playwright/test';

test.use({ viewport: { width: 1280, height: 800 } });

async function openConsole(page: Page) {
  await page.goto('/#/ide');
  await page.getByRole('tab', { name: 'Console' }).click();
}

async function run(page: Page, code: string) {
  const runs = page.locator('#bpanel-console .run');
  const before = await runs.count();
  await page.getByLabel('JavaScript to run').fill(code);
  await page.keyboard.press('ControlOrMeta+Enter');
  await expect(runs).toHaveCount(before + 1, { timeout: 8000 });
  return runs.last();
}

test('runs code in the sandbox with Node-like output', async ({ page }) => {
  await openConsole(page);
  const r = await run(page, "console.log([1, 2, 3].map((n) => n * 2), { a: 'x' });\nconsole.log('%s=%d', 'n', 4);");
  await expect(r.getByTestId('run-output')).toHaveText("[ 2, 4, 6 ] { a: 'x' }\nn=4");
});

test('async code: timers and promises finish before the run ends', async ({ page }) => {
  await openConsole(page);
  const r = await run(page, "setTimeout(() => console.log('later'), 50);\nPromise.resolve().then(() => console.log('micro'));\nconsole.log('now');\nawait new Promise((res) => setTimeout(res, 10));\nconsole.log('awaited');");
  await expect(r.getByTestId('run-output')).toHaveText('now\nmicro\nawaited\nlater');
});

test('errors are reported like uncaught exceptions and end the run', async ({ page }) => {
  await openConsole(page);
  let r = await run(page, "console.log('a');\nmissing();\nconsole.log('never');");
  // The message is the browser engine's own (Safari words it differently from Chrome).
  await expect(r.getByTestId('run-output')).toHaveText(/^a\nerror Uncaught ReferenceError: (missing is not defined|Can't find variable: missing)$/);
  await expect(r.getByRole('status')).toHaveText('The code threw an error.');
  r = await run(page, 'const = 1;');
  await expect(r.getByTestId('run-output')).toContainText('SyntaxError');
  r = await run(page, "Promise.reject(new TypeError('nope'));");
  await expect(r.getByTestId('run-output')).toHaveText('error Uncaught (in promise) TypeError: nope');
});

test('runaway code is stopped at 3 s without freezing the app, and output is capped', async ({ page }) => {
  await openConsole(page);
  const started = Date.now();
  let r = await run(page, 'while (true) {}');
  const took = Date.now() - started;
  await expect(r.getByRole('status')).toHaveText('Stopped after 3 seconds (time limit).');
  expect(took).toBeGreaterThanOrEqual(2900);
  expect(took).toBeLessThan(6000);
  // The page stayed responsive: the tree still works.
  await page.getByRole('treeitem', { name: 'cart.js' }).click();
  await expect(page.getByRole('tablist', { name: 'Open files' }).getByRole('tab', { selected: true })).toHaveText('cart.js');

  r = await run(page, 'for (let i = 0; i < 5000; i++) console.log(i);');
  await expect(r.getByRole('status')).toHaveText('Output cut at 1,000 lines.');
  await expect(r.locator('.line')).toHaveCount(1000);
});

test('the sandbox cannot reach storage, the network, the page or your progress', async ({ page }) => {
  await openConsole(page);
  // Seed something in the app's own storage first.
  await page.evaluate(() => localStorage.setItem('probe', 'secret'));
  const r = await run(
    page,
    [
      'console.log(typeof indexedDB, typeof fetch, typeof XMLHttpRequest, typeof WebSocket, typeof importScripts);',
      "console.log(typeof localStorage, typeof document, typeof window, typeof parent);",
      'console.log(self.origin);',
    ].join('\n'),
  );
  await expect(r.getByTestId('run-output')).toHaveText('undefined undefined undefined undefined undefined\nundefined undefined undefined undefined\nnull');
  // The iframe is gone after the run and the app's storage is untouched.
  await expect(page.locator('iframe[sandbox]')).toHaveCount(0);
  expect(await page.evaluate(() => localStorage.getItem('probe'))).toBe('secret');
});
