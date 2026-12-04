import type Database from 'better-sqlite3';
import { mergePlayerRecords, playerRecordsFromSnapshot, type PlayerRecords } from '../src/game/playerRecords.ts';
import { validatePortableRunSnapshot, type PortableRunSnapshot } from '../src/game/runRepository.ts';
import type { PlayerRecordStore } from './playerRecordStore.ts';

interface RecordRow { highest_score: string | null; furthest_round_reached: number | null; initialized: number }

export class SqlitePlayerRecordStore implements PlayerRecordStore {
  constructor(private readonly database: Database.Database) {}

  read(userId: string): PlayerRecords {
    this.ensureInitialized(userId);
    return this.toRecords(this.row(userId));
  }

  merge(userId: string, records: PlayerRecords): PlayerRecords {
    this.ensureInitialized(userId);
    return this.writeMerged(userId, records, true);
  }

  mergeSnapshot(userId: string, snapshot: PortableRunSnapshot): PlayerRecords {
    return this.merge(userId, playerRecordsFromSnapshot(snapshot));
  }

  private ensureInitialized(userId: string): void {
    const current = this.row(userId);
    if (current?.initialized === 1) return;
    let initial = this.toRecords(current);
    const summary = this.database.prepare('select max(current_round) furthest_round from run_summary where user_id = ?')
      .get(userId) as { furthest_round: number | null } | undefined;
    if (summary?.furthest_round) initial = mergePlayerRecords(initial,
      { highestScore: null, furthestRoundReached: summary.furthest_round });
    const rows = this.database.prepare(`select snapshot_json from active_run_save where user_id = ?
      union select lra.snapshot_json from run_summary rs join local_run_archive lra on lra.run_id = rs.run_id
        where rs.user_id = ?`).all(userId, userId) as Array<{ snapshot_json: string }>;
    for (const item of rows) try {
      initial = mergePlayerRecords(initial,
        playerRecordsFromSnapshot(validatePortableRunSnapshot(JSON.parse(item.snapshot_json))));
    } catch { /* Ignore an unreadable legacy archive. */ }
    this.writeMerged(userId, initial, true);
  }

  private writeMerged(userId: string, records: PlayerRecords, initialized: boolean): PlayerRecords {
    return this.database.transaction(() => {
      const merged = mergePlayerRecords(this.toRecords(this.row(userId)), records);
      this.database.prepare(`insert into player_record
        (user_id, highest_score, furthest_round_reached, initialized, updated_at)
        values (?, ?, ?, ?, ?) on conflict(user_id) do update set highest_score=excluded.highest_score,
        furthest_round_reached=excluded.furthest_round_reached,
        initialized=max(player_record.initialized, excluded.initialized), updated_at=excluded.updated_at`)
        .run(userId, merged.highestScore, merged.furthestRoundReached, initialized ? 1 : 0, Date.now());
      return merged;
    }).immediate();
  }

  private row(userId: string): RecordRow | null {
    return (this.database.prepare(`select highest_score, furthest_round_reached, initialized
      from player_record where user_id = ?`).get(userId) as RecordRow | undefined) ?? null;
  }

  private toRecords(row: RecordRow | null): PlayerRecords {
    return { highestScore: row?.highest_score ?? null,
      furthestRoundReached: row?.furthest_round_reached ?? null };
  }
}
