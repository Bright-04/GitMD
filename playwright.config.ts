import { defineConfig } from '@playwright/test';

const PORT = 8790;

export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: `http://localhost:${PORT}`,
    trace: 'retain-on-failure',
    contextOptions: { reducedMotion: 'reduce' },
  },
  projects: [
    { name: 'chromium', use: { browserName: 'chromium' } },
    { name: 'firefox', use: { browserName: 'firefox' } },
  ],
  // Cloudflare's own server, so the tests run under the security headers of the real site.
  webServer: {
    command: `npm run build && npx wrangler pages dev --port ${PORT}`,
    url: `http://localhost:${PORT}`,
    timeout: 90_000,
    reuseExistingServer: false,
  },
});
