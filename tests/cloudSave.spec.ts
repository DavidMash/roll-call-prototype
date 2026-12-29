import { gunzipSync } from 'node:zlib';
import { expect, test, type BrowserContext, type Page, type Route } from '@playwright/test';
import { liveMerchantFixture } from '../src/dev/merchant/liveFixture';
import { partialQuestRewardFixture } from '../src/dev/characters/questFixtures';
import { enterRun, readRunState, seedRunSession } from './uiHelpers';

interface MockCloudSave { revision: number; runId: string; snapshot: unknown; updatedAt: number }

test('a second device resumes partial Quest rewards without repeating the settlement', async ({ browser }) => {
  const cloud: { save: MockCloudSave | null } = { save: null };
  const first = await browser.newContext(), second = await browser.newContext();
  try {
    await Promise.all([installAccountRoutes(first, cloud), installAccountRoutes(second, cloud)]);
    const source = await first.newPage();
    await source.goto('/@vite/client');
    const state = partialQuestRewardFixture().at(-1)!.state;
    await seedRunSession(source, state);
    await source.goto('/');
    await expect.poll(() => cloud.save?.revision).toBe(1);
    const restored = await second.newPage();
    await restored.goto('/');
    await expect.poll(async () => (await readRunState(restored))?.specialOffer).toEqual(state.specialOffer);
    await enterRun(restored);
    await expect(restored.getByRole('button', { name: 'TAKEN', exact: true })).toBeDisabled();
    await restored.getByRole('button',{name:'TAKE',exact:true}).first().click();
    await expect.poll(async () => (await readRunState(restored))?.phase).toBe('shop');
    const result = (await readRunState(restored))!;
    expect(result.gold).toBe(state.gold);
    expect(result.quests?.favor).toEqual(state.quests!.favor);
    expect(result.quests!.contracts[0].settlement).toEqual(state.quests!.contracts[0].settlement);
    expect(result.quests!.contracts[0].stage).toBe('completed');
    expect(result.actionJournal.filter(a => a.type === 'SETTLE_QUEST')).toHaveLength(1);
  } finally {
    await Promise.all([first.close(), second.close()]);
  }
});

test('a second device restores a purchased Merchant shelf and its spendable balance', async ({ browser }) => {
  const cloud: { save: MockCloudSave | null } = { save: null };
  const first = await browser.newContext(), second = await browser.newContext();
  try {
    await Promise.all([installAccountRoutes(first, cloud), installAccountRoutes(second, cloud)]);
    const source = await first.newPage();
    await source.goto('/@vite/client');
    const state = liveMerchantFixture(4,'partial');
    await seedRunSession(source,state);
    await source.goto('/');
    await expect.poll(() => cloud.save?.revision).toBe(1);
    const restored = await second.newPage();
    await restored.goto('/');
    await expect.poll(async () => (await readRunState(restored))?.merchant).toEqual(state.merchant);
    await enterRun(restored);
    await expect(restored.getByRole('button',{name:/ sold$/})).toBeDisabled();
    const next=(await readRunState(restored))!;
    expect(next.gold).toBe(state.gold);
    expect(next.itemInventory).toEqual(state.itemInventory);
    expect(next.quests?.favor).toEqual(state.quests?.favor);
  } finally { await Promise.all([first.close(),second.close()]); }
});

