import {test,expect,type Page} from '@playwright/test';
const dir='artifacts/phase-7e1/';
const shot=async(p:Page,id:string)=>p.screenshot({path:dir+id+'.png',fullPage:true});
test('expression sheet',async({page:p})=>{
  const tag=process.env.OLD?'before':'after';
  await p.setViewportSize({width:700,height:1240});
  await p.goto('/tests/fixtures/expressions.html');
  await expect(p.locator('.royal-eyes')).toHaveCount(7);
  if(!process.env.OLD){
    await expect(p.locator('[data-character=pilgrim] .left-eye')).toHaveCount(3);
    for(const mode of ['ordinary','turn-band','finish-eyes']){
      const levels=await p.locator('.royal-eyes').evaluateAll((els,c)=>els.map(el=>{
        el.parentElement!.className=c;
        return [...el.querySelectorAll('.left-eye,.right-eye')].map(n=>getComputedStyle(n).opacity);
      }),mode);
      expect(levels).toEqual(Array(7).fill(['1','1']));
    }
    await p.locator('article').evaluateAll(els=>els.forEach(el=>el.removeAttribute('class')));
  }
  await shot(p,tag);
  await p.setViewportSize({width:390,height:844});
  await p.goto('/tests/fixtures/expressions.html?line');
  await p.locator('q').waitFor();
  const y=(await p.locator('q').boundingBox())!.y;
  await shot(p,tag+'-line');
  await p.locator('.intro-art .character-art').waitFor();
  if(!process.env.OLD)expect((await p.locator('q').boundingBox())!.y).toBe(y);
  await shot(p,tag+'-identity');
});
const sizes=[[320,568],[360,800],[375,667],[390,844],[412,915],[430,932],[667,375],[844,390],[932,430],[768,1024],[1280,800],[1920,1080]];
async function visit(p:Page,query:string,speed='sequenced'){
  await p.goto('/camp-review?reset&pilot&'+query+'&speed='+speed);
  await p.getByRole('button',{name:/^Continue Free Play/}).click({timeout:12000});
}
async function accept(p:Page,n:number,speed='sequenced',id='meter'){
  await visit(p,'identity='+id+'&level='+n,speed);
  await p.locator('.inferno-meter-continue button').click({timeout:6500});
  await p.getByRole('button',{name:'TAKE THE DEAL',exact:true}).click({timeout:4000});
  await p.locator('.engulf-film').waitFor({timeout:3000});
}
const offer='pockets&leg=2&scene=offer&assignment=';
test('exact and multiple gifts, rotation and narrow viewports',async({page:p})=>{
  await accept(p,99,'instant');
  await p.getByText('Exact values').click();
  expect((await p.locator('.engulfment-new-multiplier').innerText()).length).toBeGreaterThan(30);
  await shot(p,'large');
  await p.getByText('Compact values').click();
  for(const [width,height] of sizes){
    await p.setViewportSize({width,height});
    await expect(p.locator('dialog footer button')).toBeInViewport({ratio:1});
    expect(await p.locator('dialog main').evaluate(m=>m.scrollWidth-m.clientWidth)).toBeLessThan(2);
  }
  for(const id of ['multiple','die']){
    await accept(p,1,'instant',id);
    await expect(p.locator('.consume-values p')).toContainText(id==='multiple'?'/':'Die');
    await shot(p,id);
  }
});
test('six roadside presenters, instant identification and unlimited reading',async({page:p})=>{
  await p.addInitScript(()=>localStorage.setItem('roll-call.dialogue.auto','false'));
  for(const id of ['pilgrim','hunter','caravan','cartel','collector','hexer']){
    await visit(p,offer+id,'instant');
    await expect(p.locator('.encounter-intro strong')).toBeVisible();
    if(id==='pilgrim'){
      for(const [width,height] of sizes){
        await p.setViewportSize({width,height});
        await expect(p.locator('.encounter-intro button')).toBeInViewport({ratio:1});
        await expect(p.locator('.encounter-intro q')).toBeInViewport({ratio:1});
      }
      await p.waitForTimeout(4100);
    }
    await p.locator('.encounter-intro button').press('Enter');
    await expect(p.locator('.encounter-intro')).toHaveCount(0);
    if(id==='pilgrim')await expect(p.getByText('Accept Quest')).toBeVisible();
  }
});
const movies=['fire0','fire1','fire3','fire5','fast','still','skip','restore','instant','road','early','unlimited','landscape','full','fail'];
for(const k of movies) test('review '+k,async({browser,baseURL})=>{
  test.skip(!process.env.MEDIA);
  const size=k==='landscape'?{width:667,height:375}:{width:390,height:844};
  const ctx=await browser.newContext({baseURL,viewport:size,reducedMotion:k==='still'?'reduce':'no-preference',recordVideo:{dir:dir+'raw',size}});
  const p=await ctx.newPage(),video=p.video()!;
  try{
    if(k==='full'||k==='fail'){
      await visit(p,'pockets&results&leg=2&assignment=pilgrim&scene='+k);
      await p.getByRole('button',{name:/^CONTINUE →/}).click({timeout:6000});
      await p.locator('.camp-settlement').waitFor({timeout:9000});
      await expect(p.locator('.camp-settlement .character-art')).toHaveAttribute('data-pose',k==='full'?'pleased':'displeased');
      await shot(p,k);
    }else if(['road','early','unlimited','landscape'].includes(k)){
      if(k==='unlimited')await p.addInitScript(()=>localStorage.setItem('roll-call.dialogue.auto','false'));
      await visit(p,offer+(k==='landscape'?'caravan':'pilgrim'));
      const q=p.locator('.encounter-intro q');
      await q.waitFor({timeout:3500});
      const box=await q.boundingBox();
      if(k==='early')await p.locator('.encounter-intro button').dblclick();
      else{
        await p.locator('.encounter-intro strong').waitFor();
        const start=Date.now();
        await p.waitForTimeout(730);
        expect(await q.boundingBox()).toEqual(box);
        await shot(p,k);
        if(k==='unlimited'){
          await p.waitForTimeout(4100);
          await p.locator('.encounter-intro button').press('Enter');
        }
        await q.waitFor({state:'detached',timeout:7000});
        console.log(k,Date.now()-start);
        expect(Date.now()-start).toBeGreaterThan(3900);
      }
      await expect(p.getByText('Accept Quest')).toBeVisible();
    }else{
      await accept(p,Number(k.at(-1))||0,k==='fast'?'accelerated':k==='instant'?'instant':'sequenced');
      const start=Date.now();
      if(k==='skip')await p.locator('.deal-skip').dblclick();
      if(k==='fire0'){
        await p.waitForTimeout(1300);await shot(p,'offering');
        await p.waitForTimeout(450);await shot(p,'pull');
      }
      if(k==='restore'){
        await p.waitForTimeout(3100);await p.reload();
        await p.getByRole('button',{name:/^Continue Free Play/}).click();
        await expect(p.locator('.deal-skip')).toHaveCount(0);
      }
      await p.locator('.engulf-film[data-settled=true]').waitFor({timeout:7500});
      console.log(k,Date.now()-start);
      await shot(p,k);
    }
    await p.waitForTimeout(1600);
  }finally{
    await ctx.close();
    await video.saveAs(dir+k+'.webm');await video.delete();
  }
});

