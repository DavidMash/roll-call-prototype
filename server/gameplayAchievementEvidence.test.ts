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

function evidence(...historyV2: unknown[]) {
  return gameplayAchievementEvidence({slot: 'normal', session: {state: encodePortableJson({historyV2})},
    chunks: []} as unknown as PortableRunSnapshot);
}
it.each([1,5,15,30])('requires a conquest for Chapter %i', chapter => {
  const base = {kind:'round_attempt_finished', outcome:'cleared', round:chapter*6, boss:'pendulum'};
  expect(evidence({...base, round:base.round-5, boss:null}, {...base, round:base.round-3, treasury:'bank'},
    {...base, outcome:'bust'}, {...base, nonQualifyingBattle:true}).facts.highestChapterCleared).toBe(0);
  expect(evidence({...base, guardian:true}).facts.highestChapterCleared).toBe(chapter);
});
it('matches the equipped Curse to the successful attempt, including Dice hidden by a Trial', () => {
  const start = {kind:'round_attempt_started', round:6, attempt:1, timelineId:1,
    dice:[{owner:'player',effects:[{type:'hollow'}]}]};
  const finish = {...start,kind:'round_attempt_finished',outcome:'cleared',boss:'warden'};
  expect(evidence(start,{...finish,attempt:2},{...finish,timelineId:2}).cursedBossClear).toBe(false);
  const receipt = {kind:'battle_settled',equippedCurse:true,settlement:{round:6,kind:'finalTrial',result:{outcome:'victory'}}};
  expect(evidence(receipt).cursedBossClear).toBe(true);
  expect(evidence({...receipt,settlement:{...receipt.settlement,result:{outcome:'defeat'}}}).cursedBossClear).toBe(false);
});
