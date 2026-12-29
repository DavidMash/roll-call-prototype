import type { GamePreferences } from '../src/uiSettings.ts';
import type Database from 'better-sqlite3';

// SQLite and D1 use the original speed codes. Translate at the storage boundary for existing accounts.
const columns = "case speed when 'fast' then 'accelerated' when 'instant' then 'instant' else 'sequenced' end as speed, dice_renderer as diceRenderer, dice_display as diceDisplay";
type Query = (sql: string, values: (string | null)[]) => GamePreferences | undefined | Promise<GamePreferences | undefined>;

export function sqliteGamePreferences(db: Database.Database) {
  return new GamePreferenceStore((sql, values) => db.prepare<(string | null)[], GamePreferences>(sql).get(...values));
}

// SQLite and D1 use the same atomic writes, including the first-device initialization.
export class GamePreferenceStore {
  constructor(private readonly query: Query) {}

  async read(userId: string) {
    return await this.query(`select ${columns} from player_game_preferences where user_id = ?`, [userId]) ?? null;
  }

  async save(userId: string, patch: Partial<GamePreferences>, initialize: boolean) {
    const onConflict = initialize ? 'do nothing' : `do update set
      speed = coalesce(?, speed), dice_renderer = coalesce(?, dice_renderer), dice_display = coalesce(?, dice_display)`;
    const storedSpeed = patch.speed === 'sequenced' ? 'normal' : patch.speed === 'accelerated' ? 'fast' : patch.speed ?? null;
    const fields = [storedSpeed, patch.diceRenderer ?? null, patch.diceDisplay ?? null];
    const updated = await this.query(`insert into player_game_preferences (user_id, speed, dice_renderer, dice_display)
      values (?, coalesce(?, 'normal'), coalesce(?, 'animated'), coalesce(?, 'pips'))
      on conflict(user_id) ${onConflict} returning ${columns}`,
      [userId, ...fields, ...(initialize ? [] : fields)]);
    return updated ?? await this.read(userId);
  }
}
