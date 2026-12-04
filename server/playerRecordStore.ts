import type { PortableRunSnapshot } from '../src/game/runRepository.ts';
import {
  emptyPlayerRecords, mergePlayerRecords, normalizeExactScore, playerRecordsFromSnapshot, type PlayerRecords,
} from '../src/game/playerRecords.ts';

export type { PlayerRecords } from '../src/game/playerRecords.ts';

export interface PlayerRecordStore {
  read(userId: string): PlayerRecords | Promise<PlayerRecords>;
  merge(userId: string, records: PlayerRecords): PlayerRecords | Promise<PlayerRecords>;
  mergeSnapshot(userId: string, snapshot: PortableRunSnapshot): PlayerRecords | Promise<PlayerRecords>;
}

export function parsePlayerRecords(value: unknown): PlayerRecords {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('invalid_request');
  const candidate = value as Partial<PlayerRecords>;
  const highestScore = candidate.highestScore === null ? null : normalizeExactScore(candidate.highestScore);
  const furthest = candidate.furthestRoundReached;
  if ((candidate.highestScore !== null && highestScore === null)
    || !(furthest === null || (Number.isSafeInteger(furthest) && furthest! >= 1))) throw new Error('invalid_request');
  return { highestScore, furthestRoundReached: furthest as number | null };
}

export function recordsFromSnapshots(snapshots: readonly PortableRunSnapshot[]): PlayerRecords {
  return snapshots.reduce((records, snapshot) => mergePlayerRecords(records, playerRecordsFromSnapshot(snapshot)),
    emptyPlayerRecords());
}
