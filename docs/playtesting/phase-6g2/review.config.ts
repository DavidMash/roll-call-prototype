import { defineConfig } from '@playwright/test';
export default defineConfig({
  testDir: '.',
  reporter: 'list',
  workers: 1,
  timeout: 260000,
  use: {
    baseURL: 'http://127.0.0.1:5174',
    channel: 'chrome',
    actionTimeout: 6000,
    video: 'on',
    trace: 'off',
    screenshot: 'only-on-failure',
  },
});
