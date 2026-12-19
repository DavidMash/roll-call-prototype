// Place the unscaled review captures together for direct comparison.
import { chromium } from '@playwright/test';
import { readFile } from 'node:fs/promises';
const dir = 'artifacts/phase-5b5b2/screenshots/';
const browser = await chromium.launch({channel:'chrome'});
try {
  const page = await browser.newPage();
  for (const build of ['standard','developed']) {
    for (const width of [320,390,1280]) {
      const id = build+'-'+width;
      const images = await Promise.all(['round','battle'].map(async kind =>
        (await readFile(dir+id+'-'+kind+'.png')).toString('base64')
      ));
      await page.setViewportSize({width:width*2+12,height:36+({320:568,390:844,1280:800})[width]});
      await page.setContent('<style>body{margin:0;display:flex;gap:12px;background:#32383e}section{font:700 14px system-ui;letter-spacing:.1em;color:#eee;text-align:center;line-height:36px;background:#11171b}img{display:block}</style>'+
        images.map((data,i)=>'<section>'+(i?'BATTLE':'ROUND')+'<img src="data:image/png;base64,'+data+'"></section>').join(''));
      await page.locator('body').screenshot({path:dir+id+'-pair.png'});
    }
  }
} finally {
  await browser.close();
}
