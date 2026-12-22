// M9: the Svelte and SQL curricula in the shipped app (public/content/<track>), the live track picker, their runners
// and consoles (Svelte compiled and mounted in the sandbox; PostgreSQL in the browser via PGlite), npm packages in the
// JavaScript console (Multer), the daily challenge, and the six new bosses' art. Runs in the curriculum-* projects
// (app on 4174, proxy on 8789).
import { readFileSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';
import { openIsland } from './map';
import type { ContentPack, Language, Question } from '../../src/lib/types';

test.use({ viewport: { width: 1280, height: 900 } });

const packs = Object.fromEntries(
  (['js', 'svelte', 'sql'] as Language[]).map((t) => [t, JSON.parse(readFileSync(`public/content/${t}/pack.json`, 'utf8')) as ContentPack]),
) as Record<Language, ContentPack>;
const shot = (name: string) =>
  test.info().project.name === 'curriculum-chromium' ? `test-results/screenshots-${test.info().project.name}/${name}` : `test-results/screenshots-${test.info().project.name}/${name}`;
const card = (page: Page, id: string) => page.getByTestId(`check-${id}`);
const task = (page: Page) => page.locator('#ide-right');
const gutterLine = (page: Page, n: number) => page.locator('.cm-lineNumbers .cm-gutterElement').filter({ hasText: new RegExp(`^${n}$`) });
const deterministic = (q: Question) => q.type !== 'free_text';

/** Stores fully correct attempts (and optional events) in IndexedDB, then reloads. */
async function seed(page: Page, ids: string[], events: object[] = []) {
  await page.goto('/#/track');
  await expect(page.getByTestId('header-stats')).toContainText('LV');
  await page.evaluate(
    async ([ids, events]) => {
      const db = await new Promise<IDBDatabase>((res, rej) => {
        const r = indexedDB.open('learning');
        r.onsuccess = () => res(r.result);
        r.onerror = () => rej(r.error);
      });
      const tx = db.transaction(['attempts', 'events'], 'readwrite');
      let ts = Date.now() - 60_000;
      for (const questionId of ids as string[])
        tx.objectStore('attempts').add({ questionId, answer: null, score: 1, hintsUsed: 0, timeMs: 1, gradedBy: 'deterministic', ts: ts++ });
      for (const e of events as object[]) tx.objectStore('events').add(e);
      await new Promise((r) => (tx.oncomplete = r));
      db.close();
    },
    [ids, events] as const,
  );
  await page.reload();
  await expect(page.getByTestId('header-stats')).toContainText('LV');
}
const solvedUpTo = (t: Language, stage: number) => packs[t].questions.filter((q) => q.stage <= stage && deterministic(q)).map((q) => q.id);

test('islands open each track page; opening a page does not make it the current track', async ({ page }) => {
  await page.goto('/#/');
  await expect(page.getByTestId('island-svelte')).toHaveAccessibleName(/, 34 concepts\b/);
  await expect(page.getByTestId('island-sql')).toHaveAccessibleName(/, 32 concepts\b/);
  await expect(page.getByTestId('world-map').locator('[aria-current]')).toHaveCount(0);

  await openIsland(page, 'svelte');
  await expect(page.getByTestId('track-title')).toHaveText('Svelte');
  await expect(page.getByTestId('continue-title')).toHaveText('Start here: How web pages work');
  await expect(page.getByTestId('home-needs')).toContainText('Svelte builds on JavaScript');
  await expect(page.getByTestId('header-track')).toHaveText('Svelte');
  const gallery = page.getByTestId('boss-gallery');
  for (const t of ['The Missed Outside Click', 'The Toast That Vanishes', 'The Crashed Toast Stack']) await expect(gallery).toContainText(t);
  await page.screenshot({ path: shot('m9-home-svelte.png'), fullPage: true });

  await page.getByTestId('back-to-map').click();
  await expect(page.getByTestId('island-svelte')).not.toHaveAttribute('aria-current');
  await openIsland(page, 'sql');
  await expect(page.getByTestId('continue-title')).toHaveText('Start here: What databases do');
  await page.goto('/#/');
  await page.reload();
  await expect(page.getByTestId('island-sql')).toBeVisible();
  await expect(page.getByTestId('world-map').locator('[aria-current]')).toHaveCount(0);
  // Track pages without ?track= still open the track opened last.
  await page.goto('/#/track');
  await expect(page.getByTestId('header-track')).toHaveText('SQL');
  await page.screenshot({ path: shot('m9-home-sql.png'), fullPage: true });
});

test('a Svelte step lesson: the watch step renders live, checks are graded, XP goes to Svelte', async ({ page }) => {
  await page.goto('/#/lesson?id=svelte-lesson-components');
  await expect(page.getByRole('heading', { name: 'Components and markup', level: 1 })).toBeVisible();
  await expect(page.locator('.kicker')).toContainText('Svelte · Stage 1');
  await page.getByTestId('lesson-steps').getByRole('button', { name: 'Skip the warm-up' }).click();
  const watch = page.getByTestId('step-watch');
  await watch.getByRole('button', { name: 'Render the snippet' }).click();
  const preview = page.frameLocator('[data-testid=step-watch] [data-testid=snippet-preview] iframe');
  await preview.getByRole('button', { name: 'Likes: 0' }).first().click();
  await expect(preview.getByRole('button', { name: 'Likes: 1' })).toHaveCount(2);
  await expect(page.getByTestId('step-gotcha')).toContainText('shared by every instance');

  const mcq = card(page, 'svelte-s1-components-a');
  await mcq.getByLabel('Three times, once for each instance', { exact: true }).check();
  await mcq.getByRole('button', { name: 'Check' }).click();
  await expect(mcq.getByTestId('verdict')).toContainText('Correct!');
  await expect(page.getByTestId('header-track')).toHaveText('Svelte');
  await expect(page.getByTestId('header-stats')).not.toContainText('XP 0 ·');
  await page.screenshot({ path: shot('m9-svelte-lesson.png'), fullPage: true });

  // The Experiment console compiles and mounts the learner's own component; console.log shows under the preview.
  const box = page.getByTestId('lesson-console');
  await box.getByLabel('Svelte component to run').fill('<script>\n  let n = $state(1);\n  $effect(() => console.log("n is", n));\n</script>\n<button onclick={() => n++}>{n}</button>');
  await box.getByRole('button', { name: 'Run' }).click();
  const frame = page.frameLocator('[data-testid=lesson-console] [data-testid=svelte-preview] iframe');
  await frame.getByRole('button', { name: '1' }).click();
  await expect(frame.getByRole('button', { name: '2' })).toBeVisible();
  await expect(box.getByTestId('run-output')).toHaveText('n is 1\nn is 2');

  // A SvelteKit snippet explains where it runs and opens the gotcha.
  await page.goto('/#/lesson?id=svelte-lesson-load');
  await page.getByTestId('lesson-steps').getByRole('button', { name: 'Skip the warm-up' }).click();
  await expect(page.getByTestId('step-watch')).toContainText('only a stand-in component');
  await expect(page.getByTestId('step-gotcha')).toContainText('Server-only secrets');
});

test('Svelte Stage 2 in The Study: highlighted component, a locate graded, the console mounts the repo component', async ({ page }) => {
  await seed(page, solvedUpTo('svelte', 1));
  await page.goto('/#/ide?repo=svelte-s2-cart&q=svelte-s2-cart-q4');
  await page.getByRole('button', { name: 'Start the exercises' }).click();
  await expect(task(page)).toContainText('coupon');
  await expect(page.locator('.cm-content')).toContainText('let coupon = $state("");');
  await gutterLine(page, 11).click();
  await task(page).getByRole('button', { name: 'Submit answer' }).click();
  await expect(task(page).getByTestId('verdict')).toContainText('Correct!');

  await page.getByRole('tab', { name: 'Console' }).click();
  const panel = page.locator('#bpanel-console');
  await panel.getByLabel('Mount a repo component').selectOption('src/Checkout.svelte');
  await panel
    .getByLabel('Svelte component to run')
    .fill("<script>\n  import Checkout from './src/Checkout.svelte';\n</script>\n\n<Checkout items={[{ id: 1, name: 'Pen', price: 2, quantity: 3 }]} />");
  await panel.getByRole('button', { name: 'Run' }).click();
  const frame = page.frameLocator('#bpanel-console [data-testid=svelte-preview] iframe');
  await expect(frame.getByText('Subtotal: USD 6.00')).toBeVisible();
  // Reproduce the reported symptom: a pasted leading space rejects the coupon.
  await frame.locator('input[aria-label="Coupon"]').fill(' save10');
  await frame.getByRole('button', { name: 'Apply coupon' }).click();
  await expect(frame.getByText('Discount applied')).toHaveCount(0);
  await frame.locator('input[aria-label="Coupon"]').fill('save10');
  await frame.getByRole('button', { name: 'Apply coupon' }).click();
  await expect(frame.getByText('Discount applied')).toBeVisible();
  await page.screenshot({ path: shot('m9-svelte-study.png') });
});

test('a SQL step lesson: watch it run statement by statement; the console keeps state until reset', async ({ page }) => {
  await page.goto('/#/lesson?id=sql-null-lesson');
  await page.getByTestId('lesson-steps').getByRole('button', { name: 'Skip the warm-up' }).click();
  const watch = page.getByTestId('watch-sql');
  for (let i = 0; i < 3; i++) await watch.getByTestId('watch-step').click();
  await expect(watch.getByTestId('watch-status')).toContainText('Finished.');
  const results = watch.getByTestId('sql-results').first();
  await expect(results).toContainText('3 rows');
  await expect(results.locator('td .null')).toHaveCount(1);
  await expect(page.getByTestId('step-gotcha')).toContainText('NOT (x = 5)');

  const box = page.getByTestId('lesson-console');
  const input = box.getByLabel('SQL to run');
  await input.fill('CREATE TABLE t (n int); INSERT INTO t VALUES (1), (NULL);');
  await box.getByRole('button', { name: 'Run', exact: true }).click();
  await expect(box.getByTestId('sql-summary').last()).toHaveText('INSERT 2');
  await input.fill('SELECT count(*), count(n) FROM t;');
  await box.getByRole('button', { name: 'Run', exact: true }).click();
  await expect(box.locator('tbody').last()).toHaveText(/2\s*1/);
  await input.fill('SELECT nope FROM t;');
  await box.getByRole('button', { name: 'Run', exact: true }).click();
  await expect(box.getByTestId('sql-error')).toContainText('column "nope" does not exist');
  await page.screenshot({ path: shot('m9-sql-lesson.png'), fullPage: true });
  await box.getByTestId('sql-reset').click();
  await input.fill('SELECT * FROM t;');
  await box.getByRole('button', { name: 'Run', exact: true }).click();
  await expect(box.getByTestId('sql-error')).toContainText('relation "t" does not exist');
});

test('SQL Stage 2 in The Study: highlighted SQL, a locate graded, the console starts with the repo database', async ({ page }) => {
  await seed(page, solvedUpTo('sql', 1));
  await page.goto('/#/ide?repo=sql-s2-catalog&q=sql-s2-catalog-q1');
  await page.getByRole('button', { name: 'Start the exercises' }).click();
  await page.getByRole('tree', { name: 'Files' }).getByRole('treeitem', { name: 'report.sql' }).click();
  await gutterLine(page, 12).click();
  await task(page).getByRole('button', { name: 'Submit answer' }).click();
  await expect(task(page).getByTestId('verdict')).toContainText('Correct!');

  await page.getByRole('tab', { name: 'Console' }).click();
  const panel = page.locator('#bpanel-console');
  await panel.getByLabel('SQL to run').fill('\\dt\nSELECT title, attrs->>\'color\' AS color FROM product WHERE retired_at IS NOT NULL;');
  await panel.getByRole('button', { name: 'Run', exact: true }).click();
  await expect(panel.getByTestId('sql-results')).toContainText('product');
  await expect(panel.getByTestId('sql-results').locator('tbody').last()).toContainText('Old mug');
  await page.screenshot({ path: shot('m9-sql-study.png') });
});

test('daily challenge: one question a day, +25 XP for the first right answer, kept after reload', async ({ page }) => {
  // Fix today's challenge to a known question (as the home page would), then answer it.
  const q = packs.svelte.questions.find((x) => x.id === 'svelte-s1-components-a')!;
  await page.goto('/#/track');
  const day = await page.evaluate(() => {
    const d = new Date();
    return Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86_400_000);
  });
  await seed(page, [], [{ kind: 'daily', questionId: q.id, day, ts: Date.now() - 1000 }]);
  await expect(page.getByTestId('daily-card')).toContainText('Understand the code · Svelte');
  await page.getByTestId('daily-card').getByRole('link', { name: 'Daily challenge' }).click();
  const box = page.getByTestId('daily-question');
  await box.getByLabel('Three times, once for each instance', { exact: true }).check();
  await box.getByRole('button', { name: 'Check' }).click();
  await expect(box.getByTestId('verdict')).toContainText('Correct!');
  await expect(box).toContainText('daily challenge +25');
  await expect(box).toContainText('Done · +25 XP');
  await page.screenshot({ path: shot('m9-daily.png'), fullPage: true });
  await page.reload();
  await expect(page.getByTestId('daily-question')).toContainText('Done · +25 XP');
  await page.goto('/#/track');
  await expect(page.getByTestId('daily-card')).toContainText('Done today · +25 XP');
});

