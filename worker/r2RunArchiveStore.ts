import {readDiagnostics} from '../server/runExplorer.ts';
import type { PortableRunSnapshot } from '../src/game/runRepository.ts';
import {
  deriveRunArchive, explorerEvents, type ArchivedRunMode, type PlaytestNoteRecord, type PlaytestReaction,
  NoteIdempotencyError, RunOwnershipError,
  type RunArchiveStore, type RunDetailProjection, type RunFilters, type RunSummaryProjection,
  type SavePlaytestNoteInput,
} from '../server/runExplorer.ts';
import type { D1Database, R2Bucket } from './cloudflareTypes.ts';

interface SummaryRow {
  run_id: string; tester_name: string; tester_image: string | null; last_activity: number; game_version: string;
  run_mode: ArchivedRunMode;
  furthest_round_cleared: number; current_round: number; current_screen: string; status: 'active' | 'lost' | 'completed';
  archive_object_key: string; archive_hash: string;
  note_count: number; amazing_count: number; positive_count: number; neutral_count: number;
  negative_count: number; confused_count: number; frustrated_count: number;
}
interface NoteRow {
  diagnostics: string | null;
  id: string; run_id: string; scope: 'mid_run' | 'overall'; round: number | null; screen: string | null;
  latest_action_id: number | null; body: string; reaction: PlaytestReaction | null; created_at: number;
}

async function sha256(value: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value));
  return [...new Uint8Array(digest)].map(byte => byte.toString(16).padStart(2, '0')).join('');
}

const note = (row: NoteRow): PlaytestNoteRecord => ({
  id: row.id, runId: row.run_id, scope: row.scope, round: row.round, screen: row.screen, diagnostics: readDiagnostics(row.diagnostics),
  latestActionId: row.latest_action_id, body: row.body, reaction: row.reaction, createdAt: row.created_at,
});

export class R2RunArchiveStore implements RunArchiveStore {
  constructor(private readonly database: D1Database, private readonly bucket: R2Bucket) {}

  async syncRun(userId: string, snapshot: PortableRunSnapshot, snapshotJson: string, updatedAt: number): Promise<void> {
    const derived = deriveRunArchive(snapshot);
    const userKey = (await sha256(userId)).slice(0, 32);
    const runKey = (await sha256(snapshot.runId)).slice(0, 32);
    const archiveHash = await sha256(snapshotJson);
    const existing = await this.database.prepare(`select user_id, archive_object_key from run_summary
      where run_id = ?`).bind(snapshot.runId).all<{ user_id: string; archive_object_key: string }>();
    if (existing.results[0] && existing.results[0].user_id !== userId) throw new RunOwnershipError();
    const objectKey = `run-archives/${userKey}/${runKey}/${archiveHash.slice(0, 16)}-${crypto.randomUUID()}.json`;
    const stored = await this.bucket.put(objectKey, snapshotJson, {
      httpMetadata: { contentType: 'application/json; charset=utf-8' },
      customMetadata: { archiveHash, runId: snapshot.runId }, sha256: archiveHash,
    });
    if (!stored) throw new Error('R2 rejected the run archive write.');
    const committed = await this.database.prepare(`insert into run_summary
      (run_id, user_id, archive_object_key, archive_hash, game_version, run_mode, status,
       furthest_round_cleared, current_round, current_screen, latest_action_id, latest_event_seq,
       created_at, last_activity)
      values (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      on conflict(run_id) do update set
       archive_object_key = excluded.archive_object_key, archive_hash = excluded.archive_hash,
       game_version = excluded.game_version, run_mode = excluded.run_mode, status = excluded.status,
       furthest_round_cleared = excluded.furthest_round_cleared, current_round = excluded.current_round,
       current_screen = excluded.current_screen, latest_action_id = excluded.latest_action_id,
       latest_event_seq = excluded.latest_event_seq, last_activity = excluded.last_activity
      where run_summary.user_id = excluded.user_id
        and excluded.last_activity >= run_summary.last_activity
        and (excluded.latest_action_id > run_summary.latest_action_id
          or (excluded.latest_action_id = run_summary.latest_action_id
            and excluded.latest_event_seq >= run_summary.latest_event_seq))
      returning archive_object_key`)
      .bind(snapshot.runId, userId, objectKey, archiveHash, derived.gameVersion, derived.runMode, derived.status,
        derived.furthestRoundCleared, derived.currentRound, derived.currentScreen,
        derived.latestActionId, derived.latestEventSeq, updatedAt, updatedAt).all<{ archive_object_key: string }>();
    if (!committed.results[0]) {
      await this.bucket.delete(objectKey).catch(() => undefined);
      const current = await this.database.prepare('select user_id from run_summary where run_id = ?')
        .bind(snapshot.runId).all<{ user_id: string }>();
      if (current.results[0]?.user_id === userId) return;
      throw new RunOwnershipError();
    }
    const previousKey = existing.results[0]?.archive_object_key;
    if (previousKey && previousKey !== objectKey) await this.bucket.delete(previousKey).catch(() => undefined);
  }

