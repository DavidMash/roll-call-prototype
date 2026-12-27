import {test,expect,type Page} from '@playwright/test';
import fs from 'node:fs';
import {kingdomFixture} from '../src/dev/kingdoms/fixtures';
import {newRun,dispatch} from '../src/game/engine';
import {rosterDice,syncActiveDiceProjection} from '../src/game/inventory';
import {createDieEffect,resetDieRoundState} from '../src/game/specialDice';
import {placeFlameInstance} from '../src/game/flames';
import {decodePortableJson} from '../src/game/portableJson';
import type {Action,GameState} from '../src/game/types';
import {enterRun,seedRunSession,readRunState} from './uiHelpers';

async function open(page:Page,state:GameState,speed:string) {
  await page.goto('/');
  await seedRunSession(page,state);
  await page.goto('/?scoreTrace=1&speed='+speed);
  await enterRun(page);
  await page.evaluate(()=>{
    const hidden=new Set<string>();
    const returns:string[]=[];
    Object.assign(window,{returns});
    function frame(){
      const row=document.querySelector('.score-formula');
      const tile=row?.querySelector('.score-box-pips');
      if(tile){
        const entry=window.rollCallScoreTrace?.slice().reverse().find(e=>e.stage==='tiles'||e.stage==='merge');
        const key=[entry?.generation,entry?.hand].join('/');
        const opacity=Number(getComputedStyle(tile).opacity);
        if(row?.classList.contains('is-merging')&&opacity===0) hidden.add(key);
        if(opacity>0.1&&hidden.has(key)&&!returns.includes(key))returns.push(key);
      }
      requestAnimationFrame(frame);
    }
    frame();
  });
}
async function check(page:Page,label:string){
  const result=await page.evaluate(()=>({trace:window.rollCallScoreTrace!,returns:(window as Window & {returns?:string[]}).returns}));
  fs.mkdirSync('artifacts/phase-7b3',{recursive:true});
  fs.writeFileSync('artifacts/phase-7b3/'+label+'.json',JSON.stringify(result));
  expect(result.trace.length).toBeLessThanOrEqual(256);
  expect(result.trace.some(e=>e.stage==='publish')).toBe(true);
  expect(result.returns).toEqual([]);
  return result.trace;
}

for(const variant of ['sequenced','accelerated','instant','early','merge','speed','curtain','chain']){
  test('formula lifecycle '+variant,async({page})=>{
    test.setTimeout(30000);
    const s=newRun('tile-check',undefined,{rulesRevision:23}).state;
    s.stats.rounds[0].target=s.target=1000000n;
    const dice=rosterDice(s);
    dice.forEach((d,i)=>{d.value=([1,2,3,4,5] as const)[i];});
    dice[0].effects=([variant==='curtain'?'freePlay':'bonus','golden','doubleTime'] as const)
      .map(k=>createDieEffect(0,k,3));
    if(variant==='chain'){
      dice.forEach(d=>{d.value=1});
      const bean=createDieEffect(0,'jumpingBean',1);
      bean.persistent.jumpingBeanNumber=1;
      dice[0].faces.forEach(f=>{f.rank=1});
      dice[0].effects=[bean];
    }
    syncActiveDiceProjection(s);
    s.dieRoundState=resetDieRoundState(dice);
    placeFlameInstance(s,'momentum',100);
    placeFlameInstance(s,'lowball',50);
    s.chargeArmed=true;s.chargeXMult=3;
    const speed=['early','merge','speed'].includes(variant)?'sequenced':
      ['chain','curtain'].includes(variant)?'accelerated':variant;
    await open(page,s,speed);
    if(variant==='curtain'){
      await page.locator('[data-die-id="0"] .die-selection-target').first().click();
      await page.getByTestId('manual-reroll').click();
    }else{
      await page.getByTestId('scorecard-row-'+(variant==='chain'?'pair':'largeStraight')).click();
      await page.getByTestId('play-action').click();
    }
    if(variant==='merge'||variant==='early'){
      if(variant==='merge')await page.locator('.is-merging').waitFor({timeout:12000});
      await page.locator('.playback-skip').evaluate(b=>{(b as HTMLElement).click();(b as HTMLElement).click()});
    }
    if(variant==='speed'){
      await page.getByRole('button',{name:'Open menu',exact:true}).click({timeout:3000});
      await page.getByText('INSTANT',{exact:true}).click({timeout:3000});
      await page.keyboard.press('Escape');
    }
    if(variant==='sequenced'){
      const session=await page.context().newCDPSession(page);
      for(const state of ['frozen','active'] as const)await session.send('Page.setWebLifecycleState',{state});
    }
    await expect(page.locator('.resolution.active')).toHaveCount(0,{timeout:21000});
    const trace=await check(page,variant);
    if(variant==='instant')expect(trace.some(e=>e.stage==='tiles')).toBe(false);
    if(['sequenced','accelerated','chain','curtain'].includes(variant)){
      const merges=trace.filter(e=>e.stage==='merge');
      expect(merges.length).toBeGreaterThan(0);
      if(variant==='chain')expect(new Set(merges.map(e=>e.hand)).size).toBeGreaterThan(1);
    }
    expect((await readRunState(page))?.nextActionId).toBe(1);
  });
}

