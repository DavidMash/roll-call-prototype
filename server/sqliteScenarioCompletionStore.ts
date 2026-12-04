import type Database from 'better-sqlite3';
import type { ScenarioCompletion, ScenarioCompletionStore } from './scenarioCompletionStore.ts';

interface CompletionRow { scenario_id: string; scenario_version: number; first_completed_at: number }

export class SqliteScenarioCompletionStore implements ScenarioCompletionStore {
  constructor(private readonly database: Database.Database) {}

  read(userId: string): ScenarioCompletion[] {
    const rows = this.database.prepare(`select scenario_id, scenario_version, first_completed_at
      from scenario_completion where user_id = ? order by scenario_id`).all(userId) as CompletionRow[];
    return rows.map(row => ({ scenarioId: row.scenario_id, scenarioVersion: row.scenario_version,
      completedAt: new Date(row.first_completed_at).toISOString() }));
  }

  merge(userId: string, completions: readonly ScenarioCompletion[]): ScenarioCompletion[] {
    this.database.transaction(() => {
      const statement = this.database.prepare(`insert into scenario_completion
        (user_id, scenario_id, scenario_version, first_completed_at, updated_at) values (?, ?, ?, ?, ?)
        on conflict(user_id, scenario_id) do update set
          scenario_version = max(scenario_completion.scenario_version, excluded.scenario_version),
          first_completed_at = min(scenario_completion.first_completed_at, excluded.first_completed_at),
          updated_at = excluded.updated_at`);
      const updatedAt = Date.now();
      for (const completion of completions) statement.run(userId, completion.scenarioId,
        completion.scenarioVersion, Date.parse(completion.completedAt), updatedAt);
    }).immediate();
    return this.read(userId);
  }
}
