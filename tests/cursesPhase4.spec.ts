import { expect, test, type Locator, type Page } from '@playwright/test';
import path from 'node:path';
import { cursesPhase2Fixture } from '../src/game/cursesPhase2Fixtures';
import { cursesPhase4Fixture } from '../src/game/cursesPhase4Fixtures';
import { hexerFixture } from '../src/game/hexerFixtures';
import { processHexerRound } from '../src/game/hexer';
import { enterRun, installRunState, readRunState, setDiceDisplay } from './uiHelpers';

const SCREENSHOT_DIR = path.resolve('artifacts/curses-and-blessings/screenshots/phase-4');
const fixed = { next: () => 0 };

interface TraceEntry {
  beat: string;
  cues: string;
  applied: Record<string, number | boolean>;
}

async function beginTrace(page: Page, testId: string) {
  await page.evaluate(id => {
    const target = window as typeof window & { __curseRiveTrace?: TraceEntry[] };
    target.__curseRiveTrace = [];
    const element = document.querySelector(`[data-testid="${id}"]`);
    if (!element) throw new Error(`Missing ${id}`);
    const record = () => {
      const entry = { beat: element.getAttribute('data-rive-beat') ?? '',
        cues: element.getAttribute('data-rive-cues') ?? '',
        applied: JSON.parse(element.getAttribute('data-rive-applied-values') ?? '{}') };
      const previous = target.__curseRiveTrace!.at(-1);
      if (!previous || previous.beat !== entry.beat || previous.cues !== entry.cues
        || JSON.stringify(previous.applied) !== JSON.stringify(entry.applied)) target.__curseRiveTrace!.push(entry);
    };
    new MutationObserver(record).observe(element, { attributes: true,
      attributeFilter: ['data-rive-beat', 'data-rive-cues', 'data-rive-applied-values'] });
    record();
  }, testId);
}

async function trace(page: Page): Promise<TraceEntry[]> {
  return page.evaluate(() => (window as typeof window & { __curseRiveTrace?: TraceEntry[] }).__curseRiveTrace ?? []);
}

async function applied(visual: Locator) {
  return JSON.parse(await visual.getAttribute('data-rive-applied-values') ?? '{}') as Record<string, number | boolean>;
}

test('the actual export exposes the six Cursed contracts and renders restored persistent state', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  // Vite's module requests can fill Chrome's 250-entry buffer before the first Die mounts.
  await page.addInitScript(() => performance.setResourceTimingBufferSize(1000));
  await installRunState(page, cursesPhase4Fixture('visual-roster'), 'instant');
  await enterRun(page);
  await expect(page.locator('[data-rive-contract="ready"]')).toHaveCount(7);
  const first = page.getByTestId('rive-die-0');
  const types = JSON.parse(await first.getAttribute('data-rive-property-types') ?? '{}');
  expect(types).toMatchObject({
    jealousLevel: 'number', brittleLevel: 'number', brittleBroken: 'boolean',
    greedyLevel: 'number', hollowLevel: 'number', pandorasLevel: 'number', diminishedLevel: 'number',
    triggerJealous: 'trigger', triggerGreedy: 'trigger', triggerHollow: 'trigger',
    triggerPandoras: 'trigger', triggerDiminished: 'trigger',
  });
  expect(await applied(first)).toMatchObject({ jealousLevel: 1 });
  expect(await applied(page.getByTestId('rive-die-1'))).toMatchObject({ brittleLevel: 8, brittleBroken: true });
  expect(await applied(page.getByTestId('rive-die-2'))).toMatchObject({ greedyLevel: 6 });
  expect(await applied(page.getByTestId('rive-die-3'))).toMatchObject({ hollowLevel: 7, showNumbers: false });
  expect(await applied(page.getByTestId('rive-die-4'))).toMatchObject({ pandoraLevel: 3, diminishedLevel: 5 });
  expect(await applied(page.getByTestId('rive-die-6'))).toMatchObject({
    jealousLevel: 2, brittleLevel: 3, greedyLevel: 2, hollowLevel: 2, pandoraLevel: 2, diminishedLevel: 2,
  });
  await expect(page.getByTestId('flame-die-1').locator('.die-selection-target')).toBeDisabled();
  await expect(page.getByTestId('flame-die-1').locator('.die-selection-target'))
    .toHaveAccessibleName(/Brittle is broken until the Round ends/);
  expect(await page.evaluate(() => performance.getEntriesByType('resource')
    .filter(entry => entry.name.includes('roll_call_dice') && entry.name.endsWith('.riv')).length)).toBe(1);
  await page.waitForTimeout(250);
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, '01-cursed-roster-desktop.png'), fullPage: true });

  await setDiceDisplay(page, 'NUMERALS');
  // setDiceDisplay selects Classic; switch the renderer back to Animated while retaining Numerals.
  await page.getByRole('button', { name: 'Open menu', exact: true }).click();
  await page.getByRole('dialog', { name: 'Menu' }).getByText('ANIMATED', { exact: true }).click();
  await page.keyboard.press('Escape');
  await expect.poll(async () => (await applied(page.getByTestId('rive-die-3'))).showNumbers).toBe(true);
  await page.waitForTimeout(200);
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, '02-hollow-numerals-desktop.png'), fullPage: true });
});

