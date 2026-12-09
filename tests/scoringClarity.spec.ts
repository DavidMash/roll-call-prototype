import { expect, test } from '@playwright/test';
import { newRun } from '../src/game/engine';
import { placeFlameInstance } from '../src/game/flames';
import { rosterDice, syncActiveDiceProjection } from '../src/game/inventory';
import type { RandomSource } from '../src/game/types';
import { enterRun, installRunState } from './uiHelpers';
import { createDieEffect, resetDieRoundState } from '../src/game/specialDice';

const constant: RandomSource = { next: () => .8 };

function clarityRun() {
  const state = newRun('scoring-clarity-ui', constant).state;
  state.target = 1_000_000n;
  state.stats.rounds.at(-1)!.target = state.target;
  placeFlameInstance(state, 'missingPair', 100);
  const dice = rosterDice(state);
  [2, 2, 3, 4, 5].forEach((face, index) => { dice[index].value = face as 1 | 2 | 3 | 4 | 5; });
  dice[0].effects = [createDieEffect(dice[0].id, 'bonus')];
  syncActiveDiceProjection(state);
  state.dieRoundState = resetDieRoundState(dice);
  return state;
}

test('320px scorecard removes Hand Pips, keeps inline MULT, and shows the canonical XMULT preview without overflow', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await installRunState(page, clarityRun());
  await enterRun(page);
  const pairStats = page.getByTestId('scorecard-stats-pair');
  await expect(pairStats).not.toContainText('PIPS');
  await expect(pairStats).toContainText('×2MULT');
  expect(await pairStats.locator('.hand-mult-stat').evaluate(element => getComputedStyle(element).flexDirection)).toBe('row');
  const tip = page.getByTestId('tip-card');
  if (await tip.isVisible().catch(() => false)) await tip.getByRole('button', { name: 'GOT IT' }).click();
  await page.getByTestId('scorecard-row-pair').click();
  const badge = page.locator('[data-testid^="active-flame-"]').first();
  await expect(badge).toHaveAttribute('data-flame-state', 'active');
  await expect(badge).toContainText('×3');
  await expect(page.getByTestId('play-action')).toContainText('XMULT');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
});

test('resolved die PIPS and Flame XMULT feedback originate from playback events', async ({ page }) => {
  await installRunState(page, clarityRun(), 'sequenced');
  await enterRun(page);
  await page.getByTestId('scorecard-row-pair').click();
  await page.evaluate(() => {
    (window as typeof window & { __resolutionPops?: string[]; __maxPops?: number }).__resolutionPops = [];
    (window as typeof window & { __maxPops?: number }).__maxPops = 0;
    const collect = () => document.querySelectorAll('.resolution-pop').forEach(node => {
      const text = node.textContent?.trim();
      const store = (window as typeof window & { __resolutionPops?: string[] }).__resolutionPops!;
      if (text && !store.includes(text)) store.push(text);
      const state = window as typeof window & { __maxPops?: number };
      state.__maxPops = Math.max(state.__maxPops ?? 0, document.querySelectorAll('.resolution-pop').length);
    });
    new MutationObserver(collect).observe(document.body, { subtree: true, childList: true, characterData: true });
  });
  await page.getByTestId('play-action').click();
  await page.waitForFunction(() => {
    const values = (window as typeof window & { __resolutionPops?: string[] }).__resolutionPops ?? [];
    return values.some(value => value.includes('PIPS')) && values.some(value => value.includes('XMULT'));
  });
  const values = await page.evaluate(() => (window as typeof window & { __resolutionPops?: string[] }).__resolutionPops ?? []);
  expect(values).toContain('+2 PIPS');
  expect(values.some(value => value === '+6 PIPS' || value === '+4 PIPS')).toBe(true);
  expect(values).toContain('×3 XMULT');
  expect(await page.evaluate(() => (window as typeof window & { __maxPops?: number }).__maxPops)).toBe(1);
});

test('reduced motion keeps contribution text while removing travel animation', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await installRunState(page, clarityRun(), 'sequenced');
  await enterRun(page);
  await page.getByTestId('scorecard-row-pair').click();
  await page.clock.install();
  await page.clock.pauseAt(await page.evaluate(() => Date.now() + 1000));
  await page.getByTestId('play-action').click();
  const label = page.locator('.die-pips-pop');
  for (let i = 0; i < 20 && !await label.count(); i++) await page.clock.runFor(80);
  await expect(label).toBeVisible();
  await expect(label).toHaveCSS('animation-name', 'none');
  await expect(page.locator('.score-contribution-flight')).toHaveCount(0);
});
