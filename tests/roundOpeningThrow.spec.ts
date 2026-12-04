import { expect, test, type Page } from '@playwright/test';
import { dispatch, newRun } from '../src/game/engine';
import { syncActiveDiceProjection } from '../src/game/inventory';
import { createDieEffect, resetDieRoundState } from '../src/game/specialDice';
import { activeFace } from '../src/game/dice';
import { handOptions } from '../src/game/hands';
import { enterRun, installRunState, openGameMenu, readRunState } from './uiHelpers';

function openingShopState(seed: string) {
  let state = newRun(seed).state;
  state.target = 1n;
  state.stats.rounds.at(-1)!.target = 1n;
  const chance = handOptions(state.dice, state.consumed).find(option => option.id === 'chance')!;
  state = dispatch(state, { type: 'PLAY', hand: 'chance', dieIds: chance.combinations[0] }).state;
  expect(state.phase).toBe('roundSummary');
  state = dispatch(state, { type: 'CONTINUE_ROUND_SUMMARY' }).state;
  expect(state.phase).toBe('shop');
  if (state.shop?.exitUnlocked === false) state = dispatch(state, { type: 'UNLOCK_SHOP_EXIT' }).state;
  if (state.shop?.stage === 'shop') state = dispatch(state, { type: 'SET_SHOP_STAGE', stage: 'train' }).state;

  const clockwork = state.diceInventory.instances[0];
  clockwork.effects = [createDieEffect(clockwork.id, 'clockwork', 1)];
  syncActiveDiceProjection(state);
  state.dieRoundState = resetDieRoundState(Object.values(state.diceInventory.instances));

  const firstPreview = dispatch(structuredClone(state), { type: 'NEXT_ROUND' }).state;
  const repeatedId = 1;
  state.diceInventory.instances[repeatedId].value = firstPreview.dice.find(die => die.id === repeatedId)!.value;
  syncActiveDiceProjection(state);
  const expected = dispatch(structuredClone(state), { type: 'NEXT_ROUND' });
  expect(activeFace(state.dice.find(die => die.id === repeatedId)!).rank)
    .toBe(activeFace(expected.state.dice.find(die => die.id === repeatedId)!).rank);
  return { state, expected: expected.state, repeatedId, clockworkId: clockwork.id };
}

async function installOpeningTrace(page: Page) {
  await page.evaluate(() => {
    type Entry = { dieId: string; phase: string; beat: string; cues: string; time: number;
      values: Record<string, number | boolean> };
    type FlightEntry = { dieId: string; phase: 'start' | 'end'; time: number; left: number;
      slotLeft: number; duration: string };
    const target = window as typeof window & { __openingTrace?: Entry[]; __openingFlightTrace?: FlightEntry[] };
    target.__openingTrace = [];
    target.__openingFlightTrace = [];
    const recordFlight = (phase: FlightEntry['phase'], animation: AnimationEvent) => {
      if (animation.animationName !== 'opening-die-flight'
        || !(animation.target instanceof HTMLElement)) return;
      const visual = animation.target;
      const slot = visual.closest<HTMLElement>('[data-die-id]');
      const die = slot?.querySelector<HTMLElement>('.die');
      target.__openingFlightTrace!.push({
        dieId: slot?.dataset.dieId ?? '', phase, time: performance.now(),
        left: visual.getBoundingClientRect().left,
        slotLeft: die?.getBoundingClientRect().left ?? slot?.getBoundingClientRect().left ?? 0,
        duration: getComputedStyle(visual).animationDuration,
      });
    };
    document.addEventListener('animationstart', event => recordFlight('start', event as AnimationEvent));
    document.addEventListener('animationend', event => recordFlight('end', event as AnimationEvent));
    const record = () => {
      for (const visual of document.querySelectorAll<HTMLElement>('[data-rive-opening-phase], [data-rive-cues]')) {
        const slot = visual.closest<HTMLElement>('[data-die-id]');
        const entry = {
          dieId: slot?.dataset.dieId ?? '',
          phase: visual.getAttribute('data-rive-opening-phase') ?? '',
          beat: visual.getAttribute('data-rive-beat') ?? '',
          cues: visual.getAttribute('data-rive-cues') ?? '',
          time: performance.now(),
          values: JSON.parse(visual.getAttribute('data-rive-applied-values') ?? '{}'),
        };
        const previous = target.__openingTrace!.at(-1);
        if (!previous || JSON.stringify(previous) !== JSON.stringify(entry)) target.__openingTrace!.push(entry);
      }
    };
    new MutationObserver(record).observe(document.documentElement, { subtree: true, childList: true, attributes: true,
      attributeFilter: ['data-rive-opening-phase', 'data-rive-beat', 'data-rive-cues', 'data-rive-applied-values'] });
    record();
  });
}

