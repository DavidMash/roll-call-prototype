import type { IncomingMessage, ServerResponse } from 'node:http';
import type { Plugin, PreviewServer, ViteDevServer } from 'vite';
import { MAX_CLOUD_SAVE_REQUEST_BYTES } from './accountApi';
import { sqliteGamePreferences } from './gamePreferenceStore.ts';
import { sqliteAccountWelcome } from './accountWelcome.ts';
import { RequestBodyTooLargeError, toFetchRequest, writeFetchResponse, writeJson } from './nodeHttp';

interface AccountPluginEnvironment {
  ROLL_CALL_BASE_URL?: string;
  ROLL_CALL_BETTER_AUTH_SECRET?: string;
  ROLL_CALL_GOOGLE_CLIENT_ID?: string;
  ROLL_CALL_GOOGLE_CLIENT_SECRET?: string;
  ROLL_CALL_DATABASE_PATH?: string;
  ROLL_CALL_ADMIN_EMAILS?: string;
}

async function install(server: ViteDevServer | PreviewServer, environment: AccountPluginEnvironment): Promise<void> {
  const [{ createRollCallAccountApi, createRollCallAuth },
    { openRollCallDatabase, sqliteSaveParts, SqliteCloudSaveStore }, { SqliteRunArchiveStore },
    { SqliteScenarioCompletionStore }, { SqlitePlayerRecordStore }, { SqlitePlayerProfileStore },
    { SqliteTipProgressStore }] = await Promise.all([
    import('./accountApi.ts'), import('./database.ts'), import('./sqliteRunArchiveStore.ts'),
    import('./sqliteScenarioCompletionStore.ts'),
    import('./sqlitePlayerRecordStore.ts'),
    import('./sqlitePlayerProfileStore.ts'),
    import('./sqliteTipProgressStore.ts'),
  ]);
  const baseUrl = environment.ROLL_CALL_BASE_URL?.replace(/\/$/, '') ?? '';
  const secret = environment.ROLL_CALL_BETTER_AUTH_SECRET ?? '';
  const googleClientId = environment.ROLL_CALL_GOOGLE_CLIENT_ID ?? '';
  const googleClientSecret = environment.ROLL_CALL_GOOGLE_CLIENT_SECRET ?? '';
  const configured = !!baseUrl && secret.length >= 32 && !!googleClientId && !!googleClientSecret;
  // The account verifier imports the game engine. Without configured accounts
  // it cannot run. Keep those files in the browser graph, but avoid restarting
  // Vite and re-importing its entire config bundle on every gameplay edit.
  if (!configured && 'watcher' in server) {
    const game = server.config.root + '/src/game/';
    const dependencies = server.config.configFileDependencies;
    for (let i = dependencies.length - 1; i >= 0; i--) {
      if (dependencies[i].startsWith(game)) dependencies.splice(i, 1);
    }
  }
  const database = configured
    ? openRollCallDatabase(environment.ROLL_CALL_DATABASE_PATH ?? '.roll-call/roll-call.sqlite') : null;
  const auth = database ? createRollCallAuth(database, { baseUrl, secret, googleClientId, googleClientSecret }) : null;
  const handler = createRollCallAccountApi({ configured, auth,
    saveParts: database ? sqliteSaveParts(database) : null,
    store: database ? new SqliteCloudSaveStore(database) : null,
    scenarioSaveStore: database ? new SqliteCloudSaveStore(database, 'active_scenario_save') : null,
    archiveStore: database ? new SqliteRunArchiveStore(database) : null,
    scenarioStore: database ? new SqliteScenarioCompletionStore(database) : null,
    playerRecordStore: database ? new SqlitePlayerRecordStore(database) : null,
    playerProfileStore: database ? new SqlitePlayerProfileStore(database) : null,
    tipProgressStore: database ? new SqliteTipProgressStore(database) : null,
    gamePreferences: database ? sqliteGamePreferences(database) : null,
    welcomeStore: database ? sqliteAccountWelcome(database) : null,
    adminEmails: new Set((environment.ROLL_CALL_ADMIN_EMAILS ?? '').split(',')
      .map(email => email.trim().toLowerCase()).filter(Boolean)) });
  server.httpServer?.once('close', () => database?.close());
  server.middlewares.use(async (nodeRequest: IncomingMessage, nodeResponse: ServerResponse, next) => {
    const pathname = new URL(nodeRequest.url ?? '/', baseUrl || 'http://localhost').pathname;
    if (!pathname.startsWith('/api/')) { next(); return; }
    try {
      const origin = baseUrl || `http://${nodeRequest.headers.host ?? 'localhost'}`;
      const request = await toFetchRequest(nodeRequest, origin, MAX_CLOUD_SAVE_REQUEST_BYTES);
      await writeFetchResponse(await handler(request), nodeResponse, nodeRequest.method === 'HEAD');
    } catch (error) {
      if (error instanceof RequestBodyTooLargeError) {
        writeJson(nodeResponse, 413, { error: 'save_too_large' });
        return;
      }
      console.error('[Roll Call account API]', error instanceof Error ? error.message : error);
      writeJson(nodeResponse, 500, { error: 'account_unavailable' });
    }
  });
}

export function rollCallAccountPlugin(environment: AccountPluginEnvironment): Plugin {
  return {
    name: 'roll-call-account-api',
    configureServer(server) { return install(server, environment); },
    configurePreviewServer(server) { return install(server, environment); },
  };
}
