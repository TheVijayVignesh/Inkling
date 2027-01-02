import { defineConfig, devices } from '@playwright/test';

// Chrome: set PW_CHROMIUM_PATH to use the installed Google Chrome (Playwright's own Chromium is not installed).
// Safari: the "webkit" projects run the same tests in Playwright's WebKit (`pnpm exec playwright install webkit`).
const executablePath = process.env.PW_CHROMIUM_PATH || undefined;

// Two apps, each with its own grading proxy:
// - engine suite (every spec except curriculum*.spec.ts): the stable test-fixture content (tests/fixtures/content),
//   app on 4173, proxy on 8788;
// - curriculum suite (curriculum*.spec.ts): the real curriculum the app ships (public/content), app on 4174, proxy
//   on 8789.
// Both proxies talk to one mock provider (8790). They never read proxy/.env, so no real key is loaded or sent
// anywhere; fake keys make every provider "configured". Never 8797 (the dev proxy), 8787 (taken by another project on this machine) or 5173.
const proxyEnv = (port: string, contentDir: string) => ({
  INKLING_PROXY_CONFIG: 'tests/e2e/proxy.config.json',
  INKLING_PROXY_PORT: port,
  INKLING_PROXY_DATA: `test-results/proxy-data-${port}`,
  INKLING_PROGRESS_DB: `test-results/progress-${port}.sqlite`,
  INKLING_PROGRESS_TEST_RESET: '1', // enables DELETE /api/progress, which tests/e2e/progress-backup.spec.ts uses
  INKLING_PROXY_ENV_FILE: 'none',
  INKLING_CONTENT_DIR: contentDir,
  GROQ_API_KEY: 'e2e',
  NVIDIA_API_KEY: 'e2e',
  GEMINI_API_KEY: 'e2e',
  OPENROUTER_API_KEY: 'e2e',
});
const chromium = { browserName: 'chromium' as const, launchOptions: { executablePath } };
const webkit = { ...devices['Desktop Safari'], viewport: { width: 1280, height: 800 } };
const CURRICULUM = /(curriculum.*|repo-consoles)\.spec\.ts/;

export default defineConfig({
  testDir: 'tests/e2e',
  retries: process.env.CI ? 2 : 0,
  reporter: process.env.CI ? 'list' : undefined,
  use: {
    screenshot: 'only-on-failure',
    trace: process.env.CI ? { mode: 'retain-on-failure', screenshots: false, snapshots: false } : 'off',
  },
  projects: [
    { name: 'chromium', testIgnore: CURRICULUM, use: { ...chromium, baseURL: 'http://localhost:4173' } },
    { name: 'webkit', testIgnore: CURRICULUM, use: { ...webkit, baseURL: 'http://localhost:4173' } },
    { name: 'curriculum-chromium', testMatch: CURRICULUM, use: { ...chromium, baseURL: 'http://localhost:4174' } },
    { name: 'curriculum-webkit', testMatch: CURRICULUM, use: { ...webkit, baseURL: 'http://localhost:4174' } },
  ],
  webServer: [
    { command: 'node tests/e2e/mock-provider.mjs', url: 'http://127.0.0.1:8790/health', reuseExistingServer: false },
    {
      command: 'rm -rf test-results/proxy-data-8788 test-results/progress-8788.sqlite* && node proxy/server.ts',
      url: 'http://127.0.0.1:8788/api/health',
      env: proxyEnv('8788', 'tests/fixtures/content'),
      reuseExistingServer: false,
    },
    {
      command: 'rm -rf test-results/proxy-data-8789 test-results/progress-8789.sqlite* && node proxy/server.ts',
      url: 'http://127.0.0.1:8789/api/health',
      env: proxyEnv('8789', 'public/content'),
      reuseExistingServer: false,
    },
    {
      command: 'node scripts/e2e-fixture-public.mjs && pnpm build && pnpm preview --port 4173 --strictPort --outDir dist-fixtures',
      url: 'http://localhost:4173',
      env: { VITE_INKLING_TEST: '1', INKLING_PROXY_URL: 'http://127.0.0.1:8788', INKLING_PUBLIC_DIR: '.e2e-fixture-public', INKLING_OUT_DIR: 'dist-fixtures' },
      reuseExistingServer: !process.env.CI,
    },
    {
      command: 'pnpm build && pnpm preview --port 4174 --strictPort',
      url: 'http://localhost:4174',
      env: { VITE_INKLING_TEST: '1', INKLING_PROXY_URL: 'http://127.0.0.1:8789' },
      reuseExistingServer: !process.env.CI,
      timeout: 180_000,
    },
  ],
});
