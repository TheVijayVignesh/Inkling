// Every code repo of every track (public/content/<track>/repos/*.json: Stage 2, Stage 3 and the bosses) opened in The Study and
// run in its own Console, in the shipped app (app on 4174). The tests are generated from the content, so a new repo is covered
// as soon as it is published; a repo shape no rule below understands fails loudly instead of being skipped.
//   every repo  opening every file from the file tree raises no page error and selects that file's tab (the Outline regression)
//   js          every non-test module loads; an error thrown by the repo's own code shows a `run-where` location in a repo file
//   svelte      the repo's top component mounts and renders (sonner: its Toaster; bits-ui: the dropdown harness)
//   sql         the database builds, `\dt` lists a table, a bad query shows an error with its line
//   c, cpp      builds and exits 0; a compile error in each entry with symbols links to that file; a trap in main is a crash
//   py          runs run.entry (with run.args) and exits 0; a planted exception shows a traceback line that opens the entry's file
// Every run also checks that what the learner needs is on screen without scrolling or dragging anything: the result (and, for an
// error, where it happened) and the input stay in the viewport at 1280×800, the smallest desktop window. That is what the bottom
// panel's default height and the consoles' layouts are for; a real click and `innerText` (WebKit gives "" for clipped text) need it.
// Runs in the curriculum-* projects (chromium and webkit).
import { readdirSync, readFileSync } from 'node:fs';
import { expect, test, type Locator, type Page } from '@playwright/test';
import type { ContentPack, Language, Question, Repo } from '../../src/lib/types';

test.use({ viewport: { width: 1280, height: 800 } });
test.describe.configure({ mode: 'parallel' });

const TRACKS: Language[] = ['js', 'svelte', 'sql', 'c', 'cpp', 'py'];
const pack = (t: Language) => JSON.parse(readFileSync(`public/content/${t}/pack.json`, 'utf8')) as ContentPack;
const repos = (t: Language) =>
  readdirSync(`public/content/${t}/repos`)
    .filter((f) => f.endsWith('.json'))
    .sort()
    .map((f) => JSON.parse(readFileSync(`public/content/${t}/repos/${f}`, 'utf8')) as Repo);
const deterministic = (q: Question) => q.type !== 'free_text';
const isTest = (f: string) => /(^|\/)(tests?|__tests__)\/|\.test\.|\.spec\./.test(f);

/** Stores fully correct attempts in IndexedDB so Stage 3 and the bosses unlock, then reloads (as curriculum-c.spec.ts does). */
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

/** A stage repo opens at /#/ide (behind its briefing); a boss repo opens in its arena at /#/boss, behind "Start the fight". */
async function openRepo(page: Page, p: ContentPack, repo: Repo) {
  const issue = p.issues.find((i) => i.repoId === repo.id);
  if (issue) {
    await page.goto(`/#/boss?id=${issue.id}`);
    await page.getByRole('button', { name: 'Start the fight' }).click();
    // The open arena takes 216 px of an 800 px window, leaving the workspace about 520 px: too short for the editor and a console
    // together (the console then scrolls inside its panel). With the arena hidden (its own button), the workspace is as roomy as The Study's.
    await page.getByRole('button', { name: /Hide arena/ }).click();
  } else {
    await page.goto(`/#/ide?repo=${repo.id}`);
    if (p.briefings?.[repo.id]) await page.getByRole('button', { name: 'Start the exercises' }).click();
  }
  await expect(page.getByRole('tree', { name: 'Files' })).toBeVisible();
}

const openConsole = async (page: Page) => {
  await page.getByRole('tab', { name: 'Console' }).click();
  return page.locator('#bpanel-console');
};
const selectedTab = (page: Page) => page.getByRole('tablist', { name: 'Open files' }).getByRole('tab', { selected: true });

/** Opens every file from the file tree, one after the other: each one selects its tab and nothing throws on the page. */
async function openEveryFile(page: Page, repo: Repo) {
  for (const path of Object.keys(repo.files).sort()) {
    await page.getByRole('tree', { name: 'Files' }).locator(`[data-path="${path}"]`).click();
    await expect(selectedTab(page), path).toHaveAttribute('title', path);
  }
}

/** Collects uncaught page errors; `expectNone()` fails with their messages. */
function watchErrors(page: Page) {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  return { expectNone: (what: string) => expect(errors, `page errors ${what}`).toEqual([]) };
}

// ---------- JavaScript ----------