test('npm packages in the JavaScript console: Multer parses a real multipart upload', async ({ page }) => {
  await seed(page, solvedUpTo('js', 3));
  await page.goto('/#/boss?id=js-boss-multer-01');
  await page.getByRole('button', { name: 'Start the fight' }).click();
  await page.getByRole('tab', { name: 'Console' }).click();
  const panel = page.locator('#bpanel-console');
  await expect(panel.getByTestId('console-packages')).toContainText('busboy');
  await panel.getByLabel('JavaScript to run').fill(
    [
      "const multer = require('./index.js');",
      "const { Readable } = require('stream');",
      "const body = '--X\\r\\nContent-Disposition: form-data; name=\"note\"\\r\\n\\r\\nhi\\r\\n--X\\r\\nContent-Disposition: form-data; name=\"file\"; filename=\"a.txt\"\\r\\nContent-Type: text/plain\\r\\n\\r\\nfile body\\r\\n--X--\\r\\n';",
      'const req = new Readable({ read() { this.push(Buffer.from(body)); this.push(null); } });',
      "req.headers = { 'content-type': 'multipart/form-data; boundary=X', 'content-length': String(body.length) };",
      "multer({ storage: multer.memoryStorage() }).single('file')(req, {}, (err) => console.log(err ?? 'ok', req.body.note, req.file.originalname, req.file.buffer.toString()));",
    ].join('\n'),
  );
  await panel.getByRole('button', { name: 'Run', exact: true }).click();
  await expect(panel.getByTestId('run-output')).toHaveText('ok hi a.txt file body');
});

