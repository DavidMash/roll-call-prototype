import {expect, test, type Page} from '@playwright/test';
import {hunterStart} from '../src/dev/characters/hunterFixtures';
import {TIPS_ENABLED_STORAGE_KEY} from '../src/uiSettings';
import {enterRun, installRunState} from './uiHelpers';

test.use({reducedMotion:'reduce'});
async function rollOne(page:Page) {
  await page.getByRole('button',{name:/^Die 1,/}).click();
  await page.getByTestId('manual-reroll').click();
}
for (const [fixture, from, to] of [['huntDown','chance','pair'],['huntUp','pair','chance']] as const) {
  test('PREY crosses from '+from+' to '+to+' on the normal scorecard',async({page})=>{
    await page.addInitScript(key=>localStorage.setItem(key,'false'),TIPS_ENABLED_STORAGE_KEY);
    await installRunState(page,hunterStart(fixture).state);await enterRun(page);
    await expect(page.locator('[data-tutorial="hand-'+from+'"]')).toHaveAttribute('data-prey','available');
    await rollOne(page);
    await expect(page.locator('[data-tutorial="hand-'+to+'"]')).toHaveAttribute('data-prey','available');
    await page.screenshot({path:test.info().outputPath(from+'-to-'+to+'.png')});
  });
}
