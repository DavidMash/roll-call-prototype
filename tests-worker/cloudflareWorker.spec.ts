import { kingdomFixture } from '../src/dev/kingdoms/fixtures';
import { hexerChapterStart } from '../src/dev/characters/hexerChapterFixtures';
import { hunterScenario, hunterPlay } from '../src/dev/characters/hunterFixtures';
import { itemSaleStart } from '../src/dev/characters/itemSaleFixtures';
import { itemRewardScope } from '../src/game/itemRewards';
import { questCommand } from '../src/game/quests';
import { collectorScenario } from '../src/dev/characters/collectorFixtures';
import { caravanScenario } from '../src/dev/characters/caravanFixtures';
import { cargoFixture } from '../src/dev/characters/cargoFixtures';
import { partialQuestRewardFixture } from '../src/dev/characters/questFixtures';
import { rulesRevision, LEGACY_RULESET, REWIND_RULESET, CURRENT_RULESET, type SnapshotRuleset } from '../src/game/rulesRevision';
import { expect, test, type APIRequestContext, type BrowserContext } from '@playwright/test';
import { availableShopStages, dispatch, newRun } from '../src/game/engine';
import { Resolver } from '../src/game/effects';
import { activeEncounterDice, unavailableEncounterHands } from '../src/game/bosses';
import { handOptions } from '../src/game/hands';
import { handScore } from '../src/game/scoring';
import { chunkForResolution, ledgerForState, sessionForState } from '../src/game/ledger';
import {
  MemoryRunRepository, RUN_DATABASE_NAME, RUN_DATABASE_VERSION, type PortableRunSnapshot,
} from '../src/game/runRepository';
import { MAX_CLOUD_SAVE_REQUEST_BYTES, MAX_CLOUD_SAVE_SNAPSHOT_BYTES } from '../server/accountApi';
import { SCENARIO_PROGRESS_STORAGE_KEY, SCENARIO_PROGRESS_VERSION } from '../src/game/scenarioProgress';
import { scenarioAccountProgressKey } from '../src/cloud/scenarioProgressSync';
import { decodePortableJson, encodePortableJson } from '../src/game/portableJson';
import { SCENARIOS } from '../src/game/scenarios';
import type { Action, GameState } from '../src/game/types';
import { browserDailyRunApi } from '../src/cloud/cloudApi';
import { MAX_SAVE_UPDATE_BYTES } from '../src/cloud/saveTransfer';
import { runRecordsFromSnapshot } from '../src/game/playerRecords';
import { rosterDice, syncActiveDiceProjection } from '../src/game/inventory';
import { createDieEffect, effectOf, resetDieRoundState } from '../src/game/specialDice';

const utf8Bytes = (value: string) => Buffer.byteLength(value, 'utf8');

test('resumes an interrupted oversized Daily upload and ranks its incremental update', async ({ browser, request }) => {
  test.setTimeout(240_000);
  const sample = (stage: string) => {
    const { heapUsed, external, rss } = process.memoryUsage();
    console.log('Daily memory MiB', stage, ...[heapUsed, external, rss].map(n => Math.round(n / 2 ** 20)));
  };
  await reset(request);
  const now = Date.parse('2026-12-08T17:00:00Z');
  await request.post('/__local-test/daily-clock', { data: { now } });
  const context = await browser.newContext();
  const nativeFetch = globalThis.fetch;
  try {
    await login(context, 'alice');
    const cookie = (await context.cookies()).map(item => item.name + '=' + item.value).join('; ');
    let parts = 0, interrupted = false, loseAcknowledgement = false, gzipBytes = 0;
    let lastBody: Record<string, unknown> = {};
    globalThis.fetch = async (path, init) => {
      const headers = new Headers(init?.headers);
      headers.set('cookie', cookie);
      if (String(path).includes('/parts/')) {
        if (++parts === 3 && !interrupted) { interrupted = true; throw new Error('interrupted part'); }
        if (headers.get('content-encoding') === 'gzip') gzipBytes += (init?.body as Blob).size;
      } else if (String(path).endsWith('/daily/save')) {
        const payload = new Response(init?.body as BodyInit);
        lastBody = headers.get('content-encoding') === 'gzip'
          ? await new Response(payload.body!.pipeThrough(new DecompressionStream('gzip'))).json() : await payload.json();
      }
      const response = await nativeFetch(new URL(String(path), 'http://127.0.0.1:8787'), { ...init, headers });
      if (String(path).endsWith('/daily/save') && loseAcknowledgement && response.ok) {
        loseAcknowledgement = false; await response.arrayBuffer(); throw new Error('lost acknowledgement');
      }
      return response;
    };
    const activation = await browserDailyRunApi.getStatus('alice');
    await request.post('/__local-test/daily-clock', { data: { now: activation.challenge.cutoffAt + 1 } });
    const status = await browserDailyRunApi.start('alice');
    const repository = new MemoryRunRepository();
    expect(activation.challenge.ruleset).toBe(LEGACY_RULESET);
    // This deliberately fabricated, oversized transport fixture predates ranked campaign replay.
    expect(status.challenge.ruleset).toBe(REWIND_RULESET);
    let result = newRun(status.challenge.seed, undefined, { rulesRevision: rulesRevision(status.challenge.ruleset) });
    // Sustain an effect-heavy round so the genuine event stream exceeds the legacy cap quickly.
    result.state.target = 10n ** 40n;
    result.state.manualRerollsRemaining = 1000;
    const dice = rosterDice(result.state).slice(0, 2);
    for (const die of dice) {
      die.effects = (['jumpingBean', 'bonus', 'golden', 'workout'] as const)
        .map(type => createDieEffect(die.id, type, 3));
      die.faces.forEach(face => { face.rank = 1; });
      effectOf(die, 'jumpingBean')!.persistent.jumpingBeanNumber = 1;
    }
    syncActiveDiceProjection(result.state);
    const action: Action = { type: 'MANUAL_REROLL', dieIds: dice.map(die => die.id) };
    await repository.commit('daily', result.session, [result.ledgerChunk]);
    for (let index = 0; index < 35; index++) {
      result.state.dieRoundState = resetDieRoundState(rosterDice(result.state));
      result = dispatch(result.state, action);
      expect(result.error).toBeUndefined();
      await repository.commit('daily', result.session, [result.ledgerChunk]);
    }
    sample('generated');
    // Release the restoration repository, interrupted write, remote and delta snapshots
    // before building the long history. Keep only the acknowledged base.
    const { rawBytes, initialGzipBytes, incrementalRequest, base } = await (async () => {
      const snapshot = (await repository.exportSnapshot('daily'))!;
      const rawBytes = utf8Bytes(JSON.stringify(snapshot));
      expect(rawBytes).toBeGreaterThan(MAX_CLOUD_SAVE_SNAPSHOT_BYTES);
      const input = { ...saveBody(snapshot, crypto.randomUUID()), accountId: 'alice', attemptId: status.attempt!.id };
      await expect(browserDailyRunApi.putSave(input)).rejects.toThrow('interrupted part');
      const partial = await browserDailyRunApi.getStatus('alice');
      expect(partial.attempt?.save).toBeNull();
      expect(partial.placement).toBeNull();
      const saved = await browserDailyRunApi.putSave(input);
      expect(gzipBytes).toBeGreaterThan(0);
      const initialGzipBytes = gzipBytes;
      expect(saved.revision).toBe(1);
      sample('first upload');
      const restored = new MemoryRunRepository();
      const remote = (await browserDailyRunApi.getStatus('alice')).attempt!.save!;
      await restored.importSnapshot(remote.snapshot, { replaceExisting: false });
      const next = dispatch(result.state, action);
      const restoredNext = dispatch((await restored.load('daily'))!.session.state, action);
      expect(restoredNext.ledgerChunk).toEqual(next.ledgerChunk);
      expect(restoredNext.state.rngState).toBe(next.state.rngState);
      await repository.commit('daily', next.session, [next.ledgerChunk]);
      const updated = (await repository.exportSnapshot('daily'))!;
      const delta = { ...saveBody(updated, crypto.randomUUID(), saved.revision, saved.runId),
        accountId: 'alice', attemptId: input.attemptId, base: saved };
      loseAcknowledgement = true;
      await expect(browserDailyRunApi.putSave(delta)).rejects.toThrow('lost acknowledgement');
      expect((await browserDailyRunApi.putSave(delta)).revision).toBe(2);
      expect(lastBody.baseChunks).toBe(snapshot.chunks.length);
      const ranked = await browserDailyRunApi.getStatus('alice');
      const expected = runRecordsFromSnapshot(updated);
      expect(ranked.placement).toMatchObject({ rank: 1, score: expected.highestScore, furthestRoundReached: expected.furthestRoundReached });
      expect(ranked.attempt?.save?.snapshot).toEqual(updated);
      const incrementalRequest = utf8Bytes(JSON.stringify(lastBody));

      result = next;
      sample('verified delta');
      return { rawBytes, initialGzipBytes, incrementalRequest, base: ranked.attempt!.save! };
    })();
    let checkpoint = base;
    for (let batch = 0; batch < 3; batch++) {
      for (let index = 0; index < 20; index++) {
        result.state.dieRoundState = resetDieRoundState(rosterDice(result.state));
        result = dispatch(result.state, action);
        expect(result.error).toBeUndefined();
        await repository.commit('daily', result.session, [result.ledgerChunk]);
      }
      const longer = (await repository.exportSnapshot('daily'))!;
      checkpoint = await browserDailyRunApi.putSave({ ...saveBody(longer, crypto.randomUUID(), checkpoint.revision, checkpoint.runId),
        accountId: 'alice', attemptId: status.attempt!.id, base: checkpoint });
      sample('batch ' + batch);
    }
    const final = await browserDailyRunApi.getStatus('alice');
    sample('final download');
    const finalBytes = utf8Bytes(JSON.stringify(final.attempt!.save!.snapshot));
    expect(finalBytes).toBeGreaterThan(MAX_SAVE_UPDATE_BYTES);
    // The same history is too large as a single initial write. Reject it locally
    // without replacing the incremental save or moving its leaderboard entry.
    await expect(browserDailyRunApi.putSave({ ...saveBody(checkpoint.snapshot, crypto.randomUUID()),
      accountId: 'alice', attemptId: status.attempt!.id }))
      .rejects.toMatchObject({ status: 413, code: 'save_too_large' });
    expect(final.placement?.score).toBe(runRecordsFromSnapshot(checkpoint.snapshot).highestScore);
    expect(final.attempt?.save?.snapshot.committedHistorySeq).toBe(result.state.nextHistorySeq);
    const refreshed = await browserDailyRunApi.getStatus('alice', undefined, final);
    expect(refreshed.attempt?.save).toBe(final.attempt?.save);
    expect(refreshed.placement).toEqual(final.placement);
    await request.post('/__local-test/daily-clock', { data: { now: status.challenge.cutoffAt + 1 } });
    expect(await (await request.post('/__local-test/finalize-dailies')).json()).toMatchObject({ finalized: 1, errors: 0 });
    const profile = await context.request.get('/api/players/me', { headers: { 'x-roll-call-account-id': 'alice' } });
    expect((await profile.json()).earnedBadgeKeys).toContain('daily-champion');
    console.log('Daily transfer bytes', { rawBytes, initialGzipBytes, incrementalRequest, finalBytes });
  } finally { globalThis.fetch = nativeFetch; await context.close(); }
});

function dailyBestAction(game: GameState): Action {
  if (game.boss?.type === 'warden' && game.boss.startingDieId === null) {
    const activeDieIds = game.boss.activeDieIds;
    return { type: 'UNLOCK_WARDEN_DIE', dieId: game.dice.find(die => die.owner === 'player'
      && !activeDieIds.includes(die.id))!.id };
  }
  const dice = activeEncounterDice(game);
  const choice = handOptions(dice, unavailableEncounterHands(game)).filter(option => !option.consumed)
    .flatMap(option => option.combinations.map(dieIds => ({ hand: option.id, dieIds,
      score: handScore(dice, option.id, dieIds, game.handLevels[option.id]).score })))
    .sort((left, right) => right.score > left.score ? 1 : right.score < left.score ? -1 : 0)[0];
  return choice ? { type: 'PLAY', hand: choice.hand, dieIds: choice.dieIds }
    : { type: 'MANUAL_REROLL', dieIds: [dice[0].id] };
}

function dailyAutomaticAction(game: GameState): Action | null {
  if (game.phase === 'round') return dailyBestAction(game);
  if (game.phase === 'roundSummary') return { type: 'CONTINUE_ROUND_SUMMARY' };
  if (game.phase === 'infernoMeter') return { type: 'CONTINUE_INFERNO_METER' };
  if (game.phase === 'inferno') return { type: 'CONTINUE_INFERNO_EVALUATION' };
  if (game.phase === 'shop') {
    if (!game.bust && game.shop?.encounterIntro && !game.shop.encounterIntro.acknowledged)
      return { type: 'CONTINUE_BOSS_INTRO' };
    if (game.shop?.stage === 'shop') return { type: 'SET_SHOP_STAGE', stage: 'train' };
    if (game.shop?.stage === 'train' && game.flameSlots.some(Boolean))
      return { type: 'SET_SHOP_STAGE', stage: 'flames' };
    if (game.shop?.exitUnlocked === false) return { type: 'UNLOCK_SHOP_EXIT' };
    if (game.bust) return { type: 'RETRY_ROUND' };
    return game.shop?.kind === 'post_boss' ? { type: 'NEXT_CHAPTER' } : { type: 'NEXT_ROUND' };
  }
  if (game.phase === 'specialOffer') {
    if (game.specialOffer!.acquired) return { type: 'CONTINUE_SPECIAL_OFFER' };
    const offer = game.specialOffer!.offers.find(item => item.type !== 'timeTravel') ?? game.specialOffer!.offers[0];
    return { type: 'CHOOSE_SPECIAL_OFFER', offerId: offer.id, scope: itemRewardScope(game.specialOffer!) };
  }
  if (game.phase === 'flameSelection') return game.flameSelection!.acquired
    ? { type: 'CONTINUE_FLAME_SELECTION' }
    : { type: 'CHOOSE_FLAME', offerId: game.flameSelection!.offers[0].id,
        ...(game.flameSlots.every(Boolean) ? { replaceSlot: 0 as const } : {}) };
  return null;
}

function dailyActionStream(seed: string, limit: number): Action[] {
  let state = newRun(seed).state;
  const actions: Action[] = [];
  while (actions.length < limit) {
    const action = dailyAutomaticAction(state);
    if (!action) break;
    const next = dispatch(state, action);
    if (next.error) throw new Error(next.error);
    actions.push(action);
    state = next.state;
  }
  return actions;
}

async function snapshot(seed: string, options?: { offer?: boolean; actions?: number; score?: bigint;
  round?: number; slot?: 'normal' | 'daily'; ruleset?: SnapshotRuleset; lost?: boolean }): Promise<PortableRunSnapshot> {
  const repository = new MemoryRunRepository();
  const initial = newRun(seed, { next: () => .25 }, { rulesRevision: rulesRevision(options?.ruleset ?? CURRENT_RULESET) });
  if (options?.score !== undefined) initial.state.score = options.score;
  if (options?.round !== undefined) {
    initial.state.round = options.round;
    initial.state.stats.roundReached = options.round;
  }
  if (options?.offer) {
    initial.state.round = 3;
    initial.state.phase = 'specialOffer';
    initial.state.shop = null;
    initial.state.roundSummary = null;
    initial.state.flameSelection = null;
    initial.state.specialOffer = { offers: [{ id: 901, type: 'carePackage' }], acquired: false };
  }
  if (options?.lost) initial.state.phase = 'lost';
  const chunks = [initial.ledgerChunk];
  let state = initial.state;
  if (options?.actions) {
    const historyStart = state.nextHistorySeq;
    const ledger = ledgerForState(state);
    const ledgerEventCount = ledger.events.length;
    new Resolver(state, { next: () => .25 }).openShop();
    // Entering the shop is normally part of the preceding committed transition.
    // This fixture starts there directly, so discard only those setup events.
    state.nextHistorySeq = historyStart;
    ledger.events.splice(ledgerEventCount);
    for (let index = 0; index < options.actions; index++) {
      const result = dispatch(state, { type: 'SET_SHOP_STAGE', stage: state.shop?.stage === 'shop' ? 'train' : 'shop' });
      if (result.error) throw new Error(result.error);
      state = result.state;
      chunks.push(result.ledgerChunk);
    }
  }
  const slot = options?.slot ?? 'normal';
  await repository.commit(slot, sessionForState(state), chunks);
  return (await repository.exportSnapshot(slot))!;
}

async function advanced(base: PortableRunSnapshot, dieId: number): Promise<PortableRunSnapshot> {
  const repository = new MemoryRunRepository();
  await repository.importSnapshot(base, { replaceExisting: false });
  const state = (await repository.load(base.slot))!.session.state;
  const result = dispatch(state, { type: 'MANUAL_REROLL', dieIds: [dieId] });
  if (result.error) throw new Error(result.error);
  await repository.commit(base.slot, result.session, [result.ledgerChunk]);
  return (await repository.exportSnapshot(base.slot))!;
}

async function dailySnapshots(challenge: { seed: string; ruleset: SnapshotRuleset }, score: bigint, round: number) {
  const repository = new MemoryRunRepository();
  const initial = newRun(challenge.seed, { next: () => .25 }, { rulesRevision: rulesRevision(challenge.ruleset) });
  await repository.commit('daily', initial.session, [initial.ledgerChunk]);
  initial.state.score = score;
  initial.state.round = round;
  initial.state.stats.roundReached = round;
  await repository.commit('daily', sessionForState(initial.state), []);
  const active = (await repository.exportSnapshot('daily'))!;
  initial.state.phase = 'lost';
  await repository.commit('daily', sessionForState(initial.state), []);
  return { active, finished: (await repository.exportSnapshot('daily'))! };
}

