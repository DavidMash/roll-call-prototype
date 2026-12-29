const { chromium } = require('@playwright/test');
const { pathToFileURL } = require('node:url');
const assert = require('node:assert/strict');
(async () => {
  const browser = await chromium.launch();
  try {
    const p = await browser.newPage({ viewport: { width: 1190, height: 830 } });
    const issues = [];
    p.on('pageerror', (e) => issues.push(String(e)));
    p.on('request', (r) => {
      if (!r.url().startsWith('file:')) issues.push('network');
    });
    await p.goto(pathToFileURL('artifacts/phase-7f1/R5.html').href);
    assert.equal(await p.locator('details').count(), 16);
    assert(await p.locator('.log svg').isVisible());
    await p.screenshot({ path: 'artifacts/phase-7f1/workbook.png' });
    await p.check('#scale');
    assert(await p.locator('.linear svg').isVisible());
    await p.locator('summary').last().click();
    assert((await p.locator('details[open]').innerText()).includes('44979380864000'));
    assert.deepEqual(issues, []);
  } finally {
    await browser.close();
  }
})();
