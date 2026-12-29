import { expect, test } from '@playwright/test';
import { newRun } from '../src/game/engine';
import { Resolver } from '../src/game/effects';
import { createCollectibleDie } from '../src/game/dice';
import { createDieEffect, resetDieRoundState } from '../src/game/specialDice';
import { rosterDice, syncActiveDiceProjection } from '../src/game/inventory';
import { placeFlameInstance } from '../src/game/flames';
import { resolveDieFinish } from '../src/game/dieFinish';
import type { GameState, SpecialDieType } from '../src/game/types';
import { enterRun, goToShopStage, installRunState } from './uiHelpers';

const fixed = { next: () => .2 };
function shopState(seed: string): GameState {
  const state = newRun(seed, fixed, { rulesRevision: 23 }).state;
  state.gold = 100;
  new Resolver(state, fixed).openShop();
  state.shop!.exitUnlocked = true;
  return state;
}
function setEffect(state: GameState, id: number, type: SpecialDieType, level = 1) {
  state.diceInventory.instances[id].effects = [createDieEffect(id, type, level)];
  syncActiveDiceProjection(state);
  state.dieRoundState = resetDieRoundState(rosterDice(state));
}
function opaqueCanvasBounds(canvas: HTMLCanvasElement) {
  const pixels = canvas.getContext('2d')!.getImageData(0, 0, canvas.width, canvas.height).data;
  let left = canvas.width; let top = canvas.height; let right = -1; let bottom = -1;
  for (let y = 0; y < canvas.height; y++) for (let x = 0; x < canvas.width; x++) {
    if (pixels[(y * canvas.width + x) * 4 + 3] < 8) continue;
    left = Math.min(left, x); top = Math.min(top, y); right = Math.max(right, x); bottom = Math.max(bottom, y);
  }
  return { width: canvas.width, height: canvas.height, left, top, right, bottom };
}

