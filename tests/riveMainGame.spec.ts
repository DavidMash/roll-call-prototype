import { expect, test } from '@playwright/test';
import { createCollectibleDie } from '../src/game/dice';
import { grantItem } from '../src/game/items';
import { newRun } from '../src/game/engine';
import { rosterDice, syncActiveDiceProjection } from '../src/game/inventory';
import { createDieEffect, effectOf, effectRuntime, resetDieRoundState } from '../src/game/specialDice';
import type { EncounterDie } from '../src/game/types';
import { enterRun, installRunState, openGameMenu, readRunState } from './uiHelpers';

const encounterDie = (): EncounterDie => ({ id: -1, owner: 'boss', encounterId: 'test:rive', value: 1,
  faces: [1, 2, 3, 4, 5, 6, 7].map(rank => ({ rank: rank as EncounterDie['faces'][number]['rank'] })) });

interface RiveTraceEntry {
  id: string;
  beat: string;
  cues: string;
  applied: Record<string, number | boolean>;
}

async function beginRiveTrace(page: import('@playwright/test').Page, ids: string[]) {
  await page.evaluate(testIds => {
    const target = window as typeof window & { __mainRiveTrace?: RiveTraceEntry[] };
    target.__mainRiveTrace = [];
    const record = () => {
      for (const id of testIds) {
        const element = document.querySelector(`[data-testid="${id}"]`);
        if (!element) continue;
        const entry = {
          id,
          beat: element.getAttribute('data-rive-beat') ?? '',
          cues: element.getAttribute('data-rive-cues') ?? '',
          applied: JSON.parse(element.getAttribute('data-rive-applied-values') ?? '{}'),
        };
        const previous = target.__mainRiveTrace!.at(-1);
        if (!previous || previous.id !== entry.id || previous.beat !== entry.beat
          || previous.cues !== entry.cues || JSON.stringify(previous.applied) !== JSON.stringify(entry.applied))
          target.__mainRiveTrace!.push(entry);
      }
    };
    for (const id of testIds) {
      const element = document.querySelector(`[data-testid="${id}"]`);
      if (element) new MutationObserver(record).observe(element, { attributes: true,
        attributeFilter: ['data-rive-beat', 'data-rive-cues', 'data-rive-applied-values'] });
    }
    record();
  }, ids);
}

async function riveTrace(page: import('@playwright/test').Page): Promise<RiveTraceEntry[]> {
  return page.evaluate(() => (window as typeof window & { __mainRiveTrace?: RiveTraceEntry[] }).__mainRiveTrace ?? []);
}

const hasCue = (entry: Pick<RiveTraceEntry, 'cues'>, cue: string) => entry.cues.split(',').includes(cue);

async function visiblePipCount(die: import('@playwright/test').Locator) {
  return die.locator('canvas').evaluate(canvas => {
    const drawing = canvas as HTMLCanvasElement;
    const pixels = drawing.getContext('2d')!.getImageData(0, 0, drawing.width, drawing.height).data;
    const dark = new Uint8Array(drawing.width * drawing.height);
    const seen = new Uint8Array(dark.length);
    for (let index = 0; index < dark.length; index++) {
      const pixel = index * 4;
      if (pixels[pixel + 3] > 180 && pixels[pixel] < 45 && pixels[pixel + 1] < 45 && pixels[pixel + 2] < 45)
        dark[index] = 1;
    }
    const sizes: number[] = [];
    for (let index = 0; index < dark.length; index++) {
      if (!dark[index] || seen[index]) continue;
      seen[index] = 1;
      const pending = [index];
      let size = 0;
      while (pending.length) {
        const current = pending.pop()!;
        size++;
        const x = current % drawing.width;
        const y = Math.floor(current / drawing.width);
        for (const neighbor of [current - 1, current + 1, current - drawing.width, current + drawing.width]) {
          if (neighbor < 0 || neighbor >= dark.length || seen[neighbor] || !dark[neighbor]) continue;
          if (Math.abs((neighbor % drawing.width) - x) + Math.abs(Math.floor(neighbor / drawing.width) - y) !== 1) continue;
          seen[neighbor] = 1;
          pending.push(neighbor);
        }
      }
      sizes.push(size);
    }
    return sizes.filter(size => size >= 5 && size < 500).length;
  });
}

