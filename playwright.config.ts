import { defineConfig, devices } from '@playwright/test';

// Chrome: set PW_CHROMIUM_PATH to use the installed Google Chrome (Playwright's own Chromium is not installed).
// Safari: the "webkit" project runs the same tests in Playwright's WebKit (`pnpm exec playwright install webkit`).
const executablePath = process.env.PW_CHROMIUM_PATH || undefined;

// Grading: the real proxy (on 8788, never the user's 8787) talks to a mock provider (8790). It never reads proxy/.env,
// so no real key is loaded or sent anywhere; fake keys make every provider "configured".
const PROXY_ENV = {
  INKLING_PROXY_CONFIG: 'tests/e2e/proxy.config.json',
  INKLING_PROXY_PORT: '8788',
  INKLING_PROXY_DATA: 'test-results/proxy-data',
  INKLING_PROXY_ENV_FILE: 'none',
  GROQ_API_KEY: 'e2e',
  NVIDIA_API_KEY: 'e2e',
  GEMINI_API_KEY: 'e2e',
  OPENROUTER_API_KEY: 'e2e',
};

export default defineConfig({
  testDir: 'tests/e2e',
  use: { baseURL: 'http://localhost:4173' },
  projects: [
    { name: 'chromium', use: { browserName: 'chromium', launchOptions: { executablePath } } },
    { name: 'webkit', use: { ...devices['Desktop Safari'], viewport: { width: 1280, height: 800 } } },
  ],
  webServer: [
    { command: 'node tests/e2e/mock-provider.mjs', url: 'http://127.0.0.1:8790/health', reuseExistingServer: false },
    {
      command: 'rm -rf test-results/proxy-data && node proxy/server.ts',
      url: 'http://127.0.0.1:8788/api/health',
      env: PROXY_ENV,
      reuseExistingServer: false,
    },
    {
      command: 'pnpm build && pnpm preview --port 4173 --strictPort',
      url: 'http://localhost:4173',
      env: { INKLING_PROXY_URL: 'http://127.0.0.1:8788' },
      reuseExistingServer: !process.env.CI,
    },
  ],
});