for (const [t, id, art, arena, title] of [
  ['svelte', 'svelte-boss-sonner-178', 'snuffer', 'all-night-cafe', 'The Toast That Vanishes'],
  ['svelte', 'svelte-boss-sonner-194', 'teetering-porter', 'grand-lobby', 'The Crashed Toast Stack'],
  ['svelte', 'svelte-boss-bits-2141', 'late-latch', 'revolving-theatre', 'The Missed Outside Click'],
  ['sql', 'sql-boss-worker-611', 'keyhole-clerk', 'locker-hall', 'The Stuck Worker Queue'],
  ['sql', 'sql-boss-pgboss-535', 'twin-conductor', 'ghost-station', 'The Singleton Queue Duplicates Work'],
  ['sql', 'sql-boss-pgboss-672', 'short-fuse-metronome', 'dispatch-office', 'The Retry Clock Runs Short'],
] as const) {
  test(`boss ${title} (${t}): its own art and arena`, async ({ page }) => {
    await seed(page, solvedUpTo(t, 3));
    await page.goto(`/#/boss?id=${id}`);
    await expect(page.getByRole('heading', { name: title })).toBeVisible();
    await page.getByRole('button', { name: 'Start the fight' }).click();
    const bar = page.getByTestId('boss-bar');
    await expect(bar).toHaveAttribute('data-arena', arena);
    await expect(bar.locator(`svg[data-scene="${arena}"]`)).toHaveCount(1);
    expect(packs[t].issues.find((i) => i.id === id)!.art).toBe(art);
    await page.screenshot({ path: shot(`m9-boss-${art}.png`) });
  });
}

