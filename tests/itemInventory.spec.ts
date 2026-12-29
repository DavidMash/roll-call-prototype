import { expect, test, type Page } from '@playwright/test';
import { createCollectibleDie, reconcileDieRankPool } from '../src/game/dice';
import { newRun } from '../src/game/engine';
import { Resolver } from '../src/game/effects';
import { placeFlameInstance } from '../src/game/flames';
import { grantItem, increaseItemCapacity, itemEffect, itemDescription, ITEMS, ITEM_TYPES } from '../src/game/items';
import { rosterDice, syncActiveDiceProjection } from '../src/game/inventory';
import { createDieEffect, resetDieRoundState } from '../src/game/specialDice';
import type { GameState, ItemInstance, ItemType, RandomSource } from '../src/game/types';
import { enterRun, installRunState, readRunState } from './uiHelpers';

const fixed: RandomSource = { next: () => .8 };
const activeTypes = new Set<ItemType>([
  'littleInferno', 'lifeInsurance', 'hotIron', 'discountCard', 'andresHammer', 'infernoLure', 'hexerLure',
]);
const targetedTypes = new Set<ItemType>(['littleInferno', 'growthHormone', 'cloneMachine', 'firewood']);

function openShop(state: GameState): void {
  new Resolver(state, fixed).openShop();
  state.shop!.exitUnlocked = true;
}

function validItemState(type: ItemType, seed = `item-interface-${type}`, rulesRevision: GameState['rulesRevision'] = 23): { state: GameState; item: ItemInstance } {
  const state = newRun(seed, fixed, { rulesRevision: type === 'hexerLure' ? 10 : type === 'infernoLure' ? 14 : rulesRevision }).state;
  state.target = 1_000_000n;
  state.stats.rounds.at(-1)!.target = state.target;
  if (['discountCard', 'growthHormone', 'cloneMachine', 'andresHammer'].includes(type)) openShop(state);
  if (type === 'batteryPack') { placeFlameInstance(state, 'momentum', 100); state.chargeXMult = 2; }
  if (type === 'refreshment') state.consumed = ['ones'];
  if (type === 'rewinder' || type === 'growthHormone') {
    const die = state.diceInventory.instances[state.diceInventory.roster[0]!];
    const effect = createDieEffect(die.id, type === 'rewinder' ? 'flywheel' : 'bonus', 1);
    die.effects = [effect];
    reconcileDieRankPool(die);
    state.dieRoundState = resetDieRoundState(rosterDice(state));
    syncActiveDiceProjection(state);
    if (type === 'rewinder') state.dieRoundState[die.id].effects[effect.id].invocationsRemaining = 0;
  }
  if (type === 'infernoLure' || type === 'firewood') placeFlameInstance(state, 'missingPair', type === 'firewood' ? 80 : 100);
  if (type === 'hexerLure') state.hexer.activated = true;
  const item = grantItem(state, type);
  return { state, item };
}

async function load(page: Page, state: GameState, speed: 'sequenced' | 'instant' = 'instant') {
  await installRunState(page, state, speed);
  await enterRun(page);
  await expect(page.getByTestId('header-item-inventory')).toBeVisible();
}

async function openFirstItem(page: Page) {
  await page.getByTestId('item-slot-1').click();
  return page.getByRole('dialog', { name: 'ITEM INVENTORY' });
}

async function waitForItemState(page: Page, itemId: number, expected: 'active' | 'removed') {
  await expect.poll(async () => {
    const item = (await readRunState(page))?.itemInventory.slots.find(candidate => candidate?.id === itemId);
    return item?.state ?? 'removed';
  }).toBe(expected);
}

test('Tax Evasion describes four settlements at Camp and restores the active counter', async ({page}, info) => {
  const {state,item} = validItemState('taxEvasion');
  openShop(state);
  await installRunState(page,state);
  await enterRun(page);
  const modal = await openFirstItem(page);
  await expect(modal).toContainText('Double Interest and its cap for 4 Rounds.');
  await modal.getByRole('button',{name:'Use Tax Evasion'}).click();
  await waitForItemState(page,item.id,'active');
  await page.reload(); await enterRun(page);
  const restored = await openFirstItem(page);
  await expect(restored).toContainText('4 Round payouts remaining.');
  await page.screenshot({path:info.outputPath('tax-evasion.png')});
});

