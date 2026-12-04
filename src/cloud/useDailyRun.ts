import { useCallback, useEffect, useRef, useState } from 'react';
import type { DailyRunStatus } from '../../server/dailyRunStore';
import { runRecordsFromSnapshot } from '../game/playerRecords';
import type { RunRepository } from '../game/runRepository';
import { browserDailyRunApi, CloudApiError, type DailyRunApi } from './cloudApi';

export type DailySyncPhase = 'signed-out' | 'loading' | 'ready' | 'syncing' | 'completed' | 'error';
export interface DailyRunView {
  phase: DailySyncPhase;
  status: DailyRunStatus | null;
  message: string | null;
}

export interface DailyRunController extends DailyRunView {
  refresh: () => Promise<void>;
}

const BINDING_KEY = 'roll-call.daily-run-binding.v1';
interface Binding { accountId: string; challengeId: string; attemptId: string }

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
    status: null, message: null });
  const generation = useRef(0);
  const reloadRef = useRef(reloadStored);
  const viewRef = useRef(view);
  const uploading = useRef<Promise<void> | null>(null);
  const pending = useRef(false);
  const finishing = useRef<Promise<void> | null>(null);
  viewRef.current = view;
  reloadRef.current = reloadStored;

  const replaceFromStatus = useCallback(async (next: DailyRunStatus, currentAccount: string) => {
    const binding = readBinding();
    if (!next.attempt) {
      if (binding?.accountId === currentAccount) writeBinding(null);
      await repository.remove('daily');
      return;
    }
    writeBinding({ accountId: currentAccount, challengeId: next.challenge.id, attemptId: next.attempt.id });
    if (next.attempt.save) {
      await repository.importSnapshot(next.attempt.save.snapshot, { replaceExisting: true });
      await reloadRef.current();
    } else if (!binding || binding.accountId !== currentAccount || binding.attemptId !== next.attempt.id) {
      await repository.remove('daily');
    }
  }, [repository]);

  useEffect(() => {
    if (!localReady) return;
    const token = ++generation.current;
    pending.current = false;
    uploading.current = null;
    finishing.current = null;
    if (!accountId) {
      writeBinding(null);
      void repository.remove('daily');
      setView({ phase: 'signed-out', status: null, message: null });
      return;
    }
    const binding = readBinding();
    if (binding && binding.accountId !== accountId) {
      writeBinding(null);
      void repository.remove('daily');
    }
    setView({ phase: 'loading', status: null, message: null });
    const controller = new AbortController();
    void api.getStatus(accountId, controller.signal).then(async status => {
      if (generation.current !== token) return;
      await replaceFromStatus(status, accountId);
      if (generation.current !== token) return;
      setView({ phase: status.attempt?.status === 'completed' ? 'completed' : 'ready', status, message: null });
    }).catch(error => {
      if (generation.current === token && !(error instanceof DOMException && error.name === 'AbortError'))
        setView({ phase: 'error', status: null, message: 'Daily Run is unavailable. Try again.' });
    });
    return () => controller.abort();
  }, [accountId, api, localReady, replaceFromStatus, repository]);

  const flush = useCallback(async () => {
    if (uploading.current) { pending.current = true; return uploading.current; }
    const token = generation.current;
    const work = (async () => {
      do {
        pending.current = false;
        const current = viewRef.current;
        const attempt = current.status?.attempt;
        if (!accountId || !attempt || attempt.status === 'completed') return;
        const snapshot = await repository.exportSnapshot('daily');
        if (!snapshot) return;
        setView(value => ({ ...value, phase: 'syncing', message: 'Saving Daily Run…' }));
        try {
          const save = await api.putSave({ accountId, attemptId: attempt.id,
            expectedRevision: attempt.save?.revision ?? 0, expectedRunId: attempt.save?.runId ?? null,
            runId: snapshot.runId, writeId: crypto.randomUUID(), snapshot });
          if (generation.current !== token) return;
          const nextView: DailyRunView = { phase: 'ready', message: null,
            status: { ...current.status!, attempt: { ...attempt, save } } };
          viewRef.current = nextView;
          setView(nextView);
        } catch (error) {
          if (generation.current !== token) return;
          if (error instanceof CloudApiError && error.status === 409) {
            const latest = await api.getStatus(accountId);
            await replaceFromStatus(latest, accountId);
            const nextView: DailyRunView = {
              phase: latest.attempt?.status === 'completed' ? 'completed' : 'ready', status: latest,
              message: 'This Daily Run was resumed from newer progress on another device.',
            };
            viewRef.current = nextView;
            setView(nextView);
            return;
          }
          setView(value => ({ ...value, phase: 'error',
            message: 'Daily progress is saved on this device and will retry when you continue.' }));
          return;
        }
      } while (pending.current);
    })().finally(() => { uploading.current = null; });
    uploading.current = work;
    return work;
  }, [accountId, api, replaceFromStatus, repository]);

  const notifyCommitted = useCallback(() => { pending.current = true; void flush(); }, [flush]);

  const startOrResume = useCallback(async (): Promise<{ seed: string; resumed: boolean }> => {
    if (!accountId) throw new Error('Sign in to play the Daily Run.');
    setView(value => ({ ...value, phase: 'loading', message: null }));
    const status = await api.start(accountId);
    await replaceFromStatus(status, accountId);
    setView({ phase: status.attempt?.status === 'completed' ? 'completed' : 'ready', status, message: null });
    if (!status.attempt) throw new Error('The Daily Run attempt could not be created.');
    return { seed: status.challenge.seed, resumed: !!status.attempt.save };
  }, [accountId, api, replaceFromStatus]);

  const finish = useCallback(async () => {
    if (finishing.current) return finishing.current;
    const work = (async () => {
      const current = viewRef.current;
      const attempt = current.status?.attempt;
      if (!accountId || !attempt || attempt.status === 'completed') return;
      pending.current = true;
      await flush();
      const latest = viewRef.current.status?.attempt;
      const snapshot = await repository.exportSnapshot('daily');
      if (!latest || !snapshot) return;
      const records = runRecordsFromSnapshot(snapshot);
      if (records.highestScore === null || records.furthestRoundReached === null) return;
      const submissionKey = `${BINDING_KEY}.submission.${accountId}.${attempt.id}`;
      let submissionId: string;
      try {
        submissionId = localStorage.getItem(submissionKey) ?? crypto.randomUUID();
        localStorage.setItem(submissionKey, submissionId);
      } catch { submissionId = crypto.randomUUID(); }
      setView(value => ({ ...value, phase: 'syncing', message: 'Submitting Daily Run…' }));
      try {
        const status = await api.submitResult({ accountId, attemptId: attempt.id, submissionId,
          runId: snapshot.runId, score: records.highestScore,
          furthestRoundReached: records.furthestRoundReached });
        const nextView: DailyRunView = { phase: 'completed', status,
          message: 'Daily Run result submitted.' };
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
  }, [accountId, api, flush, repository]);

  const refresh = useCallback(async () => {
    if (!accountId) return;
    const token = generation.current;
    const status = await api.getStatus(accountId);
    if (generation.current !== token) return;
    const nextView: DailyRunView = {
      phase: status.attempt?.status === 'completed' ? 'completed' : 'ready', status, message: null,
    };
    viewRef.current = nextView;
    setView(nextView);
  }, [accountId, api]);

  return { ...view, startOrResume, notifyCommitted, finish, refresh };
}
