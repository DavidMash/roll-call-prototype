import { betterAuth, type BetterAuthOptions } from 'better-auth';
import {
  CloudSaveConflictError, CloudSaveIdempotencyError, type CloudSaveRecord, type CloudSaveStore,
} from './cloudSaveStore';
import { validatePortableRunSnapshot } from '../src/game/runRepository.ts';
import {
  NoteIdempotencyError, parseNoteInput, PLAYTEST_REACTIONS, RunOwnershipError,
  type PlaytestReaction, type RunArchiveStore,
} from './runExplorer.ts';
import { scenarioById } from '../src/game/scenarios.ts';
import type { ScenarioCompletion, ScenarioCompletionStore } from './scenarioCompletionStore.ts';
import { parsePlayerRecords, type PlayerRecordStore } from './playerRecordStore.ts';

// Keep the first transport cap conservative and unchanged for browser clients.
// Worker deployments put the validated snapshot in R2; D1 stores only its
// ownership, revision, run ID, integrity hash, idempotency key, and object key.
export const MAX_CLOUD_SAVE_SNAPSHOT_BYTES = 1_900_000;
export const MAX_CLOUD_SAVE_REQUEST_BYTES = 1_950_000;

export interface RollCallAccountUser {
  id: string;
  name: string;
  email: string;
  image?: string | null;
}

interface AuthSession {
  user: RollCallAccountUser;
  session: { id: string; userId: string };
}

export interface RollCallAuthFacade {
  handler(request: Request): Promise<Response>;
  api: { getSession(options: { headers: Headers }): Promise<AuthSession | null> };
}

export interface RollCallAccountApiOptions {
  configured: boolean;
  auth: RollCallAuthFacade | null;
  store: CloudSaveStore | null;
  archiveStore?: RunArchiveStore | null;
  scenarioStore?: ScenarioCompletionStore | null;
  playerRecordStore?: PlayerRecordStore | null;
  adminEmails?: ReadonlySet<string>;
}

export interface RollCallAuthConfig {
  baseUrl: string;
  secret: string;
  googleClientId: string;
  googleClientSecret: string;
  ipAddressHeaders?: string[];
  backgroundTaskHandler?: (promise: Promise<unknown>) => void;
  plugins?: NonNullable<BetterAuthOptions['plugins']>;
}

export function createRollCallAuth(database: NonNullable<BetterAuthOptions['database']>,
  config: RollCallAuthConfig): RollCallAuthFacade {
  return betterAuth({
    appName: 'Roll Call',
    database,
    baseURL: config.baseUrl,
    basePath: '/api/auth',
    secret: config.secret,
    trustedOrigins: [config.baseUrl],
    emailAndPassword: { enabled: false },
    socialProviders: {
      google: {
        clientId: config.googleClientId,
        clientSecret: config.googleClientSecret,
        scope: ['openid', 'email', 'profile'],
        redirectURI: `${config.baseUrl}/api/auth/callback/google`,
        requireEmailVerification: true,
      },
    },
    account: {
      encryptOAuthTokens: true,
      accountLinking: { enabled: false },
    },
    session: { freshAge: 15 * 60 },
    rateLimit: { enabled: true, storage: 'database', window: 60, max: 100 },
    ...(config.plugins ? { plugins: config.plugins } : {}),
    advanced: {
      ...(config.ipAddressHeaders ? { ipAddress: { ipAddressHeaders: config.ipAddressHeaders } } : {}),
      ...(config.backgroundTaskHandler
        ? { backgroundTasks: { handler: config.backgroundTaskHandler } } : {}),
      useSecureCookies: config.baseUrl.startsWith('https://'),
      crossSubDomainCookies: { enabled: false },
      defaultCookieAttributes: {
        httpOnly: true,
        sameSite: 'lax',
        secure: config.baseUrl.startsWith('https://'),
      },
    },
  }) as unknown as RollCallAuthFacade;
}

const json = (body: unknown, status = 200, headers?: HeadersInit) => new Response(JSON.stringify(body), {
  status,
  headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...headers },
});

const saveResponse = (save: CloudSaveRecord | null) => ({ save });

