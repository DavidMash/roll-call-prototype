import { chromium } from 'playwright';
import assert from 'node:assert/strict';

// Isolated browser profile. Each seek uses the normal persisted command path.
const browser = await chromium.launch({ channel: 'chrome' });
try {
  const page = await browser.newPage();
  page.setDefaultTimeout(15000);
  page.on('pageerror', error => console.warn(error.message));
  for (const name of ['preEscape', 'hostile', 'interception', 'trialRetry', 'review', 'partial']) {
    await page.goto((process.env.REVIEW_URL ?? 'http://127.0.0.1:4008') +
      '/battle-integration?case=' + name + '&seek&speed=Instant');
    const step = page.getByTestId('route-step');
    await step.waitFor();
    const read = async () => {
      await page.locator('summary[aria-label="Battle save diagnostics"]').click();
      await page.getByText('Inspect replay', { exact: true }).click();
      const result = page.locator('details > div').filter({ hasText: '"writeMs"' });
      return JSON.parse(await result.innerText());
    };
    const first = await read();
    await page.reload();
    await step.waitFor();
    const again = await read();
    for (const k of ['ordinal', 'phase', 'receipts', 'last']) assert.deepEqual(first[k], again[k]);
    console.log(name, first.ordinal, first.bytes, first.writeMs, first.exportMs, again.replayMs);
  }
} finally {
  await browser.close();
}

