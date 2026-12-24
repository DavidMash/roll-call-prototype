import {defineConfig} from '@playwright/test';
import local from '../../../playwright.worker.config';
process.env.OPTIMIZED_CAMPAIGN='1';
export default defineConfig({
  testDir:'../../..', testMatch:['**/phase-6h1/candidate.spec.ts','**/tests/readiness.spec.ts'],
  grep:/candidate |fresh clock-22 through Guardian/, workers:1, timeout:50000,
  reporter:'list', use:{baseURL:'http://127.0.0.1:8787',channel:'chrome',screenshot:'only-on-failure'},
  webServer:{...local.webServer!,cwd:process.cwd()},
});
