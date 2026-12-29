import { BADGES_BY_KEY } from './catalog.ts';
import type { RunHistoryV2Event } from '../game/runHistoryV2';

// Provenance only. The existing evaluator and unique ownership row decide every award.
export function originAt(runId: string, key: string, e: RunHistoryV2Event) {
  const b = BADGES_BY_KEY.get(key);
  if (
    !b ||
    !Number.isSafeInteger(e.seq) ||
    !Number.isSafeInteger(e.round) ||
    e.round < 1 ||
    (e.participant && e.participant.participantId !== 'human')
  )
    return;
  let value = 0n;
  switch (b.metric) {
    case 'chapter':
    case 'cursedBossClear':
      if (
        e.kind === 'battle_settled' &&
        e.settlement.kind === 'finalTrial' &&
        e.settlement.source.startsWith('king:') &&
        e.settlement.result.outcome === 'victory'
      )
        value = b.metric === 'chapter' ? BigInt(e.settlement.chapter) : BigInt(!!e.equippedCurse);
      break;
    case 'hand':
      if (e.kind === 'shop_transaction' && e.transaction.type === 'training')
        value = BigInt(e.transaction.toLevel);
      break;
    case 'score':
      if (e.kind === 'hand_scored') value = e.roundScore.afterAward;
      break;
    case 'bonfires':
      if (e.kind === 'round_attempt_started' && !e.nonQualifyingBattle)
        value = BigInt((e.flames ?? []).filter((f) => f.stage === 'bonfire').length);
      break;
    case 'inferno':
      if (e.kind === 'engulfment_attempted') value = BigInt(e.infernoLevelAfter);
      break;
    case 'forgedEffects':
      if (
        e.kind === 'shop_transaction' &&
        e.transaction.type === 'dice_fused' &&
        e.transaction.operation === 'forge'
      )
        value = BigInt(new Set(e.transaction.effects.map((x) => x.type)).size);
      break;
  }
  if (value >= b.target)
    return JSON.stringify(['normal', runId, e.round, e.timelineId, e.seq, e.actionId, e.kind]);
}
