import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './tests-worker',
  fullyParallel: false,
  workers: 1,
  timeout: 90_000,
  expect: { timeout: 15_000 },
  reporter: 'line',
  use: {
    baseURL: 'http://127.0.0.1:8787',
    trace: 'retain-on-failure',
    ...devices['Desktop Chrome'],
  },
  webServer: {
    command: 'npm run worker:test:serve',
    url: 'http://127.0.0.1:8787/api/account/session',
    reuseExistingServer: false,
    timeout: 120_000,
    stdout: 'pipe',
    stderr: 'pipe',
    env: {
      ROLL_CALL_BETTER_AUTH_SECRET: 'local-worker-test-secret-which-is-at-least-thirty-two-characters',
      ROLL_CALL_GOOGLE_CLIENT_SECRET: 'local-worker-google-secret',
    },
  },
});
