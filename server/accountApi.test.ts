import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import Database from 'better-sqlite3';
import {
  createRollCallAccountApi, createRollCallAuth, MAX_CLOUD_SAVE_REQUEST_BYTES, type RollCallAuthFacade,
} from './accountApi';
import { openRollCallDatabase, sqliteSaveParts, SqliteCloudSaveStore } from './database';
import { browserCloudSaveApi } from '../src/cloud/cloudApi';
import { SAVE_PROTOCOL, SAVE_PROTOCOL_HEADER } from '../src/cloud/saveTransfer';
import { MAX_DECODED_REQUEST_BYTES } from './saveTransfer';
import { SqliteScenarioCompletionStore } from './sqliteScenarioCompletionStore';
import { SqlitePlayerRecordStore } from './sqlitePlayerRecordStore';
import { SqliteRunArchiveStore } from './sqliteRunArchiveStore';
import { SqlitePlayerProfileStore } from './sqlitePlayerProfileStore';
import { SqliteTipProgressStore } from './sqliteTipProgressStore';
import { sqliteGamePreferences } from './gamePreferenceStore';
import { sqliteAccountWelcome } from './accountWelcome';
import { SCENARIOS } from '../src/game/scenarios';
import { dispatch, newRun } from '../src/game/engine';
import { MemoryRunRepository, type PortableRunSnapshot } from '../src/game/runRepository';

async function snapshot(seed: string, actions = 0): Promise<PortableRunSnapshot> {
  const repository = new MemoryRunRepository();
  let resolution = newRun(seed);
  await repository.commit('normal', resolution.session, [resolution.ledgerChunk]);
  for (let index = 0; index < actions; index++) {
    resolution = dispatch(resolution.state, { type: 'MANUAL_REROLL', dieIds: [index] });
    await repository.commit('normal', resolution.session, [resolution.ledgerChunk]);
  }
  return (await repository.exportSnapshot('normal'))!;
}

const auth: RollCallAuthFacade = {
  handler: async () => new Response(null, { status: 204 }),
  api: { getSession: async ({ headers }) => {
    const userId = headers.get('x-test-user');
    return userId ? { user: { id: userId, name: userId, email: `${userId}@example.test` },
      session: { id: `session-${userId}`, userId } } : null;
  } },
};

