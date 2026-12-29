import { expect, test } from '@playwright/test';
import { enterRun, goToShopStage, installRunState, readRunState } from './uiHelpers';
import { newRun } from '../src/game/engine';
import { Resolver } from '../src/game/effects';
import { kingdomFixture, unlockFixtureShop } from '../src/dev/kingdoms/fixtures';
import { TIP_CATALOG, seenKeysForTopic } from '../src/tips/catalog';
import { KINGDOM_IDS, KINGDOMS } from '../src/game/kingdoms';

const widths = [320, 390, 430, 768, 1280];
for (const [i, id] of KINGDOM_IDS.entries()) {
  const width = widths[i % widths.length];
  test(`${id} Chapter introduction, palette and map at ${width}px`, async ({page}, info) => {
    await page.setViewportSize({ width, height: width <= 430 ? 844 : 900 });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto(`/kingdom-lab?kingdom=${id}&scene=chapter`);
    const intro = page.getByTestId('chapter-splash');
    const kingdom = KINGDOMS[id];
    await expect(intro.getByRole('heading')).toHaveText(kingdom.name);
    await expect(intro.locator('.kingdom-flavor')).toHaveText(kingdom.flavor);
    await expect(intro).toHaveAttribute('data-end-color', kingdom.primary);
    expect(await intro.evaluate(el => [...el.querySelectorAll('h1,p')].every(n => n.getBoundingClientRect().right <= innerWidth + 1 && n.getBoundingClientRect().left >= -1))).toBe(true);
    await intro.screenshot({ path: info.outputPath(id + '-intro.png') });
    if (i % 2) await intro.click(); else { await intro.focus(); await page.keyboard.press('Enter'); }
    const map = page.getByTestId('run-map-transition');
    await expect(map).toContainText(kingdom.name);
    await expect(map.locator('.node-boss_round')).toHaveAttribute('aria-label', new RegExp(kingdom.trialName));
    await expect(map.locator('.run-map-node')).toHaveCount(12);
    if (i === 0) {
      await map.getByRole('button',{name:new RegExp(kingdom.trialName)}).click();
      await expect(page.getByRole('dialog')).toContainText(kingdom.rule);
      await page.keyboard.press('Escape');
    }
    if (i < 2) await map.screenshot({ path: info.outputPath(id + '-map.png') });
  });
}

test('Endless Harvest displays the scheduled Goal and returning Hand rule', async ({page},info)=>{
  const {state} = kingdomFixture('feudal','trial',false);
  await installRunState(page,state);
  await enterRun(page);
  await expect(page.getByTestId('round-score-progress')).toContainText(state.target.toLocaleString('en-US'));
  const panel = page.getByTestId('boss-panel');
  await expect(panel).toContainText('THE ENDLESS HARVEST');
  await page.screenshot({path:info.outputPath('endless-harvest.png')});
});

test('Clockwork preparation, active rule and conquest', async ({page}, info) => {
  await page.goto('/kingdom-lab?kingdom=clockwork&scene=preparation');
  await expect(page.getByRole('heading', {name:'THE PENDULUM'})).toBeVisible();
  await expect(page.getByText(/Goal ·/)).toBeVisible();
  await page.getByTestId('boss-encounter-continue').click();
  await page.goto('/kingdom-lab?kingdom=clockwork&scene=conquest');
  const play = page.getByRole('button', {name:'Play suggested Hand'});
  await expect(play).toBeVisible({timeout:12000});
  await page.getByRole('button',{name:'Final Trial information'}).click();
  const dialog = page.getByRole('dialog');
  await expect(dialog).toContainText('THE PENDULUM');
  await dialog.screenshot({path:info.outputPath('pendulum-details.png')});
  await page.keyboard.press('Escape');
  await play.click();
  const summary = page.getByTestId('round-summary');
  await expect(summary).toContainText('KINGDOM CONQUERED');
  await expect(summary).toContainText('THE CLOCKWORK KINGDOM');
  await expect(summary).toContainText('Final Trial Reward');
  await summary.screenshot({path:info.outputPath('clockwork-conquest.png')});
});

for (const scene of ['quest','hexer','quiet'] as const) {
  test(`kingdom introduction precedes ${scene} and the opening map`, async ({page}) => {
    await page.emulateMedia({reducedMotion:'reduce'});
    await page.goto('/kingdom-lab?kingdom=clockwork&scene='+scene);
    await page.getByTestId('chapter-splash').click();
    if (scene === 'quest') {
      const encounter = page.getByRole('region', {name:/Quest .*CARAVAN/i});
      await expect(page.getByTestId('run-map-transition')).toHaveCount(0);
      await page.getByRole('button', {name:'Skip dialogue'}).click();
      await encounter.getByRole('button', {name:'Decline'}).click();
    } else if (scene === 'hexer') {
      const encounter = page.getByTestId('hexer-encounter');
      await expect(page.getByTestId('run-map-transition')).toHaveCount(0);
      await page.getByRole('button',{name:'Skip dialogue'}).click();
      await encounter.getByTestId('hexer-continue').click();
    }
    await expect(page.getByTestId('run-map-transition')).toHaveAttribute('data-destination','round:7');
  });
}

