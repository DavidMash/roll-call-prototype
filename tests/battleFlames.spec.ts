import { test, expect, type Page } from '@playwright/test';
test.use({video:process.env.RECORD_BATTLE_FLAMES ? 'on' : 'off',viewport:{width:320,height:568}});
function viewport(width:number,height:number) {
  test.use({viewport:{width,height}});
}

const ready = '.duel[data-turn=human][aria-busy=false]';
async function select(p:Page, hand='sixes') {
  await p.locator(ready+' .human [data-testid=scorecard-row-'+hand+']').click();
}
async function open(p:Page, finish:string) {
  await p.goto('/battle-preview?clean&preset=Alternating&build=basic&finish='+finish);
  await p.waitForSelector(ready);
}
const play = (p:Page) => p.locator('.human .go').click();
const meter = (p:Page) => p.getByRole('meter',{name:'End Zone position'});

test.describe('Mobile wagers',()=>{
viewport(390,844);
for(const [kind,zone,hint] of [
  ['allin',72,'ALL IN SUCCEEDS'], ['allin',73,'ALL IN FAILS'], ['uncertain',150,'EXTRAS MAY HELP']
] as const) test('All In '+kind+' '+zone, async ({page:p})=>{
  await open(p,kind+'&humanAP=2&zone='+zone);
  const arm=p.getByTestId('battle-all-in');
  await expect(arm).toContainText((kind==='uncertain'?145:zone)+' NEEDED');
  await arm.click();
  await expect(arm).toHaveAttribute('aria-pressed','true');
  await select(p,kind==='uncertain'?'chance':'sixes');
  await expect(p.locator('.projection-hint')).toContainText(hint);
  await play(p);
  if(zone===73) await expect(p.locator('.projection-hint')).toContainText('−72 SCORE',{timeout:12000});
  if(kind==='uncertain') {
    // The final Free Play makes the target. No human Hand remains on these faces.
    await expect(p.locator('.duel[data-turn=opponent][aria-busy=false] .duel-status'))
      .toContainText('THEIR LAST STAND',{timeout:15000});
  } else await p.waitForSelector(ready+'[data-sequence="2"]');
  await expect(arm).toBeDisabled();
  await expect(meter(p)).toHaveAttribute('aria-valuenow',zone===73?'50':'100');
});
});
test.describe('Desktop',()=>{
viewport(1280,800);
test('Grace scores through Last Stand', async ({page:p})=>{
  await open(p,'grace&steps=chance');
  await select(p);
  await expect(p.locator('.pressure-projection')).toHaveAttribute('data-difference','-70');
  await play(p);
  await p.waitForSelector(ready+'[data-sequence="2"]');
  await expect(meter(p)).toHaveAttribute('aria-valuenow','15');
});
});
test.describe('Touch',()=>{
viewport(430,932);
test.use({hasTouch:true});
test('a Last Stand counterattack meets All In exactly',async ({page:p})=>{
  await open(p,'lastbet&zone=36&rivalScore=30&steps=chance');
  await p.getByTestId('battle-all-in').tap();
  await select(p);
  await expect(p.locator('.projection-hint')).toContainText('ALL IN SUCCEEDS');
  await play(p);
  await p.waitForSelector(ready+'[data-sequence="3"]');
  await expect(meter(p)).toHaveAttribute('aria-valuenow','100');
});
});
test.describe('Recovery',()=>{
viewport(360,800);
test('Double or Nothing warns, accepts and redeems in Last Stand', async ({page:p})=>{
  await open(p,'danger&steps=chance');
  await select(p);await play(p);
  await expect(p.getByRole('alert')).toContainText('facing Knockout',{timeout:12000});
  await p.getByRole('button',{name:'Accept wager'}).click();
  await select(p);
  await expect(p.locator('.pressure-projection')).toHaveAttribute('data-difference','-46');
  await play(p);
  await p.waitForSelector('.duel[data-sequence="4"][aria-busy=false]');
});
test('a wager cannot surrender the only recovery on the final AP',async ({page:p})=>{
  await open(p,'danger&rivalScore=100&steps=chance,sixes&speed=Instant');
  await p.getByRole('button',{name:'Keep Score'}).click();
  await select(p,'ones');
  await play(p);
  await expect(p.getByRole('button',{name:'Accept wager'})).toBeDisabled();
  await expect(p.getByRole('alert')).toContainText('immediate defeat');
  await p.getByRole('button',{name:'Keep Score'}).click();
  await expect(p.getByRole('dialog')).toBeHidden();
});
});
test('restores pending offer at zero AP and keeps Score by keyboard',async ({page:p})=>{
  await p.setViewportSize({width:320,height:568});
  await p.emulateMedia({reducedMotion:'reduce'});
  await open(p,'wager&speed=Instant');
  await select(p);await play(p);
  const keep=p.getByRole('button',{name:'Keep Score'});
  await expect(keep).toBeVisible();
  await p.reload();
  await keep.press('Enter');
  await expect(keep).toBeHidden();
  await expect(p.locator('.duel')).toHaveAttribute('data-sequence','2');
});
