import { expect, test, type Page } from '@playwright/test';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { Resolver } from '../src/game/effects';
import { grantItem } from '../src/game/items';
import { syncActiveDiceProjection } from '../src/game/inventory';
import { activeFace } from '../src/game/dice';
import { dispatch, newRun } from '../src/game/engine';
import type { Action } from '../src/game/types';
import type { RiveFaceDiagnosticTrace } from '../src/riveFaceDiagnostics';
import december6 from './fixtures/time-travel/625a632d.json' with { type: 'json' };
import december8 from './fixtures/time-travel/08918b0d.json' with { type: 'json' };
import { enterRun, installRunState, openGameMenu, readRunState } from './uiHelpers';

test.use({ viewport: { width: 1800, height: 1080 }, deviceScaleFactor: 1 });
test.beforeEach(({}, info) => { info.snapshotSuffix = ''; });

const december6Ids = [32, 22, 10, 18, 29];
const december8Ids = [11, 10, 14, 2, 12];

async function loadDecember6(page: Page) {
  const file = new URL('./fixtures/time-travel/625a632d-667.json.gz', import.meta.url);
  const { provenance, snapshot } = JSON.parse(gunzipSync(readFileSync(file)).toString('utf8'));
  const digest = (value: unknown) => createHash('sha256').update(JSON.stringify(value)).digest('hex');
  expect(provenance).toEqual({
    source: 'tests/fixtures/time-travel/625a632d.json', revision: '73cb5f6558cd14f65c9a2a596440866811d0bca2',
    action: 667, offer: 106,
    journalSha256: '754d7149c32d036a2883d16ede542340e88deb8f0be6d51af2be7c2a7c0b8691',
    snapshotSha256: 'bed4a6e19d21085ec8459610208e8b93679fc4bfbc981d8d8edb2d077250c107',
  });
  expect(digest(december6)).toBe(provenance.journalSha256);
  expect(digest(snapshot)).toBe(provenance.snapshotSha256);
  await page.goto('/');
  await page.evaluate(async payload => {
    // @ts-expect-error Vite serves this module to the browser.
    const { IndexedDbRunRepository } = await import('/src/game/runRepository.ts');
    await new IndexedDbRunRepository().importSnapshot(payload, { replaceExisting: false });
  }, snapshot);
  await page.goto('/?speed=instant');
  const state = await readRunState(page);
  expect(state?.nextActionId).toBe(667);
  expect(state?.specialOffer?.offers).toContainEqual(expect.objectContaining({ id: 106, type: 'timeTravel' }));
}

async function loadDecember8(page: Page) {
  let state = newRun(december8.seed, undefined, { rulesRevision: 1 }).state;
  for (const action of december8.actions as Action[]) {
    const next = dispatch(state, action);
    if (next.error) throw new Error(`Action ${state.nextActionId + 1}: ${next.error}`);
    state = next.state;
  }
  expect(state.specialOffer?.offers).toContainEqual(expect.objectContaining({ id: 31, type: 'timeTravel' }));
  await installRunState(page, state);
}

async function chooseTimeTravel(page: Page) {
  await enterRun(page);
  await page.locator('.special-offer-card').filter({ hasText: 'Time Travel' }).getByRole('button', { name: 'CHOOSE' }).click();
  await page.getByTestId('run-action-row').getByRole('button', { name: 'Continue', exact: true }).click();
  await expect(page.locator('.dice-dock .die-selection-target:enabled')).toHaveCount(5);
}

