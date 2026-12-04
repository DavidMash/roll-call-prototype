import { createAuthClient } from 'better-auth/react';
import type { PortableRunSnapshot } from '../game/runRepository';

export interface AccountUser { id: string; name: string; email: string; image?: string | null }
export interface AccountSessionResponse { configured: boolean; user: AccountUser | null }
export interface RemoteSave {
  revision: number;
  runId: string;
  snapshot: PortableRunSnapshot;
  updatedAt: number;
}

export class CloudApiError extends Error {
  constructor(readonly status: number, readonly code: string, readonly save: RemoteSave | null = null) {
    super(code);
  }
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
    return body.save as RemoteSave;
  },
};

export async function lookupAccountSession(signal?: AbortSignal): Promise<AccountSessionResponse> {
  const response = await fetch('/api/account/session', { credentials: 'same-origin', signal });
  if (!response.ok) return { configured: false, user: null };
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
