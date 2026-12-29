import { expect, test, type Page } from '@playwright/test';
import { collectorScenario } from '../src/dev/characters/collectorFixtures';
import { enterRun, installRunState, readRunState } from './uiHelpers';

const button=(p:Page,name:string)=>p.getByRole('button',{name,exact:true});
const capture=(p:Page,name:string)=>p.screenshot({path:test.info().outputPath(name+'.png'),animations:'disabled'});
test.use({hasTouch:true,reducedMotion:'reduce'});
for (const width of [320,390,430,768,1280]) {
  test('Collector offer and collection selection fit at '+width,async({page})=>{
    await page.setViewportSize({width,height:width<500?800:900});
    await installRunState(page,collectorScenario('collectorCommon').at(-1)!.state);
    await enterRun(page);
    const offer=page.getByRole('region',{name:'Quest · THE COLLECTOR'});
    const dialog=page.getByRole('dialog',{name:/Collector Quest/i});
    await expect(offer).toContainText('25 Gold');
    await expect(offer).toContainText('Currently owned: 2/3');
    await expect(offer.locator('canvas').first()).toBeVisible();
    await expect.poll(()=>offer.locator('canvas').first().evaluate((canvas:HTMLCanvasElement)=>{
      const copy=document.createElement('canvas');copy.width=32;copy.height=32;
      const ctx=copy.getContext('2d')!;ctx.drawImage(canvas,0,0,32,32);
      return ctx.getImageData(0,0,32,32).data.some((v,i)=>i%4===3 && v>160);
    })).toBe(true);
    if(width===390) await capture(page,'offer');
    await button(page,'Inspect requested Golden Die').tap();
    await expect(page.getByTestId('die-details-modal')).toContainText('Golden');
    await page.keyboard.press('Escape');
    await installRunState(page,collectorScenario('collectorForged').at(-1)!.state);
    await enterRun(page);
    await expect(button(page,'Continue · Skip dialogue')).toHaveCount(0);
    await expect(button(page,'Hand Over Selected')).toBeDisabled();
    expect(await dialog.evaluate(el=>el.scrollWidth<=el.clientWidth)).toBe(true);
    if(width===320) await capture(page,'selection');
    const choices=dialog.getByRole('button',{name:/^Select (roster|storage)/});
    await choices.first().tap();
    await expect(dialog).toContainText('Selected: 2/3');
    await expect(dialog.getByRole('alert')).toContainText('other effects');
    if(width===768) await capture(page,'forged-warning');
    await button(page,'Hand Over Selected').click();
    await expect(button(page,'Confirm handover')).toBeVisible();
    if(width===390) {
      await capture(page,'partial-handover');
      await page.reload(); await enterRun(page);
      await expect(dialog).toContainText('15 Gold');
      await button(page,'Confirm handover').tap();
      await expect.poll(async()=>(await readRunState(page))?.quests?.contracts.at(-1)?.settlement?.gold).toBe(15);
    } else {
      await button(page,'Cancel').tap();
      await button(page,'Keep All Dice').tap();
      if(width===430) await capture(page,'refusal');
      await button(page,'Cancel').tap();
      await button(page,'Select storage 1').tap(); await expect(dialog).toContainText('Selected: 4/3');
      await button(page,'Hand Over Selected').tap();
      if(width===1280) await capture(page,'complete-handover');
      await button(page,'Confirm handover').tap();
      await expect(button(page,'TAKE').first()).toBeVisible();
    }
  });
}
test('Collector active Quest shows the requested Die and current value in the Shop',async({page})=>{
  await installRunState(page,collectorScenario('collectorShop').at(-1)!.state);
  await enterRun(page);await button(page,'Quest').click();
  const dialog=page.getByRole('dialog',{name:/Collector/i});
  await expect(dialog).toContainText('Current collection value: 15 Gold');
  await expect(dialog.locator('canvas').first()).toBeVisible();
  await capture(page,'active-quest');
  await button(page,'Inspect roster 1').click();await expect(page.getByTestId('die-details-modal')).toContainText('Golden');
});

test('Quest lab restores the Collector’s third Shop reroll and shows fulfilled and sold specimens', async ({page})=>{
  await page.goto('/quest-lab');
  async function select(name:string) {
    await page.getByRole('combobox',{name:'Fixture'}).click();
    await page.getByRole('option',{name:'Collector · '+name,exact:true}).click();
  }
  await select('third Dice offer refresh');
  const reroll=button(page,'Refresh Dice offers for 24 Gold');
  await expect(reroll).toBeEnabled();
  await page.reload();
  await expect(reroll).toBeEnabled();
  await select('fulfilled at Camp');
  await button(page,'Quest').click();
  await expect(page.getByRole('dialog')).toContainText('Currently owned: 4/3');
  await button(page,'Close').click();
  await select('sold specimen');
  await button(page,'Quest').click();
  await expect(page.getByRole('dialog')).toContainText('Currently owned: 2/3');
  await expect(page.getByRole('dialog')).toContainText('Still collecting.');
});
