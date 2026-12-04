import type { ScenarioCompletion, ScenarioCompletionStore } from '../server/scenarioCompletionStore.ts';
import type { D1Database } from './cloudflareTypes.ts';

interface CompletionRow { scenario_id: string; scenario_version: number; first_completed_at: number }

export class D1ScenarioCompletionStore implements ScenarioCompletionStore {
  constructor(private readonly database: D1Database) {}

  async read(userId: string): Promise<ScenarioCompletion[]> {
    const result = await this.database.prepare(`select scenario_id, scenario_version, first_completed_at
      from scenario_completion where user_id = ? order by scenario_id`).bind(userId).all<CompletionRow>();
    return result.results.map(row => ({ scenarioId: row.scenario_id, scenarioVersion: row.scenario_version,
      completedAt: new Date(row.first_completed_at).toISOString() }));
  }

  async merge(userId: string, completions: readonly ScenarioCompletion[]): Promise<ScenarioCompletion[]> {
    if (completions.length) {
      const updatedAt = Date.now();
      await this.database.batch(completions.map(completion => this.database.prepare(`insert into scenario_completion
        (user_id, scenario_id, scenario_version, first_completed_at, updated_at) values (?, ?, ?, ?, ?)
        on conflict(user_id, scenario_id) do update set
          scenario_version = max(scenario_completion.scenario_version, excluded.scenario_version),
          first_completed_at = min(scenario_completion.first_completed_at, excluded.first_completed_at),
          updated_at = excluded.updated_at`).bind(userId, completion.scenarioId, completion.scenarioVersion,
        Date.parse(completion.completedAt), updatedAt)));
    }
    return this.read(userId);
  }
}
