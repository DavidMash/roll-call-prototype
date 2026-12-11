import { createRollCallAccountApi, createRollCallAuth } from '../server/accountApi';
import type { RollCallAuthFacade } from '../server/accountApi';
import { R2CloudSaveStore } from './r2CloudSaveStore';
import { R2RunArchiveStore } from './r2RunArchiveStore';
import { D1ScenarioCompletionStore } from './d1ScenarioCompletionStore';
import { D1PlayerRecordStore } from './d1PlayerRecordStore';
import { D1DailyRunStore } from './d1DailyRunStore';
import { D1PlayerProfileStore } from './d1PlayerProfileStore';
import { D1TipProgressStore } from './d1TipProgressStore';
import { GamePreferenceStore } from '../server/gamePreferenceStore';
import { d1AccountWelcome } from '../server/accountWelcome';
import type { GamePreferences } from '../src/uiSettings';
import type { ScenarioCompletionStore } from '../server/scenarioCompletionStore';
import type { DailyRunStore } from '../server/dailyRunStore';
import type { D1Database, ExecutionContext, Fetcher, R2Bucket, WorkerHandler } from './cloudflareTypes';

export interface RollCallWorkerEnv {
  DB: D1Database;
  SNAPSHOTS: R2Bucket;
  ASSETS: Fetcher;
  ROLL_CALL_BASE_URL?: string;
  ROLL_CALL_BETTER_AUTH_SECRET?: string;
  ROLL_CALL_GOOGLE_CLIENT_ID?: string;
  ROLL_CALL_GOOGLE_CLIENT_SECRET?: string;
  ROLL_CALL_DIAGNOSTICS?: string;
  ROLL_CALL_ADMIN_EMAILS?: string;
}

export interface LocalAuthHooks {
  auth(env: RollCallWorkerEnv, context: ExecutionContext): RollCallAuthFacade;
  bucket?(env: RollCallWorkerEnv): R2Bucket;
  scenarioStore?(env: RollCallWorkerEnv): ScenarioCompletionStore;
  dailyRunStore?(env: RollCallWorkerEnv): DailyRunStore;
  imageFetch?: typeof fetch;
  now?(): number;
  handle(request: Request, env: RollCallWorkerEnv, context: ExecutionContext,
    auth: RollCallAuthFacade): Promise<Response | null>;
}

const configured = (env: RollCallWorkerEnv) => !!env.ROLL_CALL_BASE_URL
  && (env.ROLL_CALL_BETTER_AUTH_SECRET?.length ?? 0) >= 32
  && !!env.ROLL_CALL_GOOGLE_CLIENT_ID && !!env.ROLL_CALL_GOOGLE_CLIENT_SECRET;

function createAuth(env: RollCallWorkerEnv, context: ExecutionContext): RollCallAuthFacade {
  return createRollCallAuth(env.DB, {
    baseUrl: env.ROLL_CALL_BASE_URL!,
    secret: env.ROLL_CALL_BETTER_AUTH_SECRET!,
    googleClientId: env.ROLL_CALL_GOOGLE_CLIENT_ID!,
    googleClientSecret: env.ROLL_CALL_GOOGLE_CLIENT_SECRET!,
    ipAddressHeaders: ['cf-connecting-ip'],
    backgroundTaskHandler: promise => context.waitUntil(promise),
  });
}

function withUsage(response: Response, store: R2CloudSaveStore, enabled: boolean): Response {
  if (!enabled) return response;
  const usage = store.consumeUsage();
  if (!usage.statements) return response;
  const headers = new Headers(response.headers);
  headers.set('server-timing', `roll_call_d1;dur=${usage.durationMs.toFixed(3)}`);
  headers.set('x-roll-call-d1-statements', String(usage.statements));
  headers.set('x-roll-call-d1-rows-read', String(usage.rowsRead));
  headers.set('x-roll-call-d1-rows-written', String(usage.rowsWritten));
  headers.set('x-roll-call-r2-reads', String(usage.r2Reads));
  headers.set('x-roll-call-r2-writes', String(usage.r2Writes));
  headers.set('x-roll-call-r2-deletes', String(usage.r2Deletes));
  headers.set('x-roll-call-r2-lists', String(usage.r2Lists));
  return new Response(response.body, { status: response.status, statusText: response.statusText, headers });
}

