import { describe, expect, it } from 'vitest';
import { newRun } from '../src/game/engine';
import { MemoryRunRepository, type RunSlot } from '../src/game/runRepository';
import { SCENARIOS } from '../src/game/scenarios';
import { deriveRunArchive, validateRunArchiveSnapshot } from './runExplorer';

async function snapshot(slot: RunSlot) {
  const repository = new MemoryRunRepository();
  const resolution = slot === 'scenario'
    ? newRun(`summary-${slot}`, undefined, { scenario: SCENARIOS[0] })
    : newRun(`summary-${slot}`, undefined, slot === 'tutorial' ? { runMode: 'tutorial' } : undefined);
  await repository.commit(slot, resolution.session, [resolution.ledgerChunk]);
  return (await repository.exportSnapshot(slot))!;
}

describe('unified run summaries', () => {
  it('derives and validates every archive mode', async () => {
    for (const slot of ['normal', 'tutorial', 'scenario', 'daily'] as const) {
      const value = await snapshot(slot);
      expect(() => validateRunArchiveSnapshot(value)).not.toThrow();
      expect(deriveRunArchive(value).runMode).toBe(slot);
    }
  });

  it('rejects a slot/state mismatch', async () => {
    const repository = new MemoryRunRepository();
    const normal = newRun('mismatched-scenario');
    await repository.commit('scenario', normal.session, [normal.ledgerChunk]);
    const value = (await repository.exportSnapshot('scenario'))!;
    expect(() => validateRunArchiveSnapshot(value)).toThrow('Snapshot slot does not match');
  });

  it('classifies the Scenario completion screen as completed', async () => {
    const value = await snapshot('scenario');
    const state = value.session.state as Record<string, unknown>;
    state.phase = 'scenarioComplete';
    expect(deriveRunArchive(value).status).toBe('completed');
  });
});
