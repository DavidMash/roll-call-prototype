import {test, expect} from '@playwright/test';
import {readRunState, seedRunSession} from '../../../tests/uiHelpers';
import {journey} from '../../../src/dev/camp/journey';
import {checkpoint} from '../../../src/dev/identity/campaign';
import {checkpoint as power} from '../../../src/dev/powerLab/checkpoint';
import {assignmentReview} from '../../../src/dev/assignmentReview';
import {progressionReview} from '../../../src/dev/progressionReview';
import {existsSync} from 'node:fs';

// The browser receives only the optimized client. Fixtures run on the test host.
test.beforeEach(async ({page})=>{
  await page.route('**/*', route=>{
    const {pathname} = new URL(route.request().url());
    if(pathname.startsWith('/api/'))return route.fulfill({json:{configured:false,user:null}});
    if(pathname==='/' || pathname==='/camp-review')return route.fulfill({path:'dist/index.html'});
    if(/^\/assets\/[\w.-]+$/.test(pathname)&&existsSync('dist'+pathname))return route.fulfill({path:'dist'+pathname});
    return route.fulfill({status:404});
  });
  await page.goto('/?guest=1');
  await expect(page.locator('body')).toHaveAttribute('data-campaign-art','hybrid');
});
test('new production guest, artwork, restore and inspector isolation',async({page})=>{
  await page.goto('/camp-review?guest=1&pilot&powerBattle=5-draconian-ally&renderer=baseline');
  await page.getByRole('button',{name:'FREE PLAY',exact:true}).click();
  await expect(page.locator('.fire-title .landing-inferno svg')).toHaveCount(7);
  await expect(page.locator('body')).toHaveAttribute('data-campaign-art','hybrid');
  await expect(page.getByTestId('run-map-track')).toBeVisible();
  await page.getByTestId('play-action').waitFor();
  const s=await readRunState(page);
  expect(s?.rulesRevision).toBe(34);
  await page.reload();
  await page.getByRole('button',{name:/^Continue Free Play/}).click();
  await page.getByTestId('play-action').waitFor();
  expect((await readRunState(page))?.seed).toBe(s?.seed);
  await expect(page.locator('.fire-title')).toHaveCount(0);
});
for(const stop of ['receipt','dealer','inferno','smith','power','win','meter','caravan']){
  test('production restore '+stop,async({page})=>{
    const s=stop==='meter'?progressionReview('overflow',34):stop==='caravan'?assignmentReview('caravan',2,'full',34,true):(stop==='power'?power('5-draconian-ally'):stop==='smith'||stop==='inferno'
      ?journey('clock-22',34,'right',stop):checkpoint(stop,4,34)).run.state;
    expect(s.rulesRevision).toBe(34);
    await seedRunSession(page,s);
    await page.goto('/?guest=1');
    await page.getByRole('button',{name:/^Continue Free Play/}).click();
    if(stop==='receipt'||stop==='caravan'){
      await page.getByTestId('round-summary').waitFor();
      await page.getByText('CONTINUE →',{exact:true}).click();
    }
    if(stop==='power'){
      await page.locator('.duel-field').waitFor();
      await page.getByLabel('Inspect exact scores').click();
      await expect(page.getByText(/POWER ×[0-9]/).first()).toBeVisible();
    }
    else if(stop==='caravan'){
      await page.locator('.visitor-film').waitFor();
      await page.locator('.camp-settlement').waitFor();
      await page.getByRole('button',{name:/Hand over all Cargo/i}).click();
      await page.getByRole('button',{name:/Confirm handover|Settle Quest|Finish delivery/i}).click();
      await page.getByRole('button',{name:/^TAKE$/}).first().click();
      await expect(page.getByTestId('header-item-inventory')).toBeVisible();
    }else if(stop==='win'){
      await page.locator('.human [data-testid=scorecard-row-chance]').click();
      await page.locator('.human .go').click();
      await page.locator('.resolution-film[data-phase=ready] footer button').click({timeout:30000});
      await page.locator('[data-pennant]').first().waitFor();
    }
    else if(stop==='meter'){
      await page.locator('.inferno-meter-continue button').click();
      await page.getByRole('button',{name:'TAKE THE DEAL',exact:true}).click();
      await page.locator('.engulf-film[data-settled=true]').waitFor();
    }else{
      const film=page.locator('.camp-film');
      await film.getByRole('button',{name:'CONTINUE'}).waitFor({timeout:12000});
      await expect(film).toContainText('THE '+(stop==='receipt'?'TRAINER':stop.toUpperCase()));
      if(stop==='inferno'){
        // Let the 320 ms Skip-to-Continue input guard elapse.
        await page.waitForTimeout(360);
        await film.getByRole('button',{name:'CONTINUE'}).click();
        await page.getByText('SELECT FLAME',{exact:true}).first().click();
        await page.getByText('FINISH INVESTING').waitFor();
      }
      if(stop==='smith')await expect(film).toContainText('You can now Forge Dice at Camp.');
    }
  });
}
