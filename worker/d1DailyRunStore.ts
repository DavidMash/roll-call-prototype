import type {
  DailyAttemptRecord, DailyLeaderboardEntry, DailyResultWrite, DailyRunStatus, DailyRunStore,
  DailySaveRecord, DailySaveWrite,
} from '../server/dailyRunStore.ts';
import {
  DailyAttemptNotFoundError, DailyAttemptOwnershipError, DailyCutoffError,
  DailyIdempotencyError, DailyResultConflictError, DailySaveConflictError, DailySnapshotMismatchError,
} from '../server/dailyRunStore.ts';
import { DAILY_RUN_FORMAT_VERSION, type DailyChallenge } from '../server/dailyRunVerifier.ts';
import type { D1Database, R2Bucket } from './cloudflareTypes.ts';
import { decodePortableJson } from '../src/game/portableJson.ts';

interface AttemptRow {
  id: string; challenge_id: string; seed: string; ruleset: string; game_version: string;
  starting_setup: string; starts_at: number; cutoff_at: number; user_id: string; user_name?: string;
  revision: number; run_id: string | null; object_key: string | null; snapshot_hash: string | null;
  last_write_id: string | null; updated_at: number; result_submission_id: string | null;
  result_score: string | null; result_furthest_round: number | null; completed_at: number | null;
  live_score: string | null; live_furthest_round: number | null;
}

async function sha256(value: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value));
  return [...new Uint8Array(digest)].map(byte => byte.toString(16).padStart(2, '0')).join('');
}

function compareExact(left: string, right: string): number {
  return left.length === right.length ? left.localeCompare(right) : left.length - right.length;
}

export class D1DailyRunStore implements DailyRunStore {
  constructor(private readonly database: D1Database, private readonly bucket: R2Bucket) {}

  async status(userId: string, challenge: DailyChallenge): Promise<DailyRunStatus> {
    await this.ensureChallenge(challenge);
    const attempt = await this.attemptForUser(userId, challenge.id);
    return this.buildStatus(userId, challenge, attempt);
  }

  async start(userId: string, challenge: DailyChallenge, now: number): Promise<DailyRunStatus> {
    if (now >= challenge.cutoffAt) throw new DailyCutoffError();
    await this.ensureChallenge(challenge);
    await this.database.prepare(`insert into daily_attempt
      (id, challenge_id, user_id, revision, updated_at)
      values (?, ?, ?, 0, ?) on conflict(challenge_id, user_id) do nothing`)
      .bind(crypto.randomUUID(), challenge.id, userId, now).run();
    return this.buildStatus(userId, challenge, await this.attemptForUser(userId, challenge.id));
  }

  async writeSave(userId: string, _challenge: DailyChallenge, input: DailySaveWrite,
    now: number): Promise<DailySaveRecord> {
    const before = await this.attemptById(input.attemptId);
    if (!before) throw new DailyAttemptNotFoundError();
    if (before.user_id !== userId) throw new DailyAttemptOwnershipError();
    const snapshotHash = await sha256(input.snapshotJson);
    if (before.last_write_id === input.writeId) {
      if (before.snapshot_hash !== snapshotHash || before.run_id !== input.runId)
        throw new DailyIdempotencyError();
      return this.saveFromRow(before);
    }
    if (before.completed_at !== null) throw new DailyCutoffError();
    const state = decodePortableJson(input.snapshot.session.state) as { seed?: unknown };
    if (state.seed !== before.seed) throw new DailySnapshotMismatchError();
    const objectKey = `daily/${before.challenge_id}/${(await sha256(userId)).slice(0, 32)}/${input.writeId}-${crypto.randomUUID()}.json`;
    const object = await this.bucket.put(objectKey, input.snapshotJson, {
      httpMetadata: { contentType: 'application/json; charset=utf-8' },
      customMetadata: { snapshotHash, runId: input.runId, attemptId: input.attemptId, writeId: input.writeId },
      sha256: snapshotHash,
    });
    if (!object) throw new Error('R2 rejected the Daily Run snapshot.');
    let committed: AttemptRow | null = null;
    try {
      const result = await this.database.prepare(`update daily_attempt set revision = revision + 1,
        run_id = ?, object_key = ?, snapshot_hash = ?, last_write_id = ?, updated_at = ?,
        live_score = ?, live_furthest_round = ?
        where id = ? and user_id = ? and revision = ? and run_id is ? and completed_at is null
        returning *`).bind(input.runId, objectKey, snapshotHash, input.writeId, now,
          input.highestScore, input.furthestRoundReached,
          input.attemptId, userId, input.expectedRevision, input.expectedRunId).all<AttemptRow>();
      committed = result.results[0] ?? null;
    } catch (error) {
      const current = await this.attemptById(input.attemptId);
      if (current?.object_key === objectKey) committed = current;
      else { await this.safeDelete(objectKey); throw error; }
    }
    if (!committed) {
      const current = await this.attemptById(input.attemptId);
      await this.safeDelete(objectKey);
      if (current?.last_write_id === input.writeId) {
        if (current.snapshot_hash !== snapshotHash || current.run_id !== input.runId)
          throw new DailyIdempotencyError();
        return this.saveFromRow(current);
      }
      throw new DailySaveConflictError(current?.revision ? await this.saveFromRow(current) : null);
    }
    if (before.object_key && before.object_key !== objectKey) await this.safeDelete(before.object_key);
    return this.saveFromRow(committed);
  }