for (const type of [
  'batteryPack', 'emergencyPack', 'refreshment', 'rewinder', 'escapeRope', 'cherryBomb', 'lifeInsurance',
  'hotIron', 'discountCard', 'andresHammer', 'infernoLure', 'hexerLure',
] as const) {
  test(`${type} is described and immediately activated through the shared modal`, async ({ page }) => {
    const { state, item } = validItemState(type);
    await load(page, state);
    const modal = await openFirstItem(page);
    const card = modal.getByTestId(`inventory-item-${type}`);
    await expect(card.locator(`[data-item-icon="${type}"]`)).toBeVisible();
    await expect(card).toContainText(itemEffect(type, state));
    await card.getByRole('button', { name: 'Inspect ' + ITEMS[type].name }).click();
    const info = page.getByRole('dialog', { name: ITEMS[type].name, exact: true });
    await expect(info).toContainText(itemDescription(type, state));
    await page.keyboard.press('Escape');
    await expect(info).toBeHidden();
    await expect(card.getByRole('button', { name: `Use ${ITEMS[type].name}` })).toBeEnabled();
    await card.getByRole('button', { name: `Use ${ITEMS[type].name}` }).click();
    await expect(modal).toBeHidden();
    await waitForItemState(page, item.id, activeTypes.has(type) ? 'active' : 'removed');
  });
}

for (const type of ['littleInferno', 'growthHormone', 'cloneMachine', 'firewood'] as const) {
  test(`${type} uses a cancellable target preview and one authoritative confirmation`, async ({ page }) => {
    const { state, item } = validItemState(type);
    const dieId = state.diceInventory.roster[0]!;
    const flameId = state.flameSlots.find(flame => flame?.stage === 'ember')?.instanceId;
    await load(page, state);
    const modal = await openFirstItem(page);
    const card = modal.getByTestId(`inventory-item-${type}`);
    await expect(card).toContainText(itemEffect(type, state));
    await card.getByRole('button', { name: 'Inspect ' + ITEMS[type].name }).click();
    const info = page.getByRole('dialog', { name: ITEMS[type].name, exact: true });
    await expect(info).toContainText(itemDescription(type, state));
    await page.keyboard.press('Escape');
    await expect(info).toBeHidden();
    await card.getByRole('button', { name: `Use ${ITEMS[type].name}` }).click();
    const selection = page.getByTestId(`item-target-selection-${type}`);
    await expect(selection).toBeVisible();
    const target = type === 'littleInferno' ? selection.getByTestId('item-target-hand-ones')
      : type === 'firewood' ? selection.getByTestId(`item-target-ember-${flameId}`)
        : selection.getByTestId(`item-target-die-${dieId}`);
    await target.click();
    await expect(selection.getByTestId('item-target-preview')).toBeVisible();
    if (type === 'littleInferno') await expect(selection.getByTestId('item-target-preview')).toContainText('independent ×5 XMULT');
    if (type === 'growthHormone') {
      await expect(selection.getByTestId('item-target-preview')).toContainText('Bonus: Level 1 → 2');
      await expect(selection.getByTestId(`item-target-die-${state.diceInventory.roster[1]}`)).toBeDisabled();
      await page.screenshot({ path: 'artifacts/consumables/screenshots/phase-3/growth-hormone-target-preview-desktop.png', fullPage: true });
    }
    if (type === 'cloneMachine') await expect(selection.getByTestId('item-target-preview')).toContainText('Storage slot 1');
    if (type === 'firewood') await expect(selection.getByTestId('item-target-preview')).toContainText('Investment · 80 → 100 of 100');
    await selection.getByRole('button', { name: 'BACK TO ITEMS' }).click();
    await expect(modal.getByTestId(`inventory-item-${type}`)).toBeVisible();
    expect((await readRunState(page))!.itemInventory.slots.some(candidate => candidate?.id === item.id)).toBe(true);

    await modal.getByRole('button', { name: `Use ${ITEMS[type].name}` }).click();
    const secondSelection = page.getByTestId(`item-target-selection-${type}`);
    const secondTarget = type === 'littleInferno' ? secondSelection.getByTestId('item-target-hand-ones')
      : type === 'firewood' ? secondSelection.getByTestId(`item-target-ember-${flameId}`)
        : secondSelection.getByTestId(`item-target-die-${dieId}`);
    await secondTarget.click();
    await secondSelection.getByRole('button', { name: `Confirm ${ITEMS[type].name} target` }).click();
    await expect(page.getByTestId('item-inventory-modal')).toBeHidden();
    await waitForItemState(page, item.id, activeTypes.has(type) ? 'active' : 'removed');
  });
}

