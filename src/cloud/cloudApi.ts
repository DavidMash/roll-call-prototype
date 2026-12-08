import { createAuthClient } from 'better-auth/react';
import type { PortableRunSnapshot } from '../game/runRepository';
import type {
  ArchivedRunMode, PlaytestNoteRecord, RunDetailProjection, RunSummaryProjection, SavePlaytestNoteInput,
} from '../../server/runExplorer';
import type { ScenarioCompletion } from '../../server/scenarioCompletionStore';
import type { PlayerRecords } from '../game/playerRecords';
import type { DailyRunStatus, DailySaveRecord } from '../../server/dailyRunStore';
import type { OwnerPlayerProfile, PlayerAvatarSource, PlayerAvatarThemeKey,
  PublicPlayerProfile } from '../../server/playerProfileStore';
import type { AccountTipProgress } from '../../server/tipProgressStore';
import { isGamePreferences, type GamePreferences } from '../uiSettings';

export interface AccountUser { id: string; name: string; email: string; image?: string | null }
export interface AccountSessionResponse { configured: boolean; user: AccountUser | null; admin?: boolean; welcomeDismissed?: boolean }
export interface RemoteSave {
  revision: number;
  runId: string;
  snapshot: PortableRunSnapshot;
  updatedAt: number;
}

export async function accountPreferences(accountId: string, method: 'GET' | 'PUT' | 'PATCH',
  signal: AbortSignal, patch?: Partial<GamePreferences>): Promise<GamePreferences | null> {
  const response = await fetch('/api/account/preferences', { method, credentials: 'same-origin', signal,
    headers: { 'X-Roll-Call-Account-Id': accountId, ...(patch && { 'Content-Type': 'application/json' }) },
    body: patch ? JSON.stringify(patch) : undefined });
  const body = await responseJson(response);
  if (!response.ok) throw new CloudApiError(response.status, String(body.error ?? 'preference_sync_failed'));
  if (method === 'GET' && body.preferences === null) return null;
  if (!isGamePreferences(body.preferences)) throw new Error('invalid_game_preferences');
  return body.preferences;
}

export class CloudApiError extends Error {
  constructor(readonly status: number, readonly code: string, readonly save: RemoteSave | null = null) {
    super(code);
  }
}

export const ACCOUNT_WRITE_EVENT = 'roll-call:account-write';
function accountWriteCompleted(accountId: string): void {
  if (typeof window !== 'undefined') window.dispatchEvent(new CustomEvent(ACCOUNT_WRITE_EVENT, { detail: accountId }));
}

export interface CloudSaveApi {
  getActiveSave(accountId: string, signal?: AbortSignal): Promise<RemoteSave | null>;
  putActiveSave(input: {
    accountId: string;
    expectedRevision: number;
    expectedRunId: string | null;
    runId: string;
    writeId: string;
    snapshot: PortableRunSnapshot;
  }, signal?: AbortSignal): Promise<RemoteSave>;
}

export interface ScenarioCompletionApi {
  getCompletions(accountId: string, signal?: AbortSignal): Promise<ScenarioCompletion[]>;
  mergeCompletions(accountId: string, completions: readonly ScenarioCompletion[],
    signal?: AbortSignal): Promise<ScenarioCompletion[]>;
}

export interface PlayerRecordApi {
  getRecords(accountId: string, signal?: AbortSignal): Promise<PlayerRecords>;
  mergeRecords(accountId: string, records: PlayerRecords, signal?: AbortSignal): Promise<PlayerRecords>;
}

export interface TipProgressApi {
  getProgress(accountId: string, signal?: AbortSignal): Promise<AccountTipProgress>;
  mergeSeen(accountId: string, seen: readonly string[], signal?: AbortSignal): Promise<AccountTipProgress>;
  setEnabled(accountId: string, enabled: boolean, signal?: AbortSignal): Promise<AccountTipProgress>;
}

export interface DailyRunApi {
  getStatus(accountId: string, signal?: AbortSignal): Promise<DailyRunStatus>;
  start(accountId: string, signal?: AbortSignal): Promise<DailyRunStatus>;
  putSave(input: { accountId: string; attemptId: string; expectedRevision: number;
    expectedRunId: string | null; runId: string; writeId: string; snapshot: PortableRunSnapshot },
    signal?: AbortSignal): Promise<DailySaveRecord>;
  submitResult(input: { accountId: string; attemptId: string; submissionId: string;
    runId: string }, signal?: AbortSignal): Promise<DailyRunStatus>;
}