describe('Roll Call active-save API', () => {
  let database: Database.Database;
  let handler: ReturnType<typeof createRollCallAccountApi>;
  beforeEach(() => {
    database = openRollCallDatabase(':memory:');
    for (const id of ['alice', 'bob']) database.prepare(`insert into "user"
      (id, name, email, emailVerified, image, createdAt, updatedAt) values (?, ?, ?, 1, ?, ?, ?)`)
      .run(id, `${id[0].toUpperCase()}${id.slice(1)} Example`, `${id}@example.test`,
        id === 'alice' ? 'https://lh3.googleusercontent.com/a/alice=s96-c' : null, Date.now(), Date.now());
    handler = createRollCallAccountApi({ configured: true, auth, store: new SqliteCloudSaveStore(database),
      scenarioSaveStore: new SqliteCloudSaveStore(database, 'active_scenario_save'),
      saveParts: sqliteSaveParts(database),
      archiveStore: new SqliteRunArchiveStore(database),
      scenarioStore: new SqliteScenarioCompletionStore(database),
      playerRecordStore: new SqlitePlayerRecordStore(database),
      playerProfileStore: new SqlitePlayerProfileStore(database),
      tipProgressStore: new SqliteTipProgressStore(database),
      gamePreferences: sqliteGamePreferences(database),
      welcomeStore: sqliteAccountWelcome(database),
      imageFetch: async () => new Response(new Uint8Array([1, 2, 3]),
        { headers: { 'content-type': 'image/png' } }) });
  });
  afterEach(() => database.close());

  it('preserves private conquest origins independently of notification and subsequent runs', async () => {
    const profiles = new SqlitePlayerProfileStore(database);
    const facts = { highestChapterCleared: 5 };
    const now = Date.now();
    await profiles.recordProgress('alice', { facts, sourceFor: key => 'first/' + key }, now);
    await profiles.markNotificationSeen('alice', 'chapter-1', now + 1);
    await profiles.recordProgress('alice', { facts, sourceFor: () => 'later' }, now + 2);
    const profile = await profiles.owner('alice', now + 3);
    expect(profile.achievements.find(x => x.key === 'chapter-1')?.origin).toBe('first/chapter-1');
    const pending = profile.pendingNotifications.map(x => x.badgeKey);
    expect(pending).not.toContain('chapter-1');
    expect(pending).toContain('chapter-5');
    expect(JSON.stringify(await profiles.publicById(profile.playerId))).not.toContain('first/');
    expect(JSON.stringify(await profiles.owner('bob', now + 3))).not.toContain('first/');
  });

  it('acknowledges the welcome privately, once per authenticated account', async () => {
    const visit = async (user: string) => (await handler(new Request('http://roll-call.test/api/account/session',
      { headers: { 'x-test-user': user } }))).json();
    const dismiss = (user: string, accountId: string) => handler(new Request('http://roll-call.test/api/account/welcome/dismiss',
      { method: 'POST', headers: { 'x-test-user': user, 'x-roll-call-account-id': accountId } }));
    expect(await visit('')).not.toHaveProperty('welcomeDismissed');
    expect(await visit('alice')).toMatchObject({ welcomeDismissed: false });
    expect((await dismiss('', 'alice')).status).toBe(401);
    expect((await dismiss('alice', 'bob')).status).toBe(403);
    for (let i = 0; i < 2; i++) expect((await dismiss('alice', 'alice')).status).toBe(200);
    expect(await visit('alice')).toMatchObject({ welcomeDismissed: true });
    expect(await visit('bob')).toMatchObject({ welcomeDismissed: false });
    expect(database.prepare('select count(*) as n from account_welcome').get()).toEqual({ n: 1 });
  });

  it('seeds private game settings once, rejects invalid edits, and merges only changed fields', async () => {
    const prefs = (method: string, body?: unknown, user = 'alice', boundUser = user) =>
      handler(new Request('http://roll-call.test/api/account/preferences', { method,
        headers: { 'x-test-user': user, 'x-roll-call-account-id': boundUser, 'content-type': 'application/json' },
        body: body === undefined ? undefined : JSON.stringify(body) }));
    const first = { speed: 'sequenced', diceRenderer: 'classic', diceDisplay: 'numerals' };
    const other = { speed: 'instant', diceRenderer: 'animated', diceDisplay: 'pips' };
    expect((await prefs('GET', undefined, '')).status).toBe(401);
    expect((await prefs('PATCH', first, 'alice', 'bob')).status).toBe(403);
    expect(await (await prefs('GET')).json()).toEqual({ preferences: null });
    expect((await prefs('PUT', { speed: 'instant' })).status).toBe(422);
    expect(await (await prefs('PUT', first)).json()).toEqual({ preferences: first });
    expect(await (await prefs('PUT', other)).json()).toEqual({ preferences: first });
    database.prepare("update player_game_preferences set speed = 'fast' where user_id = 'alice'").run();
    expect(await (await prefs('GET')).json()).toEqual({ preferences: {...first, speed:'accelerated'} });
    expect(await (await prefs('PATCH', {speed:'accelerated'})).json()).toEqual({preferences:{...first,speed:'accelerated'}});
    expect(await (await prefs('PATCH', { speed: 'normal' })).json()).toEqual({ preferences: first });
    for (const invalid of [{}, { speed: 'slow' }, { country: 'GB' }, { diceRenderer: null }, { diceDisplay: 0 }])
      expect((await prefs('PATCH', invalid)).status).toBe(422);
    await Promise.all([prefs('PATCH', { speed: 'instant' }), prefs('PATCH', { diceDisplay: 'pips' })]);
    expect(await (await prefs('GET')).json()).toEqual({ preferences: { ...first, speed: 'instant', diceDisplay: 'pips' } });
    expect(await (await prefs('GET', undefined, 'bob')).json()).toEqual({ preferences: null });
  });

  it('projects privacy-safe public profiles and moderates duplicate display names', async () => {
    const headers = { 'x-test-user': 'alice', 'x-roll-call-account-id': 'alice' };
    const ownerResponse = await handler(new Request('http://roll-call.test/api/players/me', { headers }));
    const owner = await ownerResponse.json() as Record<string, unknown>;
    expect(owner).toMatchObject({ displayName: 'Alice Example', avatar: { source: 'google',
      themeKey: expect.stringMatching(/^die-[1-6]$/), imageUrl: expect.stringContaining('/avatar?v=') },
      avatarOptions: { googleAvailable: true, googlePreviewUrl: expect.stringContaining('/google-avatar?v=') },
      earnedBadgeKeys: [] });
    expect(owner).not.toHaveProperty('email'); expect(owner).not.toHaveProperty('image');
    expect(owner).not.toHaveProperty('userId');
    const publicResponse = await handler(new Request(`http://roll-call.test/api/players/${owner.playerId}`));
    const publicProfile = await publicResponse.json();
    expect(publicProfile).toEqual({ playerId: owner.playerId, displayName: owner.displayName,
      avatar: owner.avatar, earnedBadgeKeys: [] });
    expect(JSON.stringify(publicProfile)).not.toContain('googleusercontent.com');
    const image = await handler(new Request(`http://roll-call.test/api/players/${owner.playerId}/avatar`));
    expect(image.status).toBe(200); expect(image.headers.get('content-type')).toBe('image/png');
    const themed = await handler(new Request('http://roll-call.test/api/players/me/avatar', {
      method: 'PATCH', headers: { ...headers, 'content-type': 'application/json' },
      body: JSON.stringify({ source: 'themed', themeKey: 'bonfire' }),
    }));
    expect((await themed.json()).avatar).toEqual({ source: 'themed', themeKey: 'bonfire', imageUrl: null });
    const rejected = await handler(new Request('http://roll-call.test/api/players/me/display-name', {
      method: 'PATCH', headers: { ...headers, 'content-type': 'application/json' },
      body: JSON.stringify({ displayName: 'Roll Call Support' }),
    }));
    expect(rejected.status).toBe(422);
    const accepted = await handler(new Request('http://roll-call.test/api/players/me/display-name', {
      method: 'PATCH', headers: { ...headers, 'content-type': 'application/json' },
      body: JSON.stringify({ displayName: 'Lucky Player' }),
    }));
    expect((await accepted.json()).displayName).toBe('Lucky Player');
    database.prepare(`update "user" set name = 'Alice Renamed', updatedAt = ? where id = 'alice'`).run(Date.now() + 1);
    const preserved = await handler(new Request('http://roll-call.test/api/players/me', { headers }));
    expect((await preserved.json()).displayName).toBe('Lucky Player');
    const bobHeaders = { 'x-test-user': 'bob', 'x-roll-call-account-id': 'bob', 'content-type': 'application/json' };
    const duplicate = await handler(new Request('http://roll-call.test/api/players/me/display-name', {
      method: 'PATCH', headers: bobHeaders, body: JSON.stringify({ displayName: 'Lucky Player' }),
    }));
    expect(duplicate.status).toBe(200);
    const unavailable = await handler(new Request('http://roll-call.test/api/players/me/avatar', {
      method: 'PATCH', headers: bobHeaders, body: JSON.stringify({ source: 'google' }),
    }));
    expect(unavailable.status).toBe(422);
  });

  const request = (method: string, user: string | null, body?: unknown, path = 'active') => handler(new Request(
    'http://roll-call.test/api/saves/' + path, {
      method, headers: { ...(user ? { 'x-test-user': user } : {}),
        ...(user ? { 'x-roll-call-account-id': user } : {}),
        ...(body === undefined ? {} : { 'content-type': 'application/json' }) },
      body: body === undefined ? undefined : JSON.stringify(body),
    }));

  it('keeps Scenario and Free Play writes and revisions independent', async () => {
    const repo = new MemoryRunRepository();
    const initial = newRun('saved-scenario', undefined, { scenario: SCENARIOS[0] });
    await repo.commit('scenario', initial.session, [initial.ledgerChunk]);
    const scenario = (await repo.exportSnapshot('scenario'))!;
    const free = await snapshot('free');
    const write = (snap: PortableRunSnapshot) => ({ expectedRevision: 0, expectedRunId: null,
      writeId: crypto.randomUUID(), runId: snap.runId, snapshot: snap });
    expect((await request('PUT', 'alice', write(free))).status).toBe(200);
    expect((await request('PUT', 'alice', write(scenario), 'scenario')).status).toBe(200);
    expect((await request('PUT', 'alice', write(scenario), 'scenario')).status).toBe(409);
    expect((await request('PUT', 'alice', write(free), 'scenario')).status).toBe(400);
    expect((await request('PUT', 'alice', write(scenario))).status).toBe(400);
    expect(await (await request('GET', 'alice')).json()).toMatchObject({ save: { revision: 1, runId: free.runId } });
    expect(await (await request('GET', 'alice', undefined, 'scenario')).json()).toMatchObject({
      save: { revision: 1, runId: scenario.runId },
    });
    expect(await (await request('GET', 'bob', undefined, 'scenario')).json()).toEqual({ save: null });
  });

  it('restores an oversized standard run, reuses its acknowledged history and rejects a competing delta', async () => {
    const save = await snapshot('large-standard');
    // One large event exercises splitting across a single ledger chunk.
    Object.assign(save.chunks[0].events[0] as object, { description: '🎲'.repeat(600_000) });
    const write = { accountId: 'alice', expectedRevision: 0, expectedRunId: null, runId: save.runId,
      writeId: crypto.randomUUID(), snapshot: save };
    const received: string[] = [];
    let expired = false;
    vi.stubGlobal('fetch', async (path: string, init?: RequestInit) => {
      const headers = new Headers(init?.headers);
      headers.set('x-test-user', 'alice');
      received.push(path);
      if (path === '/api/saves/active' && !expired) {
        database.prepare('update save_upload_part set expires_at = 0').run();
        expired = true;
      }
      return handler(new Request(new URL(path, 'http://test'), { ...init, headers }));
    });
    try {
      const first = await browserCloudSaveApi.putActiveSave(write);
      expect(first.revision).toBe(1);
      expect(received.filter(path => path.includes('/parts/')).length).toBeGreaterThan(1);
      const base = await browserCloudSaveApi.getActiveSave('alice');
      expect(base?.snapshot).toEqual(save);
      const repo = new MemoryRunRepository();
      await repo.importSnapshot(save, { replaceExisting: false });
      const next = dispatch((await repo.load('normal'))!.session.state, { type: 'MANUAL_REROLL', dieIds: [2] });
      await repo.commit('normal', next.session, [next.ledgerChunk]);
      const update = { ...write, writeId: crypto.randomUUID(), expectedRevision: 1, expectedRunId: save.runId,
        snapshot: (await repo.exportSnapshot('normal'))!, base };
      received.length = 0;
      expect((await browserCloudSaveApi.putActiveSave(update)).revision).toBe(2);
      expect(received).toEqual(['/api/saves/active']);
      expect((await browserCloudSaveApi.putActiveSave(update)).revision).toBe(2);
      await expect(browserCloudSaveApi.putActiveSave({ ...update, writeId: crypto.randomUUID() }))
        .rejects.toMatchObject({ status: 409, code: 'revision_conflict' });
      expect((await browserCloudSaveApi.getActiveSave('alice'))?.snapshot).toEqual(update.snapshot);
      const rows = database.prepare('select key from save_upload_part').all() as { key: string }[];
      const stolen = await handler(new Request('http://test/api/saves/active', { method: 'PUT',
        headers: { 'x-test-user': 'bob', 'x-roll-call-account-id': 'bob', [SAVE_PROTOCOL_HEADER]: SAVE_PROTOCOL },
        body: JSON.stringify({ writeId: write.writeId, parts: rows.map(row => row.key.split('/').at(-1)) }) }));
      expect(stolen.status).toBe(409);
      expect((await (await request('GET', 'bob')).json()).save).toBeNull();
    } finally { vi.unstubAllGlobals(); }
  });

  it('bounds decompression before parsing and preserves the last accepted revision', async () => {
    const save = await snapshot('gzip-limit');
    await request('PUT', 'alice', { expectedRevision: 0, expectedRunId: null, runId: save.runId,
      writeId: crypto.randomUUID(), snapshot: save });
    const compressed = await new Response(new Blob(['x'.repeat(MAX_DECODED_REQUEST_BYTES + 1)])
      .stream().pipeThrough(new CompressionStream('gzip'))).blob();
    const response = await handler(new Request('http://test/api/saves/active', { method: 'PUT',
      headers: { 'x-test-user': 'alice', 'x-roll-call-account-id': 'alice', [SAVE_PROTOCOL_HEADER]: SAVE_PROTOCOL,
        'content-encoding': 'gzip' }, body: compressed }));
    expect(response.status).toBe(413);
    expect((await (await request('GET', 'alice')).json()).save.revision).toBe(1);
  });

  it('derives ownership from the session and validates snapshots and request size', async () => {
    const save = await snapshot('alice-run');
    const write = { expectedRevision: 0, expectedRunId: null, runId: save.runId,
      writeId: crypto.randomUUID(), snapshot: save };
    expect((await request('PUT', null, write)).status).toBe(401);
    expect((await handler(new Request('http://roll-call.test/api/saves/active', {
      headers: { 'x-test-user': 'alice', 'x-roll-call-account-id': 'bob' },
    }))).status).toBe(403);
    expect((await request('PUT', 'alice', { ...write, snapshot: null })).status).toBe(400);
    const stored = await request('PUT', 'alice', write);
    expect(stored.status).toBe(200);
    expect((await stored.json()).save.revision).toBe(1);
    expect((await (await request('GET', 'alice')).json()).save.runId).toBe(save.runId);
    expect((await (await request('GET', 'bob')).json()).save).toBeNull();
    const records = await handler(new Request('http://roll-call.test/api/player-records', {
      headers: { 'x-test-user': 'alice', 'x-roll-call-account-id': 'alice' },
    }));
    expect((await records.json()).records).toEqual({ highestScore: '0', furthestRoundReached: 1 });
    const tooLarge = await handler(new Request('http://roll-call.test/api/saves/active', {
      method: 'PUT', headers: { 'x-test-user': 'alice', 'x-roll-call-account-id': 'alice',
        'content-length': String(MAX_CLOUD_SAVE_REQUEST_BYTES + 1) },
      body: '{}',
    }));
    expect(tooLarge.status).toBe(413);
  });

  it('archives every valid run slot and rejects mismatched slot state', async () => {
    const archive = async (value: PortableRunSnapshot, user = 'alice') => handler(new Request('http://roll-call.test/api/run-archives', {
      method: 'PUT', headers: { 'x-test-user': user, 'x-roll-call-account-id': user,
        'content-type': 'application/json' }, body: JSON.stringify({ snapshot: value }),
    }));
    const authValue = await snapshot('archive-auth');
    expect((await handler(new Request('http://roll-call.test/api/run-archives', {
      method: 'PUT', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ snapshot: authValue }),
    }))).status).toBe(401);
    expect((await handler(new Request('http://roll-call.test/api/run-archives', {
      method: 'PUT', headers: { 'x-test-user': 'alice', 'x-roll-call-account-id': 'bob',
        'content-type': 'application/json' }, body: JSON.stringify({ snapshot: authValue }),
    }))).status).toBe(403);
    for (const slot of ['normal', 'tutorial', 'scenario', 'daily'] as const) {
      const repository = new MemoryRunRepository();
      const resolution = newRun(`api-${slot}`, undefined, slot === 'tutorial' ? { runMode: 'tutorial' }
        : slot === 'scenario' ? { scenario: (await import('../src/game/scenarios')).SCENARIOS[0] } : undefined);
      await repository.commit(slot, resolution.session, [resolution.ledgerChunk]);
      const value = (await repository.exportSnapshot(slot))!;
      expect((await archive(value)).status).toBe(200);
      expect((await archive(value, 'bob')).status).toBe(403);
    }
    const mismatched = new MemoryRunRepository();
    const normal = newRun('wrong-mode');
    await mismatched.commit('scenario', normal.session, [normal.ledgerChunk]);
    expect((await archive((await mismatched.exportSnapshot('scenario'))!)).status).toBe(400);
    expect((database.prepare('select count(*) count from run_summary where user_id=?').get('alice') as { count: number }).count).toBe(4);
  });

  it('allows one writer per revision and rejects a delayed write from the replaced run', async () => {
    const first = await snapshot('shared-base');
    const create = await request('PUT', 'alice', { expectedRevision: 0, expectedRunId: null,
      runId: first.runId, writeId: crypto.randomUUID(), snapshot: first });
    expect(create.status).toBe(200);
    const deviceOne = await snapshot('device-one', 1);
    const deviceTwo = await snapshot('device-two', 1);
    const one = await request('PUT', 'alice', { expectedRevision: 1, expectedRunId: first.runId,
      runId: deviceOne.runId, writeId: crypto.randomUUID(), snapshot: deviceOne });
    const two = await request('PUT', 'alice', { expectedRevision: 1, expectedRunId: first.runId,
      runId: deviceTwo.runId, writeId: crypto.randomUUID(), snapshot: deviceTwo });
    expect(one.status).toBe(200);
    expect(two.status).toBe(409);
    expect((await two.json()).save.runId).toBe(deviceOne.runId);

    const delayed = await request('PUT', 'alice', { expectedRevision: 1, expectedRunId: first.runId,
      runId: first.runId, writeId: crypto.randomUUID(), snapshot: first });
    expect(delayed.status).toBe(409);
    expect((await delayed.json()).save.runId).toBe(deviceOne.runId);
  });

  it('returns the original success when an identical write is retried after a lost response', async () => {
    const save = await snapshot('retry-safe');
    const write = { expectedRevision: 0, expectedRunId: null, runId: save.runId,
      writeId: crypto.randomUUID(), snapshot: save };
    const first = await request('PUT', 'alice', write);
    const retry = await request('PUT', 'alice', write);
    expect(first.status).toBe(200);
    expect(retry.status).toBe(200);
    expect((await first.json()).save.revision).toBe(1);
    expect((await retry.json()).save.revision).toBe(1);
  });

  it('merges Scenario completions idempotently and preserves simultaneous device updates', async () => {
    const scenarioRequest = (method: string, user: string | null, body?: unknown) => handler(new Request(
      'http://roll-call.test/api/scenarios/completions', {
        method, headers: { ...(user ? { 'x-test-user': user, 'x-roll-call-account-id': user } : {}),
          ...(body === undefined ? {} : { 'content-type': 'application/json' }) },
        body: body === undefined ? undefined : JSON.stringify(body),
      }));
    const popcorn = { scenarioId: 'popcorn', scenarioVersion: 1, completedAt: '2026-01-01T00:00:00.000Z' };
    const moneyBags = { scenarioId: 'money-bags', scenarioVersion: 3, completedAt: '2026-01-02T00:00:00.000Z' };
    expect((await scenarioRequest('GET', null)).status).toBe(401);
    expect((await scenarioRequest('PUT', 'alice', { completions: [{ ...popcorn, scenarioId: 'unknown' }] })).status)
      .toBe(400);
    expect((await scenarioRequest('PUT', 'alice', { completions: [popcorn] })).status).toBe(200);
    expect((await scenarioRequest('PUT', 'alice', { completions: [popcorn] })).status).toBe(200);
    expect((await scenarioRequest('PUT', 'alice', { completions: [moneyBags] })).status).toBe(200);
    const stored = await (await scenarioRequest('GET', 'alice')).json() as { completions: unknown[] };
    expect(stored.completions).toEqual([moneyBags, popcorn]);
    expect((await (await scenarioRequest('GET', 'bob')).json()).completions).toEqual([]);
  });

  it('merges exact player records independently and isolates accounts', async () => {
    const recordsRequest = (method: string, user: string, body?: unknown) => handler(new Request(
      'http://roll-call.test/api/player-records', {
        method, headers: { 'x-test-user': user, 'x-roll-call-account-id': user,
          ...(body === undefined ? {} : { 'content-type': 'application/json' }) },
        body: body === undefined ? undefined : JSON.stringify(body),
      }));
    const huge = `1${'0'.repeat(250)}7`;
    expect((await recordsRequest('PUT', 'alice', { highestScore: huge, furthestRoundReached: 3 })).status).toBe(200);
    expect((await recordsRequest('PUT', 'alice', { highestScore: '99', furthestRoundReached: 21 })).status).toBe(200);
    expect((await (await recordsRequest('GET', 'alice')).json()).records).toEqual({
      highestScore: huge, furthestRoundReached: 21,
    });
    expect((await (await recordsRequest('GET', 'bob')).json()).records).toEqual({
      highestScore: null, furthestRoundReached: null,
    });
    expect((await recordsRequest('PUT', 'alice', { highestScore: '01', furthestRoundReached: 1 })).status).toBe(400);
  });

  it('merges one-time Tip keys and synchronizes the enabled preference', async () => {
    const tipsRequest = (path: string, method: string, user: string | null, body?: unknown) => handler(new Request(
      `http://roll-call.test/api/tips${path}`, { method,
        headers: { ...(user ? { 'x-test-user': user, 'x-roll-call-account-id': user } : {}),
          ...(body === undefined ? {} : { 'content-type': 'application/json' }) },
        body: body === undefined ? undefined : JSON.stringify(body),
      }));
    expect((await tipsRequest('', 'GET', null)).status).toBe(401);
    expect((await tipsRequest('/seen', 'PUT', 'alice', { seen: ['bad key'] })).status).toBe(400);
    const concurrent = await Promise.all([
      tipsRequest('/seen', 'PUT', 'alice', { seen: ['welcome@1'] }),
      tipsRequest('/seen', 'PUT', 'alice', { seen: ['round-goal@1'] }),
    ]);
    expect(concurrent.map(response => response.status)).toEqual([200, 200]);
    expect((await tipsRequest('/preference', 'PUT', 'alice', { enabled: false })).status).toBe(200);
    expect((await (await tipsRequest('', 'GET', 'alice')).json()).progress).toEqual({
      seen: ['round-goal@1', 'welcome@1'], enabled: false,
    });
    expect((await (await tipsRequest('', 'GET', 'bob')).json()).progress).toEqual({ seen: [], enabled: null });
  });
});

describe('Roll Call authentication', () => {
  it('exposes the Google sign-in route with Roll Call\'s callback origin', async () => {
    const database = openRollCallDatabase(':memory:');
    try {
      const auth = createRollCallAuth(database, {
        baseUrl: 'http://localhost:5173', secret: 'test-secret-that-is-at-least-thirty-two-characters',
        googleClientId: 'roll-call-client.apps.googleusercontent.com', googleClientSecret: 'test-secret',
      });
      const response = await auth.handler(new Request('http://localhost:5173/api/auth/sign-in/social', {
        method: 'POST', headers: { 'content-type': 'application/json', origin: 'http://localhost:5173' },
        body: JSON.stringify({ provider: 'google', callbackURL: 'http://localhost:5173/' }),
      }));
      expect(response.status).toBe(200);
      const body = await response.json() as { url: string };
      expect(body.url).toContain('accounts.google.com');
      expect(decodeURIComponent(body.url)).toContain('http://localhost:5173/api/auth/callback/google');
    } finally {
      database.close();
    }
  });
});