function installAccountRoutes(context: BrowserContext, state: { save: MockCloudSave | null }) {
  return Promise.all([
    context.route('**/api/account/session', route => route.fulfill({ contentType: 'application/json', body: JSON.stringify({
      configured: true, welcomeDismissed: true, user: { id: 'test-account', name: 'Test Player', email: 'player@example.test' },
    }) })),
    context.route('**/api/players/me', route => route.fulfill({ contentType: 'application/json', body: JSON.stringify({
      playerId: 'TESTPLAYER01', displayName: 'Player TEST01',
      avatar: { source: 'themed', themeKey: 'die-1', imageUrl: null }, earnedBadgeKeys: [],
      avatarOptions: { googleAvailable: false, googlePreviewUrl: null },
      achievements: [], pendingNotifications: [],
    }) })),
    context.route('**/api/saves/active', async (route: Route) => {
      if (route.request().method() === 'GET') {
        await route.fulfill({ contentType: 'application/json', body: JSON.stringify({ save: state.save }) });
        return;
      }
      const request = route.request();
      const body = (request.headers()['content-encoding'] === 'gzip'
        ? JSON.parse(gunzipSync(request.postDataBuffer()!).toString('utf8')) : request.postDataJSON()) as { expectedRevision: number; expectedRunId: string | null;
        runId: string; snapshot: unknown };
      if ((state.save?.revision ?? 0) !== body.expectedRevision || (state.save?.runId ?? null) !== body.expectedRunId) {
        await route.fulfill({ status: 409, contentType: 'application/json',
          body: JSON.stringify({ error: 'revision_conflict', save: state.save }) });
        return;
      }
      state.save = { revision: body.expectedRevision + 1, runId: body.runId,
        snapshot: body.snapshot, updatedAt: Date.now() };
      await route.fulfill({ contentType: 'application/json', body: JSON.stringify({ save: state.save }) });
    }),
  ]);
}

async function expectCloudStatus(page: Page, status: string) {
  const button = page.getByRole('button', { name: 'Player TEST01 account' });
  await expect(button).toBeVisible();
  await button.hover();
  await expect(page.getByRole('tooltip')).toContainText(status);
}

test('guest mid-round save uploads on account arrival and resumes deterministically in a fresh browser', async ({ browser }) => {
  const cloud: { save: MockCloudSave | null } = { save: null };
  const sourceContext = await browser.newContext();
  const destinationContext = await browser.newContext();
  await installAccountRoutes(sourceContext, cloud);
  await installAccountRoutes(destinationContext, cloud);
  try {
    const source = await sourceContext.newPage();
    await source.goto('/@vite/client');
    const expected = await source.evaluate(async () => {
      // @ts-expect-error Vite serves these browser-only module paths.
      const { IndexedDbRunRepository } = await import('/src/game/runRepository.ts');
      // @ts-expect-error Vite serves these browser-only module paths.
      const { dispatch, newRun } = await import('/src/game/engine.ts');
      const repository = new IndexedDbRunRepository();
      const initial = newRun('account-mid-round');
      await repository.commit('normal', initial.session, [initial.ledgerChunk]);
      const committed = dispatch(initial.state, { type: 'MANUAL_REROLL', dieIds: [0, 1] });
      await repository.commit('normal', committed.session, [committed.ledgerChunk]);
      const next = dispatch(committed.state, { type: 'MANUAL_REROLL', dieIds: [2] }).state;
      return { faces: next.dice.map((die: { value: number }) => die.value), rngState: next.rngState };
    });
    await source.goto('/');
    await expect.poll(() => cloud.save?.revision ?? 0).toBe(1);
    await expectCloudStatus(source, 'Saved to cloud');

    const destination = await destinationContext.newPage();
    await destination.goto('/');
    await expectCloudStatus(destination, 'Saved to cloud');
    const readRestored = () => destination.evaluate(async () => {
      // @ts-expect-error Vite serves these browser-only module paths.
      const { IndexedDbRunRepository } = await import('/src/game/runRepository.ts');
      // @ts-expect-error Vite serves these browser-only module paths.
      const { dispatch } = await import('/src/game/engine.ts');
      const state = (await new IndexedDbRunRepository().load('normal'))?.session.state;
      if (!state) return null;
      const next = dispatch(state, { type: 'MANUAL_REROLL', dieIds: [2] }).state;
      return { seed: state.seed, faces: next.dice.map((die: { value: number }) => die.value), rngState: next.rngState };
    });
    await expect.poll(readRestored).not.toBeNull();
    const restored = await readRestored();
    expect(restored).toEqual({ seed: 'account-mid-round', ...expected });
  } finally {
    await sourceContext.close();
    await destinationContext.close();
  }
});

