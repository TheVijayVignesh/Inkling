import { expect, test, type Page } from '@playwright/test';

// Inky's tour (src/lib/tour): started from the card under the home map or from a page's Tutorial button, it walks
// from stop to stop and from page to page above the router, and closing it returns the learner to where they started.

const ready = (page: Page) => expect(page.getByTestId('tour')).toHaveAttribute('data-state', 'ready', { timeout: 10_000 });

test('the tour starts from the home card, crosses to another page, and Esc returns to the start page with the chapter ticked', async ({ page }) => {
  await page.goto('/#/');
  await expect(page.getByTestId('about')).toBeVisible();
  await page.getByTestId('tour-start').click();
  const tour = page.getByTestId('tour');
  await expect(tour).toHaveAttribute('data-chapter', 'map');
  await ready(page);
  await expect(page.getByTestId('tour-say')).toContainText("I'm Inky");
  await expect(page.getByTestId('tour-next')).toBeFocused();
  // The map chapter, stop by stop; its last Next opens the next chapter on the island's own page.
  for (let i = 1; i < 5; i++) {
    await page.getByTestId('tour-next').click();
    await expect(tour).toHaveAttribute('data-step', String(i));
    await ready(page);
  }
  await page.getByTestId('tour-next').click();
  await expect(tour).toHaveAttribute('data-chapter', 'island');
  await expect(page).toHaveURL(/#\/track\?track=\w+$/);
  await ready(page);
  await expect(page.getByTestId('tour-say')).toContainText("island's home page");

  await page.keyboard.press('Escape');
  await expect(tour).toHaveCount(0);
  await expect(page).toHaveURL(/#\/$/);
  await expect(page.getByTestId('tour-chapter-map')).toHaveAttribute('data-watched', 'true');
  await page.reload();
  await expect(page.getByTestId('tour-chapter-map')).toHaveAttribute('data-watched', 'true');
  await expect(page.getByTestId('tour-chapter-island')).toHaveAttribute('data-watched', 'false');
});

test('a Tutorial button starts the chapter about its page, also under reduced motion, and Close stays on that page', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/#/track?track=js');
  await page.getByTestId('tour-button').click();
  const tour = page.getByTestId('tour');
  await expect(tour).toHaveAttribute('data-chapter', 'island');
  await ready(page);
  await page.keyboard.press('ArrowRight');
  await expect(tour).toHaveAttribute('data-step', '1');
  await ready(page);
  await page.getByTestId('tour-close').click();
  await expect(tour).toHaveCount(0);
  await expect(page).toHaveURL(/#\/track\?track=js$/);
});

test('after the bosses the tour offers the optional extras: Finish ends it, Show me the extras goes on', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/#/');
  await expect(page.getByTestId('tour-chapter-wardrobe')).toContainText('optional');
  await page.getByTestId('tour-chapter-bosses').click();
  const tour = page.getByTestId('tour');
  await expect(tour).toHaveAttribute('data-chapter', 'bosses');
  const next = page.getByTestId('tour-next');
  // To the end of the chapter; its last Next brings the offer, not the next chapter.
  for (let i = 0; i < 8 && (await tour.getAttribute('data-offering')) !== 'true'; i++) {
    await expect(tour).toHaveAttribute('data-state', 'ready');
    await next.click();
    await page.waitForTimeout(150);
  }
  await expect(tour).toHaveAttribute('data-offering', 'true');
  await expect(tour).toHaveAttribute('data-chapter', 'bosses');
  await expect(page.getByTestId('tour-say')).toContainText('Two extras');
  await expect(next).toHaveText('Finish');
  await expect(tour).toHaveAttribute('data-state', 'ready');
  await page.getByTestId('tour-extras').click();
  await expect(tour).toHaveAttribute('data-chapter', 'wardrobe');
  await expect(tour).toHaveAttribute('data-offering', 'false');
  await page.keyboard.press('Escape');
  await expect(tour).toHaveCount(0);
  await expect(page).toHaveURL(/#\/$/);
});
