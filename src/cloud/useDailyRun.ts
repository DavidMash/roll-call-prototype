import { useCallback, useEffect, useRef, useState } from 'react';
import type { DailyRunStatus, DailySaveRecord } from '../../server/dailyRunStore';
import type { PortableRunSnapshot, RunRepository } from '../game/runRepository';
import { browserDailyRunApi, CloudApiError, type DailyRunApi } from './cloudApi';
import { sharedChunkCount } from './saveTransfer';

export type DailySyncPhase = 'signed-out' | 'loading' | 'ready' | 'syncing' | 'completed' | 'conflict' | 'error';
export interface DailyRunConflict {
  local: PortableRunSnapshot;
  cloud: DailySaveRecord;
  status: DailyRunStatus;
  resolving: 'local' | 'cloud' | null;
}
export interface DailyRunView {
  phase: DailySyncPhase;
  status: DailyRunStatus | null;
  message: string | null;
  conflict: DailyRunConflict | null;
}

export interface DailyRunController extends DailyRunView {
  refresh: () => Promise<void>;
  chooseCloud: () => Promise<void>;
  chooseLocal: () => Promise<void>;
}

const BINDING_KEY = 'roll-call.daily-run-binding.v1';
interface Binding { accountId: string; challengeId: string; attemptId: string }
interface PendingDailyWrite {
  base?: DailySaveRecord | null;
  attemptId: string;
  expectedRevision: number;
  expectedRunId: string | null;
  runId: string;
  writeId: string;
  snapshot: PortableRunSnapshot;
}

function readBinding(): Binding | null {
  try {
    const value = JSON.parse(localStorage.getItem(BINDING_KEY) ?? 'null') as Partial<Binding> | null;
    return value && typeof value.accountId === 'string' && typeof value.challengeId === 'string'
      && typeof value.attemptId === 'string' ? value as Binding : null;
  } catch { return null; }
}

function writeBinding(binding: Binding | null): void {
  try {
    if (binding) localStorage.setItem(BINDING_KEY, JSON.stringify(binding));
    else localStorage.removeItem(BINDING_KEY);
  } catch { /* IndexedDB/cloud remain authoritative if localStorage is unavailable. */ }
}