  async saveNote(userId: string, input: SavePlaytestNoteInput): Promise<PlaytestNoteRecord> {
    const owner = await this.database.prepare('select user_id, latest_action_id from run_summary where run_id = ?')
      .bind(input.runId).all<{ user_id: string; latest_action_id:number }>();
    if (owner.results[0]?.user_id !== userId) throw new RunOwnershipError();
    const createdAt = Date.now();
    await this.database.prepare(`insert into playtest_note
      (id, run_id, user_id, scope, round, screen, latest_action_id, body, reaction, diagnostics, created_at)
      values (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?) on conflict(id) do nothing`)
      .bind(input.id, input.runId, userId, input.scope, input.round, input.screen,
        input.latestActionId, input.body, input.reaction,
          input.diagnostics ? JSON.stringify({...input.diagnostics, archived:owner.results[0].latest_action_id}) : null, createdAt).run();
    const saved = await this.database.prepare(`select id, run_id, scope, round, screen, latest_action_id,
      body, reaction, diagnostics, created_at from playtest_note where id = ?`).bind(input.id).all<NoteRow>();
    const current = saved.results[0] ? note(saved.results[0]) : null;
    if (!current || current.runId !== input.runId || current.scope !== input.scope || current.round !== input.round
      || current.screen !== input.screen || current.latestActionId !== input.latestActionId
      || current.body !== input.body || current.reaction !== input.reaction) throw new NoteIdempotencyError();
    return current;
  }

  async listRuns(filters: RunFilters): Promise<RunSummaryProjection[]> {
    const clauses: string[] = [];
    const bindings: unknown[] = [];
    if (filters.gameVersion) { clauses.push('rs.game_version = ?'); bindings.push(filters.gameVersion); }
    if (filters.runMode) { clauses.push('rs.run_mode = ?'); bindings.push(filters.runMode); }
    if (filters.reaction) {
      clauses.push('exists (select 1 from playtest_note pn where pn.run_id = rs.run_id and pn.reaction = ?)');
      bindings.push(filters.reaction);
    }
    if (filters.hasNotes) clauses.push('exists (select 1 from playtest_note pn where pn.run_id = rs.run_id)');
    const result = await this.database.prepare(`select rs.run_id, u.name tester_name, u.image tester_image, rs.last_activity,
      rs.game_version, rs.run_mode, rs.furthest_round_cleared, rs.current_round, rs.current_screen, rs.status,
      rs.archive_object_key, rs.archive_hash, count(pn.id) note_count,
      coalesce(sum(pn.reaction = 'amazing'), 0) amazing_count,
      coalesce(sum(pn.reaction = 'positive'), 0) positive_count,
      coalesce(sum(pn.reaction = 'neutral'), 0) neutral_count,
      coalesce(sum(pn.reaction = 'negative'), 0) negative_count,
      coalesce(sum(pn.reaction = 'confused'), 0) confused_count,
      coalesce(sum(pn.reaction = 'frustrated'), 0) frustrated_count
      from run_summary rs join "user" u on u.id = rs.user_id
      left join playtest_note pn on pn.run_id = rs.run_id
      ${clauses.length ? `where ${clauses.join(' and ')}` : ''}
      group by rs.run_id order by rs.last_activity desc limit 500`)
      .bind(...bindings).all<SummaryRow>();
    return result.results.map(row => this.projectSummary(row));
  }

