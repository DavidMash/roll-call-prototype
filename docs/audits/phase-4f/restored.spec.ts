// Run from the isolated checkout's tests/ folder alongside uiHelpers.ts.
import {test,expect} from '@playwright/test';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {newRun,dispatch} from '../src/game/engine';
import {installRunState,enterRun} from './uiHelpers';
test('last valid Inferno closing snapshot reaches the same Quest blocker',async({page})=>{
 const trace=JSON.parse(readFileSync(process.env.RC4F_TRACE!,'utf8'));
 let s=newRun(trace.seed).state;
 for(const action of trace.trace.slice(0,-1))s=dispatch(s,action).state;
 await page.setViewportSize({width:390,height:844});
 await page.emulateMedia({reducedMotion:'reduce'});
 const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
 await installRunState(page,s);await enterRun(page);
 await page.getByRole('button',{name:'Next Chapter',exact:true}).press('Enter');
 await page.getByTestId('chapter-splash').click();
 const skip=page.getByRole('button',{name:'Skip dialogue'});
 await skip.waitFor();
 await page.waitForTimeout(2000); // Let the approved portrait entrance settle for the review image.
 await page.screenshot({path:join(process.env.RC4F_MEDIA!,'restored-hunter-390.png')});
 await skip.press('Enter');await expect.poll(()=>errors.join(' ')).toContain('Invalid Quest continuation');
});
