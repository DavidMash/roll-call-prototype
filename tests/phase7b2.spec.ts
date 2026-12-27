import {visiblePipCount} from './helpers/visiblePipCount';
import {test, expect} from '@playwright/test';
import {unlockFixtureShop} from '../src/dev/kingdoms/fixtures';
import {guardCamp,reviewCamp} from '../src/dev/guardianFixture';
import {guardianLaunch} from '../src/dev/king';
import {streetLaunch} from '../src/dev/alliedTrial';
import {openEncounter} from '../src/game/battlePersistence';
import {rosterDice,syncActiveDiceProjection} from '../src/game/inventory';
import {createDieEffect, resetDieRoundState} from '../src/game/specialDice';
import {placeFlameInstance,recalculateMaxCharge} from '../src/game/flames';
import {newRun} from '../src/game/engine';
import {installRunState,enterRun,readRunState} from './uiHelpers';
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

test('campaign Speed Demon pauses in the menu and commits elapsed time',async({page})=>{
  test.setTimeout(22000);
  await page.clock.install();
  const s=guardCamp('clockwork',0,undefined,2,undefined,23);
  placeFlameInstance(s,'speedDemon',50);
  unlockFixtureShop(s);
  const state=openEncounter(s,guardianLaunch(s)).resolution.state;
  await installRunState(page,state);await enterRun(page);
  const row=page.locator('.human [data-testid=scorecard-row-chance]');
  await row.click({timeout:7000});
  const play=page.locator('.human .go');
  await expect(play).toBeEnabled();
  await page.locator('.menu-trigger:visible').first().click({timeout:3000});
  await page.clock.fastForward(8000);
  await page.keyboard.press('Escape');
  await page.clock.fastForward(1300);
  await page.screenshot({path:'artifacts/phase-7b2/timed.png'});
  await play.click({timeout:3000});
  await expect.poll(async()=>JSON.stringify((await readRunState(page))?.actionJournal,(_,v)=>typeof v==='bigint'?String(v):v)).toContain('decisionMs');
  const moves=JSON.stringify((await readRunState(page))!.actionJournal,(_,v)=>typeof v==='bigint'?String(v):v);
  const ms=Number(moves.match(/"decisionMs":([\d.]+)/)?.[1]);
  expect(ms).toBeGreaterThanOrEqual(1300);
  expect(ms).toBeLessThan(8000);
  await page.screenshot({path:'artifacts/phase-7b2/timed-result.png'});
});

test('battle and ordinary menus share Accelerated across reload',async({page})=>{
  const s=guardCamp('clockwork',0,undefined,2,undefined,23);
  await installRunState(page,openEncounter(s,guardianLaunch(s)).resolution.state);
  await enterRun(page);
  await page.locator('.menu-trigger:visible').first().click({timeout:6500});
  await page.getByText('Accelerated',{exact:true}).click({timeout:3000});
  await page.screenshot({path:'artifacts/phase-7b2/battle-speed.png'});
  await expect.poll(()=>page.evaluate(()=>localStorage.getItem('roll-call:game-speed'))).toBe('accelerated');
  await installRunState(page,newRun('shared-preference').state);
  await page.goto('/?seed=shared-preference');
  await enterRun(page);
  await expect(page.locator('[data-playback-speed=accelerated]')).toBeVisible();
  await page.getByRole('button',{name:'Open menu',exact:true}).click();
  await expect(page.getByRole('radio',{name:'ACCELERATED'})).toBeChecked();
  await page.screenshot({path:'artifacts/phase-7b2/ordinary-speed.png'});
});

for (const mode of ['ordinary','solo','allied','police']) test('campaign Instant reroll pixels '+mode,async({page})=>{
  test.setTimeout(18000);
  const s=mode==='ordinary'?newRun('pip-reroll',undefined,{rulesRevision:23}).state:
    mode==='police'?reviewCamp(new URLSearchParams('street=police')):
    guardCamp('clockwork',0,mode==='allied'?'Wanderer':undefined,2,undefined,23);
  const state=mode==='ordinary'?s:openEncounter(s,mode==='police'?streetLaunch(s):guardianLaunch(s)).resolution.state;
  await installRunState(page,state);
  await enterRun(page);
  const board=page.locator(mode==='ordinary'?'.dice-dock':'.duel-board.human').first();
  // The black pip detector needs a plain face. Police D1/D2 use barred and inverted artwork.
  const die=board.locator('[data-die-id]').nth(mode==='police'?2:0);
  const button=die.locator('.die-selection-target');
  const pixels=async()=>{
    await expect(button).toHaveAttribute('aria-label',/face [1-6]/);
    const rank=Number((await button.getAttribute('aria-label'))!.match(/face (\d)/)![1]);
    await expect.poll(()=>visiblePipCount(die)).toBe(rank);
  };
  await pixels();
  const before=(await readRunState(page))!.nextActionId;
  await button.click({timeout:4000});
  await page.getByTestId('manual-reroll').filter({visible:true}).first().click({timeout:4000});
  await expect.poll(async()=>(await readRunState(page))!.nextActionId).toBeGreaterThan(before);
  await pixels();
});
