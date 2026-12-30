// Step lessons on wide screens (1400px and up: a 16:10 MacBook, 16:9, 21:9) read one part at a time: the outline, the
// lesson's title and the chapter's lessons in a rail on the left, the part in the middle with Back and Next, the parts
// coming up and the next lesson on the right. Narrower screens keep every part on one page. Real Python content.
import { expect, test } from '@playwright/test';
import { shot } from './shot';
import { lowContrast } from './contrast';

const LESSON = '/#/lesson?id=py-lesson-variables';

test.describe('21:9', () => {
  test.use({ viewport: { width: 2560, height: 1080 } });

  test('one part at a time: the warm-up gates the rest, Next and the arrow keys move, and the next lesson is always one click away', async ({ page }) => {
    await page.goto(LESSON);
    const steps = page.getByTestId('lesson-steps');
    // The title and the chapter move into the rail; the chapter strip and the old header are gone.
    await expect(steps.getByRole('heading', { name: 'Variables, types and numbers', level: 1 })).toBeVisible();
    await expect(page.getByTestId('chapter-strip')).toHaveCount(0);
    const lessons = page.getByTestId('chapter-lessons');
    await expect(lessons.getByRole('link', { name: /Variables, types and numbers/ })).toHaveAttribute('aria-current', 'page');
    await expect(lessons.getByRole('link', { name: /Strings and f-strings/ })).toContainText('next');

    // Only the warm-up is in the middle; the parts after it wait for it.
    await expect(page.getByTestId('focus-panel')).toHaveCount(1);
    await expect(page.getByTestId('step-guess')).toBeVisible();
    await expect(page.getByTestId('step-explain')).toHaveCount(0);
    await expect(page.getByTestId('gate')).toBeVisible();
    await expect(page.getByTestId('next-part')).toHaveCount(0);
    await expect(steps.getByRole('button', { name: /opens after the warm-up/ }).first()).toBeDisabled();

    // The next lesson is there from the start.
    const card = page.getByTestId('next-lesson-card');
    await expect(card).toContainText('Strings and f-strings');
    await expect(card).toContainText('Chapter 0, lesson 3');
    await expect(card).toHaveAttribute('href', '#/lesson?id=py-lesson-strings-intro');

    await steps.getByRole('button', { name: '10', exact: true }).click();
    await expect(page.getByTestId('gate')).toHaveCount(0);
    await page.getByTestId('next-part').click();
    await expect(page.getByTestId('step-explain')).toContainText('A name for a value');
    // Moving on before the part has been on screen for a moment does not count it as read.
    await page.keyboard.press('ArrowRight');
    await expect(page.getByTestId('step-explain')).toContainText('Types: what kind of value');
    await expect(page.getByTestId('parts-done')).toHaveText('1 of 10 parts read');
    await expect(page.getByTestId('parts-done')).toHaveText('2 of 10 parts read');
    await page.keyboard.press('ArrowLeft');
    await expect(page.getByTestId('step-explain')).toContainText('A name for a value');
    await page.screenshot({ path: shot('lesson-focus-21x9.png') });

    // The outline jumps; the last part ends the lesson with the next lesson as the main button.
    await steps.getByRole('navigation', { name: 'Lesson outline' }).getByRole('button', { name: 'Recap' }).click();
    await expect(page.getByTestId('lesson-end')).toContainText('End of the lesson');
    await expect(page.getByTestId('next-lesson-go')).toHaveText(/Next lesson: Strings and f-strings/);
    await page.getByTestId('lesson-end').getByRole('button', { name: 'Do the checks' }).click();
    await expect(page.getByRole('heading', { name: 'Checks', level: 3 })).toBeVisible();
    await expect(page.getByText("You've reached the end")).toBeVisible();
    await page.getByTestId('next-lesson-go').click();
    await expect(page).toHaveURL(/py-lesson-strings-intro/);
    await expect(page.getByTestId('lesson-steps').getByRole('heading', { name: 'Strings and f-strings', level: 1 })).toBeVisible();
  });
});

test.describe('16:10 MacBook', () => {
  test.use({ viewport: { width: 1440, height: 900 } });
  test('reads one part at a time too, inside the screen', async ({ page }) => {
    await page.goto(LESSON);
    await expect(page.getByTestId('focus-panel')).toHaveCount(1);
    const width = await page.evaluate(() => document.documentElement.scrollWidth);
    expect(width).toBeLessThanOrEqual(1440);
    await page.screenshot({ path: shot('lesson-focus-16x10.png') });
  });
});

test.describe('inline code on the Next button', () => {
  test.use({ viewport: { width: 1440, height: 900 } });
  for (const colorScheme of ['dark', 'light'] as const) {
    test(`is readable in ${colorScheme} mode`, async ({ page }) => {
      await page.emulateMedia({ colorScheme });
      await page.goto('/#/lesson?id=js-lesson-variables');
      const next = page.getByTestId('next-part');
      await next.click();
      await page.getByTestId('step-guess').getByRole('button', { name: '6', exact: true }).click();
      await page.getByRole('navigation', { name: 'Lesson outline' }).getByRole('button', { name: 'let can change' }).click();
      await expect(next).toHaveText("Next: const can't ▶");
      await expect(next.locator('code')).toHaveText('const');
      await next.scrollIntoViewIfNeeded();
      await page.screenshot({ path: shot(`lesson-next-code-${colorScheme}.png`) });
      expect(await lowContrast(page)).toEqual([]);
    });
  }
});

test.describe('narrow', () => {
  test.use({ viewport: { width: 1280, height: 900 } });
  test('below 1400px every part stays on one page', async ({ page }) => {
    await page.goto(LESSON);
    await expect(page.getByTestId('chapter-strip')).toBeVisible();
    await expect(page.getByTestId('focus-panel')).toHaveCount(0);
    await expect(page.getByTestId('step-explain').first()).toBeAttached();
  });
});
