import {test,expect,type Page} from '@playwright/test';
import {installRunState,enterRun} from './uiHelpers';
import {kingdomFixture,unlockFixtureShop} from '../src/dev/kingdoms/fixtures';
import {POT_IDS,POT_RULES,type PotId} from '../src/game/treasuries';
import {placeFlameInstance,recalculateMaxCharge} from '../src/game/flames';
import {legalHandCombinations} from '../src/game/selection';
import {availableHandIds} from '../src/game/hands';

const dir='artifacts/phase-7d1/';
const sizes=[[320,568],[360,800],[375,667],[390,844],[412,915],[430,932],[667,375],[844,390],[932,430],[768,1024],[1280,800],[1920,1080]];
const shot=(page:Page,id:string)=>page.screenshot({path:dir+'screenshots/'+id+'.png'});
const fixture=(id:PotId)=>kingdomFixture('clockwork','treasury',false,id,'fresh',false,true).state;
test('campaign arrival, all objectives, restore and twelve layouts',async({page})=>{
  test.setTimeout(110000);
  for(const [n,id] of POT_IDS.entries()){
    await page.setViewportSize({width:390,height:844});
    const s=kingdomFixture('clockwork','treasury-preparation',false,id,'fresh',true,true).state;
    unlockFixtureShop(s);
    await installRunState(page,s); await enterRun(page);
    await page.getByRole('button',{name:'NEXT ROUND',exact:true}).click({timeout:5000});
    const panel=page.getByTestId('encounter-details');
    await expect(panel).toContainText('Clear to collect');
    await shot(page,id+'-arrival');
    await panel.getByRole('button',{name:'Begin Round'}).click();
    const pot=page.getByTestId('gold-pot');
    await expect(pot).toContainText(POT_RULES[id]);
    await page.waitForTimeout(500);
    await shot(page,id+'-game');
    if(id==='mint'){
      const target=await page.locator('[data-mint=true]').getAttribute('data-die-id');
      await page.reload();await enterRun(page);
      await expect(page.locator('[data-mint=true]')).toHaveAttribute('data-die-id',target!);
    }
    if(id==='archive')await expect(page.locator('[data-archive=true]')).toHaveCount(4);
    for(const [width,height] of [sizes[n],sizes[n+6]]){
      await page.setViewportSize({width,height});await page.waitForTimeout(400);
      await shot(page,'size-'+width);
      for(const selector of ['.gold-pot','[data-testid=play-action]','[data-testid=manual-reroll]','.dice-dock .die-selection-target','.scorecard-row']){
        const box=await page.locator(selector).first().boundingBox();
        expect.soft(box,selector).toBeTruthy();
        if(box)expect.soft(box.x>=-1 && box.y>=-1 && box.x+box.width<=width+1 && box.y+box.height<=height+1,JSON.stringify({width,selector,box})).toBeTruthy();
      }
    }
  }
});

for(const id of POT_IDS)test('standard payout '+id,async({browser,baseURL})=>{
  test.setTimeout(48000);
  const viewport={width:390,height:844};
  const ctx=await browser.newContext({baseURL,viewport,recordVideo:{dir:dir+'raw',size:viewport}});
  const p=await ctx.newPage();
  p.setDefaultTimeout(6000);
  try {
    const s=fixture(id);
    s.dice.forEach(d=>d.value=6);
    s.infernoMultiplier=id==='bank'?5n:1000n;
    if(id==='bank'){
      placeFlameInstance(s,'momentum',100);
      recalculateMaxCharge(s);s.chargeXMult=2;
    }
    if(id==='archive'){
      const rank=s.treasury!.eligible.find(h=>['ones','twos','threes','fours','fives','sixes'].includes(h));
      if(rank)s.dice.forEach(d=>d.value=(['ones','twos','threes','fours','fives','sixes'].indexOf(rank)+1) as 1);
    }
    await installRunState(p,s,'sequenced');await enterRun(p);
    const pot=p.getByTestId('gold-pot');
    await expect(pot).toBeEnabled();
    await p.waitForTimeout(600);
    if(id==='vault'){
      await p.locator('.dice-dock .die-selection-target').first().click();
      await p.getByTestId('manual-reroll').click();
      await expect(pot).toContainText('20/25');
      await expect(pot).toBeEnabled();
      await shot(p,'vault-spent');
    }
    const hand=id==='archive'?s.treasury!.eligible.find(h=>legalHandCombinations(s,h).length)!:
      id==='bank'||id==='tax'?'pair':'sixes';
    await p.getByTestId('scorecard-row-'+hand).click();
    if(id==='bank'){
      await expect(pot).toContainText('Est.');
      await shot(p,'bank-before');
      const before=await pot.textContent();
      await p.getByRole('button',{name:/^Arm Charge/i}).click();
      expect(await pot.textContent()).not.toEqual(before);
      await shot(p,'bank-after');
    }
    await p.waitForTimeout(450);
    await p.getByTestId('play-action').click();
    if(id!=='vault'){
      await p.waitForFunction(()=>!!document.querySelector('.pot-flight'),null,{timeout:18000});
      await shot(p,id+'-flight');
    }
    await p.waitForFunction(()=>!!document.querySelector('[data-source=treasury]'),null,{timeout:18000});
    await p.waitForTimeout(230);await shot(p,id+'-payment');
    await expect(p.getByTestId('round-summary')).toContainText('Treasury pot',{timeout:13000});
    await p.waitForTimeout(450);await shot(p,id+'-summary');
  } finally {await ctx.close()}
  await p.video()!.saveAs(dir+'recordings/'+id+'.webm');
});
test('forfeit and retry',async({page})=>{
  const s=fixture('vault');
  s.consumed=availableHandIds(s);
  await page.setViewportSize({width:390,height:844});await installRunState(page,s);await enterRun(page);
  await page.getByTestId('retreat-action').click({timeout:5000});
  await page.waitForTimeout(700);await shot(page,'bust');
  await page.getByRole('button',{name:/Continue/i}).first().click();
  await expect(page.getByTestId('bust-shop-banner')).toBeVisible();
});

test('isolated review preserves the pot, dense Roster and independent Gold',async({page})=>{
  await page.setViewportSize({width:320,height:568});
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.goto('/treasury-review?id=mine&mode=dense&reset&speed=instant');
  await page.getByRole('button',{name:/^Continue Free Play/}).click({timeout:8000});
  await expect(page.locator('.dice-dock .die-selection-target')).toHaveCount(7);
  await page.getByTestId('scorecard-row-sixes').click();
  await page.getByTestId('play-action').click();
  const pot=page.getByTestId('gold-pot');
  await expect(pot).not.toContainText('0/25');
  await expect(page.getByTestId('stat-gold')).not.toContainText('0G');
  await expect(pot).toBeEnabled();
  const held=await pot.textContent();
  await page.waitForTimeout(400);await shot(page,'dense');
  await page.reload();await page.getByRole('button',{name:/^Continue Free Play/}).click();
  await expect(pot).toHaveText(held!);
  await expect(page.locator('.pot-flight')).toHaveCount(0);
});

test('review Archive reaches a playable natural Chapter',async({page})=>{
  await page.goto('/treasury-review?id=archive&reset&speed=instant');
  await page.getByRole('button',{name:/^Continue Free Play/}).click({timeout:9000});
  await expect(page.locator('[data-archive=true]')).toHaveCount(4);
});
