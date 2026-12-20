import { chromium } from 'playwright';
import { mkdir } from 'node:fs/promises';
const dir = 'artifacts/phase-5b5b3b/recordings';
await mkdir(dir, { recursive: true });
const browser = await chromium.launch({ channel: 'chrome' });
try {
  for (const [name, query, width] of [
    ['flurry', 'build=cycle&q=2&flurry=1', 390],
    ['item', 'build=density&q=5', 1280],
    ['reroll', 'build=stand&q=1&steps=chance', 390],
    ['hunter', 'character=Hunter&zone=1&select=chance', 390],
    ['enemy', 'character=Enforcer&first=opponent&seed=lab86&zone=25', 1280],
  ]) {
    if (process.env.ONLY && !process.env.ONLY.includes(name)) continue;
    const viewport = { width, height: width === 390 ? 844 : 800 };
    const ctx = await browser.newContext({ viewport, recordVideo: { dir, size: viewport } });
    const p = await ctx.newPage();
    p.on('pageerror', console.error);
    p.on('console', (msg) => {
      if (msg.text().startsWith('flight')) console.log(name, msg.text());
    });
    await p.addInitScript(() => {
      new MutationObserver((list) => {
        for (const change of list)
          for (const el of change.addedNodes)
            if (el.className === 'ap-flight') {
              const anim = el.getAnimations()[0];
              console.log(
                'flight',
                JSON.stringify(el.dataset),
                el.style.left,
                el.style.top,
                anim?.effect.getKeyframes().at(-1).transform,
              );
            }
      }).observe(document.body ?? document, { subtree: true, childList: true });
    });
    const video = p.video();
    try {
      await p.goto((process.env.REVIEW_URL ?? 'http://127.0.0.1:4008') + '/battle-preview?' + query);
      const click = (selector) => p.locator(selector).first().click();
      const ready = () => p.waitForSelector('.duel[aria-busy=false][data-view=human]');
      await p.waitForSelector('.duel');
      await p.waitForTimeout(850);
      if (name === 'flurry') {
        for (let i = 0; i < 2; i++) {
          await ready();
          await click('.human [data-testid=scorecard-row-chance]');
          await click('.human .play-action');
          await ready();
        }
      } else if (name === 'item') {
        await click('[data-testid=header-item-inventory] button:visible');
        await p.getByRole('button', { name: /^Cherry Bomb/ }).click();
        await ready();
      } else if (name === 'reroll') {
        await click('.human button[aria-label^="Die 1,"]');
        await click('.human .reroll-action');
        await ready();
      } else if (name === 'hunter') {
        await click('.human .play-action');
        await p.waitForSelector(
          '.duel[data-view=opponent] .ap-flight, body > .ap-flight[data-side=opponent][data-kind=PLAY]',
        );
        await p.waitForTimeout(4500);
      } else {
        await p.waitForSelector('body > .ap-flight[data-side=opponent][data-kind=PLAY]');
        await p.waitForTimeout(2600);
      }
      await p.waitForTimeout(700);
    } finally {
      await ctx.close();
      await video.saveAs(dir + '/energy-' + name + '.webm');
    }
  }
} finally {
  await browser.close();
}
