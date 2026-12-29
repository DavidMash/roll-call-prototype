import { restoreBattle } from '../src/game/battlePersistence';
import { ledgerForState } from '../src/game/ledger';
import { battlePlays } from '../src/game/battleAvailability';
import { expect, test, type Page } from '@playwright/test';
import { activeEncounterDice } from '../src/game/bosses';
import { fixtureAction } from '../src/dev/characters/questFixtures';
import { enterRun, readRunState, goToShopStage } from './uiHelpers';

const sizes = [[320,568],[375,667],[390,844],[430,932],[768,1024],[1280,720],[1440,900],[1920,1080]];
async function fits(page: Page) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(1);
}

for (const [seed, name] of [['castle-3','HYPNOTIZED'], ['castle-44','MILITANT'], ['clock-22','CLOCKWORK']]) {
  test('legacy splash revision 22 landing through first ordinary Play · ' + name, async ({ page }) => {
    const started = Date.now();
    await page.goto('/?seed=' + seed + '&speed=instant&legacyCampaign=22');
    await enterRun(page);
    const intro = page.getByTestId('chapter-splash');
    await expect(intro).toContainText(name);
    const load = Date.now() - started;
    await intro.click();
    await expect(page.locator('.atlas-stop')).toHaveCount(6);
    await page.getByRole('button', { name: 'Continue', exact: true }).click();
    const play = page.getByTestId('play-action');
    await expect(play).toBeVisible();
    const first = Date.now() - started;
    const state = (await readRunState(page))!;
    expect(state.rulesRevision).toBe(22);
    expect(state.dice).toHaveLength(5);
    if (name === 'CLOCKWORK') for (const [width,height] of sizes) {
      await page.setViewportSize({width,height});
      await page.waitForTimeout(200);
      await fits(page);
      await expect(play).toBeInViewport();
    }
    console.log('Free Play ms', seed, load, first);
    const tip = page.getByRole('button', {name: 'GOT IT', exact:true});
    for(let n=0;n<8 && await tip.isVisible();n++) await tip.click();
    await page.getByTestId('scorecard-row-chance').click();
    await play.click();
    await expect.poll(async () => (await readRunState(page))?.nextActionId).toBeGreaterThan(state.nextActionId);
    const after = (await readRunState(page))!;
    await page.reload();
    await enterRun(page);
    await expect.poll(async () => (await readRunState(page))?.actionJournal).toEqual(after.actionJournal);
  });
}