test('campaign receipts, assisted arrival and Pelt inspection',async({page:p})=>{
  await p.setViewportSize({width:390,height:844});
  await visit(p,'victory=ally','instant');
  await p.locator('.resolution-film[data-phase=ready] footer button').click();
  await expect(p.locator('.cq-copy [data-character=pilgrim]')).toHaveAttribute('data-pose','pleased',{timeout:18000});
  await shot(p,'ally');
  await visit(p,'pockets&assignment=pilgrim&scene=lostLesson','instant');
  await expect(p.locator('[data-character=pilgrim]')).toHaveAttribute('data-pose','displeased');
  await p.getByRole('button',{name:'Continue',exact:true}).click();
  await expect(p.getByTestId('shop-progression-action')).toBeVisible();
  await visit(p,'pockets&demo=ally','instant');
  await p.getByTestId('shop-progression-action').click();
  await expect(p.locator('.encounter-intro .royal-eyes')).toBeVisible();
  await p.locator('.encounter-intro button').press('Enter');
  await expect(p.locator('.encounter-intro [data-character=pilgrim]')).toHaveAttribute('data-pose','determined');
  await p.locator('.encounter-intro button').press('Enter');
  await expect(p.getByTestId('trial-arrival')).toBeVisible();
  await visit(p,'pockets&leg=2&assignment=hunter&scene=partial','instant');
  await p.locator('.header-item-inventory button:visible').first().click();
  await expect(p.locator('.mantine-Modal-content')).toContainText('final Camp before the Guardian');
  await shot(p,'pelt');
});
test('long reading, hidden document, blocking inspection and focus',async({page:p})=>{
  await p.goto('/tests/fixtures/expressions.html?line&long');
  const next=p.locator('.encounter-intro button');
  await expect(next).toBeFocused();
  await p.evaluate(()=>document.documentElement.style.fontSize='125%');
  await p.setViewportSize({width:320,height:568});
  const box=await p.locator('q').boundingBox();
  await expect(next).toContainText('4');
  expect(await p.locator('q').boundingBox()).toEqual(box);
  await p.evaluate(()=>{
    Object.defineProperty(document,'hidden',{configurable:true,value:true});
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await p.waitForTimeout(1500);
  await expect(next).toContainText('4');
  await p.evaluate(()=>{
    document.body.appendChild(document.createElement('dialog')).showModal();
    Reflect.deleteProperty(document,'hidden');
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await p.waitForTimeout(1700);
  await expect(next).toContainText('4');
  await p.evaluate(()=>document.querySelector('dialog')!.close());
  await expect(next).toContainText('3');
  await p.setViewportSize({width:667,height:375});
  await expect(next).toBeInViewport({ratio:1});
});
test('optimized guest restores a committed deal and persists the menu preference',async({page:p})=>{
  await p.goto('/@vite/client');
  await p.evaluate(async()=>{
    const root='/src/';
    const {checkpoint}=await import(root+'dev/identity/campaign.ts');
    const {IndexedDbRunRepository,RUN_DATABASE_NAME}=await import(root+'game/runRepository.ts');
    const repo=new IndexedDbRunRepository(RUN_DATABASE_NAME+'-guest');
    const {run,chunks}=checkpoint('meter',1);
    await repo.commit('normal',run.session,chunks);
  });
  await p.route('**/*', r=>{
    const path=new URL(r.request().url()).pathname;
    if(path.startsWith('/api/'))return r.fulfill({json:{configured:false,user:null}});
    return r.fulfill({path:path.startsWith('/assets/')||path.endsWith('.svg')?'dist'+path:'dist/index.html'});
  });
  await p.goto('/?guest=1');
  const enter=()=>p.getByRole('button',{name:/^Continue Free Play/}).click();
  await enter();
  await p.locator('.inferno-meter-continue button').click();
  await p.locator('.menu-trigger').click();
  const sw=p.getByRole('switch',{name:/^Auto-advance dialogue/});
  await expect(sw).toBeChecked();
  await sw.press('Space');
  await expect(sw).not.toBeChecked();
  await p.keyboard.press('Escape');
  await p.getByText('TAKE THE DEAL',{exact:true}).click();
  await p.locator('.deal-skip').waitFor();
  await p.waitForTimeout(1650);
  await p.reload();
  await enter();
  await expect(p.locator('.engulf-film')).toHaveAttribute('data-settled','true');
  await expect(p.locator('.engulf-film')).toHaveAttribute('data-hue','blue');
  await p.locator('.engulf-film footer button').press('Enter');
  await expect(p.getByTestId('inferno-reward-screen')).toBeVisible();
  await p.locator('.menu-trigger').click();
  await expect(sw).not.toBeChecked();
});
test('repeated live films, disposal and reading cost',async({page:p})=>{
  test.setTimeout(65000);
  const c=await p.context().newCDPSession(p);
  await c.send('Performance.enable');
  await p.setViewportSize({width:390,height:844});
  for(const scene of ['fire','road','fire','road']){
    if(scene==='fire')await accept(p,3);
    else await visit(p,offer+'pilgrim');
    const times=await p.evaluate(()=>new Promise<number[]>(resolve=>{
      const a:number[]=[];
      let last=performance.now();
      const start=last;
      function tick(t:number){
        if(t>last)a.push(t-last);last=t;
        if(t-start>=5100)resolve(a.sort((a,b)=>a-b));else requestAnimationFrame(tick);
      }
      requestAnimationFrame(tick);
    }));
    if(scene==='fire')await p.locator('.engulf-film footer button').click();
    else await p.locator('.encounter-intro button').click();
    await p.waitForTimeout(450);
    await c.send('HeapProfiler.collectGarbage');
    const metrics=await c.send('Memory.getDOMCounters');
    const heap=await c.send('Runtime.getHeapUsage');
    console.log(scene, [0.5,0.95].map(v=>times[Math.floor(v*times.length)].toFixed(1)),metrics,Math.round(heap.usedSize/1048576));
  }
});


test('roadside priority keeps decisions behind the shared reader',async({page:p})=>{
  test.setTimeout(54000);
  await p.addInitScript(()=>localStorage.setItem('roll-call.dialogue.auto','false'));
  for(const [journey,name,target] of [
    ['early','THE MERCHANT','.merch-buy'],['police','THE POLICE','Run'],
    ['debt','THE ENFORCER','.duel-head'],['revenge','THE HEXER','.duel-head']
  ]){
    await visit(p,journey==='revenge'?'revenge=greedy&case=seed52&results&build=strong':'routes&journey='+journey,'instant');
    if(journey==='revenge'){
      await p.getByRole('button',{name:/^CONTINUE →/}).click();
      await p.getByRole('button',{name:/Settle Quest/i}).click();
    }
    await p.getByTestId('shop-progression-action').click({timeout:6500});
    await expect(p.locator('.encounter-intro strong')).toHaveText(name);
    const choice=target==='Run'?p.getByRole('button',{name:'Run',exact:true}):p.locator(target).first();
    await expect(choice).toBeHidden();
    await p.locator('.encounter-intro button').press('Enter');
    await expect(choice).toBeVisible();
  }
});

test('warm page replacement and cancellation sample',async({page:p})=>{
  test.setTimeout(65000);
  const c=await p.context().newCDPSession(p);
  await p.setViewportSize({width:390,height:844});
  for(let i=0;i<8;i++){
    await accept(p,1,'accelerated');
    await p.locator('.deal-skip').click();
    await p.locator('.engulf-film footer button').click();
    await expect(p.getByTestId('inferno-reward-screen')).toBeVisible();
    await p.waitForTimeout(400);
    await c.send('HeapProfiler.collectGarbage');
    console.log('warm',i,await c.send('Memory.getDOMCounters'),Math.round((await c.send('Runtime.getHeapUsage')).usedSize/1048576));
  }
});
