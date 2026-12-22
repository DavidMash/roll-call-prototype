import { expect, test } from '@playwright/test';
import { cursesPhase2Fixture } from '../src/game/cursesPhase2Fixtures';
import { dieSellBreakdown, previewForge } from '../src/game/forge';
import { reconcileDieRankPool } from '../src/game/dice';
import { cleanupTemporaryBossFaces } from '../src/game/bosses';
import { placeFlameInstance } from '../src/game/flames';
import { createDieEffect, isCollectibleCursed } from '../src/game/specialDice';
import { enterRun, installRunState, readRunState } from './uiHelpers';

test('signed disposal uses SELL/REMOVE, confirms paid removal, and commits once', async ({ page }) => {
  const state = cursesPhase2Fixture('negative-removal');
  const cost = -dieSellBreakdown(state.diceInventory.instances[0]).total;
  await installRunState(page, state); await enterRun(page);

  const card = page.getByTestId('collection-slot-roster-0');
  await expect(card).toContainText(`Remove ${cost}G`);
  await card.getByRole('button', { name: `REMOVE for ${cost} Gold` }).click();
  let dialog = page.getByRole('dialog', { name: 'REMOVE DIE?' });
  await expect(dialog.getByTestId('paid-removal-confirmation')).toContainText(`Removing this die costs ${cost}G`);
  await expect(dialog).toContainText(`Available Gold${state.gold}G`);
  await expect(dialog).toContainText(`Gold after removal${state.gold - cost}G`);
  await expect(dialog).toContainText('The die and all of its Effects will be permanently lost.');
  await dialog.getByRole('button', { name: 'CANCEL' }).click();
  expect((await readRunState(page))!.diceInventory.instances[0]).toBeDefined();

  await card.getByRole('button', { name: `REMOVE for ${cost} Gold` }).click();
  dialog = page.getByRole('dialog', { name: 'REMOVE DIE?' });
  const confirm = dialog.getByTestId('confirm-die-disposal');
  await confirm.click();
  await expect(confirm).toHaveAttribute('data-currency-fill', 'gold');
  await expect(dialog).toHaveCount(0, { timeout: 15_000 });
  const saved = (await readRunState(page))!;
  expect(saved.gold).toBe(state.gold - cost);
  expect(saved.diceInventory.instances[0]).toBeUndefined();
  expect(saved.actionJournal.filter(action => action.type === 'SELL_DIE')).toHaveLength(1);
});

test('zero and positive Cursed values retain correct action and Roster lock', async ({ page }) => {
  const zero = cursesPhase2Fixture('zero-removal');
  await installRunState(page, zero); await enterRun(page);
  const zeroCard = page.getByTestId('collection-slot-roster-0');
  await expect(zeroCard).toContainText('Remove free');
  await zeroCard.getByRole('button', { name: 'REMOVE' }).click();
  await expect(page.getByRole('dialog', { name: 'REMOVE DIE?' }).getByTestId('paid-removal-confirmation')).toHaveCount(0);
  await page.getByTestId('confirm-die-disposal').click();
  await expect(page.getByRole('dialog', { name: 'REMOVE DIE?' })).toHaveCount(0);
  expect((await readRunState(page))!.gold).toBe(zero.gold);

  const positive = cursesPhase2Fixture('positive-cursed');
  await installRunState(page, positive); await enterRun(page);
  const positiveCard = page.getByTestId('collection-slot-roster-0');
  await expect(positiveCard.getByLabel('Cursed Dice cannot be moved into Storage.')).toBeVisible();
  await expect(positiveCard.getByRole('button', { name: 'SELL for 25 Gold' })).toBeEnabled();
});

test('Cursed dice reorder within Roster but reject Storage swaps without optimistic movement', async ({ page }) => {
  const state = cursesPhase2Fixture('full-mixed-roster');
  const storageId = state.diceInventory.storage[0]!;
  await installRunState(page, state); await enterRun(page);

  const storage = page.getByTestId('collection-slot-storage-0');
  const cursed = page.getByTestId('collection-slot-roster-0');
  await storage.locator('.collection-slot-main').click();
  await expect(cursed).toHaveClass(/invalid-drop-target/);
  await cursed.locator('.collection-slot-main').click();
  await expect(page.locator('.collection-move-notice').and(page.getByRole('status'))).toContainText('Cursed Die cannot be moved out of the Roster');
  let saved = (await readRunState(page))!;
  expect(saved.diceInventory.storage[0]).toBe(storageId);
  expect(saved.diceInventory.roster[0]).toBe(0);

  await storage.locator('.collection-slot-main').click();
  await cursed.locator('.collection-slot-main').click();
  await page.getByTestId('collection-slot-roster-1').locator('.collection-slot-main').click();
  saved = (await readRunState(page))!;
  expect(saved.diceInventory.roster[1]).toBe(0);
  expect(saved.diceInventory.storage[0]).toBe(storageId);
});

