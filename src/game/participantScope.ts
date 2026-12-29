import type { Board, DieId, GameEvent, HandId } from './types';

export type ParticipantId = 'human' | 'opponent';
// ParticipantId remains the two-seat wire vocabulary for revision 17 duels.
export type MemberId = ParticipantId | 'ally';
export type TeamId = 'home' | 'away';
export const membership = {
  human: { team: 'home', control: 'human' },
  ally: { team: 'home', control: 'npc' },
  opponent: { team: 'away', control: 'npc' },
} as const satisfies Record<MemberId, { team: TeamId; control: 'human' | 'npc' }>;
export interface ParticipantScope {
  readonly encounterId: string;
  readonly attempt?: string;
  readonly participantId: MemberId;
}
export interface HexerAccount {
  available: number;
  stolen: number;
  refund: number;
  charges: {sequence:number; dieId:number; fromHuman:number; reserve:number}[];
}
export function greedyFunding(request:number, available:number, reserve:number, stolen:number) {
  const fromHuman=Math.max(0, Math.min(request, available, 5-stolen));
  return {fromHuman, reserve:Math.min(request-fromHuman,reserve)};
}

// Ephemeral lab data. Never supplied by scheduled encounters.
export interface ReviewPower { numerator: bigint; denominator: bigint; exact: string; color: string }
export interface ParticipantBoardScope extends ParticipantScope {
  reviewPower?: ReviewPower;
  hexer?: HexerAccount;
  readonly referenceGoal?: bigint;
  readonly additional?: boolean;
  readonly quicken?: number;
  /** Reconstructed at human turn start. The opposing score is fixed during a Play chain. */
  readonly pressure?: { target: bigint; recoveryFloor?: bigint; exhausted: boolean };
  readonly availableHands: readonly HandId[];
}
export interface ParticipantDieRef extends ParticipantScope {
  readonly dieId: DieId;
}

export function sameParticipant(a: ParticipantScope | undefined, b: ParticipantScope | undefined): boolean {
  return a?.participantId === b?.participantId && a?.encounterId === b?.encounterId && a?.attempt === b?.attempt;
}

/** Unscoped boards use the ordinary human Round policy and established random addresses. */
export function reachedRoundGoal(board: Pick<Board, 'participant' | 'score' | 'target'>): boolean {
  return !board.participant && board.score >= board.target;
}

export function eventForDieSurface(event: GameEvent | null | undefined, participant?: ParticipantScope) {
  return sameParticipant(event?.participant ?? event?.board?.participant, participant) ? event : undefined;
}
