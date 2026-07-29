import { expect, test, type Page } from '@playwright/test';

test.use({ viewport: { width: 1280, height: 800 } });

const activeTab = (page: Page) => page.getByRole('tablist', { name: 'Open files' }).getByRole('tab', { selected: true });
const editor = (page: Page) => page.locator('.cm-content');

async function openStudy(page: Page) {
  await page.goto('/#/ide');
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await expect(activeTab(page)).toHaveText('index.js');
}

test('the multi-file repo is navigable by keyboard: tree, tabs, quick-open, search', async ({ page }) => {
  await openStudy(page);
  await expect(page.getByRole('heading', { name: 'The Study' })).toBeVisible();
  await expect(page.getByRole('banner').getByRole('link', { name: 'The Study' })).toHaveCount(0);

  // Tree: one tab stop on the active file; arrows move, Enter opens.
  const tree = page.getByRole('tree', { name: 'Files' });
  await tree.getByRole('treeitem', { name: 'index.js' }).focus();
  await page.keyboard.press('ArrowUp'); // format.js
  await page.keyboard.press('ArrowUp'); // catalog.js
  await page.keyboard.press('Enter');
  await expect(activeTab(page)).toHaveText('catalog.js');
  await expect(editor(page)).toContainText('export function findItem(catalog, id)');
  await expect(editor(page)).toBeFocused(); // Enter moves focus to the editor
  await page.keyboard.press('ControlOrMeta+End'); // editor navigation keys work in the read-only view
  await expect(page.locator('.cm-lineNumbers .cm-activeLineGutter')).toHaveText('16');
  await page.keyboard.press('ControlOrMeta+Home');
  await expect(page.locator('.cm-lineNumbers .cm-activeLineGutter')).toHaveText('1');
  await tree.getByRole('treeitem', { name: 'catalog.js' }).focus();
  await page.keyboard.press('ArrowDown'); // format.js
  await page.keyboard.press(' '); // Space opens and keeps focus in the tree
  await expect(activeTab(page)).toHaveText('format.js');
  await expect(tree.getByRole('treeitem', { name: 'format.js' })).toBeFocused();
  await page.keyboard.press('Home'); // src folder
  await page.keyboard.press('ArrowLeft'); // collapse
  await expect(tree.getByRole('treeitem')).toHaveCount(1);
  await page.keyboard.press('ArrowRight');
  await expect(tree.getByRole('treeitem')).toHaveCount(6);

  // Filter.
  await page.getByLabel('Filter files').fill('pri');
  await expect(tree.getByRole('treeitem')).toHaveText([/src/, /pricing\.js/]);
  await page.getByLabel('Filter files').fill('');

  // Quick-open (Mod+P), fuzzy.
  await page.locator('body').click({ position: { x: 5, y: 790 } });
  await page.keyboard.press('ControlOrMeta+p');
  const qo = page.getByRole('dialog', { name: 'Quick open' });
  await expect(qo).toBeVisible();
  await page.keyboard.type('apdis');
  await expect(qo.getByRole('option').first()).toContainText('applyDiscount');
  await page.keyboard.press('Enter');
  await expect(qo).toBeHidden();
  await expect(activeTab(page)).toHaveText('pricing.js');

  // Tabs: arrows switch between open files.
  await activeTab(page).focus();
  await page.keyboard.press('ArrowLeft');
  await expect(activeTab(page)).toHaveText('format.js');

  // Global search (Mod+Shift+F).
  await page.keyboard.press('ControlOrMeta+Shift+f');
  await expect(page.getByLabel('Search all files')).toBeFocused();
  await page.keyboard.type('findItem');
  await expect(page.getByText('3 results in 2 files')).toBeVisible();
  await page.getByRole('list', { name: 'Search results' }).getByRole('button', { name: /src\/cart\.js:8/ }).click();
  await expect(activeTab(page)).toHaveText('cart.js');
  await expect(page.getByRole('navigation', { name: 'Breadcrumbs' })).toContainText('createCart');
  await expect(page.getByRole('navigation', { name: 'Breadcrumbs' })).toContainText('add');
});