function animatedState() {
  const state = newRun('main-rive-round').state;
  state.target = 1_000_000_000n;
  state.stats.rounds.at(-1)!.target = state.target;
  state.dice.forEach((die, index) => { die.value = (index + 1) as 1 | 2 | 3 | 4 | 5; });
  const die = state.diceInventory.instances[2];
  die.effects = [createDieEffect(die.id, 'chameleon', 1), createDieEffect(die.id, 'magnetic', 1)];
  state.diceInventory.instances[3].effects = [createDieEffect(3, 'tank', 1)];
  syncActiveDiceProjection(state);
  state.dieRoundState = resetDieRoundState(rosterDice(state));
  effectRuntime(state.dieRoundState[3], effectOf(state.diceInventory.instances[3], 'tank'))!.tankDeployed = true;
  return state;
}

function cursedEightDiceState() {
  const state = newRun('main-rive-cursed-seven').state;
  for (let id = 5; id < 7; id++) {
    state.diceInventory.instances[id] = createCollectibleDie(id);
    state.diceInventory.roster.push(id);
  }
  state.diceInventory.nextDieId = 7;
  const cursed = encounterDie();
  cursed.value = 7;
  state.encounterDice = [cursed];
  syncActiveDiceProjection(state);
  state.dieRoundState = resetDieRoundState(rosterDice(state));
  return state;
}

test('main round defaults to direct animated dice and preserves the Classic fallback', async ({ page }, testInfo) => {
  const state = animatedState();
  await installRunState(page, state, 'instant');
  await enterRun(page);
  await expect(page.locator('[data-rive-instance="ready"]')).toHaveCount(5);
  await expect(page.locator('[data-rive-contract="ready"]')).toHaveCount(5);
  expect(await page.evaluate(() => performance.getEntriesByType('resource')
    .filter(entry => entry.name.includes('roll_call_dice') && entry.name.endsWith('.riv')).length)).toBe(1);
  await expect(page.locator('.dice-dock .die-id:visible')).toHaveCount(0);

  const forged = page.getByTestId('rive-die-2');
  await expect(forged).toHaveAttribute('data-rive-initialized', 'true');
  const propertyTypes = JSON.parse(await forged.getAttribute('data-rive-property-types') ?? '{}');
  expect(propertyTypes.previewMode).toBe('boolean');
  expect(propertyTypes.showNumbers).toBe('boolean');
  expect(propertyTypes.attachmentPresenceMask).toBe('number');
  expect(propertyTypes.tankDeployed).toBe('boolean');
  // The deployed export currently carries this exact authoring typo; the app
  // aliases its semantic triggerTankBudge cue to it.
  expect(propertyTypes.triggerTankBudget).toBe('trigger');
  expect(JSON.parse(await forged.getAttribute('data-rive-applied-values') ?? '{}')).toMatchObject({
    previewMode: false, showNumbers: false,
  });
  expect(JSON.parse(await forged.getAttribute('data-rive-applied-values') ?? '{}').attachmentPresenceMask).toBe(1);
  const pipsFrame = await forged.locator('canvas').evaluate(canvas => (canvas as HTMLCanvasElement).toDataURL());
  let menu = await openGameMenu(page);
  await menu.getByText('NUMERALS', { exact: true }).click();
  await page.keyboard.press('Escape');
  await expect.poll(async () => JSON.parse(await forged.getAttribute('data-rive-applied-values') ?? '{}').showNumbers)
    .toBe(true);
  await page.waitForTimeout(100);
  const numeralFrame = await forged.locator('canvas').evaluate(canvas => (canvas as HTMLCanvasElement).toDataURL());
  expect(numeralFrame).not.toBe(pipsFrame);
  menu = await openGameMenu(page);
  await menu.getByText('PIPS', { exact: true }).click();
  await page.keyboard.press('Escape');
  await expect.poll(async () => JSON.parse(await forged.getAttribute('data-rive-applied-values') ?? '{}').showNumbers)
    .toBe(false);
  const chrome = await page.locator('.die-selection-target').nth(2).evaluate(element => {
    const style = getComputedStyle(element);
    return { background: style.backgroundColor, border: style.borderColor, shadow: style.boxShadow };
  });
  expect(chrome).toEqual({ background: 'rgba(0, 0, 0, 0)', border: 'rgba(0, 0, 0, 0)', shadow: 'none' });

  await page.locator('.die-selection-target').nth(2).click();
  await expect.poll(async () => JSON.parse(await forged.getAttribute('data-rive-values') ?? '{}').selected).toBe(true);
  await page.getByTestId('manual-reroll').click();
  await expect.poll(async () => (await readRunState(page))?.manualRerollsRemaining, { timeout: 20_000 }).toBe(2);
  await expect(page.getByText(/^EVENT \d+ \/ \d+$/)).toHaveCount(0, { timeout: 20_000 });
  await expect(page.locator('.die-selection-target[aria-pressed="true"]')).toHaveCount(0);
  const persisted = await readRunState(page);
  const applied = JSON.parse(await forged.getAttribute('data-rive-applied-values') ?? '{}');
  expect(applied.targetFace).toBe(persisted!.dice.find(die => die.id === 2)!.faces[persisted!.dice.find(die => die.id === 2)!.value - 1].rank);
  await expect.poll(() => visiblePipCount(forged), { timeout: 5_000 }).toBe(applied.targetFace);
  await page.screenshot({ path: testInfo.outputPath('main-animated-round.png'), fullPage: true });

  await page.getByTestId('flame-die-2').getByRole('button', { name: /View details/ }).click();
  const animatedDetails = page.getByTestId('die-details-modal');
  const detailRive = animatedDetails.getByTestId('rive-die-face-detail-2');
  await expect(detailRive).toHaveAttribute('data-rive-initialized', 'true');
  expect(JSON.parse(await detailRive.getAttribute('data-rive-applied-values') ?? '{}')).toMatchObject({
    previewMode: true, showNumbers: false,
  });
  await animatedDetails.getByRole('button', { name: 'Close', exact: true }).click();

  const beforeToggle = await readRunState(page);
  menu = await openGameMenu(page);
  await menu.getByText('NUMERALS', { exact: true }).click();
  await expect.poll(async () => JSON.parse(await forged.getAttribute('data-rive-applied-values') ?? '{}').showNumbers)
    .toBe(true);
  await menu.getByText('CLASSIC', { exact: true }).click();
  await page.keyboard.press('Escape');
  await expect(page.locator('[data-testid^="rive-die-"]')).toHaveCount(0);
  await expect(page.locator('.dice-dock .die-number')).toHaveCount(5);
  menu = await openGameMenu(page);
  await menu.getByText('PIPS', { exact: true }).click();
  await page.keyboard.press('Escape');
  await expect(page.locator('.dice-dock .pip-face')).toHaveCount(5);
  expect(await readRunState(page)).toEqual(beforeToggle);

  await page.getByTestId('flame-die-2').getByRole('button', { name: /View details/ }).click();
  await expect(page.getByTestId('die-details-modal').locator('.rive-die-visual')).toHaveCount(0);
});

