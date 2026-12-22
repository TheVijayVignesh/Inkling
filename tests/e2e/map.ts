import { expect, type Page } from '@playwright/test';

/**
 * Opens a track from the home map the way a hurried learner does: click its island, then skip the way in (any key
 * skips the door, as for every user) instead of waiting the 3.4 s it takes. Specs about something else use this;
 * world-map.spec.ts plays the whole way in, the skip and the reduced-motion jump on their own.
 * Pass `key` to press Enter on the focused island instead of clicking it.
 */
export async function openIsland(page: Page, id: string, how: 'click' | 'key' = 'click') {
  const island = page.getByTestId(`island-${id}`);
  if (how === 'key') {
    await island.focus();
    await page.keyboard.press('Enter');
  } else await island.click();
  const door = page.getByTestId('door-layer');
  await expect(async () => {
    // The door listens for the skip a moment after it appears; until then the key does nothing, so try again.
    if (await door.count()) await page.keyboard.press('Shift');
    await expect(page).toHaveURL(new RegExp(`#/track\\?track=${id}$`), { timeout: 250 });
  }).toPass({ timeout: 10_000 });
  await expect(door).toHaveCount(0);
}
