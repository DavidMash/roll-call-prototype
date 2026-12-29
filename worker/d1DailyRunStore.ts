import { SUSTAINED_RULESET, CARTEL_RULESET, LEGACY_RULESET, REWIND_RULESET, rulesRevision, supportedRuleset } from '../src/game/rulesRevision.ts';
import type {
  DailyAttemptRecord, DailyHistoryDay, DailyStanding, DailyLeaderboardEntry, DailyResultWrite, DailyRunStatus, DailyRunStore,
  DailySaveRecord, DailySaveWrite,
} from '../server/dailyRunStore.ts';
import {
  DailyAttemptNotFoundError, DailyAttemptOwnershipError, DailyCutoffError,
  DailyIdempotencyError, DailyResultConflictError, DailySaveConflictError, DailySnapshotMismatchError,
} from '../server/dailyRunStore.ts';
import { dailyChallengeAt, verifyDailySave, DAILY_RUN_FORMAT_VERSION, type DailyChallenge } from '../server/dailyRunVerifier.ts';
import type { D1Database, R2Bucket } from './cloudflareTypes.ts';
import { decodePortableJson } from '../src/game/portableJson.ts';
import { runRecordsFromSnapshot } from '../src/game/playerRecords.ts';
import type { PlayerRecords } from '../src/game/playerRecords.ts';
import { dailyPercentileBadgeKeys, rankDailyProgress } from '../server/achievementEvaluator.ts';
import { BADGE_CATALOG } from '../src/achievements/catalog.ts';
import { isGoogleProfileImageUrl, type PlayerAvatarSource,
  type PlayerAvatarThemeKey } from '../server/playerProfileStore.ts';

interface AttemptRow {
  id: string; challenge_id: string; seed: string; ruleset: string; game_version: string;
  starting_setup: string; starts_at: number; cutoff_at: number; user_id: string;
  revision: number; run_id: string | null; object_key: string | null; snapshot_hash: string | null;
  last_write_id: string | null; updated_at: number; result_submission_id: string | null;
  result_score: string | null; result_furthest_round: number | null; completed_at: number | null;
  live_score: string | null; live_furthest_round: number | null;
  event_records: string | null;
}

interface StandingRow {
  user_id: string; public_id: string; display_name: string; avatar_source: PlayerAvatarSource;
  avatar_theme_key: PlayerAvatarThemeKey; provider_image: string | null; provider_updated_at: number;
  score: string; furthest_round: number;
}

const profileColumns = `pp.public_id, pp.display_name, pp.avatar_source, pp.avatar_theme_key,
  u.image provider_image, u.updatedAt provider_updated_at`;

function standing(row: StandingRow, rank: number, viewer: string): DailyStanding {
  const imageAvailable = row.avatar_source === 'google' && isGoogleProfileImageUrl(row.provider_image);
  return { playerId: row.public_id, displayName: row.display_name,
    avatar: { source: row.avatar_source, themeKey: row.avatar_theme_key, imageUrl: imageAvailable
      ? `/api/players/${encodeURIComponent(row.public_id)}/avatar?v=${row.provider_updated_at}` : null },
    score: row.score, furthestRoundReached: row.furthest_round, rank, isPlayer: row.user_id === viewer };
}

async function sha256(value: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value));
  return [...new Uint8Array(digest)].map(byte => byte.toString(16).padStart(2, '0')).join('');
}

export class D1DailyRunStore implements DailyRunStore {
  constructor(private readonly database: D1Database, private readonly bucket: R2Bucket,
    private readonly commitClock: () => number = Date.now) {}

  async history(userId: string): Promise<DailyHistoryDay[]> {
    const rows = await this.database.prepare(`select f.challenge_id, f.official_rank from daily_official_finish f
      join daily_finalization d on d.challenge_id = f.challenge_id and d.status = 'complete'
      where f.user_id = ? order by f.challenge_id desc`).bind(userId)
      .all<{ challenge_id: string; official_rank: number }>();
    return rows.results.map(row => ({ challengeId: row.challenge_id, date: row.challenge_id.split('@')[0],
      rank: row.official_rank }));
  }

