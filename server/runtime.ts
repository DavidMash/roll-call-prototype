import { createReadStream, existsSync, statSync } from 'node:fs';
import { createServer, type Server } from 'node:http';
import { extname, resolve, sep } from 'node:path';
import type Database from 'better-sqlite3';
import { createRollCallAccountApi, createRollCallAuth, MAX_CLOUD_SAVE_REQUEST_BYTES } from './accountApi.ts';
import { openRollCallDatabase, sqliteSaveParts, SqliteCloudSaveStore } from './database.ts';
import { SqliteRunArchiveStore } from './sqliteRunArchiveStore.ts';
import { SqliteScenarioCompletionStore } from './sqliteScenarioCompletionStore.ts';
import { SqlitePlayerRecordStore } from './sqlitePlayerRecordStore.ts';
import { SqlitePlayerProfileStore } from './sqlitePlayerProfileStore.ts';
import { SqliteTipProgressStore } from './sqliteTipProgressStore.ts';
import { sqliteGamePreferences } from './gamePreferenceStore.ts';
import { sqliteAccountWelcome } from './accountWelcome.ts';
import { RequestBodyTooLargeError, toFetchRequest, writeFetchResponse, writeJson } from './nodeHttp.ts';

export interface ProductionRuntimeConfig {
  baseUrl: string;
  betterAuthSecret: string;
  googleClientId: string;
  googleClientSecret: string;
  databasePath: string;
  staticDirectory: string;
  host: string;
  port: number;
  allowInsecureHttp?: boolean;
  adminEmails?: ReadonlySet<string>;
}

export interface ProductionRuntime {
  server: Server;
  database: Database.Database;
  listen(): Promise<void>;
  close(): Promise<void>;
}

const contentTypes: Record<string, string> = {
  '.css': 'text/css; charset=utf-8', '.html': 'text/html; charset=utf-8', '.ico': 'image/x-icon',
  '.js': 'text/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8',
  '.map': 'application/json; charset=utf-8', '.png': 'image/png', '.svg': 'image/svg+xml',
  '.webp': 'image/webp', '.woff': 'font/woff', '.woff2': 'font/woff2',
};

function required(environment: NodeJS.ProcessEnv, name: string): string {
  const value = environment[name]?.trim();
  if (!value) throw new Error(`${name} is required.`);
  return value;
}

export function productionRuntimeConfig(environment: NodeJS.ProcessEnv = process.env): ProductionRuntimeConfig {
  const baseUrl = required(environment, 'ROLL_CALL_BASE_URL').replace(/\/$/, '');
  const parsedBaseUrl = new URL(baseUrl);
  const allowInsecureHttp = environment.ROLL_CALL_ALLOW_INSECURE_HTTP === 'true';
  if (parsedBaseUrl.protocol !== 'https:' && !allowInsecureHttp)
    throw new Error('ROLL_CALL_BASE_URL must use HTTPS. Set ROLL_CALL_ALLOW_INSECURE_HTTP=true only for local smoke tests.');
  const betterAuthSecret = required(environment, 'ROLL_CALL_BETTER_AUTH_SECRET');
  if (betterAuthSecret.length < 32) throw new Error('ROLL_CALL_BETTER_AUTH_SECRET must be at least 32 characters.');
  const port = Number(environment.PORT ?? '10000');
  if (!Number.isInteger(port) || port < 0 || port > 65535) throw new Error('PORT must be a valid TCP port.');
  return {
    baseUrl,
    betterAuthSecret,
    googleClientId: required(environment, 'ROLL_CALL_GOOGLE_CLIENT_ID'),
    googleClientSecret: required(environment, 'ROLL_CALL_GOOGLE_CLIENT_SECRET'),
    databasePath: required(environment, 'ROLL_CALL_DATABASE_PATH'),
    staticDirectory: resolve(environment.ROLL_CALL_STATIC_DIRECTORY ?? 'dist'),
    host: environment.HOST?.trim() || '0.0.0.0',
    port,
    allowInsecureHttp,
    adminEmails: new Set((environment.ROLL_CALL_ADMIN_EMAILS ?? '').split(',')
      .map(email => email.trim().toLowerCase()).filter(Boolean)),
  };
}

function resolveStaticPath(root: string, pathname: string): string | null {
  let decoded: string;
  try { decoded = decodeURIComponent(pathname); } catch { return null; }
  if (decoded.includes('\0')) return null;
  const candidate = resolve(root, `.${decoded}`);
  return candidate === root || candidate.startsWith(`${root}${sep}`) ? candidate : null;
}