test('definition, references and back/forward history', async ({ page }) => {
  await openStudy(page);
  await page.keyboard.press('ControlOrMeta+Shift+f');
  await page.keyboard.type('createCart(catalog)');
  await page.getByRole('list', { name: 'Search results' }).getByRole('button', { name: /src\/index\.js:7/ }).click();
  // Search selected the match; collapse the cursor onto the name and ask for references.
  await page.keyboard.press('ArrowLeft');
  await expect(page.getByRole('button', { name: 'Definition' })).toBeEnabled();
  await page.keyboard.press('Shift+F12');
  await expect(page.getByTestId('study-status')).toHaveText('1 reference to createCart');
  await expect(page.getByRole('list', { name: 'References' }).getByRole('button')).toHaveText([/src\/index\.js:7/]);

  await editor(page).focus();
  await page.keyboard.press('F12');
  await expect(activeTab(page)).toHaveText('cart.js');
  await expect(page.getByTestId('study-status')).toHaveText('Definition of createCart: src/cart.js:4');

  await page.keyboard.press('Control+Minus');
  await expect(activeTab(page)).toHaveText('index.js');
  await page.keyboard.press('Control+Shift+Minus');
  await expect(activeTab(page)).toHaveText('cart.js');

  // Mod+click on an imported name jumps to its file.
  await page.getByRole('button', { name: 'Back' }).click();
  await page.locator('.cm-line', { hasText: 'formatPrice(cart.total())' }).getByText('formatPrice').click({ modifiers: ['ControlOrMeta'] });
  await expect(activeTab(page)).toHaveText('format.js');
});

test('pins: select lines, pin, note, persist, remove', async ({ page }) => {
  await openStudy(page);
  await page.getByRole('tree', { name: 'Files' }).getByRole('treeitem', { name: 'cart.js' }).click();
  const gutter = page.locator('.cm-lineNumbers .cm-gutterElement');
  await gutter.filter({ hasText: /^17$/ }).click();
  await gutter.filter({ hasText: /^23$/ }).click({ modifiers: ['Shift'] });
  await page.keyboard.press('Alt+KeyP');

  await expect(page.getByRole('tab', { name: 'Pins (1)' })).toHaveAttribute('aria-selected', 'true');
  const note = page.getByLabel('Note for src/cart.js, lines 17–23');
  await expect(note).toBeFocused();
  await note.fill('subtotal ignores removed lines?');
  await page.keyboard.press('Enter');
  await expect(page.locator('.cm-pinned')).toHaveCount(7);
  // Pin tint is visible, and sits beneath the opaque selection so the two never blend.
  const layers = await page.evaluate(() => ({
    pin: Number(getComputedStyle(document.querySelector('.cm-pin-layer')!).zIndex),
    sel: Number(getComputedStyle(document.querySelector('.cm-selectionLayer')!).zIndex),
    width: document.querySelector('.cm-pinned')!.getBoundingClientRect().width,
  }));
  expect(layers.pin).toBeLessThan(layers.sel);
  expect(layers.width).toBeGreaterThan(300);
  await gutter.filter({ hasText: /^20$/ }).click();
  await page.screenshot({ path: 'test-results/screenshots-${test.info().project.name}/study-pins.png' });

  await page.reload();
  await page.getByRole('tab', { name: 'Pins (1)' }).click();
  await expect(page.getByLabel('Note for src/cart.js, lines 17–23')).toHaveValue('subtotal ignores removed lines?');
  await page.getByRole('button', { name: 'src/cart.js, lines 17–23', exact: true }).click();
  await expect(activeTab(page)).toHaveText('cart.js');
  await expect(page.locator('.cm-pinned')).toHaveCount(7);

  await page.getByRole('button', { name: 'Remove pin src/cart.js, lines 17–23' }).click();
  await expect(page.getByRole('tab', { name: 'Pins (0)' })).toBeVisible();
  await expect(page.locator('.cm-pinned')).toHaveCount(0);
});

test('the editor has no decorative effects', async ({ page }) => {
  await openStudy(page);
  await editor(page).focus();
  const report = await page.evaluate(() => {
    const ed = document.querySelector('.cm-editor')!;
    const chain: Element[] = [];
    for (let el: Element | null = ed; el; el = el.parentElement) chain.push(el);
    return {
      filters: chain.map((el) => getComputedStyle(el).filter).filter((f) => f !== 'none'),
      transforms: chain.map((el) => getComputedStyle(el).transform).filter((t) => t !== 'none'),
      animations: ed.getAnimations({ subtree: true }).length,
      backgroundImage: getComputedStyle(ed).backgroundImage,
      editorFont: getComputedStyle(document.querySelector('.cm-content')!).fontFamily,
    };
  });
  expect(report.filters).toEqual([]);
  expect(report.transforms).toEqual([]);
  expect(report.animations).toBe(0);
  expect(report.backgroundImage).toBe('none');
  expect(report.editorFont).toContain('IBM Plex Mono');
  expect(report.editorFont).not.toMatch(/Bangers|Comic/);
  await page.screenshot({ path: 'test-results/screenshots-${test.info().project.name}/study-default.png' });
});

