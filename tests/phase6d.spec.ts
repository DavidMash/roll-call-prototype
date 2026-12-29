import {test,expect,type Page} from '@playwright/test';
import fs from 'node:fs';
import {archive,recordedBefore} from './playtestReplay';
import {installRunState,enterRun,readRunState} from './uiHelpers';
import {TIP_CATALOG,seenKeysForTopic} from '../src/tips/catalog';
import {openInfernoFixture} from '../src/dev/inferno/fixture';

test.use({video:'on'});
test.beforeEach(async ({page})=>{
  await page.addInitScript(keys=>localStorage.setItem('roll-call:tips-progress',JSON.stringify({version:2,seen:keys})),TIP_CATALOG.flatMap(t=>seenKeysForTopic(t.id)));
});
const button=(p:Page,name:string)=>p.getByRole('button',{name,exact:true});
async function shot(page:Page,name:string){
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  await page.screenshot({path:test.info().outputPath(name+'.png')});
}
test('recorded Box Set',async({page})=>{
  test.skip(!fs.existsSync(archive),'Private local archive required');
  await page.setViewportSize({width:390,height:844});
  await installRunState(page,recordedBefore(119),'sequenced');await enterRun(page);
  await expect(page.locator('.encounter-intro p').first()).toHaveText('Your campfire suddenly flares up.');
  await expect(page.locator('.encounter-intro p').last()).toContainText('offering you power');
  await expect(page.locator('.inferno-eyes')).toHaveCount(0);
  await shot(page,'discovery'); await page.getByRole('button',{name:/Skip dialogue/}).click();
  await expect(page.getByTestId('flame-offer-boxSet')).toBeVisible();
  await shot(page,'selection');
  await page.getByTestId('flame-offer-boxSet').getByText('SELECT FLAME').click();
  await page.getByRole('spinbutton',{name:'Gold to invest'}).fill('5');
  await shot(page,'investment');
  await button(page,'Stoke Flame · 5G').click();
  await expect(button(page,'Next Chapter')).toBeVisible();
  expect((await readRunState(page))!.gold).toBe(10);
});
for (const scene of ['weak','unused','return','tier1'] as const)
test('campfire '+scene,async({page})=>{
  await page.setViewportSize({width:scene==='tier1'?1280:375,height:scene==='tier1'?800:667});
  await installRunState(page,openInfernoFixture(scene),'sequenced'); await enterRun(page);
  if (scene==='unused') {
    await expect(page.locator('.encounter-intro p')).toBeVisible();
    await expect(page.locator('.inferno-eyes')).toHaveCount(0);
  } else {
    const line=page.locator('.encounter-intro q');
    await expect(line).toBeVisible();
    if(scene==='return') await expect(line).not.toHaveText('So. You know how to use them.');
    else await expect(line).toHaveText('So. You know how to use them.');
    await expect(page.locator('.inferno-eyes')).toHaveCount(0);
    await expect(page.locator('.encounter-intro strong')).toHaveText('THE INFERNO');
    await shot(page,'reveal');
  }
  await page.getByRole('button',{name:/Skip dialogue/}).click();
  const meter=page.getByTestId('inferno-meter-screen');
  await expect(meter).toBeVisible();
  await expect(meter.locator('.inferno-eyes')).toHaveCount(scene==='unused'?0:1);
  await shot(page,'meter');
  if(scene==='weak'){
    await page.reload();await enterRun(page);
    await expect(meter).toBeVisible();
    await expect(page.locator('.encounter-intro')).toHaveCount(0);
  }
  if(scene==='tier1'){
    await button(page,'Continue').click();
    await button(page,'NOT YET').click();
    await expect(page.locator('.flame-offer').first()).toBeVisible();
    expect((await readRunState(page))!.infernoVisit?.declined).toBe(true);
  }
});
test('same Third Rail card in both contexts',async({page})=>{
  await page.setViewportSize({width:320,height:568});
  let comparison='';
  for(const scene of ['campRail','rail']){
    await installRunState(page,openInfernoFixture(scene),'sequenced');await enterRun(page);
    const card=page.locator('.fire-keeping-card');
    await card.getByRole('spinbutton',{name:'Gold to invest'}).fill('45');
    await expect(card).toContainText('95G → 50G');
    await expect(card).toContainText('×1.1125 Charge');
    if(comparison) expect(await card.innerText()).toBe(comparison);
    comparison=await card.innerText();
    await shot(page,scene);
    await button(page,'Stoke Flame · 45G').click();
    await expect(page.getByTestId('currency-particle').first()).toBeVisible();
    await expect(page.getByTestId('currency-particle')).toHaveCount(0);
    expect((await readRunState(page))!.gold).toBe(50);
  }
});
test('no Gold bypasses investment',async({page})=>{
  await page.goto('/inferno-lab?scene=noGold');
  await expect(button(page,'Next Chapter')).toBeVisible();
  await expect(page.getByRole('spinbutton',{name:'Gold to invest'})).toHaveCount(0);
});
test('large wallet and developed choices',async({page})=>{
  await page.setViewportSize({width:430,height:932});
  const state=openInfernoFixture('developed');
  state.gold=1234567;
  await installRunState(page,state,'sequenced');await enterRun(page);
  await expect(page.locator('.flame-offer').first()).toBeVisible();
  await shot(page,'developed');
  await button(page,'SELECT FLAME').first().click();
  await expect(page.locator('.fire-keeping-card')).toHaveCount(1);
  await page.getByRole('spinbutton',{name:'Gold to invest'}).press('End');
  await expect(page.locator('.fire-keeping-card')).toContainText('1234567G → 1234467G');
  await shot(page,'large');
  await button(page,'Not now').click();
  await expect(button(page,'Next Chapter')).toBeVisible();
  expect((await readRunState(page))!.gold).toBe(1234567);
});
test('frozen meter and accelerated discovery',async({page})=>{
  await page.goto('/inferno-lab?scene=cooldown');
  await expect(page.getByTestId('inferno-meter-screen')).toHaveAttribute('data-dormant','true');
  await page.goto('/inferno-lab?scene=first&fast');
  await expect(page.locator('.encounter-intro p').first()).toBeVisible();
  await page.getByRole('button',{name:/Skip dialogue/}).click();
  await expect(button(page,'SELECT FLAME').first()).toBeVisible({timeout:3500});
});
test('lab Bonfire pays Temper and finishes before continuation',async({page})=>{
  await page.setViewportSize({width:768,height:1024});
  await page.goto('/inferno-lab?scene=first');
  await button(page,'SELECT FLAME').first().click();
  await page.getByRole('spinbutton',{name:'Gold to invest'}).press('End');
  await button(page,'Stoke Flame · 100G').click();
  await expect(page.getByTestId('currency-particle').first()).toBeVisible();
  await shot(page,'bonfire');
  await expect(button(page,'Next Chapter')).toBeEnabled();
  await expect(page.getByTestId('stat-gold')).toHaveText('50G');
  await expect(page.getByTestId('stat-temper')).toHaveText('13T');
  await expect(page.getByTestId('chapter-inferno')).toContainText('Bonfire · +10 Temper');
});
test('gift spends the last Gold once and restores the receipt',async({page})=>{
  const state=openInfernoFixture('rail');
  await installRunState(page,state,'sequenced');await enterRun(page);
  await page.getByRole('spinbutton',{name:'Gold to invest'}).press('End');
  await expect(page.locator('.stoke-compare')).toContainText('After +95G · 95G');
  await button(page,'Stoke Flame · 95G').dblclick();
  await expect(button(page,'Next Chapter')).toBeEnabled();
  await page.reload();await enterRun(page);
  await expect(button(page,'Next Chapter')).toBeEnabled();
  const saved=(await readRunState(page))!;
  expect(saved.gold).toBe(0);
  // IndexedDB compacts the transient per-Round stats arrays. The ledger owns the receipt.
  expect(saved.actionJournal.filter(action=>action.type==='STOKE_FLAME')).toHaveLength(1);
  expect(saved.stats.totalFlameInvestment).toBe(state.stats.totalFlameInvestment+95);
  expect(saved.flameSlots[0]?.investedGold).toBe(95);
});
