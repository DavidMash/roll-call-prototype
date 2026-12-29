import { test, expect } from '@playwright/test';
import { expectPaintedTray } from './helpers/paintedTray';

for (const scenario of ['refresh', 'pursuit']) {
  test('finite Enforcer ' + scenario + ' restores the same result', async ({ page }) => {
    await page.setViewportSize({ width: 430, height: 932 });
    const tail = scenario === 'refresh' ? '10&steps=smallStraight' : '100';
    await page.goto(
      '/battle-preview?character=Enforcer&formation=' + scenario + '&speed=Instant&clean&level=' + tail,
    );
    const heading = page.locator('.battle-finish[data-stage=results] h1');
    await expect(heading).toHaveText('VICTORY', { timeout: 15000 });
    await page.reload();
    await expect(heading).toHaveText('VICTORY');
  });
}
test('high equipment and resolved copies are inspectable on narrow and wide boards', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const root = 'artifacts/phase-5b7c2b/';
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/npc-progression?level=250');
  const panel = page.getByTestId('npc-Enforcer');
  await panel.locator('summary').click();
  await expect(panel.getByText(/Copies Tank 48/)).toHaveCount(4);
  await expect(panel.getByRole('link')).toHaveAttribute('href', /level=250/);
  await panel.screenshot({ path: root + 'equipment.png' });
  for (const [width, height, id, hand] of [
    [320, 568, 'Hunter', 'sixes'],
    [390, 844, 'Enforcer', 'fiveKind'],
    [768, 1024, 'Wanderer', 'ones'],
    [1280, 800, 'Police', 'fullHouse'],
  ] as const) {
    await page.setViewportSize({ width, height });
    const formation = id === 'Enforcer' ? '&formation=ready&steps=tank0,tank1,tank2,tank3,tank4' : '';
    await page.goto(
      '/battle-preview?character=' +
        id +
        '&level=250&first=opponent&zone=100000000000&pause=1&clean' +
        formation,
    );
    const board = page.locator('.duel-board:not(.away)');
    await expect(board.getByTestId('scorecard-row-' + hand)).toBeVisible();
    await expectPaintedTray(page);
    const row = board.getByTestId('scorecard-stats-' + hand);
    await expect(row.locator('strong')).toHaveAttribute('title', /\d,\d/);
    const exact = (await row.locator('strong').getAttribute('title'))!;
    const value = Number(exact.replaceAll(',', ''));
    expect(value).toBeGreaterThan(1000);
    await expect(row.locator('strong')).toHaveText(value < 1e6 ? '×' + exact : /×.*[KM]/);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    await page.screenshot({ path: root + id + '.png' });
  }
});
