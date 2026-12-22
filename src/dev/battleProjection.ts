import { recoveryNeeded, scorePosition } from '../game/battle';
import type { ParticipantId } from '../game/participantScope';

export function battleProjection(
  side: ParticipantId,
  human: bigint,
  opponent: bigint,
  zone: bigint,
  contribution: bigint,
) {
  if (contribution === 0n) return null;
  const ours = side === 'human';
  const afterHuman = human + (ours ? contribution : 0n);
  const afterOpponent = opponent + (ours ? 0n : contribution);
  const difference = afterHuman - afterOpponent;
  const lead = ours ? difference : -difference;
  return {
    side,
    contribution,
    difference,
    position: scorePosition(afterHuman, afterOpponent, zone),
    remaining: recoveryNeeded(lead, zone),
    threatens: lead >= zone,
  };
}
