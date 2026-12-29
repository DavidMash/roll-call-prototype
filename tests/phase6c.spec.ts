import { test, expect, type Page } from '@playwright/test';
import fs from 'node:fs';
import { archive, recordedBefore } from './playtestReplay';
import { enterRun, installRunState, readRunState, goToShopStage } from './uiHelpers';
import { seenKeysForTopic, TIP_CATALOG } from '../src/tips/catalog';

test.use({video:'on'});
test.beforeEach(async ({page}) => {
  await page.addInitScript(keys => localStorage.setItem('roll-call:tips-progress',JSON.stringify({version:2,seen:keys})), TIP_CATALOG.flatMap(t=>seenKeysForTopic(t.id)));
});
async function start(page: Page, ordinal: number, width: number, height: number) {
  test.skip(!fs.existsSync(archive),'Local playtest archive required');
  await page.setViewportSize({width,height});
  await installRunState(page,recordedBefore(ordinal),'sequenced');
  await enterRun(page);
}
async function capture(page: Page, name: string) {
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  await page.screenshot({path:test.info().outputPath(name+'.png')});
}
const button = (p:Page,name:string) => p.getByRole('button',{name,exact:true});
test('Standard King followed by allied intervention', async ({page})=>{
  await page.setViewportSize({width:768,height:1024});
  await page.goto('/guardian?kingdom=clockwork&ally=Wanderer');
  await button(page,'Continue').click();
  const intro=page.locator('.encounter-intro');
  await expect(intro.locator('strong:visible')).toContainText('KING');
  await capture(page,'guardian');
  await expect(intro.locator('strong:visible')).toHaveText('THE WANDERER',{timeout:9000});
  await capture(page,'ally');
  await expect(page.getByTestId('trial-arrival')).toContainText('THE WANDERER');
  await capture(page,'allied-details');
  await button(page,'Begin Battle').click();
  await expect(page.locator('.duel-names')).toContainText(/WANDERER/i,{timeout:15000});
});
test('review routes expose a skippable Merchant and optional preparation',async ({page})=>{
  await page.setViewportSize({width:430,height:932});
  await page.goto('/merchant-lab?round=4&fixture=premium&intro');
  await expect(page.locator('.encounter-intro q')).toBeVisible();
  await page.keyboard.press('Space');
  await expect(page.locator('.merchant-shelf')).toBeVisible();
  for (const scene of ['treasury-preparation','preparation']) {
    await page.goto('/kingdom-lab?kingdom=clockwork&scene='+scene+'&immediate&treasury=mint');
    await page.getByTestId('shop-encounter-badge').click({timeout:5000});
    await expect(page.getByTestId('shop-encounter-modal')).toContainText(scene==='preparation'?'THE PENDULUM':'THE ROYAL MINT');
  }
});
test('Merchant arrival and direct exit',async ({page})=>{
  await start(page,60,375,667);
  await button(page,'CONTINUE →').click();
  const intro=page.locator('.encounter-intro');
  await expect(intro).toBeVisible();
  const t=Date.now();
  await expect(intro.locator('q')).toBeVisible();
  await expect(intro.locator('strong')).toBeHidden();
  await expect(intro.locator('.merchant-art')).toHaveCount(0);
  await capture(page,'line');
  await expect(intro.locator('strong:visible')).toHaveText('THE MERCHANT');
  await expect(intro.locator('q')).toBeVisible();
  await capture(page,'reveal');
  await expect(page.locator('.merchant-shelf')).toBeVisible();
  console.log('Merchant ms',Date.now()-t);
  await expect(page.getByTestId('stat-gold')).toHaveAccessibleName('Gold 38');
  await expect(page.locator('.merchant-art,.merchant-wallet')).toHaveCount(0);
  await capture(page,'shelf');
  await button(page,'Inspect Whistle').click();
  await expect(page.getByRole('dialog')).toContainText('Single use');
  await expect(page.getByRole('dialog')).toHaveCSS('opacity','1');
  await capture(page,'item-info');
  await page.keyboard.press('Escape');
  await page.getByRole('button',{name:/Buy Whistle/}).click();
  await expect(page.getByTestId('currency-particle').first()).toBeVisible();
  await expect(page.getByTestId('stat-gold')).toHaveAccessibleName('Gold 8');
  await expect(page.getByRole('button',{name:/CONTINUE TO CAMP/})).toBeDisabled();
  await expect(page.getByRole('button',{name:/CONTINUE TO CAMP/})).toBeEnabled();
  await page.reload(); await enterRun(page);
  await expect(intro).toHaveCount(0);
  await page.getByRole('button',{name:/CONTINUE TO CAMP/}).click();
  await expect(page.getByTestId('shop-stage-indicator')).toBeVisible();
  await expect(page.locator('.merchant-farewell')).toHaveCount(0);
});
for(const [ordinal,kind] of [[21,'Treasury'],[78,'King']] as const)
test(kind+' inspection at Camp and arrival',async ({page})=>{
  await start(page,ordinal,390,844);
  const badge=page.getByTestId('shop-encounter-badge');
  await expect(badge).toBeVisible();
  await expect(page.getByTestId('boss-encounter-screen')).toHaveCount(0);
  await badge.press('Enter');
  await expect(page.getByTestId('shop-encounter-modal').getByRole('dialog')).toBeVisible();
  await capture(page,'inspection');
  await page.keyboard.press('Escape');
  await goToShopStage(page,'flames');
  await button(page,'NEXT ROUND').click();
  await expect(page.getByTestId('run-map-transition')).toBeVisible();
  await button(page,'Continue').click();
  if (kind==='Treasury') {
    await expect(page.getByTestId('treasury-arrival')).toContainText('On completion');
    await capture(page,'treasury');
    await page.reload(); await enterRun(page);
    await expect(page.getByTestId('treasury-arrival')).toContainText('On completion');
    await button(page,'Begin Round').click();
    await expect(page.getByTestId('boss-panel')).toBeVisible();
  } else {
    await expect(page.locator('.encounter-intro strong')).toContainText('KING HORATIO');
    await capture(page,'king'); await page.getByRole('button',{name:/Skip dialogue/}).click();
    await expect(page.getByTestId('trial-arrival')).toContainText('KING HORATIO');
    await expect(page.locator('.duel')).toHaveCount(0);
    await capture(page,'trial');
    await page.reload(); await enterRun(page);
    await expect(page.getByTestId('trial-arrival')).toContainText('End Zone');
    await button(page,'Begin Battle').press('Enter');
    await expect(page.locator('.duel-names')).toContainText('KING HORATIO',{timeout:15000});
  }
});
test('Standard Magnus through delivery and final Camp',async ({page})=>{
  test.setTimeout(65000);
  await start(page,260,1280,800);
  await page.locator('.human [data-testid=scorecard-row-threes]').click();
  await page.locator('.human .play-action').click();
  await expect(page.locator('.exhaustion-band')).toContainText('KING MAGNUS',{timeout:30000});
  await page.locator('.outcome-continue').click();
  await button(page,'CONTINUE →').click();
  await expect(button(page,'Hand over all Cargo')).toBeVisible();
  await capture(page,'return');
  await button(page,'Hand over all Cargo').click();
  await button(page,'Confirm handover').click();
  const receipt=page.locator('.quest-receipt');
  await expect(receipt).toContainText('You have our thanks');
  const state=(await readRunState(page))!;
  const q=state.quests!.contracts.at(-1)!;
  await expect(receipt).toContainText(q.delivery!.quote!.physicalDice+' Cargo Dice delivered · +'+q.settlement!.gold+' Gold');
  await expect(page.getByText('Choose 1 of 3 Items', {exact:true})).toBeVisible();
  await capture(page,'receipt');
  await button(page,'TAKE').first().click();
  await expect(page.getByTestId('shop-stage-indicator')).toBeVisible();
  expect((await readRunState(page))!.gold).toEqual(state.gold);
});
test('single line, skip protection and offer',async({page})=>{
  await page.setViewportSize({width:320,height:568});
  await page.goto('/kingdom-lab?kingdom=clockwork&scene=quest');
  await page.getByTestId('chapter-splash').click();
  await expect(page.locator('.encounter-intro q')).toBeVisible();
  await expect(page.locator('.encounter-intro strong')).toBeHidden();
  await expect(page.locator('.encounter-intro strong:visible')).toHaveText('THE CARAVAN');
  await page.locator('.encounter-intro button').dblclick();
  await expect(button(page,'Accept Quest')).toBeVisible();
  await expect(page.locator('.cargo-token[data-status="ready"] canvas').first()).toBeVisible();
  await capture(page,'offer');
  await button(page,'Decline').press('Enter');
  await expect(page.getByTestId('run-map-transition')).toBeVisible();
});