async function jsRun(panel: Locator, code: string) {
  const runs = panel.locator('pre[aria-label^="Code run"]');
  const n = await runs.count();
  await panel.locator('#console-input').fill(code);
  await panel.getByRole('button', { name: 'Run', exact: true }).click();
  const output = panel.getByTestId('run-output').nth(n);
  await expect(output).toBeVisible();
  await expect(output, 'the result is on screen after a run').toBeInViewport();
  await expect(panel.locator('#console-input'), 'the input stays in view').toBeInViewport({ ratio: 0.9 });
  return output;
}

async function checkJs(page: Page, repo: Repo) {
  const panel = await openConsole(page);
  const modules = Object.keys(repo.files)
    .filter((f) => /\.(m?js|cjs)$/.test(f) && !isTest(f))
    .sort();
  expect(modules.length, 'the repo has JavaScript modules').toBeGreaterThan(0);
  // Same rule as the console's own help: a repo is CommonJS when it uses require/module.exports and no import/export.
  const commonJs = Object.keys(repo.files)
    .filter((f) => /\.(m?js|cjs)$/.test(f))
    .some((f) => /\bmodule\.exports\b|\brequire\s*\(\s*['"]/.test(repo.files[f]) && !/^\s*(import|export)\s/m.test(repo.files[f]));
  const load = (f: string, i: number) => (commonJs ? `const m${i} = require('./${f}');` : `import * as m${i} from './${f}';`);

  await test.step('every module loads', async () => {
    const out = await jsRun(panel, `${modules.map(load).join('\n')}\nconsole.log('loaded ${modules.length} modules');`);
    await expect(out).toContainText(`loaded ${modules.length} modules`);
    await expect(out.locator('.line.error')).toHaveCount(0);
  });

  await test.step("an error thrown by the repo's own code shows where, in a repo file", async () => {
    // Finds an exported function that throws when called with junk (a booby-trapped object, then undefined, then null) and
    // calls it again, uncaught. Only synchronous throws count, so the same snippet works in both module systems.
    const probe = [
      modules.map(load).join('\n'),
      `const mods = { ${modules.map((f, i) => `${JSON.stringify(f)}: m${i}`).join(', ')} };`,
      `const trap = () => { throw new Error('junk argument used'); };`,
      `const bomb = new Proxy(function () {}, { get: trap, has: trap, ownKeys: trap, getOwnPropertyDescriptor: trap, getPrototypeOf: trap, apply: trap, construct: trap });`,
      `const argSets = [[bomb, bomb, bomb], [undefined, undefined, undefined], [null, null, null]];`,
      `const isClass = (f) => /^class\\b/.test(Function.prototype.toString.call(f));`,
      `let hit = null;`,
      `outer: for (const [file, m] of Object.entries(mods)) {`,
      `  const fns = typeof m === 'function' ? [['default', m]] : Object.entries(m).filter(([, v]) => typeof v === 'function');`,
      `  for (const [name, fn] of fns) {`,
      `    if (isClass(fn)) continue;`,
      `    for (let i = 0; i < argSets.length; i++) {`,
      `      try { const r = fn(...argSets[i]); if (r && typeof r.then === 'function') r.catch(() => {}); } catch { hit = [file, name, i]; break outer; }`,
      `    }`,
      `  }`,
      `}`,
      `console.log('probe', hit ? hit.join(' ') : 'none');`,
      `if (hit) { const m = mods[hit[0]]; (hit[1] === 'default' ? m : m[hit[1]])(...argSets[hit[2]]); }`,
    ].join('\n');
    const out = await jsRun(panel, probe);
    await expect(out).toContainText('probe ');
    const found = /probe (\S+) /.exec(await out.innerText())?.[1];
    test.info().annotations.push({ type: 'js-throwing-export', description: found ?? 'none' });
    if (!found) return; // nothing the repo exports throws on junk, so there is no error of its own to locate
    const where = panel.getByTestId('run-where').last();
    await expect(where).toBeVisible();
    await expect(where.locator('li').first(), 'where the error was thrown is on screen').toBeInViewport({ ratio: 0.9 });
    const sites = (await where.locator('li').allTextContents()).map((l) => /\(([^()]+):(\d+)\)\s*$/.exec(l.trim())).filter((m): m is RegExpExecArray => !!m);
    const repoSites = sites.filter((m) => m[1] in repo.files);
    expect(repoSites.length, `a repo file in: ${await where.textContent()}`).toBeGreaterThan(0);
    // The location is a link in The Study: it opens that file's tab.
    await where.getByRole('button', { name: `${repoSites[0][1]}:${repoSites[0][2]}`, exact: true }).click();
    await expect(selectedTab(page)).toHaveAttribute('title', repoSites[0][1]);
  });
}

// ---------- Svelte ----------

/** What the console mounts for a repo, and what must be on screen once it has. */
function svelteTop(repo: Repo): { code: string; ready: (frame: ReturnType<Page['frameLocator']>) => Promise<void>; output?: string } {
  const files = Object.keys(repo.files);
  const bits = 'packages/bits-ui/src/lib/bits';
  if (files.includes(`${bits}/menu/components/menu.svelte`)) {
    // bits-ui: the pieces need a parent context, so the harness is a real dropdown menu (as curriculum-tracks.spec.ts mounts it).
    const dir = `./${bits}`;
    return {
      code:
        `<script>\n  import Menu from '${dir}/menu/components/menu.svelte';\n  import Trigger from '${dir}/menu/components/menu-trigger.svelte';\n` +
        `  import Content from '${dir}/dropdown-menu/components/dropdown-menu-content.svelte';\n  import Item from '${dir}/menu/components/menu-item.svelte';\n` +
        `  let open = $state(false);\n</script>\n<Menu bind:open>\n  <Trigger>Actions</Trigger>\n  <Content>\n` +
        `    <Item onSelect={() => console.log('picked Rename')}>Rename</Item>\n    <Item>Delete</Item>\n  </Content>\n</Menu>`,
      ready: async (frame) => {
        await frame.getByRole('button', { name: 'Actions' }).click();
        await expect(frame.getByRole('menu')).toBeVisible();
      },
    };
  }
  if (files.includes('src/lib/Toaster.svelte') && files.includes('src/lib/toast-state.svelte.ts')) {
    // sonner: the Toaster is the library's one component; a toast needs a caller (the boss's own harness: a button).
    return {
      code:
        "<script>\n  import Toaster from './src/lib/Toaster.svelte';\n  import { toast } from './src/lib/toast-state.svelte.ts';\n</script>\n" +
        "<Toaster />\n<button onclick={() => toast('Saved')}>Toast</button>",
      ready: async (frame) => {
        await frame.getByRole('button', { name: 'Toast' }).click();
        await expect(frame.getByText('Saved')).toBeVisible();
      },
    };
  }
  // A Stage repo: its App, or its one component.
  const components = files.filter((f) => f.endsWith('.svelte') && !isTest(f));
  const top = components.includes('src/App.svelte') ? 'src/App.svelte' : components.length === 1 ? components[0] : null;
  if (!top) throw new Error(`${repo.id}: no top component rule for [${components.join(', ')}]; add one to svelteTop()`);
  const tag = (top.split('/').pop()!.replace(/\.svelte$/, '').replace(/[^A-Za-z0-9_$]/g, '') || 'Component').replace(/^[a-z]/, (c) => c.toUpperCase());
  return {
    code: `<script>\n  import ${tag} from './${top}';\n</script>\n\n<${tag} />\n`,
    ready: async (frame) => {
      await expect(frame.locator('body > *').first()).toBeVisible();
      expect((await frame.locator('body').innerText()).trim().length, 'the component renders some text').toBeGreaterThan(0);
    },
  };
}

async function checkSvelte(page: Page, repo: Repo) {
  const panel = await openConsole(page);
  const top = svelteTop(repo);
  const con = panel.getByTestId('svelte-console');
  await con.locator('#svelte-input').fill(top.code);
  const run = con.getByRole('button', { name: /^(Run|Running…)$/ });
  await run.click();
  const frame = page.frameLocator('#bpanel-console [data-testid=svelte-preview] iframe');
  await top.ready(frame);
  await expect(con.getByTestId('svelte-preview'), 'the preview is on screen after a run').toBeInViewport();
  await expect(con.locator('#svelte-input'), 'the input stays in view').toBeInViewport({ ratio: 0.9 });
  await expect(run, 'Run stays in view').toBeInViewport({ ratio: 0.9 });
  await expect(run).toHaveText('Run'); // mounted: the run is over
  await expect(con.locator('.line.error'), 'no error line in the output').toHaveCount(0);
  await expect(con.getByRole('status')).toHaveCount(0); // a compile or mount problem would be reported here
}

// ---------- SQL ----------

async function sqlRun(panel: Locator, code: string) {
  const runs = panel.locator('pre[aria-label^="SQL run"]');
  const n = await runs.count();
  await panel.locator('#sql-input').fill(code);
  await panel.getByTestId('sql-console').locator('.input-row').getByRole('button', { name: 'Run', exact: true }).click();
  const results = panel.getByTestId('sql-results').nth(n);
  await expect(results).toBeVisible({ timeout: 90_000 });
  await expect(results, 'the result is on screen after a run').toBeInViewport();
  await expect(panel.locator('#sql-input'), 'the input stays in view').toBeInViewport({ ratio: 0.9 });
  return results;
}

async function checkSql(page: Page) {
  const panel = await openConsole(page);
  const tables = await sqlRun(panel, '\\dt');
  await expect(panel.getByRole('alert').filter({ hasText: 'Building the database stopped' }), 'the database builds').toHaveCount(0);
  await expect(tables.getByTestId('sql-error')).toHaveCount(0);
  const summary = tables.getByTestId('sql-summary').first();
  await expect(summary).toBeInViewport({ ratio: 0.9 });
  const rows = Number(/^(\d+) rows?/.exec(await summary.innerText())?.[1] ?? 0);
  expect(rows, '\\dt lists at least one table').toBeGreaterThan(0);
  const bad = await sqlRun(panel, 'SELECT 1;\nSELECT 2;\nSELEC 3;\nSELECT 4;');
  await expect(bad.getByTestId('sql-error')).toContainText(/line 3.*syntax error/);
  await expect(bad.getByTestId('sql-error'), 'the error is on screen').toBeInViewport({ ratio: 0.9 });
}

// ---------- C and C++ ----------

const BUILD = 120_000;

async function checkNative(page: Page, repo: Repo) {
  const panel = await openConsole(page);
  const con = panel.getByTestId('c-console');
  const out = con.getByTestId('c-output');
  const build = con.getByTestId('c-build');
  const code = con.getByTestId('c-code');
  const entries = repo.build!.entries;
  /** Shows a source in the code box (a repo with one source has no picker) and waits until the box is that file's. */
  const show = async (file: string) => {
    if (await con.getByTestId('c-file').count()) await con.getByTestId('c-file').selectOption(file);
    await expect(code).toHaveAccessibleName(file);
  };
  const resetButton = con.getByRole('button', { name: 'Reset my copy' });
  const reset = async () => {
    await resetButton.click();
    await expect(resetButton).toBeDisabled(); // nothing is edited any more, and the box shows the repo's text
  };

  // The previous result remains visible throughout compilation. Wait for the run
  // to finish before checking its state, and retain the actual compiler diagnostic.
  const runBuild = async (state: string, timeout = BUILD) => {
    const start = Date.now();
    await build.click();
    try {
      await expect(build).toBeEnabled({ timeout });
      await expect(out).toHaveAttribute('data-state', state);
    } catch (error) {
      console.error(`Build expected ${state} after ${Date.now() - start} ms`, await con.innerText({ timeout: 1000 }).catch(() => 'console unavailable'));
      throw error;
    }
  };

  await test.step('builds and exits 0', async () => {
    await runBuild('ok', 240_000); // the first build downloads the tools
    await expect(out.getByTestId('c-headline')).toContainText(/exited with code 0|It ran, with \d+ warning/);
    await expect(out.getByTestId('c-headline'), 'the result is on screen after a run').toBeInViewport({ ratio: 0.9 });
    await expect(code, 'the code box stays in view').toBeInViewport({ ratio: 0.9 });
    await expect(build, 'Build and run stays in view').toBeInViewport({ ratio: 0.9 });
  });

  // A compile error in each entry that has symbols (the Outline works from them) links to that file and opens its tab.
  const withSymbols = entries.filter((e) => (repo.symbolIndex?.files?.[e]?.symbols.length ?? 0) > 0);
  expect(withSymbols.length, 'some entry has symbols').toBeGreaterThan(0);
  for (const entry of withSymbols)
    await test.step(`a compile error in ${entry} links to ${entry}`, async () => {
      await show(entry);
      const original = await code.inputValue();
      await code.fill(`${original}\nint broken_on_purpose = ;\n`);
      const line = original.split('\n').length + 1;
      await runBuild('compile-error');
      await expect(out.getByTestId('c-diagnostics')).toContainText(`${entry}:${line}:`, { timeout: BUILD });
      const go = out.getByRole('button', { name: new RegExp(`^Go to line ${line}:`) }).first();
      await expect(go, 'the compiler message is on screen').toBeInViewport({ ratio: 0.9 });
      await go.click();
      await expect(selectedTab(page)).toHaveAttribute('title', entry);
      await reset();
    });

  await test.step('a trap at the start of main is a crash', async () => {
    const main = entries.find((e) => /\bint\s+main\s*\(/.test(repo.files[e]));
    expect(main, 'an entry defines main').toBeTruthy();
    await show(main!);
    const original = await code.inputValue();
    const trapped = original.replace(/(\bint\s+main\s*\([^)]*\)\s*\{)/, '$1 __builtin_trap();');
    expect(trapped, 'main was found and edited').not.toBe(original);
    await code.fill(trapped);
    await runBuild('trap');
    await expect(out.getByTestId('c-headline')).toHaveText(/^The program crashed/);
    await expect(out.getByTestId('c-trap')).not.toBeEmpty();
    await reset();
  });
}

// ---------- Python ----------

async function checkPy(page: Page, repo: Repo) {
  const panel = await openConsole(page);
  const con = panel.getByTestId('py-console');
  const out = con.getByTestId('py-output');
  const run = con.getByTestId('pyc-run');
  const code = con.getByTestId('pyc-code');
  const entry = repo.run!.entry;
  const resetButton = con.getByRole('button', { name: 'Reset my copy' });

  await test.step('runs the entry and exits 0', async () => {
    await expect(run).toHaveText(/^(Download Python and run|Run)$/);
    await run.click();
    await expect(out).toHaveAttribute('data-state', 'ok', { timeout: 120_000 }); // the first run downloads Python
    await expect(out.getByTestId('py-headline')).toHaveText('It ran and exited with code 0.');
    await expect(out.getByTestId('py-exit')).toHaveText('Exited with code 0.');
    await expect(out.getByTestId('py-headline'), 'the result is on screen after a run').toBeInViewport({ ratio: 0.9 });
    await expect(code, 'the code box stays in view').toBeInViewport({ ratio: 0.9 });
    await expect(run, 'Run stays in view').toBeInViewport({ ratio: 0.9 });
    await expect(con.getByTestId('pyc-stdin'), 'the input box stays in view').toBeInViewport({ ratio: 0.9 });
  });

  await test.step('a planted exception in the entry shows a traceback line that opens the entry', async () => {
    if (await con.getByTestId('pyc-file').count()) await con.getByTestId('pyc-file').selectOption(entry);
    await expect(code).toHaveAccessibleName(entry);
    const original = await code.inputValue();
    await code.fill(`raise RuntimeError("planted on purpose")\n${original}`);
    await run.click();
    await expect(out).toHaveAttribute('data-state', 'exception', { timeout: 30_000 });
    await expect(out.getByTestId('py-headline')).toHaveText(/^It stopped with RuntimeError on line 1( of \S+)?\.$/);
    await expect(out.getByTestId('py-exit')).toHaveText('Exited with code 1.');
    const go = out.getByRole('button', { name: `Go to line 1 of ${entry}` });
    // The headline is fully on screen; in a boss's shorter panel the traceback line below it may be partly cut, and it scrolls into view on click.
    await expect(out.getByTestId('py-headline'), 'the error is on screen').toBeInViewport({ ratio: 0.9 });
    await expect(go, 'the traceback line is on screen').toBeInViewport({ ratio: 0.5 });
    await go.click();
    await expect(selectedTab(page)).toHaveAttribute('title', entry);
    await resetButton.click();
    await expect(resetButton).toBeDisabled();
  });
}

// ---------- the tests ----------

for (const t of TRACKS) {
  const p = pack(t);
  test.describe(`${t} repos`, () => {
    test.setTimeout(t === 'c' || t === 'cpp' ? 360_000 : 150_000);

    for (const repo of repos(t))
      test(`${repo.id}: every file opens, and it runs in its console`, async ({ page }) => {
        const errors = watchErrors(page);
        await seed(page, p.questions.filter(deterministic).map((q) => q.id));
        await openRepo(page, p, repo);

        await test.step('every file opens from the file tree', async () => {
          await openEveryFile(page, repo);
          errors.expectNone('while opening files');
        });

        if (t === 'js') await checkJs(page, repo);
        else if (t === 'svelte') await checkSvelte(page, repo);
        else if (t === 'sql') await checkSql(page);
        else if (t === 'py') await checkPy(page, repo);
        else await checkNative(page, repo);
        if (t !== 'js') errors.expectNone('while running the console'); // a JavaScript run throws on purpose
      });
  });
}