export async function getOwnerPlayerProfile(accountId: string, signal?: AbortSignal): Promise<OwnerPlayerProfile> {
  const response = await fetch('/api/players/me', { credentials: 'same-origin', signal,
    headers: { 'X-Roll-Call-Account-Id': accountId } });
  const body = await responseJson(response);
  if (!response.ok) throw new CloudApiError(response.status, String(body.error ?? 'profile_read_failed'));
  return body as unknown as OwnerPlayerProfile;
}
export async function getPublicPlayerProfile(playerId: string, signal?: AbortSignal): Promise<PublicPlayerProfile> {
  const response = await fetch(`/api/players/${encodeURIComponent(playerId)}`, { credentials: 'same-origin', signal });
  const body = await responseJson(response);
  if (!response.ok) throw new CloudApiError(response.status, String(body.error ?? 'profile_read_failed'));
  return body as unknown as PublicPlayerProfile;
}
export async function updatePlayerDisplayName(accountId: string, displayName: string): Promise<OwnerPlayerProfile> {
  const response = await fetch('/api/players/me/display-name', { method: 'PATCH', credentials: 'same-origin',
    headers: { 'Content-Type': 'application/json', 'X-Roll-Call-Account-Id': accountId },
    body: JSON.stringify({ displayName }) });
  const body = await responseJson(response);
  if (!response.ok) throw new CloudApiError(response.status, String(body.error ?? 'display_name_update_failed'));
  return body as unknown as OwnerPlayerProfile;
}
export async function updatePlayerAvatar(accountId: string, source: PlayerAvatarSource,
  themeKey?: PlayerAvatarThemeKey): Promise<OwnerPlayerProfile> {
  const response = await fetch('/api/players/me/avatar', { method: 'PATCH', credentials: 'same-origin',
    headers: { 'Content-Type': 'application/json', 'X-Roll-Call-Account-Id': accountId },
    body: JSON.stringify({ source, ...(themeKey ? { themeKey } : {}) }) });
  const body = await responseJson(response);
  if (!response.ok) throw new CloudApiError(response.status, String(body.error ?? 'avatar_update_failed'));
  return body as unknown as OwnerPlayerProfile;
}
export async function markBadgeNotificationSeen(accountId: string, badgeKey: string): Promise<void> {
  const response = await fetch(`/api/achievement-notifications/${encodeURIComponent(badgeKey)}/seen`, {
    method: 'POST', credentials: 'same-origin', headers: { 'X-Roll-Call-Account-Id': accountId },
  });
  if (!response.ok) { const body = await responseJson(response);
    throw new CloudApiError(response.status, String(body.error ?? 'notification_update_failed')); }
}

async function responseJson(response: Response): Promise<Record<string, unknown>> {
  try { return await response.json() as Record<string, unknown>; }
  catch { throw new CloudApiError(response.status, 'invalid_server_response'); }
}

export const browserCloudSaveApi: CloudSaveApi = {
  async getActiveSave(accountId, signal) {
    const response = await fetch('/api/saves/active', { credentials: 'same-origin', signal,
      headers: { 'X-Roll-Call-Account-Id': accountId } });
    const body = await responseJson(response);
    if (!response.ok) throw new CloudApiError(response.status, String(body.error ?? 'cloud_read_failed'));
    return (body.save ?? null) as RemoteSave | null;
  },
  async putActiveSave(input, signal) {
    const response = await fetch('/api/saves/active', {
      method: 'PUT', credentials: 'same-origin', signal,
      headers: { 'Content-Type': 'application/json', 'X-Roll-Call-Account-Id': input.accountId },
      body: JSON.stringify(input),
    });
    const body = await responseJson(response);
    if (!response.ok) throw new CloudApiError(response.status, String(body.error ?? 'cloud_write_failed'),
      (body.save ?? null) as RemoteSave | null);
    accountWriteCompleted(input.accountId);
    return body.save as RemoteSave;
  },
};

