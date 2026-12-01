import { expect, test } from '@playwright/test';
import { cursesPhase2Fixture } from '../src/game/cursesPhase2Fixtures';
import { dieSellBreakdown, previewForge } from '../src/game/forge';
import { isCollectibleCursed } from '../src/game/specialDice';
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
  await expect(page.getByRole('status')).toContainText('Cursed Die cannot be moved out of the Roster');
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
    await expect(details.getByTestId('die-rank-pool')).toContainText('Ordinary rolls have one available outcome: rank 9');
    await expect(details).toContainText('This die cannot be removed from the Roster.');
    await expect(details.locator('.rive-die-visual')).toHaveAttribute('data-rive-initialized', 'true');
    await page.waitForTimeout(350);
    await page.screenshot({ path: testInfo.outputPath(`phase-2-rank-details-${viewport.name}.png`), fullPage: true });
    await details.getByRole('button', { name: 'CLOSE' }).click();

    const forge = cursesPhase2Fixture('cursed-consolidation');
    await installRunState(page, forge); await enterRun(page);
    await expect(page.getByTestId('forge-result-preview')).toContainText('Remains in Roster');
    await expect(page.getByTestId('forge-result-preview').locator('.rive-die-visual')).toHaveAttribute('data-rive-initialized', 'true');
    await page.waitForTimeout(150);
    expect(await page.getByTestId('forge-shop').evaluate(element => element.scrollWidth <= element.clientWidth)).toBe(true);
    await page.screenshot({ path: testInfo.outputPath(`phase-2-forge-${viewport.name}.png`), fullPage: true });
  });
}
