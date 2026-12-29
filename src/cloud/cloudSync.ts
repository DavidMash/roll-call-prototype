import { supportedRuleset } from '../game/rulesRevision';
import { LocalSaveChanged, RUN_SNAPSHOT_FORMAT_VERSION, SESSION_FORMAT_VERSION,
  type PortableRunSnapshot, type RunRepository } from '../game/runRepository';
import { CloudApiError, type CloudSaveApi, type RemoteSave } from './cloudApi';
import { reconcileSave, type SaveConflictReason } from './reconcileSave';

export type CloudSyncStatus = 'signed-out' | 'checking' | 'syncing' | 'saved' | 'offline' | 'too-large' | 'conflict';
export interface CloudSaveConflict {
  reason: SaveConflictReason;
  local: PortableRunSnapshot;
  cloud: RemoteSave;
  resolving: 'local' | 'cloud' | null;
}
export interface CloudSyncState {
  accountId: string | null;
  status: CloudSyncStatus;
  conflict: CloudSaveConflict | null;
  message: string | null;
}

interface PendingWrite {
  snapshot: PortableRunSnapshot;
  expectedRevision: number;
  expectedRunId: string | null;
  writeId: string;
}

const compatibleSnapshot = (snapshot: PortableRunSnapshot) =>
  snapshot?.formatVersion === RUN_SNAPSHOT_FORMAT_VERSION
  && supportedRuleset(snapshot.ruleset)
  && snapshot.session?.formatVersion === SESSION_FORMAT_VERSION;

export class CloudSaveCoordinator {
  private state: CloudSyncState = { accountId: null, status: 'signed-out', conflict: null, message: null };
  private readonly listeners = new Set<(state: CloudSyncState) => void>();
  private generation = 0;
  private abortController = new AbortController();
  private cloud: RemoteSave | null = null;
  private queued: PortableRunSnapshot | null = null;
  private pending: PendingWrite | null = null;
  private uploading = false;
  private resolvingLocal = false;
  private sizePaused = false;
  private checking: Promise<void> | null = null;

  constructor(private readonly repository: RunRepository, private readonly api: CloudSaveApi,
    private readonly onImported: () => void | Promise<void>, private readonly slot: 'normal' | 'scenario' = 'normal') {}

  private acknowledgedAt = 0;
  diagnostics(runId:string) {
    const queued = this.queued ?? this.pending?.snapshot;
    const saved = this.cloud?.snapshot;
    const status = this.state.status;
    return {status, pending:queued?.runId===runId, queued:queued?.runId===runId?queued.committedActionId:null,
      acknowledged:saved?.runId===runId?saved.committedActionId:null,
      ackAgeSeconds:saved?.runId===runId && this.acknowledgedAt ? Math.floor((Date.now()-this.acknowledgedAt)/1000):null,
      retry:status==='too-large'?'size':status==='offline'?'network':status==='conflict'?'conflict':'none'};
  }
  get snapshot(): CloudSyncState { return this.state; }
  subscribe(listener: (state: CloudSyncState) => void): () => void {
    this.listeners.add(listener);
    listener(this.state);
    return () => this.listeners.delete(listener);
  }

  async bindAccount(accountId: string | null): Promise<void> {
    if (this.state.accountId === accountId && accountId !== null) return;
    this.generation++;
    this.abortController.abort();
    this.abortController = new AbortController();
    this.checking = null;
    this.acknowledgedAt = 0;
    this.cloud = null; this.queued = null; this.pending = null; this.uploading = false;
    this.resolvingLocal = false; this.sizePaused = false;
    if (!accountId) {
      this.publish({ accountId: null, status: 'signed-out', conflict: null, message: null });
      return;
    }
    this.publish({ accountId, status: 'checking', conflict: null, message: null });
    await this.refresh();
  }

