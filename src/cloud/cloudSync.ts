import { RUN_SNAPSHOT_FORMAT_VERSION, RUN_SNAPSHOT_RULESET, SESSION_FORMAT_VERSION,
  type PortableRunSnapshot, type RunRepository } from '../game/runRepository';
import { CloudApiError, type CloudSaveApi, type RemoteSave } from './cloudApi';
import { sharedChunkCount } from './saveTransfer';

export type CloudSyncStatus = 'signed-out' | 'checking' | 'syncing' | 'saved' | 'offline' | 'too-large' | 'conflict';
export interface CloudSaveConflict {
  reason: 'different_run' | 'cloud_advanced';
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

const newerThan = (left: PortableRunSnapshot, right: PortableRunSnapshot) =>
  left.committedActionId > right.committedActionId
  || left.committedActionId === right.committedActionId
    && left.committedHistorySeq > right.committedHistorySeq;

const compatibleSnapshot = (snapshot: PortableRunSnapshot) =>
  snapshot?.formatVersion === RUN_SNAPSHOT_FORMAT_VERSION
  && snapshot.ruleset === RUN_SNAPSHOT_RULESET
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

  constructor(private readonly repository: RunRepository, private readonly api: CloudSaveApi,
    private readonly onImported: () => void | Promise<void>) {}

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
    this.cloud = null; this.queued = null; this.pending = null; this.uploading = false;
    this.resolvingLocal = false; this.sizePaused = false;
    if (!accountId) {
      this.publish({ accountId: null, status: 'signed-out', conflict: null, message: null });
      return;
    }
    const generation = this.generation;
    this.publish({ accountId, status: 'checking', conflict: null, message: null });
    try {
      const [local, cloud] = await Promise.all([
        this.repository.exportSnapshot('normal'), this.api.getActiveSave(accountId, this.abortController.signal),
      ]);
      if (!this.current(generation, accountId)) return;
      this.cloud = cloud;
      if (cloud && !compatibleSnapshot(cloud.snapshot)) {
        if (local) this.queue(local);
        else this.setStatus('saved', 'A legacy cloud run cannot be resumed. Start a new run to replace it.');
        return;
      }
      if (!local && !cloud) { this.setStatus('saved'); return; }
      if (!local && cloud) {
        await this.repository.importSnapshot(cloud.snapshot, { replaceExisting: false });
        if (!this.current(generation, accountId)) return;
        await this.onImported();
        this.setStatus('saved');
        return;
      }
      if (local && !cloud) { this.queue(local); return; }
      if (!local || !cloud) return;
      if (local.runId !== cloud.runId) { this.openConflict('different_run', local, cloud); return; }
      if (newerThan(cloud.snapshot, local)) { this.openConflict('cloud_advanced', local, cloud); return; }
      if (sharedChunkCount(local, cloud.snapshot) < cloud.snapshot.chunks.length) {
        this.openConflict('cloud_advanced', local, cloud); return;
      }
      if (newerThan(local, cloud.snapshot)) { this.queue(local); return; }
      this.setStatus('saved');
    } catch (error) {
      if (!this.current(generation, accountId) || (error instanceof DOMException && error.name === 'AbortError')) return;
      this.setStatus('offline', 'Waiting for a connection.');
    }
  }

  async committed(): Promise<void> {
    if (!this.state.accountId || this.state.conflict || this.sizePaused) return;
    const generation = this.generation;
    const snapshot = await this.repository.exportSnapshot('normal', { reuseHistory: true });
    if (snapshot && this.generation === generation && this.state.accountId) this.queue(snapshot);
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
    if (!conflict || !this.state.accountId) return;
    this.publish({ ...this.state, conflict: { ...conflict, resolving: 'cloud' }, status: 'syncing', message: null });
    try {
      await this.repository.importSnapshot(conflict.cloud.snapshot, { replaceExisting: true });
      await this.onImported();
      this.cloud = conflict.cloud;
      this.publish({ ...this.state, conflict: null, status: 'saved', message: null });
    } catch (error) {
      this.publish({ ...this.state, conflict: { ...conflict, resolving: null }, status: 'conflict',
        message: error instanceof Error ? error.message : 'Unable to load the cloud save.' });
    }
  }

  async chooseLocal(): Promise<void> {
    const conflict = this.state.conflict;
    if (!conflict || !this.state.accountId) return;
    const latest = await this.repository.exportSnapshot('normal');
    if (!latest || !this.state.accountId) return;
    this.cloud = conflict.cloud;
    this.resolvingLocal = true;
    this.publish({ ...this.state, conflict: { ...conflict, local: latest, resolving: 'local' },
      status: 'syncing', message: null });
    this.queue(latest);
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
      this.cloud = saved;
      this.pending = null;
      if (this.resolvingLocal) {
        this.resolvingLocal = false;
        this.publish({ ...this.state, conflict: null, status: 'saved', message: null });
      } else this.setStatus('saved');
    } catch (error) {
      if (!this.current(generation, accountId) || (error instanceof DOMException && error.name === 'AbortError')) return;
      if (error instanceof CloudApiError && error.status === 409 && error.code === 'revision_conflict' && error.save) {
        this.pending = null; this.queued = null; this.resolvingLocal = false; this.cloud = error.save;
        this.openConflict(error.save.runId === pending.snapshot.runId ? 'cloud_advanced' : 'different_run',
          pending.snapshot, error.save);
      } else if (error instanceof CloudApiError && error.status === 413) {
        this.pending = null; this.queued = null; this.resolvingLocal = false; this.sizePaused = true;
        const conflict = this.state.conflict ? { ...this.state.conflict, resolving: null } : null;
        this.publish({ ...this.state, conflict, status: conflict ? 'conflict' : 'too-large',
          message: 'This update is too large to upload. Your run is still saved and playable on this device.' });
      } else {
        this.publish({ ...this.state, status: 'offline', message: 'Waiting for a connection.' });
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
