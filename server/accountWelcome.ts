import type Database from 'better-sqlite3';
import type { D1Database } from '../worker/cloudflareTypes';

export interface AccountWelcomeStore {
  dismissed(userId: string): Promise<boolean>;
  dismiss(userId: string): Promise<void>;
}

const lookup = 'select 1 from account_welcome where user_id = ?';
const acknowledge = 'insert into account_welcome (user_id) values (?) on conflict(user_id) do nothing';

export function sqliteAccountWelcome(db: Database.Database): AccountWelcomeStore {
  return {
    dismissed: async id => !!db.prepare(lookup).get(id),
    dismiss: async id => { db.prepare(acknowledge).run(id); },
  };
}

export function d1AccountWelcome(db: D1Database): AccountWelcomeStore {
  return {
    dismissed: async id => (await db.prepare(lookup).bind(id).all()).results.length > 0,
    dismiss: async id => { await db.prepare(acknowledge).bind(id).run(); },
  };
}