  async submitResult(userId: string, _challenge: DailyChallenge, input: DailyResultWrite,
    now: number): Promise<DailyRunStatus> {
    const attempt = await this.attemptById(input.attemptId);
    if (!attempt) throw new DailyAttemptNotFoundError();
    if (attempt.user_id !== userId) throw new DailyAttemptOwnershipError();
    const challenge = this.challengeFromRow(attempt);
    if (attempt.result_submission_id !== null) {
      if (attempt.result_submission_id !== input.submissionId || attempt.run_id !== input.runId
        || attempt.result_score !== input.score
        || attempt.result_furthest_round !== input.furthestRoundReached) throw new DailyResultConflictError();
      return this.buildStatus(userId, challenge, attempt, now < challenge.cutoffAt);
    }
    if (now >= attempt.cutoff_at) throw new DailyCutoffError();
    if (!attempt.run_id || attempt.run_id !== input.runId || attempt.revision < 1)
      throw new DailyResultConflictError();
    const save = await this.saveFromRow(attempt);
    const state = decodePortableJson(save.snapshot.session.state) as { phase?: unknown };
    if (state.phase !== 'lost') throw new DailyResultConflictError();
    await this.database.prepare(`update daily_attempt set result_submission_id = ?,
      result_score = ?, result_furthest_round = ?, completed_at = ?, updated_at = ?
      where id = ? and user_id = ? and result_submission_id is null and run_id = ?
      returning *`).bind(input.submissionId, input.score, input.furthestRoundReached, now, now,
        input.attemptId, userId, input.runId).all<AttemptRow>();
    const committed = await this.attemptById(input.attemptId);
    if (!committed || committed.result_submission_id !== input.submissionId
      || committed.result_score !== input.score
      || committed.result_furthest_round !== input.furthestRoundReached) throw new DailyResultConflictError();
    return this.buildStatus(userId, challenge, committed, now < challenge.cutoffAt);
  }

  async cleanupOrphans(minimumAgeMs = 5 * 60_000): Promise<number> {
    const rows = await this.database.prepare(`select object_key from daily_attempt where object_key is not null`)
      .all<{ object_key: string }>();
    const active = new Set(rows.results.map(row => row.object_key));
    const cutoff = Date.now() - minimumAgeMs;
    let cursor: string | undefined;
    let deleted = 0;
    do {
      const page = await this.bucket.list({ prefix: 'daily/', ...(cursor ? { cursor } : {}), limit: 1_000 });
      const keys = page.objects.filter(item => !active.has(item.key) && item.uploaded.getTime() <= cutoff)
        .map(item => item.key);
      if (keys.length) { await this.bucket.delete(keys); deleted += keys.length; }
      cursor = page.truncated ? page.cursor : undefined;
    } while (cursor);
    return deleted;
  }

  private async ensureChallenge(challenge: DailyChallenge): Promise<void> {
    await this.database.prepare(`insert into daily_challenge
      (id, seed, ruleset, game_version, starting_setup, starts_at, cutoff_at, created_at)
      values (?, ?, ?, ?, ?, ?, ?, ?) on conflict(id) do nothing`).bind(challenge.id, challenge.seed,
        challenge.ruleset, challenge.gameVersion, challenge.startingSetup,
        challenge.startsAt, challenge.cutoffAt, Date.now()).run();
    const row = await this.database.prepare(`select seed, ruleset, game_version, starting_setup, starts_at, cutoff_at
      from daily_challenge where id = ?`).bind(challenge.id).all<{
        seed: string; ruleset: string; game_version: string; starting_setup: string;
        starts_at: number; cutoff_at: number;
      }>();
    const saved = row.results[0];
    if (!saved || saved.seed !== challenge.seed || saved.ruleset !== challenge.ruleset
      || saved.game_version !== challenge.gameVersion || saved.starting_setup !== challenge.startingSetup
      || saved.starts_at !== challenge.startsAt
      || saved.cutoff_at !== challenge.cutoffAt) throw new Error('Daily challenge definition mismatch.');
  }

  private attemptQuery(where: string) {
    return `select a.*, c.seed, c.ruleset, c.game_version, c.starting_setup, c.starts_at, c.cutoff_at
      from daily_attempt a join daily_challenge c on c.id = a.challenge_id ${where}`;
  }

