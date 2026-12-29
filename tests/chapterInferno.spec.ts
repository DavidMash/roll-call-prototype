import { expect, test } from '@playwright/test';
import { atInferno } from '../src/dev/inferno/fixture';
import { enterRun, installRunState, readRunState } from './uiHelpers';
import { TIP_CATALOG, seenKeysForTopic } from '../src/tips/catalog';

test.use({hasTouch:true, video:'on'});

for (const width of [320, 390, 430, 768, 1280]) {
  test('Chapter-end Flame Gift and investment at ' + width, async ({page}, info) => {
    await page.setViewportSize({width, height: width < 768 ? 740 : 900});
    await page.emulateMedia({reducedMotion:'reduce'});
    await page.addInitScript(keys => localStorage.setItem('roll-call:tips-progress',JSON.stringify({version:2,seen:keys})), TIP_CATALOG.flatMap(t=>seenKeysForTopic(t.id)));
    await installRunState(page,atInferno('first'),'sequenced');
    await enterRun(page);
    const visit = page.getByTestId('chapter-inferno');
    await expect(visit).toContainText("Your campfire suddenly flares up.");
    await expect(visit.locator('.inferno-eyes')).toHaveCount(0);
    await page.screenshot({path:info.outputPath('intro.png')});
    await visit.getByRole('button',{name:'Skip dialogue'}).press('Enter');
    const gift = page.getByRole('button',{name:'SELECT FLAME',exact:true}).first();
    await expect(gift).toBeVisible();
    await page.screenshot({path:info.outputPath('gift.png')});
    if(width === 390) await gift.tap(); else await gift.click();
    const amountInput = visit.getByRole('spinbutton',{name:'Gold to invest'});
    await expect(amountInput).toBeVisible();
    await page.reload();
    await enterRun(page);
    await amountInput.focus();
    await page.keyboard.press('End');
    await expect(visit).toContainText('Bonfire');
    await page.screenshot({path:info.outputPath('investment.png')});
    await visit.getByRole('button',{name:/Stoke Flame · 100G/}).click();
    await expect(visit.getByRole('button',{name:'Next Chapter'})).toBeVisible();
    await expect.poll(async()=>(await readRunState(page))?.gold).toBe(50);
    await visit.getByRole('button',{name:'Next Chapter'}).click();
    // This issued seed enters the Hunter encounter on the Chapter boundary.
    await expect.poll(async () => (await readRunState(page))?.round).toBe(7);
    await expect(page.getByRole('dialog',{name:'Introduction'})).toContainText('Hunter');
  });
}
test.describe('Deal recording',()=>{
 test('Inspect and accept a Deal with a requested Die', async ({page},info)=>{
  await page.setViewportSize({width:1280,height:960});
  await page.goto('/inferno-lab?scene=die');
  await expect(page.getByRole('button',{name:'Skip dialogue'})).toBeVisible();
  await expect(page.locator('.encounter-intro strong')).toHaveText('THE INFERNO');
  await page.getByRole('button',{name:/Skip dialogue/}).click();
  await expect(page.getByTestId('inferno-meter-screen')).toBeVisible();
  await page.getByRole('button',{name:'Continue',exact:true}).click();
  await expect(page.getByTestId('inferno-deal')).toBeVisible();
  await expect(page.locator('[data-testid^="requested-die-"]')).toBeVisible();
  const deal = page.getByTestId('inferno-deal');
  await expect(deal.locator('.inferno-fire-right')).toHaveCSS('opacity','1');
  await deal.locator('.inferno-fire-right').evaluate(img => (img as HTMLImageElement).decode());
  await page.screenshot({path:info.outputPath('deal.png')});
  await page.getByRole('button',{name:'TAKE THE DEAL'}).click();
  await page.getByTestId('engulfment-success').getByRole('button',{name:'CONTINUE',exact:true}).click();
  await expect(page.getByTestId('inferno-reward-screen')).toBeVisible();
  await page.screenshot({path:info.outputPath('rewards.png')});
  while(await page.getByRole('button',{name:'CLAIM',exact:true}).count()){
    await page.getByRole('button',{name:'CLAIM',exact:true}).first().click();
  }
  await page.getByRole('button',{name:'SELECT FLAME',exact:true}).first().click();
  await page.getByRole('button',{name:/Stoke Flame ·/}).click();
  await page.getByRole('button',{name:'Next Chapter'}).click();
  const caravan = page.getByRole('region',{name:'Quest · THE CARAVAN'});
  await page.getByRole('button',{name:'Skip dialogue'}).click();
  await expect(caravan).toBeVisible();
  await caravan.getByRole('button',{name:'Accept Quest'}).click();
  await expect(page.getByRole('heading',{name:'Chapter 3 · Round 13'})).toBeVisible();
  await expect(page.getByRole('alert')).toHaveCount(0);
 });
});
