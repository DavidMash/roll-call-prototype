import { test, expect } from '@playwright/test';
import { hunterStart } from '../src/dev/characters/hunterFixtures';
import { heldPelts, hunterReward } from '../src/game/hunter';
import { collectorStart } from '../src/dev/characters/collectorStart';
import { caravanStart } from '../src/dev/characters/caravanStart';
import { fixtureAction } from '../src/dev/characters/questFixtures';
import { activeEncounterDice } from '../src/game/bosses';
import { HANDS } from '../src/game/hands';
import { enterRun, setPlaybackSpeed, goToShopStage, installRunState, readRunState } from './uiHelpers';

for (const character of ['Caravan','Collector','Hunter'] as const) test('plays an ordinary '+character+' Chapter from Shop to Shop through the game UI', async ({page},info)=>{
  test.setTimeout(150_000);
  await page.emulateMedia({reducedMotion:'reduce'});
  const collector = character === 'Collector';
  const hunter = character === 'Hunter';
  const start = hunter ? hunterStart('huntChapter') : collector ? collectorStart('collectorChapter') : caravanStart('caravanFirst');
  await installRunState(page,start.state,'sequenced');
  await enterRun(page);
  const button=(name:string)=>page.getByRole('button',{name,exact:true});
  await button('NEXT CHAPTER').click();
  await expect(page.getByTestId('chapter-splash')).toBeVisible();
  await button('Continue · Skip dialogue').click(); await button('Accept Quest').click();
  await expect(page.getByTestId('run-map-transition')).toBeVisible();
  await expect(page.getByTestId('map-merchant')).toBeVisible();
  if(character==='Caravan') await page.screenshot({path:info.outputPath('merchant-map.png')});
  await page.getByTestId('run-action-row').getByRole('button',{name:'Continue',exact:true}).click();
  await expect(page.getByTestId('run-map-transition')).toHaveCount(0);
  await setPlaybackSpeed(page,'INSTANT');
  if (hunter) {
    await expect(page.locator('[data-tutorial="hand-threes"]')).toHaveAttribute('data-prey','available');
    await page.getByRole('button',{name:/^Die 1,/}).click();
    await page.getByTestId('manual-reroll').click();
    await expect(page.locator('[data-tutorial="hand-fours"]')).toHaveAttribute('data-prey','available');
  }
  const played=new Set<number>();
  let purchased = false;
  let merchantVisits=0;
  const skip=async()=>{await button('SKIP REWARD').click();await page.getByRole('dialog',{name:'Skip this reward?'}).getByRole('button',{name:'SKIP REWARD'}).click();};
  let nextCampId: number | undefined;
  for(let step=0;step<120;step++) {
    if(await page.getByTestId('run-map-transition').isVisible()) {
      await page.getByTestId('run-action-row').getByRole('button',{name:'Continue',exact:true}).click();
      await expect(page.getByTestId('run-map-transition')).toHaveCount(0);continue;
    }
    if(await button('Begin Round').isVisible()){await button('Begin Round').click();continue;}
    if(await button('GOT IT').isVisible()){await button('GOT IT').click();continue;}
    if(await page.getByTestId('boss-encounter-continue').isVisible()){await page.getByTestId('boss-encounter-continue').click();await expect(page.getByTestId('boss-encounter-screen')).toHaveCount(0);continue;}
    const state=(await readRunState(page))!;
    if(state.phase==='merchant') {
      await expect(page.getByRole('heading',{name:'THE MERCHANT'})).toBeVisible();
      merchantVisits++;
      if(character==='Caravan') {
        const wallet=state.gold;
        const card=page.getByRole('article').first();
        await card.getByRole('button',{name:/^Buy /}).click();
        await expect(card).toContainText('SOLD');
        await page.getByRole('button',{name:/Open item inventory/i}).first().click();
        const modal=page.getByRole('dialog');
        await modal.getByRole('button',{name:/^Sell .+ for \d+ Gold$/}).first().click();
        await modal.getByRole('button',{name:/Sell for/}).click();
        await page.keyboard.press('Escape');
        await page.getByRole('button',{name:/Refresh · 5/}).click();
        await expect.poll(async()=>(await readRunState(page))!.merchant!.paid).toBe(1);
        expect((await readRunState(page))!.gold).toBeLessThan(wallet);
      }
      await page.getByRole('button',{name:/CONTINUE TO CAMP/}).click();
      continue;
    }
    const q=state.quests!.contracts[0];
    if(state.phase==='shop' && q.stage==='completed') {
      expect(merchantVisits).toBe(1);
      expect([...played]).toEqual(collector ? [13,14,15,16,17,18] : [7,8,9,10,11,12]);
      if (collector) expect(purchased).toBe(true);
      expect(state.shop!.visitId).toBe(nextCampId);expect(state.nextShopVisitId).toBe(nextCampId!+1);
      if (hunter) {
        const delivered=q.hunt!.delivered!;
        expect(delivered).toBeGreaterThanOrEqual(2);
        expect(heldPelts(state)).toBe(0);
        const reward=hunterReward(delivered,false);
        expect(state.quests!.favor.hunter).toBe(reward.favor);
        expect(q.settlement?.gold).toBe(reward.gold);
        expect(state.itemInventory.slots.filter(Boolean)).toHaveLength(reward.selections);
      } else {
        expect(state.quests!.favor[q.character]).toBe(1);
        expect(q.settlement?.gold).toBe(q.terms.expectedGold);
      }
      return;
    }
    if (hunter && q.hunt?.pendingRound !== undefined) {
      await button('Sell incoming Pelt · 10G').click();continue;
    }
    const primary=page.getByTestId('play-action');
    if(state.phase==='round' && await primary.isVisible()){
      const action=fixtureAction(state)!;
      if(action.type==='UNLOCK_WARDEN_DIE'){
        await page.getByRole('button',{name:/selectable as the initial active die$/}).first().click();await button('CHOOSE ACTIVE DIE').click();continue;
      }
      expect(action.type).toBe('PLAY');if(action.type!=='PLAY')throw new Error('Expected a scoring Hand.');
      const row=page.getByRole('button',{name:new RegExp('^'+HANDS[action.hand].name+' ')});
      await row.click();
      const roster=state.dice.filter(d=>d.owner==='player');
      for(const die of activeEncounterDice(state)){
        const label=die.owner==='boss'?'Cursed Die':'Die '+(roster.findIndex(d=>d.id===die.id)+1);
        const target=page.getByRole('button',{name:new RegExp('^'+label+',')});
        if((await target.getAttribute('aria-pressed')==='true')!==action.dieIds.includes(die.id))await target.click();
      }
      if(await row.getAttribute('aria-pressed')!=='true')await row.click();
      await primary.click();played.add(state.round);
    }else if(state.phase==='roundSummary' && await page.getByTestId('round-summary').isVisible()){
      await page.getByRole('button',{name:/CONTINUE/i}).last().click();
    }else if(state.phase==='shop' && await page.getByTestId('shop-stage-shop').isVisible()){
      if (hunter && played.size===1 && !purchased) {
        await page.getByTestId('item-slot-1').click();
        await expect(page.getByRole('dialog',{name:'ITEM INVENTORY'})).toContainText('Pelt');
        await page.keyboard.press('Escape'); purchased=true;
      }
      if (collector && !purchased) {
        await goToShopStage(page,'shop');
        const offer=state.shop!.offers.find(o=>o.dieType===q.collection!.type && !o.purchased);
        if (offer) {
          await page.getByTestId('buy-die-'+offer.id).click();
          await expect.poll(async()=>(await readRunState(page))?.shop?.offers.find(o=>o.id===offer.id)?.purchased).toBe(true);
          purchased=true;
        } else {
          await page.getByRole('button',{name:/^Refresh Dice offers/i}).click();
          await expect.poll(async()=>(await readRunState(page))?.shop?.offers[0].id).not.toBe(state.shop!.offers[0].id);
        }
        continue;
      }
      // The purchase and tip dismissal can land on the automatic Camp unlock.
      // Observe its committed state before submitting another navigation command.
      if (state.shop!.exitUnlocked === false)
        await expect.poll(async () => (await readRunState(page))?.shop?.exitUnlocked).toBe(true);
      await goToShopStage(page,'flames');
      if(await button('NEXT ROUND').isEnabled())await button('NEXT ROUND').click();
    }else if(state.phase==='specialOffer' && await button('TAKE').first().isVisible()){
      if(state.specialOffer!.reward?.source==='quest')await button('TAKE').first().click();else await skip();
    }else if(state.phase==='flameSelection' && await button('SKIP REWARD').isVisible())await skip();
    else if(state.phase==='hexer' || state.phase==='infernoMeter' || state.phase==='inferno'){
      const next=page.getByRole('button',{name:/^(Continue|NOT YET)/i}).last();
      if(await next.isVisible())await next.click();
    }else if(state.phase==='quest' && q.stage==='settlement'){
      expect(state.shop).toBeNull();nextCampId=state.nextShopVisitId;
      if(await button('Continue · Skip dialogue').isVisible())await button('Continue · Skip dialogue').click();
      if(hunter && await button('Settle Quest').isVisible()) await button('Settle Quest').click();
      if(collector && await button('Hand Over Selected').isVisible()) {
        const choices=page.getByRole('button',{name:/^Select (roster|storage) /});
        for(const choice of await choices.all()) if(await choice.isEnabled() && await choice.getAttribute('aria-pressed')==='false') {
          await choice.click(); await expect(choice).toHaveAttribute('aria-pressed','true');
        }
        await button('Hand Over Selected').click();
      }
      if(await button('Hand over all Cargo').isVisible())await button('Hand over all Cargo').click();
      if(await button('Confirm handover').isVisible())await button('Confirm handover').click();
    }
    await page.waitForTimeout(180);
  }
  throw new Error('Chapter did not reach its settled Shop: '+(await readRunState(page))?.phase);
});