async function localModeSnapshot(slot: 'scenario' | 'tutorial'): Promise<PortableRunSnapshot> {
  const repository = new MemoryRunRepository();
  const initial = slot === 'scenario'
    ? newRun(`worker-${slot}`, undefined, { scenario: SCENARIOS[0] })
    : newRun(`worker-${slot}`, undefined, { runMode: 'tutorial' });
  await repository.commit(slot, initial.session, [initial.ledgerChunk]);
  return (await repository.exportSnapshot(slot))!;
}

function sizedSnapshot(base: PortableRunSnapshot, targetBytes: number): PortableRunSnapshot {
  const value = structuredClone(base);
  value.session.scenario = '';
  const emptyBytes = utf8Bytes(JSON.stringify(value));
  value.session.scenario = 'é'.repeat(Math.floor((targetBytes - emptyBytes) / 2));
  while (utf8Bytes(JSON.stringify(value)) < targetBytes) value.session.scenario += 'a';
  while (utf8Bytes(JSON.stringify(value)) > targetBytes) value.session.scenario = value.session.scenario.slice(0, -1);
  return value;
}

async function reset(request: APIRequestContext) {
  const response = await request.post('/__local-test/reset');
  expect(response.ok(), await response.text()).toBe(true);
}

async function loginNewTester(context: BrowserContext, id: string, image?: string | null) {
  const response = await context.request.post('/__local-test/login', {
    data: { id, name: id === 'alice' ? 'Alice' : id === 'bob' ? 'Bob' : id === 'admin' ? 'Run Admin' : 'Offer Player',
      email: id === 'admin' ? 'admin@roll-call.local' : `${id}@example.test`, image },
  });
  expect(response.ok(), await response.text()).toBe(true);
  const setCookie = response.headers()['set-cookie'];
  expect(setCookie).toBeTruthy();
  const [nameValue] = setCookie.split(';');
  const separator = nameValue.indexOf('=');
  await context.addCookies([{ name: nameValue.slice(0, separator), value: nameValue.slice(separator + 1),
    url: 'http://127.0.0.1:8787' }]);
}

// Gameplay fixtures represent returning testers. Welcome tests exercise the real first visit.
async function login(context: BrowserContext, id: string, image?: string | null) {
  await loginNewTester(context, id, image);
  const response = await context.request.post('/api/account/welcome/dismiss', { headers: { 'x-roll-call-account-id': id } });
  expect(response.ok(), await response.text()).toBe(true);
}

function saveBody(value: PortableRunSnapshot, writeId: string, expectedRevision = 0,
  expectedRunId: string | null = null) {
  return { expectedRevision, expectedRunId, runId: value.runId, writeId, snapshot: value };
}

async function put(request: APIRequestContext, account: string, body: unknown) {
  return request.put('/api/saves/active', { headers: { 'x-roll-call-account-id': account }, data: body });
}

async function r2Keys(request: APIRequestContext): Promise<string[]> {
  const response = await request.post('/__local-test/r2-keys');
  expect(response.ok(), await response.text()).toBe(true);
  return (await response.json() as { keys: string[] }).keys.filter(key => key.startsWith('active/'));
}

async function archiveKeys(request: APIRequestContext): Promise<string[]> {
  const response = await request.post('/__local-test/r2-keys');
  expect(response.ok(), await response.text()).toBe(true);
  return (await response.json() as { keys: string[] }).keys.filter(key => key.startsWith('run-archives/'));
}

async function scenarioIds(context: BrowserContext, accountId: string): Promise<string[]> {
  const response = await context.request.get('/api/scenarios/completions', {
    headers: { 'x-roll-call-account-id': accountId },
  });
  expect(response.ok(), await response.text()).toBe(true);
  return ((await response.json() as { completions: Array<{ scenarioId: string }> }).completions)
    .map(completion => completion.scenarioId).sort();
}

test.describe.configure({ mode: 'serial' });

test('the sign-in gate and two-page welcome preserve runs and remember dismissal across devices', async ({ browser, request }) => {
  await reset(request);
  const first = await browser.newContext({ viewport: { width: 320, height: 568 } });
  const second = await browser.newContext();
  try {
    const page = await first.newPage();
    const google = page.getByRole('button', { name: 'Continue with Google' });
    const welcome = page.getByRole('dialog', { name: 'Welcome to the Roll Call playtest!' });
    let release!: () => void;
    const wait = new Promise<void>(resolve => { release = resolve; });
    await page.route('**/api/account/session', async route => { await wait; await route.fulfill({ status: 503, body: '' }); });
    await page.goto('/?seed=test-gate&speed=instant');
    await expect(page.getByText('Checking sign-in…')).toBeVisible();
    await expect(page.getByRole('button')).toHaveCount(0);
    release();
    await expect(page.getByRole('button', { name: 'Try again' })).toBeVisible();
    await page.route('**/api/account/session', route => route.fulfill({ json: { configured: false, user: null } }));
    await page.getByRole('button', { name: 'Try again' }).click();
    await expect(page.getByText('Sign-in is currently unavailable.')).toBeVisible();
    await expect(page.getByRole('button')).toHaveCount(1);
    await page.unroute('**/api/account/session');
    await page.getByRole('button', { name: 'Try again' }).click();
    await expect(google).toBeVisible();
    await page.route('**/api/auth/sign-in/social', async route => {
      expect(route.request().postDataJSON().provider).toBe('google');
      await route.fulfill({ status: 400, json: { code: 'SIGN_IN_FAILED', message: 'Sign-in test failure' } });
    });
    await google.click();
    await expect(page.getByRole('alert')).toContainText('Sign-in test failure');

    await loginNewTester(first, 'alice');
    const saved = await snapshot('welcome-run');
    expect((await put(first.request, 'alice', saveBody(saved, crypto.randomUUID()))).ok()).toBe(true);
    await page.goto('/');
    await expect(welcome).toContainText('Add a playtest note');
    await welcome.getByRole('button', { name: 'Next: Game modes' }).click();
    await expect(welcome).toContainText('Scenarios');
    const finish = welcome.getByRole('button', { name: 'Let’s play' });
    for (const width of [320, 390, 1024]) {
      await page.setViewportSize({ width, height: width === 320 ? 568 : 740 });
      await expect(finish).toBeInViewport({ ratio: 1 });
      expect(await welcome.evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
    }
    await welcome.getByRole('button', { name: 'Back' }).click();
    await expect(welcome).toContainText('Page 1 of 2');
    await page.reload();
    await expect(welcome).toContainText('Page 1 of 2');
    await page.route('**/api/account/welcome/dismiss', route => route.abort());
    await welcome.getByRole('button', { name: 'Next: Game modes' }).click();
    await finish.click();
    await expect(welcome).toHaveCount(0);
    await page.reload();
    await expect(page.getByRole('button', { name: /Continue Free Play/ })).toBeVisible();
    await expect(welcome).toHaveCount(0);
    const seen = async () => (await (await first.request.get('/api/account/session')).json()).welcomeDismissed;
    expect(await seen()).toBe(false);
    await page.unroute('**/api/account/welcome/dismiss');
    await page.evaluate(() => window.dispatchEvent(new Event('online')));
    await expect.poll(seen).toBe(true);
    await loginNewTester(second, 'alice');
    const other = await second.newPage();
    await other.goto('/');
    await other.getByRole('button', { name: /Continue Free Play/ }).click();
    await other.getByRole('button', { name: 'Alice account' }).click();
    await other.getByRole('button', { name: 'SIGN OUT' }).click();
    await expect(other.getByRole('button', { name: 'Continue with Google' })).toBeVisible();
    await expect(other.getByRole('button', { name: 'Open menu' })).toHaveCount(0);
    expect((await (await first.request.get('/api/saves/active', { headers: { 'x-roll-call-account-id': 'alice' } })).json()).save.runId)
      .toBe(saved.runId);
    await loginNewTester(first, 'bob');
    const remoteRun = await snapshot('other-cloud-run');
    expect((await put(first.request, 'bob', saveBody(remoteRun, crypto.randomUUID()))).ok()).toBe(true);
    await page.reload();
    await expect(welcome).toContainText('Page 1 of 2');
    await page.keyboard.press('Escape');
    const conflict = page.getByRole('dialog', { name: 'Choose a Free Play save' });
    await expect(conflict).toHaveCount(0);
    await page.getByRole('button', { name: 'Free Play, choose a save' }).click();
    await expect(conflict).toBeVisible();
    await conflict.getByRole('button', { name: 'Back to home' }).click();
    await page.getByRole('button', { name: 'PLAY SCENARIOS', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'SCENARIOS', exact: true })).toBeVisible();
    await page.getByRole('button', { name: 'BACK HOME', exact: true }).click();
    await page.getByRole('button', { name: 'Free Play, choose a save' }).click();
    await conflict.getByRole('button', { name: 'Continue with cloud save' }).click();
    await expect(conflict).toHaveCount(0);
    await expect.poll(seen).toBe(true);
  } finally { await first.close(); await second.close(); }
});

async function storedActionId(page: import('@playwright/test').Page, slot: PortableRunSnapshot['slot']) {
  return page.evaluate(async ({ dbName, slot }) => {
    const db = await new Promise<IDBDatabase>(resolve => {
      const opening = indexedDB.open(dbName); opening.onsuccess = () => resolve(opening.result);
    });
    return new Promise<number | null>(resolve => {
      const read = db.transaction('sessions').objectStore('sessions').get(slot);
      read.onsuccess = () => { db.close(); resolve(read.result?.committedActionId ?? null); };
    });
  }, { dbName: RUN_DATABASE_NAME, slot });
}

test('older devices silently resume newer Free Play and Daily moves', async ({ browser, request }) => {
  await reset(request);
  const first = await browser.newContext(), second = await browser.newContext();
  const headers = { 'x-roll-call-account-id': 'alice' };
  try {
    await login(first, 'alice'); await login(second, 'alice');
    const base = await snapshot('continue-history');
    expect((await put(first.request, 'alice', saveBody(base, crypto.randomUUID()))).ok()).toBe(true);
    const status = await (await first.request.post('/api/daily/attempt', { headers })).json();
    const daily = await snapshot(status.challenge.seed, { ruleset: status.challenge.ruleset, slot: 'daily' });
    const dailyWrite = (snap: PortableRunSnapshot, revision: number) =>
      first.request.put('/api/daily/save', { headers, data: { attemptId: status.attempt.id,
        ...saveBody(snap, crypto.randomUUID(), revision, revision ? snap.runId : null) } });
    expect((await dailyWrite(daily, 0)).ok()).toBe(true);

    const b = await second.newPage();
    await b.goto('/?speed=instant');
    await expect(b.getByRole('button', { name: /Continue Free Play/ })).toBeVisible();
    await expect(b.getByTestId('daily-run-status')).toHaveText('RESUME');
    const newerFree = await advanced(base, 0), newerDaily = await advanced(daily, 1);
    expect((await put(first.request, 'alice', saveBody(newerFree, crypto.randomUUID(), 1, base.runId))).ok()).toBe(true);
    expect((await dailyWrite(newerDaily, 1)).ok()).toBe(true);
    await b.getByRole('button', { name: /Continue Free Play/ }).click();
    await expect(b.getByTestId('dice-dock')).toBeVisible();
    expect(await storedActionId(b, 'normal')).toBe(newerFree.committedActionId);
    await b.goto('/');
    await b.getByTestId('daily-run-card').click();
    await b.getByTestId('daily-run-action').click();
    await expect(b.getByTestId('dice-dock')).toBeVisible();
    expect(await storedActionId(b, 'daily')).toBe(newerDaily.committedActionId);
  } finally { await first.close(); await second.close(); }
});

test('resumes the named Scenario on another device independently of Free Play', async ({ browser, request }) => {
  await reset(request);
  const first = await browser.newContext(), second = await browser.newContext();
  try {
    await login(first, 'alice'); await login(second, 'alice');
    const freePlay = await snapshot('scenario-isolation');
    expect((await put(first.request, 'alice', saveBody(freePlay, crypto.randomUUID()))).ok()).toBe(true);
    const headers = { 'x-roll-call-account-id': 'alice' };
    const scenarioSave = async () => (await (await first.request.get('/api/saves/scenario', { headers })).json()).save;
    const a = await first.newPage();
    await a.goto('/?speed=instant');
    await a.getByRole('button', { name: 'PLAY SCENARIOS', exact: true }).click();
    await a.getByRole('button', { name: 'View Extra Die! Scenario' }).click();
    await a.getByRole('button', { name: 'Start Extra Die!' }).click();
    await expect.poll(async () => (await scenarioSave())?.revision).toBe(1);
    const b = await second.newPage();
    await b.goto('/?speed=instant');
    await b.getByRole('button', { name: 'PLAY SCENARIOS', exact: true }).click();
    await expect(b.locator('.scenario-resume-card')).toContainText('Extra Die!');
    await b.locator('.scenario-resume-card').getByRole('button', { name: 'CONTINUE' }).click();
    await expect(b.getByTestId('stat-round')).toHaveAttribute('aria-label', 'Scenario Round 1');
    const original = await scenarioSave();
    const next = await advanced(original.snapshot, 0);
    expect((await first.request.put('/api/saves/scenario', { headers,
      data: saveBody(next, crypto.randomUUID(), original.revision, original.runId) })).ok()).toBe(true);
    await b.reload();
    await b.getByRole('button', { name: 'PLAY SCENARIOS', exact: true }).click();
    await expect(b.locator('.scenario-resume-card')).toContainText('Extra Die!');
    await expect.poll(() => storedActionId(b, 'scenario')).toBe(next.committedActionId);
    const repo = new MemoryRunRepository();
    const other = newRun('another-scenario', undefined, { scenario: SCENARIOS.find(def => def.name !== 'Extra Die!')! });
    await repo.commit('scenario', other.session, [other.ledgerChunk]);
    const otherSave = (await repo.exportSnapshot('scenario'))!;
    const previous = await scenarioSave();
    expect((await first.request.put('/api/saves/scenario', { headers,
      data: saveBody(otherSave, crypto.randomUUID(), previous.revision, previous.runId) })).ok()).toBe(true);
    await b.reload();
    await b.getByRole('button', { name: /Play Scenarios, choose a save/i }).click();
    await expect(b.getByTestId('save-choice-local')).toContainText('Scenario · Extra Die!');
    await expect(b.getByTestId('save-choice-cloud')).toContainText(other.state.scenario!.name);
    await b.getByRole('button', { name: 'Continue with this device save' }).click();
    await expect(b.locator('.scenario-resume-card')).toContainText('Extra Die!');
    expect((await scenarioSave()).runId).toBe(original.runId);
    expect((await (await first.request.get('/api/saves/active', { headers })).json()).save.runId).toBe(freePlay.runId);
  } finally { await first.close(); await second.close(); }
});

test('game preferences follow the account to a fresh device and menu shortcuts work on mobile', async ({ browser, request }) => {
  await reset(request);
  const desktop = await browser.newContext();
  const mobile = await browser.newContext({ viewport: { width: 320, height: 568 }, hasTouch: true });
  try {
    await login(desktop, 'alice');
    const created = await put(desktop.request, 'alice', saveBody(await snapshot('preferences-menu'), crypto.randomUUID()));
    expect(created.ok(), await created.text()).toBe(true);
    const openMenu = async (device: BrowserContext) => {
      const page = await device.newPage();
      await page.goto('/');
      await page.getByRole('button', { name: /Continue Free Play, Chapter 1 Round 1/i }).click();
      await page.getByRole('button', { name: 'Open menu' }).click();
      return { page, menu: page.getByRole('dialog', { name: 'Menu' }) };
    };
    const first = await openMenu(desktop);
    for (const label of ['INSTANT', 'CLASSIC', 'NUMERALS'])
      await first.menu.getByText(label, { exact: true }).click();
    const read = async () => (await (await desktop.request.get('/api/account/preferences', {
      headers: { 'x-roll-call-account-id': 'alice' } })).json()).preferences;
    const expected = { speed: 'instant', diceRenderer: 'classic', diceDisplay: 'numerals' };
    await expect.poll(read).toEqual(expected);

    await login(mobile, 'alice');
    const { page, menu } = await openMenu(mobile);
    for (const name of ['INSTANT', 'CLASSIC', 'NUMERALS'])
      await expect(menu.getByRole('radio', { name, exact: true })).toBeChecked();
    const note = menu.getByRole('button', { name: 'Add a playtest note' });
    const info = menu.getByRole('button', { name: 'Run Info' });
    const help = menu.getByRole('button', { name: 'How to Play' });
    const [noteBox, speedBox, infoBox, helpBox] = await Promise.all(
      [note, menu.getByLabel('Playback speed'), info, help].map(element => element.boundingBox()));
    expect(noteBox!.y + noteBox!.height).toBeLessThanOrEqual(speedBox!.y);
    expect(infoBox!.x + infoBox!.width).toBeLessThanOrEqual(helpBox!.x);
    expect(infoBox!.y).toBe(helpBox!.y);
    expect(infoBox!.y + infoBox!.height).toBeLessThanOrEqual(568);
    await info.tap();
    await expect(page.getByRole('dialog', { name: 'Run Info' })).toBeVisible();
    await page.keyboard.press('Escape');
    await page.getByRole('button', { name: 'Open menu' }).tap();
    await help.tap();
    await expect(page.getByRole('dialog', { name: 'How to Play' })).toBeVisible();

    // A setting edited without a connection survives reload and reaches D1 once requests work again.
    await first.page.route('**/api/account/preferences', route => route.abort());
    await first.menu.getByText('INSTANT', { exact: true }).click();
    await first.page.reload();
    await first.page.unroute('**/api/account/preferences');
    await first.page.evaluate(() => window.dispatchEvent(new Event('online')));
    await expect.poll(read).toEqual({ ...expected, speed: 'instant' });
  } finally { await Promise.all([desktop.close(), mobile.close()]); }
});

