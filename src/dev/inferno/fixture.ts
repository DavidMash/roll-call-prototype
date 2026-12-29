import { freezeInfernoMeter,prepareInfernoMeterPresentation } from '../../game/infernoMeter';
import { dispatch, newRun, availableShopStages } from '../../game/engine';
import { Resolver } from '../../game/effects';
import { placeFlameInstance } from '../../game/flames';
import { createCollectibleDie } from '../../game/dice';
import { ensureChapterPlan } from '../../game/chapters';
import { emptyQuestJournal, createChapterQuest, liveQuestRegistry } from '../../game/quests';
import { grantItem } from '../../game/items';
import { INFERNO_TIER_POWER_THRESHOLDS } from '../../game/engulfment';
import type { Action, GameState } from '../../game/types';
import type { RunHistoryV2Event } from '../../game/runHistoryV2';

export function appendFlameHand(state: GameState, round: number, instanceId: number, factor: number, extra?:number): void {
  const finalXMult = extra === undefined ? factor : factor * factor;
  const awarded = BigInt(Math.round(100 * finalXMult));
  state.historyV2.push({
    kind: 'hand_scored', seq: state.nextHistorySeq++, round, attempt: 1,
    actionId: state.nextActionId++, timelineId: state.historyV2TimelineId,
    scorePackageId: `meter:${round}`, rootPlayId: `meter:${round}`, parentPlayId: null,
    hand: 'ones', level: 1, playSource: 'manual', selectedDice: [0], scoringDice: [],
    scoreOccurrences: [{ id: `meter:${round}:score`, rootId: `meter:${round}:score`, dieId: 0,
      cause: 'play_selection', originallySelected: true, playerSelected: true, additional: false, suppressedEffects: [] }],
    consumed: true,
    score: { infernoMultiplier: 1n, finalPips: 100, handMult: 1, finalMult: 1, finalXMult,
      bossFactor: 1, raw: awarded.toString(), awarded, rounding: { mode: 'nearest_integer', delta: '0' } },
    roundScore: { before: 0n, afterAward: awarded, after: awarded }, pipsContributions: [], resolvedDicePips: [],
    multContributions: [], xMultContributions: [{ sourceId: 'ultimate', origin: 'bonfire', factor,
      sourceInstanceId: instanceId }, ...(extra === undefined ? [] : [{sourceId:'sixPack',origin:'ember',factor,sourceInstanceId:extra}])], sideEffects: [],
  } as unknown as RunHistoryV2Event);
}

export function appendClear(state: GameState, round: number): void {
  state.historyV2.push({ kind: 'round_attempt_finished', seq: state.nextHistorySeq++, round, attempt: 1,
    actionId: state.nextActionId++, timelineId: state.historyV2TimelineId, outcome: 'cleared',
    score: 2_000n, target: 1n, boss: null, livesBefore: 3, livesAfter: 3 } as RunHistoryV2Event);
}


export const infernoScenes=['first','unused','return','campRail','rail','noGold','developed','cooldown','weak','tier1','tier2','tier3','tier4','tier5','tier6','partialRewards','rewardPlacement','die','multiple','full','poor','bonfire','finalCamp','collector','rewind','late'] as const;
export function infernoFixture(scene:string='first', seed = 'inferno-visit-'+scene) {
  const state=newRun(seed,undefined,scene==='rewind'?{rulesRevision:17}:undefined).state;
  const chapter=scene==='first'?1:scene==='late'?12:scene==='return'?3:2;
  state.round=chapter*6;
  ensureChapterPlan(state,chapter);
  const tier=scene.startsWith('tier')?Number(scene.slice(4)):1;
  const power=scene==='unused'||scene==='return'?1:scene==='weak'?2:scene==='multiple'?4:INFERNO_TIER_POWER_THRESHOLDS[tier-1]+0.01;
  const flame=scene==='first'?null:placeFlameInstance(state,'ultimate',30);
  const extra=scene==='multiple'?placeFlameInstance(state,'sixPack',20):null;
  if(scene==='full') for(const type of ['sixPack','fetch','fatCat','vineyard'] as const) placeFlameInstance(state,type,0);
  if(scene==='die' || scene==='finalCamp' || scene==='collector'){
    state.quests ??= emptyQuestJournal();
    const quest = scene==='collector' ? createChapterQuest(state,chapter,'collector',liveQuestRegistry(state.rulesRevision)) : undefined;
    if(quest) { state.quests.opportunities.push(chapter); quest.stage='active'; }
    const die=createCollectibleDie(state.diceInventory.nextDieId++,quest?.collection?.type ?? 'doubleTime',25);
    state.diceInventory.instances[die.id]=die;state.diceInventory.storage[0]=die.id;
  }
  if(scene==='rewind') grantItem(state,'timeMachine');
  for(let round=state.round-5;round<=state.round;round++){
    if(flame) appendFlameHand(state,round,flame.instanceId,power,extra?.instanceId);
    if(round!==state.round)appendClear(state,round);
  }
  const resolver=new Resolver(state);
  resolver.startRound();
  if(state.boss?.type==='warden' && state.boss.startingDieId === null)resolver.unlockWardenDie(state.dice.find(d=>d.owner==='player')!.id);
  state.score=state.target;resolver.evaluate();resolver.continueRoundSummary();
  state.gold=scene==='poor'?0:150;
  if(state.shop){
    state.shop.stage=scene==='finalCamp' ? 'shop' : availableShopStages(state).at(-1)!;
    state.shop.exitUnlocked=true;
  }
  return state;
}
export function atInferno(scene:string) {
  return dispatch(infernoFixture(scene),{type:'NEXT_CHAPTER'}).state;
}

