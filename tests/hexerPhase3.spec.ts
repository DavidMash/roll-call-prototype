import { expect, test } from '@playwright/test';
import path from 'node:path';
import { hexerFixture } from '../src/game/hexerFixtures';
import { processHexerRound } from '../src/game/hexer';
import { dispatch } from '../src/game/engine';
import { readyDormantInfernoMeter, readyInfernoMeter } from './infernoFixtures';
import { enterRun, installRunState, readRunState } from './uiHelpers';

const SCREENSHOT_DIR = path.resolve('artifacts/curses-and-blessings/screenshots/phase-3');
const fixed = { next: () => 0 };

function committedFixture(kind: 'manifest-open-roster' | 'affliction', curse: 'jealous' | 'brittle') {
  const state = hexerFixture(kind, curse);
  state.roundPlayCount = 0;
  const result = processHexerRound(state, fixed, false);
  if (!result.encounter) throw new Error('Hexer fixture did not commit an encounter.');
  state.phase = 'hexer';
  return state;
}

test('the first actual Inferno Deal activates the Hexer without advancing its activating Round', () => {
  const dormant = dispatch(readyDormantInfernoMeter('hexer-dormant-meter'),
    { type: 'CONTINUE_INFERNO_METER' }, fixed).state;
  expect(dormant.hexer.activated).toBe(false);
  const state = readyInfernoMeter('hexer-first-inferno-deal');
  expect(state.hexer.activated).toBe(false);
  const modern = dispatch(state, {type:'CONTINUE_INFERNO_METER'}, fixed).state;
  expect(modern.phase).toBe('inferno');
  expect(modern.hexer).toMatchObject({activated:false,cooldownRemaining:0,curseBag:[]});
  const legacy = readyInfernoMeter('hexer-first-inferno-deal', 25, false, 10);
  const entered = dispatch(legacy, { type: 'CONTINUE_INFERNO_METER' }, fixed).state;
  expect(entered.phase).toBe('inferno');
  expect(entered.hexer).toMatchObject({ activated: true, cooldownRemaining: 6,
    accumulatedBaseChanceBps: 0, encounterCount: 0 });
  expect(new Set(entered.hexer.curseBag).size).toBe(6);
  const rejected = dispatch(entered, { type: 'NOT_YET' }, fixed).state;
  expect(rejected.hexer.cooldownRemaining).toBe(6);
  expect(rejected.hexer.pendingEncounter).toBeNull();
  expect(rejected.phase).toBe('shop');
});

test('Hexer dialogue advances sequentially and refresh resumes the committed Manifestation reveal', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  const state = committedFixture('manifest-open-roster', 'jealous');
  const inflictedId = state.hexer.pendingEncounter!.dieId;
  await installRunState(page, state);
  await enterRun(page);

  const screen = page.getByTestId('hexer-encounter');
  await expect(screen).toBeVisible();
  await screen.click();
  await expect(page.getByTestId('hexer-dialogue-first'))
    .toHaveText('I have been sent to stop you from going further.');
  const speaker = screen.getByRole('heading', { name: 'THE HEXER' });
  await expect(speaker).toBeVisible();
  await expect(screen.locator('.hexer-eyes')).toBeVisible();
  await page.waitForTimeout(700);
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, '01-first-dialogue-desktop.png'), fullPage: true });

  await screen.click();
  await expect(page.getByTestId('hexer-dialogue-second')).toHaveText("Here's a little gift...");
  await expect(speaker).toBeVisible();
  await expect(screen.locator('.hexer-eyes svg')).toHaveCSS('animation-name', 'hexer-chuckle');
  await page.waitForTimeout(700);
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, '02-second-dialogue-desktop.png'), fullPage: true });
  await screen.click();
  await expect(page.getByTestId('hexer-reveal')).toBeVisible();
  await expect(speaker).toHaveCount(0);
  await expect(page.getByRole('heading', { name: 'Jealous I' })).toBeVisible();
  await expect(screen).toContainText('Must be included in every played Hand.');
  await expect(screen).toContainText('This die cannot be removed from the Roster.');
  await expect(screen).not.toContainText('multiplier');
  await page.waitForTimeout(700);
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, '03-manifestation-reveal-desktop.png'), fullPage: true });

  const savedDuringReveal = (await readRunState(page))!;
  expect(savedDuringReveal.hexer.pendingEncounter).toMatchObject({ dieId: inflictedId, presentationPending: false });
  await page.reload();
  await enterRun(page);
  await expect(page.getByTestId('hexer-reveal')).toBeVisible();
  expect((await readRunState(page))!.hexer.encounterCount).toBe(1);
  await page.getByTestId('hexer-continue').click();
  await expect(page.getByText('CAMP', { exact: true }).first()).toBeVisible();
  const continued = (await readRunState(page))!;
  expect(continued.hexer.pendingEncounter).toBeNull();
  expect(continued.diceInventory.instances[inflictedId]).toBeDefined();
  expect(continued.hexer.encounterCount).toBe(1);
});

test('the Hexer accompanies alternate dialogue and respects reduced motion and keyboard advance', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await installRunState(page, committedFixture('affliction', 'brittle'));
  await page.clock.install();
  await page.clock.pauseAt(new Date(Date.now() + 60_000));
  await enterRun(page);
  const eyes = page.locator('.hexer-eyes');
  await expect(eyes).toHaveCount(0);
  await page.clock.runFor(100);
  await expect(eyes).toBeInViewport();
  await expect(eyes).toHaveCSS('animation-name', 'none');
  await page.keyboard.press('Enter');
  await expect(page.getByTestId('hexer-dialogue-second')).toBeVisible();
  await expect(eyes.locator('svg')).toHaveCSS('animation-name', 'none');
  await expect(page.getByRole('heading', { name: 'THE HEXER' })).toBeInViewport();
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('hexer-reveal')).toBeVisible();
  await expect(eyes).toHaveCount(0);
});

test('Hexer Affliction reveal is responsive, identifies the level increase, and keeps controls reachable', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const state = committedFixture('affliction', 'brittle');
  await installRunState(page, state);
  await enterRun(page);
  await page.getByRole('button', { name: 'SKIP' }).click();
  const reveal = page.getByTestId('hexer-reveal');
  await expect(reveal).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Brittle increased to II' })).toBeVisible();
  await expect(reveal).toContainText('Breaks after being played once');
  await expect(page.getByTestId('hexer-value')).toContainText('Gold');
  await expect(page.getByTestId('hexer-continue')).toBeInViewport();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.waitForTimeout(700);
  await expect(reveal).toContainText('This die cannot be removed from the Roster.');
  await expect(page.getByTestId('hexer-continue')).toBeVisible();
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, '04-affliction-reveal-mobile.png'), fullPage: true });
});
