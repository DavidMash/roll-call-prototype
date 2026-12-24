import {test,expect,type Page} from '@playwright/test';
import {enterRun,readRunState,seedRunSession,goToShopStage} from '../../../tests/uiHelpers';
import {TIP_CATALOG,seenKeysForTopic} from '../../../src/tips/catalog';
import {guardCamp} from '../../../src/dev/guardianFixture';
import {equipReview} from '../../../src/dev/pressureReview';
import {kingdomFixture} from '../../../src/dev/kingdoms/fixtures';
import {openInfernoFixture} from '../../../src/dev/inferno/fixture';

import {liveMerchantFixture} from '../../../src/dev/merchant/liveFixture';
import {merchantPrice} from '../../../src/game/merchant';
import {ITEMS} from '../../../src/game/items';
import {newRun,dispatch} from '../../../src/game/engine';
import {Resolver} from '../../../src/game/effects';
import {fixtureAction} from '../../../src/dev/characters/questFixtures';
import {currentQuest,questCommand} from '../../../src/game/quests';
import {caravanStart} from '../../../src/dev/characters/caravanStart';

function damagedCamp(){
  let r = newRun('road-10');
  r.state.round = 7;
  r.state.infernoMultiplier = 20n;
  new Resolver(r.state).startChapterRound();
  for(let n=0;n<26 && r.state.phase!=='shop';n++){
    const q=currentQuest(r.state);
    const a=q ? questCommand(q,q.stage==='encounter'?'SHOW_QUEST_OFFER':'DECLINE_QUEST') : fixtureAction(r.state);
    if(!a) throw Error(r.state.phase);
    r=dispatch(r.state,a);
    if(r.error) throw Error(r.error);
  }
  return r.state;
}

