import { defineConfig } from '@playwright/test';
export default defineConfig({
  testDir: '../../../artifacts/phase-6e3/probes',
  workers: 1,
  timeout: 65000,
  use: {
    baseURL: 'http://127.0.0.1:5174',
    channel: 'chrome',
    viewport: { width: 390, height: 844 },
    actionTimeout: 5000,
    screenshot: 'only-on-failure',
    trace: 'off',
  },
});
