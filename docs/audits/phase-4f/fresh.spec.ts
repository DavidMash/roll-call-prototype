// Copy into tests/ of an isolated checkout. Supply RC4F_TRACE and RC4F_MEDIA.
import {expect,test} from '@playwright/test';
import {readFileSync,appendFileSync} from 'node:fs';
import {join} from 'node:path';
test.use({viewport:{width:1280,height:850},video:'on'});
test('fresh guest through the first Inferno',async({page},info)=>{
 test.setTimeout(720000);page.setDefaultTimeout(18000);
 const trace=JSON.parse(readFileSync(process.env.RC4F_TRACE!,'utf8'));
 const media=process.env.RC4F_MEDIA!;
 const id=(n:string)=>page.getByTestId(n);
 const button=(n:string|RegExp)=>page.getByRole('button',{name:n,exact:typeof n==='string'});
 const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto('/?seed='+trace.seed);
 await button('FREE PLAY').click();
 await page.addLocatorHandler(id('chapter-splash'),async()=>{await id('chapter-splash').click()});
 await page.addLocatorHandler(id('run-map-transition'),async()=>{await id('run-action-row').getByRole('button',{name:'Continue',exact:true}).click()});
 await page.addLocatorHandler(button('GOT IT'),async()=>{await button('GOT IT').click()},{noWaitAfter:true});
 await page.addLocatorHandler(page.locator('.bust-state'),async()=>{await button('Continue').click()});
 let round=1;
 for(const [i,a] of trace.trace.entries()){
  console.log(i,a.type,round);
  const t=Date.now();
  switch(a.type){
   case 'PLAY':case 'MANUAL_REROLL':{
    if(a.type==='PLAY')await id('scorecard-row-'+a.hand).click();
    const dice=id('dice-dock').getByRole('button',{name:/^Die [1-5],/});
    for(let j=0;j<5;j++){
     const d=dice.nth(j);
     if((await d.getAttribute('aria-pressed')==='true')!==a.dieIds.includes(j))await d.click();
    }
    if(a.type==='PLAY' && await id('scorecard-row-'+a.hand).getAttribute('aria-pressed')!=='true')await id('scorecard-row-'+a.hand).click();
    if(i===0)await page.screenshot({path:join(media,'first-hand.png')});
    await id(a.type==='PLAY'?'play-action':'manual-reroll').click();break;
   }
   case 'CONTINUE_ROUND_SUMMARY':await id('round-summary').waitFor();await button(/^CONTINUE/i).last().click();break;
   case 'SET_SHOP_STAGE':await id('shop-stage-'+a.stage).click();break;
   case 'TRAIN_HAND':await id('train-'+a.hand).click();break;
   case 'CONTINUE_BOSS_INTRO':await id('boss-encounter-continue').click();break;
   case 'NEXT_ROUND':case 'RETRY_ROUND':case 'NEXT_CHAPTER':
    await button(a.type==='NEXT_ROUND'?'NEXT ROUND':a.type==='NEXT_CHAPTER'?'MEET THE INFERNO':/^RETRY ROUND/).click();
    if(a.type==='NEXT_ROUND')round++;break;
   case 'MERCHANT':await button(/Continue to Camp/i).click();break;
   case 'UNLOCK_SHOP_EXIT':break; // Automatic presentation gate.
   case 'ADVANCE_INFERNO_VISIT':await button(a.stage==='intro'?'Skip dialogue':a.stage==='invest'?'Not now':'Next Chapter').click();break;
   case 'CHOOSE_FLAME':await button('SELECT FLAME').first().click();break;
   default:throw Error(a.type);
  }
  appendFileSync(info.outputPath('timing.jsonl'),JSON.stringify({i,round,action:a.type,ms:Date.now()-t})+'\n');
 }
 const skip=button('Skip dialogue');await skip.waitFor();await page.screenshot({path:join(media,'chapter-two.png')});await skip.click();
 await expect.poll(()=>errors.join(' ')).toContain('Invalid Quest continuation');
});