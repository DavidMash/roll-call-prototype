import {test,expect,type Page} from '@playwright/test';
import {deserialize} from 'node:v8';
import fs from 'node:fs';
import {enterRun,installRunState} from './uiHelpers';
import {newRun} from '../src/game/engine';
import {recordedBefore} from './playtestReplay';
import {guardCamp,reviewCamp} from '../src/dev/guardianFixture';
import {guardianLaunch} from '../src/dev/king';
import {streetLaunch} from '../src/dev/alliedTrial';
import {openEncounter} from '../src/game/battlePersistence';
import {placeFlameInstance} from '../src/game/flames';
import {Resolver} from '../src/game/effects';

const stage=process.env.ROLL_REVIEW;
const root='artifacts/phase-7c/'+stage;
const sizes=[[320,568],[360,800],[375,667],[390,844],[412,915],[430,932],[667,375],[844,390],[932,430],[768,1024],[1280,800],[1920,1080]];
const play='[data-testid=play-action],.duel-board:not(.away) .go';
async function shot(p:Page,id:string){
  await p.waitForTimeout(380);
  const data=await p.evaluate(sel=>{
    const rect=(e:Element)=>{const {x,y,width,height,bottom}=e.getBoundingClientRect();
      return [x,y,width,height,bottom].map(Math.round)};
    const q=(s:string)=>Array.from(document.querySelectorAll(s)).filter(e=>e.getBoundingClientRect().width);
    return {play:q(sel).map(rect),footer:q('.run-action-row button,.merchant-checkout button').map(rect),
      dice:q('.dice-dock .die-selection-target').map(rect),width:document.documentElement.scrollWidth,
      structure:q('.app-container,.duel,.duel-board:not(.away),.round-screen,.duel-field').map(e=>[e.className,...Array.from(e.children).map(c=>[c.className.toString().split(' ')[0],...rect(c)])])};
  },play);
  const {width,height}=p.viewportSize()!;
  const file=root+'/'+id+'-'+width+'x'+height;
  if(stage==='after'){
    expect(data.width).toBeLessThanOrEqual(width);
    for(const [x,y,w,,bottom] of [...data.play,...data.footer]){
      expect(Math.min(x,y)).toBeGreaterThanOrEqual(-1);
      expect(x+w).toBeLessThanOrEqual(width+1);
      expect(bottom).toBeLessThanOrEqual(height+1);
    }
  }
  await p.screenshot({path:file+'.png'});
  fs.writeFileSync(file+'.json',JSON.stringify(data));
}
function fixture(id:string){
  if(id==='merchant')return recordedBefore(60);
  if(['solo','allied','police'].includes(id)){
    const s=id==='police'?reviewCamp(new URLSearchParams('street=police')):guardCamp('clockwork',0,id==='allied'?'Wanderer':undefined,3,undefined,23);
    return openEncounter(s,id==='police'?streetLaunch(s):guardianLaunch(s)).resolution.state;
  }
  const s=newRun('display-check',undefined,{rulesRevision:23}).state;
  if(id==='stoke'){
    s.gold=50;placeFlameInstance(s,'momentum',87);
    new Resolver(s).openShop();s.shop!.stage='flames';
  }
  return s;
}
if(stage)for(const id of ['2261','1814','520','1003','2231','2334','988','merchant','stoke','ordinary','solo','allied','police']){
  test('review '+id,async({page})=>{
    await page.setViewportSize({width:390,height:844});
    page.setDefaultTimeout(6000);
    page.setDefaultNavigationTimeout(15000);
    if(/^\d+$/.test(id)){
      await page.goto('/');
      const archive=deserialize(fs.readFileSync('artifacts/phase-7a/'+id+'.bin'));
      await page.evaluate(async({state,runId,chunks})=>{
        const db=await new Promise<IDBDatabase>(ok=>{
          const r=indexedDB.open('roll-call-runs',1);
          r.onsuccess=()=>ok(r.result);
        });
        const tx=db.transaction(['sessions','ledgerChunks'],'readwrite');
        tx.objectStore('sessions').put({slot:'normal',runId,state,formatVersion:3,coverage:state.historyV2Coverage,
          committedActionId:state.nextActionId,committedHistorySeq:state.nextHistorySeq});
        for(const chunk of chunks)tx.objectStore('ledgerChunks').put({...chunk,key:[runId,chunk.ordinal]});
        await new Promise(ok=>tx.oncomplete=ok);db.close();
      },archive);
      await page.goto('/?speed=instant');
    }else await installRunState(page,fixture(id));
    await enterRun(page);
    if(id==='merchant')await page.getByRole('button',{name:/CONTINUE →/}).click({timeout:4500});
    await page.waitForTimeout(850);
    for(const [width,height] of ['ordinary','allied'].includes(id)?sizes:[[390,844],[320,568],[844,390]]){
      await page.setViewportSize({width,height});await shot(page,id);
    }
    if(stage==='after'&&['1003','2231'].includes(id)){
      await page.setViewportSize({width:320,height:568});
      const forward=page.getByTestId('run-action-row').getByRole('button').last();
      await expect(forward).toBeInViewport({ratio:.99});
      await forward.tap();
      if(id==='1003')await expect(page.getByTestId('forge-shop')).toBeVisible();
      else await expect(page.getByTestId('round-summary')).toHaveCount(0);
    }
  });
}