export function useDailyRun(repository: RunRepository, localReady: boolean, accountId: string | null,
  reloadStored: () => Promise<boolean>, api: DailyRunApi = browserDailyRunApi) {
  const [view, setView] = useState<DailyRunView>({ phase: accountId ? 'loading' : 'signed-out',
    status: null, message: null, conflict: null });
  const generation = useRef(0);
  const reloadRef = useRef(reloadStored);
  const viewRef = useRef(view);
  const uploading = useRef<Promise<void> | null>(null);
  const pending = useRef(false);
  const pendingWrite = useRef<PendingDailyWrite | null>(null);
  const sizeRejected = useRef(false);
  const finishing = useRef<Promise<void> | null>(null);
  viewRef.current = view;
  reloadRef.current = reloadStored;

  const replaceFromStatus = useCallback(async (next: DailyRunStatus, currentAccount: string,
    preserveBoundLocal = false): Promise<DailyRunConflict | null> => {
    const binding = readBinding();
    if (!next.attempt) {
      if (binding?.accountId === currentAccount) writeBinding(null);
      await repository.remove('daily');
      return null;
    }
    const sameBinding = binding?.accountId === currentAccount && binding.challengeId === next.challenge.id
      && binding.attemptId === next.attempt.id;
    writeBinding({ accountId: currentAccount, challengeId: next.challenge.id, attemptId: next.attempt.id });
    if (next.attempt.save) {
      if (preserveBoundLocal && sameBinding) {
        const local = await repository.exportSnapshot('daily');
        const cloud = next.attempt.save;
        if (local && (local.runId !== cloud.runId || local.committedActionId !== cloud.snapshot.committedActionId
          || local.committedHistorySeq !== cloud.snapshot.committedHistorySeq
          || sharedChunkCount(local, cloud.snapshot) !== cloud.snapshot.chunks.length)) {
          return { local, cloud, status: next, resolving: null };
        }
        if (local) return null;
      }
      await repository.importSnapshot(next.attempt.save.snapshot, { replaceExisting: true });
      await reloadRef.current();
    } else if (!binding || binding.accountId !== currentAccount || binding.attemptId !== next.attempt.id) {
      await repository.remove('daily');
    }
    return null;
  }, [repository]);

  useEffect(() => {
    if (!localReady) return;
    const token = ++generation.current;
    pending.current = false;
    pendingWrite.current = null;
    sizeRejected.current = false;
    uploading.current = null;
    finishing.current = null;
    if (!accountId) {
      // Leave the bound save intact during session lookup and sign-out. The next
      // authenticated bind already checks ownership before restoring the slot.
      setView({ phase: 'signed-out', status: null, message: null, conflict: null });
      return;
    }
    const binding = readBinding();
    if (binding && binding.accountId !== accountId) {
      writeBinding(null);
      void repository.remove('daily');
    }
    setView({ phase: 'loading', status: null, message: null, conflict: null });
    const controller = new AbortController();
    void api.getStatus(accountId, controller.signal).then(async status => {
      if (generation.current !== token) return;
      const conflict = await replaceFromStatus(status, accountId, true);
      if (generation.current !== token) return;
      if (conflict) {
        setView({ phase: 'conflict', status, conflict,
          message: 'Local and cloud Daily progress differ. Choose which progress to keep.' });
        return;
      }
      setView({ phase: status.attempt?.status === 'completed' ? 'completed' : 'ready', status, message: null,
        conflict: null });
    }).catch(error => {
      if (generation.current === token && !(error instanceof DOMException && error.name === 'AbortError'))
        setView({ phase: 'error', status: null, message: 'Daily Run is unavailable. Try again.', conflict: null });
    });
    return () => controller.abort();
  }, [accountId, api, localReady, replaceFromStatus, repository]);

  const flush = useCallback(async () => {
    if (sizeRejected.current) return;
    if (viewRef.current.conflict) { pending.current = true; return; }
    if (uploading.current) { pending.current = true; return uploading.current; }
    const token = generation.current;
    const work = (async () => {
      do {
        const newerSnapshotQueued = pendingWrite.current !== null && pending.current;
        pending.current = false;
        const current = viewRef.current;
        const attempt = current.status?.attempt;
        if (!accountId || !attempt || attempt.status === 'completed') return;
        let write = pendingWrite.current;
        if (!write) {
          const snapshot = await repository.exportSnapshot('daily', { reuseHistory: true });
          if (!snapshot) return;
          write = { attemptId: attempt.id, expectedRevision: attempt.save?.revision ?? 0, base: attempt.save,
            expectedRunId: attempt.save?.runId ?? null, runId: snapshot.runId,
            writeId: crypto.randomUUID(), snapshot };
          pendingWrite.current = write;
        }
        setView(value => ({ ...value, phase: 'syncing', message: 'Saving Daily Run…' }));
        try {
          const save = await api.putSave({ accountId, ...write });
          if (generation.current !== token) return;
          pendingWrite.current = null;
          if (newerSnapshotQueued) pending.current = true;
          const nextView: DailyRunView = { phase: 'ready', message: null,
            status: { ...current.status!, attempt: { ...attempt, save } }, conflict: null };
          viewRef.current = nextView;
          setView(nextView);
        } catch (error) {
          if (generation.current !== token) return;
          if (error instanceof CloudApiError && error.status === 413) {
            sizeRejected.current = true;
            setView(value => ({ ...value, phase: 'error',
              message: 'This Daily update was too large to upload. Your run is saved on this device. Standings show your last accepted progress.' }));
            return;
          }
          if (error instanceof CloudApiError && error.status === 409 && error.code === 'revision_conflict') {
            const latest = await api.getStatus(accountId);
            const cloud = latest.attempt?.save;
            const local = await repository.exportSnapshot('daily');
            if (!cloud || !local) {
              setView(value => ({ ...value, phase: 'error',
                message: 'Daily progress changed, but one of the saves is unavailable. Local progress was not replaced.' }));
              return;
            }
            pendingWrite.current = null;
            pending.current = false;
            const nextView: DailyRunView = { phase: 'conflict', status: latest,
              message: 'Daily progress changed in another tab or device. Choose which progress to keep.',
              conflict: { local, cloud, status: latest, resolving: null } };
            viewRef.current = nextView;
            setView(nextView);
            return;
          }
          const cutoff = error instanceof CloudApiError && error.code === 'daily_cutoff';
          setView(value => ({ ...value, phase: 'error', message: cutoff
            ? 'The Daily Run ended after the cutoff. Progress remains saved on this device.'
            : 'Daily progress is saved on this device and will retry the same upload when you continue.' }));
          return;
        }
      } while (pending.current);
    })().finally(() => { uploading.current = null; });
    uploading.current = work;
    return work;
  }, [accountId, api, repository]);

  const notifyCommitted = useCallback(() => {
    if (sizeRejected.current) { sizeRejected.current = false; pendingWrite.current = null; }
    pending.current = true;
    if (!viewRef.current.conflict) void flush();
  }, [flush]);

  const resolveConflict = useCallback(async (choice: 'local' | 'cloud') => {
    const conflict = viewRef.current.conflict;
    if (!accountId || !conflict || conflict.resolving) return;
    const resolvingView: DailyRunView = { ...viewRef.current,
      conflict: { ...conflict, resolving: choice }, message: 'Finishing your choice…' };
    viewRef.current = resolvingView;
    setView(resolvingView);
    try {
      if (choice === 'cloud') {
        pending.current = false;
        pendingWrite.current = null;
        await repository.importSnapshot(conflict.cloud.snapshot, { replaceExisting: true });
        await reloadRef.current();
        const nextView: DailyRunView = { phase: conflict.status.attempt?.status === 'completed'
          ? 'completed' : 'ready', status: conflict.status, message: 'Cloud Daily progress loaded.', conflict: null };
        viewRef.current = nextView;
        setView(nextView);
        return;
      }
      const snapshot = await repository.exportSnapshot('daily');
      const attempt = conflict.status.attempt;
      if (!snapshot || !attempt || attempt.status === 'completed')
        throw new Error('Local Daily progress is no longer available.');
      pendingWrite.current = { attemptId: attempt.id, expectedRevision: conflict.cloud.revision, base: conflict.cloud,
        expectedRunId: conflict.cloud.runId, runId: snapshot.runId,
        writeId: crypto.randomUUID(), snapshot };
      pending.current = true;
      const nextView: DailyRunView = { phase: 'ready', status: conflict.status,
        message: 'Keeping this device and resuming Daily sync…', conflict: null };
      viewRef.current = nextView;
      setView(nextView);
      window.setTimeout(() => { void flush(); }, 0);
    } catch (error) {
      const nextView: DailyRunView = { ...viewRef.current, phase: 'conflict',
        message: error instanceof Error ? error.message : 'Unable to resolve Daily progress.',
        conflict: { ...conflict, resolving: null } };
      viewRef.current = nextView;
      setView(nextView);
    }
  }, [accountId, flush, repository]);

  const chooseCloud = useCallback(() => resolveConflict('cloud'), [resolveConflict]);
  const chooseLocal = useCallback(() => resolveConflict('local'), [resolveConflict]);

  const startOrResume = useCallback(async (): Promise<{ seed: string; resumed: boolean }> => {
    if (!accountId) throw new Error('Sign in to play the Daily Run.');
    setView(value => ({ ...value, phase: 'loading', message: null, conflict: null }));
    const status = await api.start(accountId);
    const conflict = await replaceFromStatus(status, accountId, true);
    if (conflict) {
      const nextView: DailyRunView = { phase: 'conflict', status, conflict,
        message: 'Local and cloud Daily progress differ. Choose which progress to keep.' };
      viewRef.current = nextView;
      setView(nextView);
      throw new Error('Choose which Daily progress to keep.');
    }
    setView({ phase: status.attempt?.status === 'completed' ? 'completed' : 'ready', status, message: null,
      conflict: null });
    if (!status.attempt) throw new Error('The Daily Run attempt could not be created.');
    if (!status.attempt.save) {
      const local = await repository.load('daily');
      if (local?.session.state.seed === status.challenge.seed) {
        await reloadRef.current();
        pending.current = true;
        viewRef.current = { phase: 'ready', status, message: null, conflict: null };
        void flush();
        return { seed: status.challenge.seed, resumed: true };
      }
    }
    return { seed: status.challenge.seed, resumed: !!status.attempt.save };
  }, [accountId, api, replaceFromStatus, repository, flush]);

  const finish = useCallback(async () => {
    if (finishing.current) return finishing.current;
    const work = (async () => {
      const current = viewRef.current;
      const attempt = current.status?.attempt;
      if (!accountId || !attempt || attempt.status === 'completed') return;
      pending.current = true;
      await flush();
      if (pendingWrite.current || viewRef.current.conflict) return;
      const latest = viewRef.current.status?.attempt;
      if (!latest?.save) return;
      const submissionKey = `${BINDING_KEY}.submission.${accountId}.${attempt.id}`;
      let submissionId: string;
      try {
        submissionId = localStorage.getItem(submissionKey) ?? crypto.randomUUID();
        localStorage.setItem(submissionKey, submissionId);
      } catch { submissionId = crypto.randomUUID(); }
      setView(value => ({ ...value, phase: 'syncing', message: 'Submitting Daily Run…' }));
      try {
        const status = await api.submitResult({ accountId, attemptId: attempt.id, submissionId,
          runId: latest.save.runId });
        const nextView: DailyRunView = { phase: 'completed', status,
          message: 'Daily Run result submitted.', conflict: null };
        viewRef.current = nextView;
        setView(nextView);
      } catch (error) {
        const cutoff = error instanceof CloudApiError && error.code === 'daily_cutoff';
        setView(value => ({ ...value, phase: 'error', message: cutoff
          ? 'The Daily Run ended after the cutoff and is not ranked.'
          : 'Result submission failed. Your run remains saved on this device.' }));
      }
    })().finally(() => { finishing.current = null; });
    finishing.current = work;
    return work;
  }, [accountId, api, flush]);

  const refresh = useCallback(async () => {
    if (!accountId) return;
    const token = generation.current;
    const status = await api.getStatus(accountId, undefined, viewRef.current.status);
    if (generation.current !== token) return;
    const nextView: DailyRunView = { phase: status.attempt?.status === 'completed' ? 'completed' : 'ready',
      status, message: null, conflict: null };
    viewRef.current = nextView;
    setView(nextView);
  }, [accountId, api]);

  return { ...view, startOrResume, notifyCommitted, finish, refresh, chooseCloud, chooseLocal };
}