test('using a Time Machine in Chapter 5 lands every die once and preserves the settled faces on reload', async ({ page }) => {
  await loadDecember6(page);
  const reference = (await readRunState(page))!;
  // Use the known roster and seed under the historical build-preserving rules to check against the
  // independently verified pips and numeral images from the original defect.
  const shop = newRun(reference.seed,undefined,{rulesRevision:17}).state;
  shop.diceInventory = structuredClone(reference.diceInventory);
  syncActiveDiceProjection(shop);
  shop.round = 30;
  shop.gold = 82;
  shop.temper = 11;
  shop.lives = 2;
  shop.chapterLifecycle[5] = { specialOfferConsumed: true };
  new Resolver(shop).openShop();
  const machine = grantItem(shop, 'timeMachine');
  // The landing assertion needs the full Standard throw. Instant seeds settled faces.
  await installRunState(page, shop, 'sequenced');
  await enterRun(page);
  await page.getByTestId('item-slot-1').click();
  await page.getByRole('button', { name: 'Use Time Machine' }).click();
  await page.getByTestId('run-action-row').getByRole('button', { name: 'Continue', exact: true }).click();
  await expect(page.locator('.dice-dock .die-selection-target:enabled')).toHaveCount(5);
  const result = (await readRunState(page))!;
  expect(result).toMatchObject({ round: 25, gold: 82, temper: 11, lives: 2,
    chapterLifecycle: { 5: { specialOfferConsumed: true, flameRewardConsumed: true } } });
  expect(result.itemInventory.slots.some(item => item?.id === machine.id)).toBe(false);
  expect(result.dice.map(die => [die.id, activeFace(die).rank])).toEqual([[32, 5], [22, 4], [10, 1], [18, 4], [29, 1]]);
  expect(result.historyV2.filter(event => event.kind === 'item_lifecycle' && event.itemType === 'timeMachine'
    && event.transition === 'resolved')).toHaveLength(1);
  expect((await faceTrace(page)).filter(entry => entry.kind === 'opening_command' && entry.initialRollPublished)
    .map(entry => entry.dieId)).toEqual(december6Ids);
  await expectFaces(page, december6Ids, '668-pips-54141.png');
  await useNumerals(page);
  await expectFaces(page, december6Ids, '668-numerals-54141.png');
  await page.reload();
  await enterRun(page);
  await expectFaces(page, december6Ids, '668-numerals-54141.png');
  const menu = await openGameMenu(page);
  await menu.getByText('PIPS', { exact: true }).click();
  await page.keyboard.press('Escape');
  await expectFaces(page, december6Ids, '668-pips-54141.png');
  expect((await faceTrace(page)).some(entry => entry.kind === 'opening_command')).toBe(false);
});

async function useNumerals(page: Page) {
  const menu = await openGameMenu(page);
  await menu.getByText('NUMERALS', { exact: true }).click();
  await page.keyboard.press('Escape');
}

// The reference images were captured from the reloaded, committed boards.
// Each Rive canvas spans the whole tray. Crop its own hit target and keep the
// dark face markings so animated finishes do not affect the comparison.
async function facePixels(page: Page, dieIds: number[]) {
  const data = await page.evaluate(ids => {
    const sheet = document.createElement('canvas');
    const size = 72;
    sheet.width = size * ids.length;
    sheet.height = size;
    const ctx = sheet.getContext('2d')!;
    ids.forEach((id, index) => {
      const die = document.querySelector<HTMLElement>(`.dice-dock [data-die-id="${id}"] .die-selection-target`)!;
      const canvas = die.querySelector('canvas')!;
      const slot = die.getBoundingClientRect();
      const surface = canvas.getBoundingClientRect();
      const x = (slot.left + slot.width / 2 - surface.left) * canvas.width / surface.width;
      const y = (slot.top + slot.height / 2 - surface.top) * canvas.height / surface.height;
      ctx.drawImage(canvas, Math.round(x - size / 2), Math.round(y - size / 2), size, size,
        index * size, 0, size, size);
    });
    const pixels = ctx.getImageData(0, 0, sheet.width, size);
    const rgba = pixels.data;
    for (let i = 0; i < rgba.length; i += 4) {
      const ink = rgba[i + 3] > 180 && Math.max(rgba[i], rgba[i + 1], rgba[i + 2]) < 45;
      rgba.fill(ink ? 0 : 255, i, i + 3);
      rgba[i + 3] = 255;
    }
    ctx.putImageData(pixels, 0, 0);
    return sheet.toDataURL('image/png').split(',')[1];
  }, dieIds);
  return Buffer.from(data, 'base64');
}

