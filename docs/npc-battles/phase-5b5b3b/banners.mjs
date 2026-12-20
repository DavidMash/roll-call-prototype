import { chromium } from 'playwright';
import { mkdir } from 'node:fs/promises';
const root = 'artifacts/phase-5b5b3b/';
await mkdir(root + 'recordings', { recursive: true });
const browser = await chromium.launch({ channel: 'chrome' });
try {
  for (const speed of ['Standard', 'Accelerated']) {
    const viewport = { width: 390, height: 844 };
    const c = await browser.newContext({
      baseURL: process.env.REVIEW_URL || 'http://127.0.0.1:4008',
      viewport,
      recordVideo: speed === 'Standard' ? { dir: root + 'recordings', size: viewport } : undefined,
    });
    const p = await c.newPage();
    await p.addInitScript(() => {
      let start, reaction;
      new MutationObserver(() => {
        const band = document.querySelector('.turn-band');
        if (band) {
          start ??= performance.now();
          if (band.dataset.mood === 'stressed') reaction ??= performance.now();
        } else if (start && !window.timing)
          window.timing = [
            Math.round(performance.now() - start),
            reaction ? Math.round(reaction - start) : null,
          ];
      }).observe(document, {
        childList: true,
        subtree: true,
        attributes: true,
        attributeFilter: ['data-mood'],
      });
    });
    for (const [character, query] of [
      ['Wanderer', 'human'],
      ['Police', 'opponent'],
      ['Hunter', 'human&stand'],
      ['Enforcer', 'opponent&stand'],
      ['Wanderer', 'opponent&expression=engaged'],
      ['Wanderer', 'opponent&expression=confident'],
    ]) {
      await p.goto('/battle-preview?clean&character=' + character + '&speed=' + speed + '&banner=' + query);
      await p.waitForFunction(() => window.timing);
      console.log(character, query, speed, await p.evaluate(() => window.timing));
    }
    await c.close();
    if (p.video()) await p.video().saveAs(root + 'recordings/announcements.webm');
  }
} finally {
  await browser.close();
}