test.use({hasTouch:true});
for(const id of ['ordinary','solo','allied'])test('rotation and settled centers '+id,async({page})=>{
  await page.route('**/*.wasm*',async route=>{await page.waitForTimeout(270);await route.continue()});
  await page.setViewportSize({width:390,height:844});
  await installRunState(page,fixture(id));await enterRun(page);
  const board=page.locator(id==='ordinary'?'.app-container':'.duel-board.human:not(.away)');
  const action=board.getByTestId('play-action');
  await expect(action).toBeVisible({timeout:12000});
  const canvases=board.locator('.dice-dock canvas');
  await expect(canvases.first()).toBeVisible();
  const first=await canvases.first().elementHandle();
  for(const [width,height] of [[320,568],[844,390],[667,375],[932,430],[390,844]]){
    await page.setViewportSize({width,height});
    await page.waitForTimeout(200);
    await expect(action).toBeInViewport({ratio:.98});
    const rects=await board.locator('.die-selection-target').evaluateAll(ns=>ns.map(n=>n.getBoundingClientRect().toJSON()));
    expect(rects.length).toBeGreaterThan(1);
    rects.forEach((r,i)=>{expect(r.bottom).toBeLessThanOrEqual(height);if(i)expect(r.left).toBeGreaterThanOrEqual(rects[i-1].right-1)});
    expect(await first!.evaluate(n=>n.isConnected)).toBe(true);
  }
  await page.setViewportSize({width:844,height:390});
  await board.getByTestId('scorecard-row-chance').tap();
  await expect(action).toBeEnabled();
  await action.focus();
  await page.keyboard.press('Enter');
  await expect(board.getByTestId('scorecard-row-chance')).not.toHaveAttribute('data-state','selected');
});
test('feedback viewport contraction returns to settled Dice',async({page,context})=>{
  await page.route('**/api/account/session',r=>r.fulfill({json:{configured:true,welcomeDismissed:true,
    user:{id:'local-review',name:'Review',email:'review@example.invalid'}}}));
  await page.route('**/api/saves/active',r=>r.fulfill({json:{save:null}}));
  await page.setViewportSize({width:390,height:844});
  await installRunState(page,fixture('ordinary'));await enterRun(page);
  await page.getByRole('button',{name:'Open menu',exact:true}).tap({timeout:9000});
  await page.getByRole('button',{name:'Add a playtest note'}).tap({timeout:5000});
  const note=page.getByLabel('Note',{exact:true});
  await note.fill('Local layout check');
  await page.setViewportSize({width:390,height:420});
  await note.scrollIntoViewIfNeeded();
  await expect(note).toBeInViewport();
  await page.getByRole('button',{name:'Cancel',exact:true}).tap();
  await page.setViewportSize({width:390,height:764});
  const c=await context.newCDPSession(page);
  await c.send('Page.setWebLifecycleState',{state:'frozen'});
  await c.send('Page.setWebLifecycleState',{state:'active'});
  await page.setViewportSize({width:390,height:844});
  await expect(page.getByTestId('play-action')).toBeInViewport({ratio:.98});
  await page.getByTestId('scorecard-row-chance').tap();
  await expect(page.getByTestId('play-action')).toBeEnabled();
});
test('larger text, reduced motion and changing pixel density keep the Roster operable',async({page,context})=>{
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.setViewportSize({width:390,height:844});
  await installRunState(page,fixture('ordinary'));await enterRun(page);
  const action=page.getByTestId('play-action');
  await expect(action).toBeVisible({timeout:12000});
  const session=await context.newCDPSession(page);
  await page.addStyleTag({content:'html {font-size:125% !important}'});
  for(const scale of [2,3,1]){
    await session.send('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:scale,mobile:true});
    await expect.poll(()=>page.evaluate(()=>window.devicePixelRatio)).toBe(scale);
    await expect(action).toBeInViewport({ratio:.98});
    const targets=page.locator('.dice-dock .die-selection-target');
    await expect(targets).toHaveCount(5);
    const boxes=await targets.evaluateAll(ns=>ns.map(n=>n.getBoundingClientRect().toJSON()));
    boxes.forEach((r,i)=>{if(i)expect(r.left).toBeGreaterThanOrEqual(boxes[i-1].right-1)});
  }
  await session.send('Emulation.setPageScaleFactor',{pageScaleFactor:1.25});
  await expect.poll(()=>page.evaluate(()=>visualViewport?.scale)).toBeCloseTo(1.25);
  await session.send('Emulation.setPageScaleFactor',{pageScaleFactor:1});
  await page.getByTestId('scorecard-row-chance').tap();
  await action.tap();
  await expect(page.getByTestId('scorecard-row-chance')).not.toHaveAttribute('data-state','selected');
});