export const browserScenarioCompletionApi: ScenarioCompletionApi = {
  async getCompletions(accountId, signal) {
    const response = await fetch('/api/scenarios/completions', { credentials: 'same-origin', signal,
      headers: { 'X-Roll-Call-Account-Id': accountId } });
    const body = await responseJson(response);
    if (!response.ok) throw new CloudApiError(response.status, String(body.error ?? 'scenario_progress_read_failed'));
    return body.completions as ScenarioCompletion[];
  },
  async mergeCompletions(accountId, completions, signal) {
    const response = await fetch('/api/scenarios/completions', {
      method: 'PUT', credentials: 'same-origin', signal,
      headers: { 'Content-Type': 'application/json', 'X-Roll-Call-Account-Id': accountId },
      body: JSON.stringify({ completions }),
    });
    const body = await responseJson(response);
    if (!response.ok) throw new CloudApiError(response.status, String(body.error ?? 'scenario_progress_write_failed'));
    accountWriteCompleted(accountId);
    return body.completions as ScenarioCompletion[];
  },
};

export const browserPlayerRecordApi: PlayerRecordApi = {
  async getRecords(accountId, signal) {
    const response = await fetch('/api/player-records', { credentials: 'same-origin', signal,
      headers: { 'X-Roll-Call-Account-Id': accountId } });
    const body = await responseJson(response);
    if (!response.ok) throw new CloudApiError(response.status, String(body.error ?? 'player_records_read_failed'));
    return body.records as PlayerRecords;
  },
  async mergeRecords(accountId, records, signal) {
    const response = await fetch('/api/player-records', { method: 'PUT', credentials: 'same-origin', signal,
      headers: { 'Content-Type': 'application/json', 'X-Roll-Call-Account-Id': accountId },
      body: JSON.stringify(records) });
    const body = await responseJson(response);
    if (!response.ok) throw new CloudApiError(response.status, String(body.error ?? 'player_records_write_failed'));
    accountWriteCompleted(accountId);
    return body.records as PlayerRecords;
  },
};

export const browserTipProgressApi: TipProgressApi = {
  async getProgress(accountId, signal) {
    const response = await fetch('/api/tips', { credentials: 'same-origin', signal,
      headers: { 'X-Roll-Call-Account-Id': accountId } });
    const body = await responseJson(response);
    if (!response.ok) throw new CloudApiError(response.status, String(body.error ?? 'tip_progress_read_failed'));
    return body.progress as unknown as AccountTipProgress;
  },
  async mergeSeen(accountId, seen, signal) {
    const response = await fetch('/api/tips/seen', { method: 'PUT', credentials: 'same-origin', signal,
      headers: { 'Content-Type': 'application/json', 'X-Roll-Call-Account-Id': accountId },
      body: JSON.stringify({ seen }) });
    const body = await responseJson(response);
    if (!response.ok) throw new CloudApiError(response.status, String(body.error ?? 'tip_progress_write_failed'));
    accountWriteCompleted(accountId);
    return body.progress as unknown as AccountTipProgress;
  },
  async setEnabled(accountId, enabled, signal) {
    const response = await fetch('/api/tips/preference', { method: 'PUT', credentials: 'same-origin', signal,
      headers: { 'Content-Type': 'application/json', 'X-Roll-Call-Account-Id': accountId },
      body: JSON.stringify({ enabled }) });
    const body = await responseJson(response);
    if (!response.ok) throw new CloudApiError(response.status, String(body.error ?? 'tip_preference_write_failed'));
    accountWriteCompleted(accountId);
    return body.progress as unknown as AccountTipProgress;
  },
};

async function dailyRequest(path: string, accountId: string, init: RequestInit = {}): Promise<Record<string, unknown>> {
  const headers = new Headers(init.headers);
  headers.set('X-Roll-Call-Account-Id', accountId);
  const response = await fetch(path, { ...init, credentials: 'same-origin', headers });
  const body = await responseJson(response);
  if (!response.ok) throw new CloudApiError(response.status, String(body.error ?? 'daily_run_failed'),
    (body.save ?? null) as RemoteSave | null);
  return body;
}

