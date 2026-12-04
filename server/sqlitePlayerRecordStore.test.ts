import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import type Database from 'better-sqlite3';
import { openRollCallDatabase } from './database';
import { SqlitePlayerRecordStore } from './sqlitePlayerRecordStore';
import { SqliteRunArchiveStore } from './sqliteRunArchiveStore';
import { newRun } from '../src/game/engine';
import { MemoryRunRepository, type PortableRunSnapshot } from '../src/game/runRepository';

async function snapshot(seed: string, score: bigint, round: number): Promise<PortableRunSnapshot> {
  const repository = new MemoryRunRepository();
  const resolution = newRun(seed);
  resolution.state.score = score;
  resolution.state.round = round;
  resolution.state.stats.roundReached = round;
  await repository.commit('normal', resolution.session, [resolution.ledgerChunk]);
  return (await repository.exportSnapshot('normal'))!;
}

describe('SQLite player record initialization', () => {
  let database: Database.Database;
  beforeEach(() => {
    database = openRollCallDatabase(':memory:');
    database.prepare(`insert into "user" (id, name, email, emailVerified, createdAt, updatedAt)
      values ('alice', 'Alice', 'alice@example.test', 1, ?, ?)`).run(Date.now(), Date.now());
  });
  afterEach(() => database.close());

  it('takes independent maxima from existing archived runs', async () => {
    const high = await snapshot('archived-high-score', 10n ** 180n + 27n, 4);
    const far = await snapshot('archived-furthest-round', 83n, 22);
    const archive = new SqliteRunArchiveStore(database);
    archive.syncRun('alice', high, JSON.stringify(high), 1);
    archive.syncRun('alice', far, JSON.stringify(far), 2);

    expect(new SqlitePlayerRecordStore(database).read('alice')).toEqual({
      highestScore: (10n ** 180n + 27n).toString(), furthestRoundReached: 22,
    });
  });
});