test('Instant fresh campaign goes directly to the first playable board', async ({page}) => {
  await page.goto('/?seed=kingdom-instant&speed=instant');
  await enterRun(page);
  const splash = page.getByTestId('chapter-splash');
  await expect(page.getByTestId('play-action')).toBeVisible();
  await expect(splash).toHaveCount(0);
  await expect(page.getByTestId('run-map-transition')).toHaveCount(0);
  expect((await readRunState(page))?.round).toBe(1);
});

test('a complete Chapter through the ordinary game shell', async ({page}, info) => {
  test.setTimeout(180000);
  page.setDefaultTimeout(12000);
  await page.emulateMedia({reducedMotion:'reduce'});
  const seen = TIP_CATALOG.flatMap(entry => seenKeysForTopic(entry.id));
  await page.addInitScript(keys => localStorage.setItem('roll-call:tips-progress', JSON.stringify({version:2,seen:keys})), seen);
  const {seed} = kingdomFixture('clockwork','quiet',false).state;
  // Exercise the ordinary Clockwork route on an existing pre-King save.
  // Current dev Free Play enters the competitive Trial in clockworkKing.spec.ts.
  const state = newRun(seed, undefined, { rulesRevision: 17 }).state;
  state.infernoMultiplier = 10000n;
  state.round = 6;
  new Resolver(state).openShop();
  unlockFixtureShop(state);
  await installRunState(page,state,'sequenced');
  await enterRun(page);
  await page.getByRole('button',{name:'NEXT CHAPTER',exact:true}).click();
  const splash = page.getByTestId('chapter-splash');
  await expect(splash).toContainText('THE CLOCKWORK KINGDOM');
  await page.screenshot({path:info.outputPath('chapter-entry.png')});
  await splash.click();
  for (let local=1;local<=6;local++) {
    const global = 6+local;
    await test.step('Round '+global, async ()=>{
      const map = page.getByTestId('run-map-transition');
      await expect(map).toHaveAttribute('data-destination',(local%3===0?'boss:':'round:')+global);
      if (local===6) {
        await expect(map.locator('[aria-current="step"]')).toContainText('THE PENDULUM');
        const dock = (await page.getByTestId('dice-dock').boundingBox())!;
        expect(await map.locator('.run-map-node').evaluateAll((nodes, bottom) =>
          nodes.every(node => node.getBoundingClientRect().bottom <= bottom + 1), dock.y)).toBe(true);
        await page.screenshot({path:info.outputPath('final-trial-map.png')});
      }
      await page.getByRole('button',{name:'Continue',exact:true}).click();
      // Revision 17 predates the competitive encounter preparation gate.
      if(local===6) {
        await expect(page.getByTestId('boss-status-pendulum')).toContainText('requested');
        await page.screenshot({path:info.outputPath('pendulum-round.png')});
      }
      const chance = page.getByTestId('scorecard-row-chance');
      await chance.click();
      await page.getByTestId('play-action').click();
      const summary = page.getByTestId('round-summary');
      await expect(summary).toContainText(local===6?'KINGDOM CONQUERED':local===3?'TREASURY CLEARED':`ROUND ${local} CLEARED`,{timeout:15000});
      await page.getByRole('button',{name:/^CONTINUE/}).click();
      if(local===3) await expect(page.getByRole('button',{name:'TAKE',exact:true})).toHaveCount(0);
      const visitRound=(await readRunState(page))!.chapterPlans[2]!.merchantRound;
      if (global===visitRound) {
        await page.getByRole('button',{name:/Skip dialogue/}).click();
        await expect(page.getByRole('heading',{name:'THE MERCHANT',exact:true})).toBeVisible();
        await page.getByRole('button',{name:/CONTINUE TO CAMP/}).click();
      }
      if (local===2 || local===5) await expect(page.getByTestId('shop-encounter-badge')).toBeVisible();
      await expect(page.getByTestId('shop-stage-indicator')).toBeVisible({timeout:12000});
      await goToShopStage(page,'flames');
      await page.getByRole('button',{name:local===6?'VISIT CAMPFIRE':'NEXT ROUND',exact:true}).click();
    });
  }
  // Keep the selection distinct from the cinematic double-tap guard.
  await page.getByRole('button',{name:'Skip dialogue'}).press('Enter');
  await page.getByRole('button',{name:'SELECT FLAME',exact:true}).first().click();
  await page.getByRole('button',{name:/Stoke Flame ·/}).click();
  await page.getByRole('button',{name:'Next Chapter',exact:true}).click();
  await expect(splash).toHaveAttribute('data-chapter','3');
  await expect(splash).not.toContainText('THE CLOCKWORK KINGDOM');
  const saved = (await readRunState(page))!;
  expect(saved.chapterPlans[2]?.kingdom).toBe('clockwork');
  expect(saved.historyV2.filter(e=>e.kind==='merchant_visit' && e.chapter===2 && e.operation==='departed')).toHaveLength(1);
  expect(saved.historyV2.filter(e=>e.kind==='round_attempt_finished' && e.outcome==='cleared' && e.round>=7 && e.round<=12)).toHaveLength(6);
});