test('D1 Tip progress unions seen keys and isolates the synced preference by account', async ({ browser, request }) => {
  await reset(request);
  const alice = await browser.newContext();
  const bob = await browser.newContext();
  try {
    await login(alice, 'alice');
    await login(bob, 'bob');
    const headers = { 'x-roll-call-account-id': 'alice' };
    const [first, second] = await Promise.all([
      alice.request.put('/api/tips/seen', { headers, data: { seen: ['welcome@1'] } }),
      alice.request.put('/api/tips/seen', { headers, data: { seen: ['round-goal@1'] } }),
    ]);
    expect(first.ok(), await first.text()).toBe(true);
    expect(second.ok(), await second.text()).toBe(true);
    const preference = await alice.request.put('/api/tips/preference', { headers, data: { enabled: false } });
    expect(preference.ok(), await preference.text()).toBe(true);
    expect((await (await alice.request.get('/api/tips', { headers })).json()).progress).toEqual({
      seen: ['round-goal@1', 'welcome@1'], enabled: false,
    });
    expect((await (await bob.request.get('/api/tips', {
      headers: { 'x-roll-call-account-id': 'bob' },
    })).json()).progress).toEqual({ seen: [], enabled: null });
  } finally {
    await alice.close(); await bob.close();
  }
});

test('fresh local account can start Free Play and acknowledge a lesson across tabs', async ({ browser, request }) => {
  await reset(request);
  const context = await browser.newContext();
  try {
    await loginNewTester(context, 'alice');
    const page = await context.newPage();
    await page.goto('/?speed=instant');
    const welcome = page.getByRole('dialog', { name: 'Welcome to the Roll Call playtest!' });
    await welcome.getByRole('button', { name: 'Next: Game modes' }).click();
    await welcome.getByRole('button', { name: 'Let’s play' }).click();
    await page.getByRole('button', { name: 'FREE PLAY', exact: true }).click();
    await page.getByTestId('run-action-row').getByRole('button', { name: 'Continue', exact: true }).click();
    const card = page.getByTestId('tip-card');
    await expect(card).toContainText('WELCOME TO ROLL CALL');
    const seen = async () => (await (await context.request.get('/api/tips', {
      headers: { 'x-roll-call-account-id': 'alice' } })).json()).progress.seen;
    expect(await seen()).toEqual([]);
    await page.getByRole('button', { name: 'Open menu' }).click();
    await page.getByRole('button', { name: 'Add a playtest note' }).click();
    const note = page.getByRole('dialog', { name: 'Add a playtest note' });
    await expect(note).toBeVisible();
    await expect(card).toBeHidden();
    await note.getByRole('button', { name: 'Cancel' }).click();
    await expect(card).toContainText('WELCOME TO ROLL CALL');
    expect(await seen()).toEqual([]);
    const second = await context.newPage();
    await second.goto('/?speed=instant');
    await second.getByRole('button', { name: /Continue Free Play/ }).click();
    const continueMap = second.getByTestId('run-map-transition');
    if (await continueMap.isVisible()) await second.getByTestId('run-action-row').getByRole('button', { name: 'Continue', exact: true }).click();
    await expect(second.getByTestId('tip-card')).toContainText('WELCOME TO ROLL CALL');
    await card.getByRole('button', { name: 'GOT IT' }).click();
    await expect.poll(seen).toContain('welcome@1');
    await expect(second.getByTestId('tip-card')).not.toContainText('WELCOME TO ROLL CALL');
  } finally { await context.close(); }
});

test('a fresh signed-in Daily Run uses the shared Tips sequence', async ({ browser, request }) => {
  await reset(request);
  const context = await browser.newContext();
  try {
    await login(context, 'alice');
    const page = await context.newPage();
    await page.goto('/?speed=instant');
    await page.getByTestId('daily-run-card').click();
    const start = page.getByTestId('daily-run-action');
    await expect(start).toBeEnabled();
    await start.click();
    await expect(page.getByTestId('chapter-splash')).toHaveCount(0, { timeout: 5_000 });
    const map = page.getByTestId('run-map-transition');
    await expect(map).toBeVisible();
    await page.getByTestId('run-action-row').getByRole('button', { name: 'Continue', exact: true }).click();
    await expect(page.getByTestId('tip-card')).toContainText('WELCOME TO ROLL CALL');
  } finally {
    await context.close();
  }
});

test('shows and serves the Dice Animation Tester only to administrators', async ({ browser, request }) => {
  await reset(request);
  const signedOut = await request.get('/dice-animation-tester', { maxRedirects: 0 });
  expect(signedOut.status()).toBe(302);
  expect(new URL(signedOut.headers().location).pathname).toBe('/');

  const regular = await browser.newContext();
  const admin = await browser.newContext();
  try {
    await login(regular, 'alice');
    const regularHome = await regular.newPage();
    await regularHome.setViewportSize({ width: 320, height: 740 });
    await regularHome.goto('/');
    await expect(regularHome.getByRole('heading', { name: 'Roll Call Inferno' })).toBeVisible();
    await expect(regularHome.getByText('HOW FAR WILL YOU GO?')).toBeVisible();
    await regularHome.waitForTimeout(2_050);
    const titleWidths = await regularHome.evaluate(() => {
      const roll = document.querySelector<HTMLElement>('.landing-title-roll')!.getBoundingClientRect();
      const call = document.querySelector<HTMLElement>('.landing-title-call')!.getBoundingClientRect();
      const inferno = document.querySelector<HTMLElement>('[data-testid="landing-inferno-title"]')!.getBoundingClientRect();
      return {
        rollCall: document.querySelector<HTMLElement>('[data-testid="landing-roll-call-title"]')!.getBoundingClientRect().width,
        inferno: inferno.width,
        rollBottom: roll.bottom,
        callTop: call.top,
        callBottom: call.bottom,
        infernoTop: inferno.top,
        flickerIterations: getComputedStyle(document.querySelector<HTMLElement>(
          '[data-testid="landing-inferno-title"] > span')!).animationIterationCount,
      };
    });
    expect(Math.abs(titleWidths.rollCall - titleWidths.inferno)).toBeLessThan(1);
    expect(titleWidths.callTop).toBeGreaterThanOrEqual(titleWidths.rollBottom - 1);
    expect(titleWidths.infernoTop).toBeGreaterThan(titleWidths.callBottom);
    expect(titleWidths.flickerIterations).toContain('infinite');
    await expect(regularHome.getByRole('button', { name: 'DICE ANIMATION TESTER' })).toHaveCount(0);
    await regularHome.goto('/dice-animation-tester');
    await expect(regularHome).toHaveURL('http://127.0.0.1:8787/');
    await expect(regularHome.getByRole('heading', { name: 'Dice Animation Tester' })).toHaveCount(0);

    await login(admin, 'admin');
    const adminHome = await admin.newPage();
    await adminHome.goto('/');
    await expect(adminHome.getByRole('button', { name: 'DICE ANIMATION TESTER' })).toBeVisible();
    await adminHome.goto('/dice-animation-tester');
    await expect(adminHome.getByRole('heading', { name: 'Dice Animation Tester' })).toBeVisible();
    await expect(adminHome.getByTestId('dice-animation-tester-editor')).toBeVisible();
  } finally {
    await regular.close();
    await admin.close();
  }
});

test('plays, resumes, finishes, ranks, and enforces Daily Run ownership and cutoff', async ({ browser, request }) => {
  await reset(request);
  const now = Date.parse('2026-12-04T17:00:00.000Z');
  await request.post('/__local-test/daily-clock', { data: { now } });
  const alice = await browser.newContext();
  const bob = await browser.newContext();
  const unfinished = await browser.newContext();
  try {
    await login(alice, 'alice');
    const initialStatusResponse = await alice.request.get('/api/daily', {
      headers: { 'x-roll-call-account-id': 'alice' },
    });
    expect(initialStatusResponse.ok(), await initialStatusResponse.text()).toBe(true);
    const initialStatus = await initialStatusResponse.json() as {
      challenge: { id: string; seed: string; ruleset: SnapshotRuleset; cutoffAt: number }; attempt: null;
    };
    expect(initialStatus.attempt).toBeNull();
    const startPage = await alice.newPage();
    await startPage.goto('/');
    await expect(startPage.getByTestId('daily-run-status')).toHaveText('START');
    await startPage.getByTestId('daily-run-card').click();
    await expect(startPage.getByTestId('daily-leaderboard')).toBeVisible();
    await expect(startPage.getByTestId('daily-run-action')).toHaveText('START');
    await startPage.getByTestId('daily-run-action').click();
    await expect(startPage.locator('.main-content')).toBeVisible();
    await expect.poll(async () => {
      const response = await alice.request.get('/api/daily', {
        headers: { 'x-roll-call-account-id': 'alice' },
      });
      const value = await response.json() as { attempt?: { save?: { revision?: number } | null } | null };
      return value.attempt?.save?.revision ?? 0;
    }).toBeGreaterThan(0);
    await startPage.close();
    const started = await (await alice.request.get('/api/daily', {
      headers: { 'x-roll-call-account-id': 'alice' },
    })).json() as { attempt: { id: string; save: { revision: number; runId: string } };
      challenge: { seed: string; ruleset: SnapshotRuleset } };
    expect(started.challenge.seed).toBe(initialStatus.challenge.seed);

    const exact = 10n ** 220n + 9007199254740993n;
    const aliceRun = await dailySnapshots(initialStatus.challenge, exact, 4);
    const firstWrite = await alice.request.put('/api/daily/save', {
      headers: { 'x-roll-call-account-id': 'alice' }, data: {
        attemptId: started.attempt.id, expectedRevision: started.attempt.save.revision,
        expectedRunId: started.attempt.save.runId,
        runId: aliceRun.active.runId, writeId: '61000000-0000-4000-8000-000000000001',
        snapshot: aliceRun.active,
      },
    });
    expect(firstWrite.ok(), await firstWrite.text()).toBe(true);
    const liveAlice = await (await alice.request.get('/api/daily', {
      headers: { 'x-roll-call-account-id': 'alice' },
    })).json() as { leaderboard: Array<{ score: string; furthestRoundReached: number;
      status: string; rank: number }>; placement: { status: string; rank: number } };
    expect(liveAlice.leaderboard).toEqual([expect.objectContaining({ score: exact.toString(),
      furthestRoundReached: 4, status: 'active', rank: 1 })]);
    expect(liveAlice.placement).toMatchObject({ status: 'active', rank: 1 });

    const fresh = await browser.newContext();
    try {
      await login(fresh, 'alice');
      const page = await fresh.newPage();
      await page.goto('/');
      await expect(page.getByTestId('daily-run-status')).toHaveText('RESUME');
      await page.getByTestId('daily-run-card').click();
      await expect(page.getByTestId('daily-player-placement')).toContainText('IN PROGRESS');
      await expect(page.getByTestId('daily-player-placement')).toContainText('Round 4');
      await expect(page.getByTestId('daily-run-action')).toHaveText('RESUME');
      await page.getByTestId('daily-run-action').click();
      await expect(page.locator('.main-content')).toBeVisible();
    } finally { await fresh.close(); }

    const finishedWrite = await alice.request.put('/api/daily/save', {
      headers: { 'x-roll-call-account-id': 'alice' }, data: {
        attemptId: started.attempt.id, expectedRevision: started.attempt.save.revision + 1,
        expectedRunId: aliceRun.active.runId,
        runId: aliceRun.finished.runId, writeId: '61000000-0000-4000-8000-000000000002',
        snapshot: aliceRun.finished,
      },
    });
    expect(finishedWrite.ok(), await finishedWrite.text()).toBe(true);
    const finisher = await browser.newContext();
    try {
      await login(finisher, 'alice');
      const page = await finisher.newPage();
      await page.goto('/');
      await expect(page.getByTestId('daily-run-status')).toHaveText('RESUME');
      await page.getByTestId('daily-run-card').click();
      await expect(page.getByTestId('daily-run-action')).toHaveText('RESUME');
      await page.getByTestId('daily-run-action').click();
      await expect(page.getByTestId('daily-result-status')).toContainText('DAILY RESULT SUBMITTED');
      await page.getByRole('button', { name: 'BACK TO HOME' }).click();
      await page.getByTestId('daily-run-card').click();
      const placement = page.getByTestId('daily-player-placement');
      await expect(placement.getByRole('cell').nth(0)).toHaveText('#1');
      await expect(placement.getByRole('cell').nth(1)).toContainText('Alice');
    } finally { await finisher.close(); }
    const submitted = await (await alice.request.get('/api/daily', {
      headers: { 'x-roll-call-account-id': 'alice' },
    })).json() as { attempt: { result: { submissionId: string; score: string;
      furthestRoundReached: number } }; placement: { rank: number; score: string } };
    expect(submitted.placement).toMatchObject({ rank: 1, score: exact.toString() });
    const standardRecords = await (await alice.request.get('/api/player-records', {
      headers: { 'x-roll-call-account-id': 'alice' },
    })).json();
    expect(standardRecords).toEqual({ records: {
      highestScore: exact.toString(), furthestRoundReached: 4,
    } });
    const standardSave = await (await alice.request.get('/api/saves/active', {
      headers: { 'x-roll-call-account-id': 'alice' },
    })).json();
    expect(standardSave).toEqual({ save: null });
    const submission = { attemptId: started.attempt.id,
      submissionId: submitted.attempt.result.submissionId, runId: aliceRun.finished.runId,
      score: submitted.attempt.result.score,
      furthestRoundReached: submitted.attempt.result.furthestRoundReached };

    await login(bob, 'bob');
    const bobStart = await (await bob.request.post('/api/daily/attempt', {
      headers: { 'x-roll-call-account-id': 'bob' },
    })).json() as { attempt: { id: string } };
    const bobRun = await dailySnapshots(initialStatus.challenge, exact, 4);
    const bobWrite = await bob.request.put('/api/daily/save', {
      headers: { 'x-roll-call-account-id': 'bob' }, data: {
        attemptId: bobStart.attempt.id, expectedRevision: 0, expectedRunId: null,
        runId: bobRun.finished.runId, writeId: '61000000-0000-4000-8000-000000000003', snapshot: bobRun.finished,
      },
    });
    expect(bobWrite.ok(), await bobWrite.text()).toBe(true);
    const bobSubmitted = await bob.request.post('/api/daily/result', {
      headers: { 'x-roll-call-account-id': 'bob' }, data: { attemptId: bobStart.attempt.id,
        submissionId: '62000000-0000-4000-8000-000000000002', runId: bobRun.finished.runId,
        score: exact.toString(), furthestRoundReached: 4 },
    });
    const bobBoard = await bobSubmitted.json() as { leaderboard: Array<{ rank: number; score: string }> };
    expect(bobSubmitted.ok(), JSON.stringify(bobBoard)).toBe(true);
    expect(bobBoard.leaderboard).toHaveLength(2);
    expect(bobBoard.leaderboard.map(entry => entry.rank)).toEqual([1, 1]);
    expect(bobBoard.leaderboard.every(entry => entry.score === exact.toString())).toBe(true);

    const liveBoardPage = await alice.newPage();
    await liveBoardPage.goto('/');
    await liveBoardPage.getByTestId('daily-run-card').click();
    await expect(liveBoardPage.getByTestId('daily-leaderboard')).toContainText('LIVE STANDINGS');

    const stolen = await bob.request.post('/api/daily/result', {
      headers: { 'x-roll-call-account-id': 'bob' }, data: { ...submission,
        submissionId: '62000000-0000-4000-8000-000000000003' },
    });
    expect(stolen.status()).toBe(403);

    await login(unfinished, 'offer-player');
    const pendingStart = await (await unfinished.request.post('/api/daily/attempt', {
      headers: { 'x-roll-call-account-id': 'offer-player' },
    })).json() as { attempt: { id: string } };
    const pendingRun = await dailySnapshots(initialStatus.challenge, 5n, 2);
    const pendingWrite = await unfinished.request.put('/api/daily/save', {
      headers: { 'x-roll-call-account-id': 'offer-player' }, data: {
        attemptId: pendingStart.attempt.id, expectedRevision: 0, expectedRunId: null,
        runId: pendingRun.finished.runId, writeId: '61000000-0000-4000-8000-000000000004',
        snapshot: pendingRun.finished,
      },
    });
    expect(pendingWrite.ok(), await pendingWrite.text()).toBe(true);
    await liveBoardPage.getByTestId('daily-leaderboard-refresh').click();
    await expect(liveBoardPage.getByTestId('daily-leaderboard')).toContainText('Offer Player');
    await expect(liveBoardPage.getByTestId('daily-leaderboard')).toContainText('IN PROGRESS');
    await expect(liveBoardPage.getByTestId('daily-leaderboard')).toContainText('5 · Round 2');
    await liveBoardPage.close();

    await request.post('/__local-test/daily-clock', { data: { now: initialStatus.challenge.cutoffAt + 1 } });

    // Personal records follow committed Daily progress even after leaderboard cutoff.
    const lateProgress = structuredClone(pendingRun.finished);
    const lateState = decodePortableJson(lateProgress.session.state) as GameState;
    lateState.score = 500n;
    lateState.round = 9;
    lateState.stats.roundReached = 9;
    lateProgress.session.state = encodePortableJson(lateState);
    const lateWrite = await unfinished.request.put('/api/daily/save', {
      headers: { 'x-roll-call-account-id': 'offer-player' }, data: {
        attemptId: pendingStart.attempt.id, expectedRevision: 1,
        expectedRunId: pendingRun.finished.runId, runId: lateProgress.runId,
        writeId: '61000000-0000-4000-8000-000000000005', snapshot: lateProgress,
      },
    });
    expect(lateWrite.ok(), await lateWrite.text()).toBe(true);
    expect(await (await unfinished.request.get('/api/player-records', {
      headers: { 'x-roll-call-account-id': 'offer-player' },
    })).json()).toEqual({ records: { highestScore: '500', furthestRoundReached: 9 } });

    const retried = await alice.request.post('/api/daily/result', {
      headers: { 'x-roll-call-account-id': 'alice' }, data: submission,
    });
    expect(retried.ok(), await retried.text()).toBe(true);
    const retriedBody = await retried.json() as typeof submitted & { leaderboard: unknown[] };
    expect(retriedBody.attempt.result).toEqual(submitted.attempt.result);
    expect(retriedBody.placement).toEqual(submitted.placement);
    expect(retriedBody.leaderboard).toHaveLength(3);
    const changedRetry = await alice.request.post('/api/daily/result', {
      headers: { 'x-roll-call-account-id': 'alice' }, data: { ...submission,
        submissionId: '62000000-0000-4000-8000-000000000004' },
    });
    expect(changedRetry.status()).toBe(409);
    const late = await unfinished.request.post('/api/daily/result', {
      headers: { 'x-roll-call-account-id': 'offer-player' }, data: {
        attemptId: pendingStart.attempt.id, submissionId: '62000000-0000-4000-8000-000000000005',
        runId: pendingRun.finished.runId, score: '5', furthestRoundReached: 2,
      },
    });
    expect(late.status()).toBe(409);
    expect((await late.json() as { error: string }).error).toBe('daily_cutoff');

    // The next Daily can beat only the round record; both account maxima survive independently.
    const nextStatus = await (await alice.request.get('/api/daily', {
      headers: { 'x-roll-call-account-id': 'alice' },
    })).json() as { challenge: { seed: string; ruleset: SnapshotRuleset }; attempt: null };
    expect(nextStatus.attempt).toBeNull();
    const nextStart = await (await alice.request.post('/api/daily/attempt', {
      headers: { 'x-roll-call-account-id': 'alice' },
    })).json() as { attempt: { id: string } };
    const fartherRun = await snapshot(nextStatus.challenge.seed, { ruleset: nextStatus.challenge.ruleset, slot: 'daily', score: 7n, round: 22 });
    const fartherWrite = await alice.request.put('/api/daily/save', {
      headers: { 'x-roll-call-account-id': 'alice' }, data: {
        attemptId: nextStart.attempt.id, expectedRevision: 0, expectedRunId: null,
        runId: fartherRun.runId, writeId: '61000000-0000-4000-8000-000000000006', snapshot: fartherRun,
      },
    });
    expect(fartherWrite.ok(), await fartherWrite.text()).toBe(true);
    expect(await (await alice.request.get('/api/player-records', {
      headers: { 'x-roll-call-account-id': 'alice' },
    })).json()).toEqual({ records: {
      highestScore: exact.toString(), furthestRoundReached: 22,
    } });

    const home = await alice.newPage();
    await home.goto('/');
    await home.reload();
    await expect(home.getByTestId('highest-score-record')).toHaveText(exact.toLocaleString('en-US'));
    await expect(home.getByTestId('furthest-round-record')).toHaveText('22');
    await home.close();

    const anotherDevice = await browser.newContext();
    try {
      await login(anotherDevice, 'alice');
      const page = await anotherDevice.newPage();
      await page.goto('/');
      await expect(page.getByTestId('highest-score-record')).toHaveText(exact.toLocaleString('en-US'));
      await expect(page.getByTestId('furthest-round-record')).toHaveText('22');
    } finally { await anotherDevice.close(); }
  } finally {
    await alice.close(); await bob.close(); await unfinished.close();
  }
});

