import { expect, test } from '@playwright/test';
import { newRun } from '../src/game/engine';
import { enterRun, installRunState } from './uiHelpers';

test('mobile gameplay header uses four ordered sections with paired rows aligned', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  const state = newRun('mobile-header-layout', undefined, {rulesRevision:23}).state;
  state.gold = 12;
  state.temper = 34;
  await installRunState(page, state);
  await enterRun(page);
  await expect(page.locator('.top-hud')).toBeVisible();

  for (const viewport of [{ width: 320, height: 568 }, { width: 377, height: 670 }, { width: 430, height: 812 }]) {
    await page.setViewportSize(viewport);
    const geometry = await page.locator('.top-hud-row').evaluate(row => {
      const rect = (selector: string) => {
        const box = row.querySelector<HTMLElement>(selector)!.getBoundingClientRect();
        return { left: box.left, right: box.right, top: box.top, bottom: box.bottom, centerY: box.top + box.height / 2 };
      };
      return {
        title: rect('.game-title'), stage: rect('.title-stage'),
        gold: rect('[data-testid="stat-gold"]'), temper: rect('[data-testid="stat-temper"]'),
        stats: rect('.hud-stats'), hearts: rect('[data-testid="stat-lives"] .hud-lives-full'),
        items: rect('.hud-items'), controls: rect('.hud-controls'),
      };
    });
    expect(Math.abs(geometry.title.centerY - geometry.gold.centerY)).toBeLessThan(2);
    expect(Math.abs(geometry.title.centerY - geometry.temper.centerY)).toBeLessThan(2);
    expect(Math.abs(geometry.stage.centerY - geometry.hearts.centerY)).toBeLessThan(2);
    expect(geometry.hearts.top).toBeGreaterThanOrEqual(geometry.stats.top);
    expect(geometry.hearts.bottom).toBeLessThanOrEqual(geometry.stats.bottom);
    expect(geometry.title.right).toBeLessThan(geometry.gold.left);
    expect(geometry.temper.right).toBeLessThan(geometry.items.left);
    expect(geometry.items.right).toBeLessThan(geometry.controls.left);
  }
});