function parseScenarioCompletions(value: unknown): ScenarioCompletion[] {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('invalid_request');
  const input = (value as { completions?: unknown }).completions;
  if (!Array.isArray(input) || input.length > 32) throw new Error('invalid_request');
  const deduplicated = new Map<string, ScenarioCompletion>();
  for (const item of input) {
    if (!item || typeof item !== 'object' || Array.isArray(item)) throw new Error('invalid_request');
    const candidate = item as Partial<ScenarioCompletion>;
    const definition = typeof candidate.scenarioId === 'string' ? scenarioById(candidate.scenarioId) : null;
    const completedAt = typeof candidate.completedAt === 'string' ? Date.parse(candidate.completedAt) : NaN;
    if (!definition || !Number.isSafeInteger(candidate.scenarioVersion) || candidate.scenarioVersion! < 1
      || !Number.isFinite(completedAt)) throw new Error('invalid_request');
    const normalized = { scenarioId: definition.id, scenarioVersion: candidate.scenarioVersion!,
      completedAt: new Date(completedAt).toISOString() };
    const existing = deduplicated.get(definition.id);
    deduplicated.set(definition.id, existing ? { scenarioId: definition.id,
      scenarioVersion: Math.max(existing.scenarioVersion, normalized.scenarioVersion),
      completedAt: existing.completedAt <= normalized.completedAt ? existing.completedAt : normalized.completedAt,
    } : normalized);
  }
  return [...deduplicated.values()];
}

