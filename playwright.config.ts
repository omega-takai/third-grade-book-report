import { defineConfig, devices } from '@playwright/test';

const LOCAL_HOST = '127.0.0.1';
const KIDS_PORT = 44321;
const PARENTS_PORT = 44322;

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  retries: process.env.CI ? 2 : 1,
  reporter: 'list',
  use: {
    trace: 'on-first-retry',
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
    {
      name: 'mobile-chrome',
      use: {
        ...devices['Desktop Chrome'],
        viewport: { width: 375, height: 812 },
        hasTouch: true,
        isMobile: true,
      },
    },
  ],
  webServer: [
    {
      command: `pnpm --filter @bookreport/kids exec astro preview --host ${LOCAL_HOST} --port ${KIDS_PORT} --ignore-lock`,
      port: KIDS_PORT,
      reuseExistingServer: !process.env.CI,
      timeout: 30_000,
    },
    {
      command: `pnpm --filter @bookreport/parents exec astro preview --host ${LOCAL_HOST} --port ${PARENTS_PORT} --ignore-lock`,
      port: PARENTS_PORT,
      reuseExistingServer: !process.env.CI,
      timeout: 30_000,
    },
  ],
});