export function createProductionRuntime(config: ProductionRuntimeConfig): ProductionRuntime {
  const baseUrl = config.baseUrl.replace(/\/$/, '');
  const database = openRollCallDatabase(config.databasePath);
  const auth = createRollCallAuth(database, { baseUrl, secret: config.betterAuthSecret,
    googleClientId: config.googleClientId, googleClientSecret: config.googleClientSecret });
  const accountApi = createRollCallAccountApi({ configured: true, auth,
    saveParts: sqliteSaveParts(database),
    store: new SqliteCloudSaveStore(database), scenarioSaveStore: new SqliteCloudSaveStore(database, 'active_scenario_save'),
    archiveStore: new SqliteRunArchiveStore(database),
    scenarioStore: new SqliteScenarioCompletionStore(database),
    playerRecordStore: new SqlitePlayerRecordStore(database),
    playerProfileStore: new SqlitePlayerProfileStore(database),
    tipProgressStore: new SqliteTipProgressStore(database),
    gamePreferences: sqliteGamePreferences(database),
    welcomeStore: sqliteAccountWelcome(database),
    adminEmails: config.adminEmails ?? new Set() });
  const staticRoot = resolve(config.staticDirectory);
  const server = createServer(async (request, response) => {
    const pathname = new URL(request.url ?? '/', baseUrl).pathname;
    try {
      if (pathname === '/healthz') {
        database.prepare('select 1').get();
        writeJson(response, 200, { status: 'ok' });
        return;
      }
      if (pathname.startsWith('/api/')) {
        const fetchRequest = await toFetchRequest(request, baseUrl, MAX_CLOUD_SAVE_REQUEST_BYTES);
        await writeFetchResponse(await accountApi(fetchRequest), response, request.method === 'HEAD');
        return;
      }
      if (request.method !== 'GET' && request.method !== 'HEAD') {
        response.setHeader('allow', 'GET, HEAD');
        writeJson(response, 405, { error: 'method_not_allowed' });
        return;
      }
      let file = resolveStaticPath(staticRoot, pathname);
      if (!file) { writeJson(response, 400, { error: 'invalid_path' }); return; }
      if (existsSync(file) && statSync(file).isDirectory()) file = resolve(file, 'index.html');
      if (!existsSync(file) || !statSync(file).isFile()) {
        const acceptsHtml = request.headers.accept?.includes('text/html') ?? false;
        if (extname(pathname) || !acceptsHtml) { writeJson(response, 404, { error: 'not_found' }); return; }
        file = resolve(staticRoot, 'index.html');
      }
      if (!existsSync(file) || !statSync(file).isFile()) { writeJson(response, 503, { error: 'game_not_built' }); return; }
      response.statusCode = 200;
      response.setHeader('content-type', contentTypes[extname(file).toLowerCase()] ?? 'application/octet-stream');
      response.setHeader('cache-control', pathname.startsWith('/assets/')
        ? 'public, max-age=31536000, immutable' : 'no-cache');
      if (request.method === 'HEAD') { response.end(); return; }
      createReadStream(file).on('error', () => {
        if (!response.headersSent) writeJson(response, 500, { error: 'static_read_failed' });
        else response.destroy();
      }).pipe(response);
    } catch (error) {
      if (error instanceof RequestBodyTooLargeError) {
        writeJson(response, 413, { error: 'save_too_large' });
        return;
      }
      console.error('[Roll Call runtime]', error instanceof Error ? error.message : error);
      if (!response.headersSent) writeJson(response, 500, { error: 'account_unavailable' });
      else response.destroy();
    }
  });
  let closed = false;
  return {
    server,
    database,
    listen: () => new Promise((resolveListen, reject) => {
      server.once('error', reject);
      server.listen(config.port, config.host, () => {
        server.off('error', reject);
        resolveListen();
      });
    }),
    close: () => new Promise((resolveClose, reject) => {
      if (closed) { resolveClose(); return; }
      closed = true;
      const finish = (error?: Error) => {
        try { database.close(); } catch { /* Already closed during startup failure. */ }
        if (error) reject(error); else resolveClose();
      };
      if (!server.listening) { finish(); return; }
      server.close(error => finish(error ?? undefined));
    }),
  };
}