for (const viewport of [{ name: 'desktop', width: 1280, height: 900 }, { name: 'mobile', width: 390, height: 844 }]) {
  test(`${viewport.name} Forge slots share a height and names clear the painted dice and attachments`, async ({ page }) => {
    await page.setViewportSize(viewport);
    const state = shopState('forge-label-spacing');
    setEffect(state, 0, 'golden');
    setEffect(state, 1, 'conjoined');
    state.forgeUnlocked = true;
    await installRunState(page, state); await enterRun(page); await goToShopStage(page, 'forge');
    await page.getByTestId('collection-slot-roster-0').locator('.collection-slot-main').click();
    await page.getByTestId('forge-socket-a').click();
    const socketA = page.getByTestId('forge-socket-a');
    const socketB = page.getByTestId('forge-socket-b');
    await expect(socketA).toContainText('Golden');
    const goldenOnlyHeight = (await socketA.boundingBox())!.height;
    await page.getByTestId('collection-slot-roster-1').locator('.collection-slot-main').click();
    await page.getByTestId('forge-socket-b').click();
    await expect(socketB).toContainText('Conjoined');
    const slotHeight = (await socketA.boundingBox())!.height;
    expect((await socketB.boundingBox())!.height).toBe(slotHeight);
    expect((await page.getByTestId('forge-result-preview').boundingBox())!.height).toBe(slotHeight);

    for (const id of ['forge-socket-a', 'forge-socket-b', 'forge-result-preview']) {
      const slot = page.getByTestId(id);
      const canvas = slot.locator('canvas');
      await expect(slot.locator('.rive-die-visual')).toHaveAttribute('data-rive-initialized', 'true');
      await expect.poll(async () => {
        const pixels = await canvas.evaluate(opaqueCanvasBounds);
        const surface = await canvas.boundingBox();
        const name = await slot.locator('.collectible-die-visual + .mantine-Text-root').boundingBox();
        if (!surface || !name || pixels.bottom < 0) return -1;
        const paintedBottom = surface.y + surface.height * (pixels.bottom + 1) / pixels.height;
        return name.y - paintedBottom;
      }).toBeGreaterThanOrEqual(4);
    }
    await socketA.getByRole('button', { name: 'REMOVE' }).click();
    await expect(socketA).toContainText('Select or drag a Die here');
    expect((await socketB.boundingBox())!.height).toBe(goldenOnlyHeight);
  });

  test(`${viewport.name} fixed Storage aligns five columns with Roster`, async ({ page }) => {
    await page.setViewportSize(viewport);
    const state = shopState(`five-slots-${viewport.name}`);
    for (const [index, type] of (['golden', 'magic', 'clockwork'] as const).entries()) {
      const die = createCollectibleDie(state.diceInventory.nextDieId++, type);
      state.diceInventory.instances[die.id] = die; state.diceInventory.storage[index] = die.id;
    }
    await installRunState(page, state); await enterRun(page);
    await expect(page.locator('.collectible-die-visual.animated .rive-die-visual')).toHaveCount(11);
    await expect(page.locator('.collectible-die-visual.animated [data-rive-initialized="true"]')).toHaveCount(11);
    const storage = page.locator('.storage-grid .collection-slot');
    const roster = page.locator('.roster-grid .collection-slot');
    await expect(storage).toHaveCount(5); await expect(roster).toHaveCount(5);
    const storageGeometry = await storage.evaluateAll(elements => elements.map(element => { const rect = element.getBoundingClientRect(); return { x: rect.x, width: rect.width }; }));
    const rosterGeometry = await roster.evaluateAll(elements => elements.map(element => { const rect = element.getBoundingClientRect(); return { x: rect.x, width: rect.width }; }));
    storageGeometry.forEach((slot, index) => {
      expect(slot.x).toBeCloseTo(rosterGeometry[index].x, 0);
      expect(slot.width).toBeCloseTo(rosterGeometry[index].width, 0);
    });
    expect(await page.getByTestId('storage-strip').evaluate(element => getComputedStyle(element).overflowX)).not.toBe('auto');
    await page.screenshot({ path: test.info().outputPath(`collection-${viewport.name}.png`), fullPage: true });
  });

  test(`${viewport.name} selected Normal and multi-effect dice use the same lift primitive`, async ({ page }) => {
    await page.setViewportSize(viewport);
    const round = newRun(`selection-${viewport.name}`, fixed, { rulesRevision: 23 }).state;
    setEffect(round, 1, 'magnetic');
    round.diceInventory.instances[1].effects.push(createDieEffect(1, 'golden'));
    syncActiveDiceProjection(round); round.dieRoundState = resetDieRoundState(rosterDice(round));
    await installRunState(page, round); await enterRun(page);
    await expect(page.getByTestId('dice-dock')).toBeVisible();
    for (const id of [0, 1]) {
      const die = page.getByTestId(`flame-die-${id}`).locator('.die');
      const rive = page.getByTestId(`rive-die-${id}`);
      await die.click(); await expect(die).toHaveClass(/is-die-selected/);
      await expect.poll(async () => JSON.parse(await rive.getAttribute('data-rive-values') ?? '{}').selected).toBe(true);
      if (viewport.name === 'desktop' && id === 1)
        await page.screenshot({ path: test.info().outputPath('selected-multi-effect-round.png'), fullPage: true });
      await die.click(); await expect(die).not.toHaveClass(/is-die-selected/);
      await expect.poll(async () => JSON.parse(await rive.getAttribute('data-rive-values') ?? '{}').selected).toBe(false);
    }
  });
}

