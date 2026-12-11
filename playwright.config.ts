import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './tests/e2e',
  outputDir: './test-results/playwright',
  fullyParallel: true,
  retries: process.env.CI ? 1 : 0,
  reporter: 'list',
  use: {
    baseURL: 'http://localhost:8787',
    trace: 'off',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: {
    // Build pratinjau lokal (noindex) lalu sajikan aset saja; lihat tests/e2e/wrangler.e2e.jsonc.
    command: 'SITE_URL=http://localhost:8787 npx astro build && npx wrangler dev --port 8787 --config tests/e2e/wrangler.e2e.jsonc',
    url: 'http://localhost:8787',
    reuseExistingServer: true,
    timeout: 300000,
  },
});
