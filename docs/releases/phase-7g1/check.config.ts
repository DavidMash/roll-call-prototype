import { defineConfig } from '@playwright/test';
export default defineConfig({
  testDir: '.', testMatch: 'candidate.spec.ts', workers: 1, timeout: 60000,
  reporter: 'list', expect: { timeout: 11000 },
  use: { baseURL:'http://127.0.0.1:5174', channel:'chrome', viewport:{width:390,height:844}, screenshot:'only-on-failure' },
});