test('Shop uses clickable tabs, local Back history, global currency, and no duplicate dice tray', async ({ page }) => {
  const state = shopState('shop-tabs-ui');
  state.temper = 12; state.forgeUnlocked = true;
  placeFlameInstance(state, 'ultimate', 0);
  await installRunState(page, state); await enterRun(page);
  await expect(page.getByRole('tablist')).toBeVisible();
  await expect(page.getByTestId('shop-stage-shop')).toHaveAttribute('data-active', 'true');
  await expect(page.getByText(/REROLL ALL DICE/i)).toHaveCount(0);
  await expect(page.getByRole('button', { name: /REFRESH DICE OFFERS/i })).toBeVisible();
  await expect(page.getByTestId('stat-gold')).toBeVisible();
  await expect(page.getByTestId('stat-gold')).toHaveAttribute('aria-label', 'Gold 100');
  await expect(page.getByTestId('stat-gold').locator('.currency-symbol')).toHaveText('G');
  await expect(page.getByTestId('stat-temper')).toHaveAttribute('aria-label', 'Temper 12');
  await expect(page.getByTestId('stat-temper').locator('.currency-symbol')).toHaveText('T');
  await expect(page.getByTestId('shop-stage-gold')).toHaveCount(0);
  await expect(page.getByTestId('shop-stage-temper')).toHaveCount(0);
  await expect(page.getByTestId('dice-dock')).toHaveCount(0);
  const firstOffer = page.locator('.dice-offer').first();
  const firstOfferRive = firstOffer.locator('.rive-die-visual');
  await expect(firstOfferRive).toHaveAttribute('data-rive-initialized', 'true');
  expect(JSON.parse(await firstOfferRive.getAttribute('data-rive-values') ?? '{}')).toMatchObject({
    previewMode: true, size: 100,
  });
  expect(JSON.parse(await firstOfferRive.getAttribute('data-rive-applied-values') ?? '{}').rollId).toBe(0);
  await firstOffer.locator('.dice-offer-info').click();
  const offerDetails = page.getByRole('dialog', { name: 'DIE DETAILS' });
  await expect(offerDetails.locator('.rive-die-visual')).toHaveAttribute('data-rive-initialized', 'true');
  expect(JSON.parse(await offerDetails.locator('.rive-die-visual').getAttribute('data-rive-values') ?? '{}').size).toBe(100);
  await offerDetails.getByRole('button', { name: 'CLOSE', exact: true }).click();
  await goToShopStage(page, 'forge'); await expect(page.getByTestId('forge-shop')).toBeVisible();
  await expect(page.getByTestId('shop-back')).toHaveText('BACK');
  await expect(page.getByTestId('dice-dock')).toHaveCount(0);
  await goToShopStage(page, 'train'); await expect(page.getByTestId('shop-back')).toHaveText('BACK');
  await expect(page.getByTestId('dice-dock')).toHaveCount(0);
  await goToShopStage(page, 'flames'); await expect(page.getByTestId('shop-back')).toHaveText('BACK');
  await expect(page.getByTestId('dice-dock')).toHaveCount(0);
  await page.getByTestId('shop-back').click(); await expect(page.getByTestId('training-shop')).toBeVisible();
  await page.getByTestId('shop-back').click(); await expect(page.getByTestId('forge-shop')).toBeVisible();
  await page.getByTestId('shop-back').click(); await expect(page.getByTestId('dice-shop')).toBeVisible();
  const remountedOfferRive = page.locator('.dice-offer').first().locator('.rive-die-visual');
  await expect(remountedOfferRive).toHaveAttribute('data-rive-initialized', 'true');
  expect(JSON.parse(await remountedOfferRive
    .getAttribute('data-rive-applied-values') ?? '{}')).toMatchObject({ previewMode: true, rollId: 0 });
  const remountedCanvas = remountedOfferRive.locator('canvas');
  const settledFrames: string[] = [];
  for (const delay of [0, 180, 520]) {
    if (delay) await page.waitForTimeout(delay);
    settledFrames.push(await remountedCanvas.evaluate(canvas => (canvas as HTMLCanvasElement).toDataURL()));
  }
  expect(new Set(settledFrames).size).toBe(1);
  await goToShopStage(page, 'flames');
  await page.getByTestId('shop-back').click(); await expect(page.getByTestId('dice-shop')).toBeVisible();
});

