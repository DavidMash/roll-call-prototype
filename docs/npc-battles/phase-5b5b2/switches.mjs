// Sample the incoming participant during real animated transitions.
import { chromium, expect } from '@playwright/test';
const browser = await chromium.launch({ channel: 'chrome' });
try {
  const page = await browser.newPage({
    baseURL: process.env.REVIEW_URL || 'http://127.0.0.1:4007',
    viewport: {width:390, height:844}, reducedMotion:'no-preference'
  });
  await page.goto('/battle-preview?character=Hunter&build=density&q=5&flurry=1&select=chance');
  await expect(page.locator('.duel')).toHaveAttribute('aria-busy','false',{timeout:20000});
  await expect(page.locator('[data-rive-surface-ready=true][data-rive-initialized=true]')).toHaveCount(11);
  await page.evaluate(()=>{
    const stage=document.querySelector('.duel');
    const log=window.timing={duration:[],samples:0,blank:0,rolls:0};
    function onFrame(){
      if(stage.dataset.moving==='true'){
        for(const c of stage.querySelectorAll('.duel-board:not(.away) .die canvas')){
          const box=c.getBoundingClientRect(),die=c.closest('.die').getBoundingClientRect();
          const x=Math.round((die.x+die.width/2-box.x)*c.width/box.width);
          const y=Math.round((die.y+die.height/2-box.y)*c.height/box.height);
          if(c.closest('[data-rive-opening-phase]'))log.rolls++;
          const data=c.getContext('2d').getImageData(x-6,y-6,12,12).data;
          log.samples++;
          if(!data.some((v,i)=> i%4===3&&v>160))log.blank++;
        }
      }
      requestAnimationFrame(onFrame)
    }
    const rim=document.querySelector('.view-rim');
    rim.addEventListener('transitionend',e=>{if(e.propertyName==='transform')log.duration.push(e.elapsedTime)});
    requestAnimationFrame(onFrame);
  });
  for(let i=0;i<50;i++){
    const side=i%2?'human':'opponent';
    await page.locator('.duel-names .'+side).click();
    await page.waitForFunction(side=>document.querySelector('.duel[data-moving=false]')?.dataset.view===side,side);
  }
  await page.locator('.view-rim').evaluate(el=>Promise.all(el.getAnimations().map(a=>a.finished)));
  console.log(await page.evaluate(()=>{const {duration,...counts}=window.timing;return {...counts,rimTransitions:duration.length,seconds:[...new Set(duration)]}}));
}finally{await browser.close()}