test('Hollow Forge preview uses discounted cost and a Cursed Storage/Roster forge stays in Roster', async ({ page }) => {
  let state = cursesPhase2Fixture('hollow-forge');
  const hollow = previewForge(state.diceInventory.instances[0], state.diceInventory.instances[1]);
  await installRunState(page, state); await enterRun(page);
  await page.getByRole('button', { name: 'RESULT DETAILS' }).click();
  const discount = page.getByTestId('hollow-forge-discount');
  await expect(discount).toContainText(`Original cost${hollow.normalCost}T`);
  await expect(discount).toContainText('Hollow 5 · 96.9% discount');
  await expect(discount).toContainText(`Final cost${hollow.cost}T`);
  await page.getByRole('dialog', { name: 'FORGE RESULT DETAILS' }).getByRole('button', { name: 'CLOSE' }).click();
  await expect(page.getByRole('button', { name: `Forge for ${hollow.cost} Temper` })).toBeEnabled();

  state = cursesPhase2Fixture('full-mixed-roster');
  state.shop!.stage = 'forge';
  state.shop!.forgeSelection = { dieAId: state.diceInventory.storage[0], dieBId: 0 };
  await installRunState(page, state); await enterRun(page);
  await expect(page.getByTestId('forge-result-preview')).toContainText('LOCK');
  await expect(page.getByTestId('forge-result-preview')).toContainText('Remains in Roster');
  await page.getByTestId('forge-confirm').click();
  await expect(page.locator('.forge-staged')).toHaveCount(0, { timeout: 15_000 });
  const forged = (await readRunState(page))!;
  const result = Object.values(forged.diceInventory.instances).find(die => die.id >= state.diceInventory.nextDieId);
  expect(result).toBeDefined();
  expect(isCollectibleCursed(result!)).toBe(true);
  expect(forged.diceInventory.roster).toContain(result!.id);
  expect(forged.diceInventory.storage).not.toContain(result!.id);
});

for (const viewport of [{ name: 'desktop', width: 1280, height: 900 }, { name: 'mobile', width: 390, height: 844 }]) {
  test(`${viewport.name} specialized rank details and Cursed Forge remain readable`, async ({ page }, testInfo) => {
    await page.setViewportSize(viewport);
    const ranks = cursesPhase2Fixture('specialized-ranks');
    await installRunState(page, ranks); await enterRun(page);
    await page.getByTestId('collection-slot-roster-0').getByRole('button', { name: 'INFO' }).click();
    const details = page.getByRole('dialog', { name: 'DIE DETAILS' });
    await expect(details.getByRole('group', { name: 'Die faces' }).getByRole('button')).toHaveText(['9']);
    await expect(details.getByTestId('die-rank-pool')).toContainText('Ordinary rolls have one available outcome: rank 9');
    await expect(details).toContainText('This die cannot be removed from the Roster.');
    await expect(details.locator('.rive-die-visual')).toHaveAttribute('data-rive-initialized', 'true');
    await page.waitForTimeout(350);
    await page.screenshot({ path: testInfo.outputPath(`phase-2-rank-details-${viewport.name}.png`), fullPage: true });
    await details.getByRole('button', { name: 'CLOSE', exact: true }).click();

    const forge = cursesPhase2Fixture('cursed-consolidation');
    await installRunState(page, forge); await enterRun(page);
    await expect(page.getByTestId('forge-result-preview')).toContainText('Remains in Roster');
    await expect(page.getByTestId('forge-result-preview').locator('.rive-die-visual')).toHaveAttribute('data-rive-initialized', 'true');
    await page.waitForTimeout(150);
    expect(await page.getByTestId('forge-shop').evaluate(element => element.scrollWidth <= element.clientWidth)).toBe(true);
    await page.screenshot({ path: testInfo.outputPath(`phase-2-forge-${viewport.name}.png`), fullPage: true });
  });
}

