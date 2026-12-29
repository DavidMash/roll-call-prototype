import { expect, test } from '@playwright/test';
import { kingdomFixture } from '../src/dev/kingdoms/fixtures';
import { TREASURIES, TREASURY_IDS } from '../src/game/treasuries';
import { enterRun, installRunState, readRunState } from './uiHelpers';

test.use({ hasTouch: true, video: 'on' });
for (const [i, id] of TREASURY_IDS.entries()) {
  const width = [320, 390, 430, 768, 1280][i % 5];
  test(id + ' preparation, scoring and settled payout at ' + width, async ({ page }, info) => {
    await page.setViewportSize({ width, height: 900 });
    await page.emulateMedia({ reducedMotion: id === 'mine' ? 'no-preference' : 'reduce' });
    const location = TREASURIES[id];
    await page.goto('/kingdom-lab?kingdom=clockwork&treasury=' + id + '&scene=treasury-preparation');
    const prep = page.getByTestId('boss-encounter-screen');
    await expect(prep).toContainText(location.name);
    await expect(prep).toContainText(location.flavor);
    if (!i) await prep.screenshot({path:info.outputPath('bank-preparation.png')});
    const {state} = kingdomFixture('clockwork','treasury-payout',false,id);
    state.dice.forEach((d, index) => { d.value = index < 2 ? 6 : 1; });
    await installRunState(page,state);
    await enterRun(page);
    const panel = page.getByTestId('boss-panel');
    await expect(panel).toContainText(location.name);
    expect(await panel.locator('.boss-bar-copy').evaluate(el=>el.scrollWidth <= el.clientWidth + 1)).toBe(true);
    await panel.getByRole('button',{name:'Treasury information'}).tap();
    await expect(page.getByRole('dialog')).toContainText(location.rule);
    if (id === 'mint') await page.getByRole('dialog').screenshot({ path: info.outputPath('mint-table.png') });
    await page.keyboard.press('Escape');
    if (id === 'vault') {
      const buy = page.getByRole('button',{ name:'Buy Reroll · 5G from reserve' });
      await buy.tap();
      await expect(panel).toContainText('20 / 25 Gold');
      await page.reload(); await enterRun(page);
      await expect(panel).toContainText('20 / 25 Gold');
    }
    if (id === 'archive' || id === 'foundry') await expect(page.locator('.treasury-hand-mark').first()).toBeVisible();
    await page.screenshot({path:info.outputPath(id + '-active.png')});
    const hand = id === 'bank' || id === 'tax' ? 'pair' : 'sixes';
    await page.getByTestId('scorecard-row-'+hand).tap();
    await page.getByTestId('play-action').tap();
    const summary = page.getByTestId('round-summary');
    await expect(summary).toContainText('TREASURY CLEARED', { timeout: 25_000 });
    await expect(summary).toContainText('Treasury reward');
    const saved = await readRunState(page);
    expect(saved?.roundSummary?.treasury?.trial.id).toBe(id);
    if (id === 'mint') {
      expect(saved!.roundSummary!.treasury!.guaranteedGold).toBe(15);
      expect(saved!.roundSummary!.treasury!.guaranteedTemper).toBe(2);
      await summary.screenshot({ path: info.outputPath('mint-payout.png') });
    }
    if (id === 'mine') {
      await expect(page.getByTestId('currency-particle')).toHaveCount(0);
      await expect(page.getByTestId('stat-gold')).toHaveText('Gold' + saved!.gold + 'G');
      await expect(page.getByTestId('stat-temper')).toHaveText('Temper' + saved!.temper + 'T');
      await summary.screenshot({path:info.outputPath('mine-receipt.png')});
    }
    await page.getByRole('button',{name:/^CONTINUE/}).tap();
    await expect(page.getByTestId('shop-stage-indicator')).toBeVisible();
    expect((await readRunState(page))?.specialOffer).toBeNull();
  });
}
test('Treasury and kingdom can be inspected independently on the same map', async ({page},info)=>{
  await page.goto('/kingdom-lab?kingdom=clockwork&treasury=foundry&scene=map');
  const map = page.getByTestId('run-map-transition');
  await map.getByRole('button',{name:/THE FOUNDRY Treasury/}).click();
  await expect(page.getByRole('dialog')).toContainText(TREASURIES.foundry.rule);
  await page.keyboard.press('Escape');
  await map.screenshot({path:info.outputPath('foundry-map.png')});
  await map.getByRole('button',{name:/THE PENDULUM/}).click();
  await expect(page.getByRole('dialog')).toContainText('FINAL TRIAL');
});

for (const id of ['archive','foundry'] as const) test('PREY and ' + id + ' markers survive a refresh and an Item sale', async ({page},info)=>{
  await page.setViewportSize({width:390,height:844});
  const {state}=kingdomFixture('clockwork','treasury-hunt',false,id);
  await installRunState(page,state,'sequenced'); await enterRun(page);
  const prey=page.locator('.prey-paw').first();
  await expect(prey).toBeVisible();
  await expect(page.locator('.treasury-hand-mark').first()).toBeVisible();
  await page.reload(); await enterRun(page);
  await expect(prey).toBeVisible();
  const before=await readRunState(page);
  const mobile=page.getByTestId('item-inventory-mobile');
  await (await mobile.isVisible() ? mobile : page.getByTestId('item-slot-1')).click();
  const card=page.getByTestId('inventory-item-timeMachine');
  await card.getByRole('button',{name:/sell/i}).click();
  await page.evaluate(() => {
    new MutationObserver((_, observer) => {
      if (document.querySelector('[data-source="itemSale"][data-direction="gain"]')) {
        document.documentElement.dataset.treasuryItemSale = 'seen';
        observer.disconnect();
      }
    }).observe(document.body, { childList: true, subtree: true });
  });
  await page.getByRole('button',{name:/sell for 20/i}).click();
  await expect(page.locator('html')).toHaveAttribute('data-treasury-item-sale', 'seen');
  await expect.poll(async()=>(await readRunState(page))?.gold).toBe(before!.gold+20);
  await page.keyboard.press('Escape');
  expect((await readRunState(page))!.treasury).toEqual(before!.treasury);
  await page.screenshot({path:info.outputPath(id+'-prey.png')});
});
