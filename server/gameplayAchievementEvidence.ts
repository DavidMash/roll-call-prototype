import { decodePortableJson } from '../src/game/portableJson.ts';
import type { PortableRunSnapshot } from '../src/game/runRepository.ts';
import { isCursedEffect, isSpecialDieType } from '../src/game/specialDice.ts';
import type { PlayerAchievementFacts } from './playerProfileStore.ts';

const object = (value: unknown): Record<string, unknown> | null => value !== null && typeof value === 'object'
  && !Array.isArray(value) ? value as Record<string, unknown> : null;
const values = (value: unknown): number[] => object(value) ? Object.values(object(value)!)
  .filter((item): item is number => Number.isFinite(item)) : [];
const cursedEffects = (dice: unknown): boolean => Array.isArray(dice) && dice.some(value => {
  const die = object(value); if (!die || die.owner !== 'player' || !Array.isArray(die.effects)) return false;
  return die.effects.some(value => { const effect = object(value); return effect && isSpecialDieType(effect.type)
    && isCursedEffect(effect.type); });
});

export function gameplayAchievementEvidence(snapshot: PortableRunSnapshot): {
  facts: Partial<PlayerAchievementFacts>; forgedEffectCount: number; cursedBossClear: boolean;
} {
  if (snapshot.slot !== 'normal' && snapshot.slot !== 'daily')
    return { facts: {}, forgedEffectCount: 0, cursedBossClear: false };
  const state = object(decodePortableJson(snapshot.session.state));
  const decoded = snapshot.chunks.flatMap(chunk => chunk.events.filter(value => {
    const event = object(value);
    return event?.finalHandLevels !== undefined || event?.kind === 'round_attempt_started' || event?.kind === 'battle_settled'
      || event?.kind === 'round_attempt_finished' || event?.kind === 'engulfment_attempted' || event?.kind === 'shop_transaction';
  }).map(decodePortableJson));
  const history = Array.isArray(state?.historyV2) ? state.historyV2 : [];
  const events = [...decoded, ...history].map(object).filter((item): item is Record<string, unknown> => !!item);
  let highestChapterCleared = 0;
  let highestHandLevel = Math.max(0, ...values(state?.handLevels));
  let maxSimultaneousBonfires = Array.isArray(state?.flameSlots)
    ? state.flameSlots.filter(value => object(value)?.stage === 'bonfire').length : 0;
  let highestInferno = Number.isFinite(state?.engulfmentLevel) ? Number(state?.engulfmentLevel) : 0;
  let forgedEffectCount = 0; let cursedBossClear = false;
  const cursedAttempts = new Set<string>();
  const attemptKey = (event: Record<string, unknown>) => `${event.timelineId ?? ''}:${event.round ?? ''}:${event.attempt ?? ''}`;
  for (const event of events) {
    highestHandLevel = Math.max(highestHandLevel, ...values(event.finalHandLevels));
    if (event.kind === 'battle_settled') {
      const receipt = object(event.settlement);
      const round = Number(receipt?.round);
      if (receipt?.kind === 'finalTrial' && object(receipt.result)?.outcome === 'victory'
          && Number.isSafeInteger(round) && round > 0 && round % 6 === 0) {
        highestChapterCleared = Math.max(highestChapterCleared, round / 6);
        cursedBossClear ||= event.equippedCurse === true;
      }
    }
    if (event.kind === 'round_attempt_started') {
      const owner = object(event.participant)?.participantId;
      if (event.nonQualifyingBattle || (owner && owner !== 'human')) continue;
      if (cursedEffects(event.dice)) cursedAttempts.add(attemptKey(event));
      else cursedAttempts.delete(attemptKey(event));
      if (Array.isArray(event.flames)) maxSimultaneousBonfires = Math.max(maxSimultaneousBonfires,
        event.flames.filter(value => object(value)?.stage === 'bonfire').length);
    }
    if (event.kind === 'round_attempt_finished' && event.outcome === 'cleared' && !event.nonQualifyingBattle
        && !event.treasury && Number.isSafeInteger(event.round) && Number(event.round) > 0
        && Number(event.round) % 6 === 0 && (event.guardian === true || !!event.kingdom || !!event.boss)) {
      // Historical conquests have only the final Round and its Boss, without Guardian metadata.
      const chapter = Number(event.round) / 6;
      highestChapterCleared = Math.max(highestChapterCleared, chapter);
      if (cursedAttempts.has(attemptKey(event))) cursedBossClear = true;
    }
    if (event.kind === 'engulfment_attempted') highestInferno = Math.max(highestInferno,
      Number(event.infernoLevelBefore ?? 0), Number(event.infernoLevelAfter ?? 0));
    const transaction = object(event.transaction);
    if (event.kind === 'shop_transaction' && transaction?.type === 'training')
      highestHandLevel = Math.max(highestHandLevel, Number(transaction.toLevel ?? 0));
    if (event.kind === 'shop_transaction' && transaction?.type === 'dice_fused'
      && transaction.operation === 'forge' && Array.isArray(transaction.effects)) {
      forgedEffectCount = Math.max(forgedEffectCount, new Set(transaction.effects.map(value => object(value)?.type)
        .filter((value): value is string => typeof value === 'string')).size);
    }
  }
  return { facts: { highestChapterCleared, highestHandLevel, maxSimultaneousBonfires, highestInferno },
    forgedEffectCount, cursedBossClear };
}

import {originAt} from '../src/achievements/conquestOrigin.ts'
import type {RunHistoryV2Event} from '../src/game/runHistoryV2.ts'

// Called only for newly inserted badges. Legacy awards and incomplete evidence remain unattributed.
export function awardSource(snapshot:PortableRunSnapshot,key:string){
 try{
 if(snapshot.slot!=='normal'||![30,31,32,33,34].includes(object(decodePortableJson(snapshot.session.state))?.rulesRevision as number)||
 !object(decodePortableJson(snapshot.session.coverage))?.complete)return null
 for(const chunk of snapshot.chunks)for(const raw of chunk.events){
 const event=object(raw)
 if(!event||!['battle_settled','shop_transaction','hand_scored','round_attempt_started','engulfment_attempted'].includes(String(event.kind)))continue
 const source=originAt(snapshot.runId,key,decodePortableJson(raw) as RunHistoryV2Event)
 if(source)return source
 }
 }catch{ /* Missing attribution must never block a save. */ }
 return null
}
