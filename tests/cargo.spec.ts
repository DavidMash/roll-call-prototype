import { cargoFixture } from '../src/dev/characters/cargoFixtures';
import { enterRun, installRunState, readRunState } from './uiHelpers';
import { expect, test, type Locator, type Page } from '@playwright/test';

const die = (page: Page, id: number) => page.getByTestId('rive-die-cargo-' + id);
async function applied(el: Locator, key: string) {
  return JSON.parse(await el.getAttribute('data-rive-applied-values') || '{}')[key];
}
async function pixels(el: Locator) {
  return el.locator('canvas').evaluate((canvas: HTMLCanvasElement) => {
    const copy = document.createElement('canvas');
    copy.width = 128;
    copy.height = 128;
    const ctx = copy.getContext('2d')!;
    ctx.drawImage(canvas, 0, 0, 128, 128);
    const data = ctx.getImageData(0, 0, 128, 128).data;
    let visible = 0, hash = 0;
    for (let i = 0; i < data.length; i += 4) {
      if (data[i+3] < 80) continue;
      visible++;
      hash = (31 * hash + data[i] * 3 + data[i+1] * 5 + data[i+2]) | 0;
    }
    return { visible, hash };
  });
}
async function fixture(page: Page, name: string) {
  await page.goto('/quest-lab');
  await page.getByRole('combobox', {name:'Fixture'}).click();
  await page.getByRole('option',{name,exact:true}).click();
}
async function ready(page: Page) {
  await expect(page.getByRole('status').filter({ hasText: 'Ready ·' })).toBeVisible();
}
async function pick(page: Page, id: number) {
  await page.getByRole('combobox',{name:'Die',exact:true}).click();
  await page.getByRole('option',{name:new RegExp('^Die ' + id + ' ·')}).click();
}
test('release Heavy restraints, restore and roll the unlocked Die on the next attempt', async ({page}) => {
  await page.setViewportSize({width:390,height:844});
  await fixture(page,'Cargo · survival');
  const heavy = die(page,1);
  await expect.poll(async () => (await pixels(heavy)).visible).toBeGreaterThan(150);
  await pick(page,1);
  const before = await pixels(heavy), face = await applied(heavy,'targetFace'), roll = await applied(heavy,'rollId');
  await page.getByRole('button',{name:'Reroll selected Die'}).click();
  await expect(heavy).toHaveAttribute('data-rive-cues',/triggerHeavyCargo/);
  await ready(page);
  expect(await applied(heavy,'heavyCargoRerollsRemaining')).toBe(1);
  expect(await applied(heavy,'targetFace')).toBe(face);
  expect(await applied(heavy,'rollId')).toBe(roll);
  expect((await pixels(heavy)).hash).not.toBe(before.hash);
  await page.reload(); await ready(page);
  await expect.poll(() => applied(heavy,'heavyCargoRerollsRemaining')).toBe(1);
  await pick(page,1);
  await page.getByRole('button',{name:'Reroll selected Die'}).click(); await ready(page);
  expect(await applied(heavy,'heavyCargoRerollsRemaining')).toBe(0);
  await page.getByRole('button',{name:'Reroll selected Die'}).click(); await ready(page);
  expect(await applied(heavy,'targetFace')).not.toBe(face);
});

test('Fragile survival, break, and forged reveal render on canvas in Pips and Numbers Mode', async ({page}) => {
  for (const [preset, cue] of [['survival','triggerFragileCargo'],['guaranteed break','triggerFragileCargoBreak']]) {
    await fixture(page,'Cargo · ' + preset);
    if (preset === 'guaranteed break') await page.getByRole('button',{name:'Show numbers'}).click();
    const d = die(page,2);
    await expect.poll(async () => (await pixels(d)).visible).toBeGreaterThan(150);
    const before = await pixels(d);
    await page.getByRole('button',{name:'Play Twos',exact:true}).click();
    await expect(d).toHaveAttribute('data-rive-cues',cue);
    await expect.poll(async () => (await pixels(d)).hash).not.toBe(before.hash);
    await ready(page);
    expect(await applied(d,'fragileCargoLevel')).toBe(preset === 'survival' ? 1 : 0);
    expect(await applied(d,'clockworkUsesRemaining')).toBeGreaterThan(0);
    expect(await applied(die(page,0),'liveCargoUsesRemaining')).toBe(2);
    await page.screenshot({path:test.info().outputPath(preset+'.png')});
  }
});

for (const width of [320,390,430,768,1280]) {
  test('Cargo details fit at ' + width, async ({page}) => {
    await page.setViewportSize({width,height:width<500?844:920});
    await fixture(page,'Cargo · survival');
    await expect.poll(async () => (await pixels(die(page,2))).visible).toBeGreaterThan(150);
    await page.getByRole('button',{name:'Inspect Die 2'}).click();
    await expect(page.getByTestId('die-details-modal')).toContainText('Safe to play in Right Hands');
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    await page.screenshot({path:test.info().outputPath('details-'+width+'.png')});
  });
}

