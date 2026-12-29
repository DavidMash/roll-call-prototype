import { expect, test, type Page } from '@playwright/test';
import { caravanScenario, caravanStart } from '../src/dev/characters/caravanFixtures';
import { enterRun, installRunState, readRunState } from './uiHelpers';

const button = (p: Page,name: string) => p.getByRole('button',{name,exact:true});
async function select(p:Page,label:string) {
  await p.goto('/quest-lab');
  await p.getByRole('combobox',{name:'Fixture'}).click();
  await p.getByRole('option',{name:'Caravan · '+label,exact:true}).click();
}
async function capture(p:Page,name:string) {
  const cards=p.locator('.cargo-manifest:visible > button');
  if (await cards.count()) {
    await expect(p.locator('.cargo-manifest:visible .cargo-token[data-status="ready"] canvas')).toHaveCount(await cards.count());
    await expect.poll(() => p.locator('.cargo-manifest:visible canvas').first().evaluate((el:HTMLCanvasElement) => {
      const copy=document.createElement('canvas'); copy.width=32;copy.height=32;
      const ctx=copy.getContext('2d')!; ctx.drawImage(el,0,0,32,32);
      return ctx.getImageData(0,0,32,32).data.some((alpha,i)=>i%4===3 && alpha>160);
    })).toBe(true);
  }
  await p.screenshot({path:test.info().outputPath(name+'.png'),animations:'disabled'});
}
test.use({reducedMotion:'reduce',hasTouch:true,video:process.env.ROLL_CALL_REVIEW==='1'?'on':'off'});
test('a seeded Chapter opens, plays, settles, grants Items, and returns to its prepared Shop',async({page})=>{
  await page.setViewportSize({width:390,height:844});
  await select(page,'first meeting');
  await button(page,'Enter next Chapter').click();
  await expect(page.getByTestId('chapter-splash')).toBeVisible();
  await button(page,'Continue · Skip dialogue').click();
  await expect(page.getByText('60 Gold', {exact:true})).toBeVisible();
  await capture(page,'standard-offer');
  await page.reload();
  await button(page,'Accept Quest').tap();
  await button(page,'Continue').click();
  await button(page,'Quest').click();
  await expect(page.getByText('Active Quest',{exact:true})).toBeVisible();
  await expect(page.getByText(/Current handover value:/)).toContainText('60 Gold');
  await capture(page,'active-delivery');
  await button(page,'Close').click();
  await page.getByRole('button',{name:/^Play (?!to|next)/}).first().click();
  await button(page,'Play to settlement').click();
  await expect(page.getByRole('heading',{name:'Delivery',exact:true})).toBeVisible();
  await button(page,'Hand over all Cargo').click();
  await expect(page.getByRole('heading',{name:'Confirm handover'})).toBeVisible();
  await expect(page.getByText('Gold payment').locator('..')).toContainText('60 Gold');
  await capture(page,'successful-handover');
  await page.reload();
  await button(page,'Confirm handover').click();
  await expect(button(page,'TAKE').first()).toBeVisible();
  await capture(page,'item-rewards');
  await button(page,'TAKE').first().click();
  await expect(page.getByText('Settlement · completed')).toBeVisible();
});
test('make room persists confirmed sales and never grants a partial shipment',async({page})=>{
  await page.setViewportSize({width:320,height:700});
  await select(page,'make room');
  await expect(page.getByText('Available space:',{exact:false})).toContainText('2 / 6');
  await capture(page,'make-room');
  await page.reload();
  await page.locator('.caravan-dice li').first().getByRole('button',{name:/remove/i}).click();
  await page.getByRole('dialog',{name:'Confirm Die removal'}).getByRole('button',{name:/remove/i}).click();
  await expect(page.getByText('Available space:',{exact:false})).toContainText('3 / 6');
  await button(page,'Back to offer').click();
  await button(page,'Decline').click();
  await expect(page.getByTestId('run-map-transition')).toBeVisible();
});
test('settlement shows all Forged effects and Cursed warning, supports review and refusal recovery',async({page})=>{
  await page.setViewportSize({width:768,height:900});
  await select(page,'Cursed delivery');
  await expect(page.getByRole('heading',{name:'Delivery',exact:true})).toBeVisible();
  await expect(page.getByRole('alert').filter({hasText:/crate/i})).toContainText('Curse');
  await capture(page,'cursed-dialogue');
  await expect(page.getByRole('alert').filter({hasText:'including their other effects'})).toBeVisible();
  await button(page,'Hand over all Cargo').click();
  await capture(page,'forged-warning');
  await page.locator('.caravan-dice li button').first().click();
  await expect(page.getByTestId('die-details-modal')).toContainText('Hollow');
  await page.keyboard.press('Escape');
  await button(page,'Cancel').click();
  await button(page,'Keep Cargo').click();
  await page.reload();
  await expect(page.getByRole('heading',{name:'Keep the Cargo?'})).toBeVisible();
  await capture(page,'refusal-confirmation');
  await button(page,'Keep Cargo').click();
  await expect(page.getByText('Settlement · refused')).toBeVisible();
});
test('committed failure shows partial compensation and forfeits Items',async({page})=>{
  await page.setViewportSize({width:430,height:840});
  await select(page,'failed after sale');
  await button(page,'Quest').click();
  await expect(page.getByRole('dialog')).toContainText('Sold required Cargo');
  await expect(page.getByText(/Current handover value:/)).toContainText('20 Gold');
  await capture(page,'failed-quest');
  await button(page,'Close').click();
  await button(page,'Play to settlement').click();
  await expect(page.getByRole('heading',{name:'Delivery',exact:true})).toBeVisible();
  await expect(page.getByText('Partial payment').locator('..')).toContainText('20 Gold');
  await capture(page,'partial-payment');
  await button(page,'Hand over all Cargo').click();
  await button(page,'Confirm handover').click();
  await expect(page.getByText('Settlement · unsuccessful')).toBeVisible();
});
test('live offer uses inspectable Cargo at all review widths and restores to the normal Roster',async({page})=>{
  const game=caravanStart('caravanFive').state;
  await installRunState(page,game); await enterRun(page);
  await button(page,'NEXT CHAPTER').click();
  await page.getByTestId('chapter-splash').click();
  await expect(button(page,'Accept Quest')).toBeVisible();
  for(const width of [320,390,430,768,1280]) {
    await page.setViewportSize({width,height:width<400?700:870});
    const dialog=page.getByRole('region',{name:'Quest · THE CARAVAN'});
    await expect(dialog).toContainText('Busting will fail this Quest.');
    await expect(dialog.getByText('100 Gold', {exact:true})).toBeVisible();
    expect(await dialog.evaluate(el=>el.scrollWidth<=el.clientWidth)).toBe(true);
    await dialog.getByRole('button',{name:'Inspect Fragile Cargo Die'}).tap();
    await expect(page.getByTestId('die-details-modal')).toContainText('Right Hands');
    await expect(page.getByText('Preview level',{exact:true})).toHaveCount(0);
    await page.keyboard.press('Escape');
    if(width===1280) await capture(page,'high-risk-offer');
  }
  await button(page,'Accept Quest').click();
  await expect.poll(async()=>(await readRunState(page))?.phase).toBe('round');
  await page.reload();await enterRun(page);
  const saved=(await readRunState(page))!;
  expect(saved.quests!.contracts[0].delivery!.issued).toHaveLength(5);
  expect(saved.diceInventory.storage.every(id=>id!==null)).toBe(true);
});

for (const [revision, price] of [[5, 15], [6, 5]] as const) {
  test('Shop quotes and credits the Cargo sale price for revision ' + revision, async ({page}) => {
    const shop = caravanScenario('caravanBeforeRewind', revision).at(-1)!.state;
    await installRunState(page, shop);
    await enterRun(page);
    const slot = page.getByTestId('collection-slot-storage-0');
    await expect(slot.locator('.collection-die-meta')).toHaveText('Sell ' + price + 'G');
    const sale = slot.getByRole('button', {name:'SELL for ' + price + ' Gold', exact:true});
    await sale.click();
    const confirm = page.getByTestId('confirm-die-disposal');
    await expect(confirm).toContainText(String(price));
    await confirm.click();
    await expect.poll(async () => (await readRunState(page))?.gold).toBe(shop.gold + price);
  });
}
