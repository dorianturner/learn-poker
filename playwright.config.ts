import { defineConfig, devices } from '@playwright/test';

// prod: `next start` (service worker, real build) on 3200.
// dev: `next dev` on 3201, for the dev-only sign-in used by the account tests.
// WebKit needs system libraries: `sudo npx playwright install-deps webkit`, then E2E_WEBKIT=1.
const desk = { viewport: { width: 1440, height: 900 } };
const phone = { viewport: { width: 375, height: 812 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 };

export default defineConfig({
  testDir: 'tests/e2e',
  timeout: 60_000,
  fullyParallel: false,
  workers: 2,
  reporter: [['list']],
  use: { trace: 'retain-on-failure' },
  projects: [
    { name: 'desk', testIgnore: /account\.spec/, use: { ...devices['Desktop Chrome'], ...desk, baseURL: 'http://localhost:3200' } },
    { name: 'phone', testIgnore: /account\.spec/, use: { ...devices['Desktop Chrome'], ...phone, baseURL: 'http://localhost:3200' } },
    ...(process.env.E2E_WEBKIT
      ? [{ name: 'iphone', testIgnore: /account\.spec/, use: { ...devices['iPhone SE'], baseURL: 'http://localhost:3200' } }]
      : []),
    { name: 'account', testMatch: /account\.spec/, use: { ...devices['Desktop Chrome'], ...desk, baseURL: 'http://localhost:3201' } },
  ],
  webServer: [
    { command: 'npx next start -p 3200', url: 'http://localhost:3200', reuseExistingServer: true, timeout: 60_000 },
    {
      command: 'npx next dev -p 3201',
      url: 'http://localhost:3201',
      reuseExistingServer: true,
      timeout: 120_000,
      env: { AUTH_DEV_LOGIN: '1', NEXT_PUBLIC_DEV_LOGIN: '1', DATABASE_URL: 'pglite:.pglite-e2e' },
    },
  ],
});
