import {readDiagnostics} from './runExplorer.ts';
import { createHash } from 'node:crypto';
import type Database from 'better-sqlite3';
import type { PortableRunSnapshot } from '../src/game/runRepository.ts';
import {
  deriveRunArchive, explorerEvents, type ArchivedRunMode, type PlaytestNoteRecord, type PlaytestReaction,
  NoteIdempotencyError, RunOwnershipError,
  type RunArchiveStore, type RunDetailProjection, type RunFilters, type RunSummaryProjection,
  type SavePlaytestNoteInput,
} from './runExplorer.ts';

interface SummaryRow {
  run_id: string; tester_name: string; tester_image: string | null; last_activity: number; game_version: string;
  run_mode: ArchivedRunMode;
  furthest_round_cleared: number; current_round: number; current_screen: string;
  status: 'active' | 'lost' | 'completed'; archive_object_key: string;
  note_count: number; amazing_count: number; positive_count: number; neutral_count: number;
  negative_count: number; confused_count: number; frustrated_count: number;
}
interface NoteRow {
  diagnostics: string | null;
  id: string; run_id: string; scope: 'mid_run' | 'overall'; round: number | null; screen: string | null;
  latest_action_id: number | null; body: string; reaction: PlaytestReaction | null; created_at: number;
}
const note = (row: NoteRow): PlaytestNoteRecord => ({ id: row.id, runId: row.run_id, scope: row.scope,
  round: row.round, screen: row.screen, diagnostics: readDiagnostics(row.diagnostics), latestActionId: row.latest_action_id, body: row.body,
  reaction: row.reaction, createdAt: row.created_at });

export class SqliteRunArchiveStore implements RunArchiveStore {
  constructor(private readonly database: Database.Database) {}

  syncRun(userId: string, snapshot: PortableRunSnapshot, snapshotJson: string, updatedAt: number): void {
    const derived = deriveRunArchive(snapshot);
    const hash = createHash('sha256').update(snapshotJson).digest('hex');
    this.database.transaction(() => {
      const existing = this.database.prepare('select user_id from run_summary where run_id = ?')
        .get(snapshot.runId) as { user_id: string } | undefined;
      if (existing && existing.user_id !== userId) throw new RunOwnershipError();
      const summary = this.database.prepare(`insert into run_summary
        (run_id, user_id, archive_object_key, archive_hash, game_version, run_mode, status,
         furthest_round_cleared, current_round, current_screen, latest_action_id, latest_event_seq,
         created_at, last_activity) values (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        on conflict(run_id) do update set archive_hash=excluded.archive_hash,
         game_version=excluded.game_version, run_mode=excluded.run_mode, status=excluded.status,
         furthest_round_cleared=excluded.furthest_round_cleared, current_round=excluded.current_round,
         current_screen=excluded.current_screen, latest_action_id=excluded.latest_action_id,
         latest_event_seq=excluded.latest_event_seq, last_activity=excluded.last_activity
        where run_summary.user_id=excluded.user_id
          and excluded.last_activity >= run_summary.last_activity
          and (excluded.latest_action_id > run_summary.latest_action_id
            or (excluded.latest_action_id = run_summary.latest_action_id
              and excluded.latest_event_seq >= run_summary.latest_event_seq))`).run(snapshot.runId, userId, `local:${snapshot.runId}`, hash,
          derived.gameVersion, derived.runMode, derived.status, derived.furthestRoundCleared, derived.currentRound,
          derived.currentScreen, derived.latestActionId, derived.latestEventSeq, updatedAt, updatedAt);
      if (summary.changes === 0) return;
      this.database.prepare(`insert into local_run_archive (run_id, snapshot_json) values (?, ?)
        on conflict(run_id) do update set snapshot_json=excluded.snapshot_json`).run(snapshot.runId, snapshotJson);
    }).immediate();
  }

