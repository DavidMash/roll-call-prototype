import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import Database from 'better-sqlite3';
import {
  createRollCallAccountApi, createRollCallAuth, MAX_CLOUD_SAVE_REQUEST_BYTES, type RollCallAuthFacade,
} from './accountApi';
import { openRollCallDatabase, SqliteCloudSaveStore } from './database';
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
      (id, name, email, emailVerified, createdAt, updatedAt) values (?, ?, ?, 1, ?, ?)`)
      .run(id, id, `${id}@example.test`, Date.now(), Date.now());
    handler = createRollCallAccountApi({ configured: true, auth, store: new SqliteCloudSaveStore(database) });
  });
  afterEach(() => database.close());

  const request = (method: string, user: string | null, body?: unknown) => handler(new Request(
    'http://roll-call.test/api/saves/active', {
      method, headers: { ...(user ? { 'x-test-user': user } : {}),
        ...(user ? { 'x-roll-call-account-id': user } : {}),
        ...(body === undefined ? {} : { 'content-type': 'application/json' }) },
      body: body === undefined ? undefined : JSON.stringify(body),
    }));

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
    const tooLarge = await handler(new Request('http://roll-call.test/api/saves/active', {
      method: 'PUT', headers: { 'x-test-user': 'alice', 'x-roll-call-account-id': 'alice',
        'content-length': String(MAX_CLOUD_SAVE_REQUEST_BYTES + 1) },
      body: '{}',
    }));
    expect(tooLarge.status).toBe(413);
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
