import { defineConfig } from '@playwright/test';
import worker from './playwright.worker.config';

const live = process.env.ROLL_CALL_LIVE_GUEST === '1';
process.env.OPTIMIZED_CAMPAIGN = '1';

// Only the isolated, signed-out UI journey is safe to run on the public origin.
export default defineConfig({
  testDir: './tests',
  testMatch: 'readiness.spec.ts',
  grep: /fresh clock-22 through Guardian/,
  workers: 1,
  reporter: 'list',
  use: {
    channel: 'chrome',
    baseURL: live ? 'https://rollcallinferno.com' : worker.use!.baseURL,
    trace: 'off',
    screenshot: 'only-on-failure',
  },
  webServer: live ? undefined : worker.webServer,
});