for (const revision of [8, 9] as const) test(`unavailable Items retain activation reasons and revision ${revision} sale rules`, async ({ page }) => {
  const { state } = validItemState('discountCard', 'item-unavailable-environment', revision);
  state.phase = 'round';
  state.shop = null;
  grantItem(state, 'batteryPack');
  state.maxCharge = state.chargeXMult;
  await load(page, state);
  const modal = await openFirstItem(page);
  await expect(modal.getByTestId('inventory-item-discountCard')).toContainText('only available at Camp');
  await expect(modal.getByTestId('inventory-item-discountCard').getByRole('button', { name: 'Use Discount Card' })).toBeDisabled();
  await expect(modal.getByTestId('inventory-item-batteryPack')).toContainText('Your maximum is ×1. Raise it by stoking a Flame that builds Charge.');
  await expect(modal.getByRole('button', {name:/discard|dispose/i})).toHaveCount(0);
  if (revision === 8) await expect(modal.getByRole('button', {name:/sell/i})).toHaveCount(0);
  else {
    await expect(modal.getByRole('button', {name:'Sell Discount Card for 5 Gold'})).toBeEnabled();
    await expect(modal.getByRole('button', {name:'Sell Battery Pack for 10 Gold'})).toBeEnabled();
  }
});

test('Clone Machine explains full Roster and Storage capacity through the player interface', async ({ page }) => {
  const { state } = validItemState('cloneMachine', 'clone-capacity-feedback');
  for (let index = 0; index < state.diceInventory.storage.length; index++) {
    const id = state.diceInventory.nextDieId++;
    state.diceInventory.instances[id] = createCollectibleDie(id);
    state.diceInventory.storage[index] = id;
  }
  await load(page, state);
  const modal = await openFirstItem(page);
  const card = modal.getByTestId('inventory-item-cloneMachine');
  await expect(card).toContainText('Your Roster and Storage are full.');
  await expect(card.getByRole('button', { name: 'Use Clone Machine' })).toBeDisabled();
});

test('an immediate item cannot activate twice from a double click', async ({ page }) => {
  const { state, item } = validItemState('emergencyPack', 'item-double-activation');
  const before = state.manualRerollsRemaining;
  await load(page, state);
  const modal = await openFirstItem(page);
  await modal.getByRole('button', { name: 'Use Emergency Pack' }).evaluate((button: HTMLElement) => {
    button.click(); button.click();
  });
  await waitForItemState(page, item.id, 'removed');
  await expect.poll(async () => (await readRunState(page))!.manualRerollsRemaining).toBe(before + 5);
});

test('active item status, refresh persistence, and Shop expiry remain visible in the header and modal', async ({ page }) => {
  const { state, item } = validItemState('discountCard', 'active-item-refresh-expiry');
  item.state = 'active'; item.active = { kind: 'discountCard', shopVisitId: state.shop!.visitId! };
  await load(page, state);
  await expect(page.getByTestId('item-slot-1')).toHaveAttribute('data-item-state', 'active');
  await expect((await openFirstItem(page)).getByText(/Active for this Camp visit/)).toBeVisible();
  await page.keyboard.press('Escape');
  await page.reload();
  await enterRun(page);
  await expect(page.getByTestId('item-slot-1')).toHaveAttribute('data-item-state', 'active');
  await page.getByTestId('shop-stage-train').click();
  await page.getByRole('button', { name: 'NEXT ROUND', exact: true }).click();
  await waitForItemState(page, item.id, 'removed');
});