  async historicalStandings(userId: string, challengeId: string): Promise<DailyStanding[] | null> {
    const rows = await this.database.prepare(`select f.user_id, f.score, f.furthest_round, f.official_rank,
      ${profileColumns} from daily_official_finish f
      join daily_finalization d on d.challenge_id = f.challenge_id and d.status = 'complete'
      join player_profile pp on pp.user_id = f.user_id join "user" u on u.id = f.user_id
      where f.challenge_id = ? and exists (select 1 from daily_official_finish mine
        where mine.challenge_id = f.challenge_id and mine.user_id = ?)
      order by f.official_rank, f.user_id`).bind(challengeId, userId)
      .all<StandingRow & { official_rank: number }>();
    return rows.results.length ? rows.results.map(row => standing(row, row.official_rank, userId)) : null;
  }

  async readSave(userId: string, attemptId: string) {
    const row = await this.attemptById(attemptId);
    if (!row || row.user_id !== userId || !row.revision) return null;
    return { ...await this.saveFromRow(row), writeId: row.last_write_id ?? undefined,
      eventRecords: row.event_records ? JSON.parse(row.event_records) as PlayerRecords : undefined };
  }

  async status(userId: string, challenge: DailyChallenge, knownSave?: string): Promise<DailyRunStatus> {
    challenge = await this.ensureChallenge(challenge);
    const attempt = await this.attemptForUser(userId, challenge.id);
    return this.buildStatus(userId, challenge, attempt, knownSave);
  }

