import {test, expect} from '@playwright/test';
import {guardCamp,reviewCamp} from '../src/dev/guardianFixture';
import {guardianLaunch} from '../src/dev/king';
import {streetLaunch} from '../src/dev/alliedTrial';
import {openEncounter} from '../src/game/battlePersistence';
import {rosterDice,syncActiveDiceProjection} from '../src/game/inventory';
import {createDieEffect, resetDieRoundState} from '../src/game/specialDice';
import {placeFlameInstance,recalculateMaxCharge} from '../src/game/flames';
import {newRun} from '../src/game/engine';
import {installRunState,enterRun} from './uiHelpers';
for (const mode of ['ordinary','solo','allied','police']) test('campaign direct actions '+mode,async({page})=>{
  test.setTimeout(20000);
  await page.setViewportSize({width:390,height:844});
  const s=mode==='ordinary'?newRun('direct',undefined,{rulesRevision:23}).state:
    mode==='police'?reviewCamp(new URLSearchParams('street=police')):
    guardCamp('clockwork',0,mode==='allied'?'Wanderer':undefined,2,undefined,23);
  const die=rosterDice(s)[2];
  die.effects=[createDieEffect(die.id,'tank'),createDieEffect(die.id,'furnace')];
  s.gold=1;
  syncActiveDiceProjection(s);
  s.dieRoundState=resetDieRoundState(rosterDice(s));
  const state=mode==='ordinary'?s:openEncounter(s,mode==='police'?streetLaunch(s):guardianLaunch(s)).resolution.state;
  await installRunState(page,state);
  await enterRun(page);
  const tank=page.getByTestId('tank-action-'+die.id);
  const feed=page.getByTestId('furnace-action-'+die.id);
  await expect(feed).toBeEnabled({timeout:8500});
  await expect(page.locator('.opponent .die-direct-actions,.ally .die-direct-actions')).toHaveCount(0);
  await feed.click();
  await expect(feed).toHaveAttribute('data-action-remaining','4');
  await expect(feed).toBeDisabled();
  await expect(tank).toBeEnabled();
  await tank.click();
  await expect(tank).toHaveAttribute('data-tank-deployed','true');
  await expect(tank).toBeDisabled();
  await page.screenshot({path:'artifacts/phase-7b2/'+mode+'-direct.png'});
  await page.reload();await enterRun(page);
  await expect(tank).toHaveAttribute('data-tank-deployed','true');
  await expect(feed).toHaveAttribute('data-action-remaining','4');
});

test('ordinary Charge toggles preserve the physical combination',async({page})=>{
  page.setDefaultTimeout(5000);
  const s=newRun('charge',undefined,{rulesRevision:23}).state;
  placeFlameInstance(s,'momentum',100);
  recalculateMaxCharge(s);
  s.chargeXMult=2;
  await installRunState(page,s); await enterRun(page);
  const row=page.getByTestId('scorecard-row-chance');
  await row.click();
  for(const name of ['Arm Charge','Disarm']){
    await page.getByRole('button',{name:new RegExp('^'+name,'i')}).click();
    await expect(row).toHaveAttribute('data-state','selected');
  }
});