test('main playback targets scoring, Magnetic, Chameleon, and Tank cues on independent instances', async ({ page }) => {
  const state = animatedState();
  effectRuntime(state.dieRoundState[3], effectOf(state.diceInventory.instances[3], 'tank'))!.tankDeployed = false;
  await installRunState(page, state, 'sequenced');
  await enterRun(page);
  await expect(page.locator('[data-rive-instance="ready"]')).toHaveCount(5);

  await beginRiveTrace(page, ['rive-die-0', 'rive-die-1', 'rive-die-2', 'rive-die-3', 'rive-die-4']);
  await page.getByTestId('scorecard-row-ones').click();
  await page.getByTestId('play-action').click();
  await expect(page.getByText(/^EVENT \d+ \/ \d+$/)).toHaveCount(0, { timeout: 20_000 });
  const scored = await riveTrace(page);
  expect(scored.some(entry => entry.id === 'rive-die-0' && entry.cues.includes('triggerScoreAnimation'))).toBe(true);
  expect(scored.some(entry => entry.id !== 'rive-die-0' && entry.cues.includes('triggerScoreAnimation'))).toBe(false);
  const anchor = scored.find(entry => entry.id === 'rive-die-2' && entry.cues.includes('triggerMagnetic'));
  const subject = scored.find(entry => entry.id === 'rive-die-0' && entry.cues.includes('triggerMagneticSubject'));
  expect(anchor).toBeDefined();
  expect(subject).toBeDefined();
  expect(anchor!.beat).toBe(subject!.beat);
  await expect.poll(async () => {
    const applied = JSON.parse(await page.getByTestId('rive-die-2').getAttribute('data-rive-applied-values') ?? '{}');
    return { mask: applied.attachmentPresenceMask, uses: applied.magneticUsesRemaining };
  }).toEqual({ mask: 1, uses: 0 });

  await beginRiveTrace(page, ['rive-die-2']);
  await page.getByTestId('chameleon-action-2').click();
  await expect(page.getByText(/^EVENT \d+ \/ \d+$/)).toHaveCount(0, { timeout: 20_000 });
  const chameleon = await riveTrace(page);
  const chameleonCues = chameleon.filter(entry => entry.cues.includes('triggerChameleon'));
  expect(new Set(chameleonCues.map(entry => entry.beat)).size).toBe(1);
  expect(chameleonCues[0].applied.chameleonUsesRemaining).toBe(1);
  expect(chameleon.some(entry => entry.beat !== chameleonCues[0].beat
    && entry.applied.chameleonUsesRemaining === 0)).toBe(true);

  await beginRiveTrace(page, ['rive-die-3']);
  const tankAction = page.getByTestId('tank-action-3');
  await expect(tankAction).toBeEnabled();
  const tankActionSlotHeight = await tankAction.evaluate(element =>
    element.closest<HTMLElement>('.die-direct-action-slot')!.getBoundingClientRect().height);
  await tankAction.click();
  await expect(page.getByText(/^EVENT \d+ \/ \d+$/)).toHaveCount(0, { timeout: 20_000 });
  const deployment = await riveTrace(page);
  expect(deployment.some(entry => entry.applied.tankDeployed === false)).toBe(true);
  expect(deployment.some(entry => entry.applied.tankDeployed === true)).toBe(true);
  expect(deployment.some(entry => hasCue(entry, 'triggerTank'))).toBe(false);
  await expect(tankAction).toBeDisabled();
  await expect(tankAction).toHaveCSS('opacity', '0');
  expect(await tankAction.evaluate(element =>
    element.closest<HTMLElement>('.die-direct-action-slot')!.getBoundingClientRect().height))
    .toBe(tankActionSlotHeight);
  const tankLayers = await page.getByTestId('flame-die-3').evaluate(element => ({
    action: Number(getComputedStyle(element.querySelector<HTMLElement>('.die-direct-action-slot')!).zIndex),
    die: Number(getComputedStyle(element.querySelector<HTMLElement>('.die')!).zIndex),
    rowGap: Number.parseFloat(getComputedStyle(element).rowGap),
  }));
  expect(tankLayers.die).toBeGreaterThan(tankLayers.action);
  expect(tankLayers.rowGap).toBe(16);

  await beginRiveTrace(page, ['rive-die-3']);
  const rollIdBeforeBudge = Number(JSON.parse(await page.getByTestId('rive-die-3')
    .getAttribute('data-rive-applied-values') ?? '{}').rollId ?? 0);
  await page.getByTestId('flame-die-3').locator('.die-selection-target').click();
  await page.getByTestId('manual-reroll').click();
  await expect(page.getByText(/^EVENT \d+ \/ \d+$/)).toHaveCount(0, { timeout: 20_000 });
  const budge = await riveTrace(page);
  expect(new Set(budge.filter(entry => hasCue(entry, 'triggerTankBudge')).map(entry => entry.beat)).size).toBe(1);
  expect(budge.some(entry => hasCue(entry, 'triggerTank'))).toBe(false);
  expect(Number(budge.at(-1)?.applied.rollId ?? 0)).toBe(rollIdBeforeBudge);
  expect(budge.at(-1)?.applied).toMatchObject({ tankDeployed: true });

  await beginRiveTrace(page, ['rive-die-3']);
  await page.getByTestId('scorecard-row-chance').click();
  await page.getByTestId('play-action').click();
  await expect(page.getByText(/^EVENT \d+ \/ \d+$/)).toHaveCount(0, { timeout: 20_000 });
  const payout = await riveTrace(page);
  const tankCues = payout.filter(entry => hasCue(entry, 'triggerTank'));
  expect(new Set(tankCues.map(entry => entry.beat)).size).toBe(1);
  expect(tankCues[0].applied).toMatchObject({ tankDeployed: true });
});