test('authoritative score events cue Greedy, Jealous, Hollow, and then break Brittle in place', async ({ page }) => {
  const state = cursesPhase4Fixture('scoring-playback');
  await installRunState(page, state, 'sequenced');
  await enterRun(page);
  const visual = page.getByTestId('rive-die-0');
  await expect(visual).toHaveAttribute('data-rive-initialized', 'true');
  expect(await applied(visual)).toMatchObject({
    jealousLevel: 1, brittleLevel: 2, brittleBroken: false, greedyLevel: 2, hollowLevel: 1,
  });
  const before = await visual.locator('canvas').evaluate(canvas => (canvas as HTMLCanvasElement).toDataURL());
  await beginTrace(page, 'rive-die-0');
  await page.getByTestId('scorecard-row-ones').click();
  await page.getByTestId('play-action').click();
  await expect(page.getByText(/^EVENT \d+ \/ \d+$/)).toHaveCount(0, { timeout: 20_000 });

  const entries = await trace(page);
  expect(entries.filter(entry => entry.cues.split(',').includes('triggerGreedy'))).toHaveLength(1);
  expect(new Set(entries.filter(entry => entry.cues.split(',').includes('triggerJealous')).map(entry => entry.beat)).size).toBe(1);
  expect(new Set(entries.filter(entry => entry.cues.split(',').includes('triggerHollow')).map(entry => entry.beat)).size).toBe(2);
  const brittleStates = entries.map(entry => entry.applied.brittleBroken).filter(value => typeof value === 'boolean');
  expect(brittleStates).toContain(false);
  expect(brittleStates).toContain(true);
  await expect(page.getByTestId('flame-die-0')).toBeVisible();
  await expect(page.getByTestId('flame-die-0').locator('.die-selection-target')).toBeDisabled();
  expect(await applied(visual)).toMatchObject({ brittleBroken: true });
  const after = await visual.locator('canvas').evaluate(canvas => (canvas as HTMLCanvasElement).toDataURL());
  expect(after).not.toBe(before);
  expect(Object.values((await readRunState(page))!.dieRoundState[0].effects)
    .find(effect => effect.type === 'brittle')?.brittleBroken).toBe(true);
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, '03-brittle-broken-desktop.png'), fullPage: true });
});

test('Pandora and Diminished fire together for one resolved rank-nine roll', async ({ page }) => {
  await installRunState(page, cursesPhase4Fixture('roll-playback'), 'sequenced');
  await enterRun(page);
  const visual = page.getByTestId('rive-die-0');
  await expect(visual).toHaveAttribute('data-rive-initialized', 'true');
  await beginTrace(page, 'rive-die-0');
  await page.getByTestId('flame-die-0').locator('.die-selection-target').click();
  await page.getByTestId('manual-reroll').click();
  await expect(page.getByText(/^EVENT \d+ \/ \d+$/)).toHaveCount(0, { timeout: 20_000 });
  const entries = await trace(page);
  const combined = entries.filter(entry => entry.cues.includes('triggerPandora') && entry.cues.includes('triggerDiminished'));
  expect(new Set(combined.map(entry => entry.beat)).size).toBe(1);
  expect(await applied(visual)).toMatchObject({ targetFace: 9, pandoraLevel: 3, diminishedLevel: 5 });
});

