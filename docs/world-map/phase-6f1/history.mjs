import { execFileSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';

export async function historical(page, dir) {
  const read = (file) => execFileSync('git', ['show', '35ca721:src/' + file], { encoding: 'utf8' });
  const component = read('components/RunMapTransition.tsx')
    .replaceAll("from '../game/", "from '/src/game/")
    .replaceAll("from './", "from '/src/components/");
  writeFileSync(
    dir + '/history.tsx',
    component +
      `
 import { MantineProvider } from '@mantine/core';
 import {createRoot} from 'react-dom/client';
 export function show(){
 const plan={kingdom:'militant',treasury:'mint',boss:'snakeEyes',miniBoss:'juggler'};
 const event={round:10,toNode:'round:10',fromNode:'shop:before-round:10',board:{chapterPlans:{2:plan},bossSchedule:{9:'juggler',12:'snakeEyes'},rulesRevision:19}};
 const container=document.createElement('div');
 document.body.replaceChildren(container);
 container.style.height='500px';
 createRoot(container).render(<MantineProvider forceColorScheme="dark"><RunMapTransition seed="roll-1ulvv9w-1gxjgop" event={event} onContinue={()=>{}}/></MantineProvider>);
 }`,
  );
  await page.setViewportSize({ width: 900, height: 500 });
  await page.goto('http://127.0.0.1:5174/map-lab');
  await page.waitForSelector('.atlas');
  await page.addStyleTag({ content: read('styles.css') });
  await page.evaluate(async () => {
    const { show } = await import('/artifacts/phase-6f1/history.tsx');
    show();
  });
  await page.waitForSelector('.run-map-track', { timeout: 3000 });
  await page.waitForTimeout(1050);
  await page.screenshot({ path: dir + '/legacy.png' });
}
