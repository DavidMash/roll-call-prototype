import { expectPaintedTray } from './helpers/paintedTray';
import { test, expect, type Page } from '@playwright/test';
import { newRun } from '../src/game/engine';
import { enterRun, installRunState } from './uiHelpers';
const root = 'artifacts/phase-5b5b2/';
const sizes = [
  [320, 568],
  [360, 800],
  [390, 844],
  [430, 932],
  [768, 1024],
  [1280, 800],
  [1440, 900],
];
const photo = async (p: Page, name: string) => {
  await expectPaintedTray(p);
  await p.screenshot({ path: root + 'screenshots/projection-' + name + '.png', fullPage: true });
};
const battle = async (p: Page, params: string) => {
  await p.goto('/battle-preview?' + params);
  await expect(p.locator('.duel')).toHaveAttribute('aria-busy', 'false');
};
test('production Round uses the playable equation and keeps its endpoint through scoring', async ({
  page,
}) => {
  const state = newRun('projection-production', { next: () => 0.99 }).state;
  // Instant bypasses the accumulator. Exercise the actual animated hold.
  await installRunState(page, state, 'sequenced');
  await enterRun(page);
  const bar = page.getByTestId('round-goal-progress');
  const segment = bar.locator('.goal-projection');
  const row = page.getByTestId('scorecard-row-sixes');
  await row.click();
  await expect(segment).toHaveAttribute('data-endpoint', '30');
  await expect(bar).toHaveAttribute('aria-valuenow', '0');
  await page.locator('.die-selection-target').first().click();
  await expect(segment).toHaveAttribute('data-endpoint', '24');
  await photo(page, 'ordinary-dice');
  await page.getByTestId('scorecard-row-chance').click();
  await expect(segment).toHaveAttribute('data-endpoint', '30');
  await photo(page, 'ordinary-desktop');
  await page.keyboard.press('Enter');
  await expect(page.getByTestId('hand-accumulator')).toBeVisible();
  await expect(segment).toBeVisible();
  await expect(bar).toHaveAttribute('aria-valuenow', '30', { timeout: 12000 });
  await expect(segment).toHaveCount(0);
  await page.reload();
  await enterRun(page);
  await expect(bar).toHaveAttribute('aria-valuenow', '30');
  await expect(segment).toHaveCount(0);
});
test('Goal, overshoot, tiny and huge endpoints, touch and clear', async ({ browser, baseURL }) => {
  const p = await browser.newPage({
    baseURL,
    hasTouch: true,
    reducedMotion: 'reduce',
    viewport: { width: 390, height: 844 },
  });
  try {
    for (const scene of ['partial', 'exact', 'over', 'tiny', 'huge', 'forged', 'uncertain']) {
      await p.goto('/score-preview?' + scene);
      const segment = p.locator('.goal-projection');
      await expect(segment).toHaveAttribute('data-reaches', String(scene === 'exact' || scene === 'over'));
      if (scene === 'huge')
        expect((await segment.getAttribute('data-endpoint'))!.length).toBeGreaterThan(400);
      await photo(p, 'ordinary-' + scene);
      if (scene === 'partial') {
        for (const [width, height] of sizes) {
          await p.setViewportSize({ width, height });
          expect(await p.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
          await expect(segment).toBeVisible();
        }
        await p.setViewportSize({ width: 390, height: 844 });
        await p.locator('.die-selection-target').first().tap();
        await expect(p.getByTestId('play-action')).toBeDisabled();
        await expect(segment).toHaveCount(0);
      }
    }
  } finally {
    await p.close();
  }
});
test('full scorecards retain the same position across views, widths and orientation', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await battle(page, 'character=Hunter&rivalScore=5&select=chance');
  const segment = page.locator('.pressure-projection');
  const meter = page.getByRole('meter');
  await expect(meter).toHaveAttribute('aria-valuenow', '47.5');
  await expect(segment).toHaveAttribute('data-difference', '20');
  await page.setViewportSize({ width: 390, height: 844 });
  await photo(page, 'reversal');
  await page.getByLabel('View Hunter board').click();
  await expect(segment).toHaveCount(0);
  await page.getByLabel('View your board').click();
  await expect(segment).toHaveAttribute('data-difference', '20');
  await battle(page, 'character=Police&build=density&q=5&flurry=1&zone=80000&select=chance');
  for (const [width, height] of sizes) {
    await page.setViewportSize({ width, height });
    for (const layout of ['selected', 'restored']) {
      if (layout === 'restored') {
        await page.getByLabel('View Police board').click();
        await expect(segment).toHaveCount(0);
        await page.getByLabel('View your board').click();
      }
      await expect(segment).toHaveAttribute('data-side', 'human');
      await expect(page.locator('.human.duel-board .die')).toHaveCount(7);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
      if ([390, 1280].includes(width)) await photo(page, width + '-' + layout);
    }
  }
});
test('exact survival, residual deficit, counterattack, threat and Quicken with Flurry', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.setViewportSize({ width: 320, height: 568 });
  for (const [query, hint, name] of [
    ['build=stand&steps=chance', '2 MORE TO SURVIVE', 'short'],
    ['build=stand&steps=chance&zone=103', 'PROJECTED RECOVERY', 'recover'],
    ['build=counter&steps=chance,ones,twos&flurry=1', 'PROJECTED COUNTERATTACK', 'counter'],
    ['character=Hunter&zone=25&humanAP=3', 'THREATENS LAST STAND', 'threat'],
  ]) {
    await battle(page, query + '&select=chance');
    await expect(page.locator('.duel-status')).toContainText(hint);
    await photo(page, name);
  }
  await battle(page, 'build=pair&q=2&flurry=1&select=pair');
  await expect(page.locator('.pressure-projection')).toHaveAttribute('data-difference', '6');
  await expect(page.locator('.human .duel-caption')).toContainText('Flurry');
  await page.locator('.human .go').click();
  await expect(page.locator('.pressure-projection')).toHaveCount(0);
  await expect(page.locator('.battle-difference')).toHaveText('+6');
});
test('NPC reveals only the chosen attack and clears its projection after playback', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/battle-preview?character=Hunter&level=1&first=opponent&zone=100');
  const attack = page.locator('.pressure-projection[data-side=opponent]');
  await attack.waitFor({ state: 'attached' });
  await expect(attack).toHaveAttribute('data-difference', /^-/);
  await page.screenshot({ path: root + 'screenshots/npc.png' });
  await expect(page.locator('.duel')).toHaveAttribute('data-turn', 'human', { timeout: 20000 });
  await expect(attack).toHaveCount(0);
});

test('standard, accelerated and instant converge without reviving a played selection', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  for (const speed of ['Standard', 'Accelerated', 'Instant']) {
    await battle(page, 'build=pair&q=2&flurry=1&select=pair&speed=' + speed);
    const segment = page.locator('.pressure-projection');
    await expect(segment).toHaveAttribute('data-difference', '6');
    await page.locator('.human .go').click();
    await expect(page.locator('.duel')).toHaveAttribute('aria-busy', 'false');
    await expect(page.locator('.battle-difference')).toHaveText('+6');
    await expect(page.getByRole('meter')).toHaveAttribute('aria-valuenow', '53');
    await expect(segment).toHaveCount(0);
    await page.reload();
    await expect(page.locator('.battle-difference')).toHaveText('+6');
    await expect(segment).toHaveCount(0);
  }
});