test('the authored cursed state renders face seven in an eight-die mobile dock', async ({ page }, testInfo) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await installRunState(page, cursedEightDiceState(), 'instant');
  await enterRun(page);
  await expect(page.locator('[data-rive-instance="ready"]')).toHaveCount(8);
  const mobileGeometry = await page.locator('.dice-dock .die-selection-target').evaluateAll(elements => {
    const bounds = elements.map(element => element.getBoundingClientRect()).sort((left, right) => left.left - right.left);
    return {
      widths: bounds.map(bound => bound.width),
      gaps: bounds.slice(1).map((bound, index) => bound.left - bounds[index].right),
      dockHeight: document.querySelector<HTMLElement>('.dice-dock')!.getBoundingClientRect().height,
    };
  });
  expect(Math.max(...mobileGeometry.widths)).toBeLessThanOrEqual(56);
  expect(Math.min(...mobileGeometry.gaps)).toBeGreaterThanOrEqual(5);
  expect(mobileGeometry.dockHeight).toBeGreaterThanOrEqual(94);
  expect(mobileGeometry.dockHeight).toBeLessThanOrEqual(112);
  const mobileVisuals = page.locator('.dice-dock .rive-die-visual');
  await expect(mobileVisuals.first()).toHaveAttribute('data-rive-artboard-size', /.+/);
  const artboardSizes = await mobileVisuals.evaluateAll(elements =>
    elements.map(element => Number((element as HTMLElement).dataset.riveArtboardSize)));
  expect(Math.max(...artboardSizes)).toBeLessThanOrEqual(93);
  const cursed = page.getByTestId('rive-die--1');
  await expect(cursed).toHaveAttribute('data-rive-contract', 'ready');
  const values = JSON.parse(await cursed.getAttribute('data-rive-values') ?? '{}');
  expect(values).toMatchObject({ initialFace: 7, targetFace: 7, showNumbers: false });
  await expect.poll(() => visiblePipCount(cursed)).toBe(7);
  await page.screenshot({ path: testInfo.outputPath('main-eight-die-mobile-dock.png'), fullPage: true });
  await page.getByRole('button', { name: /^Cursed Die, face 7,/ }).click();
  await expect.poll(async () => JSON.parse(await cursed.getAttribute('data-rive-values') ?? '{}').selected).toBe(true);
  await page.getByTestId('cursed-die-slot').getByRole('button', { name: 'View details for Cursed Die' }).click();
  const cursedDetails = page.getByTestId('cursed-die-details-modal');
  await expect(cursedDetails.getByTestId('rive-die-cursed-detail--1-7')).toHaveAttribute('data-rive-initialized', 'true');
  await cursedDetails.getByRole('button', { name: 'Cursed Die face 1' }).click();
  await expect(cursedDetails.getByTestId('rive-die-cursed-detail--1-1')).toHaveAttribute('data-rive-initialized', 'true');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.screenshot({ path: testInfo.outputPath('main-cursed-face-seven-mobile.png'), fullPage: true });
});

