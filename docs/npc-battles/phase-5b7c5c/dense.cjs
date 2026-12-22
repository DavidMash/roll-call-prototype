// Bounded follow-up to the transition test. Reuse the already running dev server.
const { chromium } = require('playwright');
(async () => {
  const browser = await chromium.launch({channel:'chrome'});
  try {
    const page = await browser.newPage({viewport:{width:390,height:844}});
    page.setDefaultTimeout(11000);
    const cdp = await page.context().newCDPSession(page);
    const read = async () => {
      await cdp.send('HeapProfiler.collectGarbage');
      return {heap:(await cdp.send('Runtime.getHeapUsage')).usedSize, ...await cdp.send('Memory.getDOMCounters')};
    };
    for (let i=0;i<(process.argv.includes('--restarts')?6:3);i++) {
      if (!i) await page.goto('http://localhost:4000/team-lab?match=Dense');
      else {
        await page.getByRole('button',{name:'Open menu'}).click();
        await page.getByRole('button',{name:'Restart battle'}).click();
      }
      await page.locator('.skip-entry').click();
      await page.waitForFunction(()=>document.querySelectorAll('[data-rive-surface-ready=true]').length>=13);
      console.log('ready',i,await read());
      await page.waitForTimeout(1800);
      console.log('settled',i,await read());
    }
    if(process.argv.includes('--restarts')){await page.close();return;}
    await page.locator('.human [data-testid=scorecard-row-chance]').click();
    await page.evaluate(()=>{
      const state=window.measure={t:performance.now(),frames:[],long:[],seen:new Set()};
      let previous=performance.now();
      const tick=t=>{
        state.frames.push(t-previous);
        previous=t;
        const root=document.querySelector('.duel');
        if(root.dataset.frame)state.seen.add(root.dataset.frame);
        if(state.frames.length<2400&&!state.done)requestAnimationFrame(tick);
      };
      new PerformanceObserver(entries=>entries.getEntries().forEach(e=>state.long.push(e.duration))).observe({type:'longtask'});
      requestAnimationFrame(tick);
    });
    await page.locator('.human .go').click();
    await page.locator('.duel[data-sequence="1"][aria-busy=false]').waitFor({timeout:60000});
    console.log('dense scoring',await page.evaluate(()=>{
      const m=window.measure;
      m.done=true;
      m.frames.sort((a,b)=>a-b);
      return {ms:performance.now()-m.t,frames:m.frames.length,median:m.frames[Math.floor(.5*m.frames.length)],
        p95:m.frames[Math.floor(.95*m.frames.length)],long:m.long.length,worst:Math.max(0,...m.long),events:[...m.seen]};
    }));
    await page.close();
  } finally {await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
