import type { AccountTipProgress, TipProgressStore } from '../server/tipProgressStore.ts';
import type { D1Database } from './cloudflareTypes.ts';

interface SeenRow { seen_key: string }
interface PreferenceRow { enabled: number }

export class D1TipProgressStore implements TipProgressStore {
  constructor(private readonly database: D1Database) {}

  async read(userId: string): Promise<AccountTipProgress> {
    const [seen, preference] = await Promise.all([
      this.database.prepare(`select seen_key from player_tip_seen where user_id = ? order by seen_key`)
        .bind(userId).all<SeenRow>(),
      this.database.prepare(`select enabled from player_tip_preference where user_id = ?`).bind(userId)
        .all<PreferenceRow>(),
    ]);
    return { seen: seen.results.map(row => row.seen_key),
      enabled: preference.results.length ? preference.results[0].enabled === 1 : null };
  }

  async mergeSeen(userId: string, seen: readonly string[]): Promise<AccountTipProgress> {
    if (seen.length) {
      const now = Date.now();
      await this.database.batch(seen.map(key => this.database.prepare(`insert or ignore into player_tip_seen
        (user_id, seen_key, seen_at) values (?, ?, ?)`).bind(userId, key, now)));
    }
    return this.read(userId);
  }

  async setEnabled(userId: string, enabled: boolean): Promise<AccountTipProgress> {
    await this.database.prepare(`insert into player_tip_preference (user_id, enabled, updated_at) values (?, ?, ?)
      on conflict(user_id) do update set enabled = excluded.enabled, updated_at = excluded.updated_at`)
      .bind(userId, enabled ? 1 : 0, Date.now()).run();
    return this.read(userId);
  }
}
