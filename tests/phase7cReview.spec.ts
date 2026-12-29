import {test,expect,type Page,type Locator} from '@playwright/test';
import {enterRun,installRunState} from './uiHelpers';
import {recordedBefore} from './playtestReplay';
import fs from 'node:fs';
import type {Action} from '../src/game/types';
import {decodePortableJson} from '../src/game/portableJson';
import {dispatch,newRun} from '../src/game/engine';
import {placeFlameInstance} from '../src/game/flames';
import {Resolver} from '../src/game/effects';
import {createCollectibleDie} from '../src/game/dice';
import {createDieEffect,resetDieRoundState} from '../src/game/specialDice';
import {rosterDice,syncActiveDiceProjection} from '../src/game/inventory';
import {grantItem,increaseItemCapacity,ITEM_TYPES} from '../src/game/items';
import {guardCamp} from '../src/dev/guardianFixture';
import {guardianLaunch} from '../src/dev/king';
import {openEncounter} from '../src/game/battlePersistence';

const root='artifacts/phase-7c/';
test.use({hasTouch:true});
async function capture(p:Page,key:string){
  if(process.env.ROLL_REVIEW!=='after')return;
  await p.waitForTimeout(500);
  const {width,height}=p.viewportSize()!;
  await p.screenshot({path:root+'after/'+key+'-'+width+'x'+height+'.png'});
}
function journey(name:string,run:(p:Page)=>Promise<void>){
  if(process.env.ROLL_REVIEW!=='after'){
    if(['investment','training','severus'].includes(name)){
      test(name,async({page})=>{
        await page.setViewportSize({width:390,height:844});
        await run(page);
      });
    }
    return;
  }
  test(name,async({browser,baseURL})=>{
    const ctx=await browser.newContext({baseURL,hasTouch:true,viewport:{width:390,height:844},
      recordVideo:{dir:root+'raw',size:{width:844,height:844}}});
    const p=await ctx.newPage();
    p.setDefaultTimeout(5500);
    try{await run(p)}finally{await ctx.close()}
    await p.video()!.saveAs(root+'recordings/'+name+'.webm');
  });
}
const fresh=()=>newRun('display-check',undefined,{rulesRevision:23}).state;
async function start(p:Page,s:ReturnType<typeof fresh>){
  await installRunState(p,s);await enterRun(p);await p.waitForTimeout(800);
}
async function repeat(p:Page,b:Locator,times:number){
  await b.scrollIntoViewIfNeeded();
  const initial=await b.boundingBox();
  console.log('Target',initial);
  for(let i=0;i<times;i++){
    await expect(b).toBeEnabled();
    expect((await b.boundingBox())!.y).toBeCloseTo(initial!.y,0);
    await b.tap();await p.waitForTimeout(480);
  }
}
journey('investment',async p=>{
  for(const gold of [0,13]){
    const s=fresh();s.gold=gold;placeFlameInstance(s,'momentum',87);
    new Resolver(s).openShop();s.shop!.stage='flames';
    await start(p,s);
    if(!gold){await capture(p,'zero');continue}
    await repeat(p,p.locator('[data-testid^=stoke-flame-][data-testid$="-1"]'),3);
    await capture(p,'near');
    await repeat(p,p.locator('[data-testid^=stoke-flame-][data-testid$="-right"]'),2);
    await expect(p.locator('.fire-keeping-card').first()).toContainText(/bonfire/i);
    await capture(p,'bonfire');
  }
});
journey('training',async p=>{
  const s=fresh();s.forgeUnlocked=true;s.handLevels.twos=64;s.handLevels.threes=31;s.gold=50;new Resolver(s).openShop();s.shop!.stage='train';
  await start(p,s);
  await repeat(p,p.locator('[data-testid^=train-]:enabled').first(),3);
  await capture(p,'trained');
  await p.locator('.training-hand-summary').first().tap();await capture(p,'next');
  await p.locator('.training-hand-summary').first().tap();
  const expensive=p.getByTestId('train-twos');
  await expect(expensive).toBeDisabled();
  const detail=p.getByRole('button',{name:'Inspect Twos Training'});
  await detail.tap();
  await expect(p.getByText('Cost · 2,251,799,813,685,248 Gold')).toBeVisible();
  await capture(p,'price');await detail.tap();
  await p.setViewportSize({width:320,height:568});
  await expect(expensive).toBeInViewport();
  expect(await expensive.locator('.mantine-Button-label').evaluate(e=>e.scrollWidth<=e.clientWidth+1)).toBe(true);
  await p.setViewportSize({width:390,height:844});
  for(const tab of ['shop','forge']){
    await p.getByTestId('shop-stage-'+tab).tap();await capture(p,tab);
    if(tab==='shop'){
      await p.locator('.dice-offer-info').first().tap();await capture(p,'dieinfo');await p.keyboard.press('Escape');
    }
  }
});
journey('merchant-tour',async p=>{
  await start(p,recordedBefore(60));
  await p.getByRole('button',{name:/CONTINUE →/}).tap();
  await p.getByRole('button',{name:/Inspect Whistle/}).tap();
  await capture(p,'whistle');await p.keyboard.press('Escape');
  await p.getByRole('button',{name:/Buy Whistle/}).tap();
  await expect(p.getByTestId('stat-gold')).toHaveAccessibleName('Gold 8');
  await capture(p,'paid');await p.getByRole('button',{name:/CONTINUE TO CAMP/}).tap();
  await capture(p,'return');
});
journey('delivery',async p=>{
  await start(p,recordedBefore(260));
  await p.locator('.human [data-testid=scorecard-row-threes]').tap();
  await p.locator('.human .play-action').tap();
  await expect(p.locator('.outcome-continue')).toBeVisible({timeout:20000});await capture(p,'victory');
  await p.locator('.outcome-continue').tap();
  for(const name of [/CONTINUE →/,/Hand over all Cargo/,/Confirm handover/])await p.getByRole('button',{name}).tap();
  await expect(p.locator('.quest-receipt')).toBeVisible();await capture(p,'receipt');
});
journey('navigation',async p=>{
  const s=guardCamp('clockwork',0,'Wanderer',3,undefined,23);
  await start(p,openEncounter(s,guardianLaunch(s)).resolution.state);
  for(const who of ['opponent','ally','human']){
    await p.locator('.duel-names .'+who).tap();await capture(p,who);
  }
});
journey('values',async p=>{
  for(let n=2;n<=7;n++){
    const s=fresh(),inv=s.diceInventory;
    for(let id=5;id<n;id++){inv.instances[id]=createCollectibleDie(id);inv.roster.push(id)}
    inv.nextDieId=Math.max(5,n);for(let id=n;id<5;id++){inv.storage[id]=inv.roster[id];inv.roster[id]=null}
    const d=rosterDice(s)[1];d.effects=[createDieEffect(d.id,'tank'),createDieEffect(d.id,'furnace')];
    syncActiveDiceProjection(s);s.dieRoundState=resetDieRoundState(rosterDice(s));
    s.gold=123456789;s.temper=123456;
    for(let i=0;i<2;i++)increaseItemCapacity(s);
    for(const t of ITEM_TYPES.slice(0,5))grantItem(s,t);
    s.target=s.stats.rounds[0].target=10n**BigInt(n===7?400:(n-1)*3)+2n;
    s.score=n===7?s.target-1n:s.target*7n/8n;
    await start(p,s);await capture(p,'digits'+n);
    if(n===7){
      await p.getByRole('button',{name:/Inspect Score and Goal/}).tap();
      await expect(p.getByRole('dialog')).toContainText('000');await capture(p,'exact');
      await p.keyboard.press('Escape');
      const c=await p.context().newCDPSession(p);
      for(let i=0;i<3;i++){
        for(const [width,height] of [[320,568],[844,390],[430,932]]){
          await p.setViewportSize({width,height});await p.waitForTimeout(220);
          if(i===0)await capture(p,'dense');
        }
        await c.send('HeapProfiler.collectGarbage');console.log('Resize',await c.send('Memory.getDOMCounters'),await p.locator('canvas').count());
      }
      await p.getByTestId('furnace-action-'+d.id).tap();await capture(p,'furnace');
    }
  }
});
journey('risk',async p=>{
  const s=guardCamp('clockwork',0,undefined,3,undefined,23);
  const d=rosterDice(s)[0];d.effects=[createDieEffect(d.id,'kingpin')];syncActiveDiceProjection(s);
  s.shop!.stage='shop';await start(p,s);await p.locator('.camp-risk summary').tap();await capture(p,'risk');
  await p.getByTestId('collection-slot-roster-0').getByText('INFO').tap();await capture(p,'kingpin');
});
journey('results',async p=>{
  const a=JSON.parse(fs.readFileSync('artifacts/phase-7a/r33.json','utf8'));
  let s=newRun(a.session.state.seed,undefined,{rulesRevision:a.session.state.rulesRevision}).state;
  const seen=new Set<string>();
  for(const chunk of a.chunks.slice(1,47)){
    const r=dispatch(s,decodePortableJson(chunk.action) as Action);expect(r.error).toBeFalsy();s=r.state;
    const kind=s.phase==='roundSummary'?(s.round===3?'treasury':'win'):s.bust?'bust':'';
    if(!kind||seen.has(kind))continue;
    seen.add(kind);await start(p,s);await capture(p,kind);
    if(seen.size===3)break;
  }
  console.log([...seen]);
});
journey('pressure',async p=>{
  await p.goto('/battle-preview?clean&build=stand&q=5&flurry=1&steps=chance&speed=Instant');
  await expect(p.locator('.duel-status')).toContainText('11 PTS TO SURVIVE',{timeout:10000});await capture(p,'pressure');
  for(const kind of ['loss','huge']){
    await p.goto('/battle-preview?clean&finish='+kind+'&speed=Instant');
    await p.locator('.duel[data-turn=human][aria-busy=false] .human [data-testid=scorecard-row-chance]').tap();
    await p.locator('.human .go').tap();
    await expect(p.locator('.battle-finish[data-stage=results]')).toBeVisible({timeout:12000});
    await capture(p,kind);
  }
});
journey('severus',async p=>{
  await p.goto('/guardian?kingdom=draconian&chapter=2&build=punch&index=0&instant');
  await p.getByRole('button',{name:'Begin Battle'}).tap();
  await capture(p,'unlock');
  await p.locator('.king-pendulum button').first().tap();
  for(const hand of ['ones','chance','pair','sixes']){
    const board=p.locator('.duel[data-turn=human][aria-busy=false] .duel-board.human');
    const row=board.getByTestId('scorecard-row-'+hand);
    await row.tap();
    if(hand==='pair'){
      await capture(p,'stand');
      for(const el of await board.locator('.hand-impossible').all()){
        expect(await el.evaluate(n=>n.scrollWidth<=n.parentElement!.clientWidth+1)).toBe(true);
      }
    }
    await board.getByTestId('play-action').tap();
  }
  await expect(p.locator('.battle-finish')).toBeVisible({timeout:10000});
  await capture(p,'defeat');
});