test('a Svelte boss console mounts the library with its bundled npm package (runed)', async ({ page }) => {
  await seed(page, solvedUpTo('svelte', 3));
  await page.goto('/#/boss?id=svelte-boss-sonner-178');
  await page.getByRole('button', { name: 'Start the fight' }).click();
  await page.getByRole('tab', { name: 'Console' }).click();
  const panel = page.locator('#bpanel-console');
  await panel
    .getByLabel('Svelte component to run')
    .fill("<script>\n  import Toaster from './src/lib/Toaster.svelte';\n  import { toast } from './src/lib/toast-state.svelte.ts';\n</script>\n<Toaster />\n<button onclick={() => toast('Saved')}>Toast</button>");
  await panel.getByRole('button', { name: 'Run' }).click();
  const frame = page.frameLocator('#bpanel-console [data-testid=svelte-preview] iframe');
  await frame.getByRole('button', { name: 'Toast' }).click();
  await expect(frame.getByText('Saved')).toBeVisible();
});

test('the bits-ui boss console mounts a real dropdown menu (tabbable, floating-ui) that closes on an outside click', async ({ page }) => {
  await seed(page, solvedUpTo('svelte', 3));
  await page.goto('/#/boss?id=svelte-boss-bits-2141');
  await page.getByRole('button', { name: 'Start the fight' }).click();
  await page.getByRole('button', { name: /Hide arena/ }).click();
  await page.getByRole('tab', { name: 'Console' }).click();
  const panel = page.locator('#bpanel-console');
  await expect(panel.locator('details')).toContainText('tabbable, @floating-ui/dom');
  const dir = './packages/bits-ui/src/lib/bits';
  await panel.getByLabel('Svelte component to run').fill(
    `<script>\n  import Menu from '${dir}/menu/components/menu.svelte';\n  import Trigger from '${dir}/menu/components/menu-trigger.svelte';\n` +
      `  import Content from '${dir}/dropdown-menu/components/dropdown-menu-content.svelte';\n  import Item from '${dir}/menu/components/menu-item.svelte';\n` +
      `  let open = $state(false);\n</script>\n<Menu bind:open>\n  <Trigger>Actions</Trigger>\n  <Content>\n` +
      `    <Item onSelect={() => console.log('picked Rename')}>Rename</Item>\n    <Item>Delete</Item>\n  </Content>\n</Menu>`,
  );
  await panel.getByRole('button', { name: 'Run' }).click();
  const frame = page.frameLocator('#bpanel-console [data-testid=svelte-preview] iframe');
  await frame.getByRole('button', { name: 'Actions' }).click();
  await expect(frame.getByRole('menu')).toBeVisible();
  await page.waitForTimeout(300); // let floating-ui place it and the opening turn pass
  await frame.getByRole('menuitem', { name: 'Rename' }).click();
  await expect(panel.getByTestId('run-output')).toContainText('picked Rename');
  await expect(frame.getByRole('menu')).toHaveCount(0);
  await frame.getByRole('button', { name: 'Actions' }).click();
  await expect(frame.getByRole('menu')).toBeVisible();
  await page.waitForTimeout(300); // past the opening turn the bug is about: a later outside click must close it
  // The open menu sets pointer-events: none on the body (modal), so press the page as a user would: on the trigger's
  // row, at the first spot that is visibly the preview (the console panel clips the frame) and not the menu, which
  // floating-ui may flip beside the trigger in the short preview.
  const iframe = page.locator('#bpanel-console [data-testid=svelte-preview] iframe');
  await iframe.scrollIntoViewIfNeeded();
  const t = (await frame.getByRole('button', { name: 'Actions' }).boundingBox())!;
  const m = (await frame.getByRole('menu').boundingBox())!;
  const y = t.y + t.height / 2;
  const xs = Array.from({ length: 20 }, (_, i) => t.x + t.width + 30 + i * 25).filter((x) => x < m.x || x > m.x + m.width || y < m.y || y > m.y + m.height);
  const hits = await page.evaluate(([xs, y]) => xs.map((x) => document.elementFromPoint(x, y)?.tagName), [xs, y] as const);
  const x = xs[hits.indexOf('IFRAME')];
  expect(x).toBeDefined();
  await page.mouse.click(x, y);
  await expect(frame.getByRole('menu')).toHaveCount(0);
  await expect(panel.getByTestId('run-output')).not.toContainText('Cannot load');
});
