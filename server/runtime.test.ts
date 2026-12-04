import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { newRun } from '../src/game/engine';
import { MemoryRunRepository } from '../src/game/runRepository';
import { MAX_CLOUD_SAVE_REQUEST_BYTES } from './accountApi';
import { SqliteCloudSaveStore } from './database';
import { createProductionRuntime, productionRuntimeConfig, type ProductionRuntimeConfig } from './runtime';

const temporaryDirectories: string[] = [];
function temporaryDirectory(): string {
  const directory = mkdtempSync(join(tmpdir(), 'roll-call-runtime-'));
  temporaryDirectories.push(directory);
  return directory;
}

afterEach(() => {
  for (const directory of temporaryDirectories.splice(0))
    if (directory.startsWith(tmpdir())) rmSync(directory, { recursive: true, force: true });
});

async function runSnapshot(seed: string) {
  const repository = new MemoryRunRepository();
  const initial = newRun(seed);
  await repository.commit('normal', initial.session, [initial.ledgerChunk]);
  return (await repository.exportSnapshot('normal'))!;
}

function config(directory: string): ProductionRuntimeConfig {
  const staticDirectory = join(directory, 'dist');
  mkdirSync(staticDirectory, { recursive: true });
  writeFileSync(join(staticDirectory, 'index.html'), '<!doctype html><title>Roll Call staging smoke</title>');
  return {
    baseUrl: 'http://roll-call.test',
    betterAuthSecret: 'local-production-smoke-secret-at-least-32-characters',
    googleClientId: 'staging-client.apps.googleusercontent.com',
    googleClientSecret: 'staging-client-secret',
    databasePath: join(directory, 'data', 'roll-call-staging.sqlite'),
    staticDirectory,
    host: '127.0.0.1',
    port: 0,
    allowInsecureHttp: true,
  };
}

function runtimeUrl(server: ReturnType<typeof createServer>): string {
  const address = server.address();
  if (!address || typeof address === 'string') throw new Error('Runtime did not bind a TCP port.');
  return `http://127.0.0.1:${address.port}`;
}

describe('production runtime', () => {
  it('requires explicit HTTPS account and persistent-storage configuration', () => {
    expect(() => productionRuntimeConfig({})).toThrow('ROLL_CALL_BASE_URL is required');
    expect(() => productionRuntimeConfig({
      ROLL_CALL_BASE_URL: 'http://roll-call.test',
      ROLL_CALL_BETTER_AUTH_SECRET: 'a'.repeat(32),
      ROLL_CALL_GOOGLE_CLIENT_ID: 'client',
      ROLL_CALL_GOOGLE_CLIENT_SECRET: 'secret',
      ROLL_CALL_DATABASE_PATH: '/var/data/staging.sqlite',
    })).toThrow('must use HTTPS');
  });

  it('serves the built game and same-origin account API and rejects oversized bodies', async () => {
    const runtime = createProductionRuntime(config(temporaryDirectory()));
    await runtime.listen();
    try {
      const url = runtimeUrl(runtime.server);
      expect(await (await fetch(`${url}/healthz`)).json()).toEqual({ status: 'ok' });
      expect(await (await fetch(`${url}/`, { headers: { accept: 'text/html' } })).text())
        .toContain('Roll Call staging smoke');
      expect(await (await fetch(`${url}/api/account/session`)).json())
        .toEqual({ configured: true, user: null });
      const signIn = await fetch(`${url}/api/auth/sign-in/social`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', origin: 'http://roll-call.test' },
        body: JSON.stringify({ provider: 'google', callbackURL: 'http://roll-call.test/' }),
      });
      expect(signIn.status).toBe(200);
      const signInBody = await signIn.json() as { url: string };
      expect(decodeURIComponent(signInBody.url)).toContain('http://roll-call.test/api/auth/callback/google');
      const oversized = await fetch(`${url}/api/saves/active`, {
        method: 'PUT', body: 'x'.repeat(MAX_CLOUD_SAVE_REQUEST_BYTES + 1),
      });
      expect(oversized.status).toBe(413);
      expect(await oversized.json()).toEqual({ error: 'save_too_large' });
    } finally {
      await runtime.close();
    }
  });

  it('keeps migrated accounts, sessions, and saves across a process restart', async () => {
    const directory = temporaryDirectory();
    const runtimeConfig = config(directory);
    const first = createProductionRuntime(runtimeConfig);
    await first.listen();
    const snapshot = await runSnapshot('persistent-staging-run');
    try {
      const now = Date.now();
      first.database.prepare(`insert into "user"
        (id, name, email, emailVerified, createdAt, updatedAt) values (?, ?, ?, 1, ?, ?)`)
        .run('alice', 'Alice', 'alice@staging.example', now, now);
      first.database.prepare(`insert into "session"
        (id, expiresAt, token, createdAt, updatedAt, userId) values (?, ?, ?, ?, ?, ?)`)
        .run('session-alice', now + 86_400_000, 'persistent-session-token', now, now, 'alice');
      new SqliteCloudSaveStore(first.database).write('alice', {
        expectedRevision: 0, expectedRunId: null, runId: snapshot.runId,
        writeId: crypto.randomUUID(), snapshot, snapshotJson: JSON.stringify(snapshot),
      });
    } finally {
      await first.close();
    }

    const restarted = createProductionRuntime(runtimeConfig);
    await restarted.listen();
    try {
      expect(restarted.database.prepare('select email from "user" where id = ?').get('alice'))
        .toMatchObject({ email: 'alice@staging.example' });
      expect(restarted.database.prepare('select token from "session" where userId = ?').get('alice'))
        .toMatchObject({ token: 'persistent-session-token' });
      const saved = new SqliteCloudSaveStore(restarted.database).read('alice');
      expect(saved).toMatchObject({ revision: 1, runId: snapshot.runId });
      expect(saved?.snapshot).toEqual(snapshot);
    } finally {
      await restarted.close();
    }
  });
});
