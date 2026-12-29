import { Resolver } from '../src/game/effects';
import { expect, test } from '@playwright/test';
import { createDiceTesterRound } from '../src/game/diceAnimationTester';
import { installRunState, enterRun, openGameMenu } from './uiHelpers';

for (const width of [320,390,430,768,1280]) {
  test('restored Contraband canvas and copied abilities at ' + width, async ({page}, info) => {
    await page.setViewportSize({width, height: width < 500 ? 844 : 900});
    await page.emulateMedia({reducedMotion:'reduce'});
    const {state} = createDiceTesterRound([
      {editorId:1, effects:[{type:'bootleg',level:2}]},
      {editorId:2, effects:[{type:'blackMarket',level:1},{type:'kingpin',level:1},{type:'vintage',level:1},{type:'heavyCargo',level:1}]},
    ], 'contraband-review');
    await installRunState(page, state);
    await enterRun(page);
    const die = page.getByTestId('rive-die-0');
    await expect.poll(async () => JSON.parse(await die.getAttribute('data-rive-applied-values') || '{}')).toMatchObject({
      bootlegLevel:2, blackMarketLevel:2, kingpinLevel:2, vintageLevel:2, heavyCargoLevel:2, showBootlegArrows:false,
    });
    await expect.poll(() => die.locator('canvas').evaluate((canvas: HTMLCanvasElement) => {
      const copy = document.createElement('canvas');
      copy.width = copy.height = 128;
      const ctx = copy.getContext('2d')!;
      ctx.drawImage(canvas,0,0,128,128);
      return ctx.getImageData(0,0,128,128).data.filter((v,i) => i%4===3 && v>100).length;
    })).toBeGreaterThan(150);
    await expect(die).toHaveAttribute('data-rive-cues','');
    if (width === 390 || width === 1280) await page.screenshot({path:info.outputPath('contraband-'+width+'.png')});
    if (width === 320) {
      await page.getByTestId('flame-die-0').getByRole('button',{name:/View details/}).click();
      const details = page.getByTestId('die-details-modal');
      await expect(details).toContainText('Copied this Round');
      await expect(details).toContainText('effective level 2');
      await expect(details).toContainText('Current die value');
      expect(await details.evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
      await details.getByRole('button',{name:'Close',exact:true}).click();
    }
    if (width === 390) {
      const pips = await die.locator('canvas').evaluate((c: HTMLCanvasElement) => c.toDataURL());
      const menu = await openGameMenu(page);
      await menu.getByText('NUMERALS', {exact:true}).click();
      await page.keyboard.press('Escape');
      await expect.poll(async () => JSON.parse(await die.getAttribute('data-rive-applied-values') || '{}').showNumbers).toBe(true);
      await expect.poll(() => die.locator('canvas').evaluate((c: HTMLCanvasElement) => c.toDataURL())).not.toBe(pips);
    }
    await page.reload(); await enterRun(page);
    await expect(die).toHaveAttribute('data-rive-initialized','true');
    await expect(die).toHaveAttribute('data-rive-cues','');
  });
}

test('development editor opens the approved artwork and starts a Bootleg chain',async ({page},info)=>{
  await page.goto('/contraband-dice');
  await page.getByRole('combobox',{name:'Contraband loadout'}).click();
  await page.getByRole('option',{name:'Kingpin chain',exact:true}).click();
  await page.getByTestId('start-test-round').click();
  await expect(page.getByTestId('restart-test-round')).toBeEnabled({timeout:20000});
  const die = page.getByTestId('rive-die-0');
  await expect.poll(async()=>JSON.parse(await die.getAttribute('data-rive-applied-values') || '{}').kingpinLevel).toBe(8);
  await page.screenshot({path:info.outputPath('kingpin-chain.png')});
});

test('Bootleg entrance and scored merchandise cues land on the physical participants', async ({page}, info) => {
  await page.goto('/contraband-dice');
  const die = page.getByTestId('rive-die-0');
  await expect.poll(async()=>JSON.parse(await die.getAttribute('data-rive-applied-values') || '{}').showBootlegArrows).toBe(true);
  await page.evaluate(() => {
    const observed = new Set<string>();
    Object.assign(window, {contrabandCueTrace: observed});
    const collect = () => {
      for (const el of document.querySelectorAll('[data-rive-cues]'))
        for (const cue of (el.getAttribute('data-rive-cues') || '').split(','))
          if (cue) observed.add(el.getAttribute('data-testid') + '/' + cue);
    };
    new MutationObserver(collect).observe(document.body, {subtree:true, childList:true, attributes:true, attributeFilter:['data-rive-cues']});
  });
  await page.getByTestId('start-test-round').click();
  await expect(page.getByTestId('restart-test-round')).toBeEnabled({timeout:20000});
  const observed = () => page.evaluate(() => [...(window as unknown as {contrabandCueTrace:Set<string>}).contrabandCueTrace]);
  await expect.poll(observed).toContain('rive-die-0/triggerBootleg');
  const before = await die.locator('canvas').evaluate((c: HTMLCanvasElement) => c.toDataURL());
  await page.getByTestId('scorecard-row-chance').click();
  await page.getByTestId('play-action').click();
  await expect.poll(observed,{timeout:15000}).toEqual(expect.arrayContaining([
    'rive-die-0/triggerBlackMarket','rive-die-1/triggerBlackMarket','rive-die-2/triggerKingpin',
  ]));
  expect(await observed()).not.toContain('rive-die-2/triggerBlackMarket');
  await expect.poll(()=>die.locator('canvas').evaluate((c: HTMLCanvasElement)=>c.toDataURL())).not.toBe(before);
  await page.screenshot({path:info.outputPath('score-playback.png')});
});

test('Camp quotes banked Black Market value and previews a permanent Contraband Forge',async ({page},info)=>{
  const { state } = createDiceTesterRound([
    {editorId: 0, effects:[{type:'bootleg',level:1}], blackMarketAppreciation:90},
    {editorId: 1, effects:[{type:'kingpin',level:1},{type:'heavyCargo',level:1}]},
  ], 'contraband-forge');
  state.forgeUnlocked = true;
  state.campLevel = 4;
  state.temper = 500;
  new Resolver(state).openShop();
  delete state.shop!.arrival;
  state.shop!.stage = 'shop';
  await installRunState(page,state); await enterRun(page);
  const first = page.getByTestId('collection-slot-roster-0');
  await first.getByRole('button',{name:/^SELL/i}).click();
  await expect(page.getByTestId('confirm-die-disposal')).toContainText('95');
  await page.getByRole('button',{name:'CANCEL',exact:true}).click();
  state.shop!.stage = 'forge';
  state.shop!.forgeSelection = {dieAId:0, dieBId:1};
  await installRunState(page,state); await enterRun(page);
  const visual = page.getByTestId('forge-result-preview').locator('.rive-die-visual');
  await expect.poll(async()=>JSON.parse(await visual.getAttribute('data-rive-applied-values') || '{}')).toMatchObject({
    bootlegLevel:1,kingpinLevel:1,heavyCargoLevel:1,showBootlegArrows:true,
  });
  await expect(visual).toHaveAttribute('data-rive-initialized','true');
  await page.screenshot({path:info.outputPath('contraband-forge.png')});
});