  async refresh(): Promise<void> {
    const { accountId } = this.state;
    if (this.checking) return this.checking;
    if (!accountId || this.uploading || this.state.conflict || this.sizePaused) return;
    if (this.pending) { await this.drain(); return; }
    const generation = this.generation;
    const check = async () => {
      try {
        const cloud = await this.api.getActiveSave(accountId, this.abortController.signal);
        if (!this.current(generation, accountId)) return;
        await this.reconcile(cloud, generation, accountId);
      } catch {
        if (this.current(generation, accountId)) this.setStatus('offline', 'Waiting for a connection.');
      }
    };
    this.checking = check();
    try { await this.checking; } finally { if (this.generation === generation) this.checking = null; }
  }

  private async reconcile(cloud: RemoteSave | null, generation: number, accountId: string) {
    const current = () => this.current(generation, accountId);
    const compatible = !cloud || compatibleSnapshot(cloud.snapshot);
    if (cloud && compatible && cloud.runId !== cloud.snapshot.runId) throw new Error('Cloud save identity does not match its snapshot.');
    this.acknowledgedAt = 0;
    this.cloud = cloud;
    const result = await reconcileSave(this.repository, this.slot, compatible ? cloud?.snapshot ?? null : null, current);
    if (!current()) return;
    if (result.kind === 'conflict' && cloud) { this.openConflict(result.reason, result.local, cloud); return; }
    if (result.kind === 'imported') await this.onImported();
    if (!current()) return;
    this.publish({ ...this.state, status: 'saved', conflict: null, message: compatible ? null
      : 'A legacy cloud run cannot be resumed. Start a new run to replace it.' });
    if (result.kind === 'upload') this.queue(result.local);
  }

  async committed(): Promise<void> {
    const generation = this.generation;
    if (this.checking) await this.checking;
    if (this.generation !== generation || !this.state.accountId || this.state.conflict || this.sizePaused) return;
    const snapshot = await this.repository.exportSnapshot(this.slot, { reuseHistory: true });
    if (snapshot && this.generation === generation && this.state.accountId && !this.state.conflict) this.queue(snapshot);
  }

  retry(): void {
    if (!this.state.accountId || this.uploading || this.state.conflict && !this.resolvingLocal) return;
    if (this.state.status === 'too-large') {
      this.sizePaused = false;
      void this.bindAgain();
      return;
    }
    if (this.pending || this.queued) void this.drain();
    else void this.bindAgain();
  }

  async chooseCloud(): Promise<void> {
    const conflict = this.state.conflict;
    const { accountId } = this.state;
    if (!conflict || conflict.resolving || !accountId) return;
    const generation = this.generation;
    this.publish({ ...this.state, conflict: { ...conflict, resolving: 'cloud' }, status: 'syncing', message: null });
    try {
      const latest = await this.api.getActiveSave(accountId, this.abortController.signal);
      if (!this.current(generation, accountId)) return;
      if (latest?.revision !== conflict.cloud.revision || latest.runId !== conflict.cloud.runId) {
        await this.reconcile(latest, generation, accountId);
        return;
      }
      try {
        await this.repository.importSnapshot(latest.snapshot, { replaceExisting: true, expectedLocal: conflict.local });
      } catch (error) {
        if (!(error instanceof LocalSaveChanged)) throw error;
        await this.reconcile(latest, generation, accountId);
        return;
      }
      if (!this.current(generation, accountId)) return;
      this.pending = null; this.queued = null; this.resolvingLocal = false;
      await this.onImported();
      if (!this.current(generation, accountId)) return;
      this.cloud = conflict.cloud;
      this.publish({ ...this.state, conflict: null, status: 'saved', message: null });
    } catch (error) {
      if (!this.current(generation, accountId)) return;
      this.publish({ ...this.state, conflict: { ...conflict, resolving: null }, status: 'conflict',
        message: error instanceof Error ? error.message : 'Unable to load the cloud save.' });
    }
  }

  async chooseLocal(): Promise<void> {
    const conflict = this.state.conflict;
    if (!conflict || conflict.resolving || !this.state.accountId) return;
    const generation = this.generation;
    this.publish({ ...this.state, conflict: { ...conflict, resolving: 'local' }, status: 'syncing', message: null });
    try {
      const latest = await this.repository.exportSnapshot(this.slot);
      if (this.generation !== generation) return;
      if (!latest) throw new Error('This device save is no longer available.');
      this.cloud = conflict.cloud;
      this.resolvingLocal = true;
      this.queued = latest;
      await this.drain();
    } catch (error) {
      if (this.generation === generation) this.publish({ ...this.state, conflict: { ...conflict, resolving: null },
        status: 'conflict', message: error instanceof Error ? error.message : 'Unable to use this device save.' });
    }
  }

