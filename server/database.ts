import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import Database from 'better-sqlite3';
import type { PortableRunSnapshot } from '../src/game/runRepository';
import {
  CloudSaveConflictError, CloudSaveIdempotencyError, type CloudSaveRecord, type CloudSaveStore,
  type CloudSaveWrite,
} from './cloudSaveStore';

export {
  CloudSaveConflictError, CloudSaveIdempotencyError, type CloudSaveRecord, type CloudSaveStore,
  type CloudSaveWrite,
} from './cloudSaveStore';

interface StoredSaveRow {
  revision: number;
  run_id: string;
  snapshot_json: string;
  snapshot_hash: string;
  last_write_id: string;
  updated_at: number;
}

const hashSnapshot = (json: string) => createHash('sha256').update(json).digest('hex');

export class SqliteCloudSaveStore implements CloudSaveStore {
  constructor(private readonly database: Database.Database,
    private readonly table: 'active_run_save' | 'active_scenario_save' = 'active_run_save') {}

  read(userId: string): CloudSaveRecord | null {
    const row = this.database.prepare(`select revision, run_id, snapshot_json, snapshot_hash,
      last_write_id, updated_at from ${this.table} where user_id = ?`).get(userId) as StoredSaveRow | undefined;
    return row ? this.toRecord(row) : null;
  }

  write(userId: string, input: CloudSaveWrite): CloudSaveRecord {
    return this.database.transaction(() => {
      const current = this.database.prepare(`select revision, run_id, snapshot_json, snapshot_hash,
        last_write_id, updated_at from ${this.table} where user_id = ?`).get(userId) as StoredSaveRow | undefined;
      const snapshotHash = hashSnapshot(input.snapshotJson);
      if (current?.last_write_id === input.writeId) {
        if (current.snapshot_hash !== snapshotHash || current.run_id !== input.runId)
          throw new CloudSaveIdempotencyError();
        return this.toRecord(current);
      }
      const expectedMatches = current
        ? current.revision === input.expectedRevision && current.run_id === input.expectedRunId
        : input.expectedRevision === 0 && input.expectedRunId === null;
      if (!expectedMatches) throw new CloudSaveConflictError(current ? this.toRecord(current) : null);
      const revision = input.expectedRevision + 1;
      const updatedAt = Date.now();
      if (current) {
        const result = this.database.prepare(`update ${this.table} set revision = ?, run_id = ?,
          snapshot_json = ?, snapshot_hash = ?, last_write_id = ?, updated_at = ?
          where user_id = ? and revision = ? and run_id = ?`).run(
          revision, input.runId, input.snapshotJson, snapshotHash, input.writeId, updatedAt,
          userId, input.expectedRevision, input.expectedRunId,
        );
        if (result.changes !== 1) throw new CloudSaveConflictError(this.read(userId));
      } else {
        this.database.prepare(`insert into ${this.table}
          (user_id, revision, run_id, snapshot_json, snapshot_hash, last_write_id, updated_at)
          values (?, ?, ?, ?, ?, ?, ?)`).run(
          userId, revision, input.runId, input.snapshotJson, snapshotHash, input.writeId, updatedAt,
        );
      }
      return { revision, runId: input.runId, snapshot: input.snapshot, updatedAt };
    }).immediate();
  }

  private toRecord(row: StoredSaveRow): CloudSaveRecord {
    return { revision: row.revision, runId: row.run_id, writeId: row.last_write_id,
      snapshot: JSON.parse(row.snapshot_json) as PortableRunSnapshot, updatedAt: row.updated_at };
  }
}

export function openRollCallDatabase(path: string): Database.Database {
  const target = path === ':memory:' ? path : resolve(path);
  if (target !== ':memory:') mkdirSync(dirname(target), { recursive: true });
  const database = new Database(target);
  database.pragma('journal_mode = WAL');
  database.pragma('foreign_keys = ON');
  database.exec(readFileSync(new URL('./migrations/0001_accounts_and_active_saves.sql', import.meta.url), 'utf8'));
  database.exec(readFileSync(new URL('./migrations/0002_run_explorer_and_playtest_notes.sql', import.meta.url), 'utf8'));
  database.exec(readFileSync(new URL('./migrations/0003_scenario_completions.sql', import.meta.url), 'utf8'));
  database.exec(readFileSync(new URL('./migrations/0004_player_records.sql', import.meta.url), 'utf8'));
  const runSummaryColumns = database.pragma('table_info(run_summary)') as Array<{ name: string }>;
  if (!runSummaryColumns.some(column => column.name === 'run_mode'))
    database.exec(readFileSync(new URL('./migrations/0005_unified_run_summaries.sql', import.meta.url), 'utf8'));
  database.exec(readFileSync(new URL('./migrations/0006_player_profiles_and_achievements.sql', import.meta.url), 'utf8'));
  database.exec(readFileSync(new URL('./migrations/0007_player_tip_progress.sql', import.meta.url), 'utf8'));
  const profileColumns = database.pragma('table_info(player_profile)') as Array<{ name: string }>;
  if (!profileColumns.some(column => column.name === 'avatar_source'))
    database.exec(readFileSync(new URL('./migrations/0008_player_avatar_preferences.sql', import.meta.url), 'utf8'));
  database.exec(readFileSync(new URL('./migrations/0009_game_preferences.sql', import.meta.url), 'utf8'));
  database.exec(readFileSync(new URL('./migrations/0010_account_welcome.sql', import.meta.url), 'utf8'));
  database.exec(readFileSync(new URL('./migrations/0011_save_upload_parts.sql', import.meta.url), 'utf8'));
  database.exec(readFileSync(new URL('./migrations/0012_active_scenario_save.sql', import.meta.url), 'utf8'));
  const noteColumns = database.pragma('table_info(playtest_note)') as Array<{name:string}>;
  if (!noteColumns.some(c => c.name === 'diagnostics'))
    database.exec(readFileSync(new URL('./migrations/0013_note_diagnostics.sql', import.meta.url), 'utf8'));
  return database;
}

export function sqliteSaveParts(database: Database.Database): import('./saveTransfer').SavePartStore {
  return {
    async put(key, value) {
      const now = Date.now();
      database.prepare('delete from save_upload_part where expires_at <= ?').run(now);
      database.prepare('insert or replace into save_upload_part values (?, ?, ?)').run(key, value, now + 86_400_000);
    },
    async get(key) {
      const row = database.prepare('select value from save_upload_part where key = ? and expires_at > ?')
        .get(key, Date.now()) as { value: string } | undefined;
      return row?.value ?? null;
    },
  };
}
