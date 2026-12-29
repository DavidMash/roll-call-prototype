// Run after building the archive to test the offline entry point.
const { chromium } = require('@playwright/test');
const assert = require('node:assert/strict');
const { pathToFileURL } = require('node:url');
(async () => {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage();
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    page.on('requestfailed', request => errors.push(request.url()));
    await page.goto(pathToFileURL('artifacts/phase-7f4d/index.html').href);
    const count = await page.locator('#pair option').count();
    assert.ok(count >= 20);
    for (let i=0; i<count; i++) {
      await page.selectOption('#pair',String(i));
      await page.selectOption('#zoom',i%2?'4':'8');
      const sizes = await page.locator('figure img').evaluateAll(async images => {
        await Promise.all(images.map(img => img.decode()));
        return images.map(img => img.width / img.naturalWidth);
      });
      assert.deepEqual(sizes,i%2?[4,4]:[8,8]);
    }
    await page.selectOption('#take','dealer');
    await page.waitForFunction(()=>document.querySelector('video').duration > 1);
    assert.deepEqual(errors,[]);
    console.log(count,'offline comparisons and WebM selection verified');
  } finally {
    await browser.close();
  }
})().catch(e=>{console.error(e);process.exitCode=1});