test('a failed Rive load reports the fallback and leaves the Classic dock usable', async ({ page }) => {
  await page.route('**/*.riv', route => route.abort());
  await installRunState(page, newRun('main-rive-fallback').state, 'instant');
  await enterRun(page);
  await expect(page.locator('[data-testid^="rive-die-"]')).toHaveCount(0);
  await expect(page.locator('.dice-dock .pip-face')).toHaveCount(5);
  const menu = await openGameMenu(page);
  await expect(menu.getByText('Animated dice unavailable; using Classic dice.')).toBeVisible();
  await page.keyboard.press('Escape');
  await page.locator('.die-selection-target').first().click();
  await expect(page.locator('.die-selection-target').first()).toHaveAttribute('aria-pressed', 'true');
});

test('Rewinder restores the exhausted Clockwork on its original physical Die', async ({page},info) => {
  const state = newRun('rewinder-display').state;
  const die = state.diceInventory.instances[0];
  const effect = createDieEffect(die.id,'clockwork',1);
  die.effects = [effect];
  state.dieRoundState = resetDieRoundState(rosterDice(state));
  effectRuntime(state.dieRoundState[die.id],effect)!.clockworkRolls = 3;
  syncActiveDiceProjection(state);
  grantItem(state,'rewinder');
  await installRunState(page,state);
  await enterRun(page);
  const visual = page.getByTestId('rive-die-0');
  const applied = async () => JSON.parse(await visual.getAttribute('data-rive-applied-values') ?? '{}');
  await expect(visual.locator('canvas')).toBeVisible();
  await expect.poll(async () => (await applied()).clockworkUsesRemaining).toBe(0);
  const before = await applied();
  async function inspectClockwork(remaining: number, file: string) {
    await page.getByTestId('flame-die-0').getByRole('button',{name:/View details/}).click();
    const details = page.getByTestId('die-details-modal');
    await expect(details).toContainText('Controlled Rolls remaining');
    await expect(details).toContainText(remaining + ' / 3');
    await page.screenshot({path:info.outputPath(file)});
    await page.keyboard.press('Escape');
    await expect(details).toHaveCount(0);
  }
  await inspectClockwork(0,'clockwork-exhausted.png');
  await page.getByTestId('item-slot-1').click();
  await page.getByRole('button',{name:'Use Rewinder',exact:true}).click();
  await expect.poll(async () => (await applied()).clockworkUsesRemaining).toBe(3);
  expect(await applied()).toMatchObject({targetFace:before.targetFace,rollId:before.rollId});
  await page.keyboard.press('Escape');
  await inspectClockwork(3,'clockwork-restored.png');
  await page.reload(); await enterRun(page);
  await expect.poll(async () => (await applied()).clockworkUsesRemaining).toBe(3);
  expect((await readRunState(page))!.itemInventory.slots.every(slot => !slot)).toBe(true);
});
