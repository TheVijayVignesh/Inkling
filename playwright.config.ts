import { defineConfig, devices } from '@playwright/test';

// Chrome: set PW_CHROMIUM_PATH to use the installed Google Chrome (Playwright's own Chromium is not installed).
// Safari: the "webkit" project runs the same tests in Playwright's WebKit (`pnpm exec playwright install webkit`).
const executablePath = process.env.PW_CHROMIUM_PATH || undefined;

export default defineConfig({
  testDir: 'tests/e2e',
  use: { baseURL: 'http://localhost:4173' },
  projects: [
    { name: 'chromium', use: { browserName: 'chromium', launchOptions: { executablePath } } },
    { name: 'webkit', use: { ...devices['Desktop Safari'], viewport: { width: 1280, height: 800 } } },
  ],
  webServer: {
    command: 'pnpm build && pnpm preview --port 4173 --strictPort',
    url: 'http://localhost:4173',
    reuseExistingServer: !process.env.CI,
  },
});
