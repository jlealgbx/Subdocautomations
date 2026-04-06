import { defineConfig, devices } from '@playwright/test';
import dotenv from 'dotenv';
import path from 'path';

// Load environment variables
dotenv.config({ path: path.resolve(__dirname, '.env') });

export default defineConfig({
  testDir: './tests',

  /* Maximum time one test can run */
  timeout: 120_000, // 2 minutes - SmartIQ forms can be slow

  /* Expect timeout for assertions */
  expect: {
    timeout: 10_000,
  },

  /* Run tests sequentially by default since access codes may be shared */
  fullyParallel: false,

  /* Fail the build on CI if you accidentally left test.only in the source code */
  forbidOnly: !!process.env.CI,

  /* Retry failed tests - SmartIQ can be flaky */
  retries: process.env.CI ? 2 : 0,

  /* Single worker by default - SmartIQ forms are stateful */
  workers: 1,

  /* Reporter configuration */
  reporter: [
    ['html', { open: 'never' }],
    ['list'],
    ...(process.env.CI ? [['junit', { outputFile: 'test-results/results.xml' }] as const] : []),
  ],

  /* Shared settings for all projects */
  use: {
    /* Base URL for the SmartIQ instance */
    baseURL: process.env.BASE_URL || 'https://na2-sandbox-gbx.intelledox.com',

    /* Collect trace on first retry */
    trace: 'on-first-retry',

    /* Screenshot on failure */
    screenshot: 'only-on-failure',

    /* Video on first retry */
    video: 'on-first-retry',

    /* Navigation timeout */
    navigationTimeout: parseInt(process.env.NAVIGATION_TIMEOUT || '60000'),

    /* Action timeout */
    actionTimeout: parseInt(process.env.DEFAULT_TIMEOUT || '30000'),
  },

  /* Configure projects for different browsers */
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
    {
      name: 'firefox',
      use: { ...devices['Desktop Firefox'] },
    },
    /* Uncomment for Safari testing
    {
      name: 'webkit',
      use: { ...devices['Desktop Safari'] },
    },
    */
  ],
});