export function createRollCallWorker(localAuth?: LocalAuthHooks): WorkerHandler<RollCallWorkerEnv> {
  return {
    async fetch(request, env, context) {
      const path = new URL(request.url).pathname;
      const diceTesterRoute = path.replace(/\/+$/, '') === '/dice-animation-tester';
      if (!path.startsWith('/api/') && !path.startsWith('/__local-test/') && !diceTesterRoute)
        return env.ASSETS.fetch(request);
      const hasAccounts = configured(env);
      const auth = hasAccounts ? (localAuth?.auth(env, context) ?? createAuth(env, context)) : null;
      const adminEmails = new Set((env.ROLL_CALL_ADMIN_EMAILS ?? '').split(',')
        .map(email => email.trim().toLowerCase()).filter(Boolean));
      if (diceTesterRoute) {
        const session = await auth?.api.getSession({ headers: request.headers });
        if (!session || !adminEmails.has(session.user.email.toLowerCase()))
          return Response.redirect(new URL('/', request.url), 302);
        return env.ASSETS.fetch(request);
      }
      if (localAuth && auth) {
        const localResponse = await localAuth.handle(request, env, context, auth);
        if (localResponse) return localResponse;
      }
      const store = hasAccounts ? new R2CloudSaveStore(env.DB,
        localAuth?.bucket?.(env) ?? env.SNAPSHOTS, promise => context.waitUntil(promise)) : null;
      const bucket = localAuth?.bucket?.(env) ?? env.SNAPSHOTS;
      const scenarioSaveStore = hasAccounts ? new R2CloudSaveStore(env.DB, bucket,
        promise => context.waitUntil(promise), 'active_scenario_save') : null;
      const archiveStore = hasAccounts ? new R2RunArchiveStore(env.DB, bucket) : null;
      const scenarioStore = hasAccounts
        ? (localAuth?.scenarioStore?.(env) ?? new D1ScenarioCompletionStore(env.DB)) : null;
      const playerRecordStore = hasAccounts ? new D1PlayerRecordStore(env.DB, bucket) : null;
      const dailyRunStore = hasAccounts
        ? (localAuth?.dailyRunStore?.(env) ?? new D1DailyRunStore(env.DB, bucket, localAuth?.now)) : null;
      const playerProfileStore = hasAccounts ? new D1PlayerProfileStore(env.DB, bucket ?? undefined) : null;
      const tipProgressStore = hasAccounts ? new D1TipProgressStore(env.DB) : null;
      const handler = createRollCallAccountApi({ configured: hasAccounts, auth, store, scenarioSaveStore, archiveStore,
        saveParts: { async get(key) { return (await bucket.get(key))?.text() ?? null; },
          async put(key, value) { if (!await bucket.put(key, value)) throw new Error('Failed to stage save part.'); } },
        scenarioStore, playerRecordStore, dailyRunStore, playerProfileStore, tipProgressStore,
        welcomeStore: hasAccounts ? d1AccountWelcome(env.DB) : null,
        gamePreferences: hasAccounts ? new GamePreferenceStore(async (sql, values) =>
          (await env.DB.prepare(sql).bind(...values).all<GamePreferences>()).results[0]) : null,
        adminEmails, now: localAuth?.now, imageFetch: localAuth?.imageFetch });
      const response = await handler(request);
      return store ? withUsage(response, store, env.ROLL_CALL_DIAGNOSTICS === 'true') : response;
    },
    scheduled(_controller, env, context) {
      context.waitUntil(expireSaveParts(env.SNAPSHOTS));
      const store = new R2CloudSaveStore(env.DB, env.SNAPSHOTS);
      context.waitUntil(store.cleanupAllOrphans());
      context.waitUntil(new R2CloudSaveStore(env.DB, env.SNAPSHOTS, undefined, 'active_scenario_save').cleanupAllOrphans());
      context.waitUntil(new R2RunArchiveStore(env.DB, env.SNAPSHOTS).cleanupOrphans());
      context.waitUntil(new D1DailyRunStore(env.DB, env.SNAPSHOTS).cleanupOrphans());
      context.waitUntil(new D1DailyRunStore(env.DB, env.SNAPSHOTS).finalizeClosedDailies(Date.now())
        .then(result => console.log('[daily-finalizer]', JSON.stringify(result)))
        .catch(error => console.error('[daily-finalizer]', error)));
      context.waitUntil(new D1PlayerProfileStore(env.DB, env.SNAPSHOTS).backfillRecoverableAccounts(Date.now())
        .then(result => console.log('[achievement-backfill]', JSON.stringify(result)))
        .catch(error => console.error('[achievement-backfill]', error)));
    },
  };
}

async function expireSaveParts(bucket: R2Bucket) {
  const cutoff = Date.now() - 86_400_000;
  let cursor: string | undefined;
  do {
    const page = await bucket.list({ prefix: 'save-uploads/', cursor, limit: 1000 });
    const expired = page.objects.filter(object => object.uploaded.getTime() < cutoff).map(object => object.key);
    if (expired.length) await bucket.delete(expired);
    cursor = page.truncated ? page.cursor : undefined;
  } while (cursor);
}
