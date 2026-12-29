import { betterAuth, type BetterAuthOptions } from 'better-auth';
import {
  CloudSaveConflictError, CloudSaveIdempotencyError, type CloudSaveRecord, type CloudSaveStore,
} from './cloudSaveStore';
import { validatePortableRunSnapshot } from '../src/game/runRepository.ts';
import {
  NoteIdempotencyError, parseNoteInput, PLAYTEST_REACTIONS, RunOwnershipError,
  validateRunArchiveSnapshot, type ArchivedRunMode, type PlaytestReaction, type RunArchiveStore,
} from './runExplorer.ts';
import { scenarioById } from '../src/game/scenarios.ts';
import type { ScenarioCompletion, ScenarioCompletionStore } from './scenarioCompletionStore.ts';
import { parsePlayerRecords, type PlayerRecordStore } from './playerRecordStore.ts';
import { decodePortableJson } from '../src/game/portableJson.ts';
import { runRecordsFromSnapshot, recordsForSaveUpdate, type PlayerRecords } from '../src/game/playerRecords.ts';
import { SAVE_PROTOCOL, SAVE_PROTOCOL_HEADER } from '../src/cloud/saveTransfer.ts';
import { MAX_WIRE_BYTES, readSaveJson, readSaveParts, restorePrefix, SaveTransferError, stageSavePart,
  type SavePartStore } from './saveTransfer.ts';
import { dailyChallengeAt } from './dailyRunVerifier.ts';
import {
  DailyAttemptNotFoundError, DailyAttemptOwnershipError, DailyCutoffError, DailyIdempotencyError,
  DailyResultConflictError, DailySaveConflictError, DailySnapshotMismatchError, type DailyRunStore,
} from './dailyRunStore.ts';
import { InvalidDisplayNameError } from './displayNameModeration.ts';
import { PLAYER_AVATAR_THEME_KEYS, type PlayerAvatarSource, type PlayerAvatarThemeKey,
  type PlayerProfileStore } from './playerProfileStore.ts';
import { awardSource, gameplayAchievementEvidence } from './gameplayAchievementEvidence.ts';
import { MAX_TIP_SEEN_KEYS, parseTipSeen, type TipProgressStore } from './tipProgressStore.ts';
import type { GamePreferenceStore } from './gamePreferenceStore.ts';
import { isCompletePreferences, parsePreferencePatch } from '../src/uiSettings.ts';

// Legacy full-snapshot clients keep their original size contract.
export const MAX_CLOUD_SAVE_SNAPSHOT_BYTES = 1_900_000;
export const MAX_CLOUD_SAVE_REQUEST_BYTES = MAX_WIRE_BYTES;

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
  scenarioSaveStore?: CloudSaveStore | null;
  saveParts?: SavePartStore | null;
  archiveStore?: RunArchiveStore | null;
  scenarioStore?: ScenarioCompletionStore | null;
  playerRecordStore?: PlayerRecordStore | null;
  dailyRunStore?: DailyRunStore | null;
  playerProfileStore?: PlayerProfileStore | null;
  tipProgressStore?: TipProgressStore | null;
  gamePreferences?: GamePreferenceStore | null;
  welcomeStore?: import('./accountWelcome').AccountWelcomeStore | null;
  adminEmails?: ReadonlySet<string>;
  now?: () => number;
  imageFetch?: typeof fetch;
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
function writeResponse(save: CloudSaveRecord, modern: boolean) {
  return json({ save: modern ? { revision: save.revision, runId: save.runId, updatedAt: save.updatedAt, incremental: true } : save });
}
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const SAFE_AVATAR_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/avif']);
const MAX_GOOGLE_AVATAR_BYTES = 5 * 1024 * 1024;