test('all Brittle dice repair on one beat before Round Summary', async ({ page }) => {
  await installRunState(page, cursesPhase4Fixture('repair-playback'), 'sequenced');
  await enterRun(page);
  await expect(page.getByTestId('rive-die-0')).toHaveAttribute('data-rive-initialized', 'true');
  await expect(page.getByTestId('rive-die-1')).toHaveAttribute('data-rive-initialized', 'true');
  await beginTrace(page, 'rive-die-0');
  await page.getByTestId('scorecard-row-pair').click();
  await page.getByTestId('play-action').click();
  const repairBeat = page.getByTestId('rive-die-0').filter({ has: page.locator('canvas') });
  await expect.poll(async () => (await repairBeat.getAttribute('data-rive-beat'))?.endsWith(':BRITTLE_REPAIRED') ?? false,
    { timeout: 20_000 }).toBe(true);
  expect(await applied(page.getByTestId('rive-die-0'))).toMatchObject({ brittleBroken: false });
  expect(await applied(page.getByTestId('rive-die-1'))).toMatchObject({ brittleBroken: false });
  await page.waitForTimeout(180);
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, '04-brittle-repair-beat-desktop.png'), fullPage: true });
  await expect(page.getByTestId('round-summary')).toBeVisible({ timeout: 20_000 });
  const states = (await trace(page)).map(entry => entry.applied.brittleBroken);
  expect(states).toContain(true);
  expect(states.at(-1)).toBe(false);
});

test('Forge and Hexer previews receive the committed combined Curse identity without transient cues', async ({ page }) => {
  const forge = cursesPhase2Fixture('cursed-consolidation');
  await installRunState(page, forge);
  await enterRun(page);
  const result = page.getByTestId('forge-result-preview').locator('.rive-die-visual');
  await expect(result).toHaveAttribute('data-rive-initialized', 'true');
  expect(await applied(result)).toMatchObject({ jealousLevel: 2, brittleLevel: 1, brittleBroken: false });
  await expect(result).toHaveAttribute('data-rive-cues', '');
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, '05-cursed-forge-preview-desktop.png'), fullPage: true });

  const manifestation = hexerFixture('manifest-open-roster', 'jealous');
  manifestation.roundPlayCount = 0;
  processHexerRound(manifestation, fixed, false);
  manifestation.phase = 'hexer';
  await installRunState(page, manifestation);
  await enterRun(page);
  await expect(page.getByTestId('hexer-reveal')).toBeVisible();
  const reveal = page.getByTestId('hexer-reveal').locator('.rive-die-visual');
  await expect(reveal).toHaveAttribute('data-rive-initialized', 'true');
  expect(await applied(reveal)).toMatchObject({ jealousLevel: 1, brittleLevel: 0 });
  await expect(reveal).toHaveAttribute('data-rive-cues', '');
  await page.waitForTimeout(700);
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, '06-hexer-manifestation-desktop.png'), fullPage: true });

  const affliction = hexerFixture('affliction', 'brittle');
  affliction.roundPlayCount = 0;
  processHexerRound(affliction, fixed, false);
  affliction.phase = 'hexer';
  await installRunState(page, affliction);
  await enterRun(page);
  await expect(page.getByTestId('hexer-reveal')).toBeVisible();
  const afflictedReveal = page.getByTestId('hexer-reveal').locator('.rive-die-visual');
  await expect(afflictedReveal).toHaveAttribute('data-rive-initialized', 'true');
  expect(await applied(afflictedReveal)).toMatchObject({ brittleLevel: 2, brittleBroken: false });
  await page.waitForTimeout(700);
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, '07-hexer-affliction-desktop.png'), fullPage: true });
});

test('the full Cursed roster stays readable without horizontal overflow on mobile', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await installRunState(page, cursesPhase4Fixture('visual-roster'), 'instant');
  await enterRun(page);
  await expect(page.locator('[data-rive-contract="ready"]')).toHaveCount(7);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.waitForTimeout(250);
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, '08-cursed-roster-mobile.png'), fullPage: true });
});
