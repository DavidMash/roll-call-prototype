import { test, expect } from '@playwright/test';
import { enterRun, installRunState } from '../../../tests/uiHelpers';
import { archive, recordedBefore } from '../../../tests/playtestReplay';
import { chapterDamage } from '../../../src/game/engulfment';
import { TIP_CATALOG, seenKeysForTopic } from '../../../src/tips/catalog';
import fs from 'node:fs';

const dir = 'artifacts/phase-6f2';
const before = !!process.env.MAP_BEFORE;
test.use({ video: process.env.FILM ? 'on' : 'off' });
const views = [
  [50, 390, 844],
  [190, 390, 844],
  [401, 390, 844],
  [401, 320, 568],
  [401, 430, 932],
  [401, 768, 1024],
  [401, 1440, 900],
  [401, 844, 390],
  [27, 390, 844],
  [85, 390, 844],
];
for (const [index, [action, width, height]] of views.entries()) {
  if (before && index >= 3) continue;
  test.describe('view ' + index, () => {
    test.use({ viewport: { width, height } });
    test('campaign ' + action, async ({ page }) => {
      test.skip(!fs.existsSync(archive), 'Private replay required');
      const state = recordedBefore(action);
      const chapter = Math.ceil((state.round + 1) / 6);
      const bands = chapterDamage(state, chapter);
      console.log(action, state.round, state.phase, chapter, bands);
      await page.addInitScript(
        (keys) => localStorage.setItem('roll-call:tips-progress', JSON.stringify({ version: 2, seen: keys })),
        TIP_CATALOG.flatMap((t) => seenKeysForTopic(t.id)),
      );
      await installRunState(page, state, 'sequenced');
      await enterRun(page);
      await page.getByRole('button', { name: 'NEXT ROUND', exact: true }).click();
      const map = page.locator('.world-travel .atlas');
      await expect(map).toBeVisible();
      await page.waitForTimeout(1480);
      await page.screenshot({ path: dir + '/' + (before ? 'prior' : 'campaign') + index + '.png' });
      await expect(map.locator('.atlas-stop')).toHaveCount(6);
      const box = await map.boundingBox();
      console.log('box', box);
      expect(Math.abs(box!.width - box!.height)).toBeLessThan(1);
      await expect(page.locator('.travel-inspect button').last()).toBeInViewport();
      await expect(page.locator('.map-continue-button')).toBeInViewport();
      expect(
        await map
          .locator('[data-damage]')
          .evaluateAll((nodes) => nodes.map((n) => Number(n.getAttribute('data-damage')))),
      ).toEqual(bands.slice(0, state.round % 6).filter(Boolean));
      if (action === 27 || action === 85) {
        await expect(page.getByTestId(action === 27 ? 'treasury-arrival' : 'trial-arrival')).toBeVisible({
          timeout: 15000,
        });
        await page.screenshot({ path: dir + '/arrival' + action + '.png' });
        await page.waitForTimeout(600);
      } else if (index === 0) {
        await page.locator('.map-continue-button').click();
        await expect(page.getByTestId('scorecard-row-chance')).toBeVisible();
      }
    });
  });
}