async function expectFaces(page: Page, ids: number[], snapshot: string, maxDiffPixels = 10) {
  await expect(async () => {
    expect(await facePixels(page, ids)).toMatchSnapshot(snapshot, { maxDiffPixels });
  }).toPass({ timeout: 5000 });
}

async function playSingle(page: Page, id: number, hand: 'ones' | 'twos') {
  await page.locator(`[data-die-id="${id}"] .die-selection-target`).click();
  const row = page.getByTestId(`scorecard-row-${hand}`);
  if (await row.getAttribute('aria-pressed') !== 'true') await row.click();
  await expect(page.locator('.die-selection-target[aria-pressed="true"]')).toHaveCount(1);
  await expect(page.locator(`[data-die-id="${id}"] .die-selection-target`)).toHaveAttribute('aria-pressed', 'true');
  await page.getByTestId('play-action').click();
  await expect(row).toBeDisabled();
  await expect(page.locator('.dice-dock .die-selection-target:enabled')).toHaveCount(5);
}

test('Time Travel 668 shows the committed pips and numerals before playing die 29 as Ones', async ({ page }) => {
  await loadDecember6(page);
  await chooseTimeTravel(page);
  const settled = (await readRunState(page))!;
  expect(settled.nextActionId).toBe(668);
  expect(settled.dice.map(die => [die.id, activeFace(die).rank])).toEqual([[32, 5], [22, 4], [10, 1], [18, 4], [29, 1]]);
  await expectFaces(page, december6Ids, '668-pips-54141.png');
  await useNumerals(page);
  await expectFaces(page, december6Ids, '668-numerals-54141.png');
  await playSingle(page, 29, 'ones');
  const scored = (await readRunState(page))!.historyV2.find(event => event.actionId === 669 && event.kind === 'hand_scored');
  expect(scored).toMatchObject({ hand: 'ones', selectedDice: [29], score: { finalPips: 5 }, resolvedDicePips: [
    { dieId: 29, role: 'selected', face: { rank: 1 }, totalPips: 1, components: [{ kind: 'base', amount: 1 }] },
    { dieId: 18, role: 'hitchhiker', face: { rank: 4 }, totalPips: 4, components: [{ kind: 'base', amount: 4 }] },
  ] });
});

function faceTrace(page: Page) {
  return page.evaluate(() => (window as typeof window & { __rollCallRiveFaceTrace?: RiveFaceDiagnosticTrace })
    .__rollCallRiveFaceTrace!.entries);
}

test('reloading the settled Time Travel round displays its faces without another throw', async ({ page }) => {
  await loadDecember6(page);
  await page.goto('/?speed=sequenced');
  await chooseTimeTravel(page);
  const commands = (await faceTrace(page)).filter(entry => entry.kind === 'opening_command' && entry.initialRollPublished);
  expect(commands.map(entry => entry.dieId)).toEqual(december6Ids);
  await page.reload();
  await enterRun(page);
  await expect(page.locator('.dice-dock .die-selection-target:enabled')).toHaveCount(5);
  await expectFaces(page, december6Ids, '668-pips-54141.png');
  const trace = await faceTrace(page);
  expect(trace.filter(entry => entry.kind === 'instance_seeded')).toHaveLength(5);
  expect(trace.some(entry => entry.kind === 'opening_command' || entry.kind === 'opening_landed')).toBe(false);
});

test('Time Travel 177 keeps the untouched dice correct through plays 178 and 179', async ({ page }) => {
  await loadDecember8(page);
  await chooseTimeTravel(page);
  await playSingle(page, 12, 'ones');
  await playSingle(page, 12, 'twos');
  const settled = (await readRunState(page))!;
  expect(settled.nextActionId).toBe(179);
  expect(settled.dice.map(die => [die.id, activeFace(die).rank])).toEqual([[11, 6], [10, 2], [14, 3], [2, 6], [12, 6]]);
  await useNumerals(page);
  // The Tank idle pose shifts the edge of its 6 slightly across frames.
  await expectFaces(page, december8Ids, '179-numerals-62366.png', 100);
});
