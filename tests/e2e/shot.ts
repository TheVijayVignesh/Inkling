import { test } from '@playwright/test';

/** Screenshot path: the Chrome run writes the reviewed screenshots in docs/; the Safari (WebKit) run keeps its own. */
export const shot = (name: string) =>
  test.info().project.name === 'chromium' ? `test-results/screenshots-${test.info().project.name}/${name}` : `test-results/screenshots-${test.info().project.name}/${name}`;