test('pending Special Offer crosses the mocked account boundary and applies once', async ({ browser }) => {
  const cloud: { save: MockCloudSave | null } = { save: null };
  const sourceContext = await browser.newContext();
  const destinationContext = await browser.newContext();
  await installAccountRoutes(sourceContext, cloud);
  await installAccountRoutes(destinationContext, cloud);
  try {
    const source = await sourceContext.newPage();
    await source.goto('/@vite/client');
    await source.evaluate(async () => {
      // @ts-expect-error Vite serves these browser-only module paths.
      const { IndexedDbRunRepository } = await import('/src/game/runRepository.ts');
      // @ts-expect-error Vite serves these browser-only module paths.
      const { newRun } = await import('/src/game/engine.ts');
      const repository = new IndexedDbRunRepository();
      const initial = newRun('account-pending-offer', { next: () => .25 });
      initial.state.round = 3; initial.state.phase = 'specialOffer'; initial.state.shop = null;
      initial.state.roundSummary = null; initial.state.flameSelection = null;
      initial.state.specialOffer = { offers: [{ id: 901, type: 'carePackage' }], acquired: false };
      await repository.commit('normal', initial.session, [initial.ledgerChunk]);
    });
    await source.goto('/');
    await expect.poll(() => cloud.save?.revision ?? 0).toBe(1);

    const destination = await destinationContext.newPage();
    await destination.goto('/');
    const readResult = () => destination.evaluate(async () => {
      // @ts-expect-error Vite serves these browser-only module paths.
      const { IndexedDbRunRepository } = await import('/src/game/runRepository.ts');
      // @ts-expect-error Vite serves these browser-only module paths.
      const { dispatch } = await import('/src/game/engine.ts');
      const state = (await new IndexedDbRunRepository().load('normal'))?.session.state;
      if (!state?.specialOffer) return null;
      const accepted = dispatch(state, { type: 'CHOOSE_SPECIAL_OFFER', offerId: 901 }).state;
      return { offers: state.specialOffer.offers, rerolls: accepted.specialOfferEffects.carePackageRerolls,
        actions: accepted.actionJournal.filter((action: { type: string }) => action.type === 'CHOOSE_SPECIAL_OFFER').length };
    });
    await expect.poll(readResult).not.toBeNull();
    const result = await readResult();
    expect(result).toEqual({ offers: [{ id: 901, type: 'carePackage' }], rerolls: 3, actions: 1 });
  } finally {
    await sourceContext.close();
    await destinationContext.close();
  }
});
test('transformed Free Play follows its resolved cloud owner across devices',async({browser})=>{
 const cloud:{save:MockCloudSave|null}={save:null};
 for(const source of [true,false]){
 const c=await browser.newContext();
 try{
 await installAccountRoutes(c,cloud);
 const p=await c.newPage();
 if(source){
 await p.goto('/@vite/client');
 const s=liveMerchantFixture(4,'partial');
 s.engulfmentLevel=2;
 s.infernoMultiplier=625n;
 await seedRunSession(p,s);
 }
 await p.goto('/');
 await expect.poll(()=>cloud.save?.revision).toBe(1);
 await expect(p.locator('header[data-hue]')).toHaveAttribute('data-hue','blue',{timeout:8000});
 await p.getByRole('button',{name:'PLAY SCENARIOS'}).click({timeout:4000});
 await p.getByRole('button',{name:'BACK HOME'}).click({timeout:4000});
 await expect(p.locator('header[data-hue]')).toHaveAttribute('data-hue','blue');
 await c.route('**/api/account/session',r=>r.abort());
 await p.reload();
 await expect(p.locator('header[data-hue]')).toHaveAttribute('data-hue','orange');
 }finally{await c.close()}
 }
})