test('public profiles, official Daily awards, and durable notifications converge through normal APIs', async ({ browser, request }) => {
  test.setTimeout(120_000);
  await reset(request);
  const baseNow = Date.parse('2026-12-04T17:00:00.000Z');
  await request.post('/__local-test/daily-clock', { data: { now: baseNow } });
  const alice = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const bob = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const tied = await browser.newContext();
  const unranked = await browser.newContext();
  try {
    await login(alice, 'alice'); await loginNewTester(bob, 'bob'); await login(tied, 'offer-player');
    const activation = await (await alice.request.get('/api/daily', {
      headers: { 'x-roll-call-account-id': 'alice' },
    })).json() as { challenge: { cutoffAt: number } };
    await request.post('/__local-test/daily-clock', { data: { now: activation.challenge.cutoffAt + 1 } });
    const eligible = await (await alice.request.get('/api/daily', {
      headers: { 'x-roll-call-account-id': 'alice' },
    })).json() as { challenge: { id: string; seed: string; ruleset: SnapshotRuleset; cutoffAt: number } };

    const rename = await bob.request.patch('/api/players/me/display-name', {
      headers: { 'x-roll-call-account-id': 'bob' }, data: { displayName: 'Lucky Dice' },
    });
    expect(rename.ok(), await rename.text()).toBe(true);
    const bobOwner = await (await bob.request.get('/api/players/me', {
      headers: { 'x-roll-call-account-id': 'bob' },
    })).json() as { playerId: string; displayName: string;
      avatar: { source: string; themeKey: string; imageUrl: string | null }; earnedBadgeKeys: string[] };
    const publicResponse = await alice.request.get(`/api/players/${bobOwner.playerId}`);
    const publicProfile = await publicResponse.json() as Record<string, unknown>;
    expect(Object.keys(publicProfile).sort()).toEqual(['avatar', 'displayName', 'earnedBadgeKeys', 'playerId']);
    expect(publicProfile).toMatchObject({ displayName: 'Lucky Dice', avatar: bobOwner.avatar });
    expect(JSON.stringify(publicProfile)).not.toContain('bob@example.test');

    const saveProgress = async (context: BrowserContext, userId: string, score: bigint, round: number) => {
      const started = await (await context.request.post('/api/daily/attempt', {
        headers: { 'x-roll-call-account-id': userId },
      })).json() as { attempt: { id: string }; challenge: { seed: string; ruleset: SnapshotRuleset } };
      const run = await dailySnapshots(started.challenge, score, round);
      const response = await context.request.put('/api/daily/save', {
        headers: { 'x-roll-call-account-id': userId }, data: { attemptId: started.attempt.id,
          expectedRevision: 0, expectedRunId: null, runId: run.active.runId,
          writeId: crypto.randomUUID(), snapshot: run.active },
      });
      expect(response.ok(), await response.text()).toBe(true);
      return { attemptId: started.attempt.id, run };
    };
    const aliceProgress = await saveProgress(alice, 'alice', 700n, 5);
    await login(unranked, 'unranked');
    const unrankedHeaders = { 'x-roll-call-account-id': 'unranked' };
    expect((await unranked.request.post('/api/daily/attempt', { headers: unrankedHeaders })).status()).toBe(201);
    await saveProgress(bob, 'bob', 900n, 6);
    await saveProgress(tied, 'offer-player', 900n, 6); // An unfinished run remains eligible.

    const boardPage = await alice.newPage();
    await boardPage.goto('/');
    await boardPage.getByTestId('daily-run-card').click();
    const profileButton = boardPage.getByRole('button', { name: 'Open Lucky Dice player profile' });
    await expect(profileButton).toBeVisible();
    await profileButton.click();
    const visitorProfile = boardPage.getByRole('dialog', { name: 'Player profile' });
    await expect(visitorProfile).toContainText('Lucky Dice');
    await expect(boardPage.getByRole('tab', { name: 'Achievements' })).toHaveCount(0);
    await expect(visitorProfile).toContainText('Earned badges');
    expect(await boardPage.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
    await boardPage.keyboard.press('Escape');
    await boardPage.close();

    await request.post('/__local-test/daily-clock', { data: { now: eligible.challenge.cutoffAt + 1 } });
    const late = await dailySnapshots(eligible.challenge, 1_000n, 9);
    const lateWrite = await alice.request.put('/api/daily/save', {
      headers: { 'x-roll-call-account-id': 'alice' }, data: { attemptId: aliceProgress.attemptId,
        expectedRevision: 1, expectedRunId: aliceProgress.run.active.runId, runId: late.active.runId,
        writeId: crypto.randomUUID(), snapshot: late.active },
    });
    expect(lateWrite.ok(), await lateWrite.text()).toBe(true);

    const staged = await request.post('/__local-test/stage-finalization-interruption', {
      data: { challengeId: eligible.challenge.id },
    });
    expect(staged.ok(), await staged.text()).toBe(true);
    const historyUrl = '/api/daily/history';
    const boardUrl = historyUrl + '?challengeId=' + encodeURIComponent(eligible.challenge.id);
    const aliceHeaders = { 'x-roll-call-account-id': 'alice' };
    expect(await (await alice.request.get(historyUrl, { headers: aliceHeaders })).json()).toEqual({ days: [] });
    expect((await alice.request.get(boardUrl, { headers: aliceHeaders })).status()).toBe(404);
    const firstFinalize = await request.post('/__local-test/finalize-dailies');
    expect(await firstFinalize.json()).toMatchObject({ finalized: 1, errors: 0 });
    const retryFinalize = await request.post('/__local-test/finalize-dailies');
    expect(await retryFinalize.json()).toEqual({ finalized: 0, awarded: 0, errors: 0 });
    expect(await (await alice.request.get(historyUrl, { headers: aliceHeaders })).json()).toEqual({
      days: [{ challengeId: eligible.challenge.id, date: eligible.challenge.id.split('@')[0], rank: 3 }],
    });
    const archive = await (await alice.request.get(boardUrl, { headers: aliceHeaders })).json();
    expect(archive.entries).toEqual([
      expect.objectContaining({ rank: 1, score: '900', isPlayer: false }),
      expect.objectContaining({ rank: 1, score: '900', isPlayer: false }),
      expect.objectContaining({ rank: 3, score: '700', furthestRoundReached: 5, isPlayer: true }),
    ]);
    expect(await (await unranked.request.get(historyUrl, { headers: unrankedHeaders })).json()).toEqual({ days: [] });
    expect((await unranked.request.get(boardUrl, { headers: unrankedHeaders })).status()).toBe(404);
    expect((await unranked.request.get(boardUrl, { headers: aliceHeaders })).status()).toBe(403);
    expect((await request.get(boardUrl)).status()).toBe(401);

    const today = await saveProgress(alice, 'alice', 20n, 1);
    const historyPage = await alice.newPage();
    await historyPage.goto('/');
    await historyPage.getByTestId('daily-run-card').click();
    const dailyDialog = historyPage.getByRole('dialog', { name: 'Daily Run', exact: true });
    await expect(dailyDialog.getByRole('button', { name: 'RESUME' })).toBeVisible();
    await dailyDialog.getByRole('tab', { name: 'Past days' }).click();
    await expect(dailyDialog.getByTestId('daily-player-placement')).toContainText('700 · Round 5');
    await dailyDialog.getByRole('tab', { name: 'Today' }).click();
    await expect(dailyDialog.getByRole('button', { name: 'RESUME' })).toBeVisible();
    const current = await (await alice.request.get('/api/daily', { headers: aliceHeaders })).json();
    expect(current.attempt).toMatchObject({ id: today.attemptId, save: { revision: 1, runId: today.run.active.runId } });
    await historyPage.close();

    const aliceOwner = await (await alice.request.get('/api/players/me', {
      headers: { 'x-roll-call-account-id': 'alice' },
    })).json() as { earnedBadgeKeys: string[] };
    expect(aliceOwner.earnedBadgeKeys).toContain('score-1k');
    expect(aliceOwner.earnedBadgeKeys).not.toContain('daily-champion');
    for (const [context, accountId] of [[bob, 'bob'], [tied, 'offer-player']] as const) {
      const owner = await (await context.request.get('/api/players/me', {
        headers: { 'x-roll-call-account-id': accountId },
      })).json() as { earnedBadgeKeys: string[]; pendingNotifications: Array<{ badgeKey: string }> };
      expect(owner.earnedBadgeKeys).toEqual(expect.arrayContaining(['daily-champion', 'daily-top-50']));
      expect(owner.pendingNotifications).toHaveLength(2);
    }

    const notificationPage = await bob.newPage();
    await notificationPage.goto('/');
    const notification = notificationPage.getByTestId('achievement-notification');
    const welcome = notificationPage.getByRole('dialog', { name: 'Welcome to the Roll Call playtest!' });
    await expect(welcome).toBeVisible();
    await expect(notification).toHaveCount(0);
    await welcome.getByRole('button', { name: 'Close welcome' }).click();
    await expect(notification).toContainText('Daily Champion');
    await notification.locator('.achievement-notification-main').click();
    await expect(notificationPage.getByRole('dialog')).toContainText('Your player profile');
    await expect(notificationPage.getByRole('tab', { name: 'Achievements', selected: true })).toBeVisible();
    await expect(notificationPage.locator('[data-achievement-key="daily-champion"] .achievement-badge'))
      .toHaveClass(/is-highlighted/);
    await notificationPage.setViewportSize({ width: 320, height: 568 });
    expect(await notificationPage.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
    const secondNotification = notificationPage.locator('[data-testid="achievement-notification"][data-badge-key="daily-top-50"]');
    await expect(secondNotification).toContainText('Daily Top 50%');
    await notificationPage.mouse.move(0, 567);
    await expect(secondNotification).toBeHidden({ timeout: 7_000 });
    await expect.poll(async () => {
      const owner = await (await bob.request.get('/api/players/me', {
        headers: { 'x-roll-call-account-id': 'bob' },
      })).json() as { pendingNotifications: Array<{ badgeKey: string }> };
      return owner.pendingNotifications.map(item => item.badgeKey);
    }).not.toContain('daily-top-50');

    const otherDevice = await browser.newContext();
    try {
      await login(otherDevice, 'bob');
      const owner = await (await otherDevice.request.get('/api/players/me', {
        headers: { 'x-roll-call-account-id': 'bob' },
      })).json() as { pendingNotifications: Array<{ badgeKey: string }> };
      expect(owner.pendingNotifications.map(item => item.badgeKey)).not.toContain('daily-champion');
    } finally { await otherDevice.close(); }
  } finally {
    await alice.close(); await bob.close(); await tied.close(); await unranked.close();
  }
});

test('Daily sync preserves local progress on conflicts and retries a lost response idempotently', async ({ browser, request }) => {
  await reset(request);
  await request.post('/__local-test/daily-clock', { data: { now: Date.parse('2026-12-04T17:00:00.000Z') } });
  const context = await browser.newContext();
  try {
    await login(context, 'daily-conflict-player');
    const page = await context.newPage();
    await page.goto('/');
    await page.getByTestId('daily-run-card').click();
    await page.getByTestId('daily-run-action').click();
    await expect(page.getByTestId('dice-dock')).toBeVisible();

    const status = async () => await (await context.request.get('/api/daily', {
      headers: { 'x-roll-call-account-id': 'daily-conflict-player' },
    })).json() as { attempt: { id: string; save: { revision: number; runId: string;
      snapshot: PortableRunSnapshot } } };
    await expect.poll(async () => (await status()).attempt.save?.revision ?? 0).toBeGreaterThan(0);
    const beforeConflict = await status();

    const competingWrite = await context.request.put('/api/daily/save', {
      headers: { 'x-roll-call-account-id': 'daily-conflict-player' }, data: {
        attemptId: beforeConflict.attempt.id, expectedRevision: beforeConflict.attempt.save.revision,
        expectedRunId: beforeConflict.attempt.save.runId, runId: beforeConflict.attempt.save.runId,
        writeId: '63000000-0000-4000-8000-000000000001', snapshot: await advanced(beforeConflict.attempt.save.snapshot, 1),
      },
    });
    expect(competingWrite.ok(), await competingWrite.text()).toBe(true);

    const reroll = async () => {
      await page.locator('.die').first().click();
      await page.getByTestId('manual-reroll').click();
    };
    await reroll();
    const conflict = page.getByRole('dialog', { name: 'Choose a Daily Run save' });
    await expect(conflict).toBeVisible();
    await expect(conflict).toContainText('made different moves');
    await expect(page.getByTestId('save-choice-cloud')).toContainText('Daily Run · 2026-12-04');

    const localCommittedActionId = await storedActionId(page, 'daily');
    expect(localCommittedActionId).toBeGreaterThan(beforeConflict.attempt.save.snapshot.committedActionId);
    await expect(page.getByTestId('save-choice-local')).toContainText(`${localCommittedActionId} action`);

    await conflict.getByRole('button', { name: 'Continue with this device save' }).click();
    await expect(conflict).toHaveCount(0);
    await expect.poll(async () => (await status()).attempt.save.snapshot.committedActionId)
      .toBe(localCommittedActionId);

    const observedWriteIds: string[] = [];
    let responseLost = false;
    await page.route('**/api/daily/save', async route => {
      const input = route.request().postDataJSON() as { writeId: string };
      observedWriteIds.push(input.writeId);
      if (!responseLost) {
        responseLost = true;
        const response = await route.fetch();
        expect(response.ok(), await response.text()).toBe(true);
        await route.abort('failed');
      } else await route.continue();
    });

    await reroll();
    await expect.poll(() => observedWriteIds.length).toBe(1);
    await reroll();
    await expect.poll(() => observedWriteIds.length).toBeGreaterThanOrEqual(3);
    expect(observedWriteIds[1]).toBe(observedWriteIds[0]);
    expect(observedWriteIds[2]).not.toBe(observedWriteIds[0]);
    await expect(page.getByRole('dialog', { name: 'Choose a Daily Run save' })).toHaveCount(0);
  } finally { await context.close(); }
});

test('keeps exact score and furthest round records independently across runs and browsers', async ({ browser, request }) => {
  await reset(request);
  const anonymous = await browser.newContext();
  try {
    const page = await anonymous.newPage();
    await page.goto('/');
    await expect(page.locator('.landing-records')).toHaveCount(0);
  } finally { await anonymous.close(); }
  const first = await browser.newContext();
  try {
    const emptyPage = await first.newPage();
    await emptyPage.goto('/');
    await expect(emptyPage.locator('.landing-records')).toHaveCount(0);
    await emptyPage.close();
    await login(first, 'alice');
    const huge = 10n ** 180n + 12345n;
    const scoreRun = await snapshot('record-score-run', { score: huge, round: 1 });
    const savedScore = await put(first.request, 'alice', saveBody(scoreRun,
      '45000000-0000-4000-8000-000000000001'));
    expect(savedScore.status(), await savedScore.text()).toBe(200);
    const scoreOnlyPage = await first.newPage();
    await scoreOnlyPage.goto('/');
    await expect(scoreOnlyPage.getByTestId('highest-score-record')).toHaveText(huge.toLocaleString('en-US'));
    await expect(scoreOnlyPage.getByTestId('furthest-round-record')).toHaveCount(0);
    await scoreOnlyPage.close();
    const roundRun = await snapshot('record-round-run', { score: 75n, round: 18 });
    const savedRound = await put(first.request, 'alice', saveBody(roundRun,
      '45000000-0000-4000-8000-000000000002', 1, scoreRun.runId));
    expect(savedRound.status(), await savedRound.text()).toBe(200);
    const startOver = await snapshot('record-start-over', { score: 0n, round: 1 });
    const savedStart = await put(first.request, 'alice', saveBody(startOver,
      '45000000-0000-4000-8000-000000000003', 2, roundRun.runId));
    expect(savedStart.status(), await savedStart.text()).toBe(200);

    const response = await first.request.get('/api/player-records', {
      headers: { 'x-roll-call-account-id': 'alice' },
    });
    expect(await response.json()).toEqual({ records: {
      highestScore: huge.toString(), furthestRoundReached: 18,
    } });

    const fresh = await browser.newContext();
    try {
      await login(fresh, 'alice');
      const page = await fresh.newPage();
      await page.goto('/');
      await expect(page.getByText('Highest Score')).toBeVisible();
      await expect(page.getByText(huge.toLocaleString('en-US'))).toBeVisible();
      await expect(page.getByText('Furthest Round Reached')).toBeVisible();
      await expect(page.getByText('18', { exact: true })).toBeVisible();
    } finally { await fresh.close(); }
  } finally { await first.close(); }

  const roundOnly = await browser.newContext();
  try {
    await login(roundOnly, 'bob');
    const roundRun = await snapshot('record-round-only', { score: 0n, round: 12 });
    const saved = await put(roundOnly.request, 'bob', saveBody(roundRun,
      '45000000-0000-4000-8000-000000000004'));
    expect(saved.status(), await saved.text()).toBe(200);
    const page = await roundOnly.newPage();
    await page.goto('/');
    await expect(page.getByTestId('highest-score-record')).toHaveCount(0);
    await expect(page.getByTestId('furthest-round-record')).toHaveText('12');
  } finally { await roundOnly.close(); }
});

test('serves the SPA, routes the API, and initializes Better Auth directly on D1', async ({ browser, request }) => {
  await reset(request);
  const root = await request.get('/');
  expect(root.ok()).toBe(true);
  const rootHtml = await root.text();
  expect(rootHtml).toContain('<div id="root"></div>');
  expect(rootHtml).toContain('href="/favicon.svg"');
  const favicon = await request.get('/favicon.svg');
  expect(favicon.ok()).toBe(true);
  expect(favicon.headers()['content-type']).toContain('image/svg+xml');
  expect(await favicon.text()).toContain('>RC</text>');
  const fallback = await request.get('/resume/somewhere', { headers: { accept: 'text/html' } });
  expect(fallback.ok()).toBe(true);
  expect(await fallback.text()).toContain('<div id="root"></div>');

  const context = await browser.newContext();
  try {
    const before = await context.request.get('/api/account/session');
    expect(await before.json()).toEqual({ configured: true, user: null });
    const oauth = await context.request.post('/api/auth/sign-in/social', {
      headers: { origin: 'http://127.0.0.1:8787' },
      data: { provider: 'google', callbackURL: 'http://127.0.0.1:8787/' },
    });
    expect(oauth.ok(), await oauth.text()).toBe(true);
    const oauthBody = await oauth.json() as { url: string };
    expect(oauthBody.url).toContain('accounts.google.com');
    expect(decodeURIComponent(oauthBody.url)).toContain('http://127.0.0.1:8787/api/auth/callback/google');

    await login(context, 'alice');
    const after = await context.request.get('/api/account/session');
    expect((await after.json()).user).toMatchObject({ id: 'alice', email: 'alice@example.test' });
  } finally {
    await context.close();
  }
});

test('account avatars cover sign-in states, failures, switches, and the mobile HUD layout', async ({ browser, request }) => {
  await reset(request);
  const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
  try {
    const page = await context.newPage();
    await page.goto('/');
    const signedOut = page.getByRole('button', { name: 'Continue with Google' });
    await expect(signedOut).toBeVisible();
    await expect(page.getByTestId('cloud-account-button')).toHaveCount(0);
    await expect(page.getByTestId('daily-run-card')).toHaveCount(0);
    expect(await page.locator('.landing-container').evaluate(home => home.scrollHeight <= home.clientHeight)).toBe(true);
    await expect(page.getByRole('dialog')).toHaveCount(0);

    const aliceImage = 'https://lh3.googleusercontent.com/a/alice.png';
    await login(context, 'alice', aliceImage);
    const active = await snapshot('avatar-mobile-run');
    const created = await put(context.request, 'alice', saveBody(active,
      '43000000-0000-4000-8000-000000000001'));
    expect(created.status(), await created.text()).toBe(200);
    await page.reload();
    const aliceProfile = await (await context.request.get('/api/players/me', {
      headers: { 'x-roll-call-account-id': 'alice' },
    })).json() as { displayName: string; avatar: { themeKey: string } };
    const aliceButton = page.getByRole('button', { name: `${aliceProfile.displayName} account` });
    expect(aliceProfile.displayName).toBe('Alice');
    await expect(aliceButton.getByTestId('profile-avatar')).toHaveAttribute('data-avatar-key', aliceProfile.avatar.themeKey);
    await expect(aliceButton.locator('img')).toHaveCount(1);
    await aliceButton.click();
    const ownerDialog = page.getByRole('dialog', { name: 'Your player profile' });
    await ownerDialog.getByRole('button', { name: 'EDIT AVATAR' }).click();
    await ownerDialog.getByRole('button', { name: 'Use Bonfire avatar' }).click();
    await ownerDialog.getByRole('button', { name: 'SAVE AVATAR' }).click();
    await expect(aliceButton.getByTestId('profile-avatar')).toHaveAttribute('data-avatar-key', 'bonfire');
    await expect(aliceButton.locator('img')).toHaveCount(0);
    await page.keyboard.press('Escape');
    const standaloneBox = await aliceButton.boundingBox();
    await page.getByRole('button', { name: /Continue Free Play, Chapter 1 Round 1/i }).click();

    const embeddedAccount = page.locator('.top-hud').getByRole('button', { name: `${aliceProfile.displayName} account` });
    const menu = page.getByRole('button', { name: 'Open menu' });
    const [accountBox, menuBox, goldBox, temperBox, livesBox] = await Promise.all([
      embeddedAccount.boundingBox(), menu.boundingBox(), page.getByTestId('stat-gold').boundingBox(),
      page.getByTestId('stat-temper').boundingBox(), page.getByTestId('stat-lives').boundingBox(),
    ]);
    expect(accountBox).not.toBeNull(); expect(menuBox).not.toBeNull();
    expect(accountBox!.width).toBe(menuBox!.width);
    expect(accountBox!.height).toBe(menuBox!.height);
    expect(accountBox!.x).toBeLessThan(menuBox!.x);
    expect(Math.abs(accountBox!.y - menuBox!.y)).toBeLessThan(1);
    expect(goldBox!.y).toBeLessThan(livesBox!.y);
    expect(temperBox!.y).toBeLessThan(livesBox!.y);

    await page.setViewportSize({ width: 320, height: 568 });
    const [narrowAccount, narrowMenu] = await Promise.all([embeddedAccount.boundingBox(), menu.boundingBox()]);
    expect(narrowAccount!.width).toBe(narrowMenu!.width);
    expect(narrowAccount!.height).toBe(narrowMenu!.height);
    expect(narrowAccount!.x).toBeLessThan(narrowMenu!.x);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);

    await page.evaluate(async ({ databaseName, databaseVersion }) => {
      const database = await new Promise<IDBDatabase>((resolve, reject) => {
        const request = indexedDB.open(databaseName, databaseVersion);
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
      });
      await new Promise<void>((resolve, reject) => {
        const transaction = database.transaction(['sessions', 'ledgerChunks'], 'readwrite');
        transaction.objectStore('sessions').clear();
        transaction.objectStore('ledgerChunks').clear();
        transaction.oncomplete = () => { database.close(); resolve(); };
        transaction.onerror = () => reject(transaction.error);
      });
    }, { databaseName: RUN_DATABASE_NAME, databaseVersion: RUN_DATABASE_VERSION });

    await login(context, 'bob', null);
    await page.goto('/');
    const bobProfile = await (await context.request.get('/api/players/me', {
      headers: { 'x-roll-call-account-id': 'bob' },
    })).json() as { displayName: string; avatar: { themeKey: string } };
    const bobButton = page.getByRole('button', { name: `${bobProfile.displayName} account` });
    await expect(bobButton.getByTestId('profile-avatar')).toHaveAttribute('data-avatar-key', bobProfile.avatar.themeKey);
    expect((await bobButton.boundingBox())?.width).toBe(standaloneBox?.width);

    await login(context, 'offer-player', 'https://lh3.googleusercontent.com/a/broken.png');
    await page.reload();
    const offerProfile = await (await context.request.get('/api/players/me', {
      headers: { 'x-roll-call-account-id': 'offer-player' },
    })).json() as { displayName: string; avatar: { themeKey: string } };
    const brokenButton = page.getByRole('button', { name: `${offerProfile.displayName} account` });
    await expect(brokenButton.getByTestId('profile-avatar')).toHaveAttribute('data-avatar-key', offerProfile.avatar.themeKey);
    await expect(brokenButton.locator('img')).toHaveCount(0);
    expect((await brokenButton.boundingBox())?.width).toBe(standaloneBox?.width);
  } finally {
    await context.close();
  }
});

test('Scenario completions merge from guests and devices, retry, isolate accounts, and survive new runs', async ({ browser, request }) => {
  test.setTimeout(120_000);
  await reset(request);
  const first = await browser.newContext();
  const second = await browser.newContext();
  const fresh = await browser.newContext();
  try {
    const firstPage = await first.newPage();
    await firstPage.goto('/');
    await firstPage.evaluate(({ key, version }) => localStorage.setItem(key, JSON.stringify({ version, completions: {
      'short-circuit': { scenarioId: 'short-circuit', scenarioVersion: 1, completed: true,
        firstCompletedAt: '2026-12-04T12:00:00.000Z', completionCount: 1, completedRunIds: ['guest-run'] },
    } })), { key: SCENARIO_PROGRESS_STORAGE_KEY, version: SCENARIO_PROGRESS_VERSION });
    await firstPage.reload();
    await expect(firstPage.getByRole('button', { name: 'Continue with Google' })).toBeVisible();
    await expect(firstPage.getByRole('button', { name: 'PLAY SCENARIOS', exact: true })).toHaveCount(0);

    await login(first, 'alice');
    await firstPage.reload();
    await expect.poll(() => scenarioIds(first, 'alice')).toContain('short-circuit');

    await login(fresh, 'alice');
    const freshPage = await fresh.newPage();
    await freshPage.goto('/');
    await freshPage.getByRole('button', { name: 'PLAY SCENARIOS', exact: true }).click();
    await expect(freshPage.getByTestId('scenario-card-short-circuit').getByLabel('Completed')).toBeVisible();

    await login(second, 'alice');
    const popcorn = { scenarioId: 'popcorn', scenarioVersion: 1, completedAt: '2026-12-04T13:00:00.000Z' };
    const moneyBags = { scenarioId: 'money-bags', scenarioVersion: 3, completedAt: '2026-12-04T14:00:00.000Z' };
    const [firstWrite, secondWrite] = await Promise.all([
      first.request.put('/api/scenarios/completions', { headers: { 'x-roll-call-account-id': 'alice' },
        data: { completions: [popcorn] } }),
      second.request.put('/api/scenarios/completions', { headers: { 'x-roll-call-account-id': 'alice' },
        data: { completions: [moneyBags] } }),
    ]);
    expect(firstWrite.ok(), await firstWrite.text()).toBe(true);
    expect(secondWrite.ok(), await secondWrite.text()).toBe(true);
    await expect.poll(() => scenarioIds(first, 'alice'))
      .toEqual(['money-bags', 'popcorn', 'short-circuit']);

    await request.post('/__local-test/fail-next-scenario-write');
    await firstPage.evaluate(({ key, version }) => localStorage.setItem(key, JSON.stringify({ version, completions: {
      'house-rules': { scenarioId: 'house-rules', scenarioVersion: 4, completed: true,
        firstCompletedAt: '2026-12-04T15:00:00.000Z', completionCount: 1, completedRunIds: ['failed-run'] },
    } })), { key: scenarioAccountProgressKey('alice'), version: SCENARIO_PROGRESS_VERSION });
    await firstPage.reload();
    await firstPage.getByRole('button', { name: 'PLAY SCENARIOS', exact: true }).click();
    await expect(firstPage.getByTestId('scenario-card-house-rules').getByLabel('Completed')).toBeVisible();
    await expect.poll(() => scenarioIds(first, 'alice'), { timeout: 8_000 }).toContain('house-rules');

    await login(first, 'bob');
    await firstPage.reload();
    await firstPage.getByRole('button', { name: 'PLAY SCENARIOS', exact: true }).click();
    await expect(firstPage.getByTestId('scenario-card-house-rules').getByLabel('Completed')).toHaveCount(0);
    expect(await scenarioIds(first, 'bob')).toEqual([]);

    await login(first, 'alice');
    await firstPage.reload();
    await firstPage.getByRole('button', { name: 'FREE PLAY', exact: true }).click();
    await expect(firstPage.getByRole('button', { name: 'Open menu' })).toBeVisible();
    await firstPage.reload();
    await firstPage.getByRole('button', { name: 'PLAY SCENARIOS', exact: true }).click();
    await expect(firstPage.getByTestId('scenario-card-house-rules').getByLabel('Completed')).toBeVisible();
    await expect(firstPage.getByTestId('scenario-card-short-circuit').getByLabel('Completed')).toBeVisible();
  } finally {
    await first.close();
    await second.close();
    await fresh.close();
  }
});

test('D1 pointers and R2 snapshots are atomic, retry-idempotent, run-bound, and account-isolated', async ({ browser, request }) => {
  await reset(request);
  const alice = await browser.newContext();
  const bob = await browser.newContext();
  try {
    await login(alice, 'alice');
    await login(bob, 'bob');
    const base = await snapshot('d1-race');
    const created = await put(alice.request, 'alice', saveBody(base, '10000000-0000-4000-8000-000000000001'));
    expect(created.status(), await created.text()).toBe(200);
    expect((await created.json()).save.revision).toBe(1);

    const left = await advanced(base, 0);
    const right = await advanced(base, 1);
    const leftBody = saveBody(left, '10000000-0000-4000-8000-000000000002', 1, base.runId);
    const rightBody = saveBody(right, '10000000-0000-4000-8000-000000000003', 1, base.runId);
    const raced = await Promise.all([put(alice.request, 'alice', leftBody), put(alice.request, 'alice', rightBody)]);
    expect(raced.map(response => response.status()).sort()).toEqual([200, 409]);
    // The losing candidate was uploaded before its D1 compare-and-swap failed,
    // then removed. Only the active immutable object remains.
    await expect.poll(() => r2Keys(request)).toHaveLength(1);
    const winner = raced.find(response => response.status() === 200)!;
    const winningBody = winner === raced[0] ? leftBody : rightBody;
    const replay = await put(alice.request, 'alice', winningBody);
    expect(replay.status(), await replay.text()).toBe(200);
    expect((await replay.json()).save.revision).toBe(2);
    const reused = await put(alice.request, 'alice', {
      ...saveBody(winner === raced[0] ? right : left, winningBody.writeId, 2, base.runId),
    });
    expect(reused.status()).toBe(409);
    expect((await reused.json()).error).toBe('write_id_reused');

    const newerRun = await snapshot('newer-run');
    const replaced = await put(alice.request, 'alice', saveBody(newerRun,
      '10000000-0000-4000-8000-000000000004', 2, base.runId));
    expect(replaced.status(), await replaced.text()).toBe(200);
    await expect.poll(() => r2Keys(request)).toHaveLength(1);
    const delayed = await put(alice.request, 'alice', saveBody(left,
      '10000000-0000-4000-8000-000000000005', 2, base.runId));
    expect(delayed.status()).toBe(409);
    expect((await delayed.json()).save.runId).toBe(newerRun.runId);

    const bobRead = await bob.request.get('/api/saves/active', { headers: { 'x-roll-call-account-id': 'bob' } });
    expect(await bobRead.json()).toEqual({ save: null });
    const crossed = await bob.request.get('/api/saves/active', { headers: { 'x-roll-call-account-id': 'alice' } });
    expect(crossed.status()).toBe(403);
  } finally {
    await alice.close();
    await bob.close();
  }
});

test('a failed R2 candidate upload leaves the previous active save readable', async ({ browser, request }) => {
  await reset(request);
  const context = await browser.newContext();
  try {
    await login(context, 'alice');
    const base = await snapshot('r2-failure-base');
    const created = await put(context.request, 'alice', saveBody(base,
      '11000000-0000-4000-8000-000000000001'));
    expect(created.status(), await created.text()).toBe(200);
    const keysBefore = await r2Keys(request);
    expect(keysBefore).toHaveLength(1);

    const next = await advanced(base, 0);
    const inject = await request.post('/__local-test/fail-next-r2-put');
    expect(inject.ok(), await inject.text()).toBe(true);
    const failed = await put(context.request, 'alice', saveBody(next,
      '11000000-0000-4000-8000-000000000002', 1, base.runId));
    expect(failed.status()).toBe(500);

    const read = await context.request.get('/api/saves/active', {
      headers: { 'x-roll-call-account-id': 'alice' },
    });
    expect(read.status(), await read.text()).toBe(200);
    const active = (await read.json()).save as { revision: number; runId: string; snapshot: PortableRunSnapshot };
    expect(active.revision).toBe(1);
    expect(active.runId).toBe(base.runId);
    expect(active.snapshot.committedSessionId).toBe(base.committedSessionId);
    expect(await r2Keys(request)).toEqual(keysBefore);

    const orphan = await request.post('/__local-test/create-r2-orphan');
    expect(orphan.ok(), await orphan.text()).toBe(true);
    expect(await r2Keys(request)).toHaveLength(2);
    const cleanup = await request.post('/__local-test/cleanup-r2-orphans');
    expect(cleanup.ok(), await cleanup.text()).toBe(true);
    expect(await cleanup.json()).toEqual({ deleted: 1 });
    expect(await r2Keys(request)).toEqual(keysBefore);
  } finally {
    await context.close();
  }
});

test('Daily saves and local-mode uploads create filterable summaries that accept notes', async ({ browser, request }) => {
  await reset(request);
  const alice = await browser.newContext();
  const admin = await browser.newContext();
  try {
    await login(alice, 'alice');
    await login(admin, 'admin');
    const clock = await request.post('/__local-test/daily-clock', {
      data: { now: Date.parse('2026-12-04T17:00:00.000Z') },
    });
    expect(clock.ok(), await clock.text()).toBe(true);
    const status = await alice.request.get('/api/daily', {
      headers: { 'x-roll-call-account-id': 'alice' },
    });
    const challenge = (await status.json() as { challenge: { seed: string; ruleset: SnapshotRuleset } }).challenge;
    const started = await alice.request.post('/api/daily/attempt', {
      headers: { 'x-roll-call-account-id': 'alice' },
    });
    const attemptId = (await started.json() as { attempt: { id: string } }).attempt.id;
    const daily = await dailySnapshots(challenge, 777n, 2);
    const dailyWrite = await alice.request.put('/api/daily/save', {
      headers: { 'x-roll-call-account-id': 'alice' }, data: {
        attemptId, expectedRevision: 0, expectedRunId: null, runId: daily.active.runId,
        writeId: '43000000-0000-4000-8000-000000000001', snapshot: daily.active,
      },
    });
    expect(dailyWrite.status(), await dailyWrite.text()).toBe(200);
    const dailyStatus = await alice.request.get('/api/daily', {
      headers: { 'x-roll-call-account-id': 'alice' },
    });
    expect((await dailyStatus.json() as { leaderboard: Array<{ score: string }> }).leaderboard)
      .toEqual([expect.objectContaining({ score: '777' })]);

    const snapshots = [daily.active, await localModeSnapshot('scenario'), await localModeSnapshot('tutorial')];
    for (const value of snapshots.slice(1)) {
      const archived = await alice.request.put('/api/run-archives', {
        headers: { 'x-roll-call-account-id': 'alice' }, data: { snapshot: value },
      });
      expect(archived.status(), await archived.text()).toBe(200);
    }
    for (const [index, value] of snapshots.entries()) {
      const note = await alice.request.post('/api/playtest-notes', {
        headers: { 'x-roll-call-account-id': 'alice' }, data: {
          id: `43000000-0000-4000-8000-00000000000${index + 2}`,
          runId: value.runId, scope: 'overall', round: null, screen: null,
          latestActionId: null, body: `Feedback for ${value.slot}.`, reaction: null,
        },
      });
      expect(note.status(), await note.text()).toBe(201);
    }
    for (const mode of ['daily', 'scenario', 'tutorial'] as const) {
      const filtered = await admin.request.get(`/api/admin/runs?mode=${mode}`);
      expect(filtered.status(), await filtered.text()).toBe(200);
      const runs = (await filtered.json() as { runs: Array<{ runMode: string; noteCount: number }> }).runs;
      expect(runs).toEqual([expect.objectContaining({ runMode: mode, noteCount: 1 })]);
    }
  } finally {
    await alice.close();
    await admin.close();
  }
});

test('playtest notes are retry-safe and archived runs remain explorable after active-run replacement', async ({ browser, request }) => {
  await reset(request);
  const alice = await browser.newContext();
  const bob = await browser.newContext();
  const admin = await browser.newContext();
  try {
    const aliceImage = 'http://127.0.0.1:8787/__local-test/avatar/alice.svg';
    await login(alice, 'alice', aliceImage);
    await login(bob, 'bob');
    await login(admin, 'admin');
    const first = await snapshot('explorer-first-run');
    const created = await put(alice.request, 'alice', saveBody(first,
      '41000000-0000-4000-8000-000000000001'));
    expect(created.status(), await created.text()).toBe(200);

    const page = await alice.newPage();
    await page.goto('/');
    await page.getByRole('button', { name: /Continue Free Play, Chapter 1 Round 1/i }).click();
    await page.getByRole('button', { name: 'Open menu' }).click();
    await page.getByRole('button', { name: 'Add a playtest note' }).click();
    await expect(page.getByText('What’s this feedback about?')).toBeVisible();
    const amazing = page.getByRole('button', { name: 'Amazing' });
    await expect(amazing).toHaveAttribute('aria-pressed', 'false');
    await amazing.click();
    await expect(page.getByText('This message is about something surprisingly amazing!')).toBeVisible();
    await amazing.click();
    await expect(page.getByText('Choose a reaction if you’d like.')).toBeVisible();
    await amazing.click();
    await page.getByRole('textbox', { name: 'Note' }).fill('The opening roll felt great.');
    await expect(page.getByText('28 / 500')).toBeVisible();
    await page.getByRole('button', { name: 'Save note' }).click();
    await expect(page.getByRole('dialog', { name: 'Add a playtest note' })).toBeHidden();

    const postNote = (context: BrowserContext, data: Record<string, unknown>, account = 'alice') =>
      context.request.post('/api/playtest-notes', {
        headers: { 'x-roll-call-account-id': account }, data: { runId: first.runId, ...data },
      });
    const overall = { id: '42000000-0000-4000-8000-000000000002', scope: 'overall', round: null,
      screen: null, latestActionId: null, body: 'Overall written note.', reaction: null };
    const overallSaved = await postNote(alice, overall);
    expect(overallSaved.status(), await overallSaved.text()).toBe(201);
    const overallRetry = await postNote(alice, overall);
    expect(overallRetry.status(), await overallRetry.text()).toBe(201);
    const reactionOnly = await postNote(alice, { id: '42000000-0000-4000-8000-000000000003',
      scope: 'overall', round: null, screen: null, latestActionId: null, body: '', reaction: 'confused' });
    expect(reactionOnly.status(), await reactionOnly.text()).toBe(201);
    const writtenOnly = await postNote(alice, { id: '42000000-0000-4000-8000-000000000004',
      scope: 'mid_run', round: 1, screen: 'round', latestActionId: first.committedActionId,
      body: 'Written without a reaction.', reaction: null });
    expect(writtenOnly.status(), await writtenOnly.text()).toBe(201);
    const notOwner = await postNote(bob, { ...overall, id: '42000000-0000-4000-8000-000000000005' }, 'bob');
    expect(notOwner.status()).toBe(403);

    const regularExplorer = await alice.request.get('/api/admin/runs');
    expect(regularExplorer.status()).toBe(403);
    const filtered = await admin.request.get('/api/admin/runs?hasNotes=true&reaction=confused');
    expect(filtered.status(), await filtered.text()).toBe(200);
    const listed = (await filtered.json()).runs as Array<{ runId: string; noteCount: number; testerImage: string | null }>;
    expect(listed).toEqual([expect.objectContaining({ runId: first.runId, noteCount: 4, testerImage: aliceImage })]);

    const next = await snapshot('explorer-next-run');
    const replaced = await put(alice.request, 'alice', saveBody(next,
      '41000000-0000-4000-8000-000000000002', 1, first.runId));
    expect(replaced.status(), await replaced.text()).toBe(200);
    await expect.poll(() => archiveKeys(request)).toHaveLength(2);
    const cleanup = await request.post('/__local-test/cleanup-r2-orphans');
    expect(cleanup.ok(), await cleanup.text()).toBe(true);
    await expect.poll(() => archiveKeys(request)).toHaveLength(2);

    const oldDetail = await admin.request.get(`/api/admin/runs/${encodeURIComponent(first.runId)}`);
    expect(oldDetail.status(), await oldDetail.text()).toBe(200);
    const detail = (await oldDetail.json()).run as { notes: Array<{ body: string; scope: string; round: number | null;
      screen: string | null; latestActionId: number | null }>; events: Array<{ kind: string }> };
    expect(detail.notes).toHaveLength(4);
    expect(detail.notes.find(note => note.body === 'The opening roll felt great.')).toMatchObject({
      diagnostics: {mode:'normal', accepted:first.committedActionId, durable:first.committedActionId,
        archived:expect.any(Number), width:expect.any(Number), pending:expect.any(Boolean)},
      scope: 'mid_run', round: 1, screen: 'round', latestActionId: first.committedActionId,
    });
    expect(detail.events.some(event => event.kind === 'run_started')).toBe(true);
    const adminPage = await admin.newPage();
    await adminPage.goto('/admin/runs');
    await expect(adminPage.getByRole('heading', { name: 'Run Explorer' })).toBeVisible();
    await expect(adminPage.getByRole('combobox', { name: 'Mode' })).toBeVisible();
    await expect(adminPage.getByRole('cell', { name: 'Free Play' }).first()).toBeVisible();
    await expect(adminPage.getByRole('cell', { name: 'Alice' }).first()).toBeVisible();
    const firstRunLink = adminPage.locator(`a[href="/admin/runs/${encodeURIComponent(first.runId)}"]`);
    await expect(adminPage.getByRole('row').filter({ has: firstRunLink }).getByAltText('Alice profile image')).toBeVisible();
    await firstRunLink.click();
    await expect(adminPage.getByAltText('Alice profile image')).toBeVisible();
    await expect(adminPage.getByRole('heading', { name: 'Overall feedback' })).toBeVisible();
    await expect(adminPage.getByText('Overall written note.')).toBeVisible();
    await adminPage.getByRole('switch', { name: 'Notes only' }).check();
    await expect(adminPage.getByText('Written without a reaction.')).toBeVisible();
    await expect(adminPage.getByText('Run started', { exact: false })).toBeHidden();
    const current = await alice.request.get('/api/saves/active', {
      headers: { 'x-roll-call-account-id': 'alice' },
    });
    expect((await current.json()).save.runId).toBe(next.runId);
  } finally {
    // The browser fixture tears these down together. Closing this combination
    // of three authenticated contexts serially can stall Chromium while the
    // game page still has an active Rive render loop.
  }
});

test('rejects malformed and oversized UTF-8 saves while accepting a near-limit R2 object', async ({ browser, request }) => {
  await reset(request);
  const context = await browser.newContext();
  try {
    await login(context, 'alice');
    const malformed = await put(context.request, 'alice', { nope: true });
    expect(malformed.status()).toBe(400);

    const base = await snapshot('utf8-limit');
    const near = sizedSnapshot(base, MAX_CLOUD_SAVE_SNAPSHOT_BYTES - 10_000);
    expect(utf8Bytes(JSON.stringify(near))).toBe(MAX_CLOUD_SAVE_SNAPSHOT_BYTES - 10_000);
    const started = performance.now();
    const accepted = await put(context.request, 'alice', saveBody(near,
      '20000000-0000-4000-8000-000000000001'));
    const roundTripMs = performance.now() - started;
    expect(accepted.status(), await accepted.text()).toBe(200);
    const measurement = {
      snapshotBytes: utf8Bytes(JSON.stringify(near)),
      requestRoundTripMs: Number(roundTripMs.toFixed(2)),
      d1: accepted.headers()['server-timing'],
      statements: accepted.headers()['x-roll-call-d1-statements'],
      rowsRead: accepted.headers()['x-roll-call-d1-rows-read'],
      rowsWritten: accepted.headers()['x-roll-call-d1-rows-written'],
    };
    console.log(`near-limit R2 sync: ${JSON.stringify({
      ...measurement,
      r2Reads: accepted.headers()['x-roll-call-r2-reads'],
      r2Writes: accepted.headers()['x-roll-call-r2-writes'],
      r2Deletes: accepted.headers()['x-roll-call-r2-deletes'],
    })}`);

    const over = sizedSnapshot(base, MAX_CLOUD_SAVE_SNAPSHOT_BYTES + 10_000);
    const rejected = await put(context.request, 'alice', saveBody(over,
      '20000000-0000-4000-8000-000000000002'));
    expect(utf8Bytes(JSON.stringify(saveBody(over, '20000000-0000-4000-8000-000000000002'))))
      .toBeLessThan(MAX_CLOUD_SAVE_REQUEST_BYTES);
    expect(rejected.status()).toBe(413);
    const raw = await context.request.put('/api/saves/active', {
      headers: { 'content-type': 'application/json', 'x-roll-call-account-id': 'alice' },
      data: 'x'.repeat(MAX_CLOUD_SAVE_REQUEST_BYTES + 1),
    });
    expect(raw.status()).toBe(413);
    const stillThere = await context.request.get('/api/saves/active', {
      headers: { 'x-roll-call-account-id': 'alice' },
    });
    expect((await stillThere.json()).save.revision).toBe(1);
  } finally {
    await context.close();
  }
});

test('reports an event-heavy full-bundle sync and resumes an open Special Offer in a fresh browser', async ({ browser, request }) => {
  await reset(request);
  const source = await browser.newContext();
  const destination = await browser.newContext();
  try {
    await login(source, 'offer-player');
    const long = await snapshot('event-heavy-measurement', { actions: 2_000 });
    const started = performance.now();
    const longWrite = await put(source.request, 'offer-player', saveBody(long,
      '30000000-0000-4000-8000-000000000001'));
    const longRoundTripMs = performance.now() - started;
    expect(longWrite.status(), await longWrite.text()).toBe(200);
    console.log(`event-heavy R2 sync: ${JSON.stringify({
      snapshotBytes: utf8Bytes(JSON.stringify(long)),
      requestRoundTripMs: Number(longRoundTripMs.toFixed(2)),
      d1: longWrite.headers()['server-timing'],
      statements: longWrite.headers()['x-roll-call-d1-statements'],
      rowsRead: longWrite.headers()['x-roll-call-d1-rows-read'],
      rowsWritten: longWrite.headers()['x-roll-call-d1-rows-written'],
      r2Reads: longWrite.headers()['x-roll-call-r2-reads'],
      r2Writes: longWrite.headers()['x-roll-call-r2-writes'],
      r2Deletes: longWrite.headers()['x-roll-call-r2-deletes'],
    })}`);

    const offer = await snapshot('worker-special-offer', { offer: true });
    const offerWrite = await put(source.request, 'offer-player', saveBody(offer,
      '30000000-0000-4000-8000-000000000002', 1, long.runId));
    expect(offerWrite.status(), await offerWrite.text()).toBe(200);
    await login(destination, 'offer-player');
    const page = await destination.newPage();
    await page.goto('/');
    await page.getByRole('button', { name: /Continue Free Play, Chapter 1 Round 3/i }).click();
    const card = page.getByLabel('Care Package, Common Special Offer');
    await expect(card).toBeVisible();
    await card.getByRole('button', { name: 'CHOOSE' }).click();

    await expect.poll(async () => {
      const response = await destination.request.get('/api/saves/active', {
        headers: { 'x-roll-call-account-id': 'offer-player' },
      });
      const cloud = (await response.json()).save as { snapshot: PortableRunSnapshot };
      const repository = new MemoryRunRepository();
      await repository.importSnapshot(cloud.snapshot, { replaceExisting: false });
      const state = (await repository.load('normal'))!.session.state;
      return {
        rerolls: state.specialOfferEffects.carePackageRerolls,
        accepts: state.actionJournal.filter(action => action.type === 'CHOOSE_SPECIAL_OFFER').length,
      };
    }).toEqual({ rerolls: 3, accepts: 1 });

    await page.reload();
    const accountButton = page.getByRole('button', { name: 'Offer Player account' });
    await accountButton.hover();
    await expect(page.getByRole('tooltip')).toContainText('Saved to cloud');
  } finally {
    await source.close();
    await destination.close();
  }
});

test('restores a partially claimed Item reward to a fresh device through D1 and R2', async ({ browser, request }) => {
  await reset(request);
  const account = 'item-reward-player';
  const source = await browser.newContext();
  const destination = await browser.newContext();
  async function remoteState() {
    const response = await destination.request.get('/api/saves/active', { headers: { 'x-roll-call-account-id': account } });
    const { save } = await response.json();
    const repo = new MemoryRunRepository();
    await repo.importSnapshot(save.snapshot, { replaceExisting: false });
    return (await repo.load('normal'))!.session.state;
  }
  try {
    await login(source, account);
    await login(destination, account);
    const initial = newRun('local-worker-item-reward');
    new Resolver(initial.state).openItemReward({ source: 'quest', heading: 'QUEST REWARDS', allowance: 2, continuation: 'openShop' });
    const repo = new MemoryRunRepository();
    await repo.commit('normal', initial.session, [chunkForResolution(initial.state, null, null, 0)]);
    const seed = (await repo.exportSnapshot('normal'))!;
    const upload = await put(source.request, account, saveBody(seed, '30000000-0000-4000-8000-000000000010'));
    expect(upload.ok(), await upload.text()).toBe(true);
    const first = await source.newPage();
    await first.goto('/');
    await first.getByRole('button', { name: /Continue Free Play, Chapter/ }).click();
    await first.locator('.special-offer-card').nth(1).getByRole('button', { name: 'TAKE', exact: true }).click();
    const offers = initial.state.specialOffer!.offers;
    await expect.poll(async () => (await remoteState()).specialOffer?.reward?.claimedOfferIds).toEqual([offers[1].id]);
    const second = await destination.newPage();
    await second.goto('/');
    await second.getByRole('button', { name: /Continue Free Play, Chapter/ }).click();
    await expect(second.locator('.special-offer-heading')).toContainText('Choose 1 more Item');
    const cards = second.locator('.special-offer-card');
    await expect(cards.nth(1).getByRole('button', { name: 'TAKEN' })).toBeDisabled();
    await cards.nth(0).getByRole('button', { name: 'TAKE', exact: true }).click();
    await expect.poll(async () => (await remoteState()).phase).toBe('shop');
    const finished = await remoteState();
    expect(finished.itemInventory.slots.filter(item => item?.state === 'held')).toHaveLength(2);
    expect(finished.specialOfferRepetition.recentAccepted).toHaveLength(2);
    expect(finished.historyV2.filter(event => event.kind === 'shop_transaction' &&
      event.transaction.type === 'item_reward_completed')).toHaveLength(1);
  } finally {
    await source.close();
    await destination.close();
  }
});

test('restores Cargo counters, transformed components and a failed delivery across two local Worker sessions', async ({browser, request}) => {
  await reset(request);
  const account = 'cargo-delivery-player';
  const source = await browser.newContext(), destination = await browser.newContext();
  try {
    await login(source, account); await login(destination, account);
    const root = cargoFixture('cargoBreak');
    const held = dispatch(root.state,{type:'MANUAL_REROLL',dieIds:[1]});
    const broken = dispatch(held.state,{type:'PLAY',hand:'twos',dieIds:[2]});
    expect(broken.state.quests?.contracts[0].stage).toBe('failed');
    const sender = new MemoryRunRepository(), receiver = new MemoryRunRepository();
    await sender.commit('normal',broken.session,[root.ledgerChunk,held.ledgerChunk,broken.ledgerChunk]);
    const response = await put(source.request,account,saveBody((await sender.exportSnapshot('normal'))!,crypto.randomUUID()));
    expect(response.ok(), await response.text()).toBe(true);
    const restored = await destination.request.get('/api/saves/active',{headers:{'x-roll-call-account-id':account}});
    expect(restored.ok()).toBe(true);
    await receiver.importSnapshot((await restored.json()).save.snapshot,{replaceExisting:false});
    const state = (await receiver.load('normal'))!.session.state;
    expect(state.diceInventory).toEqual(broken.state.diceInventory);
    expect(state.dieRoundState).toEqual(broken.state.dieRoundState);
    expect(state.quests).toEqual(broken.state.quests);
  } finally {
    await Promise.all([source.close(),destination.close()]);
  }
});

for (const [revision, payment] of [[5, 150], [6, 100]] as const) {
  test('hands over a cloud-restored revision ' + revision + ' Caravan shipment exactly once', async ({browser,request}) => {
    await reset(request);
    const account = 'caravan-handover';
    const first = await browser.newContext(), second = await browser.newContext();
    try {
      await login(first,account); await login(second,account);
      const steps=caravanScenario('caravanCursed', revision);
      const pending=steps.at(-1)!.state, quest=pending.quests!.contracts.at(-1)!;
      expect(quest.settlementGold).toBe(payment);
      const review=dispatch(pending,questCommand(quest,'REVIEW_HANDOVER'));
      const repo=new MemoryRunRepository();
      await repo.commit('normal',review.session,[...steps.map(step=>step.ledgerChunk),review.ledgerChunk]);
      const published=await put(first.request,account,saveBody((await repo.exportSnapshot('normal'))!,crypto.randomUUID()));
      expect(published.ok(),await published.text()).toBe(true);
      const page=await second.newPage();
      await page.goto('/');
      await page.getByRole('button',{name:/Continue Free Play, Chapter/}).click();
      await page.getByRole('button',{name:'Confirm handover',exact:true}).click();
      await page.getByRole('button',{name:'SKIP REWARD',exact:true}).click();
      await page.getByRole('dialog',{name:'Skip this reward?'}).getByRole('button',{name:'SKIP REWARD',exact:true}).click();
      await expect.poll(async()=>{
        const response=await first.request.get('/api/saves/active',{headers:{'x-roll-call-account-id':account}});
        const other=new MemoryRunRepository();
        await other.importSnapshot((await response.json()).save.snapshot,{replaceExisting:false});
        const s=(await other.load('normal'))!.session.state;
        return [s.phase,s.gold,s.quests!.favor.caravan,s.quests!.contracts.at(-1)!.settlement?.id,
          quest.delivery!.quote!.dice.filter(d=>s.diceInventory.instances[d.id]).length,s.shop?.visitId];
      }).toEqual(['shop',pending.gold+payment,1,quest.id+'/settled',0,pending.shop!.visitId]);
    } finally { await Promise.all([first.close(),second.close()]); }
  });
}

test('confirms only the selected Collector specimens after a cross-device restore',async({browser,request})=>{
  await reset(request);
  const account='collector-selected', first=await browser.newContext(), second=await browser.newContext();
  try {
    await login(first,account);await login(second,account);
    const steps=collectorScenario('collectorForged'), s=steps.at(-1)!.state, q=s.quests!.contracts[0];
    const [give,keep]=q.collection!.review!.dice;
    const selected=dispatch(s,{...questCommand(q,'SELECT_SPECIMEN'),dieId:give.id});
    const review=dispatch(selected.state,questCommand(selected.state.quests!.contracts[0],'REVIEW_HANDOVER'));
    const repo=new MemoryRunRepository();
    await repo.commit('normal',review.session,[...steps,selected,review].map(step=>step.ledgerChunk));
    const uploaded=await put(first.request,account,saveBody((await repo.exportSnapshot('normal'))!,crypto.randomUUID()));
    expect(uploaded.ok(),await uploaded.text()).toBe(true);
    const page=await second.newPage();await page.goto('/');
    await page.getByRole('button',{name:/Continue Free Play, Chapter/}).click();
    await expect(page.getByRole('dialog',{name:/collector quest/i})).toContainText('15 Gold');
    await page.getByRole('button',{name:'Confirm handover',exact:true}).click();
    await expect.poll(async()=>{
      const result=await first.request.get('/api/saves/active',{headers:{'x-roll-call-account-id':account}});
      const copy=new MemoryRunRepository();
      await copy.importSnapshot((await result.json()).save.snapshot,{replaceExisting:false});
      const final=(await copy.load('normal'))!.session.state;
      return [final.phase,final.gold,final.quests!.contracts[0].stage,!!final.diceInventory.instances[give.id],
        !!final.diceInventory.instances[keep.id],final.quests!.favor.collector,final.shop?.visitId];
    }).toEqual(['shop',s.gold+15,'unsuccessful',false,true,0,s.nextShopVisitId]);
  } finally { await Promise.all([first.close(),second.close()]); }
});

test('restores a single committed Chapter Hexer and continues on another device', async ({browser,request}) => {
  await reset(request);
  const account = 'cloud-chapter-hexer';
  const first = await browser.newContext(), second = await browser.newContext();
  try {
    await login(first,account); await login(second,account);
    const shop=hexerChapterStart('hexerFull');
    const pending=dispatch(shop.state,{type:'NEXT_CHAPTER'});
    const encounter=pending.state.hexer.pendingEncounter!;
    const reveal=dispatch(pending.state,{type:'START_HEXER_PRESENTATION',encounterId:encounter.id});
    const repo=new MemoryRunRepository();
    await repo.commit('normal',reveal.session,[shop.ledgerChunk,pending.ledgerChunk,reveal.ledgerChunk]);
    const uploaded=await put(first.request,account,saveBody((await repo.exportSnapshot('normal'))!,crypto.randomUUID()));
    expect(uploaded.ok(),await uploaded.text()).toBe(true);
    const page=await second.newPage();
    await page.goto('/'); await page.getByRole('button',{name:/Continue Free Play, Chapter/}).click();
    await expect(page.getByTestId('hexer-reveal')).toBeVisible();
    await expect(page.getByTestId('hexer-encounter')).toHaveAttribute('data-encounter-id',encounter.id);
    await page.getByTestId('hexer-continue').click();
    await expect(page.getByTestId('run-map-transition')).toBeVisible();
    await page.getByTestId('run-action-row').getByRole('button',{name:'Continue',exact:true}).click();
    await expect(page.getByTestId('manual-reroll')).toBeVisible();
    await page.reload(); await page.getByRole('button',{name:/Continue Free Play, Chapter/}).click();
    await expect(page.getByTestId('hexer-reveal')).toHaveCount(0);
    await expect(page.getByTestId('manual-reroll')).toBeVisible();
  } finally {await Promise.all([first.close(),second.close()]);}
});

test('continues a partial Vault reserve on a second device', async ({browser,request}) => {
  await reset(request);
  const account = 'cloud-treasury';
  const a = await browser.newContext(), b = await browser.newContext();
  try {
    await login(a,account); await login(b,account);
    const {state} = kingdomFixture('clockwork','treasury',false,'vault');
    const initial = chunkForResolution(state,null,null,0);
    const bought = dispatch(state,{type:'BUY_VAULT_REROLL',attemptKey:state.treasury!.attemptKey,purchases:0});
    expect(bought.error).toBeUndefined();
    const repo = new MemoryRunRepository();
    await repo.commit('normal',bought.session,[initial,bought.ledgerChunk]);
    const uploaded = await put(a.request,account,saveBody((await repo.exportSnapshot('normal'))!,crypto.randomUUID()));
    expect(uploaded.ok(),await uploaded.text()).toBe(true);
    const page = await b.newPage();
    await page.goto('/');
    await page.getByRole('button',{name:/Continue Free Play, Chapter/}).click();
    const status = page.getByTestId('boss-panel');
    await expect(status).toContainText('20 / 25 Gold');
    await page.getByRole('button',{name:'Buy Reroll · 5G from reserve'}).click();
    await expect(status).toContainText('15 / 25 Gold');
    await expect(page.getByTestId('stat-gold')).toContainText(String(state.gold));
    await page.reload(); await page.getByRole('button',{name:/Continue Free Play, Chapter/}).click();
    await expect(status).toContainText('15 / 25 Gold');
  } finally { await a.close(); await b.close(); }
});

test('restores an unclaimed Hunter Pelt on a second device and commits one incoming sale', async ({browser,request}) => {
  await reset(request);
  const account = 'cloud-hunter';
  const a = await browser.newContext(), b = await browser.newContext();
  try {
    await login(a,account); await login(b,account);
    const steps = hunterScenario('huntFull'), state = steps.at(-1)!.state;
    const pending = dispatch(state,hunterPlay(state)!);
    const repo = new MemoryRunRepository();
    await repo.commit('normal',pending.session,[...steps.map(step=>step.ledgerChunk),pending.ledgerChunk]);
    const uploaded = await put(a.request, account, saveBody((await repo.exportSnapshot('normal'))!, crypto.randomUUID()));
    expect(uploaded.ok(), await uploaded.text()).toBe(true);
    const page = await b.newPage();
    await page.goto('/');
    await page.getByRole('button',{name:/Continue Free Play, Chapter/}).click();
    await page.getByRole('button',{name:'Sell incoming Pelt · 10G'}).click();
    await expect(page.getByTestId('stat-gold')).toContainText(String(state.gold + 10));
    await page.reload();
    await page.getByRole('button',{name:/Continue Free Play, Chapter/}).click();
    await expect(page.locator('[data-prey="captured"]')).toBeVisible();
    await expect(page.getByTestId('pelt-decision')).toHaveCount(0);
    await expect(page.getByTestId('stat-gold')).toContainText(String(state.gold + 10));
  } finally { await Promise.all([a.close(),b.close()]); }
});

test('restores a partial Quest reward and its Item sale on a second device', async ({ browser, request }) => {
  await reset(request);
  const account = 'cloud-item-sale';
  const first = await browser.newContext(), second = await browser.newContext();
  try {
    await login(first, account);
    await login(second, account);
    const steps = [itemSaleStart('saleQuest')];
    const state = () => steps.at(-1)!.state;
    const act = (action: Action) => {
      const step = dispatch(state(), action);
      expect(step.error).toBeUndefined();
      steps.push(step);
    };
    const offers = state().specialOffer!.offers;
    for (const offer of offers.slice(0, 2)) {
      act({ type: 'CHOOSE_SPECIAL_OFFER', offerId: offer.id, scope: itemRewardScope(state().specialOffer!) });
    }
    const sold = state().itemInventory.slots[2]!;
    act({ type: 'CONFIRM_ITEM_REPLACEMENT', offerId: offers[1].id, replacedItemId: sold.id, scope: itemRewardScope(state().specialOffer!) });
    const repo = new MemoryRunRepository();
    await repo.commit('normal', steps.at(-1)!.session, steps.map(step => step.ledgerChunk));
    const uploaded = await put(first.request, account, saveBody((await repo.exportSnapshot('normal'))!, crypto.randomUUID()));
    expect(uploaded.ok(), await uploaded.text()).toBe(true);
    const page = await second.newPage();
    await page.goto('/');
    await page.getByRole('button', {name:/Continue Free Play, Chapter/}).click();
    await expect(page.getByRole('button', { name: 'TAKEN', exact: true })).toHaveCount(2);
    await expect(page.getByTestId('stat-gold')).toContainText(String(state().gold));
    await page.getByRole('button', {name:'Skip Remaining'}).click();
    await page.getByRole('dialog', {name:'Skip remaining Items?'}).getByRole('button',{name:'Skip Remaining'}).click();
    await expect.poll(async () => {
      const response = await first.request.get('/api/saves/active', {headers:{'x-roll-call-account-id':account}});
      const restored = new MemoryRunRepository();
      await restored.importSnapshot((await response.json()).save.snapshot, {replaceExisting:false});
      const final = (await restored.load('normal'))!.session.state;
      return [final.phase, final.gold, final.itemInventory.slots, final.stats.goldBySource.itemSale];
    }).toEqual(['shop', state().gold, state().itemInventory.slots, state().stats.goldBySource.itemSale]);
  } finally { await Promise.all([first.close(), second.close()]); }
});

test('restores a Chapter-end Flame investment on another device', async ({browser,request})=>{
  await reset(request);
  const account='inferno-investment';
  const source=await browser.newContext(), destination=await browser.newContext();
  try {
    await login(source,account);await login(destination,account);
    let state=newRun('cloud-inferno-invest').state;
    state.round=6;
    const resolver=new Resolver(state);
    resolver.startRound();state.score=state.target;resolver.evaluate();resolver.continueRoundSummary();
    state.gold=150;state.shop!.stage=availableShopStages(state).at(-1)!;state.shop!.exitUnlocked=true;
    const initial=chunkForResolution(state,null,null,0);
    const chunks=[initial];
    function act(action:Action){
      const result=dispatch(state,state.infernoVisit?{...action,infernoActionId:state.nextActionId}:action);
      expect(result.error).toBeUndefined();chunks.push(result.ledgerChunk);state=result.state;
    }
    act({type:'NEXT_CHAPTER'});act({type:'ADVANCE_INFERNO_VISIT',chapter:1,stage:'intro'});
    act({type:'CHOOSE_FLAME',offerId:state.flameSelection!.offers[0].id});
    const repo=new MemoryRunRepository();
    await repo.commit('normal',sessionForState(state),chunks);
    const upload=await put(source.request,account,saveBody((await repo.exportSnapshot('normal'))!,crypto.randomUUID()));
    expect(upload.ok(),await upload.text()).toBe(true);
    const page=await destination.newPage();await page.goto('/');
    await page.getByRole('button',{name:/Continue Free Play, Chapter/}).click();
    await page.getByRole('slider',{name:'Gold to invest'}).press('End');
    await page.getByRole('button',{name:/Stoke Flame · 100G/}).click();
    await expect(page.getByTestId('chapter-inferno')).toContainText('50G remaining');
    await expect.poll(async()=>{
      const res=await source.request.get('/api/saves/active',{headers:{'x-roll-call-account-id':account}});
      const remote=new MemoryRunRepository();await remote.importSnapshot((await res.json()).save.snapshot,{replaceExisting:false});
      const latest=(await remote.load('normal'))!.session.state;
      return [latest.infernoVisit?.stage,latest.gold,latest.flameSlots[0]?.stage,latest.temper];
    }).toEqual(['closing',50,'bonfire',state.temper+10]);
  } finally {await Promise.all([source.close(),destination.close()]);}
});

for (const owner of ['fixture','collector'] as const) test('restores a committed '+owner+' Quest receipt and its remaining selection through the local Worker', async ({ browser, request }) => {
  await reset(request);
  const account = 'quest-settlement-'+owner;
  const source = await browser.newContext(), destination = await browser.newContext();
  try {
    await login(source, account);
    await login(destination, account);
    const steps = owner === 'collector' ? collectorScenario('collectorRewards') : partialQuestRewardFixture();
    const partial = steps.at(-1)!;
    const repo = new MemoryRunRepository();
    await repo.commit('normal', partial.session, steps.map(step => step.ledgerChunk));
    const snapshot = (await repo.exportSnapshot('normal'))!;
    const response = await put(source.request, account, saveBody(snapshot, crypto.randomUUID()));
    expect(response.ok(), await response.text()).toBe(true);
    const page = await destination.newPage();
    await page.goto('/');
    await page.getByRole('button', {name:/Continue Free Play, Chapter/}).click();
    await expect(page.getByRole('button',{name:'TAKEN',exact:true})).toBeDisabled();
    if (owner === 'collector') {
      await page.getByRole('button',{name:'Skip Remaining'}).click();
      await page.getByRole('dialog',{name:'Skip remaining Items?'}).getByRole('button',{name:'Skip Remaining'}).click();
    } else await page.getByRole('button',{name:'TAKE',exact:true}).first().click();
    await expect.poll(async () => {
      const res = await source.request.get('/api/saves/active', {headers:{'x-roll-call-account-id':account}});
      const stored = new MemoryRunRepository();
      await stored.importSnapshot((await res.json()).save.snapshot, {replaceExisting:false});
      const state = (await stored.load('normal'))!.session.state;
      const q = state.quests!.contracts.at(-1)!;
      return {phase:state.phase, stage:q.stage, receipt:q.settlement, favor:state.quests!.favor, gold:state.gold};
    }).toEqual({phase:'shop', stage:'completed', receipt:partial.state.quests!.contracts[0].settlement,
      favor:partial.state.quests!.favor, gold:partial.state.gold});
  } finally {
    await Promise.all([source.close(),destination.close()]);
  }
});

test('replays Daily Run actions in the Worker, resumes RNG state, and seals progress at cutoff', async ({ browser, request }) => {
  await reset(request);
  const context = await browser.newContext();
  try {
    await login(context, 'daily-player');
    const setClock = await context.request.post('/__local-test/daily-clock', {
      data: { now: Date.parse('2027-01-15T17:00:00Z') },
    });
    expect(setClock.ok(), await setClock.text()).toBe(true);
    const challengeResponse = await context.request.post('/__local-test/daily-challenge');
    expect(challengeResponse.ok(), await challengeResponse.text()).toBe(true);
    const challenge = (await challengeResponse.json() as { challenge: {
      id: string; seed: string; cutoffAt: number;
    } }).challenge;
    const start = await context.request.post('/__local-test/daily-start', { data: { challengeId: challenge.id } });
    expect(start.ok(), await start.text()).toBe(true);

    const browserInitial = newRun(challenge.seed);
    const first: Action = { type: 'MANUAL_REROLL', dieIds: [browserInitial.state.dice[0].id] };
    const batch = { batchId: 'worker-before-cutoff', firstActionOrdinal: 0, actions: [first] };
    const submitted = await context.request.post('/__local-test/daily-actions', {
      data: { challengeId: challenge.id, batch },
    });
    expect(submitted.ok(), await submitted.text()).toBe(true);
    const submittedBody = await submitted.json() as { receipt: { status: string; acceptedActionCount: number } };
    const accepted = submittedBody.receipt;
    expect(accepted).toMatchObject({ status: 'accepted', acceptedActionCount: 1 });

    const resume = await context.request.post('/__local-test/daily-resume', {
      data: { challengeId: challenge.id },
    });
    const transported = (await resume.json() as { snapshot: PortableRunSnapshot }).snapshot;
    const fresh = new MemoryRunRepository();
    await fresh.importSnapshot(transported, { replaceExisting: false });
    const restored = (await fresh.load('normal'))!.session.state;
    const browserAfterFirst = dispatch(browserInitial.state, first).state;
    expect(restored.dice.map(die => die.value)).toEqual(browserAfterFirst.dice.map(die => die.value));
    const next: Action = { type: 'MANUAL_REROLL', dieIds: [restored.dice[1].id] };
    expect(dispatch(restored, next).state.dice.map(die => die.value))
      .toEqual(dispatch(browserAfterFirst, next).state.dice.map(die => die.value));

    const actions = dailyActionStream(challenge.seed, 250);
    expect(actions.length).toBeGreaterThan(30);
    const earlyMeasurementResponse = await context.request.post('/__local-test/daily-measure', {
      data: { challengeId: challenge.id, actions: actions.slice(0, 12), checkpointActionCount: 10 },
    });
    expect(earlyMeasurementResponse.ok(), await earlyMeasurementResponse.text()).toBe(true);
    const measurementResponse = await context.request.post('/__local-test/daily-measure', {
      data: { challengeId: challenge.id, actions,
        checkpointActionCount: Math.max(0, actions.length - 10) },
    });
    expect(measurementResponse.ok(), await measurementResponse.text()).toBe(true);
    const earlyMeasurement = (await earlyMeasurementResponse.json() as { measurement: unknown }).measurement;
    const measurement = (await measurementResponse.json() as { measurement: unknown }).measurement;
    console.log(`daily verifier Worker replay: ${JSON.stringify({ early: earlyMeasurement, long: measurement })}`);

    const travelChallengeResponse = await context.request.post('/__local-test/daily-challenge', {
      data: { fixture: 'time-travel' },
    });
    const travelChallenge = (await travelChallengeResponse.json() as { challenge: { id: string } }).challenge;
    await context.request.post('/__local-test/daily-start', { data: { challengeId: travelChallenge.id } });
    const travel = await context.request.post('/__local-test/daily-actions', { data: {
      challengeId: travelChallenge.id,
      batch: { batchId: 'worker-time-travel', firstActionOrdinal: 0,
        actions: [{ type: 'CHOOSE_SPECIAL_OFFER', offerId: 77 }] },
    } });
    expect(travel.ok(), await travel.text()).toBe(true);
    const travelResume = await context.request.post('/__local-test/daily-resume', {
      data: { challengeId: travelChallenge.id },
    });
    const travelSnapshot = (await travelResume.json() as { snapshot: PortableRunSnapshot }).snapshot;
    const travelRepository = new MemoryRunRepository();
    await travelRepository.importSnapshot(travelSnapshot, { replaceExisting: false });
    expect((await travelRepository.load('normal'))!.session.state).toMatchObject({
      round: 7, phase: 'round', handLevels: { ones: 8 },
    });

    await context.request.post('/__local-test/daily-clock', { data: { now: challenge.cutoffAt + 1 } });
    const retry = await context.request.post('/__local-test/daily-actions', {
      data: { challengeId: challenge.id, batch },
    });
    expect((await retry.json() as { receipt: unknown }).receipt).toEqual(submittedBody.receipt);
    const late = await context.request.post('/__local-test/daily-actions', {
      data: { challengeId: challenge.id, batch: {
        batchId: 'worker-after-cutoff', firstActionOrdinal: 1, actions: [next],
      } },
    });
    expect((await late.json() as { receipt: { status: string; acceptedActionCount: number } }).receipt)
      .toMatchObject({ status: 'after_cutoff', acceptedActionCount: 1 });
  } finally {
    await context.close();
  }
});

test('a second device restores a Bootleg snapshot, earned appreciation and spent copied restraints', async ({browser, request}) => {
  await reset(request);
  const source = await browser.newContext(), destination = await browser.newContext();
  try {
    await login(source, 'alice');
    await login(destination, 'alice');
    const state = newRun('contraband-cloud-transfer').state;
    const [holder, neighbor] = rosterDice(state);
    holder.effects = [createDieEffect(holder.id, 'bootleg', 2)];
    neighbor.effects = [createDieEffect(neighbor.id, 'blackMarket'), createDieEffect(neighbor.id, 'heavyCargo')];
    new Resolver(state).startRound();
    state.target = 1000000n;
    for (const die of state.dice) die.value = die.id === holder.id ? 2 : 3;
    const acquired = dispatch(state, {type:'PLAY', hand:'twos', dieIds:[holder.id]});
    const released = dispatch(acquired.state, {type:'MANUAL_REROLL', dieIds:[holder.id]});
    expect(released.error).toBeUndefined();
    const repo = new MemoryRunRepository();
    await repo.commit('normal', released.session, [chunkForResolution(state,null,null,0), acquired.ledgerChunk, released.ledgerChunk]);
    const snapshot = (await repo.exportSnapshot('normal'))!;
    const response = await put(source.request, 'alice', saveBody(snapshot, crypto.randomUUID()));
    expect(response.ok(), await response.text()).toBe(true);
    const remote = await destination.request.get('/api/saves/active', {headers:{'x-roll-call-account-id':'alice'}});
    const second = new MemoryRunRepository();
    await second.importSnapshot((await remote.json()).save.snapshot, {replaceExisting:false});
    const resumed = (await second.load('normal'))!.session.state;
    expect(resumed.diceInventory.instances[holder.id]).toMatchObject({blackMarketAppreciation:20, bootlegCopy:{sourceId:neighbor.id}});
    expect(resumed.dieRoundState[holder.id].effects[holder.id + ':heavyCargo'].invocationsRemaining).toBe(1);
    const reroll: Action = {type:'MANUAL_REROLL', dieIds:[holder.id]};
    expect(dispatch(resumed, reroll).ledgerChunk)
      .toEqual(dispatch(released.state, reroll).ledgerChunk);
  } finally { await source.close(); await destination.close(); }
});

import {recoveryFixture} from '../src/dev/integratedFixtures'
import {fixtureChunks} from '../src/dev/battleRecovery'
import {openBattle,restoreBattle,acceptedBattleCommand,acknowledgeBattle} from '../src/game/battlePersistence'
import {battlePlays} from '../src/game/battleAvailability'
import {observeBattle} from '../src/game/npcObservation'
import {planNpc} from '../src/game/npcController'
import {unlockFixtureShop} from '../src/dev/kingdoms/fixtures'
import {currentQuest} from '../src/game/quests'
import type {BattleAction,CompetitiveBattle} from '../src/game/battle'

for(const [name,count] of [
 ['trial',0],['afterFlurry',1],['stand',1],['reroll',1],['formation',2],['pelt',1],
 ['chapter',2],['retry',10],['interceptEscape',1],['delivery',10]
] as const)test('integrated battle cross-device '+name,async({browser,request})=>{
 await reset(request)
 const a=await browser.newContext(),d=await browser.newContext()
 try{
 await login(a,'alice');await login(d,'alice')
 const {run,launch}=recoveryFixture(name)
 const repo=new MemoryRunRepository()
 await repo.commit('normal',sessionForState(run),fixtureChunks(run))
 const {battle,resolution}=openBattle(run,launch)
 await repo.commit('normal',resolution.session,[resolution.ledgerChunk])
 function move(s:GameState,b:CompetitiveBattle){
 const board=b.inspect(b.active).board
 const q=currentQuest({quests:b.inspect('human').quests})
 const plays=battlePlays(board)
 const action:BattleAction=b.active==='opponent'?planNpc(observeBattle(b),launch.controller).action:
 q?.hunt?.pendingRound?{type:'RESOLVE_PELT',questId:q.id,round:q.hunt.pendingRound,decision:'sell'}:
 name==='interceptEscape'?{type:'ACTIVATE_ITEM',itemId:board.itemInventory.slots.find(i=>i?.type==='escapeRope')!.id}:
 plays.find(p=>p.hand==='chance')??plays[0]
 const command=b.command(action)
 expect(b.submit(command).error).toBeFalsy()
 return acceptedBattleCommand(s,b,command)
 }
 for(let i=0;i<count&&!battle.result;i++){
 const step=move(run,battle)
 await repo.commit('normal',step.session,[step.ledgerChunk])
 }
 const snap=(await repo.exportSnapshot('normal'))!
 const upload=await put(a.request,'alice',saveBody(snap,crypto.randomUUID()))
 expect(upload.ok(),await upload.text()).toBe(true)
 const remote=await d.request.get('/api/saves/active',{headers:{'x-roll-call-account-id':'alice'}})
 const second=new MemoryRunRepository()
 await second.importSnapshot((await remote.json()).save.snapshot,{replaceExisting:false})
 let s=(await second.load('normal'))!.session.state
 expect(s.battleJournal).toEqual(run.battleJournal)
 if(!battle.result){
 const b=restoreBattle(s)
 expect([b.active,b.sequence,b.turn,b.ap,b.required]).toEqual([battle.active,battle.sequence,battle.turn,battle.ap,battle.required])
 const next=move(s,b)
 expect(next.ledgerChunk).toEqual(move(run,battle).ledgerChunk)
 if(name==='stand')expect(b.required).toBe(0n)
 await second.commit('normal',next.session,[next.ledgerChunk])
 }else{
 const id=battle.result.id
 const ack=acknowledgeBattle(s,id)
 await second.commit('normal',ack.session,[ack.ledgerChunk])
 expect(()=>acknowledgeBattle(s,id)).toThrow()
 if(name==='retry'){
 unlockFixtureShop(s)
 openBattle(s,launch)
 expect(restoreBattle(s).sequence).toBe(0)
 expect(s.lives).toBe(2)
 }
 if(name==='interceptEscape')expect(dispatch(s,{type:'NEXT_ROUND'}).state.round).toBe(2)
 if(name==='delivery'){
 function advance(action:Action){
 const next=dispatch(s,action)
 expect(next.error).toBeFalsy()
 s=next.state
 }
 advance({type:'CONTINUE_ROUND_SUMMARY'})
 advance(questCommand(currentQuest(s)!,'REVIEW_HANDOVER'))
 advance(questCommand(currentQuest(s)!,'SETTLE_QUEST'))
 advance({type:'SKIP_SPECIAL_OFFER',scope:itemRewardScope(s.specialOffer!)})
 unlockFixtureShop(s)
 advance({type:'NEXT_CHAPTER'})
 expect(s.infernoVisit?.stage).toBe('intro')
 }
 }

 if(name==='formation'||name==='chapter'||name==='stand'){
 const actions=JSON.parse(JSON.stringify(run.actionJournal))
 const send=()=>request.post('/__local-test/battle-replay',{data:{name,actions}})
 const start=Date.now()
 const valid=await send()
 expect(valid.ok(),await valid.text()).toBe(true)
 console.log('Daily Worker round trip',name,Date.now()-start,JSON.stringify(actions).length)
 actions[1].command.action={type:'DECLINE_RECOVERY'}
 expect((await send()).status()).toBe(400)
 }
 }finally{await a.close();await d.close()}
})

import {campaignStep,makeCampaign} from '../src/dev/campaign'
for(const [name,checkpoint] of [
 ['hostile','opening'],['interception','map'],['mapEscape','escaped'],['trialRetry','retry'],
 ['review','nested'],['review','parent'],['campaign','departure']
] as const)test('campaign cross-device '+checkpoint,async({browser,request})=>{
 await reset(request)
 const a=await browser.newContext(),d=await browser.newContext()
 try{
 await login(a,'alice');await login(d,'alice')
 let s=makeCampaign(name).state
 const repo=new MemoryRunRepository()
 await repo.commit('normal',sessionForState(s),fixtureChunks(s))
 const ready=()=>{
 const j=s.battleJournal
 switch(checkpoint){
 case 'opening':return j?.pending?.origin==='opening'
 case 'map':return s.routing?.gate?.stop.at==='map'
 case 'escaped':return j?.receipts.at(-1)?.result.outcome==='escape'&&!j.awaiting
 case 'retry':return !!j?.retry&&!j.awaiting
 case 'nested':return j?.pending?.origin==='review'
 case 'parent':return s.routing?.gate?.stage==='resume'&&!j?.awaiting
 case 'departure':return s.infernoVisit?.stage==='closing'
 }
 }
 for(let i=0;i<160&&!ready();i++){
 const r=campaignStep(s)
 await repo.commit('normal',r.session,[r.ledgerChunk])
 s=r.state
 }
 expect(ready()).toBeTruthy()
 const snap=(await repo.exportSnapshot('normal'))!
 const upload=await put(a.request,'alice',saveBody(snap,crypto.randomUUID()))
 expect(upload.ok(),await upload.text()).toBe(true)
 const remote=await d.request.get('/api/saves/active',{headers:{'x-roll-call-account-id':'alice'}})
 const second=new MemoryRunRepository()
 await second.importSnapshot((await remote.json()).save.snapshot,{replaceExisting:false})
 let copy=(await second.load('normal'))!.session.state
 expect(copy.routing).toEqual(s.routing)
 expect(copy.battleJournal).toEqual(s.battleJournal)
 for(let i=0;i<180&&copy.round<13;i++){
 const next=campaignStep(copy),direct=campaignStep(s)
 expect(next.ledgerChunk).toEqual(direct.ledgerChunk)
 s=direct.state;copy=next.state
 }
 expect(copy.round).toBe(13)
 const actions=JSON.parse(JSON.stringify(copy.actionJournal))
 const replay=await request.post('/__local-test/battle-replay',{data:{name,actions}})
 expect(replay.ok(),await replay.text()).toBe(true)
 }finally{await a.close();await d.close()}
})

test('ranked campaign verifies issued actions, rejects forged progression and restores the accepted prefix', async ({browser,request}) => {
  await reset(request);
  const context=await browser.newContext();
  try {
    await login(context,'alice');
    const headers={'x-roll-call-account-id':'alice'};
    const clock=async (now:number)=>request.post('/__local-test/daily-clock',{data:{now}});
    await clock(Date.parse('2026-12-22T17:00:00Z'));
    const prior=await (await context.request.get('/api/daily',{headers})).json();
    await clock(prior.challenge.cutoffAt+1);
    const active=await (await context.request.get('/api/daily',{headers})).json();
    expect(rulesRevision(active.challenge.ruleset)).toBe(21);
    await clock(active.challenge.cutoffAt+1);
    const status=await (await context.request.post('/api/daily/attempt',{headers})).json();
    expect(status.challenge.ruleset).toBe(CURRENT_RULESET);
    expect(rulesRevision(status.challenge.ruleset)).toBe(23);
    const repo=new MemoryRunRepository();
    const write=(s:PortableRunSnapshot,revision:number)=>context.request.put('/api/daily/save',{
      headers,data:{attemptId:status.attempt.id,...saveBody(s,crypto.randomUUID(),revision,revision?s.runId:null)}
    });
    let r=newRun(status.challenge.seed);
    for(let i=0;i<3;i++) {
      if(i) r=dispatch(r.state,dailyBestAction(r.state));
      expect(r.error).toBeUndefined();
      await repo.commit('daily',r.session,[r.ledgerChunk]);
      const snapshot=(await repo.exportSnapshot('daily'))!;
      const invalid=structuredClone(snapshot);
      (invalid.session.state as Record<string,unknown>).gold=99999;
      expect((await write(invalid,i)).status()).toBe(400);
      const reply=await write(snapshot,i);
      expect(reply.ok(),await reply.text()).toBe(true);
    }
    const restored=await (await context.request.get('/api/daily',{headers})).json();
    expect(restored.attempt.save.snapshot).toEqual(await repo.exportSnapshot('daily'));
    expect(restored.placement.score).toBe(runRecordsFromSnapshot(restored.attempt.save.snapshot).highestScore);
  } finally { await context.close(); }
});