test('keyboard opening focuses the selected item, traps focus, closes with Escape, and returns focus', async ({ page }) => {
  const { state } = validItemState('lifeInsurance', 'item-keyboard-focus');
  await load(page, state);
  const slot = page.getByTestId('item-slot-1');
  await slot.focus();
  await page.keyboard.press('Enter');
  const modal = page.getByTestId('item-inventory-modal');
  const card = modal.getByTestId('inventory-item-lifeInsurance');
  await expect(card).toBeFocused();
  await page.keyboard.press('Tab');
  expect(await page.evaluate(() => !!document.activeElement?.closest('[role="dialog"]'))).toBe(true);
  await page.keyboard.press('Escape');
  await expect(modal).toBeHidden();
  await expect(slot).toBeFocused();
});

test('every held, active, and empty header slot opens the same inventory dialog', async ({ page }) => {
  const state = visualState(5, 'partial');
  await load(page, state);
  for (let slot = 1; slot <= 5; slot++) {
    await page.getByTestId(`item-slot-${slot}`).click();
    await expect(page.getByRole('dialog', { name: 'ITEM INVENTORY' })).toBeVisible();
    await page.keyboard.press('Escape');
  }
});

test('reduced motion removes active glow animation while preserving active treatment', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const { state, item } = validItemState('lifeInsurance', 'item-reduced-motion');
  item.state = 'active'; item.active = { kind: 'lifeInsurance' };
  await load(page, state);
  const slot = page.getByTestId('item-slot-1');
  await expect(slot).toHaveAttribute('data-item-state', 'active');
  expect(await slot.evaluate(element => ({ animation: getComputedStyle(element).animationName,
    shadow: getComputedStyle(element).boxShadow }))).toMatchObject({ animation: 'none' });
  expect((await slot.evaluate(element => getComputedStyle(element).boxShadow))).not.toBe('none');
});

function visualState(capacity: 3 | 4 | 5, occupancy: 'empty' | 'partial' | 'full'): GameState {
  const state = newRun(`item-visual-${capacity}-${occupancy}`, fixed, { rulesRevision: 23 }).state;
  while (state.itemInventory.capacity < capacity) increaseItemCapacity(state);
  const types: ItemType[] = occupancy === 'empty' ? [] : occupancy === 'partial'
    ? ['batteryPack', 'lifeInsurance'] : ['batteryPack', 'lifeInsurance', 'cherryBomb', 'growthHormone', 'firewood'];
  for (const type of types.slice(0, capacity)) grantItem(state, type);
  if (occupancy !== 'empty') {
    const active = state.itemInventory.slots[1]!;
    active.state = 'active'; active.active = { kind: 'lifeInsurance' };
  }
  state.infernoRewards.upgrades.maxLives = 5;
  state.lives = 5;
  state.gold = 987_654_321;
  state.temper = 123_456_789;
  return state;
}

test('captures and validates empty, partial, full, active, and 3/4/5-slot desktop inventories', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  for (const fixture of [
    { capacity: 3 as const, occupancy: 'empty' as const, file: 'inventory-empty-3-desktop.png' },
    { capacity: 4 as const, occupancy: 'partial' as const, file: 'inventory-partial-active-4-desktop.png' },
    { capacity: 5 as const, occupancy: 'full' as const, file: 'inventory-full-active-5-desktop.png' },
  ]) {
    await load(page, visualState(fixture.capacity, fixture.occupancy));
    await expect(page.locator('.header-item-slot')).toHaveCount(fixture.capacity);
    await expect(page.getByTestId('item-inventory-compact')).toHaveCount(0);
    await expect(page.getByTestId('item-inventory-mobile')).toBeHidden();
    await page.screenshot({ path: `artifacts/consumables/screenshots/phase-3/${fixture.file}`, fullPage: true });
    if (fixture.occupancy !== 'empty') {
      await page.getByTestId('item-slot-2').click();
      await expect(page.getByTestId('inventory-item-lifeInsurance')).toContainText('ACTIVE');
      if (fixture.capacity === 4) await page.screenshot({ path: 'artifacts/consumables/screenshots/phase-3/inventory-active-modal-desktop.png', fullPage: true });
      await page.keyboard.press('Escape');
    }
  }
});