export function createRollCallAccountApi(options: RollCallAccountApiOptions) {
  return async (request: Request): Promise<Response> => {
    const path = new URL(request.url).pathname;
    if (path === '/api/auth' || path.startsWith('/api/auth/')) {
      if (!options.configured || !options.auth) return json({ error: 'accounts_not_configured' }, 503);
      return options.auth.handler(request);
    }
    if (path === '/api/account/session') {
      if (request.method !== 'GET') return json({ error: 'method_not_allowed' }, 405, { Allow: 'GET' });
      if (!options.configured || !options.auth) return json({ configured: false, user: null });
      const session = await options.auth.api.getSession({ headers: request.headers });
      return json({ configured: true, user: session?.user ?? null,
        ...(session ? { admin: options.adminEmails?.has(session.user.email.toLowerCase()) ?? false } : {}) });
    }
    if (path === '/api/playtest-notes') {
      if (request.method !== 'POST') return json({ error: 'method_not_allowed' }, 405, { Allow: 'POST' });
      if (!options.configured || !options.auth || !options.archiveStore)
        return json({ error: 'accounts_not_configured' }, 503);
      const session = await options.auth.api.getSession({ headers: request.headers });
      if (!session) return json({ error: 'unauthorized' }, 401);
      if (request.headers.get('x-roll-call-account-id') !== session.user.id)
        return json({ error: 'account_mismatch' }, 403);
      let input;
      try { input = parseNoteInput(await request.json()); }
      catch (error) {
        return json({ error: error instanceof Error ? error.message : 'invalid_request' }, 400);
      }
      try { return json({ note: await options.archiveStore.saveNote(session.user.id, input) }, 201); }
      catch (error) {
        if (error instanceof RunOwnershipError) return json({ error: 'run_not_owned' }, 403);
        if (error instanceof NoteIdempotencyError) return json({ error: 'note_id_reused' }, 409);
        throw error;
      }
    }
    if (path === '/api/scenarios/completions') {
      if (!options.configured || !options.auth || !options.scenarioStore)
        return json({ error: 'accounts_not_configured' }, 503);
      const session = await options.auth.api.getSession({ headers: request.headers });
      if (!session) return json({ error: 'unauthorized' }, 401);
      if (request.headers.get('x-roll-call-account-id') !== session.user.id)
        return json({ error: 'account_mismatch' }, 403);
      if (request.method === 'GET')
        return json({ completions: await options.scenarioStore.read(session.user.id) });
      if (request.method !== 'PUT') return json({ error: 'method_not_allowed' }, 405, { Allow: 'GET, PUT' });
      let completions;
      try { completions = parseScenarioCompletions(await request.json()); }
      catch { return json({ error: 'invalid_request' }, 400); }
      return json({ completions: await options.scenarioStore.merge(session.user.id, completions) });
    }
    if (path === '/api/player-records') {
      if (!options.configured || !options.auth || !options.playerRecordStore)
        return json({ error: 'accounts_not_configured' }, 503);
      const session = await options.auth.api.getSession({ headers: request.headers });
      if (!session) return json({ error: 'unauthorized' }, 401);
      if (request.headers.get('x-roll-call-account-id') !== session.user.id)
        return json({ error: 'account_mismatch' }, 403);
      if (request.method === 'GET') return json({ records: await options.playerRecordStore.read(session.user.id) });
      if (request.method !== 'PUT') return json({ error: 'method_not_allowed' }, 405, { Allow: 'GET, PUT' });
      let records;
      try { records = parsePlayerRecords(await request.json()); }
      catch { return json({ error: 'invalid_request' }, 400); }
      return json({ records: await options.playerRecordStore.merge(session.user.id, records) });
    }
    if (path === '/api/admin/runs' || path.startsWith('/api/admin/runs/')) {
      if (request.method !== 'GET') return json({ error: 'method_not_allowed' }, 405, { Allow: 'GET' });
      if (!options.configured || !options.auth || !options.archiveStore)
        return json({ error: 'accounts_not_configured' }, 503);
      const session = await options.auth.api.getSession({ headers: request.headers });
      if (!session) return json({ error: 'unauthorized' }, 401);
      if (!options.adminEmails?.has(session.user.email.toLowerCase())) return json({ error: 'forbidden' }, 403);
      if (path !== '/api/admin/runs') {
        const runId = decodeURIComponent(path.slice('/api/admin/runs/'.length));
        const run = await options.archiveStore.getRun(runId);
        return run ? json({ run }) : json({ error: 'not_found' }, 404);
      }
      const url = new URL(request.url);
      const reactionValue = url.searchParams.get('reaction');
      const reaction = reactionValue && PLAYTEST_REACTIONS.includes(reactionValue as PlaytestReaction)
        ? reactionValue as PlaytestReaction : undefined;
      const gameVersion = url.searchParams.get('gameVersion')?.trim() || undefined;
      return json({ runs: await options.archiveStore.listRuns({
        hasNotes: url.searchParams.get('hasNotes') === 'true', reaction, gameVersion,
      }) });
    }
    if (path !== '/api/saves/active') return json({ error: 'not_found' }, 404);
    if (!options.configured || !options.auth || !options.store)
      return json({ error: 'accounts_not_configured' }, 503);
    const session = await options.auth.api.getSession({ headers: request.headers });
    if (!session) return json({ error: 'unauthorized' }, 401);
    if (request.headers.get('x-roll-call-account-id') !== session.user.id)
      return json({ error: 'account_mismatch' }, 403);
    if (request.method === 'GET') return json(saveResponse(await options.store.read(session.user.id)));
    if (request.method !== 'PUT') return json({ error: 'method_not_allowed' }, 405, { Allow: 'GET, PUT' });

    const declaredLength = Number(request.headers.get('content-length') ?? '0');
    if (Number.isFinite(declaredLength) && declaredLength > MAX_CLOUD_SAVE_REQUEST_BYTES)
      return json({ error: 'save_too_large' }, 413);
    const text = await request.text();
    if (new TextEncoder().encode(text).byteLength > MAX_CLOUD_SAVE_REQUEST_BYTES)
      return json({ error: 'save_too_large' }, 413);
    let body: Record<string, unknown>;
    try {
      const parsed = JSON.parse(text) as unknown;
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) throw new Error();
      body = parsed as Record<string, unknown>;
    } catch {
      return json({ error: 'invalid_request' }, 400);
    }
    if (!Number.isSafeInteger(body.expectedRevision) || (body.expectedRevision as number) < 0
      || !(body.expectedRunId === null || typeof body.expectedRunId === 'string')
      || typeof body.runId !== 'string' || !body.runId
      || typeof body.writeId !== 'string'
      || !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(body.writeId))
      return json({ error: 'invalid_request' }, 400);
    let snapshot;
    try {
      snapshot = validatePortableRunSnapshot(body.snapshot);
    } catch (error) {
      return json({ error: 'invalid_snapshot', message: error instanceof Error ? error.message : 'Invalid snapshot.' }, 400);
    }
    if (snapshot.slot !== 'normal' || snapshot.runId !== body.runId)
      return json({ error: 'invalid_snapshot', message: 'Only the matching active standard run can be stored.' }, 400);
    const snapshotJson = JSON.stringify(snapshot);
    if (new TextEncoder().encode(snapshotJson).byteLength > MAX_CLOUD_SAVE_SNAPSHOT_BYTES)
      return json({ error: 'save_too_large' }, 413);
    try {
      const save = await options.store.write(session.user.id, {
        expectedRevision: body.expectedRevision as number,
        expectedRunId: body.expectedRunId as string | null,
        runId: body.runId,
        writeId: body.writeId,
        snapshot,
        snapshotJson,
      });
      await options.playerRecordStore?.mergeSnapshot(session.user.id, snapshot);
      await options.archiveStore?.syncRun(session.user.id, snapshot, snapshotJson, save.updatedAt);
      return json(saveResponse(save));
    } catch (error) {
      if (error instanceof CloudSaveConflictError)
        return json({ error: 'revision_conflict', ...saveResponse(error.current) }, 409);
      if (error instanceof CloudSaveIdempotencyError) return json({ error: 'write_id_reused' }, 409);
      throw error;
    }
  };
}
