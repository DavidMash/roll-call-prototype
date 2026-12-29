import { rulesRevision, type RulesRevision } from '../game/rulesRevision';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { DailyRunStatus, DailySaveRecord } from '../../server/dailyRunStore';
import { LocalSaveChanged, type PortableRunSnapshot, type RunRepository } from '../game/runRepository';
import { browserDailyRunApi, CloudApiError, type DailyRunApi } from './cloudApi';
import { reconcileSave, type SaveConflictReason } from './reconcileSave';

export type DailySyncPhase = 'signed-out' | 'loading' | 'ready' | 'syncing' | 'completed' | 'conflict' | 'error';
export interface DailyRunConflict {
  reason: SaveConflictReason;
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
  chooseCloud: () => Promise<boolean>;
  chooseLocal: () => Promise<boolean>;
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
  reloadStored: () => Promise<boolean>, playing: boolean, api: DailyRunApi = browserDailyRunApi) {
  const [view, setView] = useState<DailyRunView>({ phase: accountId ? 'loading' : 'signed-out',
    status: null, message: null, conflict: null });
  const playingRef = useRef(playing);
  playingRef.current = playing;
  const generation = useRef(0);
  const reloadRef = useRef(reloadStored);
  const viewRef = useRef(view);
  const uploading = useRef<Promise<void> | null>(null);
  const acknowledgedAt = useRef(0);
  const pending = useRef(false);
  const pendingWrite = useRef<PendingDailyWrite | null>(null);
  const sizeRejected = useRef(false);
  const finishing = useRef<Promise<void> | null>(null);
  viewRef.current = view;
  reloadRef.current = reloadStored;

  const publish = useCallback((next: DailyRunView) => { viewRef.current = next; setView(next); }, []);
  // Use the issuing clock even on devices with an incorrect calendar.
  // A fresh server response resets the estimate. The server still enforces cutoff.
  const clockOffset = useRef(0);
  const reconcileStatus = useCallback(async (status: DailyRunStatus, currentAccount: string, token: number) => {
    const current = () => generation.current === token;
    if (!current()) return;
    const attempt = status.attempt;
    const { challenge } = status;
    const binding = readBinding();
    const key = (b: Binding) => JSON.stringify([b.accountId,b.challengeId,b.attemptId]);
    const next = attempt ? { accountId: currentAccount, challengeId: challenge.id, attemptId: attempt.id } : null;
    const cloud = attempt?.save?.snapshot;
    if (attempt && (attempt.challengeId !== challenge.id || attempt.seed !== challenge.seed ||
        (cloud && (cloud.slot !== 'daily' || cloud.ruleset !== challenge.ruleset ||
          (cloud.session.state as {seed?:string}).seed !== challenge.seed))))
      throw new Error('Daily attempt mismatch.');
    const completed = attempt?.status === 'completed';
    clockOffset.current = status.serverNow == null ? 0 : status.serverNow - Date.now();
    const expired = Date.now() + clockOffset.current >= challenge.cutoffAt;
    let protectedLocal = false;
    if (repository.bindDaily) {
      protectedLocal = await repository.bindDaily(next && key(next), binding && key(binding), challenge.seed,
        challenge.ruleset, current, completed ? cloud ?? null : undefined, expired);
    } else if ((!binding || !next || key(binding) !== key(next)) && await repository.exportSnapshot('daily')) {
      throw new Error('Daily progress needs protected storage.');
    }
    if (!current()) return;
    writeBinding(next);
    if (completed || expired) {
      pending.current = false; pendingWrite.current = null;
      if (completed && cloud && !await repository.exportSnapshot('daily') && current()) {
        await repository.importSnapshot(cloud, { replaceExisting: false, expectedLocal: null });
        if (current()) await reloadRef.current();
      }
      if (!completed) {
        if (current()) publish({phase:'error', status, message:'This Daily Run has ended.', conflict:null});
        return;
      }
      if (current()) publish({ phase: 'completed', status, message: null, conflict: null });
      return;
    }
    if (attempt) {
      const cloud = attempt.save;
      const result = await reconcileSave(repository, 'daily', cloud?.snapshot ?? null, current);
      if (!current()) return;
      if (result.kind === 'conflict' && cloud) {
        publish({ phase: 'conflict', status, message: null,
          conflict: { reason: result.reason, local: result.local, cloud, status, resolving: null } });
        return;
      }
      if (result.kind === 'imported') await reloadRef.current();
      if (result.kind === 'upload') pending.current = true;
    }
    if (current()) publish({ phase: 'ready', status, message: protectedLocal ? 'A separate Daily history was preserved on this device.' : null, conflict: null });
  }, [repository, publish]);

  useEffect(() => {
    if (!localReady) return;
    const token = ++generation.current;
    pending.current = false;
    pendingWrite.current = null;
    acknowledgedAt.current = 0;
    sizeRejected.current = false;
    uploading.current = null;
    finishing.current = null;
    if (!accountId) {
      // Leave the bound save intact during session lookup and sign-out. The next
      // authenticated bind already checks ownership before restoring the slot.
      setView({ phase: 'signed-out', status: null, message: null, conflict: null });
      return;
    }
    publish({ phase: 'loading', status: null, message: null, conflict: null });
    const controller = new AbortController();
    void api.getStatus(accountId, controller.signal).then(async status => {
      await reconcileStatus(status, accountId, token);
    }).catch(error => {
      if (generation.current === token && !(error instanceof DOMException && error.name === 'AbortError'))
        setView({ phase: 'error', status: null, message: 'Daily Run is unavailable. Try again.', conflict: null });
    });
    return () => { generation.current++; controller.abort(); };
  }, [accountId, api, localReady, reconcileStatus, publish]);

  const flush = useCallback(async () => {
    if (sizeRejected.current) return;
    if (viewRef.current.conflict && viewRef.current.conflict.resolving !== 'local') { pending.current = true; return; }
    if (uploading.current) return uploading.current;
    const token = generation.current;
    const work = (async () => {
      let conflicts = 0;
      do {
        const newerSnapshotQueued = pendingWrite.current !== null && pending.current;
        pending.current = false;
        const current = viewRef.current;
        const attempt = current.status?.attempt;
        if (!accountId || !attempt || attempt.status === 'completed' || Date.now() + clockOffset.current >= current.status!.challenge.cutoffAt) return;
        let write = pendingWrite.current;
        if (!write) {
          const snapshot = await repository.exportSnapshot('daily', { reuseHistory: true });
          if (!snapshot || generation.current !== token) return;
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
          acknowledgedAt.current = Date.now();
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
            if (++conflicts >= 3) {
              pendingWrite.current = null;
              pending.current = false;
              publish({ ...current, phase: 'error', message: 'Daily progress changed on another device. Reconnect to compare saves.' });
              return;
            }
            const latest = await api.getStatus(accountId);
            if (generation.current !== token) return;
            if (latest.challenge.id !== current.status?.challenge.id || latest.attempt?.id !== attempt.id) {
              pendingWrite.current = null; pending.current = false;
              publish({ ...current, phase: 'error', message: 'This Daily attempt has ended. Its progress is saved on this device.' });
              return;
            }
            pendingWrite.current = null;
            pending.current = false;
            await reconcileStatus(latest, accountId, token);
            if (viewRef.current.conflict || generation.current !== token) return;
            continue;
          }
          const cutoff = error instanceof CloudApiError && error.code === 'daily_cutoff';
          if (cutoff) { pendingWrite.current = null; pending.current = false; }
          publish({ ...viewRef.current, phase: 'error', message: cutoff
            ? 'The Daily Run ended after the cutoff. Progress remains saved on this device.'
            : 'Daily progress is saved on this device and will retry the same upload when you continue.' });
          return;
        }
      } while (pending.current);
    })().catch(() => {
      if (generation.current === token) publish({ ...viewRef.current, phase: 'error', message: 'Unable to sync Daily progress. Retry when connected.' });
    }).finally(() => { if (generation.current === token) uploading.current = null; });
    uploading.current = work;
    return work;
  }, [accountId, api, repository, reconcileStatus, publish]);

  const notifyCommitted = useCallback(() => {
    if (sizeRejected.current) { sizeRejected.current = false; pendingWrite.current = null; }
    pending.current = true;
    if (!viewRef.current.conflict) void flush();
  }, [flush]);

  const resolveConflict = useCallback(async (choice: 'local' | 'cloud') => {
    const conflict = viewRef.current.conflict;
    if (!accountId || !conflict || conflict.resolving) return false;
    const token = generation.current;
    publish({ ...viewRef.current, conflict: { ...conflict, resolving: choice }, message: 'Finishing your choice…' });
    try {
      const latest = await api.getStatus(accountId);
      if (token !== generation.current) return false;
      if (latest.attempt?.id !== conflict.status.attempt?.id || latest.challenge.id !== conflict.status.challenge.id) {
        pending.current = false; pendingWrite.current = null;
        publish({ phase: 'error', status: playingRef.current ? conflict.status : latest, conflict: null,
          message: 'This Daily attempt has ended. Its progress is saved on this device.' });
        return false;
      }
      if (latest.attempt?.status === 'completed' || latest.attempt?.save?.revision !== conflict.cloud.revision) {
        pendingWrite.current = null;
        await reconcileStatus(latest, accountId, token);
        return token === generation.current && viewRef.current.phase === 'ready' && !viewRef.current.conflict;
      }
      if (choice === 'cloud') {
        try {
          await repository.importSnapshot(conflict.cloud.snapshot, { replaceExisting: true, expectedLocal: conflict.local });
        } catch (error) {
          if (!(error instanceof LocalSaveChanged)) throw error;
          await reconcileStatus(latest, accountId, token);
          return token === generation.current && !viewRef.current.conflict;
        }
        if (token !== generation.current) return false;
        pending.current = false; pendingWrite.current = null;
        await reloadRef.current();
        if (token === generation.current) publish({ phase: 'ready', status: latest, message: null, conflict: null });
      } else {
        const snapshot = await repository.exportSnapshot('daily');
        if (token !== generation.current) return false;
        if (!snapshot || !latest.attempt) throw new Error('Local Daily progress is no longer available.');
        pendingWrite.current ??= { attemptId: latest.attempt.id, expectedRevision: conflict.cloud.revision, base: conflict.cloud,
          expectedRunId: conflict.cloud.runId, runId: snapshot.runId, writeId: crypto.randomUUID(), snapshot };
        pending.current = false;
        sizeRejected.current = false;
        await flush();
        if (token === generation.current && viewRef.current.conflict?.resolving)
          throw new Error('Unable to save this choice. Your device still has its progress.');
      }
      return token === generation.current && !viewRef.current.conflict;
    } catch (error) {
      if (token === generation.current) publish({ ...viewRef.current, phase: 'conflict',
        message: error instanceof Error ? error.message : 'Unable to resolve Daily progress.',
        conflict: { ...conflict, resolving: null } });
      return false;
    }
  }, [accountId, api, flush, publish, reconcileStatus, repository]);

  const chooseCloud = useCallback(() => resolveConflict('cloud'), [resolveConflict]);
  const chooseLocal = useCallback(() => resolveConflict('local'), [resolveConflict]);

  const startOrResume = useCallback(async (): Promise<{ seed: string; resumed: boolean; rulesRevision: RulesRevision }> => {
    if (!accountId) throw new Error('Sign in to play the Daily Run.');
    const token = generation.current;
    if (pendingWrite.current || uploading.current) await flush();
    if (pendingWrite.current) throw new Error('Daily progress is waiting to sync.');
    const previous = viewRef.current;
    publish({ ...previous, phase: 'loading', message: null });
    let status: DailyRunStatus;
    try { status = await api.start(accountId); }
    catch (error) {
      if (token === generation.current) publish({ ...previous, phase: 'error', message: 'Daily Run is unavailable. Try again.' });
      throw error;
    }
    if (generation.current !== token) throw new Error('Daily account changed.');
    await reconcileStatus(status, accountId, token);
    if (generation.current !== token || viewRef.current.conflict) throw new Error('Choose which Daily progress to keep.');
    if (!status.attempt || status.attempt.status === 'completed' || Date.now() + clockOffset.current >= status.challenge.cutoffAt) throw new Error('Daily attempt is unavailable.');
    const resumed = !!status.attempt.save || !!await repository.load('daily');
    if (resumed && !await reloadRef.current()) throw new Error('Unable to restore Daily progress.');
    if (generation.current !== token) throw new Error('Daily account changed.');
    if (pending.current) void flush();
    return { seed: status.challenge.seed, resumed, rulesRevision: rulesRevision(status.challenge.ruleset) };
  }, [accountId, api, reconcileStatus, repository, flush, publish]);

  const finish = useCallback(async () => {
    if (finishing.current) return finishing.current;
    const token = generation.current;
    const work = (async () => {
      const current = viewRef.current;
      const attempt = current.status?.attempt;
      if (!accountId || !attempt || attempt.status === 'completed') return;
      if (!uploading.current && !pendingWrite.current) pending.current = true;
      await flush();
      if (token !== generation.current || Date.now() + clockOffset.current >= current.status!.challenge.cutoffAt || pendingWrite.current || viewRef.current.conflict || viewRef.current.phase === 'error') return;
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
        if (token !== generation.current) return;
        const nextView: DailyRunView = { phase: 'completed', status,
          message: 'Daily Run result submitted.', conflict: null };
        viewRef.current = nextView;
        setView(nextView);
      } catch (error) {
        if (token !== generation.current) return;
        const cutoff = error instanceof CloudApiError && error.code === 'daily_cutoff';
        setView(value => ({ ...value, phase: 'error', message: cutoff
          ? 'The Daily Run ended after the cutoff and is not ranked.'
          : 'Result submission failed. Your run remains saved on this device.' }));
      }
    })().finally(() => { if (token === generation.current) finishing.current = null; });
    finishing.current = work;
    return work;
  }, [accountId, api, flush]);

  const refresh = useCallback(async (recheckLocal = false) => {
    if (!accountId) return;
    const token = generation.current;
    if (viewRef.current.phase === 'loading' || viewRef.current.conflict || uploading.current) return;
    if (pendingWrite.current) { await flush(); return; }
    const before = viewRef.current;
    const status = await api.getStatus(accountId, undefined, before.status);
    if (generation.current !== token || before !== viewRef.current || uploading.current) return;
    if (playingRef.current && before.status?.attempt && (before.status.challenge.id !== status.challenge.id
      || before.status.attempt.id !== status.attempt?.id)) {
      publish({ ...before, phase: 'error', message: 'This Daily attempt has ended. Its progress is saved on this device.' });
      return;
    }
    if (!recheckLocal && before.status && before.status.challenge.id === status.challenge.id && before.status.attempt?.id === status.attempt?.id
      && before.status.attempt?.status === status.attempt?.status && before.status.attempt?.save?.revision === status.attempt?.save?.revision
      && before.phase !== 'error') {
      publish({ ...before, status });
    } else await reconcileStatus(status, accountId, token);
    if (pending.current && !viewRef.current.conflict) await flush();
  }, [accountId, api, reconcileStatus, flush, publish]);

  useEffect(() => {
    if (view.phase === 'ready' && pending.current && !uploading.current) void flush();
  }, [view.phase, view.status, flush]);
  useEffect(() => {
    const online = () => { void refresh(true).catch(() => undefined); };
    window.addEventListener('online', online);
    return () => window.removeEventListener('online', online);
  }, [refresh]);

  function diagnostics(runId:string, durable:number|null) {
    const saved=view.status?.attempt?.save?.snapshot;
    const write=pendingWrite.current?.snapshot;
    const acknowledged=saved?.runId===runId?saved.committedActionId:null;
    const expired=view.status && Date.now()+clockOffset.current>=view.status.challenge.cutoffAt;
    return {status:view.phase, acknowledged, pending:pending.current || !!write || !!uploading.current,
      queued:pending.current?durable:write?.runId===runId?write.committedActionId:null,
      ackAgeSeconds:acknowledged!==null && acknowledgedAt.current?Math.floor((Date.now()-acknowledgedAt.current)/1000):null,
      retry:expired?'cutoff':sizeRejected.current?'size':view.conflict?'conflict':view.phase==='error'?
        (write?'network':'unknown'):'none'};
  }
  return { ...view, diagnostics, hasConflict: () => !!viewRef.current.conflict, startOrResume, notifyCommitted, finish, refresh, chooseCloud, chooseLocal };
}
