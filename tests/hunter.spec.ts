import { expect, test, type Page } from '@playwright/test';
import { hunterStart } from '../src/dev/characters/hunterFixtures';
import { TIPS_ENABLED_STORAGE_KEY } from '../src/uiSettings';
import { enterRun, installRunState, readRunState } from './uiHelpers';

test.use({hasTouch:true, reducedMotion:'reduce', video:'on'});
const button=(p:Page,name:string)=>p.getByRole('button',{name,exact:true});
const shot=(p:Page,name:string)=>p.screenshot({path:test.info().outputPath(name+'.png')});
test.beforeEach(async({page})=>{await page.addInitScript(key=>localStorage.setItem(key,'false'),TIPS_ENABLED_STORAGE_KEY);});
async function playMarked(page:Page) {
  await page.locator('[data-prey="available"] .scorecard-row').click();
  const primary=page.getByTestId('play-action');
  if(await primary.isVisible()) await primary.click();
  else await page.locator('.scorecard-quick-play').click();
}
for (const width of [320,390,430,768,1280]) {
  test('capture and resolve a Pelt through the scorecard at '+width,async({page})=>{
    await page.setViewportSize({width,height:width<500?844:920});
    const allActive=width===320;
    const initial=hunterStart(allActive?'huntActive':'huntFull').state;
    await installRunState(page,initial);await enterRun(page);
    await expect(page.locator('[data-prey="available"]')).toContainText('Chance');
    if(width===1280)await shot(page,'prey-placement');
    await playMarked(page);
    const modal=page.getByRole('dialog',{name:/Make room for Pelt/});await expect(modal).toBeVisible();
    if(allActive)await expect(modal).toContainText('Every slot holds an active Item');
    if(width===390) {
      await shot(page,'full-inventory');
      await page.reload();await enterRun(page);await expect(modal).toBeVisible();
      await modal.getByRole('button',{name:'SELECT TO SELL'}).first().tap();
      await modal.getByRole('button',{name:'Cancel',exact:true}).tap();
      expect((await readRunState(page))!.gold).toBe(initial.gold);
    }
    const before=(await readRunState(page))!.gold;
    if(width===320 || width===390) {
      if(width===320) await shot(page,'incoming-sale');
      await button(page,'Sell incoming Pelt · 10G').tap();
      await expect.poll(async()=>(await readRunState(page))!.gold).toBe(before+10);
    } else if(width===430) await button(page,'Leave Pelt').tap();
    else {
      await modal.getByRole('button',{name:'SELECT TO SELL'}).first().click();
      await modal.getByRole('button',{name:/Sell for.*Take/}).click();
      await expect.poll(async()=>(await readRunState(page))!.itemInventory.slots[0]?.type).toBe('pelt');
    }
    await expect(modal).toHaveCount(0);
    await expect(page.locator('[data-prey="captured"]')).toContainText('Chance');
    if(width===1280) await shot(page,'captured');
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  });
}
test('held Pelt quote shows the change in both rewards and cancels safely',async({page})=>{
  await installRunState(page,hunterStart('huntSale').state);await enterRun(page);
  await page.getByTestId('item-slot-1').click();
  await page.getByRole('button',{name:'Sell Pelt for 10 Gold'}).first().click();
  const dialog=page.getByRole('dialog',{name:'SELL ITEM'});
  await expect(dialog).toContainText('50G to 25G');await expect(dialog).toContainText('1 to 0');await shot(page,'held-sale');
  await button(page,'Cancel').click();await page.keyboard.press('Escape');
  await button(page,'Quest').click();await expect(page.getByRole('dialog')).toContainText('2 Pelts · 50 Gold');
});
test('a seeded Chapter introduction leads to a Hunt, a capture, settlement and the prepared Shop',async({page})=>{
  await page.goto('/quest-lab');
  await page.getByRole('combobox',{name:'Fixture'}).click();
  await page.getByRole('option',{name:'Hunter · Chapter introduction',exact:true}).click();
  await button(page,'Enter next Chapter').click();
  await expect(button(page,'Continue · Skip dialogue')).toBeVisible({timeout:15000});
  await shot(page,'intro');await button(page,'Continue · Skip dialogue').click();
  await expect(page.getByRole('region',{name:/Quest .*THE HUNTER/})).toBeVisible();
  await page.getByText('View rewards',{exact:true}).click();await shot(page,'offer');await button(page,'Accept Quest').click();
  await expect(page.getByTestId('run-map-transition')).toBeVisible();
  await button(page,'Continue').click();
  await expect(page.getByText('PREY · Threes',{exact:true})).toBeVisible();
  await button(page,'Roll first Die').click();
  await expect(page.getByText('PREY · Fours',{exact:true})).toBeVisible();
  await button(page,'Play marked Hand').click();await button(page,'Quest').click();
  await expect(page.getByRole('dialog')).toContainText('1 Pelt · 25 Gold');await shot(page,'progression');
  await button(page,'Close').click();await button(page,'Play to settlement').click();
  // The lab stops its play-through for each full-inventory capture.
  for(let round=0;round<6;round++) {
    const sell=button(page,'Sell incoming Pelt · 10G');
    await sell.or(button(page,'Settle Quest')).first().waitFor();
    if(!await sell.isVisible())break;
    await sell.click();await button(page,'Play to settlement').click();
  }
  await expect(button(page,'Settle Quest')).toBeVisible();
  const dialog=page.getByRole('dialog',{name:'The Hunter Quest'});
  await expect(dialog).toContainText(/Choose [123] of 3 Items/);await shot(page,'settlement');
  await button(page,'Settle Quest').click();await button(page,'TAKE').first().click();
  await expect(page.getByRole('heading',{name:/Camp/})).toBeVisible();
});
