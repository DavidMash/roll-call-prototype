// Sample actual compositor callbacks on the same two mounted Rive trays.
import { chromium } from 'playwright';
const browser = await chromium.launch({ channel: 'chrome' });
try {
  const p = await browser.newPage({
    viewport: { width: 390, height: 844 },
    baseURL: process.env.REVIEW_URL || 'http://127.0.0.1:4008',
  });
  await p.goto('/battle-preview?character=Hunter&build=density&select=chance');
  await p.waitForFunction(
    () =>
      document.querySelectorAll('[data-rive-surface-ready=true][data-rive-initialized=true]').length === 11,
  );
  const session = await p.context().newCDPSession(p);
  const heap = async () => {
    await session.send('HeapProfiler.collectGarbage');
    return (await session.send('Runtime.getHeapUsage')).usedSize;
  };
  const before = await heap();
  await p.evaluate(() => {
    const stage = document.querySelector('.duel');
    let last = 0;
    const samples = (window.delays = []);
    function tick(time) {
      if (stage.dataset.moving === 'true') {
        if (last) samples.push(time - last);
        last = time;
      } else last = 0;
      requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  });
  for (let i = 0; i < 50; i++) {
    const side = i % 2 ? 'human' : 'opponent';
    await p.locator('.duel-names .' + side).click();
    await p.waitForFunction(
      (side) => document.querySelector('.duel[data-moving=false]')?.dataset.view === side,
      side,
    );
  }
  const after = await heap();
  const frames = await p.evaluate(() => window.delays);
  frames.sort((a, b) => a - b);
  console.log({
    before,
    after,
    count: frames.length,
    median: frames[Math.floor(frames.length * 0.5)],
    p95: frames[Math.floor(frames.length * 0.95)],
    max: frames.at(-1),
  });
} finally {
  await browser.close();
}
