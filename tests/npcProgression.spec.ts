import { test, expect } from '@playwright/test';

test('mobile growth controls, comparison, reload and scaled gear preview',async({page})=>{
  await page.setViewportSize({width:320,height:568});
  await page.goto('/npc-progression?scenario=Fractional');
  const w=page.getByTestId('npc-Wanderer');
  await expect(w).toContainText('Progress 1.75');
  await page.getByText('Pin comparison').click();
  await w.getByText('+ Favor').click();
  await w.getByText('+ Growth').click();
  await page.getByRole('button',{name:'Next Chapter'}).press('Enter');
  await expect(w).toContainText('Progress 3.00');
  await expect(w).toContainText('Pinned Chapter 2');
  await page.reload();
  await expect(w).toContainText('Growth 1.25 · Base 0.75 · Favor 1');
  await w.getByText('Reset Wanderer').click();
  await expect(w).toContainText('Progress 2.50');
  await expect(page.getByTestId('npc-Enforcer')).toContainText('Level 4');
  await page.getByText('Reset fixture').click();
  await expect(w).toContainText('Progress 1.75');
  await page.goto('/npc-progression?scenario=Beyond%2030');
  await expect(w).toContainText('Level 37');
  await expect(w).toContainText('Milestone 30');
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  await w.getByRole('link').click();
  await expect(page).toHaveURL(/character=Wanderer&level=37/);
  await expect(page.locator('.duel')).toBeVisible();
});
test('run-backed Hunter enters with Chapter 2 gear and restores in IndexedDB',async({page})=>{
  await page.goto('/battle-integration?case=growth&seek=1&speed=Instant');
  const step=page.getByTestId('route-step');
  const map=page.getByTestId('run-map-transition');
  await step.or(map).first().waitFor({timeout:25000});
  if(await map.isVisible()) await map.locator('.map-continue-button').click();
  await expect(step).toHaveText('Enter battle');
  await step.click();
  for(const reload of [false,true]){
    if(reload) await page.reload();
    await expect(page.locator('.duel')).toBeVisible();
    await page.getByLabel('Battle save diagnostics').click();
    await page.getByText('Inspect replay',{exact:true}).click();
    await expect(page.locator('details').filter({hasText:'Inspect replay'})).toContainText('"npcLevel":2');
  }
});
