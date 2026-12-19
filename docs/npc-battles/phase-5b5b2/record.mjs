// Run from the checkout with the local Vite review server up.
import { chromium, expect } from '@playwright/test';
import { mkdir } from 'node:fs/promises';
const dir = 'artifacts/phase-5b5b2/recordings';
await mkdir(dir, { recursive: true });
const browser = await chromium.launch({ channel: 'chrome' });
async function record(name, viewport, script) {
  const context = await browser.newContext({
    baseURL: process.env.REVIEW_URL || 'http://127.0.0.1:4007',
    viewport,
    recordVideo: { dir, size: viewport },
    reducedMotion: 'no-preference',
  });
  const page = await context.newPage();
  // Reading time in the recording only. Readiness checks below use visible state.
  const read = () => page.waitForTimeout(1150);
  try {
    await script(page, read);
  } finally {
    await context.close();
    await page.video().saveAs(dir + '/' + name + '.webm');
  }
}
try {
  await record('inspection', {width:390,height:844}, async (p,read)=>{
    await p.goto('/battle-preview?character=Hunter&build=density&zone=80000&q=5&flurry=1&select=chance')
    const ui=p.locator('.duel')
    await expect(ui).toHaveAttribute('aria-busy','false',{timeout:15000})
    const marker=p.locator('.pressure-projection')
    await expect(marker).toBeVisible()
    const difference=await marker.getAttribute('data-difference')
    await read()
    for(let i=0;i<4;i++){
      await p.getByLabel('View Hunter board').click()
      await expect(ui).toHaveAttribute('aria-busy','false')
      await expect(p.locator('.opponent.duel-board')).toBeVisible()
      if(!i)await read()
      await p.getByRole('button',{name:'RETURN TO YOUR BOARD'}).click()
      await expect(ui).toHaveAttribute('aria-busy','false')
      await expect(marker).toHaveAttribute('data-difference',difference)
      if(!i)await read()
    }
    await read()
  })
  await record('gameplay',{width:1280,height:800},async(p,read)=>{
    await p.goto('/battle-preview?character=Hunter&level=1&rivalScore=5&zone=100&select=chance')
    const ui=p.locator('.duel')
    await expect(p.locator('.pressure-projection')).toHaveAttribute('data-difference','20',{timeout:15000})
    await read()
    await p.locator('.human .go').click()
    await expect(ui).toHaveAttribute('data-view','opponent',{timeout:15000})
    await expect(p.locator('.battle-difference')).toHaveText('+20')
    await expect(ui).toHaveAttribute('data-view','human',{timeout:30000})
    await expect(ui).toHaveAttribute('aria-busy','false')
    await read()
  })
}finally{
 await browser.close()
}
