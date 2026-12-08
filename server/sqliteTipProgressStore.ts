import type Database from 'better-sqlite3';
import type { AccountTipProgress, TipProgressStore } from './tipProgressStore.ts';

interface SeenRow { seen_key: string }
interface PreferenceRow { enabled: number }

export class SqliteTipProgressStore implements TipProgressStore {
  constructor(private readonly database: Database.Database) {}

  read(userId: string): AccountTipProgress {
    const seen = this.database.prepare(`select seen_key from player_tip_seen
      where user_id = ? order by seen_key`).all(userId) as SeenRow[];
    const preference = this.database.prepare(`select enabled from player_tip_preference
      where user_id = ?`).get(userId) as PreferenceRow | undefined;
    return { seen: seen.map(row => row.seen_key), enabled: preference ? preference.enabled === 1 : null };
  }

  mergeSeen(userId: string, seen: readonly string[]): AccountTipProgress {
    this.database.transaction(() => {
      const statement = this.database.prepare(`insert or ignore into player_tip_seen
        (user_id, seen_key, seen_at) values (?, ?, ?)`);
      const now = Date.now();
      for (const key of seen) statement.run(userId, key, now);
    }).immediate();
    return this.read(userId);
  }

  setEnabled(userId: string, enabled: boolean): AccountTipProgress {
    this.database.prepare(`insert into player_tip_preference (user_id, enabled, updated_at) values (?, ?, ?)
      on conflict(user_id) do update set enabled = excluded.enabled, updated_at = excluded.updated_at`)
      .run(userId, enabled ? 1 : 0, Date.now());
    return this.read(userId);
  }
}
