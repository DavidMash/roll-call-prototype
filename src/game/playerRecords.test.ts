import { describe, expect, it } from 'vitest';
import { newRun } from './engine';
import { mergePlayerRecords, playerRecordsFromSnapshot, recordsForSaveUpdate, runRecordsFromSnapshot } from './playerRecords';
import { MemoryRunRepository, type PortableRunSnapshot } from './runRepository';

async function snapshot(seed: string, score: bigint, round: number): Promise<PortableRunSnapshot> {
  const repository = new MemoryRunRepository();
  const resolution = newRun(seed);
  resolution.state.score = score;
  resolution.state.round = round;
  resolution.state.stats.roundReached = round;
  await repository.commit('normal', resolution.session, [resolution.ledgerChunk]);
  return (await repository.exportSnapshot('normal'))!;
}

describe('player records', () => {
  it('matches a full history scan across batch boundaries, rollback and replaceable session scores', async () => {
    const value = await snapshot('incremental', 30n, 3);
    const huge = '9'.repeat(220);
    const events = [
      { kind: 'hand_scored', round: 2, roundScore: { afterAward: huge, after: '5' } },
      { kind: 'round_attempt_finished', round: 8, score: '42' },
      { kind: 'score_package_removed', round: 4, roundScoreBefore: '50', roundScoreAfter: '1' },
      { kind: 'all_in', round: 5, temporaryRoundScore: '73' },
    ] as const;
    const chunks = events.map(event => ({ ...value.chunks[0], events: [event] }));
    for (let boundary = 0; boundary <= chunks.length; boundary++) {
      const base = { ...value, chunks: chunks.slice(0, boundary) };
      const prior = recordsForSaveUpdate(base).eventRecords;
      const updated = { ...value, chunks };
      expect(recordsForSaveUpdate(updated, boundary, prior).progress).toEqual(runRecordsFromSnapshot(updated));
    }
    const empty = { ...value, chunks: [] };
    expect(recordsForSaveUpdate(empty).eventRecords.highestScore).toBeNull();
  });
  it('keeps exact score and furthest round maxima independently across runs', async () => {
    const enormous = 10n ** 250n + 987654321n;
    const highScoreRun = playerRecordsFromSnapshot(await snapshot('records-score', enormous, 3));
    const farRun = playerRecordsFromSnapshot(await snapshot('records-round', 42n, 19));
    expect(mergePlayerRecords(highScoreRun, farRun)).toEqual({
      highestScore: enormous.toString(), furthestRoundReached: 19,
    });
    expect(mergePlayerRecords(farRun, highScoreRun)).toEqual({
      highestScore: enormous.toString(), furthestRoundReached: 19,
    });
  });

  it('ignores non-standard snapshots', async () => {
    const value = await snapshot('records-scenario', 999n, 12);
    value.slot = 'scenario';
    expect(playerRecordsFromSnapshot(value)).toEqual({ highestScore: null, furthestRoundReached: null });
  });

  it('counts Daily Run snapshots while preserving exact score precision', async () => {
    const exact = 10n ** 300n + 9007199254740993n;
    const value = await snapshot('records-daily', exact, 8);
    value.slot = 'daily';
    value.session.id.slot = 'daily';
    expect(playerRecordsFromSnapshot(value)).toEqual({
      highestScore: exact.toString(), furthestRoundReached: 8,
    });
  });
});
