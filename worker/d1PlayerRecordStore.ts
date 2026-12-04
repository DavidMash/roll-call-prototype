import { mergePlayerRecords, playerRecordsFromSnapshot, type PlayerRecords } from '../src/game/playerRecords.ts';
import { validatePortableRunSnapshot, type PortableRunSnapshot } from '../src/game/runRepository.ts';
import type { PlayerRecordStore } from '../server/playerRecordStore.ts';
import type { D1Database, R2Bucket } from './cloudflareTypes.ts';

interface RecordRow { highest_score: string | null; furthest_round_reached: number | null; initialized: number }
interface ObjectRow { object_key: string }

export class D1PlayerRecordStore implements PlayerRecordStore {
  constructor(private readonly database: D1Database, private readonly bucket: R2Bucket) {}

  async read(userId: string): Promise<PlayerRecords> {
    await this.ensureInitialized(userId);
    return this.toRecords(await this.row(userId));
  }

  async merge(userId: string, records: PlayerRecords): Promise<PlayerRecords> {
    await this.ensureInitialized(userId);
    await this.writeMerged(userId, records, true);
    return this.toRecords(await this.row(userId));
  }

  mergeSnapshot(userId: string, snapshot: PortableRunSnapshot): Promise<PlayerRecords> {
    return this.merge(userId, playerRecordsFromSnapshot(snapshot));
  }

  private async ensureInitialized(userId: string): Promise<void> {
    const current = await this.row(userId);
    if (current?.initialized === 1) return;
    let initial = this.toRecords(current);
    const summary = await this.database.prepare(`select max(current_round) furthest_round
      from run_summary where user_id = ?`).bind(userId).all<{ furthest_round: number | null }>();
    const furthest = summary.results[0]?.furthest_round;
    if (furthest) initial = mergePlayerRecords(initial,
      { highestScore: null, furthestRoundReached: furthest });
    const objects = await this.database.prepare(`select object_key from active_run_save
      where user_id = ? and object_key is not null
      union select archive_object_key object_key from run_summary where user_id = ?
      union select object_key from daily_attempt where user_id = ? and object_key is not null`)
      .bind(userId, userId, userId).all<ObjectRow>();
    for (const item of objects.results) {
      const object = await this.bucket.get(item.object_key);
      if (!object) continue;
      try {
        initial = mergePlayerRecords(initial,
          playerRecordsFromSnapshot(validatePortableRunSnapshot(JSON.parse(await object.text()))));
      } catch { /* Ignore an unreadable historical object; a later live save can still update records. */ }
    }
    await this.writeMerged(userId, initial, true);
  }

  private async writeMerged(userId: string, records: PlayerRecords, initialized: boolean): Promise<void> {
    await this.database.prepare(`insert into player_record
      (user_id, highest_score, furthest_round_reached, initialized, updated_at) values (?, ?, ?, ?, ?)
      on conflict(user_id) do update set
        highest_score = case
          when excluded.highest_score is null then player_record.highest_score
          when player_record.highest_score is null then excluded.highest_score
          when length(excluded.highest_score) > length(player_record.highest_score) then excluded.highest_score
          when length(excluded.highest_score) = length(player_record.highest_score)
            and excluded.highest_score > player_record.highest_score then excluded.highest_score
          else player_record.highest_score end,
        furthest_round_reached = case
          when excluded.furthest_round_reached is null then player_record.furthest_round_reached
          when player_record.furthest_round_reached is null then excluded.furthest_round_reached
          else max(player_record.furthest_round_reached, excluded.furthest_round_reached) end,
        initialized = max(player_record.initialized, excluded.initialized),
        updated_at = excluded.updated_at`).bind(userId, records.highestScore,
          records.furthestRoundReached, initialized ? 1 : 0, Date.now()).run();
  }

  private async row(userId: string): Promise<RecordRow | null> {
    const result = await this.database.prepare(`select highest_score, furthest_round_reached, initialized
      from player_record where user_id = ?`).bind(userId).all<RecordRow>();
    return result.results[0] ?? null;
  }

  private toRecords(row: RecordRow | null): PlayerRecords {
    return { highestScore: row?.highest_score ?? null,
      furthestRoundReached: row?.furthest_round_reached ?? null };
  }
}