  async start(userId: string, challenge: DailyChallenge, now: number): Promise<DailyRunStatus> {
    if (now >= challenge.cutoffAt) throw new DailyCutoffError();
    challenge = await this.ensureChallenge(challenge);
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
    if (state.seed !== before.seed || input.snapshot.ruleset !== before.ruleset) throw new DailySnapshotMismatchError();
    const issued = this.challengeFromRow(before);
    if (rulesRevision(issued.ruleset) >= 19) {
      try {
        const base = before.revision ? (await this.saveFromRow(before)).snapshot : undefined;
        await verifyDailySave(issued, input.snapshot, base);
      } catch {
        throw new DailySnapshotMismatchError();
      }
    }
    const objectKey = `daily/${before.challenge_id}/${(await sha256(userId)).slice(0, 32)}/${input.writeId}-${crypto.randomUUID()}.json`;
    const object = await this.bucket.put(objectKey, input.snapshotJson, {
      httpMetadata: { contentType: 'application/json; charset=utf-8' },
      customMetadata: { snapshotHash, runId: input.runId, attemptId: input.attemptId, writeId: input.writeId },
      sha256: snapshotHash,
    });
    if (!object) throw new Error('R2 rejected the Daily Run snapshot.');
    let committed: AttemptRow | null = null;
    try {
      const update = this.database.prepare(`update daily_attempt set revision = revision + 1,
        run_id = ?, object_key = ?, snapshot_hash = ?, last_write_id = ?, updated_at = ?,
        live_score = ?, live_furthest_round = ?, event_records = ?
        where id = ? and user_id = ? and revision = ? and run_id is ? and completed_at is null
        returning *`).bind(input.runId, objectKey, snapshotHash, input.writeId, now,
          input.highestScore, input.furthestRoundReached, JSON.stringify(input.eventRecords),
          input.attemptId, userId, input.expectedRevision, input.expectedRunId);
      // Commit placement and the checkpoint pointer in one transaction. A stale writer
      // cannot publish progress because only its own successful update can install this key.
      const acceptedAt = this.commitClock();
      const placement = this.database.prepare(`insert into daily_leaderboard_progress
        (challenge_id, user_id, score, furthest_round, source_revision, accepted_at)
        select a.challenge_id, a.user_id, a.live_score, a.live_furthest_round, a.revision, ?
        from daily_attempt a join daily_challenge c on c.id = a.challenge_id
        where a.id = ? and a.object_key = ? and c.cutoff_at > ?
          and not exists (select 1 from daily_finalization f where f.challenge_id = c.id)
        on conflict(challenge_id, user_id) do update set score = excluded.score,
          furthest_round = excluded.furthest_round, source_revision = excluded.source_revision,
          accepted_at = excluded.accepted_at
        where length(excluded.score) > length(daily_leaderboard_progress.score)
          or (length(excluded.score) = length(daily_leaderboard_progress.score)
            and (excluded.score > daily_leaderboard_progress.score
              or (excluded.score = daily_leaderboard_progress.score
                and excluded.furthest_round > daily_leaderboard_progress.furthest_round)))`)
        .bind(acceptedAt, input.attemptId, objectKey, acceptedAt);
      const [result] = await this.database.batch<AttemptRow>([update, placement]);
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
    return { revision: committed.revision, runId: input.runId, snapshot: input.snapshot, updatedAt: committed.updated_at };
  }

  async submitResult(userId: string, _challenge: DailyChallenge, input: DailyResultWrite,
    now: number): Promise<DailyRunStatus> {
    const attempt = await this.attemptById(input.attemptId);
    if (!attempt) throw new DailyAttemptNotFoundError();
    if (attempt.user_id !== userId) throw new DailyAttemptOwnershipError();
    const challenge = this.challengeFromRow(attempt);
    if (attempt.result_submission_id !== null) {
      if (attempt.result_submission_id !== input.submissionId || attempt.run_id !== input.runId
        ) throw new DailyResultConflictError();
      return this.buildStatus(userId, challenge, attempt);
    }
    if (now >= attempt.cutoff_at) throw new DailyCutoffError();
    if (!attempt.run_id || attempt.run_id !== input.runId || attempt.revision < 1)
      throw new DailyResultConflictError();
    const save = await this.saveFromRow(attempt);
    const state = decodePortableJson(save.snapshot.session.state) as { phase?: unknown };
    if (state.phase !== 'lost') throw new DailyResultConflictError();
    const result = attempt.live_score !== null && attempt.live_furthest_round !== null
      ? { highestScore: attempt.live_score, furthestRoundReached: attempt.live_furthest_round }
      : runRecordsFromSnapshot(save.snapshot);
    if (result.highestScore === null || result.furthestRoundReached === null) throw new DailyResultConflictError();
    await this.database.prepare(`update daily_attempt set result_submission_id = ?,
      result_score = ?, result_furthest_round = ?, completed_at = ?, updated_at = ?
      where id = ? and user_id = ? and result_submission_id is null and run_id = ?
      returning *`).bind(input.submissionId, result.highestScore, result.furthestRoundReached, now, now,
        input.attemptId, userId, input.runId).all<AttemptRow>();
    const committed = await this.attemptById(input.attemptId);
    if (!committed || committed.result_submission_id !== input.submissionId
      || committed.result_score !== result.highestScore
      || committed.result_furthest_round !== result.furthestRoundReached) throw new DailyResultConflictError();
    return this.buildStatus(userId, challenge, committed);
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

  async finalizeClosedDailies(now: number): Promise<{ finalized: number; awarded: number; errors: number }> {
    const activation = await this.database.prepare(`select value from feature_state
      where key = 'competitive_daily_start_id'`).all<{ value: string }>();
    const startId = activation.results[0]?.value;
    if (!startId) return { finalized: 0, awarded: 0, errors: 0 };
    const challenges = await this.database.prepare(`select id from daily_challenge where cutoff_at <= ? and id >= ?
      order by cutoff_at`).bind(now, startId).all<{ id: string }>();
    let finalized = 0; let awarded = 0; let errors = 0;
    for (const challenge of challenges.results) {
      try {
        const state = await this.database.prepare(`select status, awards_completed_at from daily_finalization
          where challenge_id = ?`).bind(challenge.id).all<{ status: string; awards_completed_at: number | null }>();
        if (state.results[0]?.status !== 'complete') {
          await this.database.prepare(`insert into daily_finalization
            (challenge_id, status, eligible_count, started_at) values (?, 'staging', 0, ?)
            on conflict(challenge_id) do update set status = 'staging'`).bind(challenge.id, now).run();
          const progress = await this.database.prepare(`select user_id, score, furthest_round, accepted_at
            from daily_leaderboard_progress where challenge_id = ?`).bind(challenge.id)
            .all<{ user_id: string; score: string; furthest_round: number; accepted_at: number }>();
          const ranked = rankDailyProgress(progress.results.map(row => ({ userId: row.user_id, score: row.score,
            furthestRound: row.furthest_round, acceptedAt: row.accepted_at })));
          await this.database.prepare('delete from daily_official_finish where challenge_id = ?')
            .bind(challenge.id).run();
          for (const finish of ranked) await this.database.prepare(`insert into daily_official_finish
            (challenge_id, user_id, score, furthest_round, official_rank, eligible_count)
            values (?, ?, ?, ?, ?, ?)`).bind(challenge.id, finish.userId, finish.score,
              finish.furthestRound, finish.rank, ranked.length).run();
          const standingsHash = await sha256(JSON.stringify(ranked.map(item =>
            [item.userId, item.score, item.furthestRound, item.rank])));
          await this.database.prepare(`update daily_finalization set status = 'complete', eligible_count = ?,
            standings_hash = ?, completed_at = ? where challenge_id = ?`)
            .bind(ranked.length, standingsHash, now, challenge.id).run();
          finalized += 1;
        }
        if (state.results[0]?.awards_completed_at === null || !state.results.length) {
          awarded += await this.materializeAwards(challenge.id, now);
          await this.database.prepare(`update daily_finalization set awards_completed_at = coalesce(awards_completed_at, ?)
            where challenge_id = ? and status = 'complete'`).bind(now, challenge.id).run();
        }
      } catch (error) {
        errors += 1;
        console.error('[daily-finalizer:challenge]', challenge.id, error);
      }
    }
    return { finalized, awarded, errors };
  }

  private async materializeAwards(challengeId: string, now: number): Promise<number> {
    const rows = await this.database.prepare(`select user_id, score, furthest_round, official_rank,
      eligible_count from daily_official_finish where challenge_id = ? order by official_rank, user_id`)
      .bind(challengeId).all<{ user_id: string; score: string; furthest_round: number;
        official_rank: number; eligible_count: number }>();
    const standings = rows.results.map((row, index) => ({ userId: row.user_id, score: row.score,
      furthestRound: row.furthest_round, rank: row.official_rank, acceptedAt: index }));
    let added = 0;
    for (const finish of standings) {
      const keys = dailyPercentileBadgeKeys(finish, standings);
      if (finish.rank === 1) {
        const wins = await this.database.prepare(`select count(*) wins from daily_official_finish f
          join daily_finalization d on d.challenge_id = f.challenge_id and d.status = 'complete'
          where f.user_id = ? and f.official_rank = 1`).bind(finish.userId).all<{ wins: number }>();
        const count = wins.results[0]?.wins ?? 0;
        for (const badge of BADGE_CATALOG.filter(item => item.metric === 'dailyWins' && BigInt(count) >= item.target))
          keys.push(badge.key);
      }
      for (const key of keys) {
        const result = await this.database.prepare(`insert into earned_badge
          (user_id, badge_key, earned_at, source_kind, source_id) values (?, ?, ?, 'daily', ?)
          on conflict(user_id, badge_key) do nothing`).bind(finish.userId, key, now, challengeId).run();
        if ((result.meta.rows_written ?? 0) > 0) added += 1;
        await this.database.prepare(`insert into badge_notification (user_id, badge_key, created_at)
          select ?, ?, ? where exists (select 1 from earned_badge where user_id = ? and badge_key = ?
            and source_kind = 'daily' and source_id = ?)
          on conflict(user_id, badge_key) do nothing`).bind(finish.userId, key, now,
            finish.userId, key, challengeId).run();
      }
    }
    return added;
  }

  private async ensureChallenge(challenge: DailyChallenge): Promise<DailyChallenge> {
    // The first challenge served during rollout finishes on the old rules.
    // Persist its cutoff once so every isolate agrees after the next reset.
    await this.database.prepare(`insert into feature_state (key, value, updated_at)
      values ('balance_v2_daily_from', ?, ?) on conflict(key) do nothing`)
      .bind(String(challenge.cutoffAt), Date.now()).run();
    const activation = await this.database.prepare(`select value from feature_state
      where key = 'balance_v2_daily_from'`).all<{ value: string }>();
    if (challenge.startsAt < Number(activation.results[0].value))
      challenge = dailyChallengeAt(challenge.startsAt, LEGACY_RULESET);
    // Preserve the day already in progress at cutover. Existing rows always win.
    else if (challenge.startsAt < Date.parse('2026-12-23T07:00:00Z'))
      challenge = dailyChallengeAt(challenge.startsAt, REWIND_RULESET);
    else if (challenge.startsAt < Date.parse('2026-12-24T07:00:00Z'))
      challenge = dailyChallengeAt(challenge.startsAt, CARTEL_RULESET);
    else if (challenge.startsAt < Date.parse('2026-12-30T07:00:00Z'))
      challenge = dailyChallengeAt(challenge.startsAt, SUSTAINED_RULESET);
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
    if (!saved || !supportedRuleset(saved.ruleset) || saved.starting_setup !== challenge.startingSetup
      || saved.starts_at !== challenge.startsAt
      || saved.cutoff_at !== challenge.cutoffAt) throw new Error('Daily challenge definition mismatch.');
    return { ...challenge, ruleset: saved.ruleset, seed: saved.seed, gameVersion: saved.game_version };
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
    row: AttemptRow | null, knownSave?: string): Promise<DailyRunStatus> {
    const standings = await this.database.prepare(`select p.user_id, p.score, p.furthest_round,
      p.accepted_at, a.completed_at, ${profileColumns}
      from daily_leaderboard_progress p join daily_attempt a
        on a.challenge_id = p.challenge_id and a.user_id = p.user_id
      join player_profile pp on pp.user_id = a.user_id
      join "user" u on u.id = a.user_id
      where p.challenge_id = ?`).bind(challenge.id).all<StandingRow & { accepted_at: number; completed_at: number | null }>();
    const byUser = new Map(standings.results.map(item => [item.user_id, item]));
    const ranked = rankDailyProgress(standings.results.map(item => ({ userId: item.user_id,
      score: item.score, furthestRound: item.furthest_round, acceptedAt: item.accepted_at })));
    const leaderboard: DailyLeaderboardEntry[] = ranked.map(finish => {
      const item = byUser.get(finish.userId)!;
      return { ...standing(item, finish.rank, userId),
        status: item.completed_at === null ? 'active' : 'completed' };
    });
    const unchanged = row && row.revision > 0 && knownSave === row.id + ':' + row.revision;
    const attempt = row ? await this.toAttempt(row, !unchanged) : null;
    return { challenge, attempt, leaderboard, placement: leaderboard.find(item => item.isPlayer) ?? null,
      ...(unchanged ? { unchangedSave: knownSave } : {}) };
  }

  private async toAttempt(row: AttemptRow, includeSave: boolean): Promise<DailyAttemptRecord> {
    return { id: row.id, challengeId: row.challenge_id, seed: row.seed,
      status: row.completed_at === null ? 'active' : 'completed',
      save: includeSave && row.revision > 0 ? await this.saveFromRow(row) : null,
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