test('Conjoined Shop offers retain transparent canvas room below their attachment', async ({ page }, testInfo) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const state = shopState('conjoined-offer-canvas');
  state.shop!.offers[0] = { ...state.shop!.offers[0], dieType: 'conjoined', rarity: 'legendary', price: 40 };
  await installRunState(page, state); await enterRun(page);
  const offer = page.getByTestId(`dice-offer-${state.shop!.offers[0].id}`);
  const rive = offer.locator('.rive-die-visual');
  await expect(rive).toHaveAttribute('data-rive-initialized', 'true');
  const bounds = await rive.locator('canvas').evaluate(opaqueCanvasBounds);
  expect(bounds.bottom).toBeGreaterThan(bounds.top);
  expect(bounds.height - bounds.bottom - 1).toBeGreaterThanOrEqual(2);
  const surfaceBox = (await rive.locator('canvas').boundingBox())!;
  const buyBox = (await offer.locator('.dice-offer-buy').boundingBox())!;
  const paintedBottom = surfaceBox.y + surfaceBox.height * (bounds.bottom + 1) / bounds.height;
  expect(buyBox.y - paintedBottom).toBeGreaterThanOrEqual(4);
  expect(await offer.evaluate(element => {
    const footprint = element.querySelector('.collectible-die-visual')!.getBoundingClientRect();
    const surface = element.querySelector('.rive-die-visual')!.getBoundingClientRect();
    return surface.width > footprint.width && getComputedStyle(element).overflow === 'visible';
  })).toBe(true);
  await page.screenshot({ path: testInfo.outputPath('conjoined-offer-unclipped.png'), fullPage: true });
});

test('Forge uses the compact equation and click-placement without committing invalid destinations', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const state = shopState('forge-ui');
  setEffect(state, 0, 'bonus', 2); setEffect(state, 1, 'bonus', 1);
  state.temper = 20; state.forgeUnlocked = true;
  await installRunState(page, state); await enterRun(page); await goToShopStage(page, 'forge');
  await page.getByTestId('collection-slot-roster-0').locator('.collection-slot-main').click();
  await expect.poll(async () => JSON.parse(await page.getByTestId('rive-die-collection-roster-0-0')
    .getAttribute('data-rive-values') ?? '{}').selected).toBe(true);
  await page.getByTestId('forge-socket-a').click();
  await page.getByTestId('collection-slot-roster-1').locator('.collection-slot-main').click();
  await page.getByTestId('forge-socket-b').click();
  await expect(page.locator('.forge-staged')).toHaveCount(2);
  await expect(page.getByTestId('forge-shop')).toContainText('Choose two Dice to combine');
  await expect(page.getByTestId('forge-shop')).not.toContainText('INGREDIENT 1');
  await expect(page.getByTestId('forge-shop')).not.toContainText('TRUE FORGE');
  await expect(page.getByTestId('forge-result-preview')).toBeVisible();
  await expect(page.getByTestId('forge-socket-a').locator('.rive-die-visual')).toHaveAttribute('data-rive-initialized', 'true');
  await expect(page.getByTestId('forge-socket-b').locator('.rive-die-visual')).toHaveAttribute('data-rive-initialized', 'true');
  await expect(page.getByTestId('forge-result-preview').locator('.rive-die-visual')).toHaveAttribute('data-rive-initialized', 'true');
  for (const socket of ['forge-socket-a', 'forge-socket-b']) {
    expect(JSON.parse(await page.getByTestId(socket).locator('.rive-die-visual')
      .getAttribute('data-rive-values') ?? '{}').size).toBe(100);
  }
  expect(JSON.parse(await page.getByTestId('forge-result-preview').locator('.rive-die-visual')
    .getAttribute('data-rive-values') ?? '{}').size).toBe(100);
  await expect(page.getByTestId('forge-preview')).toContainText('3T');
  await page.screenshot({ path: test.info().outputPath('forge-preview-mobile.png'), fullPage: true });
  await page.getByTestId('forge-result-preview').click();
  await page.getByTestId('collection-slot-roster-2').locator('.collection-slot-main').click();
  await expect(page.locator('.forge-staged')).toHaveCount(2);
  await expect(page.getByTestId('stat-temper')).toContainText('20');
  await page.getByTestId('collection-slot-storage-0').locator('.collection-slot-main').click();
  await expect(page.getByTestId('forge-shop')).toBeVisible();
  await expect(page.getByTestId('stat-temper')).toContainText('17');
  await expect(page.locator('.forge-staged')).toHaveCount(0);
  await expect(page.getByTestId('collection-slot-storage-0')).toContainText('Bonus III');
  await expect(page.getByTestId('shop-back')).toBeVisible();
  expect(await page.getByTestId('forge-shop').evaluate(element => element.scrollWidth <= element.clientWidth)).toBe(true);
  await page.screenshot({ path: test.info().outputPath('forge-mobile.png'), fullPage: true });
});

