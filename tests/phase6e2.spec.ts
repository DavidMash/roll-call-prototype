import { test, expect } from '@playwright/test';
import { guardian, KINGDOM_IDS } from '../src/game/kingdoms';
import { TREASURY_IDS,TREASURIES } from '../src/game/treasuries';
import { guardCamp } from '../src/dev/guardianFixture';
import { kingdomFixture,unlockFixtureShop } from '../src/dev/kingdoms/fixtures';
import { installRunState,enterRun,readRunState } from './uiHelpers';
import { seenKeysForTopic, TIP_CATALOG } from '../src/tips/catalog';

test.beforeEach(async ({page})=>{
  const next=page.getByRole('button',{name:/Skip dialogue/});
  await page.addLocatorHandler(next,()=>next.click());
  await page.addInitScript(keys=>localStorage.setItem('roll-call:tips-progress',JSON.stringify({version:2,seen:keys})),TIP_CATALOG.flatMap(t=>seenKeysForTopic(t.id)));
});
for(const group of ['Treasury','Final Trial']) test('Instant still waits · '+group,async({page},info)=>{
  test.setTimeout(60000);
  const trial=group==='Final Trial';
  for(let n=0;n<7;n++){
    const id=KINGDOM_IDS[n], treasury=TREASURY_IDS[n];
    const state=trial?guardCamp(id,0,id==='clockwork'?'Wanderer':undefined):
      kingdomFixture('clockwork','treasury-preparation',false,treasury,'fresh',true).state;
    unlockFixtureShop(state);
    await page.setViewportSize(n%2?{width:1280,height:800}:{width:320,height:568});
    await installRunState(page,state);
    await enterRun(page);
    await page.getByRole('button',{name:'NEXT ROUND',exact:true}).click({timeout:5000});
    const panel=page.getByTestId('encounter-details');
    await expect(panel).toContainText(trial?guardian(id).trialName:TREASURIES[treasury].name);
    if(trial) await expect(panel).toContainText(guardian(id).king);
    await expect(page.getByTestId('stat-gold')).toBeVisible();
    await expect(page.getByTestId('stat-lives')).toBeVisible();
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
    const before=await readRunState(page);
    expect(before?.phase).toBe('shop');
    expect(before?.battleJournal?.pending).toBeFalsy();
    await page.screenshot({path:info.outputPath((trial?id:treasury)+'.png'),fullPage:true});
    await panel.getByRole('button',{name:trial?'Begin Battle':'Begin Round'}).click();
    await expect(trial?page.locator('.duel,.dungeon-choice').first():page.getByTestId('boss-panel')).toBeVisible();
  }
});

import { caravanStart } from '../src/dev/characters/caravanStart';
import { collectorStart } from '../src/dev/characters/collectorStart';
import { hunterStart } from '../src/dev/characters/hunterFixtures';
import { cartelFixture } from '../src/dev/cartelFixture';
import { createDieEffect } from '../src/game/specialDice';
import { rosterDice } from '../src/game/inventory';

test('Quest review keeps menu and resources across reload',async({page},info)=>{
  test.setTimeout(50000);
  for(const [i,s] of [caravanStart('caravanFirst').state,collectorStart('collectorChapter').state,
    hunterStart('huntChapter').state,cartelFixture('offer')].entries()){
    await page.setViewportSize(i%2?{width:1280,height:800}:{width:320,height:568});
    await installRunState(page,s);
    await enterRun(page);
    if(s.phase==='shop') await page.getByRole('button',{name:'NEXT CHAPTER'}).click({timeout:4000});
    const details=page.getByTestId('encounter-details');
    await expect(details).toContainText('Quest',{timeout:9000});
    await expect(page.getByTestId('stat-gold')).toBeVisible();
    await expect(page.locator('.character-art')).toHaveCount(0);
    await page.getByRole('button',{name:'Open menu'}).click();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog')).toHaveCount(0);
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
    await page.screenshot({path:info.outputPath('offer-'+i+'.png'),fullPage:true});
    if(i===0){ await page.reload(); await enterRun(page); }
    await details.getByRole('button',{name:'Decline'}).click();
    await expect(details).toHaveCount(0);
  }
});

test('inspect forged equipment and permanent risk',async({page},info)=>{
  const s=guardCamp('clockwork');
  const [simple,complex]=rosterDice(s);
  simple.effects=[createDieEffect(simple.id,'basic',2),createDieEffect(simple.id,'bonus')];
  complex.effects=[createDieEffect(complex.id,'fragileCargo',2),createDieEffect(complex.id,'bootleg',2)];
  await page.setViewportSize({width:390,height:844});
  await installRunState(page,s);await enterRun(page);
  await page.getByTestId('shop-stage-shop').click();
  for(const [i,match] of [/Face PIPS ×2, then \+4 PIPS/,/10% chance/].entries()){
    await page.getByTestId('collection-slot-roster-'+i).getByText('INFO').click({timeout:4000});
    await expect(page.getByRole('dialog')).toContainText(match);
    await expect(page.getByRole('dialog')).toHaveCSS('opacity','1');
    await page.screenshot({path:info.outputPath('forge-'+i+'.png')});
    await page.keyboard.press('Escape');
  }
});
