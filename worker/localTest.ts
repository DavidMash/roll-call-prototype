import { testUtils, type TestHelpers } from 'better-auth/plugins';
import { createRollCallAuth, type RollCallAuthFacade } from '../server/accountApi';
import { createRollCallWorker, type LocalAuthHooks, type RollCallWorkerEnv } from './worker';
import type { ExecutionContext, R2Bucket } from './cloudflareTypes';
import { R2CloudSaveStore } from './r2CloudSaveStore';
import { D1ScenarioCompletionStore } from './d1ScenarioCompletionStore';
import type { ScenarioCompletionStore } from '../server/scenarioCompletionStore';

type TestAuth = RollCallAuthFacade & { $context: Promise<{ test: TestHelpers }> };

let failNextR2Put = false;
let failNextScenarioWrite = false;

function testBucket(env: RollCallWorkerEnv): R2Bucket {
  return {
    get: key => env.SNAPSHOTS.get(key),
    async put(key, value, options) {
      if (failNextR2Put) {
        failNextR2Put = false;
        throw new Error('Injected local R2 write failure.');
      }
      return env.SNAPSHOTS.put(key, value, options);
    },
    delete: keys => env.SNAPSHOTS.delete(keys),
    list: options => env.SNAPSHOTS.list(options),
  };
}

function localAuth(env: RollCallWorkerEnv, context: ExecutionContext): TestAuth {
  return createRollCallAuth(env.DB, {
    baseUrl: env.ROLL_CALL_BASE_URL!,
    secret: env.ROLL_CALL_BETTER_AUTH_SECRET!,
    googleClientId: env.ROLL_CALL_GOOGLE_CLIENT_ID!,
    googleClientSecret: env.ROLL_CALL_GOOGLE_CLIENT_SECRET!,
    ipAddressHeaders: ['cf-connecting-ip'],
    backgroundTaskHandler: promise => context.waitUntil(promise),
    plugins: [testUtils()],
  }) as TestAuth;
}

const json = (value: unknown, init?: ResponseInit) => {
  const headers = new Headers(init?.headers);
  headers.set('content-type', 'application/json; charset=utf-8');
  headers.set('cache-control', 'no-store');
  return new Response(JSON.stringify(value), { ...init, headers });
};

const hooks: LocalAuthHooks = {
  auth: localAuth,
  bucket: testBucket,
  scenarioStore(env): ScenarioCompletionStore {
    const store = new D1ScenarioCompletionStore(env.DB);
    return {
      read: userId => store.read(userId),
      async merge(userId, completions) {
        if (failNextScenarioWrite) {
          failNextScenarioWrite = false;
          throw new Error('Injected local Scenario completion write failure.');
        }
        return store.merge(userId, completions);
      },
    };
  },
  async handle(request, env, _context, auth) {
    const url = new URL(request.url);
    if (!url.pathname.startsWith('/__local-test/')) return null;
    if (request.method === 'GET' && url.pathname.startsWith('/__local-test/avatar/')) {
      if (url.pathname.endsWith('/broken.svg')) return new Response('not found', { status: 404 });
      return new Response(`<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64">
        <rect width="64" height="64" fill="#12b886"/><circle cx="32" cy="25" r="13" fill="#fff"/>
        <path d="M10 64c2-17 10-25 22-25s20 8 22 25" fill="#fff"/></svg>`,
      { headers: { 'content-type': 'image/svg+xml' } });
    }
    if (request.method !== 'POST') return json({ error: 'method_not_allowed' }, { status: 405 });
    if (url.pathname === '/__local-test/reset') {
      failNextR2Put = false;
      failNextScenarioWrite = false;
      await env.DB.exec(`delete from scenario_completion;
        delete from player_record;
        delete from playtest_note;
        delete from run_summary;
        delete from active_run_save;
        delete from session;
        delete from account;
        delete from verification;
        delete from rateLimit;
        delete from user;`);
      let cursor: string | undefined;
      do {
        const page = await env.SNAPSHOTS.list({ ...(cursor ? { cursor } : {}), limit: 1_000 });
        if (page.objects.length) await env.SNAPSHOTS.delete(page.objects.map(object => object.key));
        cursor = page.truncated ? page.cursor : undefined;
      } while (cursor);
      return json({ ok: true });
    }
    if (url.pathname === '/__local-test/fail-next-r2-put') {
      failNextR2Put = true;
      return json({ ok: true });
    }
    if (url.pathname === '/__local-test/fail-next-scenario-write') {
      failNextScenarioWrite = true;
      return json({ ok: true });
    }
    if (url.pathname === '/__local-test/r2-keys') {
      const page = await env.SNAPSHOTS.list({ limit: 1_000 });
      return json({ keys: page.objects.map(object => object.key) });
    }
    if (url.pathname === '/__local-test/create-r2-orphan') {
      const key = `active/orphan-test/${crypto.randomUUID()}.json`;
      await env.SNAPSHOTS.put(key, '{}');
      return json({ key });
    }
    if (url.pathname === '/__local-test/cleanup-r2-orphans') {
      const deleted = await new R2CloudSaveStore(env.DB, env.SNAPSHOTS).cleanupAllOrphans(0);
      return json({ deleted });
    }
    if (url.pathname === '/__local-test/login') {
      const input = await request.json() as { id?: unknown; name?: unknown; email?: unknown; image?: unknown };
      if (typeof input.id !== 'string' || typeof input.name !== 'string' || typeof input.email !== 'string')
        return json({ error: 'invalid_request' }, { status: 400 });
      if (input.image !== undefined && input.image !== null && typeof input.image !== 'string')
        return json({ error: 'invalid_request' }, { status: 400 });
      const test = (await (auth as TestAuth).$context).test;
      const found = await env.DB.prepare('select id from user where id = ?').bind(input.id).all<{ id: string }>();
      if (!found.results[0]) {
        const user = test.createUser({ id: input.id, name: input.name, email: input.email, emailVerified: true,
          image: typeof input.image === 'string' ? input.image : null });
        await test.saveUser(user);
      }
      const login = await test.login({ userId: input.id });
      const headers = new Headers();
      for (const cookie of login.cookies) {
        const attributes = [`Path=${cookie.path}`, `SameSite=${cookie.sameSite ?? 'Lax'}`];
        if (cookie.httpOnly) attributes.push('HttpOnly');
        if (cookie.secure) attributes.push('Secure');
        headers.append('set-cookie', `${cookie.name}=${cookie.value}; ${attributes.join('; ')}`);
      }
      return json({ user: login.user }, { headers });
    }
    return json({ error: 'not_found' }, { status: 404 });
  },
};

export default createRollCallWorker(hooks);