  private async attemptById(id: string): Promise<AttemptRow | null> {
    const result = await this.database.prepare(this.attemptQuery('where a.id = ?')).bind(id).all<AttemptRow>();
    return result.results[0] ?? null;
  }

  private async attemptForUser(userId: string, challengeId: string): Promise<AttemptRow | null> {
    const result = await this.database.prepare(this.attemptQuery('where a.user_id = ? and a.challenge_id = ?'))
      .bind(userId, challengeId).all<AttemptRow>();
    return result.results[0] ?? null;
  }

  private challengeFromRow(row: AttemptRow): DailyChallenge {
    return { formatVersion: DAILY_RUN_FORMAT_VERSION, date: row.challenge_id.split('@')[0],
      id: row.challenge_id, seed: row.seed,
      ruleset: row.ruleset as DailyChallenge['ruleset'], gameVersion: row.game_version,
      startingSetup: row.starting_setup, startsAt: row.starts_at, cutoffAt: row.cutoff_at };
  }

  private async buildStatus(userId: string, challenge: DailyChallenge,
    row: AttemptRow | null, includeActive = true): Promise<DailyRunStatus> {
    const activeProgress = includeActive
      ? `or (a.completed_at is null and a.live_score is not null and a.live_furthest_round is not null)` : '';
    const standings = await this.database.prepare(`${this.attemptQuery(
      `join "user" u on u.id = a.user_id where a.challenge_id = ? and
        ((a.completed_at is not null and a.result_score is not null and a.result_furthest_round is not null)
        ${activeProgress})`)
      .replace('select a.*', 'select a.*, u.name user_name')}`).bind(challenge.id).all<AttemptRow>();
    const sorted = standings.results.sort((left, right) => {
      const leftScore = left.completed_at === null ? left.live_score! : left.result_score!;
      const rightScore = right.completed_at === null ? right.live_score! : right.result_score!;
      const score = compareExact(rightScore, leftScore);
      const leftRound = left.completed_at === null ? left.live_furthest_round! : left.result_furthest_round!;
      const rightRound = right.completed_at === null ? right.live_furthest_round! : right.result_furthest_round!;
      return score || rightRound - leftRound || left.updated_at - right.updated_at;
    });
    let previous: AttemptRow | null = null;
    let rank = 0;
    const leaderboard: DailyLeaderboardEntry[] = sorted.map((item, index) => {
      const score = item.completed_at === null ? item.live_score! : item.result_score!;
      const furthestRoundReached = item.completed_at === null
        ? item.live_furthest_round! : item.result_furthest_round!;
      const previousScore = previous && (previous.completed_at === null ? previous.live_score : previous.result_score);
      const previousRound = previous && (previous.completed_at === null
        ? previous.live_furthest_round : previous.result_furthest_round);
      if (!previous || score !== previousScore || furthestRoundReached !== previousRound) rank = index + 1;
      previous = item;
      return { attemptId: item.id, displayName: item.user_name || 'Player', score,
        furthestRoundReached, rank, isPlayer: item.user_id === userId,
        status: item.completed_at === null ? 'active' : 'completed' };
    });
    const attempt = row ? await this.toAttempt(row) : null;
    return { challenge, attempt, leaderboard, placement: leaderboard.find(item => item.isPlayer) ?? null };
  }

  private async toAttempt(row: AttemptRow): Promise<DailyAttemptRecord> {
    return { id: row.id, challengeId: row.challenge_id, seed: row.seed,
      status: row.completed_at === null ? 'active' : 'completed',
      save: row.revision > 0 ? await this.saveFromRow(row) : null,
      result: row.result_submission_id && row.result_score !== null && row.result_furthest_round !== null
        && row.completed_at !== null ? { submissionId: row.result_submission_id, score: row.result_score,
          furthestRoundReached: row.result_furthest_round, submittedAt: row.completed_at } : null };
  }

  private async saveFromRow(row: AttemptRow): Promise<DailySaveRecord> {
    if (!row.run_id || !row.object_key || !row.snapshot_hash) throw new Error('Daily save row is incomplete.');
    const object = await this.bucket.get(row.object_key);
    if (!object) throw new Error('Daily save object is missing.');
    const snapshotJson = await object.text();
    if (await sha256(snapshotJson) !== row.snapshot_hash) throw new Error('Daily save integrity check failed.');
    return { revision: row.revision, runId: row.run_id,
      snapshot: JSON.parse(snapshotJson) as DailySaveRecord['snapshot'], updatedAt: row.updated_at };
  }

  private async safeDelete(key: string): Promise<void> {
    try { await this.bucket.delete(key); } catch { /* The scheduled orphan sweep will retry. */ }
  }
}