  async getRun(runId: string): Promise<RunDetailProjection | null> {
    const rows = await this.database.prepare(`select rs.run_id, u.name tester_name, u.image tester_image, rs.last_activity,
      rs.game_version, rs.run_mode, rs.furthest_round_cleared, rs.current_round, rs.current_screen, rs.status,
      rs.archive_object_key, rs.archive_hash, count(pn.id) note_count,
      coalesce(sum(pn.reaction = 'amazing'), 0) amazing_count,
      coalesce(sum(pn.reaction = 'positive'), 0) positive_count,
      coalesce(sum(pn.reaction = 'neutral'), 0) neutral_count,
      coalesce(sum(pn.reaction = 'negative'), 0) negative_count,
      coalesce(sum(pn.reaction = 'confused'), 0) confused_count,
      coalesce(sum(pn.reaction = 'frustrated'), 0) frustrated_count
      from run_summary rs join "user" u on u.id = rs.user_id
      left join playtest_note pn on pn.run_id = rs.run_id where rs.run_id = ? group by rs.run_id`)
      .bind(runId).all<SummaryRow>();
    const row = rows.results[0];
    if (!row) return null;
    const [summary, notes, archive] = await Promise.all([
      this.projectSummary(row), this.notes(runId), this.bucket.get(row.archive_object_key),
    ]);
    if (!archive) throw new Error('Run archive object is missing.');
    const archiveJson = await archive.text();
    if (await sha256(archiveJson) !== row.archive_hash) throw new Error('Run archive failed its integrity check.');
    const snapshot = JSON.parse(archiveJson) as PortableRunSnapshot;
    return { summary, notes, events: explorerEvents(snapshot) };
  }

  /** Removes abandoned immutable candidates without touching any referenced archive. */
  async cleanupOrphans(minimumAgeMs = 24 * 60 * 60_000): Promise<number> {
    const referenced = await this.database.prepare('select archive_object_key from run_summary')
      .all<{ archive_object_key: string }>();
    const keys = new Set(referenced.results.map(row => row.archive_object_key));
    const cutoff = Date.now() - minimumAgeMs;
    let cursor: string | undefined;
    let deleted = 0;
    do {
      const page = await this.bucket.list({ prefix: 'run-archives/', ...(cursor ? { cursor } : {}), limit: 1_000 });
      const stale = page.objects.filter(object => !keys.has(object.key) && object.uploaded.getTime() <= cutoff)
        .map(object => object.key);
      if (stale.length) { await this.bucket.delete(stale); deleted += stale.length; }
      cursor = page.truncated ? page.cursor : undefined;
    } while (cursor);
    return deleted;
  }

  private async notes(runId: string): Promise<PlaytestNoteRecord[]> {
    const rows = await this.database.prepare(`select id, run_id, scope, round, screen, latest_action_id,
      body, reaction, diagnostics, created_at from playtest_note where run_id = ? order by created_at, id`)
      .bind(runId).all<NoteRow>();
    return rows.results.map(note);
  }

  private projectSummary(row: SummaryRow): RunSummaryProjection {
    const reactions = { amazing: row.amazing_count, positive: row.positive_count,
      neutral: row.neutral_count, negative: row.negative_count, confused: row.confused_count,
      frustrated: row.frustrated_count };
    return { runId: row.run_id, testerName: row.tester_name, testerImage: row.tester_image,
      lastActivity: row.last_activity, runMode: row.run_mode,
      gameVersion: row.game_version, furthestRoundCleared: row.furthest_round_cleared,
      currentRound: row.current_round, currentScreen: row.current_screen, status: row.status,
      noteCount: row.note_count, reactions };
  }
}
