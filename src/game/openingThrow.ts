import { sameParticipant, type ParticipantScope } from './participantScope';
import { playbackBoard } from './playback';
import type { Board, GameEvent, GameState, Rank } from './types';

export const OPENING_THROW_DURATION_MS = 600;
export const OPENING_THROW_STAGGER_MS = 60;
export const OPENING_THROW_READY_TIMEOUT_MS = 1_500;

export interface OpeningThrowPresentation {
  participant?: ParticipantScope;
  key: string;
  eventId: number;
  dieIds: number[];
  durationMs: number;
  staggerMs: number;
  readyTimeoutMs: number;
}

export type OpeningThrowPhase = 'queued' | 'launch' | 'flying';

export interface DieOpeningThrowPresentation {
  participant?: ParticipantScope;
  key: string;
  targetFace: Rank;
  phase: OpeningThrowPhase;
}

export class OpeningThrowPlaybackGate {
  private readonly consumed: Set<string>;
  private activeKey: string | null = null;

  constructor(consumed: Set<string> = new Set<string>()) {
    this.consumed = consumed;
  }

  canPresent(key: string): boolean {
    return !this.consumed.has(key) || this.activeKey === key;
  }

  begin(key: string): boolean {
    if (this.consumed.has(key) && this.activeKey !== key) return false;
    if (this.activeKey && this.activeKey !== key) return false;
    this.consumed.add(key);
    this.activeKey = key;
    return true;
  }

  finish(key: string): void {
    this.consumed.add(key);
    if (this.activeKey === key) this.activeKey = null;
  }
}

/** Shared for the lifetime of this document so a hook remount cannot replay a landed throw. */
export const consumedOpeningThrowKeys = new Set<string>();

export type RoundOpeningRollEvent = GameEvent & {
  type: 'DICE_REROLL_STARTED';
  rollReason: 'initial_round' | 'warden_opening';
};

export function isRoundOpeningRoll(event: GameEvent | null | undefined): event is RoundOpeningRollEvent {
  return event?.type === 'DICE_REROLL_STARTED'
    && (event.rollReason === 'initial_round' || event.rollReason === 'warden_opening');
}

export function openingThrowIdentity(runId: string, state: Pick<GameState,
  'historyV2TimelineId' | 'round' | 'roundAttemptNumber'>, event: GameEvent): string {
  const owner = event.participant;
  const prefix = owner ? JSON.stringify([runId, owner.encounterId, owner.participantId]) : runId;
  return `${prefix}:${state.historyV2TimelineId}:${state.round}:${state.roundAttemptNumber}:${event.id}`;
}

export function createOpeningThrowPresentation(runId: string, state: Pick<GameState,
  'historyV2TimelineId' | 'round' | 'roundAttemptNumber'>, event: GameEvent): OpeningThrowPresentation {
  return {
    ...(event.participant && {participant:event.participant}),
    key: openingThrowIdentity(runId, state, event),
    eventId: event.id,
    dieIds: [...(event.dieIds ?? [])],
    durationMs: OPENING_THROW_DURATION_MS,
    staggerMs: OPENING_THROW_STAGGER_MS,
    readyTimeoutMs: OPENING_THROW_READY_TIMEOUT_MS,
  };
}

/** Projects only the completed physical faces for a skipped opening throw. */
export function settledOpeningRollBoard(events: GameEvent[], index: number, fallback: Board): Board {
  const current = events[index];
  if (!isRoundOpeningRoll(current)) return playbackBoard(events, index, fallback);
  const pending = new Set(current.dieIds ?? []);
  const settledValues = new Map<number, Rank>();
  for (let cursor = index + 1; cursor < events.length && pending.size; cursor++) {
    const candidate = events[cursor];
    if (!sameParticipant(candidate.participant, current.participant)) continue;
    if (candidate.type === 'DICE_REROLL_STARTED') break;
    if (candidate.type !== 'DIE_ROLLED') continue;
    for (const dieId of candidate.dieIds ?? []) {
      if (!pending.has(dieId)) continue;
      const settled = candidate.board.dice.find(die => die.id === dieId);
      if (settled) settledValues.set(dieId, settled.value);
      pending.delete(dieId);
    }
  }
  if (pending.size) return playbackBoard(events, index, fallback);
  return {
    ...current.board,
    dice: current.board.dice.map(die => settledValues.has(die.id)
      ? { ...die, value: settledValues.get(die.id)! }
      : die),
  };
}