test('pinning the exact same range opens the existing pin; overlapping ranges are allowed', async ({ page }) => {
  await openStudy(page);
  await page.getByRole('tree', { name: 'Files' }).getByRole('treeitem', { name: 'cart.js' }).click();
  const gutter = page.locator('.cm-lineNumbers .cm-gutterElement');
  const select = async (a: number, b: number) => {
    await gutter.filter({ hasText: new RegExp(`^${a}$`) }).click();
    if (b !== a) await gutter.filter({ hasText: new RegExp(`^${b}$`) }).click({ modifiers: ['Shift'] });
  };

  await select(7, 11);
  await page.keyboard.press('Alt+KeyP');
  await page.getByLabel('Note for src/cart.js, lines 7–11').fill('add() merges quantities');
  await page.keyboard.press('Enter');

  // Same range again: no new pin, the existing note is focused for editing.
  await select(7, 11);
  await page.keyboard.press('Alt+KeyP');
  await expect(page.getByRole('tab', { name: 'Pins (1)' })).toBeVisible();
  await expect(page.getByLabel('Note for src/cart.js, lines 7–11')).toBeFocused();
  await expect(page.getByLabel('Note for src/cart.js, lines 7–11')).toHaveValue('add() merges quantities');
  await expect(page.getByTestId('study-status')).toHaveText('Already pinned src/cart.js:7-11; editing that pin');

  // Overlapping but different ranges are separate pins.
  await select(8, 9);
  await page.getByRole('button', { name: 'Pin Alt+P', exact: true }).click();
  await select(7, 12);
  await page.getByRole('button', { name: 'Pin Alt+P', exact: true }).click();
  await expect(page.getByRole('tab', { name: 'Pins (3)' })).toBeVisible();

  await page.reload();
  await select(8, 9);
  await page.keyboard.press('Alt+KeyP');
  await expect(page.getByRole('tab', { name: 'Pins (3)' })).toBeVisible();
  await expect(page.getByLabel('Note for src/cart.js, lines 8–9')).toBeFocused();
});

test('Mod+F finds within the current file', async ({ page }) => {
  await openStudy(page);
  await page.getByRole('tree', { name: 'Files' }).getByRole('treeitem', { name: 'cart.js' }).click();
  await page.keyboard.press('ControlOrMeta+f');
  const field = page.getByRole('textbox', { name: 'Find' });
  await expect(field).toBeFocused();
  await expect(page.locator('.cm-search [name=replace]')).toHaveCount(0); // read-only: no replace
  await page.keyboard.type('quantity');
  await page.keyboard.press('Enter');
  await expect(page.locator('.cm-searchMatch')).toHaveCount(6);
  await expect(page.locator('.cm-searchMatch-selected')).toHaveCount(1);
  await page.screenshot({ path: 'test-results/screenshots-${test.info().project.name}/study-find.png' });
  await page.keyboard.press('Escape');
  await expect(page.locator('.cm-search')).toHaveCount(0);

  // From outside the editor (file tree) Mod+F opens it too.
  await page.getByRole('tree', { name: 'Files' }).getByRole('treeitem', { name: 'cart.js' }).focus();
  await page.keyboard.press('ControlOrMeta+f');
  await expect(page.getByRole('textbox', { name: 'Find' })).toBeFocused();
});