test('stressed header and modal remain usable at 320/375/430/768/1440 widths', async ({ page }) => {
  const state = visualState(5, 'full');
  for (const width of [320, 375, 430, 768, 1440]) {
    await page.setViewportSize({ width, height: width <= 430 ? 760 : 900 });
    await load(page, state);
    await expect(page.getByTestId('stat-gold')).toContainText('987,654,321');
    await expect(page.getByTestId('stat-temper')).toContainText('123,456,789');
    await expect(page.getByTestId('stat-lives')).toHaveAttribute('aria-label', '5 of 5 Hearts');
    await expect(page.getByTestId('item-inventory-compact')).toHaveCount(0);
    await expect(page.locator('.header-item-slot')).toHaveCount(5);
    const headerLayout = await page.locator('.top-hud').evaluate(header => {
      const bounds = header.getBoundingClientRect();
      const firstSlot = header.querySelector<HTMLElement>('.header-item-slot')!.getBoundingClientRect();
      return { height: bounds.height, slotWidth: firstSlot.width };
    });
    if (width <= 700) {
      await expect(page.getByTestId('stat-lives')).toContainText('5/5');
      await expect(page.getByTestId('item-slot-1')).toBeHidden();
      const mobileInventory = page.getByTestId('item-inventory-mobile');
      await expect(mobileInventory).toBeVisible();
      await expect(mobileInventory.locator('.mobile-item-indicator')).toHaveCount(width===320 ? 3 : width===375 ? 4 : 5);
      const overflow = mobileInventory.locator('.mobile-item-indicator.overflow');
      if(width<=375) await expect(overflow).toHaveText('+');
      else await expect(overflow).toHaveCount(0);
      expect(headerLayout.height).toBeLessThanOrEqual(60);
      await mobileInventory.click();
    } else {
      await expect(page.getByTestId('stat-lives')).toContainText('♥ ♥ ♥ ♥ ♥');
      await expect(page.getByTestId('item-inventory-mobile')).toBeHidden();
      await expect(page.getByTestId('item-slot-5')).toBeVisible();
      await page.getByTestId('item-slot-1').click();
    }
    if (width === 1440) {
      expect(headerLayout.height).toBeGreaterThanOrEqual(90);
      expect(headerLayout.slotWidth).toBeGreaterThanOrEqual(50);
    }
    await expect(page.getByRole('dialog', { name: 'ITEM INVENTORY' })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    if (width === 320) await page.screenshot({ path: 'artifacts/consumables/screenshots/phase-3/inventory-full-5-mobile-320.png', fullPage: true });
    await page.keyboard.press('Escape');
  }
});

test('playback blocks a second item while the first authoritative result is animating', async ({ page }) => {
  const { state } = validItemState('cherryBomb', 'item-playback-lock');
  grantItem(state, 'emergencyPack');
  await load(page, state, 'sequenced');
  let modal = await openFirstItem(page);
  await page.clock.install();
  await page.clock.pauseAt(await page.evaluate(() => Date.now()+500));
  await modal.getByRole('button', { name: 'Use Cherry Bomb' }).click();
  await page.getByTestId('item-slot-2').click();
  modal = page.getByTestId('item-inventory-modal');
  await expect(modal.getByTestId('inventory-item-emergencyPack')).toContainText('Wait for the action to finish.');
  await expect(modal.getByRole('button', { name: 'Use Emergency Pack' })).toBeDisabled();
});

test('ordinary catalog contains four targeted and sixteen non-targeted Items, with both Lures retired and Pelt exclusive to Quests', () => {
  expect(targetedTypes.size).toBe(4);
  expect(Object.values(ITEMS).filter(item => item.target).map(item => item.type).sort()).toEqual([...targetedTypes].sort());
  expect(ITEM_TYPES.filter(type => !ITEMS[type].target)).toHaveLength(16);
  expect(Object.values(ITEMS).filter(item => !ITEM_TYPES.includes(item.type)).map(item => item.type).sort()).toEqual(['hexerLure', 'infernoLure', 'pelt']);
  expect(ITEMS.pelt).toMatchObject({ discovery: 'quest', target: null, environments: [] });
});