export function openInfernoFixture(scene: string) {
  if (scene==='return') {
    const s=atInferno(scene);
    s.historyV2.push({kind:'chapter_inferno',step:'evaluated',chapter:2,power:2,
      seq:s.nextHistorySeq++,round:12,actionId:s.nextActionId,timelineId:s.historyV2TimelineId,attempt:1});
    s.infernoMeter.lastPresentedFlamePower=2;
    return s;
  }
  if (scene==='cooldown') {
    const s=atInferno('weak');
    s.infernoMeter=freezeInfernoMeter(s.infernoMeter);
    s.infernoMeter=prepareInfernoMeterPresentation(s.infernoMeter,{round:s.round,actualFlamePower:2,
      maximumPotential:2,evaluation:null,cooldownRounds:1});
    delete s.infernoVisit;
    s.phase='infernoMeter';
    return s;
  }
  if (scene==='campRail') {
    const s=infernoFixture('first');
    placeFlameInstance(s,'thirdRail',0);
    s.shop!.stage='flames';
    s.gold=95;
    return s;
  }
  if (['rail','noGold','developed'].includes(scene)) {
    const start=atInferno(scene==='developed'?'unused':'first');
    start.gold=scene==='noGold'?0:95;
    let gift=dispatch(start,{infernoActionId:start.nextActionId,type:'ADVANCE_INFERNO_VISIT',chapter:start.infernoVisit!.chapter,stage:'intro'}).state;
    if (gift.phase==='infernoMeter') gift=dispatch(gift,{infernoActionId:gift.nextActionId,type:'CONTINUE_INFERNO_METER'}).state;
    const offer=gift.flameSelection!.offers[0];
    if (scene==='developed') return gift;
    offer.flame='thirdRail';
    return dispatch(gift,{infernoActionId:gift.nextActionId,type:'CHOOSE_FLAME',offerId:offer.id}).state;
  }
  if (['collector', 'finalCamp', 'rewind'].includes(scene)) return infernoFixture(scene);
  if (scene !== 'partialRewards' && scene !== 'rewardPlacement') return atInferno(scene);

  let state = atInferno('tier6');
  function act(action: Action) {
    const result = dispatch(state, { ...action, infernoActionId: state.nextActionId });
    if (result.error) throw new Error(result.error);
    state = result.state;
  }
  if (scene === 'rewardPlacement') {
    for (let i = 0; i < state.diceInventory.storage.length; i++) {
      const die = createCollectibleDie(state.diceInventory.nextDieId++);
      state.diceInventory.instances[die.id] = die;
      state.diceInventory.storage[i] = die.id;
    }
  }
  act({ type: 'ADVANCE_INFERNO_VISIT', chapter: 2, stage: 'intro' });
  act({ type: 'CONTINUE_INFERNO_METER' });
  act({ type: 'ENGULF_NOW' });
  act({ type: 'CONTINUE_INFERNO_EVALUATION' });
  const offers = state.infernoRewards.pending!.offers;
  act({ type: 'CHOOSE_INFERNO_REWARD', offerId: offers[0] });
  if (scene === 'rewardPlacement') act({ type: 'CHOOSE_INFERNO_REWARD', offerId: 'dieMagicMirror' });
  return state;
}