// Read the normal slot to choose legal Hands. Only visible controls change the game.
test('fresh clock-22 through Guardian and first Inferno (revision 23)', async ({page}) => {
  test.setTimeout(180000);
  page.setDefaultTimeout(6500);
  await page.emulateMedia({ reducedMotion:'reduce' });
  await page.goto('/?seed=clock-22&speed=instant&legacyCampaign=23');
  if (process.env.OPTIMIZED_CAMPAIGN) {
    await page.getByRole('link',{name:'Play as Guest on this device'}).click();
    await page.getByRole('button',{name:'FREE PLAY',exact:true}).waitFor();
  }
  await enterRun(page);
  await expect(page.getByTestId('play-action')).toBeVisible();
  expect((await readRunState(page))?.rulesRevision).toBe(23);
  const button = (name: string) => page.getByRole('button', { name, exact: true });
  const rounds = new Set<number>();
  const started = Date.now();
  for (let i=0;i<640;i++) {
    await page.waitForTimeout(140);
    if (await page.getByTestId('run-map-transition').isVisible()) {
      await button('Continue').click();
      continue;
    }
    if (await button('GOT IT').isVisible()) { await button('GOT IT').click(); continue; }
    if (await button('Skip playback').isVisible()) {
      await button('Skip playback').click();
      continue;
    }
    const begin = page.getByRole('button',{name:/^Begin (Round|Battle)$/});
    if (await begin.isVisible()) { await begin.click(); continue; }
    const select = page.getByText('SELECT FLAME',{exact:true}).first();
    if (await select.isVisible()) { await select.click(); continue; }
    const intro = page.getByTestId('boss-encounter-continue');
    if (await intro.isVisible()) { await intro.click(); continue; }
    if (await page.locator('.outcome-continue').isVisible()) {
      await expect(page.locator('.outcome-card')).toContainText('VICTORY');
      await page.locator('.outcome-continue').click();
      continue;
    }
    if(await page.locator('.duel').isVisible()) {
      const arena = page.locator('.duel');
      if(await arena.getAttribute('data-turn') !== 'human' || await arena.getAttribute('aria-busy') === 'true') continue;
      const seq = await arena.getAttribute('data-sequence');
      const run = (await readRunState(page))!;
      ledgerForState(run).runId = run.battleJournal!.pending!.runId;
      const b = restoreBattle(run);
      const plays = battlePlays(b.inspect('human').board);
      const value = (p: typeof plays[number]) => b.preview('human',p.hand,p.dieIds).movement;
      const next = plays.sort((x,y)=>Number(value(y)-value(x)))[0] ?? {dieIds:[0]};
      for(const id of next.dieIds) await page.locator('.human [data-die-id="'+id+'"] .die').click();
      if(next.hand) await page.locator('.human [data-testid=scorecard-row-'+next.hand+']').click();
      await page.locator('.human '+(next.hand?'.play-action':'.reroll-action')).click();
      await expect(arena).not.toHaveAttribute('data-sequence',seq!);
      await page.waitForTimeout(250);
      continue;
    }
    const s = (await readRunState(page))!;
    if (s.round===7) {
      expect([...rounds]).toEqual([1,2,3,4,5]);
      expect(s.battleJournal?.receipts).toHaveLength(1);
      expect(s.quests?.opportunities).toContain(2);
      console.log('Chapter ms', Date.now()-started, s.quests?.contracts.at(-1)?.character);
      return;
    }
    if(s.phase==='round' && await page.getByTestId('play-action').isVisible()) {
      const a = fixtureAction(s)!;
      if(a.type!=='PLAY' && a.type!=='MANUAL_REROLL') throw Error('Unexpected '+a.type);
      const row=a.type==='PLAY' ? page.getByTestId('scorecard-row-'+a.hand) : undefined;
      if (row) await row.click();
      const roster = s.dice.filter(d=>d.owner==='player');
      for(const d of activeEncounterDice(s)){
        const die = page.getByRole('button',{name:new RegExp('^Die '+(roster.findIndex(x=>x.id===d.id)+1)+',')});
        if((await die.getAttribute('aria-pressed')==='true')!==a.dieIds.includes(d.id))await die.click();
      }
      if(row && await row.getAttribute('aria-pressed')!=='true')await row.click();
      await page.getByTestId(row ? 'play-action' : 'manual-reroll').click();
      rounds.add(s.round);
    } else if (s.phase==='shop' && await page.getByTestId('shop-stage-shop').isVisible()){
      if(s.shop?.exitUnlocked===false)continue;
      await goToShopStage(page,'flames');
      await page.getByRole('button',{name:/^(NEXT CHAPTER|NEXT ROUND|RETRY ROUND|VISIT CAMPFIRE)/}).click();
    } else if (s.phase==='merchant') await page.getByRole('button',{name:/CONTINUE TO CAMP/}).click();
    else if(await button('SKIP REWARD').first().isVisible()){
      await button('SKIP REWARD').first().click();
      await page.getByRole('dialog',{name:'Skip this reward?'}).getByRole('button',{name:'SKIP REWARD'}).click();
    } else {
      const advance=page.getByRole('button',{name:/^(continue|not yet|next chapter|not now)/i}).last();
      if(await advance.isVisible()) await advance.click();
    }
  }
  throw Error('Chapter did not advance: '+await page.locator('body').innerText());
});

test('settled resources through eight dense allied restarts', async ({page}) => {
  test.setTimeout(90000);
  await page.setViewportSize({width:390,height:844});
  const cdp=await page.context().newCDPSession(page);
  await page.goto('/team-lab?match=Dense');
  const samples=[];
  for(let n=0;n<=8;n++){
    if(n){
      await page.getByRole('button',{name:'Open menu'}).click();
      await page.getByRole('button',{name:'Restart battle'}).click();
    }
    await page.locator('.skip-entry').click();
    await expect(page.locator('[data-rive-surface-ready=true]')).toHaveCount(13);
    await page.waitForTimeout(1800);
    await cdp.send('HeapProfiler.collectGarbage');
    const heap=await cdp.send('Runtime.getHeapUsage');
    const dom=await cdp.send('Memory.getDOMCounters');
    const art=await page.locator('.die canvas').count();
    samples.push([n,heap.usedSize,heap.backingStorageSize,dom.documents,dom.nodes,dom.jsEventListeners,art,page.workers().length]);
    expect(art).toBe(13);
  }
  console.log('Settled restarts',JSON.stringify(samples));
});
