import { defineConfig } from '@playwright/test';
export default defineConfig({
  testDir: '.',
  workers: 1,
  timeout: 45000,
  use: {
    baseURL: 'http://127.0.0.1:5174',
    channel: 'chrome',
    actionTimeout: 6000,
    trace: 'off',
    screenshot: 'only-on-failure',
  },
});
