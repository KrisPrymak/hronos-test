import { defineConfig, devices } from '@playwright/test';

import { testData } from './fixtures/test-data';

const baseURL = testData.uiBaseUrl;
const adaptiveTests = '**/adaptive.spec.ts';
const mobileProjects = [
  { name: 'android-phone', device: 'Pixel 7' },
  { name: 'ios-phone', device: 'iPhone 13 Mini' },
  { name: 'android-tablet', device: 'Galaxy Tab S9' },
  { name: 'ios-tablet', device: 'iPad Mini' },
].map(({ name, device }) => {
  const descriptor = devices[device];
  return {
    name,
    testMatch: adaptiveTests,
    use: {
      ...descriptor,
      channel: descriptor.defaultBrowserType === 'chromium' ? process.env.PLAYWRIGHT_CHANNEL : undefined,
    },
  };
});

export default defineConfig({
  testDir: './tests/ui',
  timeout: 60_000,
  expect: { timeout: 10_000 },
  fullyParallel: true,
  retries: process.env.CI ? 2 : 0,
  reporter: [
    ['list'],
    ['html', { outputFolder: 'playwright-report', open: 'never' }],
    ['allure-playwright', { outputFolder: 'allure-results' }]
  ],
  use: {
    baseURL,
    actionTimeout: 10_000,
    navigationTimeout: 15_000,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    video: process.env.HRONOS_UI_COVERAGE_DIR ? 'off' : 'retain-on-failure'
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'], channel: process.env.PLAYWRIGHT_CHANNEL }
    },
    ...mobileProjects
  ]
});

