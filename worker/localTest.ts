import { verifyFixture } from './battleVerification';
import { testUtils, type TestHelpers } from 'better-auth/plugins';
import { createRollCallAuth, type RollCallAuthFacade } from '../server/accountApi';
import { createRollCallWorker, type LocalAuthHooks, type RollCallWorkerEnv } from './worker';
import type { ExecutionContext, R2Bucket } from './cloudflareTypes';
import { R2CloudSaveStore } from './r2CloudSaveStore';
import { D1ScenarioCompletionStore } from './d1ScenarioCompletionStore';
import { D1DailyRunStore } from './d1DailyRunStore';
import type { ScenarioCompletionStore } from '../server/scenarioCompletionStore';
import {
  DailyRunPrototype, dailyChallengeAt, measureDailyReplay, standardDailySetup,
  type DailyActionBatch, type DailyChallenge, type DailySetupFactory,
} from '../server/dailyRunVerifier';
import { newRun } from '../src/game/engine';
import { sessionForState } from '../src/game/ledger';

type TestAuth = RollCallAuthFacade & { $context: Promise<{ test: TestHelpers }> };

let failNextR2Put = false;
let failNextScenarioWrite = false;
let dailyNow = Date.now();
const localDailySetup: DailySetupFactory = challenge => {
  if (challenge.startingSetup !== 'local-time-travel-v1') return standardDailySetup(challenge);
  const initial = newRun(challenge.seed);
  initial.state.round = 9;
  initial.state.phase = 'specialOffer';
  initial.state.shop = null;
  initial.state.roundSummary = null;
  initial.state.flameSelection = null;
  initial.state.specialOffer = { offers: [{ id: 77, type: 'timeTravel' }], acquired: false };
  initial.state.handLevels.ones = 8;
  return { ...initial, session: sessionForState(initial.state) };
};
let dailyPrototype = new DailyRunPrototype(localDailySetup, () => dailyNow);
const dailyChallenges = new Map<string, DailyChallenge>();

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
  imageFetch: async input => {
    const url = new URL(typeof input === 'string' ? input : input instanceof URL ? input.href : input.url);
    if (url.pathname.includes('broken')) return new Response('not found', { status: 404 });
    const bytes = Uint8Array.from(atob('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII='),
      character => character.charCodeAt(0));
    return new Response(bytes, { headers: { 'content-type': 'image/png' } });
  },
  now: () => dailyNow,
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
    if (url.pathname === '/__local-test/battle-replay' && request.method==='POST'){
      try{
        const {name,actions}=await request.json() as Parameters<typeof verifyFixture>[0];
        const result=verifyFixture({name,actions});
        return Response.json({accepted:result.acceptedActionCount,phase:result.state.phase,receipts:result.state.battleJournal?.receipts.length});
      }catch(error){return Response.json({error:String(error)},{status:400})}
    }
    if (url.pathname === '/__local-test/reset') {
      failNextR2Put = false;
      failNextScenarioWrite = false;
      dailyNow = Date.now();
      dailyPrototype = new DailyRunPrototype(localDailySetup, () => dailyNow);
      dailyChallenges.clear();
      await env.DB.exec(`delete from daily_attempt;
        delete from daily_challenge;
        delete from feature_state;
        delete from scenario_completion;
        delete from player_record;
        delete from playtest_note;
        delete from run_summary;
        delete from active_scenario_save;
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
    if (url.pathname === '/__local-test/daily-clock') {
      const input = await request.json() as { now?: unknown };
      if (typeof input.now !== 'number' || !Number.isFinite(input.now))
        return json({ error: 'invalid_request' }, { status: 400 });
      dailyNow = input.now;
      return json({ now: dailyNow });
    }
    if (url.pathname === '/__local-test/finalize-dailies') {
      const result = await new D1DailyRunStore(env.DB, env.SNAPSHOTS).finalizeClosedDailies(dailyNow);
      return json(result);
    }
    if (url.pathname === '/__local-test/stage-finalization-interruption') {
      const input = await request.json() as { challengeId?: unknown };
      if (typeof input.challengeId !== 'string') return json({ error: 'invalid_request' }, { status: 400 });
      const progress = await env.DB.prepare(`select user_id, score, furthest_round from daily_leaderboard_progress
        where challenge_id = ? order by user_id limit 1`).bind(input.challengeId)
        .all<{ user_id: string; score: string; furthest_round: number }>();
      const row = progress.results[0];
      if (!row) return json({ error: 'no_progress' }, { status: 400 });
      await env.DB.prepare(`insert into daily_finalization (challenge_id, status, eligible_count, started_at)
        values (?, 'staging', 1, ?) on conflict(challenge_id) do update set status = 'staging'`)
        .bind(input.challengeId, dailyNow).run();
      await env.DB.prepare(`insert into daily_official_finish
        (challenge_id, user_id, score, furthest_round, official_rank, eligible_count)
        values (?, ?, ?, ?, 99, 1) on conflict(challenge_id, user_id) do update set official_rank = 99`)
        .bind(input.challengeId, row.user_id, row.score, row.furthest_round).run();
      return json({ staged: true });
    }
    if (url.pathname.startsWith('/__local-test/daily-')) {
      const session = await auth.api.getSession({ headers: request.headers });
      if (!session) return json({ error: 'unauthorized' }, { status: 401 });
      try {
        if (url.pathname === '/__local-test/daily-challenge') {
          const input = await request.json().catch(() => ({})) as { fixture?: unknown };
          const base = dailyChallengeAt(dailyNow);
          const challenge = input.fixture === 'time-travel'
            ? { ...base, id: `${base.id}:local-time-travel`, seed: `${base.seed}:local-time-travel`,
                startingSetup: 'local-time-travel-v1' }
            : base;
          dailyChallenges.set(challenge.id, challenge);
          return json({ challenge });
        }
        const input = await request.json() as Record<string, unknown>;
        const challengeId = input.challengeId;
        if (typeof challengeId !== 'string') return json({ error: 'invalid_request' }, { status: 400 });
        const challenge = dailyChallenges.get(challengeId);
        if (!challenge) return json({ error: 'unknown_challenge' }, { status: 404 });
        if (url.pathname === '/__local-test/daily-start')
          return json({ attempt: dailyPrototype.start(session.user.id, challenge) });
        if (url.pathname === '/__local-test/daily-actions')
          return json({ receipt: dailyPrototype.submit(session.user.id, challenge, input.batch as DailyActionBatch) });
        if (url.pathname === '/__local-test/daily-resume')
          return json({ snapshot: await dailyPrototype.resumeSnapshot(session.user.id, challenge.id) });
        if (url.pathname === '/__local-test/daily-measure') {
          if (!Array.isArray(input.actions) || typeof input.checkpointActionCount !== 'number')
            return json({ error: 'invalid_request' }, { status: 400 });
          return json({ measurement: measureDailyReplay(challenge, input.actions as DailyActionBatch['actions'],
            input.checkpointActionCount) });
        }
      } catch (error) {
        return json({ error: error instanceof Error ? error.message : String(error) }, { status: 400 });
      }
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