export const browserDailyRunApi: DailyRunApi = {
  async getStatus(accountId, signal) {
    return await dailyRequest('/api/daily', accountId, { signal }) as unknown as DailyRunStatus;
  },
  async start(accountId, signal) {
    const body = await dailyRequest('/api/daily/attempt', accountId, { method: 'POST', signal });
    return body as unknown as DailyRunStatus;
  },
  async putSave(input, signal) {
    const body = await dailyRequest('/api/daily/save', input.accountId, { method: 'PUT', signal,
      headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(input) });
    accountWriteCompleted(input.accountId);
    return body.save as DailySaveRecord;
  },
  async submitResult(input, signal) {
    const body = await dailyRequest('/api/daily/result', input.accountId, { method: 'POST', signal,
      headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(input) });
    accountWriteCompleted(input.accountId);
    return body as unknown as DailyRunStatus;
  },
};

export async function savePlaytestNote(accountId: string, input: SavePlaytestNoteInput,
  signal?: AbortSignal): Promise<PlaytestNoteRecord> {
  const response = await fetch('/api/playtest-notes', { method: 'POST', credentials: 'same-origin', signal,
    headers: { 'Content-Type': 'application/json', 'X-Roll-Call-Account-Id': accountId },
    body: JSON.stringify(input) });
  const body = await responseJson(response);
  if (!response.ok) throw new CloudApiError(response.status, String(body.error ?? 'note_save_failed'));
  return body.note as PlaytestNoteRecord;
}

export async function savePlaytestNoteWithArchive(accountId: string, input: SavePlaytestNoteInput,
  ensureArchived: () => Promise<void>): Promise<PlaytestNoteRecord> {
  try { return await savePlaytestNote(accountId, input); }
  catch (error) {
    if (!(error instanceof CloudApiError) || error.status !== 403 || error.code !== 'run_not_owned') throw error;
    await ensureArchived();
    return savePlaytestNote(accountId, input);
  }
}

export async function syncRunArchive(accountId: string, snapshot: PortableRunSnapshot,
  signal?: AbortSignal): Promise<void> {
  const response = await fetch('/api/run-archives', { method: 'PUT', credentials: 'same-origin', signal,
    headers: { 'Content-Type': 'application/json', 'X-Roll-Call-Account-Id': accountId },
    body: JSON.stringify({ snapshot }) });
  const body = await responseJson(response);
  if (!response.ok) throw new CloudApiError(response.status, String(body.error ?? 'archive_write_failed'));
}

export async function listExplorerRuns(filters: { hasNotes?: boolean; reaction?: string; gameVersion?: string;
  runMode?: ArchivedRunMode },
  signal?: AbortSignal): Promise<RunSummaryProjection[]> {
  const query = new URLSearchParams();
  if (filters.hasNotes) query.set('hasNotes', 'true');
  if (filters.reaction) query.set('reaction', filters.reaction);
  if (filters.gameVersion) query.set('gameVersion', filters.gameVersion);
  if (filters.runMode) query.set('mode', filters.runMode);
  const response = await fetch(`/api/admin/runs${query.size ? `?${query}` : ''}`,
    { credentials: 'same-origin', signal });
  const body = await responseJson(response);
  if (!response.ok) throw new CloudApiError(response.status, String(body.error ?? 'explorer_read_failed'));
  return body.runs as RunSummaryProjection[];
}

export async function getExplorerRun(runId: string, signal?: AbortSignal): Promise<RunDetailProjection> {
  const response = await fetch(`/api/admin/runs/${encodeURIComponent(runId)}`,
    { credentials: 'same-origin', signal });
  const body = await responseJson(response);
  if (!response.ok) throw new CloudApiError(response.status, String(body.error ?? 'explorer_read_failed'));
  return body.run as RunDetailProjection;
}

export async function lookupAccountSession(signal?: AbortSignal): Promise<AccountSessionResponse> {
  const response = await fetch('/api/account/session', { credentials: 'same-origin', signal });
  if (!response.ok) throw new Error('Could not check your account. Try again.');
  return response.json() as Promise<AccountSessionResponse>;
}

function authClient() {
  return createAuthClient({ baseURL: typeof window === 'undefined' ? 'http://localhost' : window.location.origin });
}

export async function signInWithGoogle(): Promise<void> {
  const callbackURL = window.location.href;
  const result = await authClient().signIn.social({ provider: 'google', callbackURL });
  if (result.error) throw new Error(result.error.message ?? 'Google sign-in failed.');
  if (result.data?.url) window.location.assign(result.data.url);
}

export async function signOutAccount(): Promise<void> {
  const result = await authClient().signOut();
  if (result.error) throw new Error(result.error.message ?? 'Sign-out failed.');
}