const shot = async (p:Page,name:string)=>{
  await p.waitForTimeout(350);
  await p.screenshot({path:'artifacts/phase-6h1/images/'+name+'.png'});
  expect(await p.evaluate(()=>document.documentElement.scrollWidth-innerWidth)).toBeLessThanOrEqual(1);
};
test.beforeEach(async({page})=>{
  page.setDefaultTimeout(9500);
  await page.addInitScript(keys=>{
    localStorage.setItem('roll-call:tips-progress',JSON.stringify({version:2,seen:keys}));
    const perf=(window as any).probe={tasks:[],frames:[],writes:[]};
    new PerformanceObserver(list=>perf.tasks.push(...list.getEntries().map(e=>e.duration))).observe({type:'longtask'});
    const original=IDBDatabase.prototype.transaction;
    IDBDatabase.prototype.transaction=function(...args:Parameters<typeof original>){
      const t=original.apply(this,args),start=performance.now();
      if(t.mode==='readwrite') t.addEventListener('complete',()=>perf.writes.push(performance.now()-start));
      return t;
    };
    let last=0;
    requestAnimationFrame(function frame(t){
      if(last&&perf.frames.length<5000)perf.frames.push(t-last);
      last=t;requestAnimationFrame(frame);
    });
  },TIP_CATALOG.flatMap(t=>seenKeysForTopic(t.id)));
});
async function sample(page:Page,name:string){
  const c=await page.context().newCDPSession(page);
  const before=await c.send('Runtime.getHeapUsage');
  await c.send('HeapProfiler.collectGarbage');
  const after=await c.send('Runtime.getHeapUsage');
  console.log(name,JSON.stringify({before:before.usedSize,after:after.usedSize,...await c.send('Memory.getDOMCounters'),
    ...await page.evaluate(async()=>{
      const {frames,tasks,writes}=(window as any).probe;
      frames.sort((a:number,b:number)=>a-b);
      return {canvases:document.querySelectorAll('.die canvas').length,ready:document.querySelectorAll('[data-rive-surface-ready=true]').length,
        p95:frames[Math.floor(frames.length*.95)],long:tasks.length,maxTask:Math.max(0,...tasks),
        writes:writes.length,maxWrite:Math.max(0,...writes),bytes:(await navigator.storage.estimate()).usage,
        transferred:performance.getEntriesByType('resource').reduce((n,x)=>n+(x as PerformanceResourceTiming).transferSize,0)};
    })}));
  await c.detach();
}
for(const [seed,w,h] of [
  ['roll-1ulvv9w-1gxjgop',320,568],['clock-22',390,844],['castle-87',430,932],
  ['castle-44',768,1024],['dispatch-147',1440,900],['clock-22',844,390]
] as const)test('candidate guest '+seed+' '+w,async({page})=>{
  await page.setViewportSize({width:w,height:h});
  await page.goto('/?seed='+seed+'&speed=instant&legacyCampaign=18&signature=D&zone=100');
  const guest=page.getByRole('link',{name:'Play as Guest on this device'});
  await expect(guest).toBeVisible();
  if(w===390){await shot(page,'landing');await sample(page,'landing')}
  await guest.click();
  await page.getByRole('button',{name:'FREE PLAY',exact:true}).click();
  await page.getByTestId('chapter-splash').click();
  await expect(page.locator('.atlas-stop')).toHaveCount(6);
  if(w===390)await shot(page,'map');
  await page.getByRole('button',{name:'Continue',exact:true}).click();
  const play=page.getByTestId('play-action');
  await expect(page.getByRole('button',{name:'Skip playback'})).toBeHidden();
  await expect(page.locator('.die-selection-target').first()).toBeEnabled();
  if(w===844) {
    await shot(page,'landscape-top');
    await play.scrollIntoViewIfNeeded();
  }
  await expect(play).toBeInViewport({ratio:0.95});
  await expect(page.locator('[data-rive-surface-ready=true]')).toHaveCount(5);
  await shot(page,'round-'+w);
  const s=(await readRunState(page))!;
  expect(s.rulesRevision).toBe(23);
  expect(s.seed).toBe(seed);
  expect(s.quests?.opportunities??[]).toEqual([]);
  await page.getByTestId('scorecard-row-chance').click();
  await play.click();
  await expect.poll(async()=>(await readRunState(page))?.nextActionId).toBeGreaterThan(s.nextActionId);
  await sample(page,'play'+w);
  const journal=(await readRunState(page))!.actionJournal;
  await page.reload();
  await expect(page.getByRole('button',{name:/^Continue Free Play/})).toBeVisible();
  await enterRun(page);
  await expect.poll(async()=>(await readRunState(page))?.actionJournal).toEqual(journal);
});
for(const id of ['solo','allied','mint','fire','merchant','quest','damage'] as const)test('candidate controlled '+id,async({page})=>{
  await page.setViewportSize({width:390,height:844});
  const state=id==='merchant'?liveMerchantFixture(4,'premium',23):
    id==='damage'?damagedCamp():id==='quest'?caravanStart('caravanFirst').state:id==='mint'?kingdomFixture('clockwork','treasury',false,'mint','fresh',true).state:
    id==='fire'?openInfernoFixture('first'):equipReview(guardCamp('clockwork',0,id==='allied'?'Wanderer':undefined,2,undefined,23),2,'seven');
  if(id==='mint')state.dice.forEach((die,i)=>{die.value=i<2?6:1});
  await page.goto('/?guest=1');
  await expect(page.getByRole('button',{name:'FREE PLAY',exact:true})).toBeVisible();
  await seedRunSession(page,state);
  expect((await readRunState(page))?.phase).toBe(state.phase);
  await page.goto('/?guest=1&speed=instant&seed='+encodeURIComponent(state.seed));
  await expect(page.getByRole('button',{name:/^Continue Free Play/})).toBeVisible();
  expect((await readRunState(page))?.phase).toBe(state.phase);
  await page.locator('.continue-card').click();
  if(id==='merchant'){
    const offer=state.merchant!.offers.find(o=>o.discount)!;
    const price=merchantPrice(offer,23);
    const buy=page.getByRole('button',{name:'Buy '+ITEMS[offer.type].name+' for '+price+' Gold'});
    await expect(buy.locator('del')).toBeVisible();
    await shot(page,'merchant');
    await buy.click();
    await expect.poll(async()=>(await readRunState(page))?.gold).toBe(state.gold-price);
    await page.reload();
    await page.locator('.continue-card').click();
    await expect(page.getByTestId('stat-gold')).toHaveAccessibleName('Gold '+(state.gold-price));
    return;
  }
  if(id==='quest'){
    await page.getByRole('button',{name:'NEXT CHAPTER'}).click();
    const panel=page.getByTestId('encounter-details');
    await expect(panel).toContainText('Quest',{timeout:10000});
    await shot(page,'quest');
    await panel.getByRole('button',{name:'Accept Quest'}).click();
    await expect(page.getByTestId('run-map-transition')).toBeVisible();
    return;
  }
  if(id==='damage'){
    await expect(page.getByTestId('shop-stage-indicator')).toBeVisible();
    await goToShopStage(page,'flames');
    await page.getByRole('button',{name:'NEXT ROUND'}).click();
    await expect(page.locator('[data-damage="3"]')).toHaveCount(1);
    await shot(page,'damage');await sample(page,'damage');return;
  }
  if(id==='mint'){
    await expect(page.getByTestId('boss-panel')).toBeVisible();
    await page.getByTestId('scorecard-row-sixes').click();
    await page.getByTestId('play-action').click();
    await expect(page.getByTestId('boss-panel')).toContainText('rolled',{timeout:15000});
    const s=(await readRunState(page))!;
    expect(s.gold).toBe(state.gold+s.treasury!.mintRoll!.earned);
    await shot(page,'mint');return;
  }
  if(id==='fire'){
    const select=page.getByText('SELECT FLAME',{exact:true}).first();
    await expect(select).toBeVisible();await shot(page,'gifts');await select.click();
    await expect(page.getByRole('slider')).toBeVisible();await shot(page,'invest');
    await page.getByRole('slider').fill('5');
    await page.getByRole('button',{name:/Stoke Flame .*5G/}).click();
    await expect.poll(async()=>(await readRunState(page))?.gold).toBe(state.gold-5);
    return;
  }
  await expect(page.getByTestId('shop-stage-indicator')).toBeVisible();
  await goToShopStage(page,'flames');await shot(page,'camp');await sample(page,'camp');
  await page.getByRole('button',{name:'NEXT ROUND',exact:true}).click();
  await expect(page.getByTestId('encounter-details')).toContainText('528');
  await shot(page,'trial');
  await page.getByRole('button',{name:'Begin Battle'}).click();
  const select=async(side:string)=>page.locator('.duel-head button.'+side).click();
  for(let i=0;i<12;i++){
    await select('opponent');
    await expect(page.locator('.duel-board.opponent .signature-crown')).toBeVisible();
    if(!i)await shot(page,id);
    if(id==='allied')await select('ally');
    await select('human');
    if([0,5,11].includes(i))await sample(page,id+i);
  }
});