  dispose(): void {
    this.generation++;
    this.abortController.abort();
    this.listeners.clear();
  }

  private queue(snapshot: PortableRunSnapshot): void {
    this.queued = snapshot;
    if (!this.uploading) void this.drain();
  }

  private async drain(): Promise<void> {
    const accountId = this.state.accountId;
    if (!accountId || this.uploading) return;
    if (!this.pending) {
      const snapshot = this.queued;
      if (!snapshot) return;
      this.queued = null;
      this.pending = { snapshot, expectedRevision: this.cloud?.revision ?? 0,
        expectedRunId: this.cloud?.runId ?? null, writeId: crypto.randomUUID() };
    }
    const generation = this.generation;
    const pending = this.pending;
    this.uploading = true;
    this.publish({ ...this.state, status: 'syncing', message: null });
    try {
      const saved = await this.api.putActiveSave({
        accountId,
        expectedRevision: pending.expectedRevision, expectedRunId: pending.expectedRunId,
        runId: pending.snapshot.runId, writeId: pending.writeId, snapshot: pending.snapshot, base: this.cloud,
      }, this.abortController.signal);
      if (!this.current(generation, accountId)) return;
      this.acknowledgedAt = Date.now();
      this.cloud = saved;
      this.pending = null;
      if (this.resolvingLocal) {
        this.resolvingLocal = false;
        this.publish({ ...this.state, conflict: null, status: 'saved', message: null });
      } else this.setStatus('saved');
    } catch (error) {
      if (!this.current(generation, accountId) || (error instanceof DOMException && error.name === 'AbortError')) return;
      if (error instanceof CloudApiError && error.status === 409 && error.code === 'revision_conflict') {
        this.pending = null; this.queued = null; this.resolvingLocal = false; this.cloud = error.save;
        const check = this.reconcile(error.save, generation, accountId);
        this.checking = check;
        try { await check; }
        catch { if (this.current(generation, accountId)) this.setStatus('offline', 'Unable to compare saves. Retry sync.'); }
        finally { if (this.checking === check) this.checking = null; }
      } else if (error instanceof CloudApiError && error.status === 413) {
        this.pending = null; this.queued = null; this.resolvingLocal = false; this.sizePaused = true;
        const conflict = this.state.conflict ? { ...this.state.conflict, resolving: null } : null;
        this.publish({ ...this.state, conflict, status: conflict ? 'conflict' : 'too-large',
          message: 'This update is too large to upload. Your run is still saved and playable on this device.' });
      } else {
        const conflict = this.state.conflict ? { ...this.state.conflict, resolving: null } : null;
        this.publish({ ...this.state, status: 'offline', conflict, message: 'Waiting for a connection.' });
      }
    } finally {
      if (this.current(generation, accountId)) {
        this.uploading = false;
        if (!this.pending && this.queued && !this.state.conflict) void this.drain();
      }
    }
  }

  private async bindAgain(): Promise<void> {
    const accountId = this.state.accountId;
    if (!accountId) return;
    this.state = { ...this.state, accountId: null };
    await this.bindAccount(accountId);
  }
  private current(generation: number, accountId: string): boolean {
    return this.generation === generation && this.state.accountId === accountId;
  }
  private openConflict(reason: CloudSaveConflict['reason'], local: PortableRunSnapshot, cloud: RemoteSave): void {
    this.publish({ ...this.state, status: 'conflict', message: null,
      conflict: { reason, local, cloud, resolving: null } });
  }
  private setStatus(status: CloudSyncStatus, message: string | null = null): void {
    this.publish({ ...this.state, status, message });
  }
  private publish(state: CloudSyncState): void {
    this.state = state;
    for (const listener of this.listeners) listener(state);
  }
}
