import { expect, test } from '@playwright/test';
import { enterRun, installRunState, readRunState } from './uiHelpers';
import { kingdomFixture } from '../src/dev/kingdoms/fixtures';

for (const mode of ['skip','accelerated','instant','interrupt'] as const) {
  test('revision 24 pays the same Mine once through '+mode,async({page})=>{
    const s=kingdomFixture('clockwork','treasury-payout',false,'mine','fresh',false,true).state;
    s.dice.forEach(d=>d.value=6);
    await installRunState(page,s,mode==='instant'?'instant':'sequenced');
    if(mode==='accelerated')await page.goto('/?speed=accelerated');
    await enterRun(page);
    await page.getByTestId('scorecard-row-sixes').click();
    await page.getByTestId('play-action').click();
    if(mode==='skip')await page.getByRole('button',{name:'Skip playback'}).click({timeout:5000});
    if(mode==='interrupt'){
      await page.waitForFunction(()=>!!document.querySelector('[data-source=treasury]'),null,{timeout:16000});
      await page.reload(); await enterRun(page);
    }
    const result=page.getByTestId('summary-gold-breakdown');
    await expect(result).toContainText('Treasury pot',{timeout:14000});
    await expect(page.locator('.pot-flight')).toHaveCount(0);
    const saved=await readRunState(page);
    expect(saved?.roundSummary?.sources.treasuryGold).toBe(5);
    expect(saved?.gold).toBe(s.gold+5+s.manualRerollsRemaining+5);
    await page.reload();await enterRun(page);
    await expect(result).toContainText('Treasury pot');
    expect((await readRunState(page))?.gold).toBe(saved?.gold);
    await expect(page.locator('[data-source=treasury]')).toHaveCount(0);
  });
}