async function continueMap(page: Page) {
  const map = page.getByTestId('run-map-transition');
  await expect(map).toBeVisible();
  await page.getByTestId('run-action-row').getByRole('button', { name: 'Continue', exact: true }).click();
  await expect(map).toHaveCount(0);
}

test('fresh round throws resolved Rive dice once and preserves ordinary rerolls', async ({ page }) => {
  await page.setViewportSize({ width: 2560, height: 1392 });
  const fixture = openingShopState('opening-throw-clockwork');
  await installRunState(page, fixture.state, 'instant');
  await enterRun(page);
  await installOpeningTrace(page);
  const diagnosticStart = await page.evaluate(() => (window as typeof window & {
    __rollCallRiveFaceTrace?: { startedAt: number; limit: number; entries: unknown[] };
  }).__rollCallRiveFaceTrace);
  expect(diagnosticStart).toMatchObject({ limit: 256 });
  expect(diagnosticStart!.entries).toBeInstanceOf(Array);
  const slot = page.locator(`[data-die-id="${fixture.clockworkId}"]`);

  await page.getByRole('button', { name: 'NEXT ROUND', exact: true }).click();
  await expect(page.getByTestId('run-map-transition')).toBeVisible();
  await expect(page.locator('.scorecard-row[data-state="playable"]')).toHaveCount(0);
  const pendingRow = page.getByTestId('dice-dock').locator('.dice-row');
  await expect(pendingRow.locator('.die-wrap[data-opening-hidden="true"]'))
    .toHaveCount(fixture.expected.dice.length);
  await expect(slot).toHaveAttribute('data-opening-hidden', 'true');
  const pendingVisual = page.getByTestId(`rive-die-${fixture.clockworkId}`);
  await expect(pendingVisual).toHaveAttribute('data-rive-initialized', 'true');
  expect(JSON.parse(await pendingVisual.getAttribute('data-rive-applied-values') ?? '{}').initialRoll).toBe(false);
  const pendingCanvasFrame = await pendingVisual.locator('canvas')
    .evaluate(canvas => (canvas as HTMLCanvasElement).toDataURL());
  await continueMap(page);
  const row = page.getByTestId('dice-dock').locator('.dice-row');
  await expect(row).toHaveAttribute('data-opening-throw', /.+/);
  const flight = slot.locator('.die-flight-visual');
  await expect(flight).toHaveAttribute('data-opening-flight', /launch|flying/);
  await expect(page.locator('.scorecard-row[data-state="playable"]')).toHaveCount(0);
  await expect(slot).not.toHaveAttribute('data-opening-hidden', 'true');
  await expect(slot.locator('.die-selection-target')).toBeDisabled();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  const motionContract = await flight.evaluate(visual => {
    const arc = visual.querySelector<HTMLElement>('.die-flight-arc')!;
    const arcAnimation = arc.getAnimations().find(animation =>
      (animation as CSSAnimation).animationName === 'opening-die-arc');
    return {
      horizontalTiming: getComputedStyle(visual).animationTimingFunction,
      arcDuration: getComputedStyle(arc).animationDuration,
      arcFrames: (arcAnimation?.effect as KeyframeEffect | null)?.getKeyframes().map(frame => ({
        offset: frame.computedOffset, easing: frame.easing,
      })) ?? [],
    };
  });
  expect(motionContract.horizontalTiming).toBe('linear');
  expect(motionContract.arcDuration).toBe('0.6s');
  expect(motionContract.arcFrames).toEqual([
    { offset: 0, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' },
    { offset: .5, easing: 'cubic-bezier(0.64, 0, 0.78, 0)' },
    { offset: 1, easing: 'linear' },
  ]);
  const repeatedCanvas = page.getByTestId(`rive-die-${fixture.repeatedId}`).locator('canvas');
  const repeatedVisual = page.getByTestId(`rive-die-${fixture.repeatedId}`);
  await expect(repeatedVisual).toHaveAttribute('data-rive-view-model', 'DieVM');
  const propertyTypes = JSON.parse(await repeatedVisual.getAttribute('data-rive-property-types') ?? '{}');
  expect(propertyTypes.initialRoll).toBe('boolean');
  const openingCanvasFrame = await repeatedCanvas.evaluate(canvas => (canvas as HTMLCanvasElement).toDataURL());
  const slotAtLaunch = await slot.boundingBox();
  await page.waitForTimeout(120);
  const tumblingCanvasFrame = await repeatedCanvas.evaluate(canvas => (canvas as HTMLCanvasElement).toDataURL());
  expect(tumblingCanvasFrame).not.toBe(openingCanvasFrame);
  expect(tumblingCanvasFrame).not.toBe(pendingCanvasFrame);
  const slotDuring = await slot.boundingBox();
  expect(slotAtLaunch).not.toBeNull();
  expect(slotDuring).toEqual(slotAtLaunch);
  await expect(row).not.toHaveAttribute('data-opening-throw', /.+/, { timeout: 5_000 });
  await expect(row.locator('.die-wrap[data-opening-hidden="true"]')).toHaveCount(0);
  await expect(page.locator('.scorecard-row[data-state="playable"]')).not.toHaveCount(0);

  const flightTrace = await page.evaluate(() => (window as typeof window & { __openingFlightTrace?: Array<{
    dieId: string; phase: 'start' | 'end'; time: number; left: number; slotLeft: number; duration: string;
  }> }).__openingFlightTrace ?? []);
  const flightStarts = flightTrace.filter(entry => entry.phase === 'start');
  expect(flightStarts).toHaveLength(fixture.expected.dice.length);
  expect(flightStarts.every(entry => entry.duration === '0.6s')).toBe(true);
  expect(flightStarts.every(entry => entry.left - entry.slotLeft >= 55 && entry.left - entry.slotLeft <= 200),
    JSON.stringify(flightStarts)).toBe(true);
  for (const start of flightStarts) {
    const end = flightTrace.find(entry => entry.phase === 'end' && entry.dieId === start.dieId);
    expect(end).toBeDefined();
    expect(end!.time - start.time).toBeGreaterThanOrEqual(540);
  }

  const trace = await page.evaluate(() => (window as typeof window & { __openingTrace?: Array<{
    dieId: string; phase: string; beat: string; cues: string; time: number; values: Record<string, number | boolean>;
  }> }).__openingTrace ?? []);
  const clockworkLaunch = trace.filter(entry => entry.dieId === String(fixture.clockworkId)
    && entry.phase === 'launch' && entry.values.initialRoll === true);
  expect(new Set(clockworkLaunch.map(entry => entry.beat)).size).toBe(1);
  expect(clockworkLaunch[0].values.rollId).toBe(0);
  expect(clockworkLaunch[0].values.targetFace)
    .toBe(activeFace(fixture.expected.dice.find(die => die.id === fixture.clockworkId)!).rank);
  const repeatedLaunch = trace.find(entry => entry.dieId === String(fixture.repeatedId)
    && entry.phase === 'launch' && entry.values.initialRoll === true);
  expect(repeatedLaunch).toBeDefined();
  expect(repeatedLaunch!.values.rollId).toBe(0);

  const firstLaunchByDie = fixture.expected.dice.map(die => trace.find(entry => entry.dieId === String(die.id)
    && entry.phase === 'launch' && entry.values.initialRoll === true)).filter(entry => entry !== undefined);
  expect(firstLaunchByDie).toHaveLength(fixture.expected.dice.length);
  expect(firstLaunchByDie.every(entry => entry!.values.rollId === 0)).toBe(true);
  expect(firstLaunchByDie.every(entry => entry!.values.targetFace !== undefined)).toBe(true);
  for (let index = 1; index < firstLaunchByDie.length; index++)
    expect(firstLaunchByDie[index]!.time - firstLaunchByDie[index - 1]!.time).toBeGreaterThanOrEqual(35);

  const faceDiagnostics = await page.evaluate(() => (window as typeof window & {
    __rollCallRiveFaceTrace?: { entries: Array<Record<string, unknown>> };
  }).__rollCallRiveFaceTrace?.entries ?? []);
  const landed = faceDiagnostics.filter(entry => entry.kind === 'opening_landed');
  expect(landed).toHaveLength(fixture.expected.dice.length);
  expect(landed.every(entry => entry.mismatch === false
    && entry.engineResolvedFace === entry.targetAccepted
    && entry.targetAccepted === entry.committedFace)).toBe(true);
  for (const landing of landed) {
    const writes = faceDiagnostics.filter(entry => entry.kind === 'binding_write'
      && entry.instanceId === landing.instanceId && entry.commandKey === landing.commandKey);
    const target = writes.find(entry => entry.binding === 'targetFace' && entry.writeSucceeded === true);
    const initialRoll = writes.find(entry => entry.binding === 'initialRoll' && entry.attemptedValue === true
      && entry.writeSucceeded === true);
    expect(target).toBeDefined();
    expect(initialRoll).toBeDefined();
    expect(Number(target!.sequence)).toBeLessThan(Number(initialRoll!.sequence));
    expect(faceDiagnostics.filter(entry => entry.kind === 'binding_write'
      && entry.instanceId === landing.instanceId && entry.binding === 'initialFace'
      && entry.writeSucceeded === true)).toHaveLength(1);
  }

  await page.reload();
  await enterRun(page);
  await expect(page.locator('[data-opening-throw]')).toHaveCount(0);
  await installOpeningTrace(page);
  const resumedInitialFace = JSON.parse(await page.getByTestId(`rive-die-${fixture.clockworkId}`)
    .getAttribute('data-rive-applied-values') ?? '{}').initialFace;

  await slot.locator('.die-selection-target').click();
  await page.getByTestId('manual-reroll').click();
  await expect(page.getByText(/^EVENT \d+ \/ \d+$/)).toHaveCount(0, { timeout: 10_000 });
  const applied = JSON.parse(await page.getByTestId(`rive-die-${fixture.clockworkId}`)
    .getAttribute('data-rive-applied-values') ?? '{}');
  expect(applied.rollId).toBeGreaterThan(0);
  expect(applied.initialRoll).toBe(true);
  expect(applied.initialFace).toBe(resumedInitialFace);
  const rerollTrace = await page.evaluate(() => (window as typeof window & { __openingTrace?: Array<{
    dieId: string; cues: string;
  }> }).__openingTrace ?? []);
  expect(rerollTrace.some(entry => entry.dieId === String(fixture.clockworkId)
    && entry.cues.includes('triggerClockwork'))).toBe(true);
  const rerollDiagnostics = await page.evaluate(() => (window as typeof window & {
    __rollCallRiveFaceTrace?: { entries: Array<Record<string, unknown>> };
  }).__rollCallRiveFaceTrace?.entries ?? []);
  expect(rerollDiagnostics.some(entry => entry.kind === 'face_event'
    && entry.dieId === fixture.clockworkId && entry.eventType === 'DICE_REROLL_STARTED')).toBe(true);
});

test('refresh during the throw resumes settled without replay or horizontal overflow', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const fixture = openingShopState('opening-throw-refresh');
  await installRunState(page, fixture.state, 'instant');
  await enterRun(page);
  await page.getByRole('button', { name: 'NEXT ROUND', exact: true }).click();
  await expect(page.locator('.scorecard-row[data-state="playable"]')).toHaveCount(0);
  await continueMap(page);
  const flying = page.locator('.die-flight-visual[data-opening-flight="flying"]').first();
  await expect(flying).toBeVisible();
  await page.waitForTimeout(300);
  const flightBounds = await flying.boundingBox();
  expect(flightBounds).not.toBeNull();
  expect(flightBounds!.y).toBeGreaterThanOrEqual(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.reload();
  await enterRun(page);
  await expect(page.locator('[data-opening-throw]')).toHaveCount(0);
  await expect(page.locator('[data-opening-flight]')).toHaveCount(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  const saved = await readRunState(page);
  expect(saved?.round).toBe(fixture.expected.round);
  for (const die of fixture.expected.dice) {
    expect(saved?.dice.find(candidate => candidate.id === die.id)?.value).toBe(die.value);
    const face = activeFace(die).rank;
    const values = JSON.parse(await page.getByTestId(`rive-die-${die.id}`)
      .getAttribute('data-rive-applied-values') ?? '{}');
    expect(values).toMatchObject({ initialFace: face, targetFace: face, initialRoll: true });
  }
});

test('reduced motion renders the resolved opening faces directly', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const fixture = openingShopState('opening-throw-reduced');
  await installRunState(page, fixture.state, 'instant');
  await enterRun(page);
  await page.getByRole('button', { name: 'NEXT ROUND', exact: true }).click();
  await expect(page.locator('.scorecard-row[data-state="playable"]')).toHaveCount(0);
  await continueMap(page);
  await expect(page.locator('[data-opening-throw]')).toHaveCount(0);
  await expect(page.locator('[data-opening-flight]')).toHaveCount(0);
  await expect(page.getByText(/^EVENT \d+ \/ \d+$/)).toHaveCount(0, { timeout: 10_000 });
  await expect(page.locator('.scorecard-row[data-state="playable"]')).not.toHaveCount(0);
  const saved = await readRunState(page);
  expect(saved?.dice.map(die => die.value)).toEqual(fixture.expected.dice.map(die => die.value));
  for (const die of fixture.expected.dice) {
    const face = activeFace(die).rank;
    await expect.poll(async () => JSON.parse(await page.getByTestId(`rive-die-${die.id}`)
      .getAttribute('data-rive-applied-values') ?? '{}')).toMatchObject({
        targetFace: face,
        initialRoll: true,
      });
  }
});

test('an unavailable Rive asset settles the opening roll without a flight', async ({ page }) => {
  await page.route('**/*.riv', route => route.abort());
  const fixture = openingShopState('opening-throw-fallback');
  await installRunState(page, fixture.state, 'instant');
  await enterRun(page);
  await page.getByRole('button', { name: 'NEXT ROUND', exact: true }).click();
  await continueMap(page);
  await expect(page.locator('[data-opening-throw]')).toHaveCount(0);
  await expect(page.locator('[data-opening-flight]')).toHaveCount(0);
  await expect(page.locator('.dice-dock .pip-face')).toHaveCount(fixture.expected.dice.length);
  await expect(page.getByText(/^EVENT \d+ \/ \d+$/)).toHaveCount(0, { timeout: 10_000 });
  const saved = await readRunState(page);
  expect(saved?.dice.map(die => die.value)).toEqual(fixture.expected.dice.map(die => die.value));
});

test('Skip cancels pending throws and settles immediately', async ({ page }) => {
  const fixture = openingShopState('opening-throw-skip');
  await installRunState(page, fixture.state, 'normal');
  await enterRun(page);
  await page.getByRole('button', { name: 'NEXT ROUND', exact: true }).click();
  await continueMap(page);
  await expect(page.locator('.die-flight-visual[data-opening-flight="flying"]').first()).toBeVisible();
  await page.getByRole('button', { name: 'Skip playback', exact: true }).click();
  await expect(page.locator('[data-opening-throw]')).toHaveCount(0);
  await expect(page.locator('[data-opening-flight]')).toHaveCount(0);
  await page.waitForTimeout(800);
  await expect(page.locator('[data-opening-flight]')).toHaveCount(0);
});

test('leaving the round cancels the throw and resume stays settled', async ({ page }) => {
  const fixture = openingShopState('opening-throw-leave');
  await installRunState(page, fixture.state, 'instant');
  await enterRun(page);
  await page.getByRole('button', { name: 'NEXT ROUND', exact: true }).click();
  await continueMap(page);
  await expect(page.locator('.die-flight-visual[data-opening-flight="flying"]').first()).toBeVisible();
  const menu = await openGameMenu(page);
  await menu.getByRole('button', { name: 'Return to Title', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Roll Call Inferno', exact: true })).toBeVisible();
  await page.waitForTimeout(800);
  await enterRun(page);
  await expect(page.locator('[data-opening-throw]')).toHaveCount(0);
  await expect(page.locator('[data-opening-flight]')).toHaveCount(0);
  const saved = await readRunState(page);
  expect(saved?.dice.map(die => die.value)).toEqual(fixture.expected.dice.map(die => die.value));
});

test('a newly started Scenario uses the same opening throw', async ({ page }) => {
  await page.goto('/?speed=instant');
  await page.getByRole('button', { name: 'PLAY SCENARIOS', exact: true }).click();
  await page.getByRole('button', { name: 'View Extra Die! Scenario', exact: true }).click();
  await page.getByRole('button', { name: 'Start Extra Die!', exact: true }).click();
  await expect(page.getByTestId('run-map-transition')).toBeVisible();
  await expect(page.locator('.scorecard-row[data-state="playable"]')).toHaveCount(0);
  await expect(page.getByTestId('dice-dock').locator('.die-wrap[data-opening-hidden="true"]')).toHaveCount(6);
  await continueMap(page);
  const row = page.getByTestId('dice-dock').locator('.dice-row');
  await expect(row).toHaveAttribute('data-opening-throw', /.+/);
  await expect(row.locator('.die-flight-visual[data-opening-flight="flying"]')).toHaveCount(6);
  await expect(page.locator('.scorecard-row[data-state="playable"]')).toHaveCount(0);
  await expect(row).not.toHaveAttribute('data-opening-throw', /.+/, { timeout: 5_000 });
  await expect(page.locator('.scorecard-row[data-state="playable"]')).not.toHaveCount(0);
});

test('a newly started tutorial uses the same opening throw', async ({ page }) => {
  await page.goto('/?speed=instant');
  await page.getByRole('button', { name: 'PLAY TUTORIAL', exact: true }).click();
  await expect(page.getByTestId('run-map-transition')).toBeVisible();
  await expect(page.locator('.scorecard-row[data-state="playable"]')).toHaveCount(0);
  await expect(page.getByTestId('dice-dock').locator('.die-wrap[data-opening-hidden="true"]')).toHaveCount(5);
  await continueMap(page);
  const row = page.getByTestId('dice-dock').locator('.dice-row');
  await expect(row).toHaveAttribute('data-opening-throw', /.+/);
  await expect(row.locator('.die-flight-visual[data-opening-flight="flying"]')).toHaveCount(5);
  await expect(page.locator('.scorecard-row[data-state="playable"]')).toHaveCount(0);
  await expect(row).not.toHaveAttribute('data-opening-throw', /.+/, { timeout: 5_000 });
  await expect(page.locator('.scorecard-row[data-state="playable"]')).not.toHaveCount(0);
});
