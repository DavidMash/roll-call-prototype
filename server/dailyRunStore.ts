import type { PortableRunSnapshot } from '../src/game/runRepository.ts';
import type { DailyChallenge } from './dailyRunVerifier.ts';
import type { PlayerAvatar } from './playerProfileStore.ts';
import type { PlayerRecords } from '../src/game/playerRecords.ts';

export interface DailySaveRecord {
  incremental?: boolean;
  revision: number;
  runId: string;
  snapshot: PortableRunSnapshot;
  updatedAt: number;
}

export interface DailyResultRecord {
  submissionId: string;
  score: string;
  furthestRoundReached: number;
  submittedAt: number;
}

export interface DailyAttemptRecord {
  id: string;
  challengeId: string;
  seed: string;
  status: 'active' | 'completed';
  save: DailySaveRecord | null;
  result: DailyResultRecord | null;
}

export interface DailyLeaderboardEntry {
  playerId: string;
  displayName: string;
  avatar: PlayerAvatar;
  score: string;
  furthestRoundReached: number;
  rank: number;
  isPlayer: boolean;
  status: 'active' | 'completed';
}

export interface DailyRunStatus {
  unchangedSave?: string;
  challenge: DailyChallenge;
  attempt: DailyAttemptRecord | null;
  leaderboard: DailyLeaderboardEntry[];
  placement: DailyLeaderboardEntry | null;
}

export interface DailySaveWrite {
  attemptId: string;
  expectedRevision: number;
  expectedRunId: string | null;
  runId: string;
  writeId: string;
  snapshot: PortableRunSnapshot;
  snapshotJson: string;
  highestScore: string;
  furthestRoundReached: number;
  eventRecords: PlayerRecords;
}

export interface DailyResultWrite {
  attemptId: string;
  submissionId: string;
  runId: string;
}

export class DailyAttemptNotFoundError extends Error {}
export class DailyAttemptOwnershipError extends Error {}
export class DailyCutoffError extends Error {}
export class DailySaveConflictError extends Error {
  constructor(readonly current: DailySaveRecord | null) { super('daily_save_conflict'); }
}
export class DailyIdempotencyError extends Error {}
export class DailySnapshotMismatchError extends Error {}
export class DailyResultConflictError extends Error {}

export interface DailyRunStore {
  readSave(userId: string, attemptId: string): Promise<(DailySaveRecord & { eventRecords?: PlayerRecords; writeId?: string }) | null>;
  status(userId: string, challenge: DailyChallenge, knownSave?: string): Promise<DailyRunStatus>;
  start(userId: string, challenge: DailyChallenge, now: number): Promise<DailyRunStatus>;
  writeSave(userId: string, challenge: DailyChallenge, input: DailySaveWrite,
    now: number): Promise<DailySaveRecord>;
  submitResult(userId: string, challenge: DailyChallenge, input: DailyResultWrite,
    now: number): Promise<DailyRunStatus>;
}