  saveNote(userId: string, input: SavePlaytestNoteInput): PlaytestNoteRecord {
    return this.database.transaction(() => {
      const owner = this.database.prepare('select user_id, latest_action_id from run_summary where run_id = ?')
        .get(input.runId) as { user_id: string; latest_action_id:number } | undefined;
      if (owner?.user_id !== userId) throw new RunOwnershipError();
      const createdAt = Date.now();
      this.database.prepare(`insert into playtest_note
        (id, run_id, user_id, scope, round, screen, latest_action_id, body, reaction, diagnostics, created_at)
        values (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?) on conflict(id) do nothing`).run(input.id, input.runId,
          userId, input.scope, input.round, input.screen, input.latestActionId, input.body, input.reaction,
          input.diagnostics ? JSON.stringify({...input.diagnostics, archived:owner.latest_action_id}) : null, createdAt);
      const saved = this.database.prepare(`select id, run_id, scope, round, screen, latest_action_id,
        body, reaction, diagnostics, created_at from playtest_note where id = ?`).get(input.id) as NoteRow | undefined;
      const current = saved ? note(saved) : null;
      if (!current || current.runId !== input.runId || current.scope !== input.scope || current.round !== input.round
        || current.screen !== input.screen || current.latestActionId !== input.latestActionId
        || current.body !== input.body || current.reaction !== input.reaction) throw new NoteIdempotencyError();
      return current;
    }).immediate();
  }

  listRuns(filters: RunFilters): RunSummaryProjection[] {
    const clauses: string[] = [];
    const bindings: unknown[] = [];
    if (filters.gameVersion) { clauses.push('rs.game_version = ?'); bindings.push(filters.gameVersion); }
    if (filters.runMode) { clauses.push('rs.run_mode = ?'); bindings.push(filters.runMode); }
    if (filters.reaction) { clauses.push('exists (select 1 from playtest_note pn where pn.run_id=rs.run_id and pn.reaction=?)'); bindings.push(filters.reaction); }
    if (filters.hasNotes) clauses.push('exists (select 1 from playtest_note pn where pn.run_id=rs.run_id)');
    const rows = this.database.prepare(`select rs.run_id, u.name tester_name, u.image tester_image, rs.last_activity,
      rs.game_version, rs.run_mode, rs.furthest_round_cleared, rs.current_round, rs.current_screen, rs.status,
      rs.archive_object_key, count(pn.id) note_count,
      coalesce(sum(pn.reaction='amazing'), 0) amazing_count,
      coalesce(sum(pn.reaction='positive'), 0) positive_count,
      coalesce(sum(pn.reaction='neutral'), 0) neutral_count,
      coalesce(sum(pn.reaction='negative'), 0) negative_count,
      coalesce(sum(pn.reaction='confused'), 0) confused_count,
      coalesce(sum(pn.reaction='frustrated'), 0) frustrated_count
      from run_summary rs join "user" u on u.id=rs.user_id
      left join playtest_note pn on pn.run_id=rs.run_id
      ${clauses.length ? `where ${clauses.join(' and ')}` : ''}
      group by rs.run_id order by rs.last_activity desc limit 500`)
      .all(...bindings) as SummaryRow[];
    return rows.map(row => this.projectSummary(row));
  }

  getRun(runId: string): RunDetailProjection | null {
    const row = this.database.prepare(`select rs.run_id, u.name tester_name, u.image tester_image, rs.last_activity,
      rs.game_version, rs.run_mode, rs.furthest_round_cleared, rs.current_round, rs.current_screen, rs.status,
      rs.archive_object_key, count(pn.id) note_count,
      coalesce(sum(pn.reaction='amazing'), 0) amazing_count,
      coalesce(sum(pn.reaction='positive'), 0) positive_count,
      coalesce(sum(pn.reaction='neutral'), 0) neutral_count,
      coalesce(sum(pn.reaction='negative'), 0) negative_count,
      coalesce(sum(pn.reaction='confused'), 0) confused_count,
      coalesce(sum(pn.reaction='frustrated'), 0) frustrated_count
      from run_summary rs join "user" u on u.id=rs.user_id
      left join playtest_note pn on pn.run_id=rs.run_id where rs.run_id=? group by rs.run_id`)
      .get(runId) as SummaryRow | undefined;
    if (!row) return null;
    const archive = this.database.prepare('select snapshot_json from local_run_archive where run_id=?')
      .get(runId) as { snapshot_json: string } | undefined;
    if (!archive) throw new Error('Local run archive is missing.');
    return { summary: this.projectSummary(row), notes: this.notes(runId),
      events: explorerEvents(JSON.parse(archive.snapshot_json) as PortableRunSnapshot) };
  }

  private notes(runId: string): PlaytestNoteRecord[] {
    return (this.database.prepare(`select id, run_id, scope, round, screen, latest_action_id,
      body, reaction, diagnostics, created_at from playtest_note where run_id=? order by created_at, id`)
      .all(runId) as NoteRow[]).map(note);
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
