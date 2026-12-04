import { expect, test, type APIRequestContext, type BrowserContext } from '@playwright/test';
import { dispatch, newRun } from '../src/game/engine';
import { Resolver } from '../src/game/effects';
import { ledgerForState, sessionForState } from '../src/game/ledger';
import {
  MemoryRunRepository, RUN_DATABASE_NAME, RUN_DATABASE_VERSION, type PortableRunSnapshot,
} from '../src/game/runRepository';
import { MAX_CLOUD_SAVE_REQUEST_BYTES, MAX_CLOUD_SAVE_SNAPSHOT_BYTES } from '../server/accountApi';
import { SCENARIO_PROGRESS_STORAGE_KEY, SCENARIO_PROGRESS_VERSION } from '../src/game/scenarioProgress';
import { scenarioAccountProgressKey } from '../src/cloud/scenarioProgressSync';

const utf8Bytes = (value: string) => new TextEncoder().encode(value).byteLength;

async function snapshot(seed: string, options?: { offer?: boolean; actions?: number; score?: bigint; round?: number }): Promise<PortableRunSnapshot> {
  const repository = new MemoryRunRepository();
  const initial = newRun(seed, { next: () => .25 });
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
  await repository.commit('normal', sessionForState(state), chunks);
  return (await repository.exportSnapshot('normal'))!;
}

async function advanced(base: PortableRunSnapshot, dieId: number): Promise<PortableRunSnapshot> {
  const repository = new MemoryRunRepository();
  await repository.importSnapshot(base, { replaceExisting: false });
  const state = (await repository.load('normal'))!.session.state;
  const result = dispatch(state, { type: 'MANUAL_REROLL', dieIds: [dieId] });
  if (result.error) throw new Error(result.error);
  await repository.commit('normal', result.session, [result.ledgerChunk]);
  return (await repository.exportSnapshot('normal'))!;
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

async function login(context: BrowserContext, id: string, image?: string | null) {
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

test('keeps exact score and furthest round records independently across runs and browsers', async ({ browser, request }) => {
  await reset(request);
  const anonymous = await browser.newContext();
  try {
    const page = await anonymous.newPage();
    await page.goto('/');
    await expect(page.getByTestId('highest-score-record')).toHaveText('—');
    await expect(page.getByTestId('furthest-round-record')).toHaveText('—');
  } finally { await anonymous.close(); }
  const first = await browser.newContext();
  try {
    const emptyPage = await first.newPage();
    await emptyPage.goto('/');
    await expect(emptyPage.locator('.landing-records strong')).toHaveText(['—', '—']);
    await emptyPage.close();
    await login(first, 'alice');
    const huge = 10n ** 180n + 12345n;
    const scoreRun = await snapshot('record-score-run', { score: huge, round: 4 });
    const savedScore = await put(first.request, 'alice', saveBody(scoreRun,
      '45000000-0000-4000-8000-000000000001'));
    expect(savedScore.status(), await savedScore.text()).toBe(200);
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
});

test('serves the SPA, routes the API, and initializes Better Auth directly on D1', async ({ browser, request }) => {
  await reset(request);
  const root = await request.get('/');
  expect(root.ok()).toBe(true);
  expect(await root.text()).toContain('<div id="root"></div>');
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
    const signedOut = page.getByRole('button', { name: 'Sign in with Google' });
    await expect(signedOut).toBeVisible();
    await expect(signedOut.getByTestId('profile-avatar')).toHaveAttribute('data-avatar-fallback', 'true');
    await signedOut.hover();
    await expect(page.getByRole('tooltip')).toHaveText('Sign in with Google');

    const aliceImage = 'http://127.0.0.1:8787/__local-test/avatar/alice.svg';
    await login(context, 'alice', aliceImage);
    const active = await snapshot('avatar-mobile-run');
    const created = await put(context.request, 'alice', saveBody(active,
      '43000000-0000-4000-8000-000000000001'));
    expect(created.status(), await created.text()).toBe(200);
    await page.reload();
    const aliceButton = page.getByRole('button', { name: 'Alice account' });
    await expect(aliceButton.locator('img')).toHaveAttribute('src', aliceImage);
    const standaloneBox = await aliceButton.boundingBox();
    await page.getByRole('button', { name: /Continue Chapter 1 Round 1/i }).click();

    const embeddedAccount = page.getByRole('button', { name: 'Alice account' });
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
    const bobButton = page.getByRole('button', { name: 'Bob account' });
    await expect(bobButton.getByTestId('profile-avatar')).toHaveAttribute('data-avatar-fallback', 'true');
    expect((await bobButton.boundingBox())?.width).toBe(standaloneBox?.width);

    await login(context, 'offer-player', 'http://127.0.0.1:8787/__local-test/avatar/broken.svg');
    await page.reload();
    const brokenButton = page.getByRole('button', { name: 'Offer Player account' });
    await expect(brokenButton.getByTestId('profile-avatar')).toHaveAttribute('data-avatar-fallback', 'true');
    await expect(brokenButton.locator('img')).toHaveCount(0);
    expect((await brokenButton.boundingBox())?.width).toBe(standaloneBox?.width);
  } finally {
    await context.close();
  }
});

test('Scenario completions merge from guests and devices, retry, isolate accounts, and survive new runs', async ({ browser, request }) => {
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
    await firstPage.getByRole('button', { name: 'SCENARIOS', exact: true }).click();
    await expect(firstPage.getByTestId('scenario-card-short-circuit').getByLabel('Completed')).toBeVisible();

    await login(first, 'alice');
    await firstPage.reload();
    await expect.poll(() => scenarioIds(first, 'alice')).toContain('short-circuit');

    await login(fresh, 'alice');
    const freshPage = await fresh.newPage();
    await freshPage.goto('/');
    await freshPage.getByRole('button', { name: 'SCENARIOS', exact: true }).click();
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
    await firstPage.getByRole('button', { name: 'SCENARIOS', exact: true }).click();
    await expect(firstPage.getByTestId('scenario-card-house-rules').getByLabel('Completed')).toBeVisible();
    await expect.poll(() => scenarioIds(first, 'alice'), { timeout: 8_000 }).toContain('house-rules');

    await login(first, 'bob');
    await firstPage.reload();
    await firstPage.getByRole('button', { name: 'SCENARIOS', exact: true }).click();
    await expect(firstPage.getByTestId('scenario-card-house-rules').getByLabel('Completed')).toHaveCount(0);
    expect(await scenarioIds(first, 'bob')).toEqual([]);

    await login(first, 'alice');
    await firstPage.reload();
    await firstPage.getByRole('button', { name: 'SKIP TUTORIAL', exact: true }).click();
    await expect(firstPage.getByRole('button', { name: 'Open menu' })).toBeVisible();
    await firstPage.reload();
    await firstPage.getByRole('button', { name: 'SCENARIOS', exact: true }).click();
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
    await page.getByRole('button', { name: /Continue Chapter 1 Round 1/i }).click();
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
      scope: 'mid_run', round: 1, screen: 'round', latestActionId: first.committedActionId,
    });
    expect(detail.events.some(event => event.kind === 'run_started')).toBe(true);
    const adminPage = await admin.newPage();
    await adminPage.goto('/admin/runs');
    await expect(adminPage.getByRole('heading', { name: 'Run Explorer' })).toBeVisible();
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
    await page.getByRole('button', { name: /Continue Chapter 1 Round 3/i }).click();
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
