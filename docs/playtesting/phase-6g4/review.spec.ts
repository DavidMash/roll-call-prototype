import { test, expect } from '@playwright/test';
import fs from 'node:fs';
import { TIP_CATALOG, seenKeysForTopic } from '../../../src/tips/catalog';

if (process.env.G4_CLIPS) {
  const files = process.env.G4_CLIPS.split(',');
  for (const file of files) {
    const data = fs
      .readFileSync('artifacts/memory-performance/g4' + file + '.log', 'utf8')
      .split(/\r?\n/)
      .filter((l) => l.startsWith('G2 '))
      .map((l) => JSON.parse(l.slice(3)));
    for (const r of data) {
      const name = [r.id,r.ch,r.build,r.index,r.model].join('-');
      if (!process.env.G4_NAMES?.split(',').includes(name)) continue;
      test(name, async ({ page }) => {
        await page.addInitScript(
          (keys) =>
            localStorage.setItem('roll-call:tips-progress', JSON.stringify({ version: 2, seen: keys })),
          TIP_CATALOG.flatMap((t) => seenKeysForTopic(t.id)),
        );
        await page.route('**/AlliedStage.tsx*', async (route) => {
          const response = await route.fetch();
          const body = (await response.text()).replace(
            'function accept(a, response) {',
            `
            const moves=${JSON.stringify(r.moves)};
            if (!waiting && actor==='human' && moves[seq]) setTimeout(()=>accept(moves[seq]),80);
            if (b.result) window.done={reason:b.result.reason,outcome:b.result.outcome,sequence:seq};
            function accept(a, response) {
          `,
          );
          await route.fulfill({ response, body });
        });
        await page.goto(
          '/guardian?kingdom=' +
            r.id +
            '&chapter=' +
            r.ch +
            '&index=' +
            r.index +
            '&build=' +
            r.build +
            (['aided','teamTraining'].includes(r.build) ? '&ally=Wanderer' : r.build === 'lesson' ? '&lesson' : ''),
        );
        await page.getByRole('button', { name: 'Continue', exact: true }).click();
        await page.getByRole('button', { name: 'Begin Battle', exact: true }).click({ timeout: 20000 });
        const scoring = page.locator('.duel-board.opponent .scorecard-row.resolving .signature-crown');
        await scoring.waitFor({state:'visible',timeout:60000});
        await page.screenshot({path:'artifacts/phase-6g4/screenshots/'+name+'.png'});
        await expect(page.locator('.battle-finish')).toBeVisible({ timeout: 195000 });
        expect(await page.evaluate(() => (window as any).done)).toEqual({
          reason: r.reason,
          outcome: r.outcome,
          sequence: r.actions,
        });
        await page.waitForTimeout(1800);
      });
    }
  }
}
for (const [width,height,id,king,ch] of [
  [320,568,'draconian','SEVERUS',2],
  [390,844,'clockwork','HORATIO',2],
  [1440,900,'militant','MAGNUS',2],
  [390,844,'clockwork','HORATIO',1],
  [375,667,'vassalized','BENEDICT',2],
] as const) {
  test('inspection '+id+' '+ch, async ({page})=>{
    await page.setViewportSize({width,height});
    await page.addInitScript(keys=>localStorage.setItem('roll-call:tips-progress',JSON.stringify({version:2,seen:keys})),
      TIP_CATALOG.flatMap(t=>seenKeysForTopic(t.id)));
    await page.goto('/guardian?kingdom='+id+'&chapter='+ch+'&instant'+
      (id==='vassalized' ? '&build=grace&ally=Wanderer&index=10' : '&build=training'));
    await page.getByRole('button',{name:'Begin Battle'}).click();
    if (id==='vassalized') await expect(page.locator('.duel-head button.ally')).toBeVisible();
    if (id==='draconian') await page.getByRole('button',{name:/^Die 1 ·/}).click();
    await page.locator('.duel-head button.opponent').click();
    await expect(page.locator('.duel-head button.opponent')).toHaveAttribute('aria-pressed','true');
    await expect(page.locator('.signature-crown')).toHaveCount(ch===1 ? 0 : 1);
    if(ch===1) return;
    const row=page.locator('.duel-board.opponent .scorecard-row:has(.signature-crown)');
    const label="KING "+king+"'s signature Hand.";
    await expect(row).toHaveAttribute('aria-label',new RegExp(label));
    await row.scrollIntoViewIfNeeded();
    await expect(row.locator('.signature-crown')).toBeInViewport();
    const path='artifacts/phase-6g4/screenshots/'+width;
    await page.screenshot({path:path+'.png'});
    expect(await row.locator('.scorecard-name-line').evaluate(el=>el.scrollWidth-el.clientWidth)).toBeLessThanOrEqual(1);
    await row.click();
    await expect(page.getByText(label,{exact:true})).toBeVisible();
    await page.waitForTimeout(400);
    await page.screenshot({path:path+'-details.png'});
  });
}
