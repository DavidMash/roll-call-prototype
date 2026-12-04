import { useCallback, useEffect, useRef } from 'react';
import type { PortableRunSnapshot, RunRepository, RunSlot } from '../game/runRepository';
import { syncRunArchive } from './cloudApi';

export function useRunArchiveSync(repository: RunRepository, accountId: string | null) {
  const accountRef = useRef(accountId);
  const queued = useRef(new Map<RunSlot, PortableRunSnapshot>());
  const commitVersions = useRef(new Map<RunSlot, number>());
  const uploading = useRef<Promise<void> | null>(null);
  if (accountRef.current !== accountId) {
    queued.current.clear();
    commitVersions.current.clear();
  }
  accountRef.current = accountId;

  const drain = useCallback((): Promise<void> => {
    if (uploading.current) return uploading.current;
    const work = (async () => {
      while (accountRef.current && queued.current.size) {
        const [slot, snapshot] = queued.current.entries().next().value as [RunSlot, PortableRunSnapshot];
        try {
          await syncRunArchive(accountRef.current, snapshot);
          if (queued.current.get(slot) === snapshot) queued.current.delete(slot);
        } catch {
          return;
        }
      }
    })().finally(() => { uploading.current = null; });
    uploading.current = work;
    return work;
  }, []);

  useEffect(() => {
    const online = () => { void drain(); };
    window.addEventListener('online', online);
    return () => window.removeEventListener('online', online);
  }, [drain]);

  const notifyCommitted = useCallback((slot: RunSlot) => {
    const committedForAccount = accountRef.current;
    if (!committedForAccount) return;
    const version = (commitVersions.current.get(slot) ?? 0) + 1;
    commitVersions.current.set(slot, version);
    void repository.exportSnapshot(slot).then(snapshot => {
      if (!snapshot || accountRef.current !== committedForAccount
        || commitVersions.current.get(slot) !== version) return;
      queued.current.set(slot, snapshot);
      void drain();
    }).catch(() => undefined);
  }, [drain, repository]);

  const ensureArchived = useCallback(async (slot: RunSlot) => {
    const currentAccount = accountRef.current;
    if (!currentAccount) throw new Error('Sign in to save playtest feedback.');
    const snapshot = await repository.exportSnapshot(slot);
    if (!snapshot) throw new Error('This run is not available to archive.');
    await syncRunArchive(currentAccount, snapshot);
    queued.current.delete(slot);
  }, [repository]);

  return { notifyCommitted, ensureArchived };
}
