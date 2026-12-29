import { test, expect } from '@playwright/test';

const dir = 'artifacts/phase-7f21/screenshots/';
test.use({ viewport: { width: 430, height: 932 } });
for (const key of ['base', 'one', 'two', 'offer1', 'offer2', 'bridge', 'double', 'overflow']) {
  test('revision 33 • ' + key, async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.addInitScript(() => localStorage.setItem('roll-call:tips-enabled', 'false'));
    await page.goto('/camp-review?reset&impact=econ-savings-' + key + '&speed=standard');
    await page.getByRole('button', { name: /^Continue Free Play/ }).click();
    const shot = async (file = key) => {
      await page.waitForTimeout(450);
      await page.screenshot({ path: dir + file + '.png' });
    };
    if (key.startsWith('offer')) {
      const card = page.locator('.inferno-reward-card').first();
      await expect(card).toContainText(key === 'offer1' ? '3G instead of 5G' : '2G instead of 3G');
      await shot();
      await card.getByRole('button', { name: 'CLAIM', exact: true }).click();
      await expect(card).not.toBeVisible();
    } else if (['bridge', 'double', 'overflow'].includes(key)) {
      await expect(page.locator('.inferno-dice-stage-text.is-visible')).toHaveText(
        'The Inferno has taken an interest in one of your Dice.',
      );
      if (key === 'bridge') await shot('assisted');
      await page.locator('.inferno-meter-continue button').click();
      const line =
        key === 'bridge'
          ? 'CHOOSE 1 INFERNO REWARD'
          : key === 'double'
            ? 'CHOOSE 2 INFERNO REWARDS'
            : 'CLAIM ALL 3 INFERNO REWARDS';
      await expect(page.getByText(line, { exact: true })).toBeVisible();
      await expect(page.getByTestId('inferno-deal')).toContainText(
        key === 'bridge' ? 'multiplier and a reward.' : 'multiplier and rewards.',
      );
      await shot();
    } else {
      const [initial, earned, next] = key === 'base' ? [5, 4, 80] : key === 'one' ? [3, 4, 48] : [2, 5, 64];
      await page.getByTestId('scorecard-row-chance').click();
      await page.getByTestId('play-action').click();
      await page.locator('.resolution-film[data-phase=ready]').waitFor({ timeout: 15000 });
      const row = page.locator('.resolution-rows button').filter({ hasText: 'Interest' });
      await row.click();
      await expect(page.locator('.resolution-rows')).toContainText(
        'Interest starts at ' +
          initial +
          'G. Each threshold doubles. Gold held 40G. Next Interest at ' +
          next +
          'G (' +
          (next - 40) +
          'G more). Earned ' +
          earned +
          'G',
      );
      await expect(row).toContainText('/ 10');
      await shot();
    }
    expect(errors).toEqual([]);
  });
}

import { journey } from '../src/dev/camp/journey';
import { installRunState, enterRun } from './uiHelpers';

test('seeded revision 33 first clear retains its inspection on reload', async ({ page }) => {
  const s = journey('clock-22', 33, 'train', 'receipt').run.state;
  expect(s.lastRoundPayout?.baseGold).toBe(10);
  await page.addInitScript(() => localStorage.setItem('roll-call:tips-enabled', 'false'));
  await installRunState(page, s);
  for (const visit of [1, 2]) {
    await enterRun(page);
    await page.locator('.resolution-film[data-phase=ready]').waitFor({ timeout: 15000 });
    await page.locator('.resolution-rows button').filter({ hasText: 'Interest' }).click();
    await expect(page.locator('.resolution-rows')).toContainText('Next Interest at 5G (5G more)');
    if (visit === 1) await page.reload();
  }
  await page.screenshot({ path: dir + 'seeded.png' });
});