test('open tabs, active tab and cursor positions are restored after reload', async ({ page }) => {
  await openStudy(page);
  const tree = page.getByRole('tree', { name: 'Files' });
  await tree.getByRole('treeitem', { name: 'pricing.js' }).click();
  await page.locator('.cm-lineNumbers .cm-gutterElement').filter({ hasText: /^5$/ }).click();
  await tree.getByRole('treeitem', { name: 'cart.js' }).click();
  await page.locator('.cm-lineNumbers .cm-gutterElement').filter({ hasText: /^26$/ }).click();
  await page.waitForTimeout(400); // debounced save

  await page.reload();
  const tabs = page.getByRole('tablist', { name: 'Open files' }).getByRole('tab');
  await expect(tabs).toHaveText(['index.js', 'pricing.js', 'cart.js']);
  await expect(activeTab(page)).toHaveText('cart.js');
  await expect(page.locator('.cm-lineNumbers .cm-activeLineGutter')).toHaveText('26');
  await expect(page.getByRole('navigation', { name: 'Breadcrumbs' })).toContainText('total');

  await activeTab(page).focus();
  await page.keyboard.press('ArrowLeft');
  await expect(activeTab(page)).toHaveText('pricing.js');
  await expect(page.locator('.cm-lineNumbers .cm-activeLineGutter')).toHaveText('5');

  // Closing a tab is remembered too.
  await page.getByRole('button', { name: 'Close index.js' }).click();
  await page.waitForTimeout(400);
  await page.reload();
  await expect(tabs).toHaveText(['pricing.js', 'cart.js']);
  await expect(activeTab(page)).toHaveText('pricing.js');
});

test('repo questions in the task panel: click a line, a function, trace a path', async ({ page }) => {
  await openStudy(page);
  const task = page.locator('#ide-right');
  const gutterLine = (n: number) => page.locator('.cm-lineNumbers .cm-gutterElement').filter({ hasText: new RegExp(`^${n}$`) });
  const tree = page.getByRole('tree', { name: 'Files' });

  // click_line: opens pricing.js; a near miss is partial credit, then the right line.
  await task.getByRole('button', { name: /Find the line/ }).click();
  await expect(activeTab(page)).toHaveText('pricing.js');
  await gutterLine(7).click();
  await expect(task).toContainText('Your answer: src/pricing.js, line 7');
  await task.getByRole('button', { name: 'Submit answer' }).click();
  await expect(task.getByTestId('verdict')).toContainText('Partly right · 50%');
  await task.getByRole('button', { name: 'Try again' }).click();
  await gutterLine(5).click();
  await task.getByRole('button', { name: 'Submit answer' }).click();
  await expect(task.getByTestId('verdict')).toContainText('Correct!');

  // click_function: parent function first (0.5), then the right one.
  await task.getByRole('button', { name: '← All questions' }).click();
  await task.getByRole('button', { name: /Find the function/ }).click();
  await expect(activeTab(page)).toHaveText('cart.js');
  await gutterLine(5).click(); // inside createCart, outside subtotal
  await expect(task).toContainText('Your answer: createCart (src/cart.js)');
  await task.getByRole('button', { name: 'Submit answer' }).click();
  await expect(task.getByTestId('verdict')).toContainText('Partly right · 50%');
  await task.getByRole('button', { name: 'Show answer' }).click();
  await expect(page.locator('.cm-lineNumbers .cm-activeLineGutter')).toHaveText('17');
  await task.getByRole('button', { name: 'Try again' }).click();
  await task.getByRole('button', { name: 'Submit answer' }).click();
  await expect(task.getByTestId('verdict')).toContainText('Correct!');

  // ordered_trace: visit each function in order and add it.
  await task.getByRole('button', { name: '← All questions' }).click();
  await task.getByRole('button', { name: /Trace the path/ }).click();
  const add = async (file: string, line: number) => {
    await tree.getByRole('treeitem', { name: file }).click();
    await gutterLine(line).click();
    await task.getByRole('button', { name: /^Add step/ }).click();
  };
  await add('index.js', 6);
  await add('cart.js', 18); // subtotal: out of order on purpose
  await add('cart.js', 26); // total
  await add('pricing.js', 5);
  await add('format.js', 2);
  await expect(task.getByRole('list', { name: 'Your path' }).getByRole('listitem')).toHaveCount(5);
  await task.getByRole('button', { name: 'Move total (src/cart.js) up' }).click();
  await expect(task.getByRole('list', { name: 'Your path' }).getByRole('listitem').nth(1)).toContainText('total (src/cart.js)');
  await task.getByRole('button', { name: 'Submit answer' }).click();
  await expect(task.getByTestId('verdict')).toContainText('Correct!');
  await page.screenshot({ path: 'test-results/screenshots-${test.info().project.name}/study-task.png' });

  // The selected question lives in the URL.
  expect(page.url()).toContain('q=q-shop-trace-total');
});
