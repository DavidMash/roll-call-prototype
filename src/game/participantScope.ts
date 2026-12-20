import type { Board, DieId, GameEvent, HandId } from './types';

export type ParticipantId = 'human' | 'opponent';
export interface ParticipantScope {
  readonly encounterId: string;
  readonly participantId: ParticipantId;
}
export interface ParticipantBoardScope extends ParticipantScope {
  readonly referenceGoal?: bigint;
  readonly additional?: boolean;
  readonly quicken?: number;
  readonly availableHands: readonly HandId[];
}
export interface ParticipantDieRef extends ParticipantScope {
  readonly dieId: DieId;
}

export function sameParticipant(a: ParticipantScope | undefined, b: ParticipantScope | undefined): boolean {
  return a?.participantId === b?.participantId && a?.encounterId === b?.encounterId;
}

/** Unscoped boards use the ordinary human Round policy and established random addresses. */
export function reachedRoundGoal(board: Pick<Board, 'participant' | 'score' | 'target'>): boolean {
  return !board.participant && board.score >= board.target;
}

export function eventForDieSurface(event: GameEvent | null | undefined, participant?: ParticipantScope) {
  return sameParticipant(event?.participant ?? event?.board?.participant, participant) ? event : undefined;
}
