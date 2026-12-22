import {chromium} from 'playwright';
import {mkdir,rename,unlink} from 'node:fs/promises';
const dir='artifacts/phase-5b7c4b/review';
await mkdir(dir,{recursive:true});
const browser=await chromium.launch({channel:'chrome'});
try{
 for(const [scenario,width,height] of [['lesson',390,844],['lessonGraduate',1120,800]]){
  const viewport={width,height};
  const context=await browser.newContext({viewport,recordVideo:{dir,size:viewport}});
  try{
    const url='http://localhost:4000/quest-lab?lesson='+scenario;
    const setup=await context.newPage();
    await setup.goto(url);
    await setup.getByText('Enter next Chapter',{exact:true}).click();
    await setup.getByText('Skip dialogue',{exact:true}).waitFor();
    await setup.close();
    await unlink(await setup.video().path());
    const page=await context.newPage();
    const button=name=>page.getByRole('button',{name,exact:true});
    // Reading time in recordings only. Tests synchronize on visible state.
    const read=(ms=1350)=>page.waitForTimeout(ms);
    const click=async(name,ms)=>{await button(name).waitFor();await read(ms);await button(name).click()};
    await page.goto(url);
    await click('Skip dialogue');
    await click('Accept Quest',2600);
    await click('Continue',500);
    await click('Play to settlement');
    for(let i=0;i<(scenario==='lesson'?2:3);i++)await click('Next line',1800);
    await click('Continue',2100);
    await click('Play to settlement');
    if(scenario==='lesson'){
      await click('Simulate allied defeat');
      await page.getByText(/Assistance · unavailable/).waitFor();
    }else{
      await click('Simulate allied victory');
      await click('Play to settlement');
      await click('Settle Quest');
      await page.getByText('QUEST REWARDS',{exact:true}).waitFor();
    }
    await read(2000);
    await page.close();
    await rename(await page.video().path(),dir+'/'+scenario+'.webm');
  }finally{await context.close()}
 }
}finally{await browser.close()}
