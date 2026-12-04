export interface ScenarioCompletion {
  scenarioId: string;
  scenarioVersion: number;
  completedAt: string;
}

export interface ScenarioCompletionStore {
  read(userId: string): Promise<ScenarioCompletion[]> | ScenarioCompletion[];
  merge(userId: string, completions: readonly ScenarioCompletion[]): Promise<ScenarioCompletion[]> | ScenarioCompletion[];
}
