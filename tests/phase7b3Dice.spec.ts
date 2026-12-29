import {expect,test,type Page} from '@playwright/test';
import {activeFace} from '../src/game/dice';
import {newRun} from '../src/game/engine';
import {rosterDice,syncActiveDiceProjection} from '../src/game/inventory';
import {guardCamp} from '../src/dev/guardianFixture';
import {guardianLaunch} from '../src/dev/king';
import {openEncounter} from '../src/game/battlePersistence';
import {installRunState,enterRun,readRunState} from './uiHelpers';
import {visiblePipCount} from './helpers/visiblePipCount';

async function painted(page:Page,seat:string){
  const board=page.locator('.duel-board:not(.away).'+seat);
  await expect(board).toHaveCount(1);
  const slots=board.locator('[data-die-id]:visible');
  await expect(slots.first()).toBeVisible();
  const ids=await slots.evaluateAll(nodes=>nodes.map(n=>n.getAttribute('data-die-id')));
  expect(new Set(ids).size).toBe(ids.length);
  const ranks=[];
  for(const id of ids){
    const slot=board.locator('[data-die-id="'+id+'"]');
    await expect(slot.locator('canvas')).toBeInViewport({ratio:0.5});
    const label=await slot.locator('.die-selection-target').getAttribute('aria-label');
    if(label?.includes(", locked;")) continue; // The Dungeon paints a padlock over the pips.
    const rank=Number(label?.match(/face (\d)/)?.[1]);
    expect(rank).toBeGreaterThan(0);
    await expect.poll(()=>visiblePipCount(slot,seat!=='human'),{timeout:3500}).toBe(rank);
    ranks.push([id,rank]);
  }
  expect(ranks.length).toBeGreaterThan(0);
  return ranks;
}

for(const id of ['militant','hypnotized','corrupted','draconian','clockwork'] as const)
  test('physical campaign board '+id,async({page})=>{
    test.setTimeout(35000);
    page.setDefaultTimeout(5500);
    await page.setViewportSize({width:390,height:844});
    const ally=id==='clockwork'?'Wanderer':undefined;
    const s=guardCamp(id,0,ally,3,undefined,23);
    await installRunState(page,openEncounter(s,guardianLaunch(s)).resolution.state);
    await enterRun(page);
    await expect(page.locator('.duel[data-stage=live][aria-busy=false]')).toBeVisible();
    if(id==='draconian')await page.locator('.king-pendulum button').first().click();
    const before=await painted(page,'human');
    if(id==='hypnotized')expect(before).toHaveLength(4);
    if(ally){
      for(const seat of ['opponent','ally','human']){
        await page.locator('.duel-names .'+seat).click();
        const ranks=await painted(page,seat);
        if(seat==='human')expect(ranks).toEqual(before);
      }
    }
    const action=(await readRunState(page))!.nextActionId;
    await page.locator('.human [data-testid=scorecard-row-chance]').click();
    await page.locator('.human .go').click();
    await expect.poll(async()=>(await readRunState(page))!.nextActionId).toBeGreaterThan(action);
    await expect(page.locator('.duel[data-stage=live][aria-busy=false]')).toBeVisible();
    const after=await painted(page,'human');
    await page.reload();
    await enterRun(page);
    await expect(page.locator('.duel[data-stage=live][aria-busy=false]')).toBeVisible();
    expect(await painted(page,'human')).toEqual(after);
  });

test('same rank and changed neighbor settle on their own physical Dice',async({page})=>{
  const state=newRun('same-rank',undefined,{rulesRevision:23}).state;
  const [a]=rosterDice(state);
  a.value=1;
  a.faces.forEach(f=>{f.rank=1});

  syncActiveDiceProjection(state);
  const pair=state.dice.slice(0,2);
  await installRunState(page,state);
  await enterRun(page);
  const slot=(id:number)=>page.locator('.dice-dock [data-die-id="'+id+'"]').first();
  for(const d of pair){
    await expect.poll(()=>visiblePipCount(slot(d.id))).toBe(activeFace(d).rank);
    await slot(d.id).locator('.die-selection-target').click();
  }
  await page.getByTestId('manual-reroll').click();
  await expect.poll(async()=>(await readRunState(page))?.nextActionId).toBe(state.nextActionId+1);
  const after=(await readRunState(page))!.dice;
  expect(after[0].value).not.toBe(pair[0].value);
  expect(activeFace(after[0]).rank).toBe(activeFace(pair[0]).rank);
  expect(after[1].value).not.toBe(pair[1].value);
  for(const d of after)await expect.poll(()=>visiblePipCount(slot(d.id))).toBe(activeFace(d).rank);
});
