import { expect, test, type Page } from '@playwright/test';
import { LM_W, SPOTS } from '../../src/lib/home/world/layout';

// Every plate, badge and flag is drawn in a separate (unscaled) text layer over the scaled map. These checks hold
// that layer in register with the map on the home page: each plate's anchor lands on its landmark's anchor, and each
// flag beside its landmark, at any window size, while and after the window resizes, and through a zoom in and back out.

const SIZES: [number, number][] = [
  [1208, 554],
  [1100, 500],
  [1600, 600],
  [900, 1000],
  [760, 900],
  [1280, 800],
  [1440, 900],
  [1512, 982],
  [1366, 768],
  [1920, 1080],
  [2560, 1080],
  [3440, 1440],
];
const TOL = 2;
test.describe.configure({ timeout: 90_000 });

/** For each track: how far (px) its plate and flag sit from where its landmark says they should. */
async function offsets(page: Page) {
  return page.evaluate(
    ({ spots, lmw }) => {
      const world = document.querySelector<HTMLElement>('.hm .world')!;
      const s = new DOMMatrix(getComputedStyle(world).transform).a;
      const out: { id: string; dx: number; dy: number; fx: number; fy: number }[] = [];
      for (const [id, sp] of Object.entries(spots)) {
        const lm = document.querySelector(`[data-landmark="${id}"]`)!.getBoundingClientRect();
        // The flag lifts with its landmark's body when the plate is hovered (as it is while being clicked).
        const body = document.querySelector(`[data-landmark="${id}"] .lm-body`)!.getBoundingClientRect();
        const plate = document.querySelector(`[data-testid="island-${id}"]`)!.closest('li')!.getBoundingClientRect();
        const flag = document.querySelector(`[data-flag="${id}"]`)!.getBoundingClientRect();
        out.push({
          id,
          // The plate hangs at the landmark's x, 22 x scale below the landmark box's top (ground - 14 sc, plate at ground + 8 sc).
          dx: plate.x - lm.x,
          dy: plate.y - lm.y - 22 * sp.sc * s,
          fx: flag.x - body.x + (lmw[sp.art] + 6) * sp.sc * s,
          fy: flag.y - body.y - 15 * sp.sc * s,
        });
      }
      return out;
    },
    { spots: SPOTS, lmw: LM_W },
  );
}

async function expectInRegister(page: Page, label: string) {
  for (const o of await offsets(page)) {
    for (const [k, v] of Object.entries(o)) if (k !== 'id') expect(Math.abs(v as number), `${label}: ${o.id} ${k} = ${(v as number).toFixed(2)}`).toBeLessThanOrEqual(TOL);
  }
}

const open = (page: Page) => page.goto('/#/');

test('plates and flags register with their landmarks at every window size', async ({ page }) => {
  for (const [w, h] of SIZES) {
    await page.setViewportSize({ width: w, height: h });
    await open(page);
    await page.locator('[data-landmark="js"]').waitFor({ state: 'attached' });
    await page.waitForTimeout(300);
    await expectInRegister(page, `${w}x${h}`);
  }
});

test('they stay in register while and after the window resizes', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await open(page);
  await page.locator('[data-landmark="js"]').waitFor({ state: 'attached' });
  for (const [w, h] of SIZES) {
    await page.setViewportSize({ width: w, height: h });
    // During: the very next frame after the resize.
    await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
    await expectInRegister(page, `resizing to ${w}x${h}`);
  }
  await page.waitForTimeout(300);
  await expectInRegister(page, 'after the resizes');
});

test('they stay in register through a zoom in and back out', async ({ page }) => {
  await page.setViewportSize({ width: 1208, height: 554 });
  await open(page);
  await page.locator('[data-landmark="js"]').waitFor({ state: 'attached' });
  await page.getByTestId('island-c').click();
  await page.waitForTimeout(400);
  await expectInRegister(page, 'zooming in');
  await page.waitForURL(/track=c/);
  await page.goBack();
  await page.locator('[data-landmark="js"]').waitFor({ state: 'attached' });
  await page.waitForTimeout(350);
  await expectInRegister(page, 'zooming out');
  await page.waitForTimeout(900);
  await expectInRegister(page, 'after the zoom-out');
});