test('candidate rejected checkpoint survives the write retry interval and reload', async ({page}) => {
  await page.goto('/?guest=1');
  const free = page.getByRole('button',{name:'FREE PLAY',exact:true});
  await expect(free).toBeEnabled();
  // Deliberately mix a historical checkpoint and a newer envelope.
  const bad = guardCamp('clockwork');
  bad.rulesRevision = 23;
  expect(bad.roundCheckpoint?.board.rulesRevision).toBe(19);
  await seedRunSession(page,bad);
  const original = await readRunState(page);
  await page.reload();
  const retry = page.getByRole('button',{name:'Reload and retry'});
  await expect(retry).toBeVisible();
  await expect(free).toBeDisabled();
  await expect(page.getByRole('button',{name:'PLAY SCENARIOS'})).toBeEnabled();
  await page.waitForTimeout(1600);
  expect(await readRunState(page)).toEqual(original);
  await retry.click();
  await expect(retry).toBeVisible();
  await expect(free).toBeDisabled();
  expect(await readRunState(page)).toEqual(original);
});

test('candidate repeated Free Play replacement through the main menu',async({page})=>{
  test.setTimeout(90000);
  await page.setViewportSize({width:390,height:844});
  await page.goto('/?guest=1&seed=clock-22&speed=instant');
  const button=(name:string)=>page.getByRole('button',{name,exact:true});
  await button('FREE PLAY').click();
  for(let i=0;i<=8;i++){
    await page.getByTestId('chapter-splash').click();
    await button('Continue').click();
    await expect(page.locator('.die-selection-target').first()).toBeEnabled();
    await expect(page.locator('[data-rive-surface-ready=true]')).toHaveCount(5);
    await page.waitForTimeout(400);
    await sample(page,'restart'+i);
    await button('Open menu').click();
    await button('Return to main menu').click();
    await expect(button('NEW FREE PLAY')).toBeVisible();
    if(i===8) break;
    await button('NEW FREE PLAY').click();
    await button('START FREE PLAY').click();
  }
});