test('Live Cargo rolls on three Hands, stops at zero, and restores the exhausted canvas', async ({page}) => {
  await fixture(page,'Cargo · survival');
  const live = die(page,0);
  await expect.poll(async () => (await pixels(live)).visible).toBeGreaterThan(150);
  for (const use of [1,2,3]) {
    const priorInstance = await live.getAttribute('data-rive-instance-id');
    const priorRoll = await applied(live,'rollId');
    const button = page.getByRole('button',{name:/^Play (?!to |Chance)/}).filter({visible:true}).first();
    await button.click();
    await expect(live).toHaveAttribute('data-rive-cues',/triggerLiveCargo/);
    await ready(page);
    expect(await applied(live,'liveCargoUsesRemaining')).toBe(3-use);
    expect(await applied(live,'liveCargoLevel')).toBe(1);
    // The Rive roll counter is local to the mounted instance.
    const sameInstance = await live.getAttribute('data-rive-instance-id') === priorInstance;
    expect(await applied(live,'rollId')).toBeGreaterThan(sameInstance ? priorRoll : 0);
  }
  await page.reload(); await ready(page);
  await expect.poll(() => applied(live,'liveCargoUsesRemaining')).toBe(0);
  await expect(live).toHaveAttribute('data-rive-cues','');
  await expect.poll(async () => (await pixels(live)).visible).toBeGreaterThan(150);
  await page.screenshot({path:test.info().outputPath('exhausted.png')});
});

test('the Shop warns only for a contractual shortage and cancel preserves the delivery', async ({page}) => {
  await page.setViewportSize({width:390,height:844});
  await fixture(page,'Cargo · inventory and sale');
  const offerSale = (area: string, index: number) => page.getByTestId('collection-slot-'+area+'-'+index)
    .getByRole('button',{name:/^SELL/i}).click();
  await offerSale('storage',0);
  await expect(page.getByRole('alert').filter({hasText:'fail THE CARAVAN'})).toHaveCount(0);
  await page.getByRole('button',{name:'CANCEL',exact:true}).click();
  await offerSale('roster',1);
  await expect(page.getByRole('alert')).toContainText('Remaining Cargo');
  await expect(page.getByRole('dialog')).toHaveCSS('opacity','1');
  await page.screenshot({path:test.info().outputPath('sale-warning.png'), animations:'disabled'});
  await page.getByRole('button',{name:'CANCEL',exact:true}).click();
  await expect(page.getByText('5 Cargo Dice · 6 Cargo levels', {exact:false})).toBeVisible();
  await offerSale('roster',1);
  await page.getByTestId('confirm-die-disposal').click();
  await page.getByRole('button',{name:'Quest',exact:true}).click();
  await expect(page.getByRole('dialog')).toContainText('Sold required Cargo');
});

test('the normal Round tray releases a restraint without rolling its face and restores it from IndexedDB',async ({page}) => {
  await installRunState(page,cargoFixture('cargoSurvival').state);
  await enterRun(page);
  const heavy = page.getByTestId('rive-die-1');
  await expect(heavy).toHaveAttribute('data-rive-initialized','true');
  await expect.poll(async () => (await pixels(heavy)).visible).toBeGreaterThan(150);
  const face = await applied(heavy,'targetFace'), roll = await applied(heavy,'rollId');
  await page.getByRole('button',{name:/^Die 2, face 2,/}).click();
  await page.getByTestId('manual-reroll').click();
  await expect.poll(() => applied(heavy,'heavyCargoRerollsRemaining')).toBe(1);
  expect(await applied(heavy,'rollId')).toBe(roll);
  expect(await applied(heavy,'targetFace')).toBe(face);
  await expect.poll(async () => (await readRunState(page))?.manualRerollsRemaining).toBe(11);
  await page.reload(); await enterRun(page);
  await expect.poll(() => applied(heavy,'heavyCargoRerollsRemaining')).toBe(1);
  await expect(heavy).toHaveAttribute('data-rive-cues','');
});

test('the Forge renders mixed Cargo and a Curse, preserving delivery levels through confirmation',async ({page}) => {
  await fixture(page,'Cargo · inventory and sale');
  await page.getByRole('button',{name:'forge',exact:true}).first().click();
  await page.getByTestId('collection-slot-roster-0').getByRole('button').first().click();
  await page.getByTestId('forge-socket-a').click();
  await page.getByTestId('collection-slot-roster-3').getByRole('button').first().click();
  await page.getByTestId('forge-socket-b').click();
  const result = page.getByTestId('forge-result-preview');
  const visual = result.locator('.rive-die-visual');
  await expect.poll(async () => (await pixels(visual)).visible).toBeGreaterThan(150);
  for (const key of ['heavyCargoLevel','liveCargoLevel','hollowLevel']) expect(await applied(visual,key)).toBe(1);
  expect(await applied(visual,'heavyCargoRerollsRemaining')).toBe(-1);
  await page.getByTestId('forge-confirm').click();
  await expect(page.getByText('4 Cargo Dice · 6 Cargo levels',{exact:false})).toBeVisible();
  await page.getByRole('button',{name:'Quest',exact:true}).click();
  await expect(page.getByRole('dialog')).toContainText('3 / 3 Heavy');
});
