import { describe, expect, it } from 'vitest';
import { encodePortableJson } from '../src/game/portableJson';
import type { PortableRunSnapshot } from '../src/game/runRepository';
import { gameplayAchievementEvidence } from './gameplayAchievementEvidence';

describe('gameplay achievement evidence', () => {
  it('requires explicit clear/build evidence and counts distinct forged effect types', () => {
    const events = [
      { kind: 'round_attempt_started', timelineId: 1, round: 6, attempt: 1, flames: Array(5).fill({ stage: 'bonfire' }),
        dice: [{ owner: 'player', effects: [{ type: 'hollow', level: 8 }] }] },
      { kind: 'round_attempt_finished', timelineId: 1, round: 6, attempt: 1, outcome: 'cleared', boss: 'caller' },
      { kind: 'shop_transaction', transaction: { type: 'training', toLevel: 50 } },
      { kind: 'shop_transaction', transaction: { type: 'dice_fused', operation: 'forge',
        effects: ['basic', 'hollow', 'magnetic', 'wild', 'golden', 'heavy', 'heavy'].map(type => ({ type })) } },
      { kind: 'engulfment_attempted', infernoLevelBefore: 4, infernoLevelAfter: 5 },
    ];
    const snapshot = { slot: 'normal', runId: 'run', committedActionId: 1,
      session: { state: encodePortableJson({ runMode: 'normal', handLevels: { ones: 25 }, flameSlots: [],
        engulfmentLevel: 0, historyV2: events }) }, chunks: [] } as unknown as PortableRunSnapshot;
    const evidence = gameplayAchievementEvidence(snapshot);
    expect(evidence.facts).toEqual({ highestChapterCleared: 1, highestHandLevel: 50,
      maxSimultaneousBonfires: 5, highestInferno: 5 });
    expect(evidence.forgedEffectCount).toBe(6);
    expect(evidence.cursedBossClear).toBe(true);
  });
});
