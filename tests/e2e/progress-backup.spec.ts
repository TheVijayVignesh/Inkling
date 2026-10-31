import { expect, test, type Browser, type Page } from '@playwright/test';
import { mkdirSync, readFileSync, rmSync } from 'node:fs';

// The progress backup: answers are copied to the proxy's database, a browser with nothing restores them, and Settings
// lists the restore points. The app skips backup and restore in automated browsers unless this key is set.
const OPT_IN = () => localStorage.setItem('inkling.backup.e2e', '1');
test.use({ viewport: { width: 1280, height: 900 } });

// The chromium and webkit projects share one proxy (and so one backup database): the tests of the two take turns.
const LOCK = 'test-results/progress-backup.lock';
test.beforeEach(async ({ request }) => {
  for (let i = 0; ; i++) {
    try {
      mkdirSync('test-results', { recursive: true });
      mkdirSync(LOCK);
      break;
    } catch {
      if (i > 600) throw new Error('the other project never released the backup database');
      await new Promise((r) => setTimeout(r, 200));
    }
  }
  expect((await request.delete('/api/progress')).ok()).toBe(true);
});
test.afterEach(() => rmSync(LOCK, { recursive: true, force: true }));

const card = (page: Page, id: string) => page.getByTestId(`check-${id}`);
async function answer(page: Page, id: string, fill: (c: ReturnType<typeof card>) => Promise<void>) {
  await fill(card(page, id));
  await card(page, id).getByRole('button', { name: /^(Check|Lock in and run)$/ }).click();
  await expect(card(page, id).getByTestId('verdict')).toBeVisible();
}
const first = (page: Page) => answer(page, 'q-closures-predict', (c) => c.getByLabel('Your prediction').fill('3 1')); // +15 XP
const second = (page: Page) => answer(page, 'q-closures-snapshot', (c) => c.getByLabel('Your answer').fill('2')); // +45 XP

const openSettings = async (page: Page) => {
  await page.getByRole('banner').getByRole('button', { name: 'Settings' }).click();
  await expect(page.getByRole('dialog', { name: 'Settings' })).toBeVisible();
};
const stats = (page: Page) => page.getByTestId('header-stats');

/** Waits until the backup database holds `n` snapshots. */
const waitForPoints = async (page: Page, n: number) =>
  expect.poll(async () => ((await (await page.request.get('/api/progress/list')).json()) as unknown[]).length, { timeout: 20_000 }).toBe(n);

async function lesson(page: Page) {
  await page.addInitScript(OPT_IN);
  await page.goto('/#/lesson?id=lesson-js-closures');
  await expect(stats(page)).toContainText('XP 0');
}
/** A browser with nothing in it (a new context has empty IndexedDB and localStorage) on the same server. */
async function freshBrowser(browser: Browser) {
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  await context.addInitScript(OPT_IN);
  return { context, page: await context.newPage() };
}

test('an answer is backed up, and a new browser restores it by itself with a toast', async ({ page, browser }) => {
  await lesson(page);
  await first(page);
  await expect(stats(page)).toContainText('XP 15');
  await openSettings(page);
  await expect(page.getByTestId('backup-status')).toHaveAttribute('data-state', 'ok', { timeout: 20_000 });
  await expect(page.getByTestId('backup-status')).toContainText('Backed up');

  const { context, page: other } = await freshBrowser(browser);
  await other.goto('/#/track');
  await expect(stats(other)).toContainText('XP 15');
  await expect(other.getByTestId('toasts')).toContainText(/Restored your progress from the backup of .+ \(1 answer\)\./);
  await context.close();
});

test('Settings lists the restore points; a copy downloads as valid JSON; a wrong file is refused', async ({ page }) => {
  await lesson(page);
  await first(page);
  await waitForPoints(page, 1);
  await openSettings(page);
  await expect(page.getByTestId('restore-point')).toHaveCount(1);
  await expect(page.getByTestId('restore-point')).toContainText('1 answer');

  const download = page.waitForEvent('download');
  await page.getByTestId('backup-download').click();
  const file = await download;
  expect(file.suggestedFilename()).toMatch(/^inkling-progress-\d{4}-\d{2}-\d{2}\.json$/);
  const snap = JSON.parse(readFileSync((await file.path())!, 'utf8'));
  expect(snap).toMatchObject({ schema: 1, origin: expect.stringContaining('localhost') });
  expect(snap.stores.attempts).toHaveLength(1);
  expect(snap.local['inkling-track']).toBe('js'); // preferences travel with the answers

  await page.locator('input[type=file]').setInputFiles({ name: 'x.json', mimeType: 'application/json', buffer: Buffer.from('{"hello":1}') });
  await expect(page.getByRole('alert')).toContainText('Not a progress backup');
});

test('restoring an older point replaces the progress (the current one is backed up first)', async ({ page }) => {
  await lesson(page);
  await first(page);
  await waitForPoints(page, 1);
  await second(page);
  await expect(stats(page)).toContainText('XP 60');
  await waitForPoints(page, 2);

  await openSettings(page);
  const points = page.getByTestId('restore-point');
  await expect(points).toHaveCount(2);
  await expect(points.first()).toContainText('2 answers'); // newest first
  await points.last().getByRole('button', { name: /^Restore/ }).click();
  const confirm = page.getByRole('alertdialog', { name: 'Restore this backup?' });
  await expect(confirm).toContainText('replaces the progress in this browser');
  await expect(confirm).toContainText('backed up first');
  await confirm.getByRole('button', { name: 'Yes, restore' }).click();
  await expect(stats(page)).toContainText('XP 15'); // the page reloaded with the older progress
  await expect(page.getByTestId('toasts')).toContainText('Restored your progress');
});
