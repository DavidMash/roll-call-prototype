// Review captures only. Short holds let the viewer read dialogue in the recordings.
import { chromium, expect } from '@playwright/test';
import { mkdir } from 'node:fs/promises';
const dir = 'artifacts/phase-5b5b3';
const browser = await chromium.launch({ channel: 'chrome' });
const baseURL = process.env.REVIEW_URL || 'http://127.0.0.1:4008';
const shots = dir + '/screenshots/',
  clips = dir + '/recordings/';
await mkdir(shots, { recursive: true });
await mkdir(clips, { recursive: true });
async function record(name, query, script, viewport = { width: 390, height: 844 }) {
  const c = await browser.newContext({ baseURL, viewport, recordVideo: { dir: clips, size: viewport } });
  const p = await c.newPage();
  try {
    await p.goto('/battle-preview?clean&' + query);
    await script(p);
  } finally {
    await c.close();
    await p.video().saveAs(clips + name + '.webm');
  }
}
try {
  for (const reduced of [false, true]) {
    await record(
      reduced ? 'reduced' : 'entry',
      'character=Enforcer&intro=1&seed=lab86&level=10&build=density' + (reduced ? '&reduced' : ''),
      async (p) => {
        await p.locator('.battle-greeting').waitFor();
        await p.waitForTimeout(1650);
        await p.screenshot({ path: shots + 'introduction.png' });
        await p.keyboard.press('Enter');
        if (!reduced) {
          await p.locator('[data-stage=hold]').waitFor();
          await p.screenshot({ path: shots + 'bootleg.png' });
        }
        await p.locator('.turn-band').waitFor();
        await p.waitForTimeout(200);
        await p.screenshot({ path: shots + 'your-turn.png' });
        await expect(p.locator('.duel')).toHaveAttribute('aria-busy', 'false');
        await p.waitForTimeout(700);
      },
    );
  }
  for (const [name, query] of [
    ['police-group', 'Police'],
    ['enforcer-delay', 'Enforcer'],
    ['enforcer-immediate', 'Enforcer&immediate'],
  ]) {
    await record(name, 'character=' + query + '&zone=1&select=chance', async (p) => {
      await p.locator('.pressure-projection').waitFor();
      await p.waitForTimeout(850);
      await p.locator('.human .go').click();
      await p.locator('.turn-band[data-mood=stressed]').waitFor();
      await p.waitForTimeout(190);
      await p.screenshot({ path: shots + name + '.png' });
      await p.waitForTimeout(1100);
    });
  }
  const page = await browser.newPage({ baseURL, viewport: { width: 390, height: 844 } });
  const rows = [];
  for (const character of ['Wanderer', 'Police', 'Hunter', 'Enforcer']) {
    for (const mood of ['neutral', 'engaged', 'confident', 'stressed']) {
      await page.goto(
        '/battle-preview?clean&freeze&banner=opponent&character=' +
          character +
          '&expression=' +
          mood +
          (mood === 'stressed' ? '&stand&immediate' : ''),
      );
      const band = page.locator('.turn-band');
      await expect(band).toHaveAttribute('data-mood', mood);
      await page.waitForTimeout(420);
      const buffer = await band.screenshot({ path: shots + character + '-' + mood + '.png' });
      rows.push('<img width="350" src="data:image/png;base64,' + buffer.toString('base64') + '">');
    }
  }
  const sheet = await browser.newPage({ viewport: { width: 1440, height: 800 } });
  await sheet.setContent(
    '<body style="margin:0;background:#101316;color:white;display:grid;grid-template-columns:repeat(4,1fr);gap:6px;text-align:center;font:700 18px system-ui;align-items:center">' +
      ['Neutral', 'Engaged', 'Confident', 'Last Stand'].map((x) => '<p>' + x + '</p>').join('') +
      rows.join('') +
      '</body>',
  );
  await sheet.screenshot({ path: shots + 'expressions.png', fullPage: true });
} finally {
  await browser.close();
}
