import { expect, test, type Page } from '@playwright/test';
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

async function chooseTimeTravel(page: Page, fixture: typeof december6 | typeof december8, offerId: number) {
  let state = newRun(fixture.seed).state;
  for (const action of fixture.actions as Action[]) {
    const next = dispatch(state, action);
    if (next.error) throw new Error(`Action ${state.nextActionId + 1}: ${next.error}`);
    state = next.state;
  }
  expect(state.specialOffer?.offers).toContainEqual(expect.objectContaining({ id: offerId, type: 'timeTravel' }));
  await installRunState(page, state);
  await enterRun(page);
  await page.locator('.special-offer-card').filter({ hasText: 'Time Travel' }).getByRole('button', { name: 'CHOOSE' }).click();
  await page.getByTestId('run-action-row').getByRole('button', { name: 'Continue', exact: true }).click();
  await expect(page.locator('.dice-dock .die-selection-target:enabled')).toHaveCount(5);
}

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
  await page.getByRole('button', { name: 'PLAY', exact: true }).click();
  await expect(row).toBeDisabled();
  await expect(page.locator('.dice-dock .die-selection-target:enabled')).toHaveCount(5);
}

test('Time Travel 668 shows the committed pips and numerals before playing die 29 as Ones', async ({ page }) => {
  await chooseTimeTravel(page, december6, 106);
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
  await chooseTimeTravel(page, december6, 106);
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
  await chooseTimeTravel(page, december8, 31);
  await playSingle(page, 12, 'ones');
  await playSingle(page, 12, 'twos');
  const settled = (await readRunState(page))!;
  expect(settled.nextActionId).toBe(179);
  expect(settled.dice.map(die => [die.id, activeFace(die).rank])).toEqual([[11, 6], [10, 2], [14, 3], [2, 6], [12, 6]]);
  await useNumerals(page);
  // The Tank idle pose shifts the edge of its 6 slightly across frames.
  await expectFaces(page, december8Ids, '179-numerals-62366.png', 100);
});