test('Normal dice forge into Basic II through direct result dragging', async ({ page }) => {
  const state = shopState('basic-drag-forge');
  state.temper = 10; state.forgeUnlocked = true;
  await installRunState(page, state); await enterRun(page); await goToShopStage(page, 'forge');
  await page.getByTestId('collection-slot-roster-0').locator('.collection-slot-main').click();
  await page.getByTestId('forge-socket-a').click();
  await page.getByTestId('collection-slot-roster-1').locator('.collection-slot-main').click();
  await page.getByTestId('forge-socket-b').click();
  await expect(page.getByTestId('forge-result-preview')).toContainText('Basic II');
  await page.getByTestId('forge-result-preview').dragTo(page.getByTestId('collection-slot-roster-2'));
  await expect(page.locator('.forge-staged')).toHaveCount(2);
  await expect(page.getByTestId('stat-temper')).toContainText('10');
  await page.getByTestId('forge-result-preview').dragTo(page.getByTestId('collection-slot-roster-0'));
  await expect(page.locator('.forge-staged')).toHaveCount(0);
  await expect(page.getByTestId('collection-slot-roster-0')).toContainText('Basic II');
  await expect(page.getByTestId('stat-temper')).toContainText('8');
});

test('Forge preview, placed result, and next-round die share one permanent finish', async ({ page }, testInfo) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  const state = shopState('forge-finish-parity');
  setEffect(state, 0, 'vintage', 1);
  state.diceInventory.instances[0].effects.push(createDieEffect(0, 'golden', 1));
  setEffect(state, 1, 'clockwork', 1);
  state.diceInventory.instances[1].effects.push(createDieEffect(1, 'hitchhiker', 1));
  const expectedFinish = resolveDieFinish({ effects: [
    ...state.diceInventory.instances[0].effects,
    ...state.diceInventory.instances[1].effects,
  ] });
  syncActiveDiceProjection(state);
  state.dieRoundState = resetDieRoundState(rosterDice(state));
  state.temper = 10_000;
  state.forgeUnlocked = true;
  await installRunState(page, state);
  await enterRun(page);
  await goToShopStage(page, 'forge');
  await page.getByTestId('collection-slot-roster-0').locator('.collection-slot-main').click();
  await page.getByTestId('forge-socket-a').click();
  await page.getByTestId('collection-slot-roster-1').locator('.collection-slot-main').click();
  await page.getByTestId('forge-socket-b').click();

  const preview = page.getByTestId('forge-result-preview').locator('.collectible-die-visual');
  await expect(preview).toHaveAttribute('data-finish-mode', '1');
  await expect(preview).toHaveAttribute('data-finish-stops', '4');
  const previewRive = preview.locator('.rive-die-visual');
  await expect(previewRive).toHaveAttribute('data-rive-initialized', 'true');
  await expect(previewRive).toHaveAttribute('data-rive-surface', 'contained');
  const previewFinish = JSON.parse(await previewRive.getAttribute('data-rive-values') ?? '{}');
  expect(previewFinish).toMatchObject({
    dieColor: expectedFinish.dieColor,
    pipColor: expectedFinish.pipColor,
    gradientColor2: expectedFinish.gradientColor2,
    gradientColor3: expectedFinish.gradientColor3,
    gradientColor4: expectedFinish.gradientColor4,
    gradientColorCount: expectedFinish.gradientColorCount,
    gradientMode: expectedFinish.gradientMode,
    foilStrength: expectedFinish.foilStrength,
  });
  await page.screenshot({ path: testInfo.outputPath('forge-custom-gradient-preview.png'), fullPage: true });

  await page.getByTestId('forge-result-preview').dragTo(page.getByTestId('collection-slot-roster-0'));
  const result = page.getByTestId('collection-slot-roster-0').locator('.collectible-die-visual');
  await expect(result).toHaveAttribute('data-finish-mode', '1');
  await expect(result).toHaveAttribute('data-finish-stops', '4', { timeout: 15_000 });
  const resultRive = result.locator('.rive-die-visual');
  await expect(resultRive).toHaveAttribute('data-rive-initialized', 'true');
  const resultFinish = JSON.parse(await resultRive.getAttribute('data-rive-values') ?? '{}');
  for (const key of ['dieColor', 'pipColor', 'gradientColor2', 'gradientColor3', 'gradientColor4',
    'gradientColorCount', 'gradientMode', 'foilStrength']) expect(resultFinish[key]).toEqual(previewFinish[key]);
  const resultId = await page.getByTestId('collection-slot-roster-0').getAttribute('data-die-id');
  expect(resultId).not.toBeNull();
  await page.screenshot({ path: testInfo.outputPath('forge-custom-gradient-result.png'), fullPage: true });

  await goToShopStage(page, 'train');
  await page.getByTestId('shop-progression-action').click();
  await page.getByRole('button', { name: 'START ROUND' }).click();
  await expect(page.getByTestId('dice-dock')).toBeVisible({ timeout: 20_000 });
  if (await page.getByTestId('run-map-transition').count()) {
    // The map also auto-continues; tolerate it disappearing between the count
    // and click when this spec shares a busy browser worker.
    await page.getByTestId('run-map-transition').getByRole('button', { name: 'Continue' })
      .click({ timeout: 2_000 }).catch(() => undefined);
  }
  await expect(page.getByTestId('run-map-transition')).toHaveCount(0, { timeout: 10_000 });
  await expect(page.getByTestId('chapter-splash')).toHaveCount(0, { timeout: 10_000 });
  await expect(page.getByTestId('scorecard-row-chance')).toBeVisible();
  const roundDie = page.getByTestId(`flame-die-${resultId}`).locator('.die');
  const roundRive = roundDie.getByTestId(`rive-die-${resultId}`);
  await expect(roundRive).toHaveAttribute('data-rive-initialized', 'true');
  const roundFinish = JSON.parse(await roundRive.getAttribute('data-rive-values') ?? '{}');
  expect(roundFinish).toMatchObject({
    dieColor: expectedFinish.dieColor,
    pipColor: expectedFinish.pipColor,
    gradientColor2: expectedFinish.gradientColor2,
    gradientColor3: expectedFinish.gradientColor3,
    gradientColor4: expectedFinish.gradientColor4,
    gradientColorCount: expectedFinish.gradientColorCount,
    gradientMode: expectedFinish.gradientMode,
    foilStrength: expectedFinish.foilStrength,
  });
  await page.screenshot({ path: testInfo.outputPath('forge-custom-gradient-gameplay.png'), fullPage: true });
});

test('special icons are labels outside the pip field and multi-effect gradients remain readable', async ({ page }) => {
  const state = shopState('effect-visuals');
  setEffect(state, 0, 'magic', 2);
  state.diceInventory.instances[0].effects.push(createDieEffect(0, 'golden', 3), createDieEffect(0, 'mirror', 1));
  syncActiveDiceProjection(state);
  await installRunState(page, state); await enterRun(page);
  const card = page.getByTestId('collection-slot-roster-0');
  await expect(card.locator('.die-type-icon')).toHaveCount(3);
  await expect(card.locator('.collectible-die-visual .die-type-icon')).toHaveCount(0);
  const rive = card.locator('.collectible-die-visual .rive-die-visual');
  await expect(rive).toHaveAttribute('data-rive-initialized', 'true');
  const values = JSON.parse(await rive.getAttribute('data-rive-values') ?? '{}');
  expect(values).toMatchObject({ gradientColorCount: 3, gradientMode: 3, magicUsesRemaining: 2 });
  await expect(card.locator('.collectible-die-visual')).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
  await page.screenshot({ path: test.info().outputPath('multi-effect-collection.png'), fullPage: true });
});
