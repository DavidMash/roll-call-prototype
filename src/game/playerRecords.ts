import { decodePortableJson } from './portableJson';
import type { PortableRunSnapshot } from './runRepository';
import type { GameState } from './types';

export interface PlayerRecords {
  highestScore: string | null;
  furthestRoundReached: number | null;
}

export const emptyPlayerRecords = (): PlayerRecords => ({ highestScore: null, furthestRoundReached: null });

export function normalizeExactScore(value: unknown): string | null {
  if (typeof value === 'bigint' && value >= 0n) return value.toString();
  if (typeof value !== 'string' || !/^(?:0|[1-9]\d*)$/.test(value)) return null;
  return value;
}

export function higherExactScore(left: string | null, right: string | null): string | null {
  if (left === null) return right;
  if (right === null) return left;
  if (left.length !== right.length) return left.length > right.length ? left : right;
  return left >= right ? left : right;
}

export function mergePlayerRecords(left: PlayerRecords, right: PlayerRecords): PlayerRecords {
  return {
    highestScore: higherExactScore(left.highestScore, right.highestScore),
    furthestRoundReached: left.furthestRoundReached === null ? right.furthestRoundReached
      : right.furthestRoundReached === null ? left.furthestRoundReached
        : Math.max(left.furthestRoundReached, right.furthestRoundReached),
  };
}

const record = (value: unknown): Record<string, unknown> | null =>
  value !== null && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : null;

function scoreFrom(value: unknown, current: string | null): string | null {
  return higherExactScore(current, normalizeExactScore(value));
}

/** Derives the two player-facing maxima from standard-rules state and its committed events. */
export function playerRecordsFromCommittedState(stateValue: GameState | Record<string, unknown>,
  events: readonly unknown[]): PlayerRecords {
  const state = record(stateValue);
  if (!state || state.runMode !== 'normal') return emptyPlayerRecords();
  let highestScore: string | null = null;
  let furthestRoundReached: number | null = null;
  if (Number.isSafeInteger(state.round) && (state.round as number) >= 1)
    furthestRoundReached = state.round as number;
  highestScore = scoreFrom(state.score, highestScore);
  const stats = record(state.stats);
  if (stats) {
    if (Number.isSafeInteger(stats.roundReached) && (stats.roundReached as number) >= 1)
      furthestRoundReached = Math.max(furthestRoundReached ?? 1, stats.roundReached as number);
    if (Array.isArray(stats.rounds)) for (const item of stats.rounds) {
      const round = record(item);
      if (round) highestScore = scoreFrom(round.finalScore, highestScore);
    }
  }
  for (const value of events) {
    const event = record(value);
    if (!event) continue;
    if (Number.isSafeInteger(event.round) && (event.round as number) >= 1)
      furthestRoundReached = Math.max(furthestRoundReached ?? 1, event.round as number);
    if (event.kind === 'hand_scored') {
      const roundScore = record(event.roundScore);
      highestScore = scoreFrom(roundScore?.after, highestScore);
      highestScore = scoreFrom(roundScore?.afterAward, highestScore);
    } else if (event.kind === 'round_attempt_finished') highestScore = scoreFrom(event.score, highestScore);
    else if (event.kind === 'score_package_removed') {
      highestScore = scoreFrom(event.roundScoreBefore, highestScore);
      highestScore = scoreFrom(event.roundScoreAfter, highestScore);
    } else if (event.kind === 'double_or_nothing') highestScore = scoreFrom(event.roundScore, highestScore);
    else if (event.kind === 'all_in') highestScore = scoreFrom(event.temporaryRoundScore, highestScore);
  }
  return { highestScore, furthestRoundReached };
}

/** Derives the two player-facing maxima from an eligible committed run snapshot. */
export function playerRecordsFromSnapshot(snapshot: PortableRunSnapshot): PlayerRecords {
  if (snapshot.slot !== 'normal' && snapshot.slot !== 'daily') return emptyPlayerRecords();
  return runRecordsFromSnapshot(snapshot);
}

/** Derives the exact score and furthest round from any normal-rules run bundle. */
export function runRecordsFromSnapshot(snapshot: PortableRunSnapshot): PlayerRecords {
  const state = record(decodePortableJson(snapshot.session.state));
  if (!state) return emptyPlayerRecords();
  const events = snapshot.chunks.flatMap(chunk => chunk.events.map(decodePortableJson));
  return playerRecordsFromCommittedState(state, events);
}

// Only event maxima are reusable. Score and round in the replaceable session
// may go down after a rollback or a conflict resolved in favor of this device.
export function recordsForSaveUpdate(snapshot: PortableRunSnapshot, firstChunk = 0, prior = emptyPlayerRecords()) {
  const state = decodePortableJson(snapshot.session.state) as Record<string, unknown>;
  if (state?.runMode !== 'normal') return { progress: emptyPlayerRecords(), eventRecords: emptyPlayerRecords() };
  let eventRecords = prior;
  for (let index = firstChunk; index < snapshot.chunks.length; index++) {
    const events = snapshot.chunks[index].events.map(decodePortableJson);
    eventRecords = mergePlayerRecords(eventRecords, playerRecordsFromCommittedState({ runMode: 'normal' }, events));
  }
  const progress = mergePlayerRecords(eventRecords, playerRecordsFromCommittedState(state, []));
  return { progress, eventRecords };
}