for(const speed of ['sequenced','accelerated','instant'])test('Foundry tiles stay merged '+speed,async({page})=>{
  const s=kingdomFixture('clockwork','treasury',false,'foundry','fresh',true).state;
  s.dice.forEach((die,i)=>{die.value=i<2?6:1});
  await open(page,s,speed);
  await page.getByTestId('scorecard-row-sixes').click();
  await page.getByTestId('play-action').click();
  await expect(page.locator('.resolution.active')).toHaveCount(0,{timeout:14000});
  const trace=await check(page,'foundry-'+speed);
  const saved=await readRunState(page);
  expect(saved!.temper).toBeGreaterThan(s.temper);
  if(speed!=='instant'){
    const i=trace.findIndex(e=>e.stage==='merge');
    expect(i).toBeGreaterThan(0);
    expect(trace.slice(i).some(e=>e.type==='BOSS_HAND_CHANGED')).toBe(true);
    expect(trace.slice(i).filter(e=>e.stage==='tiles')).toEqual([]);
  }
});

if(process.env.ROLL_CALL_R4==='1')test('private Foundry retry actions 41 to 46',async({page})=>{
  test.setTimeout(80000);
  const archive=JSON.parse(fs.readFileSync('artifacts/phase-7a/r33.json','utf8'));
  let s=newRun(archive.session.state.seed,undefined,{rulesRevision:archive.session.state.rulesRevision}).state;
  const command=(i:number)=>decodePortableJson(archive.chunks[i].action) as Action;
  for(let i=1;i<=40;i++){
    const next=dispatch(s,command(i));expect(next.error).toBeFalsy();s=next.state;
  }
  await open(page,s,'sequenced');
  for(let i=41;i<=46;i++){
    const play=command(i);
    if(play.type!=='PLAY')throw Error('Unexpected fixture');
    for(const id of play.dieIds)await page.locator('[data-die-id="'+id+'"] .die-selection-target').first().click({timeout:4000});
    const row=page.getByTestId('scorecard-row-'+play.hand);
    if(await row.getAttribute('data-state')!=='selected')await row.click();
    await page.getByTestId('play-action').click({timeout:4000});
    await expect.poll(async()=>(await readRunState(page))?.nextActionId).toBe(i);
    const saved=(await readRunState(page))!;
    expect(saved.actionJournal.at(-1)).toMatchObject({hand:play.hand,dieIds:play.dieIds});
    await expect(page.locator('.resolution.active')).toHaveCount(0,{timeout:14000});
    await check(page,'foundry-'+i);
  }
  await expect(page.getByTestId('round-summary')).toBeVisible();
  await page.getByRole('button',{name:/^CONTINUE →/}).click({timeout:5000});
  // Leave without shopping. This continuation deliberately diverges from the archive.
  await page.getByRole('button',{name:/CONTINUE TO CAMP/}).click({timeout:8000});
  await page.getByTestId('shop-stage-continue').click({timeout:5000});
  await page.getByRole('button',{name:'NEXT ROUND',exact:true}).click({timeout:6000});
  await page.getByTestId('run-action-row').getByRole('button',{name:'Continue',exact:true}).click({timeout:5000});
  await expect(page.getByTestId('play-action')).toBeVisible();
  await check(page,'after-foundry');
});
