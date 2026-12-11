import type {
  CloudSaveRecord, CloudSaveStore, CloudSaveWrite,
} from '../server/cloudSaveStore';
import { CloudSaveConflictError, CloudSaveIdempotencyError } from '../server/cloudSaveStore';
import type { D1Database, D1Meta, R2Bucket } from './cloudflareTypes';

interface StoredSaveRow {
  revision: number;
  run_id: string;
  object_key: string | null;
  snapshot_json: string;
  snapshot_hash: string;
  last_write_id: string;
  updated_at: number;
}

export interface CloudStorageUsage {
  statements: number;
  durationMs: number;
  rowsRead: number;
  rowsWritten: number;
  r2Reads: number;
  r2Writes: number;
  r2Deletes: number;
  r2Lists: number;
}

const emptyUsage = (): CloudStorageUsage => ({
  statements: 0, durationMs: 0, rowsRead: 0, rowsWritten: 0,
  r2Reads: 0, r2Writes: 0, r2Deletes: 0, r2Lists: 0,
});

async function sha256(value: string): Promise<string> {
  const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value));
  return [...new Uint8Array(bytes)].map(byte => byte.toString(16).padStart(2, '0')).join('');
}

export class R2CloudSaveStore implements CloudSaveStore {
  private usage = emptyUsage();

  constructor(private readonly database: D1Database, private readonly bucket: R2Bucket,
    private readonly backgroundTask?: (promise: Promise<unknown>) => void,
    private readonly table: 'active_run_save' | 'active_scenario_save' = 'active_run_save') {}

  private get objectPrefix() { return this.table === 'active_run_save' ? 'active/' : 'active-scenario/'; }

  consumeUsage(): CloudStorageUsage {
    const usage = this.usage;
    this.usage = emptyUsage();
    return usage;
  }

  async read(userId: string): Promise<CloudSaveRecord | null> {
    const row = await this.readRow(userId);
    return row ? this.toRecord(row) : null;
  }

  async write(userId: string, input: CloudSaveWrite): Promise<CloudSaveRecord> {
    const snapshotHash = await sha256(input.snapshotJson);
    const before = await this.readRow(userId);
    if (before?.last_write_id === input.writeId) {
      if (before.snapshot_hash !== snapshotHash || before.run_id !== input.runId)
        throw new CloudSaveIdempotencyError();
      return this.toRecord(before);
    }

    const objectKey = await this.candidateKey(userId, input.writeId);
    try {
      this.usage.r2Writes++;
      const stored = await this.bucket.put(objectKey, input.snapshotJson, {
        httpMetadata: { contentType: 'application/json; charset=utf-8' },
        customMetadata: { snapshotHash, runId: input.runId, writeId: input.writeId },
        sha256: snapshotHash,
      });
      if (!stored) throw new Error('R2 rejected the candidate snapshot write.');
    } catch (error) {
      this.scheduleOrphanCleanup(userId);
      throw error;
    }

    const updatedAt = Date.now();
    const update = this.database.prepare(`update ${this.table} set
      revision = revision + 1, run_id = ?, object_key = ?, snapshot_json = '', snapshot_hash = ?,
      last_write_id = ?, updated_at = ?
      where user_id = ? and revision = ? and run_id is ? and last_write_id <> ?
      returning revision, run_id, object_key, snapshot_json, snapshot_hash, last_write_id, updated_at`)
      .bind(input.runId, objectKey, snapshotHash, input.writeId, updatedAt, userId,
        input.expectedRevision, input.expectedRunId, input.writeId);
    const insert = this.database.prepare(`insert into ${this.table}
      (user_id, revision, run_id, object_key, snapshot_json, snapshot_hash, last_write_id, updated_at)
      select ?, 1, ?, ?, '', ?, ?, ?
      where ? = 0 and ? is null
        and not exists (select 1 from ${this.table} where user_id = ?)
      returning revision, run_id, object_key, snapshot_json, snapshot_hash, last_write_id, updated_at`)
      .bind(userId, input.runId, objectKey, snapshotHash, input.writeId, updatedAt,
        input.expectedRevision, input.expectedRunId, userId);

    let committed: StoredSaveRow | null = null;
    try {
      const results = await this.database.batch<StoredSaveRow>([update, insert]);
      for (const result of results) this.recordUsage(result.meta);
      committed = results[0].results[0] ?? results[1].results[0] ?? null;
    } catch (error) {
      // A response can be lost after D1 committed. Re-read before deleting the
      // candidate so an active object is never mistaken for an orphan.
      let current: StoredSaveRow | null;
      try { current = await this.readRow(userId); }
      catch {
        this.scheduleOrphanCleanup(userId);
        throw error;
      }
      if (current?.object_key === objectKey) {
        await this.deletePrevious(before?.object_key, objectKey);
        this.scheduleOrphanCleanup(userId);
        return this.toRecord(current);
      }
      await this.deleteCandidate(objectKey);
      this.scheduleOrphanCleanup(userId);
      throw error;
    }

    if (committed) {
      await this.deletePrevious(before?.object_key, objectKey);
      this.scheduleOrphanCleanup(userId);
      return { revision: committed.revision, runId: input.runId, writeId: input.writeId,
        updatedAt: committed.updated_at, snapshot: input.snapshot };
    }

    const current = await this.readRow(userId);
    await this.deleteCandidate(objectKey);
    this.scheduleOrphanCleanup(userId);
    if (current?.last_write_id === input.writeId) {
      if (current.snapshot_hash !== snapshotHash || current.run_id !== input.runId)
        throw new CloudSaveIdempotencyError();
      return this.toRecord(current);
    }
    throw new CloudSaveConflictError(current ? await this.toRecord(current) : null);
  }

