import { useCallback, useEffect, useRef, useState } from 'react';
import type { RunRepository } from '../game/runRepository';
import {
  browserCloudSaveApi, lookupAccountSession, signInWithGoogle, signOutAccount, type AccountUser,
} from './cloudApi';
import { CloudSaveCoordinator, type CloudSyncState } from './cloudSync';

export function useCloudAccount(repository: RunRepository, localReady: boolean,
  reloadStored: () => Promise<boolean>) {
  const reloadRef = useRef(reloadStored);
  reloadRef.current = reloadStored;
  const [coordinator] = useState(() => new CloudSaveCoordinator(repository, browserCloudSaveApi,
    async () => { await reloadRef.current(); }));
  const [sync, setSync] = useState<CloudSyncState>(coordinator.snapshot);
  const [configured, setConfigured] = useState<boolean | null>(null);
  const [user, setUser] = useState<AccountUser | null>(null);
  const [admin, setAdmin] = useState(false);
  const [accountError, setAccountError] = useState<string | null>(null);

  useEffect(() => coordinator.subscribe(setSync), [coordinator]);
  useEffect(() => {
    const controller = new AbortController();
    void lookupAccountSession(controller.signal).then(session => {
      setConfigured(session.configured);
      setUser(session.user);
      setAdmin(session.admin === true);
    }).catch(() => { setConfigured(false); setUser(null); setAdmin(false); });
    return () => controller.abort();
  }, []);
  useEffect(() => {
    if (!localReady || configured === null) return;
    void coordinator.bindAccount(user?.id ?? null);
  }, [configured, coordinator, localReady, user?.id]);
  useEffect(() => {
    const online = () => coordinator.retry();
    window.addEventListener('online', online);
    return () => window.removeEventListener('online', online);
  }, [coordinator]);
  useEffect(() => () => coordinator.dispose(), [coordinator]);

  const signIn = useCallback(async () => {
    setAccountError(null);
    try { await signInWithGoogle(); }
    catch (error) { setAccountError(error instanceof Error ? error.message : 'Google sign-in failed.'); }
  }, []);
  const signOut = useCallback(async () => {
    setAccountError(null);
    await coordinator.bindAccount(null);
    setUser(null);
    setAdmin(false);
    try { await signOutAccount(); }
    catch (error) { setAccountError(error instanceof Error ? error.message : 'Sign-out failed.'); }
  }, [coordinator]);

  return {
    configured, user, admin, sync, accountError, signIn, signOut,
    notifyCommitted: useCallback(() => { void coordinator.committed(); }, [coordinator]),
    chooseLocal: useCallback(() => { void coordinator.chooseLocal(); }, [coordinator]),
    chooseCloud: useCallback(() => { void coordinator.chooseCloud(); }, [coordinator]),
    retry: useCallback(() => coordinator.retry(), [coordinator]),
  };
}

export type CloudAccountController = ReturnType<typeof useCloudAccount>;
