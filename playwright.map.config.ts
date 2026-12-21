import { defineConfig } from '@playwright/test';

// Checks the new home map on its dev-only preview route (#/dev/map), which production builds leave out, so this
// suite runs against the Vite dev server instead of a build. `pnpm e2e:map`. Port 4185; never 5173, 5180-5182 or 8787.
export default defineConfig({
  testDir: 'tests/map',
  timeout: 120_000,
  use: { baseURL: 'http://127.0.0.1:4185', browserName: 'chromium', launchOptions: { executablePath: process.env.PW_CHROMIUM_PATH || undefined } },
  webServer: {
    command: 'node node_modules/vite/bin/vite.js --port 4185 --strictPort --host 127.0.0.1',
    url: 'http://127.0.0.1:4185',
    // No grading proxy is needed; point /api at a closed port so nothing reaches a real one.
    env: { INKLING_PROXY_URL: 'http://127.0.0.1:9' },
    reuseExistingServer: false,
  },
});