test.describe('Physical face details', () => {
  test.use({ hasTouch: true, viewport: { width: 390, height: 844 } });

  test('shop shows overlapping face changes and follows the exact FETCH slot', async ({ page }) => {
    const state = cursesPhase2Fixture('positive-cursed');
    const die = state.diceInventory.instances[0];
    die.effects = (['chameleon', 'jumpingBean', 'weighted'] as const).map(type => createDieEffect(0, type));
    die.faces.forEach(face => { face.rank = 6; });
    die.faces[0] = { rank: 1, bossMutation: { kind: 'snakeEyes', originalRank: 6 } };
    die.faces[1] = { rank: 1, bossMutation: { kind: 'infected' } };
    die.value = 3;
    placeFlameInstance(state, 'fetch', 100);
    state.fetchTarget = { dieId: die.id, physicalFace: 1 };
    const info = page.getByTestId('collection-slot-roster-0').getByRole('button', { name: 'INFO' });
    const dialog = page.getByRole('dialog', { name: 'DIE DETAILS' });
    const faces = dialog.getByRole('group', { name: 'Die faces' });
    await installRunState(page, state); await enterRun(page); await info.tap();
    await expect(faces.getByRole('button', { name: /Jumping Bean face/ })).toHaveCount(1);
    const firstFace = faces.getByRole('button', { name: /Face 1, rank 1/ });
    await firstFace.scrollIntoViewIfNeeded();
    const layout = () => dialog.evaluate(element => {
      const row = element.querySelector('.die-rank-pool')!;
      return [element.clientHeight, row.clientHeight, row.nextElementSibling!.getBoundingClientRect().top - row.getBoundingClientRect().top];
    });
    const initialLayout = await layout();
    await firstFace.tap();
    const notes = page.getByRole('tooltip');
    for (const text of ['Changed with Chameleon (1 → 6)', 'Jumping Bean face', 'Weighted', (state.rulesRevision ?? 1) >= 19 ? 'The Snake Eyes' : (state.rulesRevision ?? 1) >= 12 ? 'The First Legion' : 'Snake Eyes', 'FETCH target'])
      await expect(notes).toContainText(text);
    expect(await layout()).toEqual(initialLayout);
    await faces.getByRole('button', { name: /Face 2, rank 1/ }).tap();
    await expect(notes).toContainText('Infected');
    await expect(notes).not.toContainText('Jumping Bean face');
    await faces.getByRole('button', { name: /Face 2, rank 1/ }).tap();
    await expect(notes).toHaveCount(0);

    cleanupTemporaryBossFaces([die]);
    state.fetchTarget = { dieId: die.id, physicalFace: 5 };
    await installRunState(page, state); await enterRun(page); await info.tap();
    await expect(faces.getByRole('button', { name: /Snake Eyes|Infected/ })).toHaveCount(0);
    await expect(faces.getByRole('button', { name: /FETCH target/ })).toHaveAccessibleName(/Face 5, rank 6/);
    await expect(faces.getByRole('button', { name: /Face 1, rank 6/ })).toHaveAccessibleName(/Changed with Chameleon/);
  });

  test('Pandora’s and Diminished only show their rollable physical faces', async ({ page }) => {
    const state = cursesPhase2Fixture('positive-cursed');
    const pools = [[1, 2, 3, 4, 5], [1, 2, 3, 4, 5, 6, 7],
      [1, 2, 3, 4, 5, 6, 7, 8], [1, 2, 3, 4, 5, 6, 7, 8, 9]];
    pools.forEach((_, index) => {
      const die = state.diceInventory.instances[index];
      die.effects = [index === 0 ? createDieEffect(index, 'diminished') : createDieEffect(index, 'pandora', index)];
      reconcileDieRankPool(die);
    });
    await installRunState(page, state); await enterRun(page);
    for (const [index, ranks] of pools.entries()) {
      await page.getByTestId(`collection-slot-roster-${index}`).getByRole('button', { name: 'INFO' }).tap();
      const dialog = page.getByRole('dialog', { name: 'DIE DETAILS' });
      await expect(dialog.getByRole('group', { name: 'Die faces' }).getByRole('button')).toHaveText(ranks.map(String));
      await dialog.getByRole('button', { name: 'CLOSE', exact: true }).tap();
    }
  });

  test('Forge keeps six distinct Bean faces and their tooltips inside Result Details', async ({ page }) => {
    const state = cursesPhase2Fixture('hollow-forge');
    const chameleon = state.diceInventory.instances[0];
    chameleon.effects = [createDieEffect(0, 'chameleon')];
    chameleon.faces.forEach(face => { face.rank = 6; });
    state.diceInventory.instances[1].effects = [createDieEffect(1, 'jumpingBean'), createDieEffect(1, 'weighted')];
    await installRunState(page, state); await enterRun(page);
    await expect(page.getByTestId('forge-preview')).toBeVisible();
    await expect(page.getByRole('group', { name: 'Die faces' })).toHaveCount(0);
    await page.getByRole('button', { name: 'RESULT DETAILS' }).tap();
    const faces = page.getByRole('dialog').getByRole('group', { name: 'Die faces' });
    await expect(faces.getByRole('button')).toHaveText(['6', '6', '6', '6', '6', '6']);
    await expect(faces.getByRole('button', { name: /Jumping Bean face.*Weighted 16.7%/ })).toHaveCount(6);
    await expect(faces.getByRole('button', { name: /Changed with Chameleon/ })).toHaveCount(5);
    await faces.getByRole('button').last().tap();
    await expect(page.getByRole('tooltip')).toContainText('Face 6 · Rank 6');
  });
});
