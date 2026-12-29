import { useCallback, useEffect, useRef, useState } from 'react';
import type { RunRepository } from '../game/runRepository';
import {
  browserCloudSaveApi, browserScenarioSaveApi, lookupAccountSession, signInWithGoogle, signOutAccount, type AccountUser,
} from './cloudApi';
import { CloudSaveCoordinator, type CloudSyncState } from './cloudSync';

export function useActiveSave(slot: 'normal' | 'scenario', repository: RunRepository, ready: boolean,
  accountId: string | null, reloadStored: () => Promise<boolean>) {
  const reloadRef = useRef(reloadStored);
  reloadRef.current = reloadStored;
  const [coordinator] = useState(() => new CloudSaveCoordinator(repository, slot === 'normal' ? browserCloudSaveApi : browserScenarioSaveApi,
    async () => { await reloadRef.current(); }, slot));
  const [sync, setSync] = useState<CloudSyncState>(coordinator.snapshot);
  useEffect(() => coordinator.subscribe(setSync), [coordinator]);
  useEffect(() => {
    if (!ready) return;
    void coordinator.bindAccount(accountId);
  }, [coordinator, ready, accountId]);
  useEffect(() => {
    const online = () => coordinator.retry();
    window.addEventListener('online', online);
    return () => window.removeEventListener('online', online);
  }, [coordinator]);
  useEffect(() => () => coordinator.dispose(), [coordinator]);

  return {
    sync,
    diagnostics: (runId:string) => coordinator.diagnostics(runId),
    check: useCallback(async () => { await coordinator.refresh(); return coordinator.snapshot; }, [coordinator]),
    notifyCommitted: useCallback(() => { void coordinator.committed(); }, [coordinator]),
    chooseLocal: useCallback(async () => { await coordinator.chooseLocal(); return !coordinator.snapshot.conflict; }, [coordinator]),
    chooseCloud: useCallback(async () => { await coordinator.chooseCloud(); return !coordinator.snapshot.conflict; }, [coordinator]),
    retry: useCallback(() => coordinator.retry(), [coordinator]),
  };
}

export function useCloudAccount(repository: RunRepository, localReady: boolean,
  reloadStored: () => Promise<boolean>, localReview = false) {
  const [configured, setConfigured] = useState<boolean | null>(null);
  const [user, setUser] = useState<AccountUser | null>(null);
  const [admin, setAdmin] = useState(false);
  const [welcomeDismissed, setWelcomeDismissed] = useState(false);
  const [sessionAttempt, setSessionAttempt] = useState(0);
  const [sessionFailed, setSessionFailed] = useState(false);
  const [signingIn, setSigningIn] = useState(false);
  const [accountError, setAccountError] = useState<string | null>(null);

  const activeSave = useActiveSave('normal', repository, localReady && configured !== null, user?.id ?? null, reloadStored);
  useEffect(() => {
    const controller = new AbortController();
    if (import.meta.env.DEV && localReview) { setConfigured(false); return; }
    void lookupAccountSession(controller.signal).then(session => {
      if (controller.signal.aborted) return;
      if (session.user && new URLSearchParams(location.search).get('guest') === '1') {
        const url = new URL(location.href);
        url.searchParams.delete('guest');
        location.replace(url);
        return;
      }
      setSessionFailed(false);
      setWelcomeDismissed(session.welcomeDismissed === true);
      setConfigured(session.configured);
      setUser(session.user);
      setAdmin(session.admin === true);
    }).catch(() => {
      if (controller.signal.aborted) return;
      setSessionFailed(true); setConfigured(false); setUser(null); setAdmin(false);
    });
    return () => controller.abort();
  }, [sessionAttempt, localReview]);
  const signIn = useCallback(async () => {
    setAccountError(null);
    setSigningIn(true);
    try { await signInWithGoogle(); }
    catch (error) { setAccountError(error instanceof Error ? error.message : 'Google sign-in failed.'); }
    finally { setSigningIn(false); }
  }, []);
  const signOut = useCallback(async () => {
    setAccountError(null);
    setUser(null);
    setAdmin(false);
    try { await signOutAccount(); }
    catch (error) { setAccountError(error instanceof Error ? error.message : 'Sign-out failed.'); }
  }, []);

  return {
    configured, user, admin, ...activeSave, accountError, signIn, signOut, welcomeDismissed, sessionFailed, signingIn,
    retrySession: () => { setConfigured(null); setAccountError(null); setSessionAttempt(n => n + 1); },
  };
}

export type CloudAccountController = ReturnType<typeof useCloudAccount>;