async function proxyGoogleImage(source: string, fetchImage: typeof fetch, isPublic: boolean): Promise<Response> {
  let upstream: Response;
  try { upstream = await fetchImage(source, { redirect: 'follow' }); }
  catch { return json({ error: 'avatar_unavailable' }, 502); }
  const contentType = upstream.headers.get('content-type')?.split(';')[0].trim().toLowerCase() ?? '';
  const declared = Number(upstream.headers.get('content-length') ?? '0');
  if (!upstream.ok || !SAFE_AVATAR_TYPES.has(contentType)
    || (Number.isFinite(declared) && declared > MAX_GOOGLE_AVATAR_BYTES))
    return json({ error: 'avatar_unavailable' }, 502);
  const body = await upstream.arrayBuffer();
  if (body.byteLength > MAX_GOOGLE_AVATAR_BYTES) return json({ error: 'avatar_unavailable' }, 502);
  return new Response(body, { headers: { 'Content-Type': contentType, 'Content-Length': String(body.byteLength),
    'Cache-Control': isPublic ? 'public, max-age=300' : 'private, max-age=300',
    'X-Content-Type-Options': 'nosniff' } });
}

async function readSizedJson(request: Request): Promise<Record<string, unknown>> {
  const declaredLength = Number(request.headers.get('content-length') ?? '0');
  if (Number.isFinite(declaredLength) && declaredLength > MAX_CLOUD_SAVE_REQUEST_BYTES)
    throw new Error('save_too_large');
  const text = await request.text();
  if (new TextEncoder().encode(text).byteLength > MAX_CLOUD_SAVE_REQUEST_BYTES)
    throw new Error('save_too_large');
  const parsed = JSON.parse(text) as unknown;
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) throw new Error('invalid_request');
  return parsed as Record<string, unknown>;
}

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
    const modern = request.headers.get(SAVE_PROTOCOL_HEADER) === SAVE_PROTOCOL;
    const readUpdate = async (userId: string) => {
      let body = await readSaveJson(request, modern);
      if (modern && 'parts' in body) {
        if (typeof body.writeId !== 'string' || !uuid.test(body.writeId)) throw new SaveTransferError(400, 'invalid_parts');
        body = await readSaveParts(body, options.saveParts, userId, body.writeId);
      }
      return body;
    };
    const transferFailure = (error: unknown) => {
      if (!(error instanceof SaveTransferError)) throw error;
      return json({ error: error.message, ...(error.save !== undefined ? { save: error.save } : {}) }, error.status);
    };
    const nowForRequest = options.now?.() ?? Date.now();
    await options.playerProfileStore?.initializeCompetitiveStart?.(nowForRequest);
    if (path.startsWith('/api/saves/parts/')) {
      if (!options.configured || !options.auth || !options.saveParts) return json({ error: 'accounts_not_configured' }, 503);
      if (request.method !== 'PUT') return json({ error: 'method_not_allowed' }, 405);
      const session = await options.auth.api.getSession({ headers: request.headers });
      if (!session) return json({ error: 'unauthorized' }, 401);
      if (request.headers.get('x-roll-call-account-id') !== session.user.id) return json({ error: 'account_mismatch' }, 403);
      const writeId = path.slice('/api/saves/parts/'.length);
      if (!modern || !uuid.test(writeId)) return json({ error: 'invalid_request' }, 400);
      let part;
      try { part = await readSaveJson(request, modern); } catch (error) { return transferFailure(error); }
      try { return json({ hash: await stageSavePart(options.saveParts, session.user.id, writeId, part) }); }
      catch (error) { if (error instanceof SaveTransferError) return transferFailure(error); throw error; }
    }
    if (path === '/api/auth' || path.startsWith('/api/auth/')) {
      if (!options.configured || !options.auth) return json({ error: 'accounts_not_configured' }, 503);
      return options.auth.handler(request);
    }
    if (path === '/api/account/session') {
      if (request.method !== 'GET') return json({ error: 'method_not_allowed' }, 405, { Allow: 'GET' });
      if (!options.configured || !options.auth) return json({ configured: false, user: null });
      const session = await options.auth.api.getSession({ headers: request.headers });
      if (session) await options.playerProfileStore?.ensure(session.user.id, nowForRequest);
      return json({ configured: true, user: session?.user ?? null,
        ...(session ? { admin: options.adminEmails?.has(session.user.email.toLowerCase()) ?? false,
          welcomeDismissed: await options.welcomeStore?.dismissed(session.user.id) ?? false } : {}) });
    }
    if (path === '/api/account/welcome/dismiss') {
      if (request.method !== 'POST') return json({ error: 'method_not_allowed' }, 405, { Allow: 'POST' });
      if (!options.configured || !options.auth || !options.welcomeStore) return json({ error: 'accounts_not_configured' }, 503);
      const session = await options.auth.api.getSession({ headers: request.headers });
      if (!session) return json({ error: 'unauthorized' }, 401);
      if (request.headers.get('x-roll-call-account-id') !== session.user.id) return json({ error: 'account_mismatch' }, 403);
      await options.welcomeStore.dismiss(session.user.id);
      return json({ welcomeDismissed: true });
    }
    if (path.startsWith('/api/players/')) {
      if (!options.configured || !options.auth || !options.playerProfileStore)
        return json({ error: 'accounts_not_configured' }, 503);
      const publicAvatarMatch = path.match(/^\/api\/players\/([^/]+)\/avatar$/);
      if (publicAvatarMatch && publicAvatarMatch[1] !== 'me') {
        if (request.method !== 'GET') return json({ error: 'method_not_allowed' }, 405, { Allow: 'GET' });
        const source = await options.playerProfileStore.googleImageForPlayer(decodeURIComponent(publicAvatarMatch[1]));
        return source ? proxyGoogleImage(source, options.imageFetch ?? fetch, true)
          : json({ error: 'not_found' }, 404);
      }
      if (path !== '/api/players/me' && path !== '/api/players/me/display-name'
        && path !== '/api/players/me/avatar' && path !== '/api/players/me/google-avatar') {
        if (request.method !== 'GET') return json({ error: 'method_not_allowed' }, 405, { Allow: 'GET' });
        const playerId = decodeURIComponent(path.slice('/api/players/'.length));
        const profile = await options.playerProfileStore.publicById(playerId);
        return profile ? json(profile) : json({ error: 'not_found' }, 404);
      }
      const session = await options.auth.api.getSession({ headers: request.headers });
      if (!session) return json({ error: 'unauthorized' }, 401);
      if (path === '/api/players/me/google-avatar') {
        if (request.method !== 'GET') return json({ error: 'method_not_allowed' }, 405, { Allow: 'GET' });
        const source = await options.playerProfileStore.googleImageForOwner(session.user.id);
        return source ? proxyGoogleImage(source, options.imageFetch ?? fetch, false)
          : json({ error: 'not_found' }, 404);
      }
      if (request.headers.get('x-roll-call-account-id') !== session.user.id)
        return json({ error: 'account_mismatch' }, 403);
      if (path === '/api/players/me') {
        if (request.method !== 'GET') return json({ error: 'method_not_allowed' }, 405, { Allow: 'GET' });
        return json(await options.playerProfileStore.owner(session.user.id, nowForRequest));
      }
      if (request.method !== 'PATCH') return json({ error: 'method_not_allowed' }, 405, { Allow: 'PATCH' });
      let body: Record<string, unknown>;
      try { body = await readSizedJson(request); } catch { return json({ error: 'invalid_request' }, 400); }
      if (path === '/api/players/me/avatar') {
        const source = body.source as PlayerAvatarSource;
        const themeKey = body.themeKey as PlayerAvatarThemeKey | undefined;
        if ((source !== 'google' && source !== 'themed')
          || (themeKey !== undefined && !PLAYER_AVATAR_THEME_KEYS.includes(themeKey)))
          return json({ error: 'invalid_avatar' }, 422);
        try { return json(await options.playerProfileStore.updateAvatar(session.user.id, source, themeKey, nowForRequest)); }
        catch (error) { return json({ error: error instanceof Error && error.message === 'google_avatar_unavailable'
          ? 'google_avatar_unavailable' : 'invalid_avatar' }, 422); }
      }
      try {
        return json(await options.playerProfileStore.updateDisplayName(session.user.id,
          body.displayName as string, nowForRequest));
      } catch (error) {
        if (error instanceof InvalidDisplayNameError) return json({ error: 'display_name_rejected' }, 422);
        throw error;
      }
    }
    if (path.startsWith('/api/achievement-notifications/')) {
      if (!options.configured || !options.auth || !options.playerProfileStore)
        return json({ error: 'accounts_not_configured' }, 503);
      if (request.method !== 'POST') return json({ error: 'method_not_allowed' }, 405, { Allow: 'POST' });
      const session = await options.auth.api.getSession({ headers: request.headers });
      if (!session) return json({ error: 'unauthorized' }, 401);
      if (request.headers.get('x-roll-call-account-id') !== session.user.id)
        return json({ error: 'account_mismatch' }, 403);
      const suffix = path.slice('/api/achievement-notifications/'.length);
      if (!suffix.endsWith('/seen')) return json({ error: 'not_found' }, 404);
      await options.playerProfileStore.markNotificationSeen(session.user.id,
        decodeURIComponent(suffix.slice(0, -'/seen'.length)), nowForRequest);
      return json({ seen: true });
    }
    if (path === '/api/run-archives') {
      if (request.method !== 'PUT') return json({ error: 'method_not_allowed' }, 405, { Allow: 'PUT' });
      if (!options.configured || !options.auth || !options.archiveStore)
        return json({ error: 'accounts_not_configured' }, 503);
      const session = await options.auth.api.getSession({ headers: request.headers });
      if (!session) return json({ error: 'unauthorized' }, 401);
      if (request.headers.get('x-roll-call-account-id') !== session.user.id)
        return json({ error: 'account_mismatch' }, 403);
      let body: Record<string, unknown>;
      try { body = await readUpdate(session.user.id); } catch (error) { return transferFailure(error); }
      let snapshot;
      try {
        snapshot = validatePortableRunSnapshot(body.snapshot);
        validateRunArchiveSnapshot(snapshot);
      } catch (error) {
        return json({ error: 'invalid_snapshot',
          message: error instanceof Error ? error.message : 'Invalid snapshot.' }, 400);
      }
      const snapshotJson = JSON.stringify(snapshot);
      if (!modern && new TextEncoder().encode(snapshotJson).byteLength > MAX_CLOUD_SAVE_SNAPSHOT_BYTES)
        return json({ error: 'save_too_large' }, 413);
      try {
        await options.archiveStore.syncRun(session.user.id, snapshot, snapshotJson, Date.now());
        return json({ archived: true, runId: snapshot.runId });
      } catch (error) {
        if (error instanceof RunOwnershipError) return json({ error: 'run_not_owned' }, 403);
        throw error;
      }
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
      const merged = await options.scenarioStore.merge(session.user.id, completions);
      await options.playerProfileStore?.recordProgress?.(session.user.id,
        { scenarioIds: merged.map(item => item.scenarioId) }, nowForRequest);
      return json({ completions: merged });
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
      const merged = await options.playerRecordStore.merge(session.user.id, records);
      await options.playerProfileStore?.recordProgress?.(session.user.id,
        { ...(merged.highestScore === null ? {} : { score: merged.highestScore }) }, nowForRequest);
      return json({ records: merged });
    }
    if (path === '/api/account/preferences') {
      if (!options.configured || !options.auth || !options.gamePreferences) return json({ error: 'accounts_not_configured' }, 503);
      const session = await options.auth.api.getSession({ headers: request.headers });
      if (!session) return json({ error: 'unauthorized' }, 401);
      const userId = session.user.id;
      if (request.headers.get('x-roll-call-account-id') !== userId) return json({ error: 'account_mismatch' }, 403);
      if (request.method === 'GET') return json({ preferences: await options.gamePreferences.read(userId) });
      const initialize = request.method === 'PUT';
      if (!initialize && request.method !== 'PATCH') return json({ error: 'method_not_allowed' }, 405, { Allow: 'GET, PUT, PATCH' });
      const patch = parsePreferencePatch(await readSizedJson(request).catch(() => null));
      if (!patch || !Object.keys(patch).length || (initialize && !isCompletePreferences(patch)))
        return json({ error: 'invalid_preferences' }, 422);
      return json({ preferences: await options.gamePreferences.save(userId, patch, initialize) });
    }
    if (path === '/api/tips' || path === '/api/tips/seen' || path === '/api/tips/preference') {
      if (!options.configured || !options.auth || !options.tipProgressStore)
        return json({ error: 'accounts_not_configured' }, 503);
      const session = await options.auth.api.getSession({ headers: request.headers });
      if (!session) return json({ error: 'unauthorized' }, 401);
      if (request.headers.get('x-roll-call-account-id') !== session.user.id)
        return json({ error: 'account_mismatch' }, 403);
      if (path === '/api/tips') {
        if (request.method !== 'GET') return json({ error: 'method_not_allowed' }, 405, { Allow: 'GET' });
        return json({ progress: await options.tipProgressStore.read(session.user.id) });
      }
      if (request.method !== 'PUT') return json({ error: 'method_not_allowed' }, 405, { Allow: 'PUT' });
      let body: Record<string, unknown>;
      try { body = await readSizedJson(request); } catch { return json({ error: 'invalid_request' }, 400); }
      if (path === '/api/tips/seen') {
        let seen: string[];
        try { seen = parseTipSeen(body.seen); } catch { return json({ error: 'invalid_request' }, 400); }
        const current = await options.tipProgressStore.read(session.user.id);
        if (new Set([...current.seen, ...seen]).size > MAX_TIP_SEEN_KEYS)
          return json({ error: 'invalid_request' }, 400);
        return json({ progress: await options.tipProgressStore.mergeSeen(session.user.id, seen) });
      }
      if (typeof body.enabled !== 'boolean') return json({ error: 'invalid_request' }, 400);
      return json({ progress: await options.tipProgressStore.setEnabled(session.user.id, body.enabled) });
    }
    if (path === '/api/daily' || path === '/api/daily/history' || path === '/api/daily/attempt'
      || path === '/api/daily/save' || path === '/api/daily/result') {
      if (!options.configured || !options.auth || !options.dailyRunStore)
        return json({ error: 'accounts_not_configured' }, 503);
      const session = await options.auth.api.getSession({ headers: request.headers });
      if (!session) return json({ error: 'unauthorized' }, 401);
      if (request.headers.get('x-roll-call-account-id') !== session.user.id)
        return json({ error: 'account_mismatch' }, 403);
      if (path === '/api/daily/history') {
        if (request.method !== 'GET') return json({ error: 'method_not_allowed' }, 405, { Allow: 'GET' });
        const challengeId = new URL(request.url).searchParams.get('challengeId');
        if (challengeId === null) return json({ days: await options.dailyRunStore.history(session.user.id) });
        const entries = await options.dailyRunStore.historicalStandings(session.user.id, challengeId);
        return entries ? json({ entries }) : json({ error: 'daily_history_not_found' }, 404);
      }
      const now = options.now?.() ?? Date.now();
      await options.playerProfileStore?.ensure(session.user.id, now);
      const challenge = dailyChallengeAt(now);
      if (path === '/api/daily') {
        if (request.method !== 'GET') return json({ error: 'method_not_allowed' }, 405, { Allow: 'GET' });
        const status = await options.dailyRunStore.status(session.user.id, challenge,
          modern ? request.headers.get('x-roll-call-known-save') ?? undefined : undefined);
        if (modern && status.attempt?.save) status.attempt.save.incremental = true;
        return json({ ...status, serverNow: now });
      }
      if (path === '/api/daily/attempt') {
        if (request.method !== 'POST') return json({ error: 'method_not_allowed' }, 405, { Allow: 'POST' });
        try {
          const status = await options.dailyRunStore.start(session.user.id, challenge, now);
          if (modern && status.attempt?.save) status.attempt.save.incremental = true;
          return json({ ...status, serverNow: now }, 201);
        }
        catch (error) {
          if (error instanceof DailyCutoffError) return json({ error: 'daily_cutoff' }, 409);
          throw error;
        }
      }
      let body: Record<string, unknown>;
      try { body = path === '/api/daily/save' ? await readUpdate(session.user.id) : await readSaveJson(request, false); }
      catch (error) { return transferFailure(error); }
      if (path === '/api/daily/save') {
        if (request.method !== 'PUT') return json({ error: 'method_not_allowed' }, 405, { Allow: 'PUT' });
        if (typeof body.attemptId !== 'string' || !body.attemptId
          || !Number.isSafeInteger(body.expectedRevision) || (body.expectedRevision as number) < 0
          || !(body.expectedRunId === null || typeof body.expectedRunId === 'string')
          || typeof body.runId !== 'string' || !body.runId
          || typeof body.writeId !== 'string' || !uuid.test(body.writeId))
          return json({ error: 'invalid_request' }, 400);
        let priorEvents: PlayerRecords | undefined;
        let trustedBase;
        let firstNewChunk = 0;
        if (modern && body.baseChunks !== undefined) {
          const base = await options.dailyRunStore.readSave(session.user.id, body.attemptId);
          try { restorePrefix(body, base); } catch (error) { return transferFailure(error); }
          trustedBase = base?.snapshot;
          if (base?.eventRecords && base.revision === body.expectedRevision && base.snapshot.chunks.length === body.baseChunks) {
            priorEvents = base.eventRecords;
            firstNewChunk = base.snapshot.chunks.length;
          }
        }
        let snapshot;
        try { snapshot = validatePortableRunSnapshot(body.snapshot, trustedBase); }
        catch (error) { return json({ error: 'invalid_snapshot',
          message: error instanceof Error ? error.message : 'Invalid snapshot.' }, 400); }
        let savedState: Record<string, unknown>;
        try { savedState = decodePortableJson(snapshot.session.state) as Record<string, unknown>; }
        catch { return json({ error: 'invalid_snapshot' }, 400); }
        if (((savedState.routing || savedState.battleJournal) && Number(savedState.rulesRevision ?? 1) < 19) || snapshot.slot !== 'daily' || snapshot.runId !== body.runId
          || savedState.runMode !== 'normal' || savedState.scenario !== null)
          return json({ error: 'invalid_snapshot', message: 'Snapshot does not match the Daily Run attempt.' }, 400);
        const snapshotJson = JSON.stringify(snapshot);
        if (!modern && new TextEncoder().encode(snapshotJson).byteLength > MAX_CLOUD_SAVE_SNAPSHOT_BYTES)
          return json({ error: 'save_too_large' }, 413);
        const { progress, eventRecords } = recordsForSaveUpdate(snapshot, firstNewChunk, priorEvents);
        if (progress.highestScore === null || progress.furthestRoundReached === null)
          return json({ error: 'invalid_snapshot', message: 'Snapshot has no rankable Daily Run progress.' }, 400);
        try {
          const save = await options.dailyRunStore.writeSave(session.user.id, challenge, {
            attemptId: body.attemptId, expectedRevision: body.expectedRevision as number,
            expectedRunId: body.expectedRunId as string | null, runId: body.runId,
            writeId: body.writeId, snapshot, snapshotJson,
            highestScore: progress.highestScore, furthestRoundReached: progress.furthestRoundReached, eventRecords,
          }, now);
          await options.playerRecordStore?.merge(session.user.id, progress);
          await options.playerProfileStore?.recordProgress?.(session.user.id,
            { score: progress.highestScore, ...gameplayAchievementEvidence(snapshot) }, now);
          await options.archiveStore?.syncRun(session.user.id, snapshot, snapshotJson, save.updatedAt);
          return writeResponse(save, modern);
        } catch (error) {
          if (error instanceof DailyAttemptNotFoundError) return json({ error: 'attempt_not_found' }, 404);
          if (error instanceof DailyAttemptOwnershipError) return json({ error: 'attempt_not_owned' }, 403);
          if (error instanceof DailyCutoffError) return json({ error: 'daily_cutoff' }, 409);
          if (error instanceof DailySaveConflictError)
            return json({ error: 'revision_conflict', save: error.current }, 409);
          if (error instanceof DailyIdempotencyError) return json({ error: 'write_id_reused' }, 409);
          if (error instanceof DailySnapshotMismatchError)
            return json({ error: 'invalid_snapshot', message: 'Snapshot does not match the issued Daily Run or its verified actions.' }, 400);
          throw error;
        }
      }
      if (request.method !== 'POST') return json({ error: 'method_not_allowed' }, 405, { Allow: 'POST' });
      if (typeof body.attemptId !== 'string' || !body.attemptId
        || typeof body.submissionId !== 'string' || !uuid.test(body.submissionId)
        || typeof body.runId !== 'string' || !body.runId)
        return json({ error: 'invalid_request' }, 400);
      try {
        return json(await options.dailyRunStore.submitResult(session.user.id, challenge, {
          attemptId: body.attemptId, submissionId: body.submissionId, runId: body.runId,
        }, now));
      } catch (error) {
        if (error instanceof DailyAttemptNotFoundError) return json({ error: 'attempt_not_found' }, 404);
        if (error instanceof DailyAttemptOwnershipError) return json({ error: 'attempt_not_owned' }, 403);
        if (error instanceof DailyCutoffError) return json({ error: 'daily_cutoff' }, 409);
        if (error instanceof DailyResultConflictError) return json({ error: 'result_conflict' }, 409);
        throw error;
      }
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
      const modeValue = url.searchParams.get('mode');
      const runMode = modeValue && ['normal', 'tutorial', 'scenario', 'daily'].includes(modeValue)
        ? modeValue as ArchivedRunMode : undefined;
      return json({ runs: await options.archiveStore.listRuns({
        hasNotes: url.searchParams.get('hasNotes') === 'true', reaction, gameVersion, runMode,
      }) });
    }
    const slot = path === '/api/saves/scenario' ? 'scenario' : 'normal';
    const store = slot === 'scenario' ? options.scenarioSaveStore : options.store;
    if (slot === 'normal' && path !== '/api/saves/active') return json({ error: 'not_found' }, 404);
    if (!options.configured || !options.auth || !store)
      return json({ error: 'accounts_not_configured' }, 503);
    const session = await options.auth.api.getSession({ headers: request.headers });
    if (!session) return json({ error: 'unauthorized' }, 401);
    if (request.headers.get('x-roll-call-account-id') !== session.user.id)
      return json({ error: 'account_mismatch' }, 403);
    if (request.method === 'GET') {
      const save = await store.read(session.user.id);
      return json(saveResponse(modern && save ? { ...save, incremental: true } : save));
    }
    if (request.method !== 'PUT') return json({ error: 'method_not_allowed' }, 405, { Allow: 'GET, PUT' });

    let body: Record<string, unknown>;
    try { body = await readUpdate(session.user.id); } catch (error) { return transferFailure(error); }
    if (!Number.isSafeInteger(body.expectedRevision) || (body.expectedRevision as number) < 0
      || !(body.expectedRunId === null || typeof body.expectedRunId === 'string')
      || typeof body.runId !== 'string' || !body.runId
      || typeof body.writeId !== 'string'
      || !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(body.writeId))
      return json({ error: 'invalid_request' }, 400);
    let trustedBase;
    if (modern && body.baseChunks !== undefined) {
      const base = await store.read(session.user.id);
      try { restorePrefix(body, base); } catch (error) { return transferFailure(error); }
      trustedBase = base?.snapshot;
    }
    let snapshot;
    try {
      snapshot = validatePortableRunSnapshot(body.snapshot, trustedBase);
      validateRunArchiveSnapshot(snapshot);
    } catch (error) {
      return json({ error: 'invalid_snapshot', message: error instanceof Error ? error.message : 'Invalid snapshot.' }, 400);
    }
    if (snapshot.slot !== slot || snapshot.runId !== body.runId)
      return json({ error: 'invalid_snapshot', message: 'Save belongs to a different run or mode.' }, 400);
    const snapshotJson = JSON.stringify(snapshot);
    if (!modern && new TextEncoder().encode(snapshotJson).byteLength > MAX_CLOUD_SAVE_SNAPSHOT_BYTES)
      return json({ error: 'save_too_large' }, 413);
    try {
      const save = await store.write(session.user.id, {
        expectedRevision: body.expectedRevision as number,
        expectedRunId: body.expectedRunId as string | null,
        runId: body.runId,
        writeId: body.writeId,
        snapshot,
        snapshotJson,
      });
      // Scenario records and achievements are handled by the existing archive/completion flows.
      if (slot === 'scenario') return writeResponse(save, modern);
      const progress = runRecordsFromSnapshot(snapshot);
      await options.playerRecordStore?.merge(session.user.id, progress);
      await options.playerProfileStore?.recordProgress?.(session.user.id,
        { ...(progress.highestScore === null ? {} : { score: progress.highestScore }),
          ...gameplayAchievementEvidence(snapshot), sourceFor:key=>awardSource(snapshot,key) }, nowForRequest);
      await options.archiveStore?.syncRun(session.user.id, snapshot, snapshotJson, save.updatedAt);
      return writeResponse(save, modern);
    } catch (error) {
      if (error instanceof CloudSaveConflictError)
        return json({ error: 'revision_conflict', ...saveResponse(error.current) }, 409);
      if (error instanceof CloudSaveIdempotencyError) return json({ error: 'write_id_reused' }, 409);
      throw error;
    }
  };
}
