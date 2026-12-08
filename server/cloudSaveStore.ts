import type { PortableRunSnapshot } from '../src/game/runRepository';

export interface CloudSaveRecord {
  incremental?: boolean;
  writeId?: string;
  revision: number;
  runId: string;
  snapshot: PortableRunSnapshot;
  updatedAt: number;
}

export interface CloudSaveWrite {
  expectedRevision: number;
  expectedRunId: string | null;
  runId: string;
  writeId: string;
  snapshot: PortableRunSnapshot;
  snapshotJson: string;
}

export interface CloudSaveStore {
  read(userId: string): CloudSaveRecord | null | Promise<CloudSaveRecord | null>;
  write(userId: string, input: CloudSaveWrite): CloudSaveRecord | Promise<CloudSaveRecord>;
}

export class CloudSaveConflictError extends Error {
  constructor(readonly current: CloudSaveRecord | null) {
    super('The cloud save changed before this write completed.');
  }
}

export class CloudSaveIdempotencyError extends Error {
  constructor() { super('The write ID was already used for different save contents.'); }
}
