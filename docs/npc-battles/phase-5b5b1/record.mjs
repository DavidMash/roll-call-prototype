// Run from the checkout with the local Vite review server up.
import { chromium, expect } from '@playwright/test';
import { mkdir } from 'node:fs/promises';
const dir = 'artifacts/phase-5b5b1/recordings';
await mkdir(dir, { recursive: true });
const browser = await chromium.launch({ channel: 'chrome' });
async function record(name, viewport, script) {
  const context = await browser.newContext({
    baseURL: process.env.REVIEW_URL || 'http://127.0.0.1:4006',
    viewport,
    recordVideo: { dir, size: viewport },
    reducedMotion: 'no-preference',
  });
  const page = await context.newPage();
  // Reading time in the recording only. Readiness checks below use visible state.
  const read = () => page.waitForTimeout(1150);
  try {
    await script(page, read);
  } finally {
    await context.close();
    await page.video().saveAs(dir + '/' + name + '.webm');
  }
}
try {
  await record('goal', { width: 390, height: 844 }, async (p, read) => {
    await p.goto('/score-preview?partial');
    const projection = p.locator('.goal-projection');
    await expect(projection).toBeVisible();
    await read();
    await p.getByTestId('scorecard-row-sixes').click();
    await expect(projection).toHaveAttribute('data-endpoint', '50');
    await read();
    await p.locator('.die-selection-target.selected').first().click();
    await expect(projection).toHaveAttribute('data-endpoint', '44');
    await read();
    await p.getByTestId('play-action').click();
    await expect(p.getByTestId('hand-accumulator')).toBeVisible();
    await expect(projection).toHaveCount(0, { timeout: 20000 });
    await read();
    await p.goto('/score-preview?exact');
    await expect(projection).toHaveAttribute('data-reaches', 'true');
    await read();
  });
  await record('duel', { width: 1280, height: 800 }, async (p, read) => {
    await p.goto('/battle-preview?character=Hunter&level=1&rivalScore=5&zone=100&select=chance');
    await expect(p.locator('.pressure-projection[data-side=human]')).toBeVisible();
    await read();
    await p.locator('.human .go').click();
    await p.locator('.pressure-projection[data-side=opponent]').waitFor({ state: 'attached' });
    await expect(p.locator('.duel')).toHaveAttribute('data-turn', 'human', { timeout: 20000 });
    await read();
  });
  await record('survival', { width: 390, height: 844 }, async (p, read) => {
    for (const [q, hint] of [
      ['build=stand&steps=chance', '2 MORE TO SURVIVE'],
      ['build=stand&steps=chance&zone=103', 'PROJECTED RECOVERY'],
      ['build=counter&steps=chance,ones,twos&flurry=1', 'PROJECTED COUNTERATTACK'],
    ]) {
      await p.goto('/battle-preview?' + q + '&select=chance&pause=1');
      await expect(p.locator('.duel-status')).toContainText(hint);
      await read();
      await p.locator('.human .go').click();
      await expect(p.locator('.duel')).toHaveAttribute('aria-busy', 'false');
      await read();
    }
  });
} finally {
  await browser.close();
}