  /** Removes stale candidates left by a terminated or response-uncertain request. */
  async cleanupOrphans(userId: string, minimumAgeMs = 5 * 60_000): Promise<number> {
    const active = await this.readRow(userId);
    const prefix = await this.userPrefix(userId);
    const cutoff = Date.now() - minimumAgeMs;
    let cursor: string | undefined;
    let deleted = 0;
    do {
      this.usage.r2Lists++;
      const page = await this.bucket.list({ prefix, ...(cursor ? { cursor } : {}), limit: 1_000 });
      const keys = page.objects
        .filter(object => object.key !== active?.object_key && object.uploaded.getTime() <= cutoff)
        .map(object => object.key);
      if (keys.length) {
        this.usage.r2Deletes++;
        await this.bucket.delete(keys);
        deleted += keys.length;
      }
      cursor = page.truncated ? page.cursor : undefined;
    } while (cursor);
    return deleted;
  }

  /** Hourly safety net for candidates abandoned before request cleanup ran. */
  async cleanupAllOrphans(minimumAgeMs = 5 * 60_000): Promise<number> {
    const rows = await this.database.prepare(`select object_key from ${this.table}
      where object_key is not null`).all<{ object_key: string }>();
    this.recordUsage(rows.meta);
    const activeKeys = new Set(rows.results.map(row => row.object_key));
    const cutoff = Date.now() - minimumAgeMs;
    let cursor: string | undefined;
    let deleted = 0;
    do {
      this.usage.r2Lists++;
      // Run archives share this private bucket but have independent retention.
      // The active-save orphan sweep must never enumerate or delete them.
      const page = await this.bucket.list({ prefix: this.objectPrefix, ...(cursor ? { cursor } : {}), limit: 1_000 });
      const keys = page.objects
        .filter(object => !activeKeys.has(object.key) && object.uploaded.getTime() <= cutoff)
        .map(object => object.key);
      if (keys.length) {
        this.usage.r2Deletes++;
        await this.bucket.delete(keys);
        deleted += keys.length;
      }
      cursor = page.truncated ? page.cursor : undefined;
    } while (cursor);
    return deleted;
  }

  private async readRow(userId: string): Promise<StoredSaveRow | null> {
    const result = await this.database.prepare(`select revision, run_id, object_key, snapshot_json,
      snapshot_hash, last_write_id, updated_at from ${this.table} where user_id = ?`)
      .bind(userId).all<StoredSaveRow>();
    this.recordUsage(result.meta);
    return result.results[0] ?? null;
  }

  private async toRecord(row: StoredSaveRow): Promise<CloudSaveRecord> {
    let snapshotJson = row.snapshot_json;
    if (row.object_key) {
      this.usage.r2Reads++;
      const object = await this.bucket.get(row.object_key);
      if (!object) throw new Error(`Active save object is missing: ${row.object_key}`);
      snapshotJson = await object.text();
      if (await sha256(snapshotJson) !== row.snapshot_hash)
        throw new Error(`Active save object failed its integrity check: ${row.object_key}`);
    }
    return { revision: row.revision, runId: row.run_id, writeId: row.last_write_id,
      snapshot: JSON.parse(snapshotJson) as CloudSaveRecord['snapshot'], updatedAt: row.updated_at };
  }

  private async candidateKey(userId: string, writeId: string): Promise<string> {
    return `${await this.userPrefix(userId)}${writeId}-${crypto.randomUUID()}.json`;
  }

  private async userPrefix(userId: string): Promise<string> {
    return `${this.objectPrefix}${(await sha256(userId)).slice(0, 32)}/`;
  }

  private async deleteCandidate(objectKey: string): Promise<void> {
    try {
      this.usage.r2Deletes++;
      await this.bucket.delete(objectKey);
    } catch {
      // A later age-gated sweep can retry without risking an in-flight object.
    }
  }

  private async deletePrevious(previousKey: string | null | undefined, activeKey: string): Promise<void> {
    if (!previousKey || previousKey === activeKey) return;
    await this.deleteCandidate(previousKey);
  }

  private scheduleOrphanCleanup(userId: string): void {
    if (!this.backgroundTask) return;
    this.backgroundTask(this.cleanupOrphans(userId).catch(() => undefined));
  }

  private recordUsage(meta: D1Meta): void {
    this.usage.statements++;
    this.usage.durationMs += meta.duration ?? 0;
    this.usage.rowsRead += meta.rows_read ?? 0;
    this.usage.rowsWritten += meta.rows_written ?? 0;
  }
}
