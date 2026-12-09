import { defineConfig, devices } from '@playwright/test'

const isCI = !!process.env.CI

export default defineConfig({
  testDir: './tests/e2e',
  fullyParallel: true,
  forbidOnly: isCI,
  retries: isCI ? 1 : 0,
  // In CI, also write an HTML report that the workflow uploads when a test fails
  reporter: isCI ? [['github'], ['html', { open: 'never' }]] : 'list',
  // The dev server compiles each page on first visit, which can take a few seconds
  expect: { timeout: 15_000 },
  use: {
    baseURL: 'http://localhost:3000',
    trace: 'on-first-retry',
    // A timezone west of UTC, where date bugs show up
    timezoneId: 'America/Port-au-Prince',
  },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
  ],
  webServer: {
    // CI builds first and tests the production server; locally the dev server is reused
    command: isCI ? 'npm run start' : 'npm run dev',
    url: 'http://localhost:3000',
    reuseExistingServer: !isCI,
    timeout: 120_000,
  },
})
