import { overkillTemper } from './overkill';
import { greedyFunding } from './participantScope';
import { retaliation } from './retaliation';
import {firstGift,prepareServices,progressive,services} from './campProgress';
import { adjustedFavor, favorValue } from './relationships';
import {openingStop} from './encounterRoutes';
import { battleHandScore } from './battleUpgrades';
import { advanceProgression } from './npcProgression';
import {assistance,demonstrate,learn,lessonChange} from './teaching';
import { livesAfterLoss } from './config';
import { reachedRoundGoal } from './participantScope';
import { appreciateBlackMarket, exceedsContrabandScoreBudget, beginBootlegCopies, clearBootlegCopy, clearBootlegCopies } from './contraband';
import { effectiveEffects, permanentEffectOf } from './specialDice';
import {captureChapter, rewindChapter} from './chapterRewind';
import { chapterGreeting } from './infernoDialogue';
import { emptyQuestJournal } from './quests';
import { stockMerchant, rememberShelf, merchantPrice, merchantRefreshPrice, type MerchantDecision } from './merchant';
import { archiveTargets, bankGold, mintTarget, potHand } from './treasuryPot';
import { beginTreasury, recordMintRoll, recordTreasuryHand, STEP, TREASURY_GOLD, TREASURY_TEMPER, treasuryAt, TREASURIES, treasuryStatus } from './treasuries';
import { KINGDOMS, trialAt } from './kingdoms';
import { bossRewardForEncounter, bossTemperForEncounter, doubleTimeScores, CONFIG, HEXER_CONFIG, interestForGoldAtCap, interestStart, roundReward } from './config';
import { activeFace, availableRanks, createCollectibleDie, faceOutcomeIdentity, lowestAvailableRank,
  reconcileDieRankPool, rollPhysicalDie, sameOutcomeIdentity, scoringPips, wholeDieEffectSuppressed } from './dice';
import {
  captureHandStart, currentFlameInstanceId, eligibleFlameIds, flameBaseMultiplier, flameByType, flameInstances, flameSlotOf, FLAMES, handXMultContributions,
  allHandsOnDeckChargeGain, countScoringDiceEnhancementComponents, fluxCapacitorChargeMultiplier, HAND_FAMILY_FLAME_IDS, HAND_FAMILY_FLAMES, HOT_STREAK_SEQUENCE,
  initialHandFamilyFlameStages, jumpStartChargeGain, momentumChargeGain, normalizeFlameInstanceRuntime, ownedFlameIds, recalculateMaxCharge,
  potentialEnergyChargeGain, removeFlameInstance,
  sixPackMultiplierAfterLeftHands, sixPackStartingMultiplier, thirdRailChargeGain,
  burnItDownChargeGain, dareDevilMultiplier, FLAME_SCALING, greaseTheEngineFeedProjection,
  hotPotatoClockChargeGain, lightningStrikeChargeGain, allInMultiplier, doubleOrNothingMultiplier, hotStreakMultiplier,
  doubleOrNothingEligibleHands, PROGRESSIVE_FLAME_SEQUENCES, progressiveSequenceMultiplier, type ProgressiveSequenceFlame,
  briberyFactor, briberyXMultPerGold, BRIBERY_ROUND_GOLD_CAP,
  powerSurgeChargeMultiplier,
  isChargeFlame,
} from './flames';
import { availableHandIds, availableRightHandIds, availableLeftHandIds, benchWarmerHand, encounterHandIds, freePlayRankScoringDefinition, handIsStructurallyImpossible, handOptions, hasPlayableHand, HANDS, rightHand, planQualification, ultimateHands, leftHand } from './hands';
import { addressedRng, probabilityCheck, randomIndex, RUN_RANDOM_RULESET, serializeRandomAddress,
  type RandomAddressPart } from './rng';
import { diceRarityLabel, OFFER_RARITY_WEIGHTS, rarityFirstSelection, rarityLabel } from './rarity';
import { createDiceOffers, firstPurchaseSlot, setSlotValue } from './diceEconomy';
import { numericPips, decimalPips, applyHandContribution, applyXMult, createHandAccumulator, finalizeHandScore, resolvedDiePipsContributions, type HandScoreContribution, type ScoringParticipant } from './scoring';
import { boardSnapshot } from './telemetry';
import { activeEncounterDice, miniBossAt, CALLER_HAND_POOL, cleanupTemporaryBossFaces, createBossRuntime, currentlyPlayableManualHands, handIsPhysicallyAttainable,
  isBigBossRound, requiredEncounterDieIds, scorecardCycleRelevantHands, unavailableEncounterHands,
  wouldCompleteScorecardCycle } from './bosses';
import { scheduledGoal } from './goals';
import { encounterNode, flameNodeAfter, postBossShopNodeAfter, shopNodeBefore, specialOfferNodeAfter, timeTravelDestinationRound } from './progression';
import { formatExactDecimal, formatExactScore, formatPlayerNumber } from './copy';
import { firstRoundOfChapter, chapterEncounterRounds, chapterNumberForRound, chapterPosition, ensureChapterPlan } from './chapters';
import { chapterRoundForRound } from './chapters';
import { RUN_HISTORY_V2_RULESET, RUN_HISTORY_V2_SCHEMA_VERSION } from './runHistoryV2';
import { ROLL_CALL_GAME_VERSION } from './gameVersion';
import {
  qualifiesForEngulfment, createInfernoEvaluation,
  evaluateEngulfmentOffering,
  engulfmentAssetKey,
  infernoEvidenceRoundId,
  maximumPossibleEngulfmentReadiness,
  ownedEngulfmentAssets,
} from './engulfment';
import { freezeInfernoMeter, prepareInfernoMeterPresentation } from './infernoMeter';
import { appendCriticalDiagnostic, appendDebugTrace } from './debugTrace';
import { captureRollbackState, restoreRollbackState } from './rollback';
import {
  captureBustPersistentSpecialOfferState, eligibleSpecialOfferTypes, fireKeeperInvestment, restoreSpecialOfferEffectsAfterBust,
  rollItemSpecialOfferFamily, SPECIAL_OFFERS, specialOfferDescription, specialOfferName, specialOfferRarity,
  usableManualRerolls,
} from './specialOffers';
import { generateItemRewardChoices, miniBossItemReward, remainingItemSelections, validateRewardRequest } from './itemRewards';
import { createTrainingSession } from './training';
import { forgeRevealEligible } from './forge';
import {
  acquireItem, acquireItemsIntoEmptySlots, itemSaleError, itemSellingEnabled, itemSellValue, activateItemInstance, activeItems, cherryBombScore, clonePlacement,
  whistleHands, consumeItemInCheckpoint, eligibleItemTypes, generateItemType, generateItemTypeWithDiagnostics, hexerLureRounds, increaseItemCapacity, infernoLureFactor,
  fullActiveInventoryReason, itemAcquisitionPossible, itemById, ITEMS, PLAYBOOK_LEVELS, littleInfernoFactor, removeItem, replaceableHeldItems,
  rewinderRestorableUses,
} from './items';
import {
  commitSpecialOfferAcceptance, commitSpecialOfferPresentation, migrateLegacyOfferIdentities, planSpecialOfferRepetition, specialOfferIdentity,
} from './specialOfferRepetition';
import type { ChargeFlame, HandStartSnapshot } from './flames';
import type { CollectibleDie, DiceSlotRef, DieEffectInstance, EventRecord, Face, Flame, FlameInstanceId, GameEvent, GameState, GoldSource, GoldSpendSource, HandId, HandPlaySource, HandScoreAccumulator, InfernoRewardOfferId, ItemInstance, ItemRewardRequest, ItemTarget, ItemType, LightningStrikePrediction, MagicRerollChoice, RandomSource, Rank, ResolvedDiePips, RunNode, ScorePackage, ScoreSource, SpecialDieType, SpecialOffer, TemperSource, TemperSpendSource } from './types';
import type {
  FlameOrigin, HandSideEffect, HistoryDieState, MultContribution, PipsContribution,
  RollBatchEvent, RollEffect, RollReason, RunHistoryV2Event, RunHistoryV2EventInput, XMultContribution,
} from './runHistoryV2';
import { Decimal, exactRatioNumber, roundPositiveScoreHalf, stringifyExactJson, type ExactScore } from './scoreMath';
import { createPlayIntent, createRollBatchIntent, createRollIntent } from './resolution';
import { activeDieLabel, collectibleDieById, orderDieIdsByEncounter, rosterDice, rosterSlotOf, syncActiveDiceProjection } from './inventory';
import type { PlayIntent, QualificationPlan, RollBatchIntent, RollContext, RollIntent, RollResolution, ScoreOccurrence } from './resolution';
import { createDieEffect, effectMaximumLevel, effectOf, effectRuntime, hasEffect, initialDieRoundRuntime,
  rewindableCapacity, isBrittleBroken, isCollectibleCursed, isCursedEffect, normalizeDieRoundRuntime,
  requireEffect, resetDieRoundState, runtimeFor, SPECIAL_DICE } from './specialDice';
import {
  applyStructuralInfernoReward, createCuratedRewardDie, CURATED_DIE_BUILDS, generateInfernoRewardSelection,
  INFERNO_HAND_BY_OFFER, INFERNO_REWARD_OFFERS, infernoOffer, placeCuratedRewardDie, isBattlePower, infernoRewardEligible,
} from './infernoRewards';
import { availableCargoSlots } from './caravan';
import { breakFragileCargo, cargoInventory, heavyRestraints } from './cargo';
import { hasLegalManualReroll, resolveManualRerollCost } from './manualRerolls';
import { eligibleFetchTargets, fetchTargetIsEligible, type FetchRetargetReason } from './fetchTarget';
import { isQuestIssuer } from './characters';
import { activateHexer, commitChapterHexer, processHexerRound } from './hexer';

import { changeFavor, policy } from './cartel';
import { patrolStop, debtStop } from './patrol';
import { assistCollectorShop, collectedLevels, collectionQuote } from './collector';
import { activeHunt, heldPelts, placePrey, trackPrey } from './hunter';
import { reservePresenters, commitQuestSettlement, currentQuest, failQuestObjective, liveQuestRegistry, observeQuest, selectChapterCharacter, createChapterQuest, questActionError, questComplete,
  type Quest, type QuestAction, type QuestEvent, type QuestRegistry } from './quests';

type RollTrigger = { dieId: number; face: Face; kind: 'jumpingBean'; rerollEventId: string; selectedNumber: Rank };
type CurtainCallContext = { dieId: number; multiplier: number; manualRerollEventId: string };
type V2HandDraft = {
  parentSeq?: number;
  hand: HandId;
  level: number;
  playSource: HandPlaySource;
  selectedDice: number[];
  consumed: boolean;
  roundScoreBefore: ExactScore;
  pipsContributions: PipsContribution[];
  resolvedDicePips: ResolvedDiePips[];
  multContributions: MultContribution[];
  xMultContributions: XMultContribution[];
  sideEffects: HandSideEffect[];
};
type V2RollDraft = { effects: RollEffect[] };
type HandResolution = {
  intent: PlayIntent;
  qualification: QualificationPlan;
  selectedParticipants: ScoringParticipant[];
  scoringParticipants: ScoringParticipant[];
  scoreOccurrences: ScoreOccurrence[];
  resolvedDicePips: ResolvedDiePips[];
  accumulator: HandScoreAccumulator;
  wouldConsumeHand: boolean;
  consumesHand: boolean;
};

export interface ResolverOptions {
  questRegistry?: QuestRegistry;
  /** Test-only parity switch; gameplay and playback instrumentation must remain identical when V2 is disabled. */
  disableHistoryV2?: boolean;
  /** Test-only legacy path used to prove optimized playback snapshots are equivalent. */
  disableSnapshotReuse?: boolean;
  /** Test-only shadow check that compares every reused snapshot with a fresh legacy snapshot. */
  verifySnapshotReuse?: boolean;
}
const NORMAL_SHOP_SPEND = new Set<GoldSpendSource>([
  'dicePurchase', 'diceOfferReroll', 'handTraining', 'lifeRestore', 'diceRemoval',
]);
export function selectFlameRewardTypes(pool: readonly Flame[], rng: RandomSource): Flame[] {
  // Freeze the original offer buckets independently of revision 23 scoring curves.
  const low = pool.filter(id => flameBaseMultiplier(id) <= 5);
  const high = pool.filter(id => flameBaseMultiplier(id) >= 5);
  const viableLow = low.filter(lowId => high.some(highId => highId !== lowId));
  if (!viableLow.length) return rarityFirstSelection(pool, 3, id => FLAMES[id].rarity, OFFER_RARITY_WEIGHTS.flame, rng);

  const rarityCompatibleLow = viableLow.filter(lowId => high.some(highId => highId !== lowId
    && (FLAMES[lowId].rarity !== 'rare' || FLAMES[highId].rarity !== 'rare')));
  const selectedLow = rarityFirstSelection(rarityCompatibleLow.length ? rarityCompatibleLow : viableLow,
    1, id => FLAMES[id].rarity, OFFER_RARITY_WEIGHTS.flame, rng)[0]!;
  const distinctHigh = high.filter(id => id !== selectedLow);
  const rarityCompatibleHigh = distinctHigh.filter(id => FLAMES[selectedLow].rarity !== 'rare' || FLAMES[id].rarity !== 'rare');
  const viableHigh = rarityCompatibleHigh.length ? rarityCompatibleHigh : distinctHigh;
  const selectedHigh = rarityFirstSelection(viableHigh, 1, id => FLAMES[id].rarity, OFFER_RARITY_WEIGHTS.flame, rng)[0]!;
  const selected = [selectedLow, selectedHigh];
  const rareSelected = selected.some(id => FLAMES[id].rarity === 'rare');
  const remaining = pool.filter(id => !selected.includes(id) && (!rareSelected || FLAMES[id].rarity !== 'rare'));
  selected.push(...rarityFirstSelection(remaining, 1, id => FLAMES[id].rarity, OFFER_RARITY_WEIGHTS.flame, rng));

  for (let index = selected.length - 1; index > 0; index--) {
    const swapIndex = randomIndex(rng, index + 1);
    [selected[index], selected[swapIndex]] = [selected[swapIndex], selected[index]];
  }
  return selected;
}

// Rules resolve synchronously into immutable snapshots. Playback speed only changes how React reads them.
export class Resolver {
  /** Opposing score stays fixed throughout one committed competitive command. */
  opposingScore?: bigint;
  // Published to the opposing accumulator only with the accepted participant transaction.
  tributeDelta=0n;
  private transferTribute(amount:bigint) {
    this.tributeDelta+=amount;
    if(this.opposingScore!==undefined)this.opposingScore+=amount;
    const pressure=this.state.participant?.pressure;
    if(pressure){
      pressure.target+=amount;
      if(pressure.recoveryFloor!==undefined) pressure.recoveryFloor+=amount;
    }
  }
  settleDecree(){
    const boss=this.state.boss;
    if(boss?.type!=='caller'||!boss.penaltyDue||this.state.scoreWagers.pendingDoubleOrNothing)return;
    delete boss.penaltyDue;
    const before=this.state.score;
    if(before<(this.state.participant?.pressure?.target??this.state.target)){
      const after=roundPositiveScoreHalf(before);
      this.addScore(after-before,'boss',`The Royal Decree · ${before} → ${after}`,[]);
    }
    this.issueCallerCall(boss.calledHand);
  }
  readonly events: GameEvent[] = [];
  readonly snapshotCounts = { constructed: 0, reused: 0 };
  rngStateAfterResolution: number | null = null;
  private queue: RollTrigger[] = [];
  private handAccumulator: HandScoreAccumulator | null = null;
  private v2Hand: V2HandDraft | null = null;
  private v2Roll: V2RollDraft | null = null;
  private v2ManualSpend: import('./runHistoryV2').RollBatchEvent['spend'] = null;
  private v2ParentSeq: number | undefined;
  private lastV2RollSeq: number | undefined;
  private v2LastCharge: number;
  private curtainCallContext: CurtainCallContext | null = null;
  private activeScorePackage: ScorePackage | null = null;
  private playStack: string[] = [];
  private resolutionEventCount = 0;
  constructor(readonly state: GameState, readonly rng?: RandomSource, readonly options: ResolverOptions = {}) {
    state.historyV2 ??= [];
    state.historyV2TimelineId = Math.max(0, Math.floor(state.historyV2TimelineId ?? 0));
    state.randomState ??= { ruleset: RUN_RANDOM_RULESET, roundOrdinals: {} };
    state.randomState.ruleset = RUN_RANDOM_RULESET;
    state.randomState.roundOrdinals ??= {};
    normalizeFlameInstanceRuntime(state);
    this.v2LastCharge = state.chargeXMult;
    recalculateMaxCharge(state);
  }

  private fixedRng(domain: string, ...address: RandomAddressPart[]): RandomSource {
    if (this.rng) return this.rng;
    const actor = this.state.participant;
    // The rewind prefix invalidates old commands without changing the encounter's dice stream.
    return actor ? addressedRng(this.state.seed, 'participant.' + domain,
      actor.encounterId.replace(/^rewind-[0-9]+:(?=\[)/, ''), actor.participantId, ...address)
      : addressedRng(this.state.seed, domain, ...address);
  }

  private eventRng(domain: string, entity: RandomAddressPart = 'run'): RandomSource {
    const key = serializeRandomAddress([domain, entity]);
    const ordinal = this.state.randomState.roundOrdinals[key] ?? 0;
    this.state.randomState.roundOrdinals[key] = ordinal + 1;
    return this.fixedRng(domain, this.state.round, this.state.roundAttemptNumber, entity, ordinal);
  }

  private collectible(dieId: number): CollectibleDie | null {
    const die = this.state.dice.find(item => item.id === dieId);
    return die?.owner === 'player' ? die : null;
  }

  private dieLabel(dieId: number): string { return activeDieLabel(this.state, dieId); }

  private specialRuntime(die: CollectibleDie, type: SpecialDieType) {
    return runtimeFor(die, this.state.dieRoundState[die.id], type);
  }

  private emitSpecial(die: CollectibleDie, effect: DieEffectInstance, detail: string, effectCause: string,
    invocationBefore?: number, invocationAfter?: number, extra: Partial<EventRecord> = {}, reusePreviousBoard = false): void {
    this.v2Hand?.sideEffects.push({ type: 'special_die', dieId: die.id, dieType: effect.type, effectInstanceId: effect.id, detail,
      ...(invocationBefore === undefined ? {} : { invocationBefore }),
      ...(invocationAfter === undefined ? {} : { invocationAfter }) });
    this.emitV2({ kind: 'special_die_activated', dieId: die.id, dieType: effect.type, effectInstanceId: effect.id, level: effect.level,
      context: this.v2Hand ? 'hand' : this.v2Roll ? 'roll' : effectCause === 'on_command' ? 'command' : 'other',
      effectCause, detail,
      ...(invocationBefore === undefined ? {} : { invocationBefore }),
      ...(invocationAfter === undefined ? {} : { invocationAfter }) });
    const event = { type: 'SPECIAL_DIE_EFFECT' as const, dieIds: [die.id], dieType: effect.type,
      effectInstanceId: effect.id, dieLevel: effect.level, effectCause, invocationBefore, invocationAfter,
      message: `${this.dieLabel(die.id)} ${detail}`, ...extra };
    if (reusePreviousBoard) this.emitWithPreviousBoard(event); else this.emit(event);
  }

  private spendInvocation(die: CollectibleDie, effect: DieEffectInstance, detail: string, effectCause: string): void {
    const runtime = effectRuntime(this.state.dieRoundState[die.id], effect);
    if (!runtime || runtime.invocationsRemaining <= 0) throw new Error(`${effect.type} has no Uses remaining.`);
    const before = runtime.invocationsRemaining;
    runtime.invocationsRemaining--;
    this.emitSpecial(die, effect, detail, effectCause, before, runtime.invocationsRemaining);
  }

  private historyDie(dieId: number, faceSnapshot?: Face): HistoryDieState {
    const die = this.state.dice.find(item => item.id === dieId)!;
    const face = faceSnapshot ?? activeFace(die);
    return { dieId, owner: die.owner, rosterSlot: die.owner === 'player' ? rosterSlotOf(this.state, dieId) : null,
      ...(die.owner === 'player' ? { effects: structuredClone(die.effects) } : { encounterId: die.encounterId }),
      ...(die.owner === 'player' && die.bootlegCopy && { copiedFrom: die.bootlegCopy.sourceId,
        copiedEffects: die.bootlegCopy.effects.map(({type, level}) => ({type, level})) }),
      ...(die.owner === 'player' && die.blackMarketAppreciation && {blackMarketAppreciation: die.blackMarketAppreciation}),
      physicalFace: die.value, face: face.rank, pips: scoringPips(face),
      bossMutation: face.bossMutation ? structuredClone(face.bossMutation) : null,
      ...(die.owner === 'player' && die.effects.length && this.state.dieRoundState[die.id]
        ? { specialRuntime: structuredClone(this.state.dieRoundState[die.id]) } : {}) };
  }

  emitV2(input: RunHistoryV2EventInput): RunHistoryV2Event {
    const { parentSeq, ...payload } = input;
    const trial = (input.kind === 'round_attempt_started' || input.kind === 'round_attempt_finished' || input.kind === 'boss_state_changed')
      && input.boss && trialAt(this.state, this.state.round, input.boss);
    const treasury = (input.kind === 'round_attempt_started' || input.kind === 'round_attempt_finished' || input.kind === 'boss_state_changed')
      && treasuryAt(this.state, this.state.round);
    const event = { ...payload, ...((this.state.rulesRevision ?? 1) >= 19 && (trial || input.kind==='chapter_started') && {guardian:true}), ...(this.state.participant && {participant: this.state.participant}), ...(treasury && { treasury }), ...(trial && { kingdom: this.state.chapterPlans[chapterNumberForRound(this.state.round)]!.kingdom }),
      seq: this.state.nextHistorySeq++, round: this.state.round,
      attempt: this.state.roundAttemptNumber, actionId: this.state.nextActionId,
      timelineId: this.state.historyV2TimelineId, ...(parentSeq === undefined ? {} : { parentSeq }) } as RunHistoryV2Event;
    if (!this.options.disableHistoryV2) this.state.historyV2.push(event);
    return event;
  }

  emitRunStarted(): void {
    this.emitV2({ kind: 'run_started', schemaVersion: RUN_HISTORY_V2_SCHEMA_VERSION, ruleset: RUN_HISTORY_V2_RULESET,
      ...(this.state.rulesRevision && { rulesRevision: this.state.rulesRevision }),
      randomRuleset: RUN_RANDOM_RULESET,
      gameVersion: ROLL_CALL_GAME_VERSION,
      seed: this.state.seed, initialLives: this.state.lives, initialGold: this.state.gold,
      initialTemper: this.state.temper,
      initialHandLevels: structuredClone(this.state.handLevels),
      ...(this.state.runMode === 'scenario' && this.state.scenario ? { runMode: 'scenario' as const,
        scenarioId: this.state.scenario.id, scenarioVersion: this.state.scenario.version,
        scenarioName: this.state.scenario.name } : {}) });
  }

  emitV2Error(detail: string): void {
    this.emitV2({ kind: 'error', code: 'resolution_error', detail });
  }

  private trace(input: Parameters<typeof appendDebugTrace>[2]): void {
    appendDebugTrace(this.state.debugTrace, { round: this.state.round, attempt: this.state.roundAttemptNumber,
      actionId: this.state.nextActionId }, input);
  }

  private flameOrigin(flame: Flame): FlameOrigin {
    return flameByType(this.state, flame)?.stage ?? 'external';
  }

  private emitV2FlameActivation(flame: Flame, factor?: number,
    diagnostics?: import('./types').FlameActivationDiagnostics): void {
    const instanceId = currentFlameInstanceId(this.state, flame);
    const slot = instanceId === null ? null : flameSlotOf(this.state, instanceId);
    if (instanceId === null || slot === null) return;
    this.emitV2({ kind: 'flame_changed', change: { type: 'activated', flame, instanceId, slot,
      origin: this.flameOrigin(flame), ...(factor === undefined ? {} : { factor }),
      ...(diagnostics ? { diagnostics: structuredClone(diagnostics) } : {}) } });
  }

  private nextTimeline(reason: 'bust' | 'retreat' | 'bad_dream' | 'time_travel', canonicalRound: number, canonicalAttempt: number,
    relocation?: 'chapter_start' | 'post_r3_shop', itemSource?: 'timeMachine'): void {
    const fromTimelineId = this.state.historyV2TimelineId;
    const abandonedThroughSeq = Math.max(-1, this.state.nextHistorySeq - 1);
    const sameTimeline = this.state.historyV2.filter(event => event.timelineId === fromTimelineId);
    const latestAttempt = [...sameTimeline].reverse().find(event => event.kind === 'round_attempt_started');
    const badDreamSelection = [...sameTimeline].reverse().find(event => event.kind === 'shop_transaction'
      && event.transaction.type === 'special_offer_selected' && event.transaction.offer === 'badDream');
    const timeTravelStart = sameTimeline.find(event => event.kind === 'round_attempt_started' && event.round >= canonicalRound);
    const abandonedFromSeq = reason === 'bad_dream' && badDreamSelection ? badDreamSelection.seq + 1
      : reason === 'time_travel' && timeTravelStart ? timeTravelStart.seq
        : latestAttempt?.seq ?? sameTimeline[0]?.seq ?? abandonedThroughSeq;
    const persistsAcrossProgressionRelocation = (event: RunHistoryV2Event): boolean => {
      if (event.kind === 'flame_changed') return ['acquired', 'replaced', 'stoked', 'bonfire_created']
        .includes(event.change.type);
      if (event.kind === 'engulfment_attempted') return event.success;
      return ['shop_transaction', 'temper_changed', 'team_training_applied', 'inferno_suspension_changed',
        'inferno_reward_claimed', 'hexer_lifecycle', 'quest_lifecycle', 'item_lifecycle', 'item_inventory_changed'].includes(event.kind);
    };
    const persistsAcrossAttemptRestore = (event: RunHistoryV2Event): boolean => event.kind === 'quest_lifecycle' || event.kind === 'item_lifecycle'
      || event.kind === 'item_inventory_changed'
      || (event.kind === 'shop_transaction' && event.transaction.type === 'gold_earned' && event.transaction.source === 'itemSale')
      || (event.kind === 'temper_changed' && event.source === 'bonfire')
      || (event.kind === 'flame_changed' && ['stoked', 'bonfire_created'].includes(event.change.type));
    const attemptRollback = reason === 'bust' || reason === 'retreat';
    const retainedSeqs = sameTimeline.filter(event => event.seq >= abandonedFromSeq
      && event.seq <= abandonedThroughSeq && (attemptRollback
        ? persistsAcrossAttemptRestore(event) : persistsAcrossProgressionRelocation(event)))
      .map(event => event.seq);
    const rewoundEvents = sameTimeline.filter(event => event.seq >= abandonedFromSeq && event.seq <= abandonedThroughSeq);
    const retainedHandSideEffects = attemptRollback ? [] : rewoundEvents.flatMap(event => event.kind === 'hand_scored'
      ? [{ sourceSeq: event.seq, sideEffects: event.sideEffects.filter(effect =>
        ['gold', 'gold_spent', 'special_die'].includes(effect.type)) }]
      : []).filter(item => item.sideEffects.length > 0);
    const retainedCarePackageSpends = attemptRollback ? [] : rewoundEvents.flatMap(event =>
      event.kind === 'roll_batch' && (event.spend?.carePackageCharges ?? 0) > 0
        ? [{ sourceSeq: event.seq, charges: event.spend!.carePackageCharges }] : []);
    this.state.historyV2TimelineId++;
    this.emitV2({ kind: 'checkpoint_restored', reason, fromTimelineId, toTimelineId: this.state.historyV2TimelineId,
      abandonedFromSeq, abandonedThroughSeq, canonicalRound, canonicalAttempt, retainedSeqs, relocation, ...(itemSource && { itemSource }),
      ...(attemptRollback ? {} : { preservedState: 'current_build' as const, retainedHandSideEffects,
        retainedCarePackageSpends }) });
    appendCriticalDiagnostic(this.state.debugTrace, { round: this.state.round, attempt: this.state.roundAttemptNumber,
      actionId: this.state.nextActionId }, { kind: 'checkpoint_restore', reason, fromTimelineId,
      toTimelineId: this.state.historyV2TimelineId });
  }

  private captureContextForV2(record: EventRecord): boolean {
    if (this.v2Hand) {
      if (record.type === 'CHARGE_CHANGED') {
        const after = this.state.chargeXMult;
        const operation = after === 1 && this.v2LastCharge > 1 ? 'consume_reset' : 'gain';
        this.v2Hand.sideEffects.push({ type: 'charge', operation, before: this.v2LastCharge, after, source: record.flame });
        this.v2LastCharge = after;
      } else if (record.type === 'GOLD_ADDED' && record.goldSource && typeof record.amount === 'number')
        this.v2Hand.sideEffects.push({ type: 'gold', source: record.goldSource, amount: record.amount, dieId: record.dieIds?.[0] });
      else if (record.type === 'GOLD_SPENT' && record.goldSpendSource && typeof record.amount === 'number')
        this.v2Hand.sideEffects.push({ type: 'gold_spent', source: record.goldSpendSource, amount: record.amount,
          dieId: record.dieIds?.[0] });
      else if (record.type === 'FLAME_TRIGGERED' && record.flame) {
        if (record.xMult === undefined) this.v2Hand.sideEffects.push({ type: 'flame_activation', flame: record.flame,
          origin: this.flameOrigin(record.flame), dieId: record.dieIds?.[0] });
        this.emitV2FlameActivation(record.flame, record.xMult, record.flameDiagnostics);
      }
      else if ((record.type === 'BOSS_HAND_CHANGED' || record.type === 'BOSS_FACE_CHANGED'
        || record.type === 'CALLER_CALLED' || record.type === 'CALLER_CHANGED') && record.boss)
        this.v2Hand.sideEffects.push({ type: 'boss_state', boss: record.boss, change: record.type, amount: record.amount,
          hand: record.hand, hands: record.hands, dieIds: record.dieIds, state: record.bossState });
      return true;
    }
    if (this.v2Roll) {
      if (record.type === 'CHARGE_CHANGED' && record.flame) {
        const after = this.state.chargeXMult;
        this.v2Roll.effects.push({ type: 'charge', source: record.flame, before: this.v2LastCharge, after });
        this.v2LastCharge = after;
      } else if (record.type === 'FLAME_TRIGGERED' && record.flame) {
        this.v2Roll.effects.push({ type: 'flame_activation', flame: record.flame,
          origin: this.flameOrigin(record.flame), dieIds: record.dieIds ?? [] });
        this.emitV2FlameActivation(record.flame, record.xMult, record.flameDiagnostics);
      }
      else if (record.type === 'BOSS_FACE_CHANGED' && record.boss)
        this.v2Roll.effects.push({ type: 'boss', boss: record.boss, change: record.type, dieIds: record.dieIds ?? [] });
      else if (record.type === 'SPECIAL_DIE_EFFECT' && record.dieType && record.dieIds?.[0] !== undefined)
        this.v2Roll.effects.push({ type: 'special_die', dieId: record.dieIds[0], dieType: record.dieType as SpecialDieType,
          effectInstanceId: record.effectInstanceId ?? `${record.dieIds[0]}:${record.dieType}`,
          detail: record.message, invocationBefore: record.invocationBefore, invocationAfter: record.invocationAfter });
      return true;
    }
    return false;
  }

  private recordV2FromPlaybackEvent(record: EventRecord): void {
    if (this.captureContextForV2(record)) return;
    switch (record.type) {
      case 'MAP_TRANSITION':
        if (record.toNode && record.nodeType) this.emitV2({ kind: 'map_transition', fromNode: record.fromNode ?? null,
          toNode: record.toNode, nodeType: record.nodeType, direction: record.direction ?? 'forward' });
        break;
      case 'CHAPTER_STARTED':
        if (record.chapterNumber && record.chapterMiniBoss && record.chapterBoss) this.emitV2({ kind: 'chapter_started',
          chapter: record.chapterNumber, ...(this.state.chapterPlans[record.chapterNumber]?.merchantRound && {merchantRound:this.state.chapterPlans[record.chapterNumber]!.merchantRound}), ...(record.treasury && { treasury: record.treasury }), miniBoss: record.chapterMiniBoss, boss: record.chapterBoss, ...(record.kingdom && { kingdom: record.kingdom, finalTrial: KINGDOMS[record.kingdom].trial }) });
        break;
      case 'GOLD_ADDED':
        if ((!record.treasuryCredit || this.state.treasury?.pot) && record.goldSource && ['roundBase', 'unusedRerolls', 'interest', 'bossReward', 'treasury'].includes(record.goldSource)) break;
        if (record.goldSource && typeof record.amount === 'number') this.emitV2({ kind: 'shop_transaction',
          transaction: { type: 'gold_earned', source: record.goldSource, amount: record.amount,
            ...(record.itemSale && { itemSale: record.itemSale }) } });
        break;
      case 'ROUND_SUMMARY_SHOWN':
        if (record.roundSummary) this.emitV2({ kind: 'shop_transaction', transaction: { type: 'round_payout',
          sources: { roundBase: record.roundSummary.sources.baseRewardGold,
            unusedRerolls: record.roundSummary.sources.unusedRerollGold,
            interest: record.roundSummary.sources.interestGold,
            bossReward: record.roundSummary.sources.bossRewardGold,
            ...(record.roundSummary.treasury && { treasury: record.roundSummary.sources.treasuryGold ?? 0 }) },
          ...(record.roundSummary.treasury && { treasury: structuredClone(record.roundSummary.treasury) }),
          total: record.roundSummary.sources.baseRewardGold + record.roundSummary.sources.unusedRerollGold
            + record.roundSummary.sources.interestGold + record.roundSummary.sources.bossRewardGold + (record.roundSummary.sources.treasuryGold ?? 0) } });
        break;
      case 'GOLD_SPENT':
        if (record.goldSpendSource && typeof record.amount === 'number') this.emitV2({ kind: 'shop_transaction',
          transaction: { type: 'gold_spent', source: record.goldSpendSource, amount: record.amount } });
        break;
      case 'TRAINING_PURCHASED': {
        const training = this.state.stats.trainingPurchases.at(-1);
        if (training && training.hand !== 'all' && training.shopVisitId !== undefined && training.family
          && training.fromLevel !== undefined && training.toLevel !== undefined && training.frozenBaseline !== undefined
          && training.relativeTier !== undefined && training.normalPrice !== undefined && training.purchaseCount !== undefined)
          this.emitV2({ kind: 'shop_transaction', transaction: { type: 'training', shopVisitId: training.shopVisitId,
            hand: training.hand, family: training.family, fromLevel: training.fromLevel, toLevel: training.toLevel,
            frozenBaseline: training.frozenBaseline, relativeTier: training.relativeTier,
            normalPrice: training.normalPrice, cost: training.cost,
            waivedByOnTheHouse: training.waivedByOnTheHouse === true, purchaseCount: training.purchaseCount } });
        break;
      }
      case 'SPECIAL_OFFER_SELECTED': break;
      case 'LIFE_RESTORED': {
        const restore = this.state.stats.lifeRestores.at(-1);
        if (restore) this.emitV2({ kind: 'shop_transaction', transaction: { type: 'life_restored', cost: restore.cost,
          livesBefore: restore.livesBefore, livesAfter: restore.livesAfter } });
        break;
      }
      case 'FLAME_ACQUIRED':
      case 'FLAME_REPLACED': {
        const acquisition = this.state.stats.flameAcquisitions.at(-1);
        if (record.flame && record.rarity && record.rarity !== 'legendary' && acquisition) this.emitV2({ kind: 'flame_changed',
          change: { type: record.type === 'FLAME_ACQUIRED' ? 'acquired' : 'replaced', flame: record.flame,
            instanceId: acquisition.instanceId, slot: acquisition.slot,
            rarity: record.rarity, ...(acquisition.replaced ? { replaced: acquisition.replaced } : {}) } });
        break;
      }
      case 'FLAME_SKIPPED': this.emitV2({ kind: 'flame_changed', change: { type: 'skipped' } }); break;
      case 'FLAME_INVESTED': {
        const stoke = this.state.stats.flameStokes.at(-1);
        if (stoke) this.emitV2({ kind: 'flame_changed', change: { type: 'stoked', flame: stoke.flame,
          instanceId: stoke.instanceId, slot: stoke.slot, amount: stoke.amount, from: stoke.from, to: stoke.total } });
        break;
      }
      case 'BONFIRE_CREATED':
        if (record.flame) this.emitV2({ kind: 'flame_changed',
          change: { type: 'bonfire_created', flame: record.flame,
            instanceId: currentFlameInstanceId(this.state, record.flame)!,
            slot: flameSlotOf(this.state, currentFlameInstanceId(this.state, record.flame)!)! } });
        break;
      case 'FLAME_TRIGGERED':
        if (record.flame) this.emitV2FlameActivation(record.flame, record.xMult, record.flameDiagnostics);
        break;
      case 'CHARGE_ARMED':
        this.emitV2({ kind: 'charge_changed', operation: this.state.chargeArmed ? 'arm' : 'disarm',
          before: this.state.chargeXMult, after: this.state.chargeXMult, dieIds: record.dieIds ?? [] });
        break;
      case 'CHARGE_CHANGED': {
        const after = this.state.chargeXMult;
        const operation = after === 1 && this.v2LastCharge > 1 ? 'consume_reset' : 'gain';
        this.emitV2({ kind: 'charge_changed', operation, before: this.v2LastCharge, after,
          source: record.flame,
          ...(record.flame ? { sourceInstanceId: currentFlameInstanceId(this.state, record.flame) ?? undefined } : {}),
          dieIds: record.dieIds ?? [] });
        this.v2LastCharge = after;
        break;
      }
      case 'BOSS_STARTED':
      case 'BOSS_CLEARED':
      case 'BOSS_HAND_CHANGED':
      case 'BOSS_FACE_CHANGED':
      case 'CALLER_CALLED':
      case 'CALLER_CHANGED':
      case 'WARDEN_UNLOCK_TARGET':
      case 'WARDEN_REINFORCEMENT':
      case 'WARDEN_DIE_RELEASED':
        if (record.boss) this.emitV2({ kind: 'boss_state_changed', boss: record.boss,
          change: record.type === 'BOSS_STARTED' ? 'started' : record.type === 'BOSS_CLEARED' ? 'cleared'
            : record.type === 'WARDEN_UNLOCK_TARGET' ? 'warden_target' : record.type === 'WARDEN_REINFORCEMENT' ? 'warden_unlock'
              : record.type === 'WARDEN_DIE_RELEASED' ? 'warden_release'
              : record.type === 'BOSS_FACE_CHANGED' ? 'face' : record.type === 'CALLER_CALLED' ? 'called'
                : record.boss === 'fly' && record.bossState === 'target' ? 'target'
                  : record.boss === 'fly' && record.bossState === 'caught' ? 'caught'
                    : record.boss === 'pendulum' && record.bossState?.startsWith('requested_') ? 'requested'
                      : record.boss === 'pendulum' && record.bossState?.startsWith('remained_') ? 'remained' : 'state',
          hand: record.hand, hands: record.hands, dieIds: record.dieIds ?? [], amount: record.amount,
          state: record.bossState });
        break;
      case 'SCORECARD_REFRESHED':
        this.emitV2({ kind: 'scorecard_refreshed', refreshedHands: availableHandIds(this.state) });
        break;
      case 'ROUND_CLEARED':
        this.emitV2({ kind: 'round_attempt_finished', outcome: 'cleared', score: this.state.score,
          target: this.state.target, boss: this.state.boss?.type ?? record.boss ?? null, livesBefore: this.state.lives, livesAfter: this.state.lives });
        break;
      case 'RUN_LOST':
        this.emitV2({ kind: 'run_finished', outcome: 'lost', finalChapter: chapterNumberForRound(this.state.round),
          finalRound: this.state.round, finalBoss: record.boss ?? null, score: this.state.bust?.score ?? this.state.score,
          target: this.state.bust?.target ?? this.state.target, finalHandLevels: structuredClone(this.state.handLevels) });
        break;
    }
  }

  format(value: number | ExactScore | string): string {
    return typeof value === 'bigint' ? formatExactScore(value)
      : typeof value === 'string' ? formatExactDecimal(value) : formatPlayerNumber(value);
  }
  private challengeName(legacyName: string): string {
    const boss = this.state.boss;
    if (this.state.treasury) return TREASURIES[this.state.treasury.id].name;
    return (boss && trialAt(this.state, this.state.round, boss.type)?.trialName) ?? legacyName;
  }
  private emitRecord(event: Omit<EventRecord, 'id' | 'round'>, reusePreviousBoard: boolean): void {
    if (++this.resolutionEventCount > CONFIG.resolutionEventCap) throw new Error(`Resolution exceeded ${CONFIG.resolutionEventCap} events. Check for an infinite ability chain.`);
    const record = { ...event, ...(this.state.participant && {participant: this.state.participant}), ...(this.handAccumulator ? { handScore: structuredClone(this.handAccumulator) } : {}),
      id: this.state.nextPlaybackEventId++, round: this.state.round };
    this.recordV2FromPlaybackEvent(record);
    const structuralPresentation = record.type === 'MAP_TRANSITION' || record.type === 'CHAPTER_STARTED';
    const immediatePhase = this.state.phase === 'shop' || this.state.phase === 'infernoReward'
      || this.state.phase === 'specialOffer' || this.state.phase === 'flameSelection';
    if (!immediatePhase || structuralPresentation) {
      const previous = reusePreviousBoard && !this.options.disableSnapshotReuse ? this.events.at(-1)?.board : undefined;
      if (previous) {
        if (this.options.verifySnapshotReuse
          && stringifyExactJson(previous) !== stringifyExactJson(boardSnapshot(this.state)))
          throw new Error(`Reused Board snapshot diverged before ${record.type}.`);
        this.snapshotCounts.reused++;
        this.events.push({ ...record, board: previous });
      } else {
        this.snapshotCounts.constructed++;
        this.events.push({ ...record, board: boardSnapshot(this.state) });
      }
    }
  }
  emit(event: Omit<EventRecord, 'id' | 'round'>): void {
    this.emitRecord(event, false);
  }
  private emitWithPreviousBoard(event: Omit<EventRecord, 'id' | 'round'>): void {
    this.emitRecord(event, true);
  }
  mapTransition(node: RunNode, direction: 'forward' | 'backward' = 'forward'): void {
    const fromNode = this.state.currentNodeId || null;
    this.state.currentNodeId = node.id;
    this.state.stats.mapTransitions.push({ fromNode, toNode: node.id, nodeType: node.type,
      round: node.round, boss: node.boss, direction });
    if ((this.state.rulesRevision ?? 1) >= 20 && node.type === 'shop') return;
    this.emit({ type: 'MAP_TRANSITION', fromNode, toNode: node.id, nodeType: node.type,
      boss: node.boss, direction, message: `${fromNode ?? 'Run start'} → ${node.id}` });
  }
  private prepareChapter(chapterNumber: number) {
    if (!this.state.participant)
      this.state.npcProgression = advanceProgression(this.state.npcProgression, chapterNumber, this.state.quests?.favor, this.state.merchant);
    return ensureChapterPlan(this.state, chapterNumber);
  }

  enterChapterIfNeeded(round: number): void {
    const chapterNumber = chapterNumberForRound(round);
    const plan = this.prepareChapter(chapterNumber);
    if (this.state.presentedChapters.includes(chapterNumber)) return;
    this.state.presentedChapters.push(chapterNumber);
    this.emit({
      type: 'CHAPTER_STARTED', chapterNumber, chapterMiniBoss: plan.miniBoss, ...(plan.treasury && { treasury: plan.treasury }), chapterBoss: plan.boss, ...(plan.kingdom && { kingdom: plan.kingdom }),
      message: `Chapter ${chapterNumber} entered`,
    });
  }
  log(event: Omit<EventRecord, 'id' | 'round'>): void {
    const record = { ...event, id: this.state.nextPlaybackEventId++, round: this.state.round };
    this.recordV2FromPlaybackEvent(record);
  }
  triggerFlame(flame: Flame, detail = '', hand?: HandId, xMult?: number,
    flameDiagnostics?: import('./types').FlameActivationDiagnostics): void {
    this.state.stats.flameTriggers[flame] = (this.state.stats.flameTriggers[flame] ?? 0) + 1;
    this.emit({ type: 'FLAME_TRIGGERED', flame, hand, xMult, flameDiagnostics,
      message: `${FLAMES[flame].name}${detail ? `: ${detail}` : ''}` });
  }
  recordUltimateTargets(reason: Extract<RunHistoryV2EventInput, { kind: 'ultimate_targets_changed' }>['reason'], force = false): void {
    if (!flameByType(this.state, 'ultimate')) return;
    const targets = ultimateHands(this.state.handLevels, availableHandIds(this.state));
    const prior = [...this.state.historyV2].reverse().find(event => event.kind === 'ultimate_targets_changed');
    if (!force && prior?.kind === 'ultimate_targets_changed'
      && prior.targets.length === targets.length && prior.targets.every((hand, index) => hand === targets[index])) return;
    this.emitV2({ kind: 'ultimate_targets_changed', targets, reason });
  }
  recordBenchWarmerTarget(reason: Extract<RunHistoryV2EventInput, { kind: 'bench_warmer_target_changed' }>['reason'], force = false): void {
    if (!flameByType(this.state, 'benchWarmer')) return;
    const target = benchWarmerHand(this.state.handLevels, availableHandIds(this.state), this.state.rulesRevision ?? 1);
    const prior = [...this.state.historyV2].reverse().find(event => event.kind === 'bench_warmer_target_changed');
    if (!force && prior?.kind === 'bench_warmer_target_changed' && prior.target === target) return;
    this.emitV2({ kind: 'bench_warmer_target_changed', target, reason });
  }
  setFetchTarget(previous = this.state.fetchTarget, reason: FetchRetargetReason = 'flame_acquired'): void {
    const targets = flameByType(this.state, 'fetch') ? eligibleFetchTargets(this.state) : [];
    const candidates = targets
      .filter(target => !previous || target.dieId !== previous.dieId || target.physicalFace !== previous.physicalFace);
    const rng = this.eventRng('flame.fetch.target', flameByType(this.state, 'fetch')?.instanceId ?? 'missing');
    this.state.fetchTarget = candidates.length ? candidates[randomIndex(rng, candidates.length)] : null;
    this.emitV2({ kind: 'fetch_target_changed', reason, previous: previous ? { ...previous } : null,
      target: this.state.fetchTarget ? { ...this.state.fetchTarget } : null });
    if (this.state.fetchTarget) this.emit({ type: 'FETCH_TARGET_CHANGED', flame: 'fetch',
      dieIds: [this.state.fetchTarget.dieId], face: this.state.fetchTarget.physicalFace,
      message: `Fetch target: ${this.dieLabel(this.state.fetchTarget.dieId)} face ${this.state.fetchTarget.physicalFace}` });
  }
  revalidateFetchTarget(reason: FetchRetargetReason): void {
    if (!flameByType(this.state, 'fetch')) { this.state.fetchTarget = null; return; }
    if (fetchTargetIsEligible(this.state, this.state.fetchTarget)) return;
    this.setFetchTarget(this.state.fetchTarget, reason);
  }
  addGold(amount: number, message: string, goldSource: GoldSource, dieId?: number, itemSale?: EventRecord['itemSale'], treasuryCredit = false): void {
    this.state.gold += amount;
    this.state.stats.goldEarned += amount;
    this.state.stats.goldBySource[goldSource] = (this.state.stats.goldBySource[goldSource] ?? 0) + amount;
    this.emit({ type: 'GOLD_ADDED', amount, message, goldSource, ...(treasuryCredit && { treasuryCredit: 'gold' as const }), ...(itemSale && { itemSale }), dieIds: dieId === undefined ? undefined : [dieId] });
  }
  spendGold(amount: number, message: string, goldSpendSource: GoldSpendSource): void {
    const roomRemoval = this.state.phase === 'quest' && goldSpendSource === 'diceRemoval' && (currentQuest(this.state)?.delivery ?? currentQuest(this.state)?.cartel)?.room;
    const merchantSpend = this.state.phase === 'merchant' && (goldSpendSource === 'merchantPurchase' || goldSpendSource === 'merchantRefresh');
    if (this.state.phase !== 'shop' && !roomRemoval && !merchantSpend && !(this.state.infernoVisit?.stage === 'invest' && goldSpendSource === 'flameInvestment')) throw new Error('Gold cannot be spent here.');
    this.state.gold -= amount;
    this.state.stats.goldSpent += amount;
    this.state.stats.goldSpentBySource[goldSpendSource] += amount;
    if (this.state.phase === 'shop' && NORMAL_SHOP_SPEND.has(goldSpendSource)) {
      this.state.stats.lifetimeNormalShopGoldSpent += amount;
      this.state.lifetimeNormalShopGoldSpent += amount;
    }
    this.emit({ type: 'GOLD_SPENT', amount, message, goldSpendSource });
  }
  addTemper(amount: number, source: TemperSource, message: string, treasuryCredit = false): void {
    if (!Number.isSafeInteger(amount) || amount <= 0) return;
    this.state.temper += amount;
    if(!progressive(this.state))this.state.forgeUnlocked ||= forgeRevealEligible(this.state.diceInventory, this.state.temper);
    if (this.state.phase === 'round' && (source === 'overkill' || source === 'boardRefresh' || source === 'miniBoss' || source === 'boss')) {
      this.state.roundTemper[source] += amount;
      this.emitV2({ kind: 'temper_changed', operation: 'earned', source, amount, balance: this.state.temper,
        shopVisitId: this.state.shop?.visitId ?? null });
      this.emit({ type: 'TEMPER_CHANGED', amount, temperSource: source, temperBalance: this.state.temper,
        message: `${message} · +${amount} Temper` });
      return;
    }
    this.state.stats.temperEarned += amount;
    this.state.stats.temperBySource[source] = (this.state.stats.temperBySource[source] ?? 0) + amount;
    this.state.stats.temperTransactions.push({ round: this.state.round, shopVisitId: this.state.shop?.visitId ?? null,
      kind: 'earned', source, amount, balance: this.state.temper });
    this.emitV2({ kind: 'temper_changed', operation: 'earned', source, amount, balance: this.state.temper,
      shopVisitId: this.state.shop?.visitId ?? null });
    this.emit({ type: 'TEMPER_CHANGED', amount, temperSource: source, temperBalance: this.state.temper,
      ...(treasuryCredit && { treasuryCredit: 'temper' as const }), message: `${message} · +${amount} Temper` });
  }
  private commitRoundTemper(): void {
    for (const source of ['overkill', 'boardRefresh', 'miniBoss', 'boss'] as const) {
      const amount = this.state.roundTemper[source];
      if (!amount) continue;
      this.state.stats.temperEarned += amount;
      this.state.stats.temperBySource[source] += amount;
      this.state.stats.temperTransactions.push({ round: this.state.round, shopVisitId: null,
        kind: 'earned', source, amount, balance: this.state.temper });
    }
  }
  spendTemper(amount: number, source: TemperSpendSource): void {
    if (this.state.phase !== 'shop' || !Number.isSafeInteger(amount) || amount <= 0 || amount > this.state.temper)
      throw new Error('Invalid Temper spend.');
    this.state.temper -= amount;
    this.state.stats.temperSpent += amount;
    this.state.stats.temperSpentBySource[source] += amount;
    this.state.stats.temperTransactions.push({ round: this.state.round, shopVisitId: this.state.shop?.visitId ?? null,
      kind: 'spent', source, amount, balance: this.state.temper });
    this.emitV2({ kind: 'temper_changed', operation: 'spent', source, amount, balance: this.state.temper,
      shopVisitId: this.state.shop?.visitId ?? null });
    this.emit({ type: 'TEMPER_CHANGED', amount, temperSpendSource: source, temperBalance: this.state.temper,
      message: `Forge spent ${amount} Temper` });
  }
  private spendRoundGold(amount: number, message: string, goldSpendSource: 'furnace' | 'greaseTheEngine' | 'bribery' | 'greedy'): void {
    if (this.state.phase !== 'round') throw new Error('This Gold may only be spent during an active Round.');
    this.state.gold -= amount;
    this.state.stats.goldSpent += amount;
    this.state.stats.goldSpentBySource[goldSpendSource] += amount;
    this.emit({ type: 'GOLD_SPENT', amount, message, goldSpendSource });
  }
  addScore(amount: ExactScore, source: Exclude<ScoreSource, 'hitchhiker'>, message: string, dieIds: number[], hand?: HandId, tribute?: bigint): void {
    this.state.score += amount;
    if (amount > 0n && this.activeScorePackage) {
      this.activeScorePackage.score += amount;
      this.activeScorePackage.contributions.push({ playId: this.playStack.at(-1) ?? this.activeScorePackage.rootPlayId,
        hand: hand ?? null, source, amount });
    }
    this.state.stats.scoreBySource[source] += amount;
    if (hand) {
      this.state.scoreByHand[hand] = (this.state.scoreByHand[hand] ?? 0n) + amount;
      this.state.stats.rounds.at(-1)!.scoreByHand[hand] = this.state.scoreByHand[hand];
    } else {
      this.state.effectScore += amount;
      this.state.stats.rounds.at(-1)!.effectScore = this.state.effectScore;
    }
    const round = this.state.stats.rounds.at(-1)!;
    if (round.firstCrossedScore === null && reachedRoundGoal(this.state)) round.firstCrossedScore = this.state.score;
    round.finalScore = this.state.score;
    this.emit({ type: 'SCORE_ADDED', amount, source, hand, dieIds, message,...(tribute && {tributeTransfer:tribute}) });
  }

  private emitItem(item: ItemInstance, type: 'ITEM_ACTIVATED' | 'ITEM_RESOLVED' | 'ITEM_EXPIRED',
    message: string, target?: ItemTarget, details?: EventRecord['itemDetails']): void {
    this.emitV2({ kind: 'item_lifecycle', itemId: item.id, itemType: item.type,
      rarity: ITEMS[item.type].rarity,
      transition: type === 'ITEM_ACTIVATED' ? 'activated' : type === 'ITEM_RESOLVED' ? 'resolved' : 'expired',
      ...(target ? { target: structuredClone(target) } : {}), ...(details ? { details: structuredClone(details) } : {}) });
    this.emit({ type, itemId: item.id, itemType: item.type, itemTarget: target,
      itemState: type === 'ITEM_ACTIVATED' ? 'active' : type === 'ITEM_RESOLVED' ? 'resolved' : 'expired',
      itemDetails: details, message });
  }

  sellHeldItem(itemId: number): void {
    const error = itemSaleError(this.state, itemId);
    if (error) throw new Error(error);
    const item = removeItem(this.state, itemId);
    consumeItemInCheckpoint(this.state, itemId);
    this.creditItemSale(item);
    if (this.state.phase==='merchant') this.recordMerchant('sold',{itemId});
  }

  private capturePrey(hand: HandId) {
    const prey = this.state.prey;
    if (!prey || prey.captured || prey.hand !== hand) return;
    const q = activeHunt(this.state);
    if (!q?.hunt || q.hunt.captures[this.state.round]) return;
    prey.captured = true;
    q.hunt.captures[this.state.round] = hand;
    if (this.state.itemInventory.slots.some(item => item === null)) {
      this.emitItemAcquisition(acquireItem(this.state, 'pelt'), 'hunt');
    } else q.hunt.pendingRound = this.state.round;
    this.recordQuest(q, false, {type:'capture', hand, round:this.state.round});
  }

  collectPeltIfSpaceOpened() {
    const q = currentQuest(this.state);
    if (q?.hunt?.pendingRound === undefined || !this.state.itemInventory.slots.includes(null)) return;
    this.emitItemAcquisition(acquireItem(this.state, 'pelt'), 'hunt');
    delete q.hunt.pendingRound;
  }

  resolvePelt(action: Extract<import('./types').Action, { type: 'RESOLVE_PELT' }>) {
    const hunt = currentQuest(this.state)!.hunt!;
    if (action.decision === 'replace') {
      const result = acquireItem(this.state, 'pelt', action.replacedItemId);
      this.creditItemSale(result.replaced!, result.item);
      this.emitItemAcquisition(result, 'hunt');
    } else if (action.decision === 'sell') {
      // Reserve a receipt identity without ever installing the incoming copy.
      const id = this.state.itemInventory.nextItemId++;
      const checkpoint = this.state.roundCheckpoint?.board.itemInventory;
      if (checkpoint) checkpoint.nextItemId = this.state.itemInventory.nextItemId;
      this.creditItemSale({ id, type: 'pelt', state: 'held', active: null }, undefined, true);
    }
    delete hunt.pendingRound;
    this.recordQuest(currentQuest(this.state)!, false, {type:'decision', decision:action.decision, round:action.round});
  }

  private creditItemSale(item: ItemInstance, incoming?: ItemInstance, soldIncoming = false): void {
    const definition = ITEMS[item.type];
    const amount = itemSellValue(definition);
    if (this.state.roundCheckpoint) this.state.roundCheckpoint.board.gold += amount;
    this.addGold(amount, `Sold ${definition.name} for ${amount} Gold`, 'itemSale', undefined, {
      itemId: item.id, itemType: item.type, rarity: definition.rarity, ...(this.state.phase==='merchant' && {merchantChapter:this.state.merchant!.chapter}), ...(soldIncoming && { soldIncoming: true }),
      ...(incoming && { incoming: { itemId: incoming.id, itemType: incoming.type } }),
    });
  }

  private emitItemAcquisition(result: ReturnType<typeof acquireItem>,
    source: ItemRewardRequest['source'] | 'merchant' | 'itemStockpile' | 'hunt'): void {
    const { item, slot } = result;
    const replaced = itemSellingEnabled(this.state) ? null : result.replaced;
    const details: NonNullable<EventRecord['itemDetails']> = { source, slot };
    if (replaced) {
      details.replacedItemId = replaced.id;
      details.replacedItemType = replaced.type;
    }
    this.emitV2({ kind: 'item_lifecycle', itemId: item.id, itemType: item.type,
      rarity: ITEMS[item.type].rarity, transition: replaced ? 'replaced' : 'acquired', source, slot,
      ...(replaced ? { discardedItem: { itemId: replaced.id, itemType: replaced.type,
        rarity: ITEMS[replaced.type].rarity } } : {}), details: structuredClone(details) });
    this.emit({ type: replaced ? 'ITEM_REPLACED' : 'ITEM_ACQUIRED', itemId: item.id, itemType: item.type,
      itemState: 'held', itemDetails: details,
      message: replaced
        ? `${ITEMS[item.type].name} acquired in slot ${slot + 1}; ${ITEMS[replaced.type].name} #${replaced.id} permanently replaced`
        : `${ITEMS[item.type].name} acquired in item slot ${slot + 1}` });
  }

  private commitSpecialOfferAcceptance(offer: SpecialOffer): void {
    const accepted = commitSpecialOfferAcceptance(this.state, offer);
    this.emitV2({ kind: 'shop_transaction', transaction: {
      type: 'special_offer_selected',
      ...(this.state.specialOffer?.reward && { source: this.state.specialOffer.reward.source, offerId: offer.id }),
      identity: accepted.identity, screenOrdinal: accepted.screenOrdinal,
      ...(offer.type === 'item' ? { itemType: offer.itemType } : { offer: offer.type, hand: offer.hand }),
      rarity: specialOfferRarity(offer),
    } });
  }

  private commitImmediateItem(item: ItemInstance, target: ItemTarget | undefined, message: string,
    details?: EventRecord['itemDetails']): void {
    removeItem(this.state, item.id);
    consumeItemInCheckpoint(this.state, item.id);
    this.emitItem(item, 'ITEM_ACTIVATED', message, target, details);
    this.emitItem(item, 'ITEM_RESOLVED', `${message} · resolved`, target, details);
  }

  private commitActiveItem(item: ItemInstance, active: NonNullable<ItemInstance['active']>,
    target: ItemTarget | undefined, message: string, details?: EventRecord['itemDetails']): void {
    activateItemInstance(item, active);
    consumeItemInCheckpoint(this.state, item.id);
    this.emitItem(item, 'ITEM_ACTIVATED', message, target, details);
  }

  private raiseItemHandLevels(hands: readonly HandId[], levels: number, source: 'playbook' | 'whistle'): void {
    for (const hand of hands) {
      this.state.handLevels[hand] += levels;
      const checkpoint = this.state.roundCheckpoint?.board;
      if (checkpoint) checkpoint.handLevels[hand] += levels;
    }
    this.recordUltimateTargets(source);
    this.recordBenchWarmerTarget(source);
  }

  private preserveFirewoodThroughRestore(): void {
    const checkpoint = this.state.roundCheckpoint?.board;
    if (!checkpoint) return;
    checkpoint.flameSlots = structuredClone(this.state.flameSlots);
    checkpoint.maxCharge = this.state.maxCharge;
    checkpoint.chargeXMult = Math.min(checkpoint.chargeXMult, checkpoint.maxCharge);
    // Firewood survives Bust. A Foundry payment in the same wallet must not.
    const foundry = this.state.treasury?.id === 'foundry' ? this.state.treasury.credited ?? 0 : 0;
    checkpoint.temper = this.state.temper - foundry;
    checkpoint.forgeUnlocked = foundry
      ? checkpoint.forgeUnlocked || forgeRevealEligible(this.state.diceInventory, checkpoint.temper)
      : this.state.forgeUnlocked;
    checkpoint.infernoProgress = structuredClone(this.state.infernoProgress);
  }

  activateItem(itemId: number, target?: ItemTarget): void {
    const item = itemById(this.state, itemId);
    if (!item || item.state !== 'held') throw new Error('Item activation requires a held item.');
    switch (item.type) {
      case 'playbook': {
        this.commitActiveItem(item, { kind: 'playbook' }, undefined, 'Playbook armed for the next manual Hand');
        const checkpoint = this.state.roundCheckpoint?.board;
        const slot = this.state.itemInventory.slots.indexOf(item);
        if (checkpoint) checkpoint.itemInventory.slots[slot] = structuredClone(item);
        break;
      }
      case 'whistle': {
        const hands = whistleHands(this.state);
        this.raiseItemHandLevels(hands, 1, 'whistle');
        this.commitImmediateItem(item, undefined, `Whistle raised ${hands.map(hand => HANDS[hand].name).join(', ')}`, { hands: hands.join(',') });
        break;
      }
      case 'fairyInABottle': {
        const before = this.state.lives;
        this.state.lives = this.state.infernoRewards.upgrades.maxLives;
        this.commitImmediateItem(item, undefined, 'Fairy in a Bottle restored all missing Lives', { before, after: this.state.lives });
        break;
      }
      case 'taxEvasion': {
        const roundsRemaining = (this.state.rulesRevision ?? 1) >= 16 ? 4 : 2;
        this.commitActiveItem(item, { kind: 'taxEvasion', roundsRemaining }, undefined,
          roundsRemaining === 2 ? 'Tax Evasion armed for two Round payouts' : 'Tax Evasion armed for four Round payouts');
        break;
      }
      case 'silencer': {
        const boss = this.state.boss!;
        if (boss.type === 'neglected') {
          this.state.consumed = this.state.consumed.filter(hand => !boss.neglectedHands.includes(hand));
          boss.restored = true;
        }
        if (boss.type === 'infected') cleanupTemporaryBossFaces(this.state.dice);
        this.restoreMagicianDie();
        this.state.bossSilenced = true;
        this.state.silencerUsed = true;
        const message = this.state.treasury ? 'Silencer suppressed the restriction at ' + TREASURIES[this.state.treasury.id].name
          : 'Silencer suppressed the current Boss Effect';
        this.commitImmediateItem(item, undefined, message, { boss: boss.type });
        break;
      }
      case 'timeMachine': {
        const chapter = (this.state.rulesRevision ?? 1) >= 26 ? this.state.chapterOpening!.chapter : chapterNumberForRound(this.state.round);
        const destination = firstRoundOfChapter(chapter);
        const through=this.state.nextHistorySeq-1;
        this.commitImmediateItem(item, undefined, 'Time Machine returned to the start of the Chapter', { destination });
        if (this.state.shop?.kind === 'post_boss' && !this.state.bust)
          this.state.chapterLifecycle[chapter] = { ...this.state.chapterLifecycle[chapter], specialOfferConsumed: true, flameRewardConsumed: true };
        const shop = this.state.shop!;
        this.emitV2({ kind: 'shop_visit_completed', shopVisitId: shop.visitId!, stage: shop.stage ?? 'shop', progression: 'time_machine' });
        if ((this.state.rulesRevision??1)>=18) {
          const s=this.state, fromTimelineId=s.historyV2TimelineId;
          const abandonedFromSeq=rewindChapter(s,item.id);
          this.v2LastCharge=s.chargeXMult;
          this.emitV2({kind:'checkpoint_restored',reason:'time_travel',fromTimelineId,toTimelineId:++s.historyV2TimelineId,
            abandonedFromSeq,abandonedThroughSeq:through,canonicalRound:destination,canonicalAttempt:1,
            retainedSeqs:[],relocation:'chapter_start',itemSource:'timeMachine',preservedState:'chapter_opening'});
          if ((s.rulesRevision ?? 1) >= 26 && s.infernoVisit) s.infernoVisit.timeTravelled = true;
          else this.startChapterRound(false,false,true);
          break;
        }
        this.nextTimeline('time_travel', destination, 1, 'chapter_start', 'timeMachine');
        this.state.round = destination;
        this.state.roundAttemptNumber = 1;
        this.state.bust = null;
        this.startRound(false, 'backward');
        break;
      }
      case 'littleInferno': {
        const hand = (target as Extract<ItemTarget, { kind: 'hand' }>).hand;
        this.commitActiveItem(item, { kind: 'littleInferno', hand, factor: 5 }, target,
          `Little Inferno armed ${HANDS[hand].name} at ×5 XMULT`, { hand, factor: 5 });
        break;
      }
      case 'batteryPack': {
        const before = this.state.chargeXMult;
        this.state.chargeXMult = Number(Math.min(this.state.maxCharge, before * 3).toFixed(12));
        this.commitImmediateItem(item, target, `Battery Pack multiplied Charge ×${this.format(before)} → ×${this.format(this.state.chargeXMult)}`,
          { before, after: this.state.chargeXMult, maxCharge: this.state.maxCharge });
        this.emit({ type: 'CHARGE_CHANGED', xMult: this.state.chargeXMult,
          message: `Battery Pack: Charge ×${this.format(before)} → ×${this.format(this.state.chargeXMult)}` });
        break;
      }
      case 'emergencyPack': {
        const before = this.state.manualRerollsRemaining;
        this.state.manualRerollsRemaining += 5;
        const current = this.state.stats.rounds.at(-1);
        if (current) current.manualRerollsGranted += 5;
        this.commitImmediateItem(item, target, 'Emergency Pack granted 5 Manual Rerolls',
          { granted: 5, before, after: this.state.manualRerollsRemaining });
        break;
      }
      case 'refreshment': {
        const unlocked = new Set(availableHandIds(this.state));
        const restored = this.state.consumed.filter(hand => unlocked.has(hand));
        this.state.consumed = this.state.consumed.filter(hand => !unlocked.has(hand));
        this.state.scorecardCycleConsumed = this.state.scorecardCycleConsumed.filter(hand => !unlocked.has(hand));
        this.commitImmediateItem(item, target, `Refreshment restored ${restored.length} Hand use${restored.length === 1 ? '' : 's'}`,
          { handsRestored: restored.length });
        this.emit({ type: 'SCORECARD_REFRESHED', amount: restored.length, refreshCause: 'item',
          message: `Refreshment · restored ${restored.length} consumed Hand use${restored.length === 1 ? '' : 's'}` });
        break;
      }
      case 'rewinder': {
        const before = rewinderRestorableUses(this.state);
        for (const die of rosterDice(this.state)) for (const effect of effectiveEffects(die)) {
          const runtime = this.state.dieRoundState[die.id]?.effects[effect.id];
          if (!runtime) continue;
          if (effect.type === 'clockwork') runtime.clockworkRolls = 0;
          else if (rewindableCapacity(effect) > 0) runtime.invocationsRemaining = rewindableCapacity(effect);
        }
        this.commitImmediateItem(item, target, `Rewinder restored ${before} limited Effect use${before === 1 ? '' : 's'}`,
          { usesRestored: before });
        break;
      }
      case 'escapeRope':
        this.commitImmediateItem(item, target, this.state.participant?.referenceGoal ? 'Escaped the battle to Camp' : 'Escape Rope committed a no-Heart retreat',
          this.state.participant?.referenceGoal ? { escape:true } : { retreat:true });
        if (!this.state.participant?.referenceGoal) this.resolveBust('retreat');
        break;
      case 'cherryBomb': {
        const before = this.state.score;
        const goal = this.state.participant?.referenceGoal ?? this.state.target;
        const award = cherryBombScore(goal);
        this.commitImmediateItem(item, target, `Cherry Bomb awarded ${this.format(award)} direct Score`,
          { awardedScore: award.toString(), goal: goal.toString() });
        this.addScore(award, 'cherryBomb', `Cherry Bomb: round score +${this.format(award)}`, []);
        this.emit({ type: 'ITEM_SCORE_AWARDED', itemId: item.id, itemType: item.type, amount: award,
          itemState: 'resolved', itemDetails: { before: before.toString(), after: this.state.score.toString(),
            awardedScore: award.toString(), goal: goal.toString() },
          message: `Cherry Bomb direct Score ${this.format(before)} → ${this.format(this.state.score)}` });
        this.evaluate();
        break;
      }
      case 'lifeInsurance':
        this.commitActiveItem(item, { kind: 'lifeInsurance' }, target, 'Life Insurance armed for this Round');
        break;
      case 'hotIron':
        this.commitActiveItem(item, { kind: 'hotIron' }, target, 'Hot Iron armed for the next committed Hand');
        break;
      case 'discountCard':
        this.commitActiveItem(item, { kind: 'discountCard', shopVisitId: this.state.shop!.visitId! }, target,
          'Discount Card activated for this Camp visit', { shopVisitId: this.state.shop!.visitId! });
        break;
      case 'growthHormone': {
        const die = collectibleDieById(this.state, (target as Extract<ItemTarget, { kind: 'die' }>).dieId)!;
        const changes: string[] = [];
        for (const effect of die.effects) {
          const maximum = effectMaximumLevel(effect.type);
          if (maximum !== null && effect.level >= maximum) continue;
          const before = effect.level;
          effect.level++;
          changes.push(`${effect.type}:${before}->${effect.level}`);
        }
        reconcileDieRankPool(die);
        if (this.state.dieRoundState[die.id])
          this.state.dieRoundState[die.id] = normalizeDieRoundRuntime(die, this.state.dieRoundState[die.id]);
        syncActiveDiceProjection(this.state);
        this.commitImmediateItem(item, target, `Growth Hormone upgraded every eligible Effect on ${this.dieLabel(die.id)}`,
          { dieId: die.id, changes: changes.join(','), effectLevelsGained: changes.length });
        break;
      }
      case 'cloneMachine': {
        const original = collectibleDieById(this.state, (target as Extract<ItemTarget, { kind: 'die' }>).dieId)!;
        const destination = clonePlacement(this.state, original)!;
        const clone = structuredClone(original);
        clearBootlegCopy(clone);
        delete clone.blackMarketAppreciation;
        clone.id = this.state.diceInventory.nextDieId++;
        clone.effects = original.effects.map(effect => ({ ...structuredClone(effect), id: `${clone.id}:${effect.type}` }));
        clone.lineage = [...(original.lineage?.length ? original.lineage : [original.id]), clone.id];
        this.state.diceInventory.instances[clone.id] = clone;
        setSlotValue(this.state.diceInventory, destination, clone.id);
        if (destination.area === 'roster') this.state.dieRoundState[clone.id] = initialDieRoundRuntime(clone);
        syncActiveDiceProjection(this.state);
        this.commitImmediateItem(item, target, `Clone Machine duplicated die ${original.id} as die ${clone.id}`,
          { originalDieId: original.id, cloneDieId: clone.id, destination: `${destination.area}:${destination.index}` });
        break;
      }
      case 'andresHammer':
        this.commitActiveItem(item, { kind: 'andresHammer' }, target, "Andre's Hammer armed the next successful Forge");
        break;
      case 'infernoLure':
        this.commitActiveItem(item, { kind: 'infernoLure', factor: 1.65 }, target,
          'Inferno Lure armed ×1.65 perceived power', { factor: 1.65 });
        break;
      case 'hexerLure':
        this.commitActiveItem(item, { kind: 'hexerLure', simulatedRounds: 5 }, target,
          'Hexer Lure armed 5 simulated Rounds', { simulatedRounds: 5 });
        break;
      case 'firewood': {
        const flame = flameInstances(this.state).find(candidate => candidate.instanceId
          === (target as Extract<ItemTarget, { kind: 'ember' }>).flameInstanceId)!;
        const before = flame.investedGold;
        flame.investedGold = Math.min(100, before + 30);
        this.state.infernoProgress.recentAction = 'flame_invested';
        const completed = flame.investedGold === 100;
        if (completed) {
          flame.stage = 'bonfire';
          this.state.infernoProgress.recentAction = 'bonfire_created';
        }
        recalculateMaxCharge(this.state);
        const slot = flameSlotOf(this.state, flame.instanceId)!;
        this.state.stats.flameStokes.push({ round: this.state.round, slot, instanceId: flame.instanceId,
          flame: flame.type, amount: flame.investedGold - before, from: before, total: flame.investedGold,
          source: 'firewood' });
        this.commitImmediateItem(item, target, `Firewood Stoked ${FLAMES[flame.type].name} ${before} → ${flame.investedGold}`,
          { flameInstanceId: flame.instanceId, before, after: flame.investedGold, bonfireCompleted: completed });
        this.emitV2({ kind: 'flame_changed', change: { type: 'stoked', flame: flame.type,
          instanceId: flame.instanceId, slot, amount: flame.investedGold - before, from: before, to: flame.investedGold } });
        this.emit({ type: 'FLAME_INVESTED', flame: flame.type, amount: flame.investedGold - before,
          message: `Firewood Stoked ${FLAMES[flame.type].name}: ${before} → ${flame.investedGold} / 100` });
        if (completed) {
          this.emitV2({ kind: 'flame_changed', change: { type: 'bonfire_created', flame: flame.type,
            instanceId: flame.instanceId, slot } });
          this.emit({ type: 'BONFIRE_CREATED', flame: flame.type,
            message: `${FLAMES[flame.type].name} became a Bonfire · +10 Temper` });
          this.addTemper(10, 'bonfire', 'BONFIRE CREATED');
        }
        this.preserveFirewoodThroughRestore();
        break;
      }
    }
  }

  resolveAndresHammer(ordinaryCost: number): void {
    const item = activeItems(this.state, 'andresHammer')[0];
    if (!item) throw new Error("Andre's Hammer is not active.");
    removeItem(this.state, item.id);
    consumeItemInCheckpoint(this.state, item.id);
    this.emitItem(item, 'ITEM_RESOLVED', "Andre's Hammer completed a free Forge",
      undefined, { ordinaryCost, finalCost: 0 });
  }
  recordDiscountCardPurchase(listedPrice: number, pricePaid: number): void {
    const item = activeItems(this.state, 'discountCard')[0];
    if (!item || pricePaid >= listedPrice) return;
    this.emitV2({ kind: 'item_lifecycle', itemId: item.id, itemType: item.type,
      rarity: ITEMS[item.type].rarity, transition: 'applied',
      details: { ordinaryPrice: listedPrice, discountedPrice: pricePaid, goldSaved: listedPrice - pricePaid,
        shopVisitId: this.state.shop?.visitId ?? null } });
  }
  whenScored(dieId: number, snapshot: Face, hand: HandId, playSource: HandPlaySource, participation: 'selected' | 'hitchhiker'): void {
    void dieId; void snapshot; void hand; void playSource;
    void participation;
  }
  private applyScoringContribution(contribution: HandScoreContribution, occurrenceId: string): void {
    const { dieId, face, kind, role, amount, sourceDieIds } = contribution;
    applyHandContribution(this.handAccumulator!, contribution);
    if (kind === 'special' && contribution.effectType === 'bonus') this.handAccumulator!.bonusPips += amount;
    this.v2Hand?.pipsContributions.push({
      source: kind === 'base' ? 'die_base' : kind === 'special' ? 'special_die' : 'team_player',
      ...(contribution.exactHalfPips && {exactHalfPips: contribution.exactHalfPips}),
      amount, occurrenceId, dieId, face: face.rank, role, ...(contribution.effectType ? { effectType: contribution.effectType } : {}),
      ...(sourceDieIds?.length ? { sourceDieIds: [...sourceDieIds] } : {}),
    });
  }

  private scoringContributions(participant: ScoringParticipant, scoringDice: number,
    intent?: PlayIntent, includeTankBonus = true): HandScoreContribution[] {
    const die = this.collectible(participant.id);
    // Infected continues suppressing ordinary whole-die effects, but permanent
    // Cursed mechanics cannot be bypassed by exposing an infected face.
    const activeDie = die && !wholeDieEffectSuppressed(die) ? die : die && effectiveEffects(die).some(effect => isCursedEffect(effect.type))
      ? { ...die, bootlegCopy: undefined, effects: effectiveEffects(die).filter(effect => isCursedEffect(effect.type)) } : undefined;
    const curtainCall = intent?.source === 'freePlay' && this.curtainCallContext?.dieId === participant.id
      ? this.curtainCallContext : null;
    const selectedDice = intent?.playerSelectedDieIds.map(id => this.collectible(id))
      .filter((item): item is CollectibleDie => !!item && !wholeDieEffectSuppressed(item));
    return resolvedDiePipsContributions(participant, scoringDice, {
      die: activeDie,
      runtime: activeDie ? this.state.dieRoundState[activeDie.id] : undefined,
      selectedDice,
      playSource: intent?.source,
      curtainCallMultiplier: curtainCall?.multiplier,
      includeTankBonus, priorPips: this.handAccumulator?.currentPips, priorHalfPips: this.handAccumulator?.exactHalfPips,
    });
  }

  private resolveScoreOccurrence(occurrence: ScoreOccurrence, participants: ScoringParticipant[], tankBonusApplied: boolean): {
    additionalOccurrences: ScoreOccurrence[];
  } {
    const participant: ScoringParticipant = { id: occurrence.dieId, face: occurrence.face, role: occurrence.role };
    const { hand, playSource } = occurrence;
    void participants;
    this.whenScored(participant.id, participant.face, hand, playSource, participant.role);
    const collectible = this.collectible(participant.id);
    const hollow = collectible ? effectOf(collectible, 'hollow') : undefined;
    if (collectible && hollow) this.emitSpecial(collectible, hollow,
      `Hollow suppressed ${participant.face.rank} natural scoring Pips`, 'score');
    if (collectible && !wholeDieEffectSuppressed(collectible)) {
      const golden = effectOf(collectible, 'golden');
      const goldenRuntime = this.specialRuntime(collectible, 'golden');
      if (golden && goldenRuntime && goldenRuntime.goldenGoldEarned < golden.level * 3) {
        goldenRuntime.goldenGoldEarned++;
        this.addGold(1, `${this.dieLabel(collectible.id)} Golden: +1 Gold`, 'golden', collectible.id);
        this.emitSpecial(collectible, golden, `Golden earned 1 Gold (${goldenRuntime.goldenGoldEarned}/${golden.level * 3})`,
          'score', undefined, undefined, {}, true);
      }
      const workout = effectOf(collectible, 'workout');
      const workoutRuntime = this.specialRuntime(collectible, 'workout');
      if (workout && workoutRuntime) {
        const growth = CONFIG.workoutPipsPerScore * workout.level;
        const before = workoutRuntime.temporaryPips;
        workoutRuntime.temporaryPips += growth;
        this.emitSpecial(collectible, workout, `Workout future Pips ${before} → ${workoutRuntime.temporaryPips}`, 'score');
      }
      const vintage = effectOf(collectible, 'vintage');
      if (vintage) {
        const permanent = permanentEffectOf(collectible, 'vintage');
        const owned = permanent?.persistent.vintageAppreciation ?? 0;
        const before = owned + (collectible.copiedVintageAppreciation ?? 0);
        const gain = Math.max(0, Math.min(vintage.level, 90 * vintage.level - before));
        const permanentGain = permanent ? Math.min(gain, permanent.level, 90 * permanent.level - owned) : 0;
        if (permanent) permanent.persistent.vintageAppreciation += permanentGain;
        if (gain > permanentGain) collectible.copiedVintageAppreciation = (collectible.copiedVintageAppreciation ?? 0) + gain - permanentGain;
        this.emitSpecial(collectible, vintage, `Vintage appreciation ${before} → ${before + gain}`, 'score');
      }
      const tank = effectOf(collectible, 'tank');
      const tankRuntime = this.specialRuntime(collectible, 'tank');
      if (tankBonusApplied && tank && tankRuntime?.tankDeployed)
        this.emitSpecial(collectible, tank,
          `Tank applied +${CONFIG.tankScoringPips * tank.level} scoring Pips`, 'score');
    }
    return { additionalOccurrences: [] };
  }

  private decayFurnacesAfterPlay(): void {
    for (const die of rosterDice(this.state)) {
      if (wholeDieEffectSuppressed(die)) continue;
      const furnace = effectOf(die, 'furnace');
      const runtime = furnace ? this.specialRuntime(die, 'furnace') : undefined;
      if (!runtime || runtime.furnacePips <= 0) continue;
      runtime.furnacePips = Math.max(0, runtime.furnacePips - 1);
    }
  }

  /** Greedy commits once per participating die, in encounter order, before any Score occurrence. */
  private resolveGreedyBeforeScoring(participants: readonly ScoringParticipant[], playSource: HandPlaySource): void {
    for (const participant of participants) {
      const die = this.collectible(participant.id);
      const greedy = die ? effectOf(die, 'greedy') : undefined;
      if (!die || !greedy) continue;
      const account=this.state.participant?.hexer;
      if (account) {
        const funding=greedyFunding(greedy.level,account.available,this.state.gold,account.stolen);
        account.stolen+=funding.fromHuman;
        account.available-=funding.fromHuman;
        // Route both shares through the ordinary expenditure and Furnace resolver once.
        this.state.gold+=funding.fromHuman;
        if(funding.fromHuman || funding.reserve)
          account.charges.push({sequence:this.state.nextActionId,dieId:die.id,...funding});
      }
      const amount = Math.min(greedy.level, this.state.gold);
      if (amount <= 0) continue;
      const goldBefore = this.state.gold;
      this.spendRoundGold(amount, `${this.dieLabel(die.id)} Greedy consumed ${amount} Gold`, 'greedy');
      if (!wholeDieEffectSuppressed(die)) {
        const furnace = effectOf(die, 'furnace');
        const furnaceRuntime = furnace ? this.specialRuntime(die, 'furnace') : undefined;
        if (furnace && furnaceRuntime) {
          const fed = Math.min(amount, Math.max(0, CONFIG.furnaceMaxGoldPerRound - furnaceRuntime.furnaceGoldFed));
          if (fed > 0) {
            const before = furnaceRuntime.furnacePips;
            furnaceRuntime.furnaceGoldFed += fed;
            furnaceRuntime.furnacePips += fed * CONFIG.furnacePipsPerGoldPerLevel * furnace.level;
            this.emitSpecial(die, furnace, `Greedy fed Furnace ${fed} Gold; reserve ${before} → ${furnaceRuntime.furnacePips} Pips`,
              'greedy_shared_spend', undefined, undefined, { amount: fed });
          }
        }
        const vintage = effectOf(die, 'vintage');
        if (vintage) {
          const owned = permanentEffectOf(die, 'vintage');
          const before = (owned?.persistent.greedyVintageInvestment ?? 0) + (die.copiedVintageInvestment ?? 0);
          if (owned) owned.persistent.greedyVintageInvestment += amount;
          else die.copiedVintageInvestment = (die.copiedVintageInvestment ?? 0) + amount;
          this.emitSpecial(die, vintage,
            `Greedy-funded Vintage value ${before} → ${before + amount} Gold`,
            'greedy_shared_spend', undefined, undefined, { amount });
        }
      }
      this.feedGreaseTheEngine(amount, 'greedy_shared_spend', goldBefore, this.state.gold);
      if (playSource === 'manual' && this.state.interactiveFlames.briberyPendingGold > 0
        && flameByType(this.state, 'bribery')) {
        const room = Math.max(0, BRIBERY_ROUND_GOLD_CAP - this.state.interactiveFlames.briberyGoldSpentThisRound);
        const shared = Math.min(amount, room);
        if (shared > 0) {
          this.state.interactiveFlames.briberyGoldSpentThisRound += shared;
          this.state.interactiveFlames.briberyPendingGold += shared;
          this.emitV2({ kind: 'flame_action', flame: 'bribery', action: { type: 'bribery_invested', amount: shared,
            xMultPerGold: briberyXMultPerGold(flameByType(this.state, 'bribery')!.investedGold),
            goldSpentThisRound: this.state.interactiveFlames.briberyGoldSpentThisRound,
            pendingGold: this.state.interactiveFlames.briberyPendingGold,
            pendingFactor: briberyFactor(flameByType(this.state, 'bribery')!.investedGold,
              this.state.interactiveFlames.briberyPendingGold), goldBefore, goldAfter: this.state.gold } });
        }
      }
      this.emitSpecial(die, greedy, `Greedy consumed ${amount} Gold`, 'play', undefined, undefined,
        { amount, goldBefore, goldAfter: this.state.gold });
    }
  }

  private resolveScoreOccurrences(resolution: HandResolution): ScoringParticipant[] {
    const { intent, scoringParticipants } = resolution;
    const scoringDice = scoringParticipants.length;
    for (const participant of scoringParticipants) {
      const priorHalfPips = this.handAccumulator!.exactHalfPips;
      const runningPipsBefore = this.handAccumulator!.currentPips;
      const rootId = `${intent.id}:score:${participant.id}`;
      const root: ScoreOccurrence = {
        id: rootId,
        rootId,
        playId: intent.id,
        hand: intent.hand,
        playSource: intent.source,
        dieId: participant.id,
        face: participant.face,
        role: participant.role,
        cause: participant.role === 'hitchhiker' ? 'hitchhiker' : 'play_selection',
        originallySelected: intent.originalSelectedDieIds.includes(participant.id),
        playerSelected: intent.playerSelectedDieIds.includes(participant.id),
        additional: false,
        suppressedEffects: [],
      };
      let branches: ScoreOccurrence[] = [root];
      const collectible = this.collectible(participant.id);
      if (resolution.qualification.effects.some(effect => effect.effect === 'conjoined' && effect.dieId === participant.id)) {
        branches.push({ ...root, id: `${rootId}:conjoined`, cause: 'conjoined', additional: true });
      }
      const doubleTime = collectible && !wholeDieEffectSuppressed(collectible) ? effectOf(collectible, 'doubleTime') : undefined;
      if (doubleTime) branches = branches.flatMap((branch, branchIndex) => {
        const { guaranteed, chance } = doubleTimeScores(doubleTime.level, this.state.rulesRevision ?? 1);
        const extras = guaranteed + (chance > 0
          && probabilityCheck(this.eventRng('die.doubleTime.check', doubleTime.id), chance) ? 1 : 0);
        this.emitSpecial(collectible!, doubleTime, `Double Time created ${extras} additional Score${extras === 1 ? '' : 's'}`,
          'score', undefined, undefined, { amount: extras });
        return [branch, ...Array.from({ length: extras }, (_, index) => ({ ...branch,
          id: `${rootId}:double-time:${branchIndex + 1}:${index + 1}`, cause: 'double_time' as const,
          additional: true, suppressedEffects: [...branch.suppressedEffects, 'wholeDieDoubleTime' as const] }))];
      });
      const loneWolf = collectible && !wholeDieEffectSuppressed(collectible) ? effectOf(collectible, 'loneWolf') : undefined;
      if (loneWolf && intent.source === 'manual' && intent.playerSelectedDieIds.length === 1
        && intent.playerSelectedDieIds[0] === participant.id) branches = branches.flatMap((branch, branchIndex) =>
          [branch, ...Array.from({ length: loneWolf.level }, (_, index) => ({ ...branch,
            id: `${rootId}:lone-wolf:${branchIndex + 1}:${index + 1}`, cause: 'lone_wolf' as const, additional: true }))]);
      const jealous = collectible ? effectOf(collectible, 'jealous') : undefined;
      if (jealous) branches = branches.flatMap((branch, branchIndex) => [branch,
        ...Array.from({ length: jealous.level }, (_, index) => ({ ...branch,
          id: `${rootId}:jealous:${branchIndex + 1}:${index + 1}`, cause: 'jealous' as const, additional: true }))]);
      const components: ResolvedDiePips['components'] = [];
      for (const [occurrenceIndex, occurrence] of branches.entries()) {
        if (occurrence.cause === 'jealous' && collectible && jealous)
          this.emitSpecial(collectible, jealous, 'Jealous created an additional Score', 'score_retrigger');
        resolution.scoreOccurrences.push(occurrence);
        const scoreParticipant: ScoringParticipant = { id: occurrence.dieId, face: occurrence.face, role: occurrence.role };
        for (const contribution of this.scoringContributions(scoreParticipant, scoringDice, intent, occurrenceIndex === 0)) {
          this.applyScoringContribution(contribution, occurrence.id);
          if (contribution.effectType === 'kingpin' && collectible)
            this.emitSpecial(collectible, effectOf(collectible, 'kingpin')!, `Kingpin added ${decimalPips(contribution.exactHalfPips!)} PIPS`, 'score');
          components.push({ ...(contribution.exactHalfPips && { exactHalfPips: contribution.exactHalfPips }), occurrenceId: occurrence.id, kind: contribution.kind, amount: contribution.amount,
            ...(contribution.effectType ? { effectType: contribution.effectType } : {}),
            ...(contribution.sourceDieIds?.length ? { sourceDieIds: [...contribution.sourceDieIds] } : {}) });
        }
        this.resolveScoreOccurrence(occurrence, scoringParticipants, occurrenceIndex === 0);
      }
      const resolved: ResolvedDiePips = {
        resolutionId: `${intent.id}:pips:${participant.id}`,
        dieId: participant.id,
        role: participant.role,
        face: structuredClone(participant.face),
        occurrenceIds: branches.map(item => item.id),
        components,
        ...(this.handAccumulator!.exactHalfPips && {
          exactHalfPipsBefore: priorHalfPips ?? BigInt(runningPipsBefore * 2).toString(),
          exactHalfPipsAfter: this.handAccumulator!.exactHalfPips,
        }),
        totalPips: this.handAccumulator!.exactHalfPips
          ? numericPips(BigInt(this.handAccumulator!.exactHalfPips) - BigInt(priorHalfPips ?? runningPipsBefore * 2))
          : this.handAccumulator!.currentPips - runningPipsBefore,
        runningPipsBefore,
        runningPipsAfter: this.handAccumulator!.currentPips,
      };
      resolution.resolvedDicePips.push(resolved);
      this.v2Hand!.resolvedDicePips.push(structuredClone(resolved));
      this.emitWithPreviousBoard({ type: 'DIE_PIPS_RESOLVED', hand: intent.hand, dieIds: [participant.id], face: participant.face.rank,
        amount: resolved.totalPips, pips: resolved.runningPipsAfter, multiplier: this.handAccumulator!.currentMultiplier,
        playSource: intent.source, resolvedDiePips: structuredClone(resolved),
        message: `${this.dieLabel(participant.id)}${participant.role === 'hitchhiker' ? ' Hitchhiker' : ''} contributed ${this.format(resolved.totalPips)} Pips` });
      const brittle = collectible ? effectOf(collectible, 'brittle') : undefined;
      const brittleRuntime = collectible && brittle ? this.specialRuntime(collectible, 'brittle') : undefined;
      if (collectible && brittle && brittleRuntime && !brittleRuntime.brittleBroken) {
        brittleRuntime.brittleBroken = true;
        this.emitSpecial(collectible, brittle, 'Brittle broke after completing Hand participation', 'break');
        this.emit({ type: 'BRITTLE_BROKEN', dieIds: [collectible.id], dieType: 'brittle', dieLevel: brittle.level,
          effectInstanceId: brittle.id, message: `${this.dieLabel(collectible.id)} Brittle broke until Round end` });
      }
    }
    return [];
  }

  resolveJackpot(scoringDieIds: number[]): number {
    const scoring = new Set(scoringDieIds);
    let total = 0;
    for (const die of this.state.dice) {
      if (die.owner !== 'player') continue;
      const jackpot = effectOf(die, 'jackpot');
      const specialPayout = jackpot && !wholeDieEffectSuppressed(die) ? 3 * jackpot.level : 0;
      if (!specialPayout) continue;
      if (!scoring.has(die.id)) {
        this.log({ type: 'ABILITY_EVALUATED', dieType: 'jackpot', dieIds: [die.id], face: activeFace(die).rank,
          message: `${this.dieLabel(die.id)} Jackpot did not trigger: die did not score in winning hand` });
        continue;
      }
      this.addGold(specialPayout, `${this.dieLabel(die.id)} Jackpot: +${this.format(specialPayout)} Gold`, 'jackpot', die.id);
      this.emitSpecial(die, jackpot!, `Jackpot paid ${specialPayout} Gold`, 'winning_play');
      total += specialPayout;
    }
    if (total) this.log({ type: 'ABILITY_EVALUATED', dieType: 'jackpot', message: `Total Jackpot payout: +${this.format(total)} Gold` });
    return total;
  }

  private chargeFlameSource(flame: ChargeFlame): { investment: number; instanceId: FlameInstanceId } | null {
    const instance = flameByType(this.state, flame);
    return instance ? { investment: instance.investedGold, instanceId: instance.instanceId } : null;
  }
  private growCharge(flame: ChargeFlame, factorRequested: number,
    detail: string, dieIds?: number[], diagnostics?: import('./types').FlameActivationDiagnostics): number {
    const source = this.chargeFlameSource(flame);
    if (!source || factorRequested <= 1) return 0;
    const before = this.state.chargeXMult;
    const after = Number(Math.min(this.state.maxCharge, before * factorRequested).toFixed(12));
    const gain = Number((after - before).toFixed(12));
    const factorApplied = Number((after / Math.max(1, before)).toFixed(12));
    const factorLostToCap = Number(Math.max(0, factorRequested - factorApplied).toFixed(12));
    const order = this.state.chargeEvents.length + 1;
    this.emitV2({ kind: 'flame_charge_generated', flame, sourceInstanceId: source.instanceId, order,
      factorRequested, factorApplied, maxCharge: this.state.maxCharge, factorLostToCap,
      requested: Number((before * (factorRequested - 1)).toFixed(12)), gained: gain,
      lostToCap: Number(Math.max(0, before * factorRequested - after).toFixed(12)), before, after, diagnostics });
    this.state.chargeEvents.push({ order, sourceInstanceId: source.instanceId, sourceFlame: flame,
      factorRequested, factorApplied, before, after, maxCharge: this.state.maxCharge, factorLostToCap });
    if (gain <= 0) return 0;
    this.state.chargeXMult = after;
    this.state.stats.chargeGained = Number((this.state.stats.chargeGained + gain).toFixed(12));
    const flameDiagnostics = { ...diagnostics, chargeGained: gain, chargeFactorRequested: factorRequested,
      chargeFactorApplied: factorApplied, chargeMaximum: this.state.maxCharge, chargeFactorLostToCap: factorLostToCap };
    this.triggerFlame(flame, `${detail} · Charge ×${this.format(factorApplied)} → ×${this.format(after)}`, undefined, undefined,
      flameDiagnostics);
    this.emitWithPreviousBoard({ type: 'CHARGE_CHANGED', flame, dieIds, xMult: after, flameDiagnostics,
      message: `${FLAMES[flame].name}: Charge ×${this.format(factorApplied)} → ×${this.format(after)}` });
    return gain;
  }

  private feedGreaseTheEngine(amount: number, source: 'on_command' | 'greedy_shared_spend',
    goldBefore: number, goldAfter: number): number {
    const flame = this.chargeFlameSource('greaseTheEngine');
    if (!flame || flame.investment <= 0 || amount <= 0 || this.state.chargeXMult >= this.state.maxCharge - 1e-9) return 0;
    const spentBefore = this.state.interactiveFlames.greaseTheEngineGoldSpentThisRound;
    const chargeBefore = this.state.chargeXMult;
    const projection = greaseTheEngineFeedProjection(flame.investment, spentBefore, amount,
      chargeBefore, this.state.maxCharge);
    const accepted = projection.acceptedGold;
    if (accepted <= 0) return 0;
    const requested = projection.factor;
    const goldSpentThisRound = spentBefore + accepted;
    this.state.interactiveFlames.greaseTheEngineGoldSpentThisRound = goldSpentThisRound;
    const gained = this.growCharge('greaseTheEngine', requested,
      source === 'on_command' ? `paid ${accepted} Gold` : `received ${accepted} Gold from Greedy`, undefined,
      { goldCost: source === 'on_command' ? accepted : 0, goldBefore, goldAfter, chargeBefore,
        chargeRequested: requested });
    this.emitV2({ kind: 'flame_action', flame: 'greaseTheEngine', action: { type: 'grease_invested',
      amount: accepted, source, goldSpentThisRound, goldBefore, goldAfter, chargeBefore,
      chargeAfter: this.state.chargeXMult, chargeRequested: requested, chargeGained: gained,
      armed: this.state.chargeArmed } });
    return accepted;
  }

  private addMomentumCharge(hand: HandId): void {
    const source = this.chargeFlameSource('momentum');
    if (!source) return;
    this.growCharge('momentum', momentumChargeGain(source.investment), `${HANDS[hand].name} played`);
  }
  private applyPowerSurge(hand: HandId, isHighestLevelHand: boolean): void {
    const source = this.chargeFlameSource('powerSurge');
    if (!source || !isHighestLevelHand) return;
    const ratio = powerSurgeChargeMultiplier(source.investment);
    this.growCharge('powerSurge', ratio, `${HANDS[hand].name} multiplied current Charge by ${this.format(ratio)}`);
  }
  private advanceHandFamilyFlames(hand: HandId, appliedFactors: readonly import('./types').XMultFactor[]): void {
    const applied = new Set(appliedFactors.map(factor => factor.source));
    for (const id of HAND_FAMILY_FLAME_IDS) {
      const stage = this.state.handFamilyFlameStages[id];
      if (stage === 'setup' && hand === HAND_FAMILY_FLAMES[id].setup) {
        this.setHandFamilyFlameStage(id, 'payoff', 'setup_play', hand);
      } else if (stage === 'payoff' && hand === HAND_FAMILY_FLAMES[id].payoff && applied.has(id)) {
        this.setHandFamilyFlameStage(id, 'spent', 'payoff_play', hand);
      }
    }
  }
  private addPotentialEnergyCharge(snapshot: HandStartSnapshot, hand: HandId, source: HandPlaySource): void {
    const flame = this.chargeFlameSource('potentialEnergy');
    const ultimate = snapshot.ultimateHands[0];
    if (!flame || source !== 'manual' || !ultimate || !snapshot.ultimatePlayable || snapshot.ultimateHands.includes(hand)) return;
    this.growCharge('potentialEnergy', potentialEnergyChargeGain(flame.investment),
      `${HANDS[ultimate].name} was playable; ${HANDS[hand].name} played`, undefined,
      { ultimateHand: ultimate, alternativeHand: hand });
  }
  private addAllHandsOnDeckCharge(snapshot: HandStartSnapshot): void {
    const flame = this.chargeFlameSource('allHandsOnDeck');
    if (!flame || !snapshot.availablePlayableDieIds.length) return;
    const selected = new Set(snapshot.selectedDieIds);
    if (!snapshot.availablePlayableDieIds.every(id => selected.has(id))
      || selected.size !== snapshot.availablePlayableDieIds.length) return;
    const count = snapshot.availablePlayableDieIds.length;
    this.growCharge('allHandsOnDeck', allHandsOnDeckChargeGain(flame.investment, count),
      `all ${count} available dice Played`, snapshot.selectedDieIds,
      { availableDiceCount: count, playedDiceCount: snapshot.selectedDieIds.length });
  }
  private hotPotatoCandidates(): CollectibleDie[] {
    return activeEncounterDice(this.state).filter((die): die is CollectibleDie => die.owner === 'player');
  }
  private ensureHotPotatoTarget(): number | null {
    if (!flameByType(this.state, 'hotPotatoClock')) {
      this.state.interactiveFlames.hotPotatoDieId = null;
      return null;
    }
    const candidates = this.hotPotatoCandidates();
    const current = this.state.interactiveFlames.hotPotatoDieId;
    if (current !== null && candidates.some(die => die.id === current)) return current;
    const rng = this.eventRng('flame.hotPotato.target', flameByType(this.state, 'hotPotatoClock')?.instanceId ?? 'missing');
    const next = candidates.length ? candidates[randomIndex(rng, candidates.length)].id : null;
    this.state.interactiveFlames.hotPotatoDieId = next;
    return next;
  }
  private moveHotPotato(previous: number | null): number | null {
    const candidates = this.hotPotatoCandidates();
    if (!flameByType(this.state, 'hotPotatoClock') || !candidates.length) {
      this.state.interactiveFlames.hotPotatoDieId = null;
      return null;
    }
    const pool = candidates.length > 1 ? candidates.filter(die => die.id !== previous) : candidates;
    const rng = this.eventRng('flame.hotPotato.target', flameByType(this.state, 'hotPotatoClock')?.instanceId ?? 'missing');
    const next = pool[randomIndex(rng, pool.length)].id;
    this.state.interactiveFlames.hotPotatoDieId = next;
    return next;
  }
  private resolveHotPotatoPlay(targetBefore: number | null, playedDieIds: readonly number[]): void {
    const flame = this.chargeFlameSource('hotPotatoClock');
    if (!flame || targetBefore === null) return;
    const played = playedDieIds.includes(targetBefore);
    if (played) this.state.interactiveFlames.hotPotatoStreak = 0;
    else this.state.interactiveFlames.hotPotatoStreak++;
    const streak = this.state.interactiveFlames.hotPotatoStreak;
    const requested = played ? 1 : hotPotatoClockChargeGain(flame.investment, streak);
    const chargeBefore = this.state.chargeXMult;
    const gained = this.growCharge('hotPotatoClock', requested,
      `Hot Potato ${played ? 'was Played; streak reset' : `avoided for ${streak} consecutive Plays`}`,
      [...playedDieIds], { hotPotatoBefore: targetBefore, hotPotatoPlayed: played, hotPotatoStreak: streak,
        chargeBefore, chargeRequested: requested });
    const targetAfter = this.moveHotPotato(targetBefore);
    this.emitV2({ kind: 'flame_action', flame: 'hotPotatoClock', action: { type: 'hot_potato_play',
      targetBefore, played, streak, chargeRequested: requested, chargeGained: gained, targetAfter } });
  }
  private advanceMinigun(hand: HandId): void {
    if (!ownedFlameIds(this.state).has('minigun')) return;
    if (leftHand(hand)) {
      this.state.minigunLeftStreak = Math.min(6, this.state.minigunLeftStreak + 1);
      return;
    }
    const before = this.state.minigunLeftStreak;
    if (before <= 0) return;
    this.state.minigunLeftStreak = 0;
    this.emitV2({ kind: 'flame_runtime_changed', flame: 'minigun', change: 'streak_reset', hand,
      from: before, to: 0, reason: 'right_play' });
  }
  private setHandFamilyFlameStage(id: (typeof HAND_FAMILY_FLAME_IDS)[number],
    to: import('./types').HandFamilyFlameStage,
    reason: 'setup_play' | 'payoff_play' | 'scorecard_refresh' | 'marathon_reuse', hand?: HandId): void {
    const from = this.state.handFamilyFlameStages[id];
    if (!from || from === to) return;
    this.state.handFamilyFlameStages[id] = to;
    this.emitV2({ kind: 'flame_runtime_changed', flame: id, change: 'sequence_stage',
      ...(hand ? { hand } : {}), from, to, reason });
  }
  private resetSpentHandFamilyFlames(reason: 'scorecard_refresh' | 'marathon_reuse', availableSetupHand?: HandId): void {
    for (const id of HAND_FAMILY_FLAME_IDS) {
      if (this.state.handFamilyFlameStages[id] !== 'spent') continue;
      const setup = HAND_FAMILY_FLAMES[id].setup;
      if (availableSetupHand && setup !== availableSetupHand) continue;
      this.setHandFamilyFlameStage(id, 'setup', reason, setup);
    }
  }
  private applyFluxCapacitor(pulledMagneticFaces: number, dieIds: number[]): void {
    const source = this.chargeFlameSource('fluxCapacitor');
    if (!source || pulledMagneticFaces <= 0) return;
    const multiplier = fluxCapacitorChargeMultiplier(source.investment, pulledMagneticFaces);
    this.growCharge('fluxCapacitor', multiplier,
      `${this.format(pulledMagneticFaces)} Roll${pulledMagneticFaces === 1 ? '' : 's'} pulled by Magnetic dice`, dieIds,
      { availableDiceCount: pulledMagneticFaces });
  }
  private resolveRoll(intent: RollIntent, rolling: ReadonlySet<number>): RollResolution {
    const die = this.state.dice.find(item => item.id === intent.dieId)!;
    if (die.owner === 'player') reconcileDieRankPool(die);
    const beforePhysical = die.value;
    const before = activeFace(die).rank;
    const origin = structuredClone(activeFace(die));
    const collectible = die.owner === 'player' ? die : null;
    const specialAllowed = intent.context === 'gameplay' || intent.context === 'settle' || intent.context === 'wardenSetup';
    const ownEffectActive = !!collectible && !wholeDieEffectSuppressed(collectible);
    const forced = (controller: RollResolution['controller'], target: Rank, controllerDieId: number,
      locked = true): RollResolution | null => {
      const targetIndex = die.faces.findIndex(face => face.rank === target);
      if (targetIndex < 0) return null;
      const physicalFace = (targetIndex + 1) as Rank;
      return { intent, dieId: die.id, before, beforePhysical, physicalFace, value: target,
        weighted: false, attracted: false, controller, controllerDieId, locked, origin,
        specialDieType: collectible?.effects[0]?.type };
    };
    // Locked controller phase: Magic → Magnetic → Clockwork → deployed Tank → Boss → Random.
    // Weighted is applied only inside the final randomized physical-face selection.
    const magic = collectible && ownEffectActive ? effectOf(collectible, 'magic') : undefined;
    const magicRuntime = collectible ? this.specialRuntime(collectible, 'magic') : undefined;
    if (specialAllowed && intent.manual && collectible && magic && magicRuntime
      && intent.magicOutcome?.kind === 'rank' && magicRuntime.invocationsRemaining > 0) {
      const target = intent.magicOutcome.rank;
      const result = forced('magicDie', target, die.id);
      if (result) {
        this.spendInvocation(collectible, magic, `Magic forced Manual Reroll to ${target}`, 'roll_controller');
        return result;
      }
    }
    if (specialAllowed) {
      const magnetic = activeEncounterDice(this.state).find((candidate): candidate is CollectibleDie => candidate.owner === 'player'
        && hasEffect(candidate, 'magnetic') && !rolling.has(candidate.id) && !wholeDieEffectSuppressed(candidate)
        && (this.specialRuntime(candidate, 'magnetic')?.invocationsRemaining ?? 0) > 0
        && availableRanks(die).includes(activeFace(candidate).rank));
      if (magnetic) {
        const magneticEffect = requireEffect(magnetic, 'magnetic');
        const target = activeFace(magnetic).rank;
        const result = forced('magneticDie', target, magnetic.id, false)!;
        this.spendInvocation(magnetic, magneticEffect, `Magnetic forced ${this.dieLabel(die.id)} to ${target}`, 'external_roll_controller');
        return { ...result, attracted: true, specialDieType: magneticEffect.type };
      }
    }
    const clockwork = collectible && ownEffectActive ? effectOf(collectible, 'clockwork') : undefined;
    const clockworkRuntime = collectible ? this.specialRuntime(collectible, 'clockwork') : undefined;
    if (specialAllowed && collectible && clockwork && clockworkRuntime && intent.reroll
      && clockworkRuntime.clockworkRolls < 3 * clockwork.level) {
      const curseDefinedPool = !!effectOf(collectible, 'pandora') || !!effectOf(collectible, 'diminished');
      const target = curseDefinedPool
        ? die.faces[die.value >= die.faces.length ? 0 : die.value].rank
        : (before === 6 ? 1 : before + 1) as Rank;
      const result = forced('clockworkDie', target, die.id);
      if (result) {
        clockworkRuntime.clockworkRolls++;
        this.emitSpecial(collectible, clockwork, `Clockwork advanced ${before} → ${target} (${clockworkRuntime.clockworkRolls}/${3 * clockwork.level})`,
          'roll_controller');
        return result;
      }
    }
    const tank = collectible && ownEffectActive ? effectOf(collectible, 'tank') : undefined;
    const tankRuntime = collectible ? this.specialRuntime(collectible, 'tank') : undefined;
    if (specialAllowed && collectible && tank && tankRuntime?.tankDeployed && intent.reroll) {
      return { ...forced('tank', before, die.id)!, physicalFace: beforePhysical, intercepted: true };
    }
    const previousFaceExcluded = intent.excludeStartingFace;
    const weighted = specialAllowed && collectible && ownEffectActive ? effectOf(collectible, 'weighted') : undefined;
    const randomResult = rollPhysicalDie(die, this.eventRng('die.roll', die.id),
      previousFaceExcluded ? beforePhysical : undefined, weighted?.level);
    return {
      intent, dieId: die.id, before, beforePhysical,
      ...randomResult,
      attracted: false,
      controller: 'rng',
      origin, previousFaceExcluded,
      weightedBias: weighted ? { destinationWeight: randomResult.destinationWeight } : undefined,
    };
  }

  private applyPostRollReactions(batch: RollBatchIntent, results: RollResolution[]): void {
    const triggers: RollTrigger[] = [];
    let rollEventEmitted = false;
    for (const result of results) {
      const die = this.state.dice.find(item => item.id === result.dieId)!;
      const face = structuredClone(activeFace(die));
      if (result.intercepted) continue;
      const event = { type: 'DIE_ROLLED' as const, dieIds: [die.id], face: face.rank,
        rollSource: batch.manual ? 'manual_reroll' as const : 'automatic' as const,
        previousFace: result.before, resultFace: face.rank,
        sameFaceExcluded: batch.manual,
        message: `${this.dieLabel(die.id)} rolled: ${result.before} → ${face.rank}${result.controller === 'rng' && result.previousFaceExcluded ? ' · previous face excluded' : ''}` };
      if (rollEventEmitted) this.emitWithPreviousBoard(event); else this.emit(event);
      rollEventEmitted = true;
      if (die.owner === 'player') {
        const pandora = effectOf(die, 'pandora');
        if (pandora && face.rank > 6)
          this.emitSpecial(die, pandora, `Pandora's resolved rank ${face.rank}`, 'post_roll', undefined, undefined,
            { face: face.rank }, true);
        const diminished = effectOf(die, 'diminished');
        if (diminished)
          this.emitSpecial(die, diminished, `Diminished completed Roll on ${face.rank}`, 'post_roll', undefined, undefined,
            { face: face.rank }, true);
      }
      if ((batch.context === 'gameplay' || batch.context === 'wardenSetup') && face.rank === 3) {
        const source = this.chargeFlameSource('thirdRail');
        if (source) this.growCharge('thirdRail', thirdRailChargeGain(source.investment), `${this.dieLabel(die.id)} rolled a 3`, [die.id]);
      }
      const jumpingBean = die.owner === 'player' ? effectOf(die, 'jumpingBean') : undefined;
      const jumpingBeanNumber = die.owner === 'player' ? lowestAvailableRank(die) : undefined;
      const jumpingBeanRoll = batch.context === 'gameplay' || batch.context === 'settle';
      if (jumpingBeanRoll && die.owner === 'player' && jumpingBean && !wholeDieEffectSuppressed(die)
        && jumpingBeanNumber !== undefined && face.rank === jumpingBeanNumber) {
        const runtime = this.specialRuntime(die, 'jumpingBean');
        if (runtime && runtime.invocationsRemaining > 0) {
          const beforeUses = runtime.invocationsRemaining;
          runtime.invocationsRemaining--;
          this.emitSpecial(die, jumpingBean,
            `Jumping Bean rolled selected number ${face.rank}; use ${beforeUses} to ${runtime.invocationsRemaining}`,
            'post_roll', beforeUses, runtime.invocationsRemaining, { face: face.rank });
          triggers.push({ dieId: die.id, face, kind: 'jumpingBean', rerollEventId: batch.id,
            selectedNumber: jumpingBeanNumber });
        }
      }
    }
    const attracted = results.filter(result => result.attracted);
    if (attracted.length && batch.context === 'gameplay')
      this.applyFluxCapacitor(attracted.length, attracted.map(result => result.dieId));
    this.queue.push(...triggers);
  }

  rollBatch(dieIds: number[], reason: string, context: RollContext, _excludeStartingFace = false,
    reasonId: RollReason = 'other', reuseOpeningBoard = false, magicChoices: readonly MagicRerollChoice[] = []): RollBatchEvent | null {
    const requestedIds = orderDieIdsByEncounter(this.state, [...new Set(dieIds)]);
    const eligibleDice = context === 'wardenSetup' ? rosterDice(this.state) : activeEncounterDice(this.state);
    const available = new Set(eligibleDice.map(die => die.id));
    let ids = (context === 'gameplay' || context === 'settle' || context === 'wardenSetup')
      ? requestedIds.filter(id => available.has(id)) : requestedIds;
    if (!ids.length) return null;
    const batchId = `${this.state.historyV2TimelineId}:${this.state.round}:${this.state.nextActionId}:${this.state.nextHistorySeq}`;
    const batch = createRollBatchIntent(batchId, ids, reason, context, reasonId, magicChoices);
    const restrained: number[] = [];
    const spend = batch.manual ? this.v2ManualSpend : null;
    if (batch.manual) {
      this.v2ManualSpend = null;
      ids = ids.filter(id => {
        const die = this.collectible(id);
        const restraints = die && heavyRestraints(this.state, die);
        if (!die || !restraints) return true;
        restrained.push(id);
        this.spendInvocation(die, requireEffect(die, 'heavyCargo'),
          `Heavy Cargo released a restraint · ${restraints - 1} remaining`, 'cargo_release');
        return false;
      });
      batch.dieIds = [...ids];
      this.resolveCurtainCallsBeforeManualReroll(batch);
      const stillAvailable = new Set(activeEncounterDice(this.state).map(die => die.id));
      ids = ids.filter(id => stillAvailable.has(id));
      batch.dieIds = [...ids];
    }
    const parentSeq = this.v2ParentSeq;
    this.v2ParentSeq = undefined;
    if (!ids.length) {
      const skipped = this.emitV2({ kind: 'roll_batch', parentSeq, reason: reasonId,
        context: context === 'wardenSetup' ? 'warden_setup' : context === 'flameSelection' ? 'flame_selection' : context,
        dieIds: [], heldDieIds: restrained, spend, effects: [], results: [] });
      return skipped.kind === 'roll_batch' ? skipped : null;
    }
    this.v2Roll = { effects: [] };
    const openingEventId = this.state.nextPlaybackEventId;
    const openingEvent = { type: 'DICE_REROLL_STARTED' as const, dieIds: ids, rollReason: reasonId,
      message: `${reason}: ${ids.map(id => this.dieLabel(id)).join(', ')}` };
    if (reuseOpeningBoard) this.emitWithPreviousBoard(openingEvent); else this.emit(openingEvent);
    const rolling = new Set(ids);
    const results = ids.map(dieId => this.resolveRoll(createRollIntent(batch, dieId), rolling));
    const magician = !this.state.bossSilenced && this.state.boss?.type === 'magician' ? this.state.boss : null;
    const finalOpportunity = (reasonId === 'manual' || reasonId === 'post_hand')
      && magician && magician.completedHands.length < magician.calledHands.length
      && !hasLegalManualReroll(this.state) && currentlyPlayableManualHands(this.state).length === 0;
    if (finalOpportunity) {
      const outstanding = magician.calledHands.filter(hand => !magician.completedHands.includes(hand))
        .map(hand => HANDS[hand].rank!).filter((rank): rank is Rank => rank !== undefined);
      // The Magician's last-opportunity correction is a boss override, so it
      // may replace either an ordinary RNG result or a deployed Tank hold.
      const candidates = results.flatMap((result, resultIndex) => (result.controller === 'rng' && !result.intercepted)
        || (result.controller === 'tank' && result.intercepted)
        ? this.state.dice.find(die => die.id === result.dieId)!.faces.flatMap((face, faceIndex) =>
          outstanding.includes(face.rank) && (!batch.manual || faceIndex + 1 !== result.beforePhysical)
            ? [{ resultIndex, faceIndex, rank: face.rank }] : []) : []);
      if (candidates.length) {
        const rng = this.eventRng('boss.magician.correction', 'magician');
        const eligibleRanks = outstanding.filter(rank => candidates.some(item => item.rank === rank));
        const chosenRank = eligibleRanks[randomIndex(rng, eligibleRanks.length)];
        const matching = candidates.filter(item => item.rank === chosenRank);
        const chosen = matching.length ? matching[randomIndex(rng, matching.length)] : candidates[randomIndex(rng, candidates.length)];
        const bossResult = { ...results[chosen.resultIndex], physicalFace: chosen.faceIndex + 1 as Rank,
          value: chosen.rank, weighted: false, weightedBias: undefined, controller: 'rng' as const };
        delete bossResult.controllerDieId;
        delete bossResult.locked;
        delete bossResult.intercepted;
        results[chosen.resultIndex] = bossResult;
      }
    }
    for (const result of results) {
      if (!result.intercepted) continue;
      const die = this.collectible(result.dieId);
      const tank = die ? effectOf(die, 'tank') : undefined;
      if (die && tank) this.emitSpecial(die, tank, `Tank blocked the Roll and held ${result.before}`, 'reroll_intercept');
    }
    for (const result of results) if (!result.intercepted)
      this.state.dice.find(item => item.id === result.dieId)!.value = result.physicalFace;
    const openingPlaybackEvent = this.events.find(event => event.id === openingEventId);
    if (openingPlaybackEvent) openingPlaybackEvent.rollResults = results.map(result => ({
      dieId: result.dieId,
      resultFace: activeFace(this.state.dice.find(item => item.id === result.dieId)!).rank,
      controller: result.controller,
      ...(result.controllerDieId === undefined ? {} : { controllerDieId: result.controllerDieId }),
      weighted: !!result.weightedBias,
      attracted: result.attracted,
      ...(result.intercepted === undefined ? {} : { intercepted: result.intercepted }),
    }));
    if (reasonId === 'initial_round' || reasonId === 'warden_opening') placePrey(this.state);
    else if ((context === 'gameplay' || context === 'settle') && results.some(result => !result.intercepted)) trackPrey(this.state, true);
    this.applyPostRollReactions(batch, results);
    const effects = this.v2Roll.effects;
    this.v2Roll = null;
    const magneticAnchors = results.flatMap(result =>
      result.controller === 'magneticDie' && result.controllerDieId !== undefined ? [result.controllerDieId] : []);
    const emitted = this.emitV2({ kind: 'roll_batch', parentSeq, reason: reasonId,
      context: context === 'wardenSetup' ? 'warden_setup' : context === 'flameSelection' ? 'flame_selection' : context,
      dieIds: ids, heldDieIds: [...new Set([...restrained, ...magneticAnchors])], spend, effects,
      results: results.map(result => {
        const die = this.state.dice.find(item => item.id === result.dieId)!;
        return { dieId: result.dieId, beforePhysicalFace: result.beforePhysical, afterPhysicalFace: result.physicalFace,
          beforeFace: result.before, afterFace: activeFace(die).rank,
          previousFaceExcluded: batch.manual,
          weighted: result.weightedBias ?? null,
          magneticAnchorIds: result.attracted
            ? result.controllerDieId !== undefined ? [result.controllerDieId] : []
            : [], controller: result.controller,
          ...(result.controllerDieId === undefined ? {} : { controllerDieId: result.controllerDieId }),
          ...(result.locked === undefined ? {} : { locked: result.locked }),
          ...(result.intercepted === undefined ? {} : { intercepted: result.intercepted }),
          };
      }) });
    if (emitted.kind !== 'roll_batch') throw new Error('Roll resolution did not emit a roll batch.');
    const event = emitted;
    this.lastV2RollSeq = event.seq;
    if (event.kind === 'roll_batch') this.trace({ kind: 'roll_batch', reason: reasonId, dieIds: [...ids],
      results: event.results.map(result => ({ dieId: result.dieId, before: result.beforeFace, after: result.afterFace })) });
    return event;
  }
  drain(): void {
    while (this.queue.length) {
      const item = this.queue.shift()!;
      if (item.kind === 'jumpingBean') {
        const { hand } = freePlayRankScoringDefinition(item.selectedNumber, encounterHandIds(this.state));
        this.v2ParentSeq = this.lastV2RollSeq;
        const result = this.play(hand, [item.dieId], 'jumpingBean');
        this.emit({ type: 'JUMPING_BEAN_FREE_PLAY', dieType: 'jumpingBean', hand, dieIds: [item.dieId],
          playSource: 'jumpingBean', handConsumed: false,
          message: `Jumping Bean ${item.selectedNumber}: Free Played ${HANDS[hand].name}; automatic follow-up Roll` });
        const followup = this.rollBatch([item.dieId], 'Jumping Bean automatic follow-up Roll', 'gameplay', false,
          'jumping_bean_followup', true);
        if (result.beanRecordIndex !== null && followup)
          this.state.stats.jumpingBeanFreePlays[result.beanRecordIndex].followupRerolled = true;
      }
    }
  }

  private resolveCurtainCallsBeforeManualReroll(batch: RollBatchIntent): void {
    for (const dieId of batch.dieIds) {
      const die = this.collectible(dieId);
      const curtainCall = die ? effectOf(die, 'freePlay') : undefined;
      if (!die || !curtainCall || wholeDieEffectSuppressed(die) || isBrittleBroken(die, this.state.dieRoundState[die.id])) continue;
      const face = structuredClone(activeFace(die));
      const { hand } = freePlayRankScoringDefinition(face.rank, encounterHandIds(this.state));
      const detail = `Curtain Call before Manual Reroll · Free Played ${HANDS[hand].name} · ×${curtainCall.level} die Pips`;
      this.emitSpecial(die, curtainCall, detail, 'manual_reroll', undefined, undefined, { face: face.rank });
      this.curtainCallContext = { dieId, multiplier: curtainCall.level, manualRerollEventId: batch.id };
      try {
        this.play(hand, [dieId], 'freePlay');
      } finally {
        this.curtainCallContext = null;
      }
      this.emit({ type: 'JUMPING_BEAN_FREE_PLAY', dieType: 'freePlay', hand, dieIds: [dieId], face: face.rank,
        playSource: 'freePlay', handConsumed: false,
        message: `Curtain Call Free Played ${HANDS[hand].name} at ×${curtainCall.level} die Pips before Manual Reroll` });
    }
  }

  private advanceHotStreak(hand: HandId, _scoringIds: number[]): void {
    if (this.state.hotStreakGoal !== hand) return;
    const qualified = flameByType(this.state, 'hotStreak') !== null;
    if (qualified) { this.state.hotStreakCharges++; this.state.stats.hotStreakCharges++; }
    let index = HOT_STREAK_SEQUENCE.indexOf(hand) + 1;
    const available = new Set(availableHandIds(this.state));
    while (index < HOT_STREAK_SEQUENCE.length
      && (!available.has(HOT_STREAK_SEQUENCE[index]) || this.state.consumed.includes(HOT_STREAK_SEQUENCE[index]))) {
      if (this.state.consumed.includes(HOT_STREAK_SEQUENCE[index]))
        this.state.stats.hotStreakSkippedHands.push({ round: this.state.round, hand: HOT_STREAK_SEQUENCE[index] });
      index++;
    }
    this.state.hotStreakGoal = HOT_STREAK_SEQUENCE[index] ?? null;
    this.emitV2({ kind: 'flame_sequence', flame: 'hotStreak', stepIndex: index - 1,
      requiredHandBefore: hand, playedHand: hand, advanced: true,
      factorApplied: qualified ? hotStreakMultiplier(flameByType(this.state, 'hotStreak')?.investedGold ?? 0,
        this.state.hotStreakCharges) : undefined,
      newRequiredHand: this.state.hotStreakGoal, completed: this.state.hotStreakGoal === null, playSource: 'manual' });
    this.emit({ type: 'HOT_STREAK_CHANGED', flame: 'hotStreak', hand, amount: this.state.hotStreakCharges,
      message: `Hot Streak ${qualified ? `gained charge ${this.format(this.state.hotStreakCharges)}` : 'advanced without charge'}; next ${this.state.hotStreakGoal ? HANDS[this.state.hotStreakGoal].name : 'complete'}` });
  }
  private issueCallerCall(previous?: HandId): void {
    if (this.state.bossSilenced) return;
    const boss = this.state.boss;
    if (boss?.type !== 'caller' || boss.penaltyDue) return;
    boss.manualHandsPlayed ??= Math.max(0, 3 - boss.playsRemaining);
    boss.callDeadline ??= boss.manualHandsPlayed + boss.playsRemaining;
    const available = new Set(availableHandIds(this.state));
    let candidates = CALLER_HAND_POOL.filter(hand => available.has(hand) && !this.state.consumed.includes(hand)
      && handIsPhysicallyAttainable(hand, rosterDice(this.state).length));
    if (previous && candidates.length > 1) candidates = candidates.filter(hand => hand !== previous);
    if (!candidates.length) return;
    boss.calledHand = candidates[randomIndex(this.eventRng('boss.caller.call', 'caller'), candidates.length)];
    boss.callDeadline += 3;
    boss.playsRemaining = Math.max(0, boss.callDeadline - boss.manualHandsPlayed);
    boss.satisfied = false;
    boss.satisfyingSource = null;
    this.emit({ type: 'CALLER_CALLED', boss: 'caller', hand: boss.calledHand, amount: boss.playsRemaining,
      message: `${this.challengeName('The Caller')} demands ${HANDS[boss.calledHand].name} by manual hand ${this.format(boss.callDeadline)}` });
  }
  private resolveCallerCall(hand: HandId, source: HandPlaySource): void {
    if (this.state.bossSilenced) return;
    const boss = this.state.boss;
    if (boss?.type !== 'caller') return;
    // A genuine follow-up in the deadline package can still answer the demand.
    if (boss.penaltyDue) {
      if (source === 'manual' || hand !== boss.calledHand) return;
      delete boss.penaltyDue;
      boss.callsMissed = Math.max(0,(boss.callsMissed ?? 0)-1);
    }
    boss.manualHandsPlayed ??= Math.max(0, 3 - boss.playsRemaining);
    boss.callDeadline ??= boss.manualHandsPlayed + boss.playsRemaining;
    const previous = boss.calledHand;
    if (source === 'manual') {
      boss.manualHandsPlayed++;
      boss.playsRemaining = Math.max(0, boss.callDeadline - boss.manualHandsPlayed);
    }
    if (hand === boss.calledHand) {
      boss.satisfied = true;
      boss.satisfyingSource = source;
      boss.callsCompleted = (boss.callsCompleted ?? 0) + 1;
      this.state.stats.callerEvents.push({ round: this.state.round, attempt: this.state.roundAttemptNumber,
        calledHand: boss.calledHand, playsRemaining: boss.playsRemaining, satisfied: true, source, expired: false });
      this.emit({ type: 'CALLER_CHANGED', boss: 'caller', hand, playSource: source,
        message: `${HANDS[hand].name} answered ${this.challengeName('The Caller')}${source === 'jumpingBean' ? ' via Jumping Bean' : ''}` });
      this.issueCallerCall(previous);
      return;
    }
    if (source === 'jumpingBean') return;
    const expired = boss.manualHandsPlayed >= boss.callDeadline;
    this.state.stats.callerEvents.push({ round: this.state.round, attempt: this.state.roundAttemptNumber,
      calledHand: boss.calledHand, playsRemaining: boss.playsRemaining, satisfied: false, source, expired });
    this.emit({ type: 'CALLER_CHANGED', boss: 'caller', hand, playSource: source, amount: boss.playsRemaining,
      message: `${HANDS[hand].name} did not answer ${HANDS[boss.calledHand].name} · ${this.format(Math.max(0, boss.playsRemaining))} plays remain` });
    if (!expired) return;
    boss.callsMissed = (boss.callsMissed ?? 0) + 1;
    if(this.state.participant){
      boss.penaltyDue=true;
      return;
    }
    if (reachedRoundGoal(this.state)) {
      this.emit({ type: 'CALLER_CHANGED', boss: 'caller', amount: 0,
        message: `${this.challengeName('The Caller')} missed call, but the scored hand cleared the encounter before the penalty.` });
      return;
    }
    const before = this.state.score;
    const after = roundPositiveScoreHalf(before);
    const penalty = after - before;
    if (penalty) this.addScore(penalty, 'boss', `${this.challengeName('The Caller')} missed call: ${this.format(before)} → ${this.format(after)}`, [], undefined);
    else this.emit({ type: 'CALLER_CHANGED', boss: 'caller', amount: 0, message: `${this.challengeName('The Caller')} missed call; round score remains 0` });
    this.issueCallerCall(previous);
  }

  private advanceMarathon(hand: HandId, source: HandPlaySource): void {
    if (this.state.bossSilenced) return;
    const boss = this.state.boss;
    if (boss?.type !== 'marathon' || boss.share || source !== 'manual') return;
    const reusedHands: HandId[] = [];
    for (const id of availableHandIds(this.state)) {
      const remaining = boss.cooldowns[id];
      if (!remaining) continue;
      if (remaining <= 1) { delete boss.cooldowns[id]; reusedHands.push(id); }
      else boss.cooldowns[id] = remaining - 1;
    }
    for (const reused of reusedHands) this.resetSpentHandFamilyFlames('marathon_reuse', reused);
    boss.cooldowns[hand] = 6;
    this.emit({ type: 'BOSS_HAND_CHANGED', boss: 'marathon', hand, amount: 6,
      message: `${HANDS[hand].name} entered a 6-play cooldown` });
  }

  private refreshScorecardIfFilled(): boolean {
    // Marathon owns hand availability through cooldowns, not ordinary Used state.
    if (!this.state.silencerUsed && this.state.boss?.type === 'marathon' && !this.state.boss.share) return false;
    const cycle = new Set(this.state.scorecardCycleConsumed);
    const relevantHands = scorecardCycleRelevantHands(this.state);
    if (!relevantHands.length || !relevantHands.every(hand => cycle.has(hand))) return false;
    const encounterLocks = !this.state.bossSilenced && this.state.boss?.type === 'neglected' && !this.state.boss.restored
      ? this.state.boss.neglectedHands : [];
    this.state.consumed = [...encounterLocks];
    this.state.scorecardCycleConsumed = [];
    this.resetSpentHandFamilyFlames('scorecard_refresh');
    this.resetCompletedFullSequences();
    this.addTemper(2, 'boardRefresh', 'BOARD REFRESH');
    this.emit({ type: 'SCORECARD_REFRESHED', amount: 2, refreshCause: 'all_hands_used', message: 'BOARD REFRESH \u00b7 +2 TEMPER \u00b7 all Hands refreshed' });
    return true;
  }

  private resolveQuickdraw(hand: HandId, _source: HandPlaySource): void {
    if (this.state.bossSilenced) return;
    const boss = this.state.boss;
    if (boss?.type !== 'quickdraw' || !rightHand(hand)) return;
    const first = !boss.rightShotUsed;
    boss.rightShotUsed = true;
    boss.playedRightHand = hand;
    this.emit({ type: 'BOSS_HAND_CHANGED', boss: 'quickdraw', hand,
      message: first ? `${HANDS[hand].name} used ${this.challengeName('Quickdraw')}'s full-value Right Play`
        : `${HANDS[hand].name} scored with ${this.challengeName('Quickdraw')} ×0.25` });
  }
  private advanceProgressiveFlames(hand: HandId, source: HandPlaySource): void {
    for (const id of ['topDown', 'countDown'] as const satisfies readonly ProgressiveSequenceFlame[]) {
      const flame = flameByType(this.state, id);
      if (!flame) continue;
      const definition = PROGRESSIVE_FLAME_SEQUENCES[id];
      const before = Math.max(0, Math.min(definition.hands.length, this.state.progressiveFlames[id]));
      const required = definition.hands[before] ?? null;
      const advanced = required === hand;
      let after = before;
      if (advanced) {
        after++;
        const available = new Set(availableHandIds(this.state));
        while (after < definition.hands.length
          && (!available.has(definition.hands[after]) || this.state.consumed.includes(definition.hands[after]))) after++;
        this.state.progressiveFlames[id] = after;
      }
      this.emitV2({ kind: 'flame_sequence', flame: id, stepIndex: before,
        requiredHandBefore: required, playedHand: hand, advanced,
        ...(advanced ? { factorApplied: progressiveSequenceMultiplier(id, flame.investedGold, before) } : {}),
        newRequiredHand: definition.hands[after] ?? null, completed: after >= definition.hands.length,
        playSource: source });
    }
  }

  private resetCompletedFullSequences(): void {
    if (this.state.hotStreakGoal === null && flameByType(this.state, 'hotStreak')) {
      this.state.hotStreakGoal = HOT_STREAK_SEQUENCE[0];
      this.state.hotStreakCharges = 0;
      this.emitV2({ kind: 'flame_sequence', flame: 'hotStreak', stepIndex: HOT_STREAK_SEQUENCE.length,
        requiredHandBefore: null, playedHand: null, advanced: false, newRequiredHand: HOT_STREAK_SEQUENCE[0],
        completed: false, resetReason: 'scorecard_refresh' });
    }
    for (const id of ['topDown', 'countDown'] as const satisfies readonly ProgressiveSequenceFlame[]) {
      const sequence = PROGRESSIVE_FLAME_SEQUENCES[id];
      if (!flameByType(this.state, id) || this.state.progressiveFlames[id] < sequence.hands.length) continue;
      this.state.progressiveFlames[id] = 0;
      this.emitV2({ kind: 'flame_sequence', flame: id, stepIndex: sequence.hands.length,
        requiredHandBefore: null, playedHand: null, advanced: false, newRequiredHand: sequence.hands[0],
        completed: false, resetReason: 'scorecard_refresh' });
    }
  }

  private resolvePendulum(hand: HandId): void {
    if (this.state.bossSilenced || this.state.boss?.type !== 'pendulum') return;
    const section = leftHand(hand) ? 'left' : 'right';
    if (section !== this.state.boss.requestedSection) {
      this.emit({ type: 'BOSS_HAND_CHANGED', boss: 'pendulum', hand, amount: .5,
        bossState: `remained_${this.state.boss.requestedSection}`,
        message: `${HANDS[hand].name} missed the requested ${this.state.boss.requestedSection.toUpperCase()} section · Pendulum ×0.5` });
      return;
    }
    this.state.boss.requestedSection = section === 'left' ? 'right' : 'left';
    this.state.boss.switches++;
    this.emit({ type: 'BOSS_HAND_CHANGED', boss: 'pendulum', hand, amount: 1,
      bossState: `requested_${this.state.boss.requestedSection}`,
      message: `${HANDS[hand].name} satisfied The Pendulum · now requests ${this.state.boss.requestedSection.toUpperCase()}` });
  }

  private flyFactor(hand: HandId, source: HandPlaySource): number {
    if (this.state.bossSilenced) return 1;
    const boss = this.state.boss;
    if (boss?.type !== 'fly' || boss.caught) return 1;
    if (source === 'manual' && hand === boss.flyHand) {
      boss.caught = true;
      boss.flyHand = null;
      this.emit({ type: 'BOSS_HAND_CHANGED', boss: 'fly', hand, amount: 1, bossState: 'caught',
        message: `The Fly was caught on ${HANDS[hand].name}; this hand scores at full value` });
      return 1;
    }
    return .5;
  }

  private moveFly(): void {
    if (this.state.bossSilenced) return;
    const boss = this.state.boss;
    if (boss?.type !== 'fly' || boss.caught || boss.flyHand === null) return;
    const previous = boss.flyHand;
    const activeDice = activeEncounterDice(this.state);
    boss.mercyActive ||= this.state.manualRerollsRemaining === 0
      || availableLeftHandIds(this.state).filter(hand => this.state.consumed.includes(hand)).length >= 4;
    const rightHands = availableRightHandIds(this.state);
    let candidates = rightHands.filter(hand => !unavailableEncounterHands(this.state).includes(hand)
      && handIsPhysicallyAttainable(hand, activeDice.length));
    if (boss.mercyActive) {
      const qualified = handOptions(activeDice, unavailableEncounterHands(this.state), [], this.state.dieRoundState)
        .filter(option => rightHands.includes(option.id) && !option.consumed && candidates.includes(option.id))
        .map(option => option.id);
      if (qualified.length) candidates = qualified;
    }
    if (candidates.length > 1) candidates = candidates.filter(hand => hand !== previous);
    if (!candidates.length) { boss.flyHand = null; return; }
    boss.flyHand = candidates[randomIndex(this.fixedRng('boss.fly.move', this.state.round,
      this.state.roundAttemptNumber, boss.moves + 1), candidates.length)];
    boss.moves++;
    this.emit({ type: 'BOSS_HAND_CHANGED', boss: 'fly', hand: boss.flyHand, bossState: 'target',
      message: `The Fly moved from ${HANDS[previous].name} to ${HANDS[boss.flyHand].name}` });
  }

  private resolveMiniBossHand(hand: HandId): boolean {
    if (this.state.bossSilenced) return false;
    const boss = this.state.boss;
    if (!boss) return false;
    if (boss.type === 'capitalReturn' && !this.state.treasury && rightHand(hand)) {
      const lost = Math.min(1, this.state.gold);
      this.state.gold -= lost;
      this.emit({ type: 'BOSS_HAND_CHANGED', boss: boss.type, hand, amount: lost,
        message: `Capital Return charged ${this.format(lost)} Gold for ${HANDS[hand].name}` });
    }
    if (boss.type === 'mugger' && !boss.spent && hand === boss.hiddenHand) {
      const stolen = Math.min(5, this.state.gold);
      this.state.gold -= stolen;
      boss.spent = true;
      boss.revealedHand = hand;
      this.emit({ type: 'BOSS_HAND_CHANGED', boss: boss.type, hand, amount: stolen,
        message: `The Mugger revealed ${HANDS[hand].name} and stole ${this.format(stolen)} Gold` });
    }
    if (boss.type !== 'magician' || boss.returned || !boss.calledHands.includes(hand)
      || boss.completedHands.includes(hand)) return false;
    boss.completedHands.push(hand);
    this.emit({ type: 'BOSS_HAND_CHANGED', boss: boss.type, hand, amount: boss.completedHands.length,
      message: `${this.challengeName('The Magician')} call completed: ${HANDS[hand].name} (${this.format(boss.completedHands.length)} / 3)` });
    if (boss.completedHands.length < boss.calledHands.length) return false;
    const die = boss.missingDieId === null ? undefined : this.state.dice.find(item => item.id === boss.missingDieId);
    if (!die) throw new Error('The Magician could not return its missing die.');
    boss.returned = true;
    this.emit({ type: 'BOSS_HAND_CHANGED', boss: boss.type, dieIds: [die.id],
      message: `${this.challengeName('The Magician')} returned ${this.dieLabel(die.id)}` });
    this.rollBatch([die.id], `${this.challengeName('The Magician')} return roll`, 'gameplay', false, 'magician_return');
    return true;
  }

  private restoreMagicianDie(): void {
    const boss = this.state.boss;
    if (boss?.type !== 'magician' || boss.returned) return;
    boss.returned = true;
  }

  private jugglerExtraReroll(hand: HandId, source: HandPlaySource,
    alreadyRolling: ReadonlySet<number>): number | null {
    if (source !== 'manual' || this.state.bossSilenced
      || this.state.boss?.type !== 'juggler' || !leftHand(hand)) return null;
    const eligible = activeEncounterDice(this.state).filter(die => die.owner === 'player')
      .map(die => die.id).filter(id => !alreadyRolling.has(id));
    if (!eligible.length) return null;
    const dieId = eligible[randomIndex(this.eventRng('boss.juggler.extraRoll', 'juggler'), eligible.length)];
    this.emit({ type: 'BOSS_HAND_CHANGED', boss: 'juggler', hand, dieIds: [dieId], bossState: 'triggered',
      message: `${this.challengeName('The Juggler')} added ${this.dieLabel(dieId)} to the Roll after ${HANDS[hand].name}` });
    return dieId;
  }

  private resolveHandScore(resolution: HandResolution, handStart: HandStartSnapshot, handLevel: number,
    chargeEventsAtHandStart: import('./types').ChargeGrowthRecord[]) {
    const { hand, source: playSource } = resolution.intent;
    const scoringIds = resolution.scoringParticipants.map(participant => participant.id);
    const xMultFactors = handXMultContributions(handStart, hand, handLevel, scoringIds);
    const itemFactor = littleInfernoFactor(this.state, hand);
    if (itemFactor > 1) xMultFactors.push({ source: 'littleInferno', value: itemFactor, dieId: null,
      detail: `${activeItems(this.state, 'littleInferno').filter(item => item.active?.kind === 'littleInferno'
        && item.active.hand === hand).length} active Little Inferno item(s)` });
    for (const factor of xMultFactors) {
      const origin: FlameOrigin = factor.source === 'charge' ? 'charge'
        : handStart.flames.find(flame => flame.instanceId === factor.flameInstanceId)?.stage ?? 'external';
      const chargeReplay = factor.source === 'charge' ? {
        flames: handStart.flames.filter(flame => isChargeFlame(flame.type)).map(flame => ({
          instanceId: flame.instanceId, flame: flame.type, investedGold: flame.investedGold,
        })),
        events: structuredClone(chargeEventsAtHandStart),
      } : undefined;
      const sourceInstanceId = factor.source === 'charge' ? null : factor.flameInstanceId ?? null;
      this.v2Hand!.xMultContributions.push({ sourceId: factor.source, origin, factor: factor.value,
        ...(sourceInstanceId === null ? {} : { sourceInstanceId }),
        ...(factor.dieId === null ? {} : { dieId: factor.dieId }),
        ...(factor.input === undefined ? {} : { input: factor.input }),
        ...(factor.diagnostics ? { diagnostics: structuredClone(factor.diagnostics) } : {}),
        ...(chargeReplay ? { chargeReplay } : {}) });
      if (factor.source === 'speedDemon') this.emit({ type: 'SPEED_DEMON_REVEALED', flame: 'speedDemon', hand,
        dieIds: factor.dieId === null ? undefined : [factor.dieId], xMult: factor.value, xMultFactor: factor,
        decisionMs: handStart.speedDemonDecisionMs ?? undefined,
        message: `Speed Demon ×${this.format(factor.value)}` });
      const beforeXMult = resolution.accumulator.currentXMult;
      applyXMult(resolution.accumulator, factor);
      if (factor.source !== 'charge' && factor.source !== 'littleInferno')
        this.triggerFlame(factor.source, `factor ×${this.format(factor.value)}`, hand, factor.value, factor.diagnostics);
      const event = { type: 'HAND_XMULT_CHANGED' as const,
        flame: factor.source === 'charge' || factor.source === 'littleInferno' ? undefined : factor.source, hand,
        dieIds: factor.dieId === null ? undefined : [factor.dieId], xMult: resolution.accumulator.currentXMult,
        xMultFactor: factor,
        message: `${factor.source === 'charge' ? 'Charge' : factor.source === 'littleInferno' ? 'Little Inferno' : FLAMES[factor.source].name}: XMult ×${this.format(beforeXMult)} × factor ×${this.format(factor.value)} = ×${this.format(resolution.accumulator.currentXMult)}` };
      if (factor.source === 'charge' || factor.source === 'littleInferno') this.emit(event); else this.emitWithPreviousBoard(event);
    }
    if (xMultFactors.some(factor => factor.source === 'fetch')) {
      const completed = this.state.fetchTarget;
      this.setFetchTarget(completed, 'target_scored');
      if (completed && this.state.fetchTarget) this.log({ type: 'ABILITY_EVALUATED', flame: 'fetch',
        dieIds: [completed.dieId, this.state.fetchTarget.dieId], face: completed.physicalFace,
        message: `Fetch hit on ${this.dieLabel(completed.dieId)} face ${completed.physicalFace} · new target ${this.dieLabel(this.state.fetchTarget.dieId)} face ${this.state.fetchTarget.physicalFace}` });
    }
    this.advanceHandFamilyFlames(hand, xMultFactors);
    const bossFactor = this.flyFactor(hand, playSource)
      * (!this.state.bossSilenced && this.state.boss?.type === 'quickdraw'
        && rightHand(hand) && this.state.boss.rightShotUsed ? .25 : 1)
      * (!this.state.bossSilenced && this.state.boss?.type === 'pendulum'
        && (leftHand(hand) ? 'left' : 'right') !== this.state.boss.requestedSection ? .5 : 1);
    return { ...finalizeHandScore(resolution.accumulator, bossFactor), bossFactor };
  }

  private advanceNeglected(): void {
    if (this.state.bossSilenced || this.state.boss?.type !== 'neglected' || this.state.boss.restored) return;
    const boss = this.state.boss;
    boss.handsPlayed = Math.min(6, boss.handsPlayed + 1);
    if (boss.handsPlayed < 6) {
      this.emit({ type: 'BOSS_HAND_CHANGED', boss: 'neglected', hands: [...boss.neglectedHands],
        amount: boss.handsPlayed, bossState: 'restricted',
        message: `The Neglected remains active (${this.format(boss.handsPlayed)} / 6 hands played)` });
      return;
    }
    boss.restored = true;
    this.state.consumed = this.state.consumed.filter(hand => !boss.neglectedHands.includes(hand));
    this.emit({ type: 'BOSS_HAND_CHANGED', boss: 'neglected', hands: [...boss.neglectedHands], amount: boss.handsPlayed,
      bossState: 'restored', message: `The Neglected restored ${boss.neglectedHands.map(hand => HANDS[hand].name).join(' and ')}` });
  }

  private ensureNeglectedOpeningPlay(): void {
    if (this.state.bossSilenced || this.state.boss?.type !== 'neglected' || this.state.boss.restored) return;
    const boss = this.state.boss;
    const dice = activeEncounterDice(this.state);
    const hasPlay = (locks: HandId[]) => handOptions(dice, locks, [], this.state.dieRoundState)
      .some(option => !option.consumed && !handIsStructurallyImpossible(option.id, dice.length));
    if (hasPlay(boss.neglectedHands)) return;
    const eligible = availableHandIds(this.state).filter(hand => !handIsStructurallyImpossible(hand, dice.length));
    for (let first = 0; first < eligible.length; first++) for (let second = first + 1; second < eligible.length; second++) {
      const locks = [eligible[first], eligible[second]];
      if (!hasPlay(locks)) continue;
      this.state.consumed = this.state.consumed.filter(hand => !boss.neglectedHands.includes(hand));
      boss.neglectedHands = locks;
      this.state.consumed.push(...locks);
      return;
    }
  }

  private postHandRerolls(shapeParticipants: { id: number; face: Face }[]): Set<number> {
    const normalRerolls = shapeParticipants.map(({ id }) => id);
    const crawlerRerolls = !this.state.bossSilenced && this.state.boss?.type === 'crawler' && normalRerolls.length > 1
      ? [normalRerolls[randomIndex(this.eventRng('boss.crawler.reroll', 'crawler'), normalRerolls.length)]] : normalRerolls;
    const rerolls = new Set(crawlerRerolls);
    if (crawlerRerolls.length !== normalRerolls.length) this.emit({ type: 'BOSS_HAND_CHANGED', boss: 'crawler', dieIds: crawlerRerolls,
      message: `${this.challengeName('The Crawler')} limited the scoring reroll to ${this.dieLabel(crawlerRerolls[0])}` });
    return rerolls;
  }

  private resolvePostPlayRerolls(resolution: HandResolution, winning: boolean,
    beanRecordIndex: number | null): { winning: boolean; beanRecordIndex: number | null } {
    const freePlay = resolution.intent.source !== 'manual';
    const baseRerolls = freePlay ? new Set<number>() : this.postHandRerolls(resolution.selectedParticipants);
    const jugglerExtra = this.jugglerExtraReroll(resolution.intent.hand, resolution.intent.source, baseRerolls);
    if (jugglerExtra !== null) baseRerolls.add(jugglerExtra);
    const rerolls = [...baseRerolls];
    const rollAndCredit = (reason: string, context: RollContext, reasonId: RollReason) => {
      const batch = this.rollBatch(rerolls, reason, context, false, reasonId);
      const result = batch?.results.find(result => result.dieId === jugglerExtra);
      if (this.state.treasury?.id === 'mint' && result && !result.intercepted) {
        recordMintRoll(this.state.treasury, result.dieId, result.afterFace, this.state.rulesRevision ?? 1);
        this.emit({ type: 'BOSS_HAND_CHANGED', boss: 'juggler', dieIds: [result.dieId], amount: this.state.treasury.bonus,
          message: treasuryStatus(this.state.treasury, this.dieLabel(result.dieId)) });
        this.creditTreasury(result.dieId);
      }
    };
    const reason = jugglerExtra !== null ? this.challengeName('The Juggler') + ' post-hand roll' : 'Post-hand reroll';
    const reasonId = jugglerExtra !== null ? 'juggler' as const : 'post_hand' as const;
    if (winning) {
      if (rerolls.length) {
        rollAndCredit(jugglerExtra !== null ? reason : 'Winning hand settle reroll',
          'settle', jugglerExtra !== null ? 'juggler' : 'winning_settle');
        this.drain();
        if (!this.activeScorePackage || this.activeScorePackage.initiatingSource !== 'manual') this.evaluate();
      }
      return { winning, beanRecordIndex };
    }
    this.rollLiveCargo();
    if (freePlay) {
      if (rerolls.length) {
        rollAndCredit(reason, 'gameplay', reasonId);
        this.drain();
      }
      this.moveFly();
      return { winning, beanRecordIndex };
    }
    rollAndCredit(reason, 'gameplay', reasonId);
    this.drain();
    this.moveFly();
    if (!reachedRoundGoal(this.state)) this.refreshScorecardIfFilled();
    if (!this.activeScorePackage || this.activeScorePackage.initiatingSource !== 'manual') this.evaluate();
    if (this.state.phase === 'round') this.state.decisionId++;
    return { winning: reachedRoundGoal(this.state), beanRecordIndex: null };
  }

  private rollLiveCargo() {
    const ids: number[] = [];
    for (const die of activeEncounterDice(this.state)) {
      if (die.owner !== 'player' || wholeDieEffectSuppressed(die)) continue;
      const live = effectOf(die, 'liveCargo');
      if (!live || !(this.specialRuntime(die, 'liveCargo')?.invocationsRemaining ?? 0)) continue;
      this.spendInvocation(die, live, 'Live Cargo automatic roll', 'live_cargo');
      ids.push(die.id);
    }
    if (ids.length) this.rollBatch(ids, 'Live Cargo automatic roll', 'gameplay', false, 'live_cargo');
  }

  private resolveFragileCargo(hand: HandId, participants: ScoringParticipant[]) {
    if (!leftHand(hand)) return;
    // The scoring participation contains its original face, before Boss consequences such as infection.
    for (const { id, face } of participants) {
      const die = this.collectible(id);
      if (!die || face.bossMutation?.kind === 'infected') continue;
      const fragile = effectOf(die, 'fragileCargo');
      if (!fragile) continue;
      const broken = probabilityCheck(this.eventRng('die.fragileCargo.break', id), Math.min(1, fragile.level / 20));
      const permanentLoss = !!permanentEffectOf(die, 'fragileCargo');
      if (broken) {
        breakFragileCargo(die);
        this.state.dieRoundState[id] = normalizeDieRoundRuntime(die, this.state.dieRoundState[id]);
        // A permanent break survives retreat and Bust. Only patch this component on the saved build.
        const checkpoint = this.state.roundCheckpoint;
        const saved = checkpoint?.diceInventory.instances[id];
        if (checkpoint && saved && permanentLoss) {
          breakFragileCargo(saved);
          checkpoint.board.dieRoundState[id] = normalizeDieRoundRuntime(saved, checkpoint.board.dieRoundState[id]);
          const projected = checkpoint.board.dice.find(d => d.id === id);
          if (projected?.owner === 'player' && projected !== saved) breakFragileCargo(projected);
        }
      }
      this.emitSpecial(die, fragile, broken ? 'Fragile Cargo broke into Basic' : 'Fragile Cargo survived', broken ? 'cargo_break' : 'cargo_survived');
      if (broken && permanentLoss) this.failCaravanDelivery('Fragile Cargo broke during a Left Hand.');
    }
  }

  failCaravanDelivery(reason: string) {
    const q = currentQuest(this.state);
    if (q?.character !== 'caravan' || !failQuestObjective(q, reason)) return;
    q.progress = cargoInventory(this.state.diceInventory).levels;
    this.recordQuest(q);
  }

  private resolveSnakeEyes(scoringIds: number[]): void {
    if (this.state.bossSilenced) return;
    const boss = this.state.boss;
    if (boss?.type !== 'snakeEyes') return;
    const scoredDice = [...new Set(scoringIds)].map(id => this.state.dice.find(die => die.id === id)!)
      .filter(die => die.owner === 'player' && !activeFace(die).bossMutation && activeFace(die).rank !== 1);
    for (const die of scoredDice) {
      const physicalFace = die.value;
      const face = activeFace(die);
      face.bossMutation = { kind: 'snakeEyes', originalRank: face.rank };
      face.rank = 1;
      boss.mutatedFaces.push({ dieId: die.id, physicalFace });
      this.emit({ type: 'BOSS_FACE_CHANGED', boss: 'snakeEyes', dieIds: [die.id], face: 1,
        message: `${this.dieLabel(die.id)} face ${physicalFace} ${trialAt(this.state, this.state.round) ? 'became a One' : 'became Snake-Eyed (1)'}` });
    }
  }
  private resolveInfected(scoringIds: number[]): void {
    if (this.state.bossSilenced) return;
    const boss = this.state.boss;
    if (boss?.type !== 'infected') return;
    for (const die of [...new Set(scoringIds)].map(id => this.state.dice.find(item => item.id === id)!)
      .filter(item => item.owner === 'player' && activeFace(item).bossMutation?.kind !== 'infected')) {
      const physicalFace = die.value;
      activeFace(die).bossMutation = { kind: 'infected', ...(this.state.participant && {blight:true}) };
      boss.infectedFaces.push({ dieId: die.id, physicalFace });
      this.emit({ type: 'BOSS_FACE_CHANGED', boss: 'infected', dieIds: [die.id], face: activeFace(die).rank,
        message: `${this.dieLabel(die.id)} face ${physicalFace} became infected after scoring` });
    }
  }
  unlockWardenDie(dieId: number): void {
    this.activateStartingDie(dieId);
    this.evaluate();
    if (this.state.phase === 'round') this.state.decisionId++;
  }

  private activateStartingDie(dieId: number): void {
    const boss = this.state.boss;
    if (boss?.type !== 'warden' || boss.startingDieId !== null)
      throw new Error('Warden initial die selection attempted after the encounter had already started.');
    boss.activeDieIds.push(dieId);
    boss.startingDieId = dieId;
    this.state.stats.wardenEvents.push({ round: this.state.round, attempt: this.state.roundAttemptNumber,
      kind: 'starting_die', dieId, activeDice: boss.activeDieIds.length });
    const encounter = this.state.stats.bossEncounters.at(-1);
    if (encounter?.boss === 'warden') encounter.wardenStartingDieId = dieId;
    this.emit({ type: 'WARDEN_DIE_RELEASED', boss: 'warden', dieIds: [dieId], amount: 1,
      bossState: 'initial', message: (this.state.rulesRevision ?? 1) >= 31 ? 'Your leftmost Die is unlocked.' : `${this.dieLabel(dieId)} chosen as ${this.challengeName('The Warden')}'s initial active die` });
    this.ensureHotPotatoTarget();
  }

  private releaseWardenDieAfterManualPlay(scorePackage: ScorePackage): void {
    if (scorePackage.initiatingSource !== 'manual' || this.state.bossSilenced) return;
    const boss = this.state.boss;
    if (boss?.type !== 'warden' || boss.startingDieId === null) return;
    const order = (this.state.rulesRevision ?? 1) >= 31
      ? rosterDice(this.state).map(d => d.id) : boss.encounterDieIds;
    const dieId = order.find(id => !boss.activeDieIds.includes(id));
    if (dieId === undefined) return;
    boss.activeDieIds.push(dieId);
    this.state.stats.wardenEvents.push({ round: this.state.round, attempt: this.state.roundAttemptNumber,
      kind: 'release', dieId, activeDice: boss.activeDieIds.length,
      hand: scorePackage.initiatingHand, playId: scorePackage.rootPlayId });
    this.emit({ type: 'WARDEN_DIE_RELEASED', boss: 'warden', dieIds: [dieId],
      hand: scorePackage.initiatingHand, playSource: 'manual', amount: boss.activeDieIds.length,
      bossState: 'manual_play',
      message: `${HANDS[scorePackage.initiatingHand].name} set ${this.dieLabel(dieId)} free · ${boss.activeDieIds.length} of ${boss.encounterDieIds.length} dice active` });
    this.ensureHotPotatoTarget();
  }

  private beginScorePackage(playId: string, hand: HandId, source: HandPlaySource): ScorePackage {
    const allIn = source === 'manual' && this.state.scoreWagers.allInArmed;
    const doubleOrNothingRedemption = source === 'manual' && this.state.scoreWagers.doubleOrNothing?.hand === hand;
    if (allIn) {
      this.state.scoreWagers.allInArmed = false;
      this.state.scoreWagers.allInUsedThisRound = true;
    }
    const scorePackage: ScorePackage = {
      id: `score-package:${this.state.historyV2TimelineId}:${this.state.round}:${this.state.roundAttemptNumber}:${this.state.scoreWagers.nextPackageId++}`,
      rootPlayId: playId,
      initiatingHand: hand,
      initiatingSource: source,
      scoreBefore: this.state.score,
      score: 0n,
      plays: [],
      contributions: [],
      complete: false,
      removedScore: 0n,
      allIn,
      doubleOrNothingRedemption,
      doubleOrNothingEligibleAtStart: source === 'manual' && doubleOrNothingEligibleHands(this.state).includes(hand),
    };
    this.state.scoreWagers.packages.push(scorePackage);
    this.activeScorePackage = scorePackage;
    return scorePackage;
  }

  private removeScorePackage(scorePackage: ScorePackage, reason: 'double_or_nothing' | 'all_in_failure'): ExactScore {
    const roundScoreBefore = this.state.score;
    const removed = scorePackage.score > roundScoreBefore ? roundScoreBefore : scorePackage.score;
    this.state.score = roundScoreBefore - removed;
    if(scorePackage.tribute) this.transferTribute(-scorePackage.tribute);
    for (const contribution of scorePackage.contributions) {
      if (contribution.hand) {
        this.state.scoreByHand[contribution.hand] = (this.state.scoreByHand[contribution.hand] ?? 0n) - contribution.amount;
        if (this.state.scoreByHand[contribution.hand]! < 0n) this.state.scoreByHand[contribution.hand] = 0n;
        this.state.stats.rounds.at(-1)!.scoreByHand[contribution.hand] = this.state.scoreByHand[contribution.hand];
      } else {
        this.state.effectScore -= contribution.amount;
        if (this.state.effectScore < 0n) this.state.effectScore = 0n;
        this.state.stats.rounds.at(-1)!.effectScore = this.state.effectScore;
      }
    }
    const treasury = this.state.treasury;
    if (treasury?.id === 'bank' && treasury.bankPackage === scorePackage.id) {
      treasury.bankScore = 0n;
      treasury.bonus = 0;
    }
    scorePackage.removedScore += removed;
    this.state.stats.rounds.at(-1)!.finalScore = this.state.score;
    this.emitV2({ kind: 'score_package_removed', packageId: scorePackage.id, reason, amount: removed,
      roundScoreBefore, roundScoreAfter: this.state.score });
    if (this.state.participant?.pressure && removed > 0n)
      this.emit({ type:'ABILITY_EVALUATED', flame: reason === 'all_in_failure' ? 'allIn' : 'doubleOrNothing',
        ...(scorePackage.tribute && {tributeTransfer:-scorePackage.tribute}),
        wagerRemoval: { before: roundScoreBefore, after: this.state.score },
        message: reason === 'all_in_failure' ? 'ALL IN FAILED' : 'DOUBLE OR NOTHING' });
    return removed;
  }

  private canOfferDoubleOrNothing(scorePackage: ScorePackage): boolean {
    const flame = flameByType(this.state, 'doubleOrNothing');
    const pressure = this.state.participant?.pressure;
    return (!this.state.participant || (pressure && this.state.score < pressure.target) === true)
      && scorePackage.initiatingSource === 'manual' && !scorePackage.allIn && !scorePackage.doubleOrNothingRedemption
      && scorePackage.doubleOrNothingEligibleAtStart
      && scorePackage.score > 0n
      && this.state.phase === 'round' && !reachedRoundGoal(this.state)
      && !!flame && flame.investedGold > 0
      && this.state.scoreWagers.doubleOrNothing === null
      && this.state.scoreWagers.pendingDoubleOrNothing === null
      && !handIsStructurallyImpossible(scorePackage.initiatingHand, activeEncounterDice(this.state).length);
  }

  private finalizeScorePackage(scorePackage: ScorePackage): void {
    const target = this.state.participant?.pressure?.target ?? this.state.target;
    scorePackage.complete = true;
    this.emitV2({ kind: 'score_package_completed', packageId: scorePackage.id, rootPlayId: scorePackage.rootPlayId,
      hand: scorePackage.initiatingHand, initiatingSource: scorePackage.initiatingSource,
      score: scorePackage.score, playIds: scorePackage.plays.map(play => play.playId), allIn: scorePackage.allIn,
      doubleOrNothingRedemption: scorePackage.doubleOrNothingRedemption });

    if (scorePackage.doubleOrNothingRedemption) {
      const wager = this.state.scoreWagers.doubleOrNothing;
      if (wager) {
        this.state.scoreWagers.doubleOrNothing = null;
        this.emitV2({ kind: 'double_or_nothing', phase: 'redeemed', packageId: scorePackage.id,
          hand: wager.hand, packageScore: scorePackage.score, factor: wager.factor, roundScore: this.state.score,
          target, clearedRound: reachedRoundGoal(this.state),
          playsToRedemption: Math.max(0, this.state.roundPlayCount - wager.acceptedAtPlayCount) });
      }
    }

    if (scorePackage.allIn) {
      const factor = allInMultiplier(flameByType(this.state, 'allIn')?.investedGold ?? 0);
      const temporaryRoundScore = this.state.score;
      const success = temporaryRoundScore >= target;
      const removed = success ? 0n : this.removeScorePackage(scorePackage, 'all_in_failure');
      this.emitV2({ kind: 'all_in', phase: 'resolved', hand: scorePackage.initiatingHand,
        packageId: scorePackage.id, factor, packageScore: scorePackage.score,
        prePackageRoundScore: scorePackage.scoreBefore, temporaryRoundScore, success, scoreRemoved: removed });
    } else if (this.canOfferDoubleOrNothing(scorePackage)) {
      const factor = doubleOrNothingMultiplier(flameByType(this.state, 'doubleOrNothing')!.investedGold);
      this.state.scoreWagers.pendingDoubleOrNothing = { packageId: scorePackage.id,
        hand: scorePackage.initiatingHand, packageScore: scorePackage.score, factor,
        roundScore: this.state.score, target };
      this.emitV2({ kind: 'double_or_nothing', phase: 'offered', packageId: scorePackage.id,
        hand: scorePackage.initiatingHand, packageScore: scorePackage.score, factor,
        roundScore: this.state.score, target });
    }

    this.releaseWardenDieAfterManualPlay(scorePackage);
    if (scorePackage.initiatingSource === 'manual' && !this.state.scoreWagers.pendingDoubleOrNothing
      && this.state.phase === 'round') this.evaluate();
  }

  play(hand: HandId, dieIds: number[], playSource: HandPlaySource = 'manual', decisionMs: number | null = null,
    qualificationClaims: import('./resolution').QualificationResourceClaim[] = []): { winning: boolean; beanRecordIndex: number | null } {
    const root = this.activeScorePackage === null;
    if (root && playSource === 'manual' && this.state.scoreWagers.pendingDoubleOrNothing)
      this.dismissDoubleOrNothing('ignored');
    let legalDieIds = dieIds;
    const automaticSingleDie = playSource !== 'manual' && dieIds.length === 1;
    const virtualRankHand = playSource !== 'manual' && HANDS[hand].rank !== undefined
      && !encounterHandIds(this.state).includes(hand);
    if (playSource !== 'manual') {
      const dice = activeEncounterDice(this.state);
      const required = requiredEncounterDieIds(this.state).filter(id => !automaticSingleDie
        || !this.collectible(id) || !effectOf(this.collectible(id)!, 'jealous'));
      const virtualQualification = virtualRankHand
        ? planQualification(dice, hand, dieIds, { roundState: this.state.dieRoundState }) : null;
      const option = !virtualRankHand && !handIsStructurallyImpossible(hand, dice.length)
        ? handOptions(dice, unavailableEncounterHands(this.state), dieIds, this.state.dieRoundState, encounterHandIds(this.state))
          .find(candidate => candidate.id === hand && !candidate.consumed) : undefined;
      const combination = virtualRankHand
        ? virtualQualification?.legal && !virtualQualification.ambiguousClaims ? [...dieIds] : undefined
        : option?.combinations.find(ids => required.every(id => ids.includes(id)));
      if (!combination || exceedsContrabandScoreBudget(dice, this.state.dieRoundState, hand, combination, false)) {
        this.log({ type: 'ABILITY_EVALUATED', hand, dieIds, playSource,
          message: `${playSource === 'jumpingBean' ? 'Jumping Bean' : 'Curtain Call'} Free Play blocked by encounter Hand legality` });
        return { winning: reachedRoundGoal(this.state), beanRecordIndex: null };
      }
      legalDieIds = combination;
    }
    const playId = `${this.state.historyV2TimelineId}:${this.state.round}:${this.state.nextActionId}:${this.state.nextHistorySeq}:${playSource}`;
    const scorePackage = this.activeScorePackage ?? this.beginScorePackage(playId, hand, playSource);
    const parentPlayId = this.playStack.at(-1) ?? null;
    const isRootPlay = playId === scorePackage.rootPlayId;
    scorePackage.plays.push({ playId, parentPlayId, hand, source: playSource });
    const intent = createPlayIntent(playId, hand, orderDieIdsByEncounter(this.state, legalDieIds), playSource, decisionMs,
      qualificationClaims, { scorePackageId: scorePackage.id, rootPlayId: scorePackage.rootPlayId, parentPlayId,
        allIn: isRootPlay && scorePackage.allIn,
        doubleOrNothingRedemption: isRootPlay && scorePackage.doubleOrNothingRedemption,
        virtualRankHand, automaticSingleDie });
    this.playStack.push(playId);
    let result: { winning: boolean; beanRecordIndex: number | null };
    try {
      result = this.resolvePlay(intent);
    } finally {
      this.playStack.pop();
    }
    if (root) {
      this.activeScorePackage = null;
      this.finalizeScorePackage(scorePackage);
      result.winning = reachedRoundGoal(this.state);
    }
    return result;
  }

  private resolvePlay(intent: PlayIntent): { winning: boolean; beanRecordIndex: number | null } {
    const scoreAtHandStart = this.state.score;
    const { hand, source: playSource, selectedDieIds: ids } = intent;
    const playableDice = activeEncounterDice(this.state);
    const required = requiredEncounterDieIds(this.state).filter(id => !intent.automaticSingleDie
      || !this.collectible(id) || !effectOf(this.collectible(id)!, 'jealous'));
    if (!required.every(id => ids.includes(id)))
      throw new Error('Committed Play omitted a required available die.');
    const qualification = planQualification(playableDice, hand, ids,
      { roundState: this.state.dieRoundState, claims: intent.qualificationClaims });
    if (!qualification.legal || qualification.ambiguousClaims)
      throw new Error('Committed Play has no unambiguous Qualification plan.');
    this.capturePrey(hand);
    const freeBean = playSource === 'jumpingBean';
    const freePlay = playSource !== 'manual';
    if (!freePlay && intent.id === intent.rootPlayId) {
      for (const item of activeItems(this.state, 'playbook')) {
        this.raiseItemHandLevels([hand], PLAYBOOK_LEVELS, 'playbook');
        removeItem(this.state, item.id);
        consumeItemInCheckpoint(this.state, item.id);
        this.emitItem(item, 'ITEM_RESOLVED', `Playbook raised ${HANDS[hand].name} before scoring`, { kind: 'hand', hand }, { level: this.state.handLevels[hand] });
      }
    }
    const hotPotatoBefore = this.ensureHotPotatoTarget();
    const wouldConsumeHand = !freePlay && (this.state.bossSilenced || this.state.boss?.type !== 'marathon' || !!this.state.boss.share);
    const consumesHand = wouldConsumeHand;
    const handLevel = intent.virtualRankHand ? 1 : this.state.handLevels[hand] ?? 1;
    const currentInfernoMultiplier = this.state.infernoMultiplier;
    const handStart = captureHandStart(this.state, hand, ids, playSource === 'manual' ? intent.decisionMs : null, playSource,
      { allIn: intent.allIn, doubleOrNothingRedemption: intent.doubleOrNothingRedemption });
    const chargeEventsAtHandStart = structuredClone(this.state.chargeEvents);
    if (freePlay) handStart.chargeArmed = false;
    const shapeParticipants = ids.map(id => ({ id, face: structuredClone(activeFace(this.state.dice.find(die => die.id === id)!)), role: 'selected' as const }));
    this.v2Hand = {
      parentSeq: this.v2ParentSeq,
      hand, level: handLevel, playSource, consumed: consumesHand, roundScoreBefore: this.state.score,
      selectedDice: shapeParticipants.map(item => item.id),
      pipsContributions: [], resolvedDicePips: [],
      multContributions: [{ source: 'hand', factor: createHandAccumulator(hand, ids, handLevel).handMultiplier,
        before: 0, after: createHandAccumulator(hand, ids, handLevel).handMultiplier }],
      xMultContributions: [], sideEffects: playSource === 'freePlay'
        ? [{ type: 'free_play', dieId: ids[0], rerollEventId: this.curtainCallContext?.manualRerollEventId ?? 'unknown',
          pipsMultiplier: this.curtainCallContext?.multiplier }] : [],
    };
    this.v2ParentSeq = undefined;
    if (freeBean) this.emit({ type: 'JUMPING_BEAN_FREE_PLAY', dieType: 'jumpingBean', hand, dieIds: ids,
      face: shapeParticipants[0].face.rank, playSource, handConsumed: false,
      message: `Jumping Bean free-play: ${HANDS[hand].name}; scoring dice: ${this.dieLabel(ids[0])}; normal hand availability unchanged` });
    this.handAccumulator = createHandAccumulator(hand, ids, handLevel, currentInfernoMultiplier);
    const reviewPower = import.meta.env?.DEV && this.state.participant?.reviewPower;
    if (reviewPower) this.handAccumulator.reviewPower = reviewPower;
    const round = this.state.stats.rounds.at(-1)!;
    round.lastHand = hand; round.lastAction = freeBean ? 'JUMPING_BEAN' : 'PLAY';
    const hitchhikers: { id: number; face: Face; role: 'hitchhiker' }[] = [];
    for (const die of freePlay ? [] : activeEncounterDice(this.state)) {
      if (ids.includes(die.id)) continue;
      const face = structuredClone(activeFace(die));
      const hitchhiker = die.owner === 'player' ? effectOf(die, 'hitchhiker') : undefined;
      if (die.owner === 'player' && hitchhiker && !wholeDieEffectSuppressed(die)) {
        const runtime = this.specialRuntime(die, 'hitchhiker');
        if (runtime?.invocationsRemaining) {
          const before = runtime.invocationsRemaining;
          runtime.invocationsRemaining--;
          hitchhikers.push({ id: die.id, face, role: 'hitchhiker' });
          this.emitSpecial(die, hitchhiker, `Hitchhiker joined ${HANDS[hand].name}`, 'play', before, runtime.invocationsRemaining);
          continue;
        }
      }
    }
    const scoringParticipants = [...shapeParticipants, ...hitchhikers];
    const scoringIds = scoringParticipants.map(item => item.id);
    for (const { id } of scoringParticipants) {
      const die = this.collectible(id);
      const market = die && effectOf(die, 'blackMarket');
      if (!die || !market || wholeDieEffectSuppressed(die)) continue;
      const gain = appreciateBlackMarket(die, market.level);
      if (gain) this.emitSpecial(die, market, `Black Market gained ${gain} Gold in sale value (${die.blackMarketAppreciation} total)`, 'play');
    }
    this.resolveGreedyBeforeScoring(scoringParticipants, playSource);
    if (handStart.chargeArmed) handStart.chargeXMult = this.state.chargeXMult;
    handStart.briberyPendingGold = this.state.interactiveFlames.briberyPendingGold;
    const resolution: HandResolution = {
      intent,
      qualification,
      selectedParticipants: shapeParticipants,
      scoringParticipants,
      scoreOccurrences: [],
      resolvedDicePips: [],
      accumulator: this.handAccumulator,
      wouldConsumeHand,
      consumesHand,
    };
    const sustainableParticipant = resolution.wouldConsumeHand ? scoringParticipants.find(participant => {
      const die = this.collectible(participant.id);
      return participant.role === 'selected' && intent.source === 'manual' && intent.playerSelectedDieIds.includes(participant.id)
        && !!die && hasEffect(die, 'sustainable') && !wholeDieEffectSuppressed(die)
        && (this.specialRuntime(die, 'sustainable')?.invocationsRemaining ?? 0) > 0;
    }) : undefined;
    if (sustainableParticipant) {
      const die = this.collectible(sustainableParticipant.id)!;
      const sustainable = requireEffect(die, 'sustainable');
      const runtime = this.specialRuntime(die, 'sustainable')!;
      const before = runtime.invocationsRemaining;
      runtime.invocationsRemaining--;
      const remaining = runtime.invocationsRemaining;
      this.emitSpecial(die, sustainable, `${HANDS[hand].name} preserved`, 'hand_consumption', before, remaining);
      resolution.consumesHand = false;
      this.v2Hand.consumed = false;
      this.v2Hand.sideEffects.push({ type: 'sustainable', dieId: sustainableParticipant.id, hand,
        chargesRemaining: remaining });
    }
    handStart.cleanSweepCompletesCycle = wouldCompleteScorecardCycle(this.state, hand, resolution.consumesHand);
    const handStarted = { type: 'HAND_STARTED' as const, hand, dieIds: ids, playSource,
      handConsumed: resolution.consumesHand,
      message: `${freePlay ? 'Free-played' : 'Played'} ${HANDS[hand].name} Lv. ${this.format(handLevel)}` };
    if (freeBean) this.emitWithPreviousBoard(handStarted); else this.emit(handStarted);
    for (const claim of resolution.qualification.resourceClaims) {
      const die = this.collectible(claim.dieId);
      if (!die) throw new Error('Qualification claim references a non-collectible die.');
      const effect = requireEffect(die, claim.effect);
      this.spendInvocation(die, effect, `${claim.effect} Qualification Use spent`, 'qualification');
    }
    for (const participation of resolution.qualification.effects) {
      if (participation.effect === 'conjoined') {
        this.v2Hand.sideEffects.push({ type: 'conjoined', dieId: participation.dieId, hand });
      }
    }
    this.resolveScoreOccurrences(resolution);
    this.handAccumulator.handMultRevealed = true;
    this.emitWithPreviousBoard({ type: 'HAND_MULTIPLIER_CHANGED', hand, dieIds: scoringIds, multiplier: this.handAccumulator.currentMultiplier,
      message: `${HANDS[hand].name} applies ×${this.format(this.handAccumulator.currentMultiplier)} Mult` });
    handStart.playedDiceScoringPips = this.v2Hand.pipsContributions
      .filter(contribution => contribution.role === 'selected' && contribution.dieId !== undefined
        && ids.includes(contribution.dieId))
      .reduce((sum, contribution) => Math.min(Number.MAX_VALUE, sum + contribution.amount), 0);
    handStart.scoringDiceEnhancementCount = countScoringDiceEnhancementComponents(handStart, scoringIds);
    const exactHalfPips = this.handAccumulator.exactHalfPips;
    const { pips, multiplier, xMult, rawScore, score: ordinaryScore, bossFactor } =
      this.resolveHandScore(resolution, handStart, handLevel, chargeEventsAtHandStart);
    const score = battleHandScore(this.state.participant, hand, ordinaryScore);
    this.handAccumulator.finalScore = score;
    if (currentInfernoMultiplier > 1n || reviewPower) this.emit({ type: 'HAND_INFERNO_APPLIED', hand, dieIds: scoringIds,
      amount: currentInfernoMultiplier, message: reviewPower ? `POWER ×${reviewPower.exact}` : `Inferno applies ×${this.format(currentInfernoMultiplier)}` });
    this.state.stats.handScores.push({ round: this.state.round, hand, handLevel, dieIds: scoringIds,
      handMultiplier: this.handAccumulator.handMultiplier,
      infernoMultiplier: currentInfernoMultiplier,
      pips, multiplier, xMult, bossFactor, xMultFactors: structuredClone(this.handAccumulator.xMultFactors), rawScore, score,
      bonusPips: this.handAccumulator.bonusPips, hitchhikerPips: this.handAccumulator.hitchhikerPips,
      playSource, consumedHand: resolution.consumesHand });
    this.state.stats.handBonusPips += this.handAccumulator.bonusPips;
    this.state.stats.hitchhikerPipsContributed = Math.min(Number.MAX_VALUE, this.state.stats.hitchhikerPipsContributed + this.handAccumulator.hitchhikerPips);
    const scoreSource = playSource === 'jumpingBean' ? 'jumpingBean' as const
      : playSource === 'freePlay' ? 'curtainCall' as const : 'hand' as const;
    const effectiveXMult = Number((xMult * bossFactor).toFixed(12));
    this.log({ type: 'SCORE_ROUNDING_AUDIT', hand, dieIds: scoringIds, pips, multiplier, xMult, rawScore, amount: score, source: scoreSource, playSource,
      message: `Final: ${this.format(exactHalfPips ? decimalPips(exactHalfPips) : pips)} Pips × ${this.format(multiplier)} Mult${effectiveXMult !== 1 ? ` × ${this.format(effectiveXMult)} XMult` : ''}${currentInfernoMultiplier > 1n ? ` × ${this.format(currentInfernoMultiplier)} Inferno` : ''} = ${this.format(rawScore)}; rounded ${this.format(ordinaryScore)}${ordinaryScore !== score ? ` → Quicken ${this.format(score)}` : ''}` });
    this.emitWithPreviousBoard({ type: 'HAND_SCORE_FINALIZED', hand, dieIds: scoringIds, pips, multiplier, xMult, rawScore, amount: score,
      resolvedDicePips: structuredClone(resolution.resolvedDicePips),
      source: scoreSource, playSource, handConsumed: resolution.consumesHand, message: `Final awarded hand score: ${this.format(score)}` });
    const tribute=this.state.boss?.type==='marathon' && this.state.boss.share && !this.state.bossSilenced ? score/10n : 0n;
    if(tribute && this.activeScorePackage){
      this.activeScorePackage.tribute=(this.activeScorePackage.tribute??0n)+tribute;
      this.transferTribute(tribute);
    }
    this.addScore(score-tribute, scoreSource, `${freePlay ? 'Free play: ' : ''}${HANDS[hand].name}: round score +${this.format(score-tribute)}${tribute?' · King’s Share +'+this.format(tribute):''}`,
      scoringIds, intent.virtualRankHand ? undefined : hand,tribute);
    if (this.state.attemptHands && !intent.virtualRankHand &&
        ((this.state.rulesRevision ?? 1) >= 24 ? playSource === 'manual' : !this.state.attemptHands.includes(hand)))
      this.state.attemptHands.push(hand);
    if (this.state.treasury?.pot) {
      const t = this.state.treasury;
      const before = t.bonus;
      const contributors = potHand(t, hand, playSource === 'manual', rightHand(hand), scoringIds, score, intent.scorePackageId);
      this.refreshMint(before !== t.bonus);
      this.potChange(before, hand, contributors);
    } else if (this.state.treasury) {
      const t = this.state.treasury;
      const before = t.bonus;
      recordTreasuryHand(t, hand, playSource, rightHand(hand), scoringIds, score, this.state.target, intent.scorePackageId, this.state.bossSilenced);
      if (before !== t.bonus) this.emit({ type: 'BOSS_HAND_CHANGED', boss: TREASURIES[t.id].mechanic, hand, amount: t.bonus, message: treasuryStatus(t) });
      if (t.id !== 'bank') this.creditTreasury();
    }
    // The award is the last beat that presents this hand's score breakdown.
    this.handAccumulator = null;
    const roundScoreAfterAward = this.state.score;
    if (playSource === 'manual' && handStart.briberyPendingGold > 0) {
      const flame = flameByType(this.state, 'bribery');
      const factor = briberyFactor(flame?.investedGold ?? 0, handStart.briberyPendingGold);
      this.state.interactiveFlames.briberyPendingGold = 0;
      this.emitV2({ kind: 'flame_action', flame: 'bribery', action: { type: 'bribery_consumed',
        hand, pendingGold: handStart.briberyPendingGold, factor } });
    }
    if (handStart.dareDevilCount > 0 && handStart.ultimateHands.includes(hand)) {
      const flame = flameByType(this.state, 'dareDevil');
      const factor = dareDevilMultiplier(flame?.investedGold ?? 0, handStart.dareDevilCount);
      this.state.interactiveFlames.dareDevilCount = 0;
      this.emitV2({ kind: 'flame_action', flame: 'dareDevil', action: { type: 'dare_payoff',
        dareCount: handStart.dareDevilCount, hand, factor } });
    }
    if (!freePlay && handStart.chargeArmed) {
      const consumed = this.state.chargeXMult;
      this.state.chargeXMult = 1; this.state.chargeArmed = false;
      this.state.chargeAttribution = {};
      this.state.chargeEvents = [];
      this.state.stats.chargeConsumed = Number((this.state.stats.chargeConsumed + Math.max(0, consumed - 1)).toFixed(12));
      this.emit({ type: 'CHARGE_CHANGED', xMult: 1, message: `Charge ×${this.format(consumed)} consumed; meter reset to ×1` });
    }
    this.addMomentumCharge(hand);
    this.applyPowerSurge(hand, handStart.ultimateHands.includes(hand));
    this.addPotentialEnergyCharge(handStart, hand, playSource);
    this.addAllHandsOnDeckCharge(handStart);
    this.advanceMinigun(hand);
    if (leftHand(hand) && ownedFlameIds(this.state).has('sixPack')) {
      const before = this.state.sixPackXMult;
      const startingFactor = sixPackStartingMultiplier(flameByType(this.state, 'sixPack')?.investedGold ?? 0);
      this.state.sixPackLeftHandsPlayed = Math.min(6, this.state.sixPackLeftHandsPlayed + 1);
      this.state.sixPackXMult = sixPackMultiplierAfterLeftHands(startingFactor, this.state.sixPackLeftHandsPlayed);
      this.emit({ type: 'SIX_PACK_CHANGED', flame: 'sixPack', hand, xMult: this.state.sixPackXMult,
        flameDiagnostics: { currentFactor: this.state.sixPackXMult,
          leftDecayStep: this.state.sixPackLeftHandsPlayed },
        message: `Six Pack ×${this.format(before)} → ×${this.format(this.state.sixPackXMult)}` });
    }
    this.advanceHotStreak(hand, scoringIds);
    this.advanceProgressiveFlames(hand, playSource);
    const handPlayCountAfter = intent.virtualRankHand
      ? handStart.previousPlays
      : this.state.handPlayCounts[hand] = (this.state.handPlayCounts[hand] ?? 0) + 1;
    this.state.roundPlayCount++;
    this.log({ type: 'ABILITY_EVALUATED', dieType: freeBean ? 'jumpingBean' : undefined, hand, dieIds: scoringIds, playSource,
      message: intent.virtualRankHand
        ? `${HANDS[hand].name} used its virtual rank definition; Scorecard history unchanged`
        : `${HANDS[hand].name} hand history incremented: ${this.format(handStart.previousPlays)} → ${this.format(handPlayCountAfter)}` });
    if (resolution.consumesHand) {
      if (!this.state.consumed.includes(hand)) this.state.consumed.push(hand);
      if (!this.state.scorecardCycleConsumed.includes(hand)) this.state.scorecardCycleConsumed.push(hand);
      this.emit({ type: 'HAND_CONSUMED', hand, playSource, handConsumed: true, message: `${HANDS[hand].name} consumed for round ${this.format(this.state.round)}` });
    }
    this.advanceMarathon(hand, playSource);
    this.resolveQuickdraw(hand, playSource);
    this.resolvePendulum(hand);
    this.resolveCallerCall(hand, playSource);
    this.resolveSnakeEyes(scoringIds);
    this.resolveInfected(scoringIds);
    const magicianReturned = this.resolveMiniBossHand(hand);
    this.resolveHotPotatoPlay(hotPotatoBefore, ids);
    let winning = reachedRoundGoal(this.state);
    if (magicianReturned && winning) {
      this.drain();
      winning = reachedRoundGoal(this.state);
    }
    const tookLead = this.opposingScore !== undefined && scoreAtHandStart <= this.opposingScore && this.state.score > this.opposingScore;
    const qualifiesForReward = winning || tookLead;
    const hotIrons = this.state.participant && this.opposingScore === undefined ? [] : activeItems(this.state, 'hotIron');
    if (hotIrons.length) {
      for (const item of hotIrons) {
        removeItem(this.state, item.id);
        this.emitItem(item, qualifiesForReward ? 'ITEM_RESOLVED' : 'ITEM_EXPIRED',
          this.opposingScore !== undefined ? (tookLead ? 'Hot Iron paid for taking the lead' : 'Hot Iron expired without taking the lead')
            : winning ? 'Hot Iron succeeded on the winning Hand' : 'Hot Iron expired after the next Hand failed to clear',
          undefined, { success: qualifiesForReward, temperAwarded: qualifiesForReward ? 25 : 0 });
      }
      if (qualifiesForReward) {
        this.state.roundTemper.hotIron += hotIrons.length * 25;
        this.addTemper(hotIrons.length * 25, 'hotIron',
          `Hot Iron${hotIrons.length > 1 ? ` ×${hotIrons.length}` : ''}`);
      }
    }
    let jackpotPayout = 0;
    if (qualifiesForReward) jackpotPayout = this.resolveJackpot(scoringIds);
    const beanRecordIndex = freeBean ? this.state.stats.jumpingBeanFreePlays.push({
      round: this.state.round, dieId: ids[0], face: shapeParticipants[0].face.rank, hand, handLevel,
      handMultiplier: this.state.stats.handScores.at(-1)!.handMultiplier,
      score, xMultFactors: structuredClone(this.state.stats.handScores.at(-1)!.xMultFactors),
      previousPlayCount: handStart.previousPlays, handPlayCountAfter, consumedHand: false,
      followupRerolled: false, roundCleared: winning, jackpotPayout,
    }) - 1 : null;
    if (bossFactor !== 1) this.v2Hand!.xMultContributions.push({ sourceId: this.state.boss?.type ?? 'other',
      origin: 'boss', factor: bossFactor });
    const draft = this.v2Hand!;
    this.trace({ kind: 'scoring_step', hand, stage: 'final', before: draft.roundScoreBefore,
      after: this.state.score, source: playSource });
    const lessonQuest = currentQuest(this.state);
    if(lessonQuest?.lesson && demonstrate(this.state,lessonQuest,hand)) this.recordQuest(lessonQuest);
    const handEvent = this.emitV2({ kind: 'hand_scored', parentSeq: draft.parentSeq, hand, level: handLevel,
      scorePackageId: intent.scorePackageId, rootPlayId: intent.rootPlayId, parentPlayId: intent.parentPlayId,
      playSource, selectedDice: draft.selectedDice,
      scoringDice: scoringParticipants.map(participant => ({ ...this.historyDie(participant.id, participant.face), role: participant.role })),
      scoreOccurrences: resolution.scoreOccurrences.map(occurrence => ({ id: occurrence.id, rootId: occurrence.rootId,
        dieId: occurrence.dieId, cause: occurrence.cause, originallySelected: occurrence.originallySelected,
        playerSelected: occurrence.playerSelected, additional: occurrence.additional,
        suppressedEffects: [...occurrence.suppressedEffects] })),
      consumed: resolution.consumesHand,
      score: { ...(exactHalfPips && {exactHalfPips}), infernoMultiplier: currentInfernoMultiplier, finalPips: pips,
        handMult: this.state.stats.handScores.at(-1)!.handMultiplier,
        finalMult: multiplier, finalXMult: xMult, bossFactor, raw: rawScore, awarded: score,
        ...(this.state.participant?.quicken && rightHand(hand) && {quicken:this.state.participant.quicken}),
        rounding: { mode: 'nearest_integer', delta: new Decimal(score.toString()).minus(rawScore).toFixed() } },
      roundScore: { before: draft.roundScoreBefore, afterAward: roundScoreAfterAward, after: this.state.score },
      pipsContributions: draft.pipsContributions, resolvedDicePips: draft.resolvedDicePips,
      multContributions: draft.multContributions,
      xMultContributions: draft.xMultContributions, sideEffects: draft.sideEffects });
    this.decayFurnacesAfterPlay();
    this.v2Hand = null;
    this.v2ParentSeq = handEvent.seq;
    this.resolveFragileCargo(hand, scoringParticipants);
    this.advanceNeglected();
    return this.resolvePostPlayRerolls(resolution, winning, beanRecordIndex);
  }

  invokeChameleon(dieId: number): void {
    const die = this.collectible(dieId);
    if (!die || !hasEffect(die, 'chameleon')) throw new Error('Chameleon command requires its equipped die.');
    const effect = requireEffect(die, 'chameleon');
    if (isBrittleBroken(die, this.state.dieRoundState[die.id])) throw new Error('A broken Brittle die is unavailable.');
    if (wholeDieEffectSuppressed(die)) throw new Error('Chameleon is suppressed while its infected face is exposed.');
    const others = activeEncounterDice(this.state).filter((item): item is CollectibleDie => item.owner === 'player' && item.id !== die.id);
    if (!others.length) throw new Error('Chameleon requires another equipped die.');
    const values = others.map(item => activeFace(item).rank);
    const counts = new Map<Rank, number>();
    for (const value of values) counts.set(value, (counts.get(value) ?? 0) + 1);
    const maximum = Math.max(...counts.values());
    const leaders = [...counts].filter(([, count]) => count === maximum).map(([rank]) => rank);
    const target = leaders.length === 1 ? leaders[0]
      : leaders[randomIndex(this.eventRng('die.chameleon.tie', effect.id), leaders.length)];
    const before = activeFace(die).rank;
    this.spendInvocation(die, effect, `Chameleon changed ${before} → ${target}`, 'on_command');
    const physicalFace = die.value;
    const changedFace = die.faces[physicalFace - 1];
    changedFace.rank = target;
    if (changedFace.bossMutation?.kind === 'snakeEyes') changedFace.bossMutation.originalRank = target;
    this.emit({ type: 'DIE_FLIPPED', dieIds: [die.id], previousFace: before, resultFace: target, face: target,
      message: `${this.dieLabel(die.id)} Chameleon changed face: ${before} → ${target}` });
    this.evaluate();
  }

  deployTank(dieId: number): void {
    const die = this.collectible(dieId);
    if (!die || !hasEffect(die, 'tank')) throw new Error('Tank command requires its equipped die.');
    const effect = requireEffect(die, 'tank');
    if (isBrittleBroken(die, this.state.dieRoundState[die.id])) throw new Error('A broken Brittle die is unavailable.');
    if (wholeDieEffectSuppressed(die)) throw new Error('Tank is suppressed while its infected face is exposed.');
    const runtime = this.specialRuntime(die, 'tank')!;
    if (runtime.tankDeployed) throw new Error('Tank is already deployed.');
    runtime.tankDeployed = true;
    this.emitSpecial(die, effect, `Tank deployed on ${activeFace(die).rank}`, 'deployment');
  }

  armMagic(dieId: number, face: import('./types').StandardRank): void {
    const die = this.collectible(dieId);
    if (!die || !hasEffect(die, 'magic')) throw new Error('Magic command requires its equipped die.');
    const effect = requireEffect(die, 'magic');
    if (wholeDieEffectSuppressed(die)) throw new Error('Magic is suppressed while its infected face is exposed.');
    const runtime = this.specialRuntime(die, 'magic')!;
    runtime.magicArmedFace = face;
    this.emitSpecial(die, effect, `Magic armed face ${face} for the next Reroll`, 'on_command',
      runtime.invocationsRemaining, runtime.invocationsRemaining, { face });
  }

  feedFurnace(dieId: number, amount: number): void {
    const die = this.collectible(dieId);
    if (!die || !hasEffect(die, 'furnace')) throw new Error('Furnace command requires its equipped die.');
    const effect = requireEffect(die, 'furnace');
    if (isBrittleBroken(die, this.state.dieRoundState[die.id])) throw new Error('A broken Brittle die is unavailable.');
    if (wholeDieEffectSuppressed(die)) throw new Error('Furnace is suppressed while its infected face is exposed.');
    const runtime = this.specialRuntime(die, 'furnace')!;
    this.spendRoundGold(amount, `Fed ${this.dieLabel(die.id)} Furnace: -${amount} Gold`, 'furnace');
    const before = runtime.furnacePips;
    runtime.furnaceGoldFed += amount;
    runtime.furnacePips += amount * CONFIG.furnacePipsPerGoldPerLevel * effect.level;
    this.emitSpecial(die, effect, `Furnace reserve ${before} → ${runtime.furnacePips} Pips`, 'on_command',
      undefined, undefined, { amount: runtime.furnacePips - before });
  }

  burnItDown(): void {
    const flame = this.chargeFlameSource('burnItDown');
    if (!flame) throw new Error('Burn It Down requires its active Flame.');
    if (this.state.scoreWagers.pendingDoubleOrNothing) this.dismissDoubleOrNothing('ignored');
    const sacrificed = this.state.score;
    const reference = this.state.participant?.referenceGoal ?? this.state.target;
    const fraction = reference > 0n ? sacrificed >= reference ? 1 : Math.max(0, exactRatioNumber(sacrificed, reference)) : 0;
    const requested = burnItDownChargeGain(flame.investment, fraction);
    const chargeBefore = this.state.chargeXMult;
    if (this.state.treasury?.id === 'bank' && !this.state.treasury.pot && this.state.treasury.bankPackage) {
      this.state.treasury.bonus = 0;
      this.state.treasury.bankScore = 0n;
    }
    this.state.score = 0n;
    this.state.interactiveFlames.burnItDownUses++;
    const gained = this.growCharge('burnItDown', requested,
      `sacrificed ${this.format(sacrificed)} Score (${this.format(fraction * 100)}% of target)`, undefined,
      { scoreSacrificed: sacrificed, targetFraction: fraction, chargeBefore, chargeRequested: requested,
        useCount: this.state.interactiveFlames.burnItDownUses });
    this.emitV2({ kind: 'flame_action', flame: 'burnItDown', action: { type: 'burn_it_down',
      scoreSacrificed: sacrificed, target: this.state.target, fraction, chargeBefore,
      chargeRequested: requested, chargeGained: gained, useCount: this.state.interactiveFlames.burnItDownUses } });
    this.state.decisionId++;
  }

  greaseTheEngine(): void {
    const flame = this.chargeFlameSource('greaseTheEngine');
    if (!flame) throw new Error('Grease the Engine requires its active Flame.');
    const cost = FLAME_SCALING.greaseTheEngine.goldPerAction;
    const goldBefore = this.state.gold;
    this.spendRoundGold(cost, `Grease the Engine investment: -${this.format(cost)} Gold`, 'greaseTheEngine');
    this.feedGreaseTheEngine(cost, 'on_command', goldBefore, this.state.gold);
    this.state.decisionId++;
  }

  investBriberyGold(): void {
    const flame = flameByType(this.state, 'bribery');
    if (!flame) throw new Error('Bribery requires its active Flame.');
    const cost = 1;
    const goldBefore = this.state.gold;
    const goldSpentThisRound = this.state.interactiveFlames.briberyGoldSpentThisRound + cost;
    const pendingGold = this.state.interactiveFlames.briberyPendingGold + cost;
    const xMultPerGold = briberyXMultPerGold(flame.investedGold);
    const pendingFactor = briberyFactor(flame.investedGold, pendingGold);
    this.spendRoundGold(cost, 'Bribery investment: -1 Gold', 'bribery');
    this.state.interactiveFlames.briberyGoldSpentThisRound = goldSpentThisRound;
    this.state.interactiveFlames.briberyPendingGold = pendingGold;
    this.emitV2({ kind: 'flame_action', flame: 'bribery', action: { type: 'bribery_invested', amount: cost,
      xMultPerGold, goldSpentThisRound, pendingGold, pendingFactor, goldBefore, goldAfter: this.state.gold } });
    this.state.decisionId++;
  }

  lightningStrike(predictions: LightningStrikePrediction[], magicChoices: readonly MagicRerollChoice[] = []): void {
    const flame = this.chargeFlameSource('lightningStrike');
    if (!flame) throw new Error('Lightning Strike requires its active Flame.');
    const dieIds = predictions.map(prediction => prediction.dieId);
    const cost = resolveManualRerollCost(this.state, dieIds).resourceCost;
    const normalSpent = Math.min(this.state.manualRerollsRemaining, cost);
    const carePackageSpent = cost - normalSpent;
    const requested = lightningStrikeChargeGain(flame.investment);
    // A restraint or a pre-roll Curtain Call that breaks Brittle can leave a selected Die without a roll.
    const selectedFaces = new Map(this.state.dice.filter(die => dieIds.includes(die.id))
      .map(die => [die.id, faceOutcomeIdentity(activeFace(die))] as const));
    const manualBatch = this.manualReroll(dieIds, magicChoices);
    const outcomes = new Map(manualBatch.results.map(result => [result.dieId, faceOutcomeIdentity({ rank: result.afterFace })]));
    const results = predictions.map(prediction => {
      const actualOutcome = outcomes.get(prediction.dieId) ?? selectedFaces.get(prediction.dieId);
      if (!actualOutcome) throw new Error('A Lightning Strike die had no result in its Manual Reroll batch.');
      return { dieId: prediction.dieId, predictedOutcome: prediction.outcome, actualOutcome,
        hit: outcomes.has(prediction.dieId) && sameOutcomeIdentity(prediction.outcome, actualOutcome) };
    });
    const hitDieIds = results.filter(result => result.hit).map(result => result.dieId);
    const hit = hitDieIds.length > 0;
    const chargeBefore = this.state.chargeXMult;
    let gained = 0;
    hitDieIds.forEach((dieId, index) => {
      gained = Number((gained + this.growCharge('lightningStrike', requested,
        `prediction ${this.format(index + 1)} of ${this.format(hitDieIds.length)} correct`, [dieId],
        { predictedDieIds: dieIds, predictionHit: true, normalRerollsSpent: normalSpent,
          carePackageRerollsSpent: carePackageSpent, chargeBefore, chargeRequested: requested })).toFixed(12));
    });
    const combinedFactorRequested = Number((requested ** hitDieIds.length).toFixed(12));
    const chargeAfter = this.state.chargeXMult;
    const combinedFactorApplied = Number((chargeAfter / Math.max(1, chargeBefore)).toFixed(12));
    if (!hit) this.triggerFlame('lightningStrike',
      `${this.format(results.length)} predictions missed; no Charge`, undefined, undefined,
      { predictedDieIds: dieIds, predictionHit: false, normalRerollsSpent: normalSpent,
        carePackageRerollsSpent: carePackageSpent, chargeBefore, chargeRequested: requested, chargeGained: 0 });
    this.emit({ type: 'ABILITY_EVALUATED', flame: 'lightningStrike', dieIds: hitDieIds,
      flameDiagnostics: { predictedDieIds: dieIds, predictionHit: hit, predictionCount: results.length,
        successfulPredictions: hitDieIds.length, normalRerollsSpent: normalSpent,
        carePackageRerollsSpent: carePackageSpent, chargeBefore, chargeAfter,
        chargeRequested: requested, combinedChargeFactorRequested: combinedFactorRequested,
        chargeFactorApplied: combinedFactorApplied, chargeGained: gained },
      message: `Lightning Strike: ${this.format(hitDieIds.length)}/${this.format(results.length)} correct · Charge ×${this.format(chargeBefore)} → ×${this.format(chargeAfter)}${hit ? ` · requested ×${this.format(combinedFactorRequested)}` : ''}` });
    this.emitV2({ kind: 'flame_action', flame: 'lightningStrike', action: { type: 'lightning_strike',
      predictions: results, hit, hitDieIds, normalRerollsSpent: normalSpent, carePackageRerollsSpent: carePackageSpent,
      perPredictionFactor: requested, combinedFactorRequested, combinedFactorApplied,
      chargeBefore, chargeAfter, chargeGained: gained } });
  }

  dareDevil(): void {
    const flame = flameByType(this.state, 'dareDevil');
    if (!flame) throw new Error('Dare Devil requires its active Flame.');
    const dice = activeEncounterDice(this.state).filter(die => die.owner === 'player');
    this.state.interactiveFlames.dareDevilCount++;
    const dareCount = this.state.interactiveFlames.dareDevilCount;
    const storedFactor = dareDevilMultiplier(flame.investedGold, dareCount);
    const dieIds = dice.map(die => die.id);
    this.triggerFlame('dareDevil', `Dare ${dareCount}/${FLAME_SCALING.dareDevil.maximumDares}; next Ultimate ×${this.format(storedFactor)}`,
      undefined, undefined, { dareCount, availableDieIds: dieIds, storedUltimateFactor: storedFactor });
    this.emitV2({ kind: 'flame_action', flame: 'dareDevil', action: { type: 'dare_activated',
      dareCount, dieIds, storedFactor } });
    this.rollBatch(dieIds, 'Dare Devil Roll', 'gameplay', false, 'dare_devil');
    this.drain();
    this.evaluate();
    if (this.state.phase === 'round') this.state.decisionId++;
  }

  acceptDoubleOrNothing(): void {
    const offer = this.state.scoreWagers.pendingDoubleOrNothing;
    if (!offer) throw new Error('Double or Nothing acceptance requires a pending offer.');
    const scorePackage = this.state.scoreWagers.packages.find(item => item.id === offer.packageId && item.complete);
    if (!scorePackage) throw new Error('Double or Nothing score package is unavailable.');
    const removed = this.removeScorePackage(scorePackage, 'double_or_nothing');
    const consumedBefore = this.state.consumed.includes(offer.hand) || this.state.scorecardCycleConsumed.includes(offer.hand);
    if (this.state.bossSilenced || this.state.boss?.type !== 'marathon' || !!this.state.boss.share) {
      this.state.consumed = this.state.consumed.filter(hand => hand !== offer.hand);
      this.state.scorecardCycleConsumed = this.state.scorecardCycleConsumed.filter(hand => hand !== offer.hand);
    }
    this.state.scoreWagers.doubleOrNothing = { hand: offer.hand, acceptedPackageId: offer.packageId,
      factor: offer.factor, acceptedAtPlayCount: this.state.roundPlayCount };
    this.state.scoreWagers.pendingDoubleOrNothing = null;
    this.emitV2({ kind: 'double_or_nothing', phase: 'accepted', packageId: offer.packageId, hand: offer.hand,
      packageScore: offer.packageScore, factor: offer.factor, roundScore: this.state.score, target: offer.target,
      handReopened: consumedBefore && (this.state.bossSilenced || this.state.boss?.type !== 'marathon' || !!this.state.boss.share),
      scoreRemoved: removed });
    this.state.decisionId++;
    if (this.state.phase === 'round') this.evaluate();
  }

  private dismissDoubleOrNothing(reason: 'expired' | 'ignored'): void {
    const offer = this.state.scoreWagers.pendingDoubleOrNothing;
    if (!offer) throw new Error('Double or Nothing dismissal requires a pending offer.');
    this.state.scoreWagers.pendingDoubleOrNothing = null;
    this.emitV2({ kind: 'double_or_nothing', phase: reason, packageId: offer.packageId, hand: offer.hand,
      packageScore: offer.packageScore, factor: offer.factor, roundScore: this.state.score, target: offer.target });
  }

  declineDoubleOrNothing(reason: 'expired' | 'ignored'): void {
    this.dismissDoubleOrNothing(reason);
    this.state.decisionId++;
    if (this.state.phase === 'round') this.evaluate();
  }

  toggleAllIn(): void {
    const flame = flameByType(this.state, 'allIn');
    if (!flame) throw new Error('All In requires its active Flame.');
    const factor = allInMultiplier(flame.investedGold);
    this.state.scoreWagers.allInArmed = !this.state.scoreWagers.allInArmed;
    this.emitV2({ kind: 'all_in', phase: this.state.scoreWagers.allInArmed ? 'armed' : 'disarmed', factor });
    this.log({ type: 'ABILITY_EVALUATED', flame: 'allIn', xMult: this.state.scoreWagers.allInArmed ? factor : 1,
      message: this.state.scoreWagers.allInArmed
        ? `All In armed · next manual Play ×${this.format(factor)} · failed package Score will be removed`
        : 'All In disarmed' });
    this.state.decisionId++;
  }

  manualReroll(dieIds: number[], magicChoices: readonly MagicRerollChoice[] = []): RollBatchEvent {
    const ids = orderDieIdsByEncounter(this.state, [...dieIds]);
    const reroll = resolveManualRerollCost(this.state, ids);
    const requiredDieIds = requiredEncounterDieIds(this.state);
    const startedDeadBoard = !hasPlayableHand(activeEncounterDice(this.state), unavailableEncounterHands(this.state), requiredDieIds,
      this.state.dieRoundState, this.state.participant?.availableHands);
    const normalSpent = Math.min(this.state.manualRerollsRemaining, reroll.resourceCost);
    const carePackageSpent = reroll.resourceCost - normalSpent;
    this.state.manualRerollsRemaining -= normalSpent;
    const vault = this.state.treasury;
    if (vault?.pot && vault.id === 'vault') {
      const before = vault.bonus;
      vault.bonus = Math.max(0, before - STEP);
      this.potChange(before);
    }
    this.state.specialOfferEffects.carePackageRerolls -= carePackageSpent;
    const round = this.state.stats.rounds.at(-1)!;
    round.lastAction = 'MANUAL_REROLL'; round.manualRerollChargesSpent += reroll.resourceCost; round.manualRerollActions++;
    this.state.manualRerollsUsedThisRound++;
    const rollingIds = ids.filter(id => {
      const die = this.collectible(id);
      return !die || !heavyRestraints(this.state, die);
    });
    this.state.stats.manualRerollActions++; this.state.stats.manualDiceRerolled += rollingIds.length;
    const record = { round: this.state.round, dieIds: ids, charges: reroll.resourceCost,
      flywheelDieIds: [...reroll.flywheelDieIds], remaining: this.state.manualRerollsRemaining,
      startedDeadBoard, rescuedDeadBoard: false };
    this.state.stats.manualRerolls.push(record);
    for (const dieId of reroll.flywheelDieIds) {
      const die = this.collectible(dieId)!;
      this.spendInvocation(die, requireEffect(die, 'flywheel'), 'Flywheel automatically covered Manual Reroll',
        'automatic_manual_reroll');
    }
    const normalRemaining = this.state.manualRerollsRemaining;
    const carePackageRemaining = this.state.specialOfferEffects.carePackageRerolls;
    const reserveLabel = carePackageRemaining ? ` · Care Package ${this.format(carePackageRemaining)}` : '';
    const message = reroll.fullyCoveredByFlywheel
      ? `Flywheel Manual Reroll · ${this.format(normalRemaining)} Rerolls left${reserveLabel}`
      : carePackageSpent > 0
      ? carePackageRemaining > 0
        ? `Care Package Manual Reroll${carePackageSpent === 1 ? '' : 's'} used · ${this.format(carePackageRemaining)} remaining · ${this.format(normalRemaining)} normal Rerolls left`
        : `Care Package depleted · ${this.format(normalRemaining)} normal Rerolls left`
      : `Manual reroll · ${this.format(normalRemaining)} Rerolls left${reserveLabel}`;
    this.emit({ type: 'MANUAL_REROLL_STARTED', dieIds: ids, amount: ids.length, message });
    const jumpStart = this.chargeFlameSource('jumpStart');
    if (jumpStart) for (const dieId of rollingIds)
      this.growCharge('jumpStart', jumpStartChargeGain(jumpStart.investment),
        `${this.dieLabel(dieId)} manually rerolled`, [dieId]);
    this.v2ManualSpend = { normalCharges: normalSpent, carePackageCharges: carePackageSpent,
      remaining: this.state.manualRerollsRemaining, flywheelDieIds: [...reroll.flywheelDieIds] };
    const manualBatch = this.rollBatch(ids, 'Manual gameplay reroll', 'gameplay', true, 'manual', false, magicChoices);
    if (!manualBatch) throw new Error('A Manual Reroll must resolve at least one die.');
    this.drain();
    if (startedDeadBoard && (reachedRoundGoal(this.state) || hasPlayableHand(activeEncounterDice(this.state),
      unavailableEncounterHands(this.state), requiredDieIds, this.state.dieRoundState, this.state.participant?.availableHands))) {
      record.rescuedDeadBoard = true; round.deadBoardRescues++; this.state.stats.deadBoardRescues++;
      this.emit({ type: 'DEAD_BOARD_RESCUED', dieIds: ids, message: 'Dead board rescued' });
    }
    this.evaluate();
    if (this.state.phase === 'round') this.state.decisionId++;
    return manualBatch;
  }
  private captureRoundCheckpoint(): void {
    const checkpoint = captureRollbackState(this.state);
    const base = checkpoint.board;
    // The checkpoint is a round-ready gameplay baseline plus the exact Shop
    // session that launched it. Bust restoration reopens this Shop without
    // generating offers, reroll allowances, exposed faces, or rewards.
    base.phase = 'shop';
    base.shop ??= { visitId: base.nextShopVisitId++, stage: 'shop', navigationHistory: ['shop'],
      offers: [], offerRerolls: 0, lifeRestores: 0,
      freeDicePurchaseAvailable: false, trainingSession: createTrainingSession(base.handLevels, false, base.infernoRewards.unlockedHands) };
    // Once the next Chapter has started, a Bust restores this as that Round's
    // retry Shop even when its contents originated in the prior post-Boss Shop.
    if (base.shop.kind) base.shop.kind = 'between_rounds';
    // The stop was consumed en route. A bust restores Camp, not a second
    // pending departure (which would reject RETRY_ROUND and lock the player).
    if ((base.rulesRevision ?? 1) >= 29) delete base.shop.road;
    if (base.bossSilenced) base.specialOfferEffects.silence = true;
    base.bossSilenced = false;
    base.flameSelection = null;
    base.specialOffer = null;
    base.roundSummary = null;
    base.bust = null;
    base.boss = null;
    base.dice = base.dice.filter(die => die.owner === 'player');
    checkpoint.encounterDice = [];
    if (this.state.participant) delete base.participant;
    this.state.roundCheckpoint = checkpoint;
  }
  private repairBrokenBrittleDice(): void {
    const repaired: number[] = [];
    for (const die of rosterDice(this.state)) {
      const brittle = effectOf(die, 'brittle');
      const runtime = brittle ? this.specialRuntime(die, 'brittle') : undefined;
      if (!runtime?.brittleBroken) continue;
      runtime.brittleBroken = false;
      repaired.push(die.id);
    }
    if (repaired.length) this.emit({ type: 'BRITTLE_REPAIRED', dieIds: repaired, dieType: 'brittle',
      message: `${repaired.map(id => this.dieLabel(id)).join(', ')} repaired Brittle simultaneously at Round end` });
  }
  retreat(): void {
    // Existing dead-board retreat remains the ordinary Heart-losing Bust path.
    // Escape Rope invokes the distinct no-Heart `retreat` reason directly.
    this.resolveBust('bust');
  }

  private resolveBust(reason: 'bust' | 'retreat' = 'bust'): void {
    const checkpoint = this.state.roundCheckpoint;
    if (!checkpoint) throw new Error('Bust occurred without a round-start checkpoint.');
    const current = this.state.stats.rounds.at(-1)!;
    const failure = {
      round: this.state.round, attempt: this.state.roundAttemptNumber, score: this.state.score, target: this.state.target,
      shortfall: this.state.target > this.state.score ? this.state.target - this.state.score : 0n, livesBefore: this.state.lives,
      livesAfter: livesAfterLoss(this.state.lives,reason === 'retreat' ? 0 : chapterRoundForRound(this.state.round)===6&&assistance(this.state).kind==='quest'?2:1),
      lifeInsuranceGold: 0, lifeInsuranceHandPlays: 0, lifeInsuranceTriggered: false,
      reason, manualRerollsRemaining: this.state.manualRerollsRemaining,
      playableHandsRemaining: currentlyPlayableManualHands(this.state).length,
    };
    this.updateQuestObjective(reason);
    const badDreamContinues = reason === 'bust' && failure.livesAfter === 0 && this.state.specialOfferEffects.badDreamRounds > 0
      && !!this.state.badDreamCheckpoint;
    if (failure.livesAfter > 0 || badDreamContinues)
      this.repairBrokenBrittleDice();
    const insurancePolicies = activeItems(this.state, 'lifeInsurance');
    const insuranceHandPlays = this.state.roundPlayCount;
    const insurancePayout = reason === 'bust' && insurancePolicies.length
      ? Math.min(100, insuranceHandPlays * 10) : 0;
    failure.lifeInsuranceGold = insurancePayout;
    failure.lifeInsuranceHandPlays = reason === 'bust' && insurancePolicies.length ? insuranceHandPlays : 0;
    failure.lifeInsuranceTriggered = reason === 'bust' && insurancePolicies.length > 0;
    for (const item of activeItems(this.state).filter(active =>
      ['littleInferno', 'lifeInsurance', 'hotIron', 'infernoLure', 'hexerLure'].includes(active.type))) {
      removeItem(this.state, item.id);
      const paid = item.type === 'lifeInsurance' && reason === 'bust';
      this.emitItem(item, paid ? 'ITEM_RESOLVED' : 'ITEM_EXPIRED', paid
        ? `Life Insurance resolved for ${insurancePayout} Gold`
        : `${item.type} expired when the Round attempt ended`, undefined,
      item.type === 'lifeInsurance' ? { eligibleHandPlays: insuranceHandPlays, goldPayout: paid ? insurancePayout : 0,
        outcome: reason } : { outcome: reason });
    }
    const terminalDice = structuredClone(this.state.dice);
    const terminalDiceTelemetry = terminalDice.map(die => ({ dieId: die.id, physicalFace: die.value,
      face: activeFace(die).rank, pips: scoringPips(activeFace(die)) }));
    const failureValues = terminalDice.map(die => activeFace(die).rank);
    const failureConsumed = [...this.state.consumed];
    const failureLastHand = current.lastHand;
    const failureLastAction = current.lastAction;
    const failedBoss = structuredClone(this.state.boss);
    const failedNodeId = this.state.currentNodeId;
    const persistentSpecialOfferState = captureBustPersistentSpecialOfferState(this.state.specialOfferEffects);
    const badDreamCheckpoint = this.state.badDreamCheckpoint;
    if (reason === 'bust' && failure.livesAfter === 0 && this.state.specialOfferEffects.badDreamRounds > 0 && badDreamCheckpoint) {
      this.emitV2({ kind: 'round_attempt_finished', outcome: 'bust', score: failure.score, target: failure.target,
        boss: this.state.boss?.type ?? null, livesBefore: failure.livesBefore, livesAfter: failure.livesAfter });
      const deathChapter = chapterNumberForRound(this.state.round);
      const destination = chapterEncounterRounds(deathChapter).miniBossRound;
      this.state.round = destination;
      this.state.roundAttemptNumber = 1;
      this.state.roundCheckpoint = null;
      this.state.badDreamCheckpoint = null;
      this.state.specialOfferEffects.badDreamRounds = 0;
      this.state.lives = 1;
      this.state.bust = null;
      this.nextTimeline('bad_dream', destination, 1, 'post_r3_shop');
      this.openShop('backward');
      if (insurancePayout) this.addGold(insurancePayout,
        `Life Insurance: +${insurancePayout} Gold for ${Math.min(10, insuranceHandPlays)} Hand plays`, 'lifeInsurance');
      this.emit({ type: 'SPECIAL_EFFECT_TRIGGERED', message: 'Bad Dream returned the current build to the post-R3 Camp with 1 Life' });
      return;
    }
    if (reason === 'bust') this.emitV2({ kind: 'round_attempt_finished', outcome: 'bust', score: failure.score, target: failure.target,
      boss: this.state.boss?.type ?? null, livesBefore: failure.livesBefore, livesAfter: failure.livesAfter });
    const failedRoundBoard = reason === 'bust' ? boardSnapshot(this.state) : undefined;
    delete this.state.silencerUsed;
    // The Archive remembers accepted manual Plays on this timeline, even after a Bust.
    if ((this.state.rulesRevision ?? 1) >= 24 && this.state.attemptHands?.length) {
      const chapter = chapterNumberForRound(this.state.round);
      const lifecycle = checkpoint.board.chapterLifecycle[chapter] ??= { specialOfferConsumed: false };
      (lifecycle.precedingHands ??= {})[this.state.round] = [...this.state.attemptHands];
    }
    restoreRollbackState(this.state, checkpoint);
    clearBootlegCopies(this.state.diceInventory);
    this.state.specialOfferEffects = restoreSpecialOfferEffectsAfterBust(
      this.state.specialOfferEffects,
      persistentSpecialOfferState,
    );
    this.state.roundCheckpoint = structuredClone(checkpoint);
    this.state.roundCheckpoint.board.specialOfferEffects = restoreSpecialOfferEffectsAfterBust(
      this.state.roundCheckpoint.board.specialOfferEffects,
      persistentSpecialOfferState,
    );
    this.state.shop ??= { stage: 'shop', offers: [], offerRerolls: 0, lifeRestores: 0,
      freeDicePurchaseAvailable: false, trainingSession: createTrainingSession(this.state.handLevels, false, this.state.infernoRewards.unlockedHands) };
    this.state.shop.lifeRestores ??= 0;
    this.nextTimeline(reason, this.state.round, failure.livesAfter > 0 ? failure.attempt + 1 : failure.attempt);
    this.state.lives = failure.livesAfter;
    if (insurancePayout) this.addGold(insurancePayout,
      `Life Insurance: +${insurancePayout} Gold for ${Math.min(10, insuranceHandPlays)} Hand plays`, 'lifeInsurance');
    this.state.roundAttemptNumber = failure.livesAfter > 0 ? failure.attempt + 1 : failure.attempt;
    this.state.bust = failure;
    this.state.bustPresentationDice = terminalDice;
    if (reason === 'bust') this.state.stats.busts.push({ ...failure, checkpointRestored: true, returnedToShop: failure.livesAfter > 0,
      retryStarted: false, runEndedNoLives: failure.livesAfter === 0 });
    this.state.phase = failure.livesAfter > 0 ? 'bust' : 'lost';
    if (failure.livesAfter === 0) { this.state.shop = null; this.state.roundCheckpoint = null; }
    this.emit({ type: reason === 'retreat' ? 'ROUND_RETREATED' : 'ROUND_BUST', amount: failure.shortfall, boss: failedBoss?.type,
      terminalDice: terminalDiceTelemetry, bustPresentationUsedFrozenDice: true,
      message: `${reason === 'retreat' ? 'RETREAT' : 'BUST'} · Round ${this.format(failure.round)} attempt ${this.format(failure.attempt)} · ${this.format(failure.score)} / ${this.format(failure.target)} · ${this.format(failure.shortfall)} short · lives ${this.format(failure.livesBefore)} → ${this.format(failure.livesAfter)}` });
    const failureEvent = this.events.at(-1);
    if (failedRoundBoard && failureEvent?.type === 'ROUND_BUST') failureEvent.failedRoundBoard = failedRoundBoard;
    if (failure.livesAfter > 0) {
      this.state.bustPresentationDice = null;
      this.state.phase = 'shop';
      const priorStage = this.state.shop!.stage ?? 'shop';
      const retryStage=progressive(this.state)?services(this.state)[0]??'train':'shop';
      this.state.shop!.stage = retryStage;
      this.state.shop!.navigationHistory = [retryStage];
      this.state.currentNodeId = failedNodeId;
      this.mapTransition(shopNodeBefore(failure.round), 'backward');
      if (priorStage !== retryStage) this.emitV2({ kind: 'shop_stage_changed', shopVisitId: this.state.shop!.visitId!,
        from: priorStage, to: retryStage });
      this.emit({ type: 'SHOP_REOPENED_AFTER_BUST',
        message: `Round ${this.format(failure.round)} attempt ${this.format(failure.attempt)} checkpoint restored · ${this.format(this.state.manualRerollsRemaining)} Rerolls left · returned to the same Camp · prepare for attempt ${this.format(failure.attempt + 1)}` });
    } else {
      this.state.stats.loss = { round: failure.round, afterHand: failureLastHand, score: failure.score, afterAction: failureLastAction,
        manualRerollsRemaining: 0, values: failureValues, consumed: failureConsumed };
      this.emit({ type: 'RUN_LOST', boss: failedBoss?.type,
        message: `Run Over: ${this.format(failure.score)} / ${this.format(failure.target)}; no Lives remain` });
    }
    if (failedBoss) {
      const encounter = [...this.state.stats.bossEncounters].reverse().find(item =>
        item.round === failure.round && item.attempt === failure.attempt && item.boss === failedBoss.type);
      if (encounter) {
        encounter.busted = true;
        encounter.calledHand = failedBoss.type === 'caller' ? failedBoss.calledHand : undefined;
        encounter.callerManualPlays = failedBoss.type === 'caller' ? failedBoss.manualHandsPlayed ?? Math.max(0, 3 - failedBoss.playsRemaining) : undefined;
        encounter.callerSatisfied = failedBoss.type === 'caller' ? failedBoss.satisfied : undefined;
        encounter.callerSatisfyingSource = failedBoss.type === 'caller' ? failedBoss.satisfyingSource : undefined;
        encounter.wardenStartingDieId = failedBoss.type === 'warden' ? failedBoss.startingDieId : undefined;
        encounter.wardenActiveDiceAtEnd = failedBoss.type === 'warden' ? failedBoss.activeDieIds.length : undefined;
      }
    }
  }

  buyVaultReroll(): void {
    const treasury = this.state.treasury!;
    treasury.progress++;
    treasury.bonus -= STEP;
    this.state.manualRerollsRemaining++;
    this.emit({ type: 'BOSS_HAND_CHANGED', boss: 'tightrope', amount: treasury.bonus,
      message: 'Emergency Manual Reroll purchased · ' + treasury.bonus + ' Gold remains in the Treasury' });
  }

  private recordMerchant(
    operation: import('./runHistoryV2').MerchantEvent['operation'],
    details: Pick<import('./runHistoryV2').MerchantEvent, 'itemId' | 'outgoingId' | 'offerId' | 'price'> = {},
  ) {
    const visit = this.state.merchant!;
    this.emitV2({
      kind: 'merchant_visit',
      operation,
      chapter: visit.chapter,
      generation: visit.generation,
      offers: visit.offers.map((o) => ({
        type: o.type,
        price: merchantPrice(o, this.state.rulesRevision),
        sold: o.sold,
        specialty: o.discount,
      })),
      balance: this.state.gold,
      paidRefreshes: visit.paid,
      favor: favorValue(this.state.quests?.favor,'merchant'),
      ...details,
    });
  }

  resolveMerchant(decision: MerchantDecision): void {
    const visit = this.state.merchant!;
    if (decision.kind === 'leave') {
      rememberShelf(visit);
      visit.complete = true;
      this.recordMerchant('departed');
      if((this.state.rulesRevision??1)>=27 && this.state.shop?.road==='merchant'){this.state.phase='shop';return;}
      this.openShop();
      return;
    }
    if (decision.kind === 'refresh') {
      const cost = merchantRefreshPrice(visit);
      if (cost) {
        this.spendGold(cost, 'Refreshed Merchant merchandise', 'merchantRefresh');
        visit.paid++;
      }
      rememberShelf(visit);
      visit.generation++;
      stockMerchant(this.state, visit);
      this.recordMerchant('refreshed', { price: cost });
      this.emit({ type: 'SPECIAL_EFFECT_TRIGGERED', message: 'The Merchant refreshed the merchandise.' });
      return;
    }
    const offer = visit.offers.find((o) => o.id === decision.offerId)!;
    const result = acquireItem(this.state, offer.type, decision.outgoing);
    if (result.replaced) this.creditItemSale(result.replaced, result.item);
    this.spendGold(
      merchantPrice(offer, this.state.rulesRevision),
      'Bought ' + ITEMS[offer.type].name + ' from the Merchant',
      'merchantPurchase',
    );
    offer.sold = true;
    if (!visit.purchases) {
      this.state.quests ??= emptyQuestJournal();
      this.state.quests.favor.merchant = adjustedFavor(visit.benefits,1);
    }
    visit.purchases++;
    this.recordMerchant('bought', {
      itemId: result.item.id,
      outgoingId: result.replaced?.id,
      offerId: offer.id,
      price: merchantPrice(offer, this.state.rulesRevision),
    });
    this.emitItemAcquisition(result, 'merchant');
  }

  openScheduledMerchant(road=false): boolean {
    const chapter = chapterNumberForRound(this.state.round);
    const last = this.state.merchant;
    if (
      (this.state.rulesRevision ?? 1) >= 14 &&
      (road || ((this.state.rulesRevision??1)<27 && this.state.chapterPlans[chapter]?.merchantRound === this.state.round)) &&
      last?.chapter !== chapter
    ) {
      const favor = favorValue(this.state.quests?.favor,'merchant');
      this.state.merchant = {
        chapter,
        generation: 0,
        paid: 0,
        benefits: favor,
        purchases: 0,
        complete: false,
        offers: [],
        previous: last?.previous ?? [],
        recent: last?.recent ?? [],
      };
      stockMerchant(this.state, this.state.merchant);
      this.state.phase = 'merchant';
      this.recordMerchant('arrived');
      this.state.roundSummary = null;
      this.emit({ type: 'SPECIAL_EFFECT_TRIGGERED', message: 'The Merchant has arrived.' });
      return true;
    }
    return false;
  }

  continuePostRoundDestination(): void {
    const localRound = chapterRoundForRound(this.state.round);
    const bossReward = this.state.roundSummary?.encounterType === 'boss';
    if ((this.state.rulesRevision ?? 1) >= 15 && localRound === 6) {
      const quest = currentQuest(this.state);
      if (quest?.chapter === chapterNumberForRound(this.state.round) && (quest.stage === 'active' || quest.stage === 'failed')) this.beginQuestSettlement('postRound');
      else this.openShop();
      return;
    }
    const teaching=currentQuest(this.state);
    if(teaching?.lesson && teaching.stage==='active' && !teaching.lesson.assistance && questComplete(teaching) && localRound<6){
      learn(this.state,teaching);
      this.state.phase='quest';
      this.recordQuest(teaching);
      return;
    }
    if((this.state.rulesRevision??1)>=28&&localRound===5&&teaching&&['active','failed'].includes(teaching.stage)){
      this.beginQuestSettlement('postRound');
      return;
    }
    if (this.openScheduledMerchant()) return;
    if (!bossReward) this.openShop();
    else if (localRound === 3) {
      const lifecycle = this.state.chapterLifecycle[chapterNumberForRound(this.state.round)];
      if ((this.state.rulesRevision ?? 1) >= 13 || lifecycle?.specialOfferConsumed) this.openShop();
      else this.openSpecialOffer();
    } else if (localRound === 6 && !this.state.chapterLifecycle[chapterNumberForRound(this.state.round)]?.flameRewardConsumed) this.openFlameSelection();
    else this.openShop();
  }

  private continuePostRoundFlow(actualInfernoDeal = false): void {
    if ((this.state.rulesRevision ?? 1) >= 11) { this.continuePostRoundDestination(); return; }
    const simulatedRounds = hexerLureRounds(this.state);
    if (simulatedRounds > 0) {
      const cooldownBefore = this.state.hexer.cooldownRemaining;
      const chanceBefore = this.state.hexer.accumulatedBaseChanceBps;
      const cooldownReduction = Math.min(cooldownBefore, simulatedRounds);
      const excessRounds = simulatedRounds - cooldownReduction;
      this.state.hexer.cooldownRemaining -= cooldownReduction;
      this.state.hexer.accumulatedBaseChanceBps = Math.min(HEXER_CONFIG.maximumChanceBps,
        chanceBefore + excessRounds * HEXER_CONFIG.baseChanceIncrementBps);
      for (const item of activeItems(this.state, 'hexerLure')) {
        removeItem(this.state, item.id);
        this.emitItem(item, 'ITEM_RESOLVED', 'Hexer Lure applied simulated Round progression', undefined,
          { simulatedRounds: item.active?.kind === 'hexerLure' ? item.active.simulatedRounds : 5,
            cooldownBefore, cooldownAfter: this.state.hexer.cooldownRemaining,
            baseChanceBeforeBps: chanceBefore, baseChanceAfterBps: this.state.hexer.accumulatedBaseChanceBps,
            infernoDeferred: actualInfernoDeal });
      }
    }
    if (this.state.runMode === 'normal') {
      const result = processHexerRound(this.state,
        {
          check: this.fixedRng('hexer.check', this.state.round, this.state.roundAttemptNumber),
          bag: this.fixedRng('hexer.bag', this.state.hexer.encounterCount, this.state.hexer.nextEncounterId),
          target: this.fixedRng('hexer.target', this.state.round, this.state.roundAttemptNumber,
            this.state.hexer.encounterCount, this.state.hexer.nextEncounterId),
        }, actualInfernoDeal,
        event => { this.emitV2({ kind: 'hexer_lifecycle', event }); });
      if (result.encounter) {
        this.state.itemDiscovery.curseReceived = true;
        this.state.phase = 'hexer';
        return;
      }
    }
    this.continuePostRoundDestination();
  }

  startHexerPresentation(): void {
    const encounter = this.state.hexer.pendingEncounter;
    if (!encounter || !encounter.presentationPending) throw new Error('A pending Hexer presentation is required.');
    encounter.presentationPending = false;
  }

  continueHexerEncounter(): void {
    if (!this.state.hexer.pendingEncounter) throw new Error('A committed Hexer encounter is required.');
    const chapterOpening = this.state.hexer.pendingEncounter.chapter !== undefined;
    this.state.hexer.pendingEncounter = null;
    if (chapterOpening) this.startRound();
    else this.continuePostRoundDestination();
  }

  private get questRegistry() { return this.options.questRegistry ?? liveQuestRegistry(this.state.rulesRevision); }

  private recordQuest(q: Quest, issued = false, huntEvent?: import('./runHistoryV2').QuestLifecycleEvent['hunt']) {
    this.emitV2({ kind: 'quest_lifecycle', ...(huntEvent && { hunt: huntEvent }), character: q.character, questId: q.id, stage: q.stage,
      progress: q.hunt ? { pelts: q.hunt.delivered ?? heldPelts(this.state), captures: Object.keys(q.hunt.captures).length } : q.collection && !q.settlement ? { [q.collection.type]: collectedLevels(this.state,q.collection.type) } : { ...q.progress },
      ...(q.collection?.review && q.settlement && q.stage !== 'completed' && { surrenderedDice:
        q.settlement.outcome === 'refused' ? [] : [...q.collection.review.selected],
        collection: { required: q.terms.requirements[0].required,
          owned: q.collection.review.dice.reduce((sum, die) => Math.min(Number.MAX_SAFE_INTEGER, sum + die.level), 0),
          delivered: q.settlement.outcome === 'refused' ? 0 : collectionQuote(q).levels } }),
      ...(issued && q.cartel?.issued && {issuedDice:[...q.cartel.issued]}),
      ...(q.cartel?.review && q.settlement && q.stage!=='completed' && {surrenderedDice:q.stage==='refused'?[]:[...q.cartel.review.selected]}),
      ...(issued && q.delivery?.issued && { issuedDice: [...q.delivery.issued] }),
      ...(q.delivery?.quote && q.settlement && q.stage !== 'completed' && { surrenderedDice:
        q.settlement.outcome === 'refused' ? [] : q.delivery.quote.dice.map(d => d.id) }),
      ...(q.stage === 'encounter' && { offer: { objective: q.terms.objective, requirements: structuredClone(q.terms.requirements),
        highRisk: q.terms.highRisk, expectedGold: q.terms.expectedGold, ...(q.hunt ? {rewardBasis: 'deliveredPelts' as const} : {allowance:q.allowance}) } }),
      ...(q.failure && { failure: q.failure }), ...(q.settlement && { settlementId: q.settlement.id, ...((q.stage !== 'completed' || huntEvent?.type === 'delivery') && { gold: q.settlement.gold }) }) });
  }

  openChapterHexer(chapter: number) {
    const encounter = commitChapterHexer(this.state, chapter, this.fixedRng('hexer.bag', chapter),
      this.fixedRng('hexer.target', chapter), event => this.emitV2({ kind: 'hexer_lifecycle', event }));
    if(encounter&&(this.state.rulesRevision??1)>=28){
      const cost=Math.max(0,-encounter.valuation);
      const q:Quest={chapter,id:encounter.id,character:'hexer',stage:'active',allowance:1,
        ...(this.state.chapterOpening?.rewinds&&{rewind:this.state.chapterOpening.rewinds}),
        arrival:chapterRoundForRound(this.state.round),
        curse:{dieId:encounter.dieId,type:encounter.curse,level:encounter.resultingLevel,cost},
        terms:{objective:'Keep the Cursed Die until the final Camp.',expectedGold:2*cost,highRisk:false,
          requirements:[{id:'curse',label:'Assigned curse',required:1}],failureConditions:['Removing the curse forfeits the reward.'],settlementMode:'confirm'},
        progress:{curse:1}};
      this.state.quests!.contracts.push(q);
      this.recordQuest(q,true);
    }
    if (encounter) this.state.phase = 'hexer';
    else this.startRound();
  }

  startChapterRound(resuming=false,occupied=false,rewound=false) {
    if (!resuming && !this.state.participant && (this.state.rulesRevision ?? 1)>=18) {
      const s=this.state, chapter=chapterNumberForRound(s.round);
      this.prepareChapter(chapter);
      captureChapter(s, chapter);
    }
    if(!resuming&&openingStop(this))return;
    if(occupied){
      const chapter=chapterNumberForRound(this.state.round)
      const journal=this.state.quests??=emptyQuestJournal()
      if(chapter>=2&&!journal.opportunities.includes(chapter))journal.opportunities.push(chapter)
      this.startRound();return
    }
    const chapter = chapterNumberForRound(this.state.round);
    const registry = this.questRegistry;
    const character = selectChapterCharacter(this.state, chapter, registry,resuming || (this.state.rulesRevision ?? 1) >= 26);
    if (!character) { this.startRound(false,rewound?'backward':'forward'); return; }
    if (!isQuestIssuer(character)) {
      this.enterChapterIfNeeded(this.state.round);
      registry[character]!.resolve(this, chapter);
      return;
    }
    const quest = createChapterQuest(this.state, chapter, character, registry);
    this.state.phase = 'quest';
    this.enterChapterIfNeeded(this.state.round);
    this.recordQuest(quest);
  }

  private updateQuestObjective(event: QuestEvent) {
    const q = currentQuest(this.state);
    if (!q || (q.stage !== 'active' && q.stage !== 'failed')) return;
    const prior = q.stage;
    const progress = { ...q.progress };
    const l=q.lesson;
    if(l && q.stage==='active'){
      if(chapterRoundForRound(this.state.round)<6){
        if(event==='roundCleared')l.banked=q.progress[l.hand];
        if(event==='bust'||event==='retreat')q.progress[l.hand]=l.banked;
      }else if(l.assistance==='guaranteed'){
        if(event==='roundCleared')l.assistance='victory';
        if(event==='bust'){
          l.assistance='defeat';
          failQuestObjective(q,'The Wanderer left after the Trial attempt.');
        }
      }
    }
    observeQuest(this.state, this.questRegistry, event);
    if (q.stage !== prior || q.terms.requirements.some(r => q.progress[r.id] !== progress[r.id])) this.recordQuest(q);
  }

  refreshQuestProgress() {
    const q = currentQuest(this.state);
    if (!q || (q.stage !== 'active' && q.stage !== 'failed')) return;
    if(q.curse&&q.stage==='active'){
      const die=this.state.diceInventory.instances[q.curse.dieId];
      if(!die||(permanentEffectOf(die,q.curse.type)?.level??0)<q.curse.level){
        q.progress.curse=0;
        failQuestObjective(q,'The assigned curse was removed.');
        this.recordQuest(q);
      }
      return;
    }
    const progress: Quest['progress'] | undefined = this.questRegistry[q.character]?.measure?.(this.state, q)
      ?? (q.arrival&&q.hunt?{pelts:heldPelts(this.state)}:undefined)
      ?? (q.character === 'caravan' ? cargoInventory(this.state.diceInventory).levels : undefined);
    if (progress && Object.keys(progress).some(key => (progress[key] ?? 0) !== (q.progress[key] ?? 0))) {
      q.progress = { ...progress };
      this.recordQuest(q);
    }
  }

  beginQuestSettlement(continuation: ItemRewardRequest['continuation'] = 'resumeShop') {
    const q = currentQuest(this.state);
    if (!q || q.chapter !== chapterNumberForRound(this.state.round) || !['active','failed'].includes(q.stage)) return;
    if (continuation === 'postRound' ? !this.state.roundSummary : this.state.phase !== 'shop' || !this.state.shop)
      throw new Error('Quest settlement requires its owning destination.');
    q.continuation = continuation;
    const prepare = this.questRegistry[q.character]?.prepareSettlement;
    if (prepare) prepare(this.state, q);
    else this.refreshQuestProgress();
    this.updateQuestObjective('settlementDue');
    const success = questComplete(q);
    if (!success && !q.collection) q.failure ??= q.arrival?'The objective was incomplete at the final Camp.':'The objective was incomplete at Chapter’s end.';
    q.settlementGold = this.questRegistry[q.character]?.compensation?.(this.state, q, success) ?? (success ? q.terms.expectedGold : 0);
    if (!Number.isSafeInteger(q.settlementGold) || q.settlementGold < 0) throw new Error('Invalid Quest settlement quote.');
    q.stage = 'settlement';
    this.state.phase = 'quest';
    this.recordQuest(q);
    if (q.terms.settlementMode === 'automatic') this.questDecision({ type: 'SETTLE_QUEST', questId: q.id });
  }

  questDecision(action: QuestAction) {
    const error = questActionError(this.state, action);
    if (error) throw new Error(error);
    const q = currentQuest(this.state)!;
    const shipment = q.cartel ?? q.delivery;
    const review = q.cartel?.review ?? q.collection?.review;
    if (review && ['SELECT_SPECIMEN','CANCEL_QUEST_DECISION','REVIEW_HANDOVER','REVIEW_REFUSAL'].includes(action.type)) {
      review.epoch = this.state.nextActionId;
      if (action.type === 'SELECT_SPECIMEN') {
        const id = action.dieId!;
        review.selected = q.cartel && action.all ? review.dice.map(d=>d.id) : review.selected.includes(id) ? review.selected.filter(selected => selected !== id) : [...review.selected, id];
      } else if (action.type === 'CANCEL_QUEST_DECISION') delete review.decision;
      else review.decision = action.type === 'REVIEW_HANDOVER' ? 'handover' : 'keep';
      return;
    }
    if (action.type === 'CANCEL_QUEST_DECISION') {
      shipment!.epoch = this.state.nextActionId;
      if(q.delivery) delete q.delivery.decision;
      delete shipment!.room;
      return;
    }
    if (action.type === 'REVIEW_HANDOVER' || action.type === 'REVIEW_REFUSAL') {
      q.delivery!.epoch = this.state.nextActionId;
      q.delivery!.decision = action.type === 'REVIEW_HANDOVER' ? 'handover' : 'keep';
      return;
    }
    if (action.type === 'ACCEPT_QUEST' && shipment && availableCargoSlots(this.state.diceInventory) < shipment.shipment.length) {
      shipment.epoch = this.state.nextActionId;
      shipment.room = true;
      return;
    }
    if(action.type==='ACK_LESSON'){
      delete q.lesson!.pending;
      this.state.phase='roundSummary';
      this.continuePostRoundDestination();
      return;
    }
    if (action.type === 'SHOW_QUEST_OFFER') {
      q.stage = 'offer';
      this.recordQuest(q);
    } else if (action.type === 'ACCEPT_QUEST' || action.type === 'DECLINE_QUEST') {
      q.stage = action.type === 'ACCEPT_QUEST' ? 'active' : 'declined';
      if(q.cartel&&q.stage==='declined')changeFavor(this.state,'cartel',-1);
      if(q.lesson&&q.stage==='declined')lessonChange(this.state,q,-1);
      if (shipment) delete shipment.room;
      if (q.stage === 'active') this.questRegistry[q.character]?.accepted?.(this.state, q);
      this.recordQuest(q, q.stage === 'active');
      this.startRound();
    } else {
      const delivered = q.hunt ? this.state.itemInventory.slots.flatMap(item => item?.type === 'pelt' ? [item.id] : []) : undefined;
      const receipt = commitQuestSettlement(this.state, q, action.type === 'REFUSE_QUEST');
      this.questRegistry[q.character]?.settled?.(this.state, q);
      if (review) {
        delete review.decision;
        if (receipt.outcome !== 'refused' && review.selected.length) this.revalidateFetchTarget('die_removed');
      }
      if (q.delivery) {
        delete q.delivery.decision;
        if (receipt.outcome !== 'refused' && q.delivery.quote!.physicalDice > 0) this.revalidateFetchTarget('die_removed');
      }
      if (receipt.gold) this.addGold(receipt.gold, 'Quest payment: +' + receipt.gold + ' Gold', 'quest');
      this.recordQuest(q, false, delivered && {type:'delivery', itemIds:delivered});
      const continuation = q.continuation!;
      this.state.phase = continuation === 'postRound' ? 'roundSummary' : 'shop';
      if (q.stage === 'rewards') this.openItemReward({ source: 'quest', heading: 'QUEST REWARDS',
        allowance: q.allowance, continuation, settlementId: receipt.id });
      else {
        // One assignment per Chapter. An already reserved collection owns this leg.
        if ((this.state.rulesRevision ?? 1) >= 30 && this.state.runMode === 'normal' && q.curse) {
          const s = this.state;
          const ticket = retaliation(s.seed, q, s.quests!.favor.hexer ?? 0);
          const stops = s.routing?.stops ?? [];
          if (ticket && ticket.round === s.round + 1 && !stops.some(o => o.round === ticket.round)) {
            s.routing = { stops: [...stops, { at: 'map', kind: 'additional', source: 'hexer-revenge',
              round: ticket.round, initiative: 'generic' }] };
          }
        }
        if(q.cartel && !q.cartel.surrendered && continuation==='postRound' && (this.state.quests!.favor.cartel??0)<=policy.retaliation) {
          if(!q.arrival)debtStop(this.state);
          else {
            this.state.routing={stops:[...(this.state.routing?.stops??[]),{at:'map',kind:'additional',source:'cartel-debt',initiative:'debt',round:this.state.round+1}]};
            this.continueItemReward(continuation);
          }
        }
        else this.continueItemReward(continuation);
      }
    }
  }
  private initializeBoardFlames(): void {
    const sixPackInvestment = flameByType(this.state, 'sixPack')?.investedGold ?? 0;
    this.state.sixPackXMult = sixPackStartingMultiplier(sixPackInvestment);
    this.state.sixPackLeftHandsPlayed = 0;
    this.state.hotStreakGoal = ownedFlameIds(this.state).has('hotStreak') ? 'pair' : null;
    this.state.handFamilyFlameStages = initialHandFamilyFlameStages(this.state);
    this.state.progressiveFlames = { topDown: 0, countDown: 0 };
  }

  private initializeBoardDice() {
    syncActiveDiceProjection(this.state);
    const bootlegs = beginBootlegCopies(this.state.diceInventory);
    this.state.dieRoundState = resetDieRoundState(rosterDice(this.state));
    return bootlegs;
  }

  private emitOpeningCopies(bootlegs: ReturnType<typeof beginBootlegCopies>): void {
    for (const [id, copy] of bootlegs) {
      const die = this.state.diceInventory.instances[id];
      this.emitSpecial(die, permanentEffectOf(die, 'bootleg')!, `Copied effects from ${this.dieLabel(copy.sourceId)}`, 'round_opening');
    }
  }

  private beginBoardStatistics(): void {
    this.state.stats.rounds.push({ round: this.state.round, attempt: this.state.roundAttemptNumber, target: this.state.target, firstCrossedScore: null,
      finalScore: 0n, clearMargin: null, cleared: false, lastHand: null, lastAction: null,
      manualRerollsGranted: this.state.manualRerollsRemaining, manualRerollChargesSpent: 0,
      manualRerollsRemainingAtClear: null, manualRerollActions: 0, deadBoardRescues: 0, scoreByHand: {}, effectScore: 0n,
      goldBefore: this.state.gold, goldBySourceBefore: structuredClone(this.state.stats.goldBySource), payout: null });
  }

  private rollOpeningRoster(): void {
    this.rollBatch(activeEncounterDice(this.state).map(die => die.id), 'Initial round roll', 'gameplay', false, 'initial_round');
  }

  /** Open a fresh actor board without opening a Chapter, paying a Round or capturing a run checkpoint. */
  openParticipantBoard(): void {
    if (!this.state.participant || this.state.stats.rounds.length) throw Error('Expected an unopened participant board.');
    const copies = this.initializeBoardDice();
    this.initializeBoardFlames();
    this.state.roundStartRosterSize = this.state.dice.length;
    this.startParticipantRoll(copies);
  }

  private startParticipantRoll(copies: ReturnType<Resolver['initializeBoardDice']>) {
    this.beginBoardStatistics();
    this.emitOpeningCopies(copies);
    this.recordUltimateTargets('round_start');
    this.recordBenchWarmerTarget('round_start');
    this.selectTargetPractice();
    this.revalidateFetchTarget('round_start_repair');
    this.ensureHotPotatoTarget();
    this.rollOpeningRoster();
    this.drain();
    if (this.state.prey) trackPrey(this.state, false);
    else if (activeHunt(this.state)) placePrey(this.state);
    this.state.decisionId++;
  }

  startRound(retry = false, direction: 'forward' | 'backward' = 'forward', trial?: import('./kingdoms').GuardianTrial): void {
    if (retry) {
      const priorBust = this.state.stats.busts.at(-1);
      if (priorBust?.round === this.state.round && !priorBust.retryStarted) priorBust.retryStarted = true;
    }
    delete this.state.treasury;
    delete this.state.attemptHands;
    delete this.state.prey;
    if (!retry && (this.state.rulesRevision??1)<27 && patrolStop(this)) return;
    this.state.randomState = { ruleset: RUN_RANDOM_RULESET, roundOrdinals: {} };
    const previousChapter = this.state.chapterLifecycle[chapterNumberForRound(this.state.round) - 1];
    const pendingPurchase = chapterRoundForRound(this.state.round) === 1 && previousChapter?.pendingDiePurchaseForNextRound;
    const precedingShopDiePurchase = this.state.shop?.diePurchased === true || pendingPurchase === true;
    if (pendingPurchase) delete previousChapter!.pendingDiePurchaseForNextRound;
    const additional = this.state.participant?.additional;
    if (!additional) this.expireCampDiscount();
    const roundStartLives = this.state.lives;
    const roundStartRosterSize = rosterDice(this.state).length;
    if (!additional) this.enterChapterIfNeeded(this.state.round);
    const chargeBeforeRoundReset = this.state.chargeXMult;
    const chargeWasArmed = this.state.chargeArmed;
    const priorBribery = { spentGold: this.state.interactiveFlames.briberyGoldSpentThisRound ?? 0,
      pendingGold: this.state.interactiveFlames.briberyPendingGold ?? 0 };
    if (this.state.chargeXMult !== 1 || this.state.chargeArmed) this.state.stats.chargeResets++;
    this.state.phase = 'round'; this.state.score = 0n; this.state.scoreByHand = {}; this.state.effectScore = 0n;
    this.state.roundTemper = { overkill: 0, boardRefresh: 0, miniBoss: 0, boss: 0, hotIron: 0 };
    if (!retry) this.state.specialOfferEffects.bottledFairyTriggeredThisRound = false;
    this.state.manualRerollsRemaining = this.state.infernoRewards.upgrades.manualRerolls;
    this.state.manualRerollsUsedThisRound = 0;
    this.state.consumed = []; this.state.scorecardCycleConsumed = []; this.state.targetPracticeHand = null; this.state.lastRoundPayout = null; this.state.roundSummary = null;
    this.state.chargeXMult = 1; this.state.chargeArmed = false; this.state.chargeAttribution = {}; this.state.chargeEvents = []; this.state.hotStreakCharges = 0;
    this.state.minigunLeftStreak = 0;
    this.state.roundPlayCount = 0;
    this.state.roundStartLives = roundStartLives;
    this.state.roundStartRosterSize = roundStartRosterSize;
    this.state.precedingShopDiePurchase = precedingShopDiePurchase;
    this.state.interactiveFlames = { burnItDownUses: 0, greaseTheEngineGoldSpentThisRound: 0,
      hotPotatoDieId: null, hotPotatoStreak: 0, dareDevilCount: 0,
      briberyGoldSpentThisRound: 0, briberyPendingGold: 0 };
    this.state.scoreWagers = { nextPackageId: 1, packages: [], pendingDoubleOrNothing: null,
      doubleOrNothing: null, allInArmed: false, allInUsedThisRound: false };
    if (chargeBeforeRoundReset !== 1 || chargeWasArmed) this.emitV2({ kind: 'charge_changed', operation: 'round_reset',
      before: chargeBeforeRoundReset, after: 1, dieIds: [] });
    if (priorBribery.spentGold > 0 || priorBribery.pendingGold > 0)
      this.emitV2({ kind: 'flame_action', flame: 'bribery', action: { type: 'bribery_round_reset', ...priorBribery } });
    this.v2LastCharge = 1;
    this.state.flameSelection = null; this.state.specialOffer = null; this.state.bust = null;
    this.state.stats.roundReached = (this.state.rulesRevision ?? 1) >= 3 || this.state.adoptedItemOffers
      ? Math.max(this.state.stats.roundReached, this.state.round) : this.state.round;
    this.state.encounterDice = [];
    const bootlegs = this.initializeBoardDice();
    const { bossType, bossSilenced, targetBreakdown } = scheduledGoal(this.state, this.state.round);
    if (bossType) this.state.bossSchedule[this.state.round] = bossType;
    const { chapter: _targetChapter, localRound: _targetLocalRound, ...computedHistoryTargetBreakdown } = targetBreakdown;
    const { chapterNumber: scenarioChapter, chapterRound: scenarioChapterRound } = chapterPosition(this.state.round);
    this.state.target = targetBreakdown.finalGoal;
    if (!additional && (this.state.rulesRevision ?? 1) >= 13) {
      if (scenarioChapterRound < 3) this.state.attemptHands = (this.state.rulesRevision ?? 1) >= 24
        ? [...(this.state.chapterLifecycle[scenarioChapter]?.precedingHands?.[this.state.round] ?? [])] : [];
      const id = treasuryAt(this.state, this.state.round);
      if (id && TREASURIES[id].mechanic === bossType) {
        const lifecycle = this.state.chapterLifecycle[scenarioChapter];
        const used = new Set(Object.values(lifecycle?.precedingHands ?? {}).flat());
        const eligible = availableHandIds(this.state).filter(hand =>
          !handIsStructurallyImpossible(hand, rosterDice(this.state).length) && ((this.state.rulesRevision ?? 1) >= 24 || !used.has(hand)));
        const attemptKey = [this.state.historyV2TimelineId, this.state.round, this.state.roundAttemptNumber, this.state.nextActionId].join('.');
        this.state.treasury = beginTreasury(id, eligible, !!lifecycle?.treasuryPaid, attemptKey);
        if ((this.state.rulesRevision ?? 1) >= 24 && id !== 'foundry') {
          const t = this.state.treasury;
          t.pot = true;
          t.eligible = [];
          if (id === 'archive') {
            const chapter = this.state.chapterLifecycle[scenarioChapter] ??= { specialOfferConsumed: false };
            chapter.archiveTargets ??= archiveTargets(this.state.seed, scenarioChapter, eligible, Object.values(chapter.precedingHands ?? {}).flatMap(ids => ids ?? []));
            t.eligible = [...chapter.archiveTargets];
          }
          if (t.settledPreviously) t.bonus = 0;
        }
      }
    }
    const ownsTrial = !this.state.treasury?.pot && (!this.state.participant || (this.state.participant.participantId === 'human'
      && trial !== undefined && bossType === trial));
    this.state.boss = ownsTrial && bossType ? createBossRuntime(this.state.seed, this.state.round, bossType, {
      handPlayCounts: this.state.handPlayCounts,
      playerDieIds: rosterDice(this.state).map(die => die.id),
      eligibleHands: availableHandIds(this.state).filter(hand => HANDS[hand].rank !== undefined || HANDS[hand].size! <= rosterDice(this.state).length),
    }) : null;
    delete this.state.silencerUsed;
    if (trial==='marathon' && this.state.boss?.type==='marathon') this.state.boss.share=true;
    this.state.bossSilenced = ownsTrial && bossSilenced;
    if (this.state.bossSilenced) this.state.specialOfferEffects.silence = false;
    if (!this.state.bossSilenced && this.state.boss?.type === 'neglected')
      this.state.consumed.push(...this.state.boss.neglectedHands);
    if (!this.state.bossSilenced && this.state.boss?.type === 'tightrope') this.state.manualRerollsRemaining = 0;
    if (!this.state.bossSilenced && (this.state.boss?.type === 'magician' || this.state.boss?.type === 'fly'))
      this.state.manualRerollsRemaining *= 2;
    if (!this.state.bossSilenced && this.state.boss?.type === 'magician') {
      const missingDieId = this.state.boss.missingDieId;
      if (missingDieId !== null) {
        const missingDie = this.state.dice.find(die => die.id === missingDieId);
        if (!missingDie) throw new Error('The Magician requires an equipped player die to disappear.');
      }
    }
    this.refreshMint();
    this.initializeBoardFlames();
    if (additional) {
      this.state.shop = null;
      this.state.roundCheckpoint = null;
      this.startParticipantRoll(bootlegs);
      return;
    }
    if (direction === 'backward') this.state.shop = null;
    this.captureRoundCheckpoint();
    this.state.shop = null;
    const destination=encounterNode(this.state.round,bossType,this.state.treasury?.id);
    if ((this.state.rulesRevision ?? 1) >= 20 && (retry || ((this.state.rulesRevision??1)>=21 && this.state.currentNodeId===destination.id))) this.state.currentNodeId = destination.id;
    else if ((!this.state.routing && !this.state.participant) || this.state.currentNodeId !== destination.id)
      this.mapTransition(destination, direction);
    this.beginBoardStatistics();
    const v2RoundStarted = this.emitV2({ kind: 'round_attempt_started', chapter: scenarioChapter,
      chapterRound: scenarioChapterRound, retry, target: computedHistoryTargetBreakdown,
      boss: this.state.boss?.type ?? bossType ?? null, lives: this.state.lives,
      dice: activeEncounterDice(this.state).map(die => this.historyDie(die.id)),
      flames: structuredClone(flameInstances(this.state)) });
    this.emitOpeningCopies(bootlegs);
    this.recordUltimateTargets(retry ? 'retry' : 'round_start', retry);
    this.recordBenchWarmerTarget(retry ? 'retry' : 'round_start', retry);
    if (this.state.boss) {
      const boss = this.state.boss;
      this.state.stats.bossEncounters.push({ boss: boss.type, round: this.state.round, attempt: this.state.roundAttemptNumber,
        started: true, cleared: false, busted: false,
        calledHand: boss.type === 'caller' ? boss.calledHand : undefined,
        wardenStartingDieId: boss.type === 'warden' ? boss.startingDieId : undefined });
      this.emit({ type: 'BOSS_STARTED', boss: boss.type,
        message: `${boss.type.toUpperCase()} · Round ${this.format(this.state.round)} · Attempt ${this.format(this.state.roundAttemptNumber)} · goal ${this.format(this.state.target)}` });
      if (this.state.bossSilenced) this.emit({ type: 'SPECIAL_EFFECT_TRIGGERED', boss: boss.type,
        message: `Silence disabled ${boss.type.toUpperCase()} for this encounter` });
      if (!this.state.bossSilenced && boss.type === 'caller') this.emit({ type: 'CALLER_CALLED', boss: 'caller', hand: boss.calledHand, amount: 3,
        message: `${this.challengeName('The Caller')} demands ${HANDS[boss.calledHand].name} within 3 plays` });
      if (!this.state.bossSilenced && boss.type === 'fly' && boss.flyHand) this.emit({ type: 'BOSS_HAND_CHANGED', boss: 'fly', hand: boss.flyHand,
        bossState: 'target', message: `The Fly started on ${HANDS[boss.flyHand].name}` });
      if (!this.state.bossSilenced && boss.type === 'magician') this.emit({ type: 'BOSS_HAND_CHANGED', boss: boss.type,
        message: boss.missingDieId === null
          ? `${this.challengeName('The Magician')} calls ${boss.calledHands.map(hand => HANDS[hand].name).join(', ')}; the final die remains`
          : `${this.challengeName('The Magician')} calls ${boss.calledHands.map(hand => HANDS[hand].name).join(', ')}; ${this.dieLabel(boss.missingDieId)} disappeared` });
      if (!this.state.bossSilenced && boss.type === 'neglected') this.emit({ type: 'BOSS_HAND_CHANGED', boss: boss.type,
        hands: [...boss.neglectedHands], amount: 0, bossState: 'restricted',
        message: `The Neglected disabled ${boss.neglectedHands.map(hand => HANDS[hand].name).join(' and ')} until 6 hands have been played` });
    }
    if (!this.state.boss) this.emit({ type: retry ? 'ROUND_RETRY_STARTED' : 'ROUND_STARTED',
      message: `Round ${this.format(this.state.round)} — Attempt ${this.format(this.state.roundAttemptNumber)} — goal ${this.format(this.state.target)}; Charge reset to ×1` });
    this.selectTargetPractice();
    this.revalidateFetchTarget('round_start_repair');
    this.ensureHotPotatoTarget();
    this.v2ParentSeq = v2RoundStarted.seq;
    if (!this.state.bossSilenced && this.state.boss?.type === 'warden') {
      const playerDice = rosterDice(this.state);
      if (!playerDice.length) throw new Error('The Warden requires at least one player die.');
      this.rollBatch(playerDice.map(die => die.id), 'Warden opening roll', 'wardenSetup', false, 'warden_opening');
      if ((this.state.rulesRevision ?? 1) >= 31) this.activateStartingDie(playerDice[0].id);
    } else this.rollOpeningRoster();
    this.drain();
    this.ensureNeglectedOpeningPlay();
    if (this.state.prey) trackPrey(this.state, false);
    else if (activeHunt(this.state)) placePrey(this.state);
    this.evaluate();
    if (v2RoundStarted.kind === 'round_attempt_started')
      v2RoundStarted.dice = activeEncounterDice(this.state).map(die => this.historyDie(die.id));
    if (this.state.phase === 'round') this.state.decisionId++;
  }
  freshOffers(reason: 'initial' | 'reroll' = 'initial'): void {
    const refreshOrdinal = (this.state.shop!.offerRerolls ?? 0) + (this.state.shop!.freeOfferRerollsUsed ?? 0);
    const rng = this.fixedRng('offer.diceShop', this.state.round, refreshOrdinal);
    this.state.shop!.offers = createDiceOffers(rng, () => this.state.nextOfferId++);
    if (reason === 'reroll' && (this.state.rulesRevision ?? 1) >= 7)
      assistCollectorShop(this.state, currentQuest(this.state), refreshOrdinal);
    const offerSet = this.state.shop!.offers.map(offer => ({ name: SPECIAL_DICE[offer.dieType!].name, rarity: offer.rarity! }));
    this.log({ type: 'OFFERS_REFRESHED', offerSet,
      message: `Dice offers: ${offerSet.map(item => `${item.name} [${item.rarity}]`).join(', ')}` });
    this.emitV2({ kind: 'shop_offers_presented', pool: 'dice', reason, shopVisitId: this.state.shop!.visitId,
      offers: this.state.shop!.offers.map(offer => ({ id: offer.id, contentId: offer.dieType!,
        rarity: offer.rarity!, price: offer.price! })) });
  }
  freshFlameOffers(): void {
    const owned = ownedFlameIds(this.state);
    const pool = eligibleFlameIds(this.state).filter(id => !owned.has(id));
    const rng = this.fixedRng('offer.flame', chapterNumberForRound(this.state.round), this.state.round);
    const selected = selectFlameRewardTypes(pool, rng);
    this.state.flameSelection!.offers = selected.map(flame => ({ id: this.state.nextOfferId++, flame }));
    const offerSet = selected.map(id => ({ name: FLAMES[id].name, rarity: FLAMES[id].rarity }));
    this.log({ type: 'FLAME_OFFERS_REFRESHED', offerSet,
      message: `Flame offers: ${offerSet.map(item => `${item.name} [${rarityLabel(item.rarity)}]`).join(', ')}` });
    this.emitV2({ kind: 'shop_offers_presented', pool: 'flame', reason: 'reward',
      offers: this.state.flameSelection!.offers.map(offer => ({ id: offer.id, contentId: offer.flame,
        rarity: FLAMES[offer.flame].rarity })) });
  }
  private generateLegacySpecialOffers(rng: RandomSource, repetitionProtection: boolean) {
    const pool = eligibleSpecialOfferTypes(this.state);
    const itemPool = eligibleItemTypes(this.state);
    const itemFamilies = Array.from({ length: 3 }, () => itemAcquisitionPossible(this.state)
      && rollItemSpecialOfferFamily(rng));
    const repetition = planSpecialOfferRepetition(this.state, pool, itemPool,
      itemFamilies.filter(item => !item).length, itemFamilies.filter(Boolean).length, repetitionProtection);
    const generatedItems: (ItemType | null)[] = [];
    const excludedItems: ItemType[] = [];
    let rarityFallbacks = 0;
    let familyFallbacks = 0;
    const repetitionBlockedItems = itemPool.filter(type => !repetition.itemCandidates.includes(type));
    for (const itemFamily of itemFamilies) {
      if (!itemFamily) { generatedItems.push(null); continue; }
      const result = generateItemTypeWithDiagnostics(this.state, rng,
        [...repetitionBlockedItems, ...excludedItems]);
      generatedItems.push(result.type);
      if (result.type) excludedItems.push(result.type);
      else familyFallbacks++;
      if (result.rarityFallback) rarityFallbacks++;
    }
    const nonItemCount = generatedItems.filter(type => type === null).length;
    const selected = rarityFirstSelection(repetition.ordinaryCandidates, nonItemCount, type => SPECIAL_OFFERS[type].rarity,
      OFFER_RARITY_WEIGHTS.specialOffer, rng);
    if (selected.length !== nonItemCount)
      throw new Error('Unable to generate a valid duplicate-free Special Offer screen.');
    let nonItemIndex = 0;
    const offers = generatedItems.map(itemType => {
      if (itemType) return { id: this.state.nextOfferId++, type: 'item', itemType } satisfies SpecialOffer;
      const type = selected[nonItemIndex++];
      const offer: SpecialOffer = { id: this.state.nextOfferId++, type };
      if (type === 'focus') {
        const hands = availableHandIds(this.state);
        offer.hand = hands[randomIndex(rng, hands.length)];
      }
      return offer;
    });
    return { offers, repetition, familyFallbacks, rarityFallbacks };
  }

  freshSpecialOffers(repetitionProtection = true): void {
    const selection = this.state.specialOffer!;
    const reward = selection.reward;
    if (reward && selection.offers.length) throw new Error('Item reward choices are already frozen.');
    const rng = reward?.source === 'quest'
      ? this.fixedRng('reward.items', this.state.round, this.state.specialOfferRepetition.screenOrdinal + 1)
      : this.fixedRng('offer.special', chapterNumberForRound(this.state.round), this.state.round);
    if (this.state.adoptedItemOffers) migrateLegacyOfferIdentities(this.state);
    const itemOnly = !!reward || (this.state.rulesRevision ?? 1) >= 3 || this.state.adoptedItemOffers;
    const { offers, repetition, familyFallbacks, rarityFallbacks } = itemOnly
      ? generateItemRewardChoices(this.state, rng, repetitionProtection)
      : this.generateLegacySpecialOffers(rng, repetitionProtection);
    selection.offers = offers;
    selection.screenOrdinal = repetition.screenOrdinal;
    commitSpecialOfferPresentation(this.state, repetition.screenOrdinal, offers);
    const offerSet = offers.map(offer => ({ name: specialOfferName(offer), rarity: specialOfferRarity(offer) }));
    this.log({ type: 'SPECIAL_OFFER_OPENED', offerSet,
      message: `${reward?.heading ?? 'Special Offers'}: ${offerSet.map(item => `${item.name} [${diceRarityLabel(item.rarity)}]`).join(', ')}` });
    this.emitV2({ kind: 'shop_offers_presented', pool: 'special_offer', reason: 'reward',
      ...(reward && { itemReward: { source: reward.source, allowance: reward.allowance } }),
      offers: offers.map(offer => ({ id: offer.id,
        contentId: offer.type === 'item' ? offer.itemType : offer.type, rarity: specialOfferRarity(offer),
        identity: specialOfferIdentity(offer) })),
      repetition: { screenOrdinal: repetition.screenOrdinal, excluded: repetition.excluded,
        relaxed: repetition.relaxed, generationFallbacks: { family: familyFallbacks, rarity: rarityFallbacks } } });
  }
  selectTargetPractice(): void {
    if (!ownedFlameIds(this.state).has('targetPractice')) return;
    const rng = this.fixedRng('flame.targetPractice', this.state.round, this.state.roundAttemptNumber,
      flameByType(this.state, 'targetPractice')?.instanceId ?? 'missing');
    const candidates: HandId[] = [];
    const rightHands = availableRightHandIds(this.state);
    if (!rightHands.length) return;
    const counts = [...new Set(rightHands.map(hand => this.state.handPlayCounts[hand]))].sort((a, b) => a - b);
    for (const count of counts) {
      const tied = rightHands.filter(hand => this.state.handPlayCounts[hand] === count);
      while (tied.length && candidates.length < 3) candidates.push(tied.splice(randomIndex(rng, tied.length), 1)[0]);
      if (candidates.length === 3) break;
    }
    this.state.targetPracticeHand = candidates[randomIndex(rng, candidates.length)];
    this.emit({ type: 'TARGET_PRACTICE_SELECTED', flame: 'targetPractice', hand: this.state.targetPracticeHand,
      message: `Target Practice: ${HANDS[this.state.targetPracticeHand].name}` });
  }
  private expireCampDiscount(): void {
    for (const item of activeItems(this.state, 'discountCard')) {
      removeItem(this.state, item.id);
      this.emitItem(item, 'ITEM_EXPIRED', 'Discount Card expired when its Camp visit ended', undefined,
        { shopVisitId: item.active?.kind === 'discountCard' ? item.active.shopVisitId : null });
    }
  }

  startChapterInferno(): void {
    const chapter = chapterNumberForRound(this.state.round);
    if (this.state.shop?.diePurchased) this.state.chapterLifecycle[chapter]!.pendingDiePurchaseForNextRound = true;
    this.expireCampDiscount();
    this.state.shop = null;
    this.state.infernoVisit = { chapter, stage: 'intro', greeting: chapterGreeting(this.state, chapter),
      ...(this.state.chapterOpening?.chapter===chapter && this.state.chapterOpening.rewinds && {timeTravelled:true as const}) };
    this.emitV2({kind:'chapter_inferno',chapter,step:'arrived'});
    this.state.phase = 'infernoVisit';
    this.state.itemDiscovery.infernoEncountered = true;
    this.emit({ type: 'SPECIAL_EFFECT_TRIGGERED', message: 'You approach the campfire.' });
  }

  advanceChapterInferno(): void {
    const visit = this.state.infernoVisit!;
    if (visit.stage === 'intro') {
      if(firstGift(this.state))this.state.campLevel=3;
      visit.stage = 'performance';
      this.performInfernoEvaluation();
      this.emitV2({kind:'chapter_inferno',chapter:visit.chapter,step:'evaluated',power:this.state.infernoMeter.current?.actualFlamePower,tier:this.state.infernoEvaluation?.tier});
      if (this.state.infernoMeter.current) this.state.phase = 'infernoMeter';
      else this.openChapterGift();
    } else if (firstGift(this.state) && (visit.stage==='invest'||visit.stage==='closing')) {
      this.state.chapterLifecycle[visit.chapter]!.infernoCompleted=true;
      this.emitV2({kind:'chapter_inferno',chapter:visit.chapter,step:'completed'});
      delete this.state.infernoVisit;
      this.openShop();
    } else if (visit.stage === 'invest') {
      visit.stage = 'closing';
    } else if (visit.stage === 'closing') {
      this.state.chapterLifecycle[visit.chapter]!.infernoCompleted = true;
      this.emitV2({kind:'chapter_inferno',chapter:visit.chapter,step:'completed'});
      delete this.state.infernoVisit;
      this.state.infernoMeter.current = null;
      if ((this.state.rulesRevision ?? 1) >= 26) { this.openShop(); return; }
      this.state.round++;
      this.state.roundAttemptNumber = 1;
      this.startChapterRound();
    }
  }

  private openChapterGift(): void {
    this.state.infernoVisit!.stage = 'gift';
    this.state.infernoMeter.current = null;
    this.openFlameSelection();
  }

  finishFlameGift(instanceId?: number): void {
    const visit = this.state.infernoVisit;
    if (!visit) { this.openShop(); return; }
    this.state.flameSelection = null;
    visit.flameInstanceId = instanceId;
    this.emitV2({kind:'chapter_inferno',chapter:visit.chapter,step:'gift',flameInstanceId:instanceId});
    visit.stage = instanceId !== undefined && (firstGift(this.state)||this.state.gold > 0) ? 'invest' : 'closing';
    this.state.phase = 'infernoVisit';
    this.state.chapterLifecycle[visit.chapter]!.flameRewardConsumed = true;
  }

  private performInfernoEvaluation(): void {
    const blockedCooldownRound = this.state.infernoVisit ? 0 : this.state.infernoDealCooldownRounds;
    const assets = ownedEngulfmentAssets(this.state);
    const lureFactor = this.state.infernoVisit ? 1 : infernoLureFactor(this.state);
    if (!assets.length) {
      this.state.infernoEvaluation = null;
      this.state.infernoMeter.current = null;
      if (blockedCooldownRound > 0) this.state.infernoDealCooldownRounds--;
      return;
    }
    const offering = evaluateEngulfmentOffering(this.state, assets);
    const perceivedOffering = Number((offering.offeringMultiplier * lureFactor).toFixed(12));
    const evaluation = blockedCooldownRound > 0 ? null : createInfernoEvaluation(this.state, lureFactor);
    this.state.infernoMeter = prepareInfernoMeterPresentation(this.state.infernoMeter, {
      round: this.state.round,
      actualFlamePower: perceivedOffering,
      maximumPotential: maximumPossibleEngulfmentReadiness(this.state, assets) * lureFactor,
      evaluation,
      cooldownRounds: blockedCooldownRound,
    });
    if (blockedCooldownRound > 0) this.state.infernoDealCooldownRounds--;
    if (!evaluation) {
      this.state.infernoEvaluation = null;
      for (const item of activeItems(this.state, 'infernoLure')) {
        removeItem(this.state, item.id);
        this.emitItem(item, 'ITEM_EXPIRED', 'Inferno Lure expired without an applicable Deal', undefined,
          { factor: lureFactor, cooldownBlocked: blockedCooldownRound > 0 });
      }
      return;
    }
    this.state.infernoProgress.evaluationIndex = evaluation.evaluationIndex;
    this.state.infernoProgress.previousReadiness = evaluation.readiness;
    this.state.infernoProgress.recentAction = 'none';
    this.state.infernoProgress.declinedAtEvidenceRoundId = null;
    this.state.infernoEvaluation = evaluation;
    this.state.itemDiscovery.infernoEncountered = true;
    this.emitV2({ kind: 'inferno_evaluated', evaluation: structuredClone(evaluation) });
  }
  engulfNow(): void {
    const evaluation = this.state.infernoEvaluation;
    if (!evaluation?.success || evaluation.engulfed
      || !qualifiesForEngulfment(evaluation, this.state.rulesRevision))
      throw new Error('Select Flames with enough joint effective power.');
    this.state.itemDiscovery.infernoEncountered = true;
    const ownedKeys = new Set(ownedEngulfmentAssets(this.state).map(engulfmentAssetKey));
    if (evaluation.flamesSnuffed.some(asset => !ownedKeys.has(engulfmentAssetKey(asset))))
      throw new Error('The frozen Inferno offering no longer matches the current build.');
    const requestedDie = evaluation.requestedDieId === null ? null
      : this.state.diceInventory.instances[evaluation.requestedDieId];
    if (evaluation.requestedDieId !== null && !requestedDie)
      throw new Error('The frozen Inferno die request no longer matches the current build.');
    if (requestedDie && isCollectibleCursed(requestedDie))
      throw new Error('A Cursed Die cannot be consumed by Inferno Engulfment.');
    const requestedRosterIndex = evaluation.requestedDieId === null ? -1
      : this.state.diceInventory.roster.indexOf(evaluation.requestedDieId);
    const requestedStorageIndex = evaluation.requestedDieId === null ? -1
      : this.state.diceInventory.storage.indexOf(evaluation.requestedDieId);
    if (evaluation.requestedDieId !== null && requestedRosterIndex < 0 && requestedStorageIndex < 0)
      throw new Error('The frozen Inferno die request is no longer owned.');

    for (const asset of evaluation.flamesSnuffed) {
      delete this.state.chargeAttribution[asset.instanceId];
      removeFlameInstance(this.state, asset.instanceId);
    }
    if (requestedDie) {
      delete this.state.diceInventory.instances[requestedDie.id];
      delete this.state.dieRoundState[requestedDie.id];
      if (requestedRosterIndex >= 0) {
        const replacement = createCollectibleDie(this.state.diceInventory.nextDieId++, 'basic');
        replacement.effects = [createDieEffect(replacement.id, 'basic', 1)];
        this.state.diceInventory.instances[replacement.id] = replacement;
        this.state.diceInventory.roster[requestedRosterIndex] = replacement.id;
      } else this.state.diceInventory.storage[requestedStorageIndex] = null;
      syncActiveDiceProjection(this.state);
      this.revalidateFetchTarget('die_removed');
    }
    this.state.engulfmentLevel = evaluation.infernoLevelAfter;
    this.state.infernoMultiplier = evaluation.infernoMultiplierAfter;
    if (!ownedFlameIds(this.state).has('fetch')) this.state.fetchTarget = null;
    if (!ownedFlameIds(this.state).has('targetPractice')) this.state.targetPracticeHand = null;
    this.state.handFamilyFlameStages = Object.fromEntries(Object.entries(this.state.handFamilyFlameStages)
      .filter(([flame]) => ownedFlameIds(this.state).has(flame as Flame)));
    recalculateMaxCharge(this.state);
    evaluation.engulfed = true;
    for (const item of activeItems(this.state, 'infernoLure')) {
      removeItem(this.state, item.id);
      this.emitItem(item, 'ITEM_RESOLVED', 'Inferno Lure resolved with the accepted Inferno Deal', undefined,
        { factor: item.active?.kind === 'infernoLure' ? item.active.factor : 1 });
    }
    if (this.state.runMode === 'scenario' && this.state.scenario && !this.state.scenario.completionAcknowledged)
      this.state.scenario.completionPending = true;
    this.emitV2({ kind: 'engulfment_attempted', shopVisitId: this.state.nextShopVisitId, attemptNumber: 1,
      infernoLevelBefore: evaluation.infernoLevelBefore, infernoLevelAfter: evaluation.infernoLevelAfter,
      infernoMultiplierBefore: evaluation.infernoMultiplierBefore, infernoMultiplierAfter: evaluation.infernoMultiplierAfter,
      engulfmentCountBefore: evaluation.engulfmentCountBefore, engulfmentCountAfter: evaluation.engulfmentCountAfter,
      offerings: evaluation.flames.map(item => ({ asset: structuredClone(item.asset) })),
      evidenceRounds: structuredClone(evaluation.evidenceRounds), offeringMultiplier: evaluation.selectedEffectiveValue,
      fullCollectionEffectivePower: evaluation.effectiveValue,
      individualFlamePowers: evaluation.flames.map(item => ({ asset: structuredClone(item.asset),
        effectivePower: item.hiddenStrength })),
      selectedInstanceIds: [...evaluation.selectedFlameInstanceIds],
      selectedEffectivePower: evaluation.selectedEffectiveValue,
      earnedInfernoFactor: evaluation.earnedInfernoFactor,
      requiredMultiplier: evaluation.threshold, success: true,
      overqualification: Math.max(0, evaluation.selectedEffectiveValue - evaluation.threshold),
      left: structuredClone(evaluation.left), right: structuredClone(evaluation.right),
      flamesSnuffed: structuredClone(evaluation.flamesSnuffed), questForfeited: false, returnedToShop: true });
    this.recordUltimateTargets('engulfment');
    this.recordBenchWarmerTarget('engulfment');
    this.state.infernoProgress.previousReadiness = 0;
    this.emit({ type: 'INFERNO_EVALUATED',
      message: `Engulfment accepted: Inferno ${this.format(evaluation.infernoMultiplierBefore)} to ${this.format(evaluation.infernoMultiplierAfter)}; ${this.format(evaluation.flamesSnuffed.length)} Flame${evaluation.flamesSnuffed.length === 1 ? '' : 's'} snuffed` });
  }
  openInfernoReward(): void {
    if (!this.state.infernoEvaluation?.engulfed) throw new Error('A successful Engulfment is required.');
    if (!this.state.infernoRewards.pending) {
      const screenNumber = this.state.infernoRewards.screenCount + 1;
      const selection = generateInfernoRewardSelection(this.state,
        this.fixedRng('offer.inferno', screenNumber),
        this.state.infernoEvaluation.rewardClaimCount);
      this.state.infernoRewards.pending = selection;
      this.state.infernoRewards.screenCount = selection.screenNumber;
      const offers = selection.offers.map(id => ({ ...infernoOffer(id, this.state.rulesRevision),
        recycled: selection.recycledOfferIds.includes(id) }));
      this.emitV2({ kind: 'inferno_reward_offered', screenNumber: selection.screenNumber, offers });
      this.emit({ type: 'INFERNO_REWARD_OFFERED',
        message: `INFERNO REWARD · OFFERED · ${offers.map(item => `${item.id} / ${item.name} / ${item.category} / ${item.rarity}${item.recycled ? ' / recycled' : ''}`).join('; ') || 'no valid offers'}` });
    }
    this.state.phase = 'infernoReward';
    if (!this.state.infernoRewards.pending.offers.length) this.finishInfernoReward();
  }
  private applyInfernoReward(offerId: InfernoRewardOfferId): string {
    if (isBattlePower(offerId)) {
      if (!infernoRewardEligible(this.state, offerId)) throw new Error('Ineligible battle power.');
      return INFERNO_REWARD_OFFERS[offerId].description;
    }
    const structuralEffect = applyStructuralInfernoReward(this.state, offerId);
    if (structuralEffect) {
      const hand = INFERNO_HAND_BY_OFFER[offerId];
      return hand ? `${HANDS[hand].name} unlocked at the current ${leftHand(hand) ? 'Left' : 'Right'} baseline, Level ${this.state.handLevels[hand]}.`
        : structuralEffect;
    }
    const upgrades = this.state.infernoRewards.upgrades;
    switch (offerId) {
      case 'extraReroll': upgrades.manualRerolls = 4; return 'Permanent Manual Rerolls increased to 4.';
      case 'extraReroll2': upgrades.manualRerolls = 5; return 'Permanent Manual Rerolls increased to 5.';
      case 'maxHeart': case 'maxHeart2':
        upgrades.maxLives++; this.state.lives = Math.min(upgrades.maxLives, this.state.lives + 1);
        return `Maximum Hearts increased to ${upgrades.maxLives}; current Hearts increased to ${this.state.lives}.`;
      case 'higherInterest':
      case 'higherInterest2':
        if ((this.state.rulesRevision ?? 1) >= 33) return infernoOffer(offerId, this.state.rulesRevision).description;
        upgrades.interestCap += offerId === 'higherInterest' ? 5 : 10;
        return `Maximum Interest payout increased to ${upgrades.interestCap} Gold.`;
      case 'freeShopReroll': upgrades.freeShopRerolls = 1; return 'The first Dice offer refresh at each Camp is free.';
      case 'freeShopReroll2': upgrades.freeShopRerolls = 2; return 'The first 2 Dice offer refreshes at each Camp are free.';
      case 'temperCapacity': upgrades.overkillTemperCap += 5; return `Maximum Overkill Temper increased to ${upgrades.overkillTemperCap}.`;
      case 'temperCapacity2': upgrades.overkillTemperCap += (this.state.rulesRevision ?? 1) >= 32 ? 5 : 10; return `Maximum Overkill Temper increased to ${upgrades.overkillTemperCap}.`;
      case 'goldWindfall': this.addGold(100, 'Inferno Reward · Gold Windfall: +100 Gold', 'infernoReward'); return 'Immediately gained 100 Gold.';
      case 'temperWindfall': this.addTemper(100, 'infernoReward', 'Inferno Reward · Temper Windfall'); return 'Immediately gained 100 Temper.';
      case 'itemStockpile': {
        const emptyCount = this.state.itemInventory.slots.filter(slot => slot === null).length;
        if (!emptyCount) throw new Error('Item Stockpile requires at least one empty item slot.');
        const generated: ItemType[] = [];
        for (let index = 0; index < emptyCount; index++) {
          const itemType = generateItemType(this.state, this.fixedRng('reward.itemStockpile',
            this.state.infernoRewards.pending?.screenNumber ?? this.state.infernoRewards.screenCount,
            'itemStockpile', index));
          if (!itemType) throw new Error('No discovered item is eligible for Item Stockpile.');
          generated.push(itemType);
        }
        const results = acquireItemsIntoEmptySlots(this.state, generated);
        for (const result of results) this.emitItemAcquisition(result, 'itemStockpile');
        return `Filled ${results.length} empty item slot${results.length === 1 ? '' : 's'}: ${results.map(result => ITEMS[result.item.type].name).join(', ')}.`;
      }
      case 'biggerBackpack': {
        const beforeCapacity = this.state.itemInventory.capacity;
        const capacity = increaseItemCapacity(this.state);
        this.emitV2({ kind: 'item_inventory_changed', change: 'capacity_upgraded', source: 'biggerBackpack',
          beforeCapacity, afterCapacity: capacity });
        this.emit({ type: 'ITEM_CAPACITY_INCREASED', itemDetails: { capacity, source: 'biggerBackpack' },
          message: `Bigger Backpack increased item capacity to ${capacity}.` });
        return `Permanent item capacity increased to ${capacity}.`;
      }
      default: {
        const build = CURATED_DIE_BUILDS[offerId];
        if (build) {
          const die = createCuratedRewardDie(this.state, offerId);
          if (!placeCuratedRewardDie(this.state, die)) throw new Error('Make Room before claiming this die.');
          syncActiveDiceProjection(this.state);
          return `Received die ${die.id}: ${build.map(([type, level]) => `${SPECIAL_DICE[type].name} ${level}`).join(' + ')}.`;
        }
        throw new Error(`Unknown Inferno Reward ${offerId}.`);
      }
    }
  }
  chooseInfernoReward(offerId: InfernoRewardOfferId): void {
    const selection = this.state.infernoRewards.pending;
    if (!selection?.offers.includes(offerId)) throw new Error('Choose an offered Inferno Reward.');
    if (CURATED_DIE_BUILDS[offerId] && !firstPurchaseSlot(this.state.diceInventory)) {
      selection.makeRoomOfferId = offerId;
      return;
    }
    const effect = this.applyInfernoReward(offerId);
    this.finalizeInfernoReward(offerId, effect);
  }
  placeInfernoRewardDie(destination: DiceSlotRef, expectedDieId: number): void {
    const selection = this.state.infernoRewards.pending;
    const offerId = selection?.makeRoomOfferId;
    if (!selection || !offerId || !CURATED_DIE_BUILDS[offerId]) throw new Error('No curated die is waiting for placement.');
    const current = destination.area === 'roster' ? this.state.diceInventory.roster[destination.index]
      : this.state.diceInventory.storage[destination.index];
    if (current !== expectedDieId || current == null) throw new Error('The selected replacement die changed.');
    const die = createCuratedRewardDie(this.state, offerId);
    delete this.state.diceInventory.instances[current];
    this.state.diceInventory.instances[die.id] = die;
    setSlotValue(this.state.diceInventory, destination, die.id);
    syncActiveDiceProjection(this.state);
    this.revalidateFetchTarget('reward_replaced');
    const build = CURATED_DIE_BUILDS[offerId]!;
    this.finalizeInfernoReward(offerId,
      `Replaced die ${current} with rewarded die ${die.id}: ${build.map(([type, level]) => `${SPECIAL_DICE[type].name} ${level}`).join(' + ')}; no sale Gold awarded.`);
  }
  cancelInfernoMakeRoom(): void {
    if (!this.state.infernoRewards.pending?.makeRoomOfferId) throw new Error('Make Room is not active.');
    this.state.infernoRewards.pending.makeRoomOfferId = null;
  }
  private finalizeInfernoReward(offerId: InfernoRewardOfferId, effect: string): void {
    const selection = this.state.infernoRewards.pending!;
    const definition = infernoOffer(offerId, this.state.rulesRevision);
    selection.claimedOnScreen.push(offerId);
    const targetClaims = Math.min(selection.claimCount, selection.offers.length);
    const complete = selection.claimedOnScreen.length >= targetClaims;
    const deferredOfferIds = complete ? selection.offers.filter(id => !selection.claimedOnScreen.includes(id)) : [];
    this.state.infernoRewards.claimedOfferIds.push(offerId);
    delete this.state.infernoRewards.deferredOffers[offerId];
    for (const id of deferredOfferIds) this.state.infernoRewards.deferredOffers[id] = { deferredAtScreen: selection.screenNumber };
    const recycled = selection.recycledOfferIds.includes(offerId);
    this.emitV2({ kind: 'inferno_reward_claimed', screenNumber: selection.screenNumber, offerId,
      name: definition.name, category: definition.category, rarity: definition.rarity, effect, recycled, deferredOfferIds });
    this.emit({ type: 'INFERNO_REWARD_CLAIMED', rarity: definition.rarity,
      message: `INFERNO REWARD · CLAIMED · ${offerId} / ${definition.name} · ${effect} · deferred: ${deferredOfferIds.join(', ') || 'none'}` });
    selection.makeRoomOfferId = null;
    if (complete) {
      this.state.infernoRewards.pending = null;
      this.finishInfernoReward();
    }
  }
  private finishInfernoReward(): void {
    this.state.infernoEvaluation = null;
    if (this.state.runMode === 'scenario' && this.state.scenario?.completionPending) this.state.phase = 'scenarioComplete';
    else if (this.state.infernoVisit) this.openChapterGift();
    else this.continuePostRoundFlow(true);
  }
  deferEngulfment(): void {
    const evaluation = this.state.infernoEvaluation;
    if (!evaluation?.success || evaluation.engulfed) throw new Error('A pending ready Inferno evaluation is required.');
    this.state.itemDiscovery.infernoEncountered = true;
    this.emit({ type: 'INFERNO_EVALUATED', message: 'Engulfment postponed; the current build was preserved' });
    if (this.state.infernoVisit) {
      this.state.infernoVisit.declined = true;
      this.emitV2({kind:'chapter_inferno',chapter:this.state.infernoVisit.chapter,step:'declined'});
      this.state.infernoEvaluation = null;
      this.openChapterGift();
      return;
    }
    const latest = evaluation.evidenceRounds.at(-1);
    this.state.infernoProgress.declinedAtEvidenceRoundId = latest ? infernoEvidenceRoundId(latest) : null;
    this.state.infernoDealCooldownRounds = 3;
    this.state.infernoMeter = freezeInfernoMeter(this.state.infernoMeter);
    for (const item of activeItems(this.state, 'infernoLure')) {
      removeItem(this.state, item.id);
      this.emitItem(item, 'ITEM_RESOLVED', 'Inferno Lure resolved with the rejected Inferno Deal', undefined,
        { factor: item.active?.kind === 'infernoLure' ? item.active.factor : 1 });
    }
    this.state.infernoEvaluation = null;
    this.continuePostRoundFlow(true);
  }
  private clearEncounterDice(): void {
    cleanupTemporaryBossFaces(this.state.dice);
    clearBootlegCopies(this.state.diceInventory);
    this.state.encounterDice = [];
    syncActiveDiceProjection(this.state);
  }
  openShop(direction: 'forward' | 'backward' = 'forward',detour=false): void {
    if(!detour&&this.state.routing?.preparedFinal!==undefined&&this.state.routing.preparedFinal===this.state.shop?.visitId){
      delete this.state.routing.preparedFinal;
      this.state.phase='shop';this.state.roundSummary=null;this.state.specialOffer=null;return
    }
    delete this.state.treasury;
    delete this.state.attemptHands;
    this.restoreMagicianDie();
    this.clearEncounterDice();
    this.state.boss = null; this.state.bossSilenced = false;
    delete this.state.silencerUsed;
    this.state.phase = 'shop'; this.state.flameSelection = null; this.state.specialOffer = null; this.state.roundSummary = null;
    const postBoss = isBigBossRound(this.state.round);
    // The outgoing Round owns the reward. The incoming Chapter owns all choices from here.
    if ((this.state.rulesRevision ?? 1) >= 26 && postBoss && !detour && direction === 'forward'
        && !this.state.chapterLifecycle[chapterNumberForRound(this.state.round)]?.infernoCompleted) {
      this.enterChapterIfNeeded(this.state.round + 1);
      reservePresenters(this.state,chapterNumberForRound(this.state.round+1));
      this.startChapterInferno();
      captureChapter(this.state, chapterNumberForRound(this.state.round + 1));
      return;
    }
    if(progressive(this.state)&&postBoss&&!detour&&direction==='forward'&&this.state.round===6&&!this.state.chapterLifecycle[1]?.infernoCompleted){
      this.startChapterInferno();return;
    }
    const visitId = this.state.nextShopVisitId++;
    const onTheHouse = !detour && this.state.specialOfferEffects.onTheHouse;
    this.state.shop = { visitId, stage: 'shop', navigationHistory: ['shop'],
      kind: postBoss ? 'post_boss' : 'between_rounds', exitUnlocked: false,
      offers: [], offerRerolls: 0, freeOfferRerollsUsed: 0, lifeRestores: 0,
      freeDicePurchaseAvailable: onTheHouse,
      diePurchased: false,
      trainingSession: createTrainingSession(this.state.handLevels, onTheHouse, this.state.infernoRewards.unlockedHands),
      forgeSelection: { dieAId: null, dieBId: null } };
    prepareServices(this.state,direction==='forward'&&!detour);
    const upcomingRound = this.state.round + Number(!detour);
    const upcomingBoss = this.state.bossSchedule[upcomingRound];
    this.state.shop.encounterIntro = !postBoss && upcomingBoss
      ? { round: upcomingRound, boss: upcomingBoss, acknowledged: false }
      : null;
    this.mapTransition(postBoss ? postBossShopNodeAfter(this.state.round) : shopNodeBefore(upcomingRound), direction);
    this.emitV2({ kind: 'shop_visit_started', shopVisitId: visitId,
      reason: direction === 'backward' ? 'bad_dream' : 'normal', initialStage: this.state.shop.stage! });
    const trainingSession = this.state.shop.trainingSession!;
    this.emitV2({ kind: 'training_session_started', shopVisitId: visitId,
      leftLevelsAtEntry: structuredClone(trainingSession.leftLevelsAtEntry),
      rightLevelsAtEntry: structuredClone(trainingSession.rightLevelsAtEntry),
      leftBaseline: trainingSession.leftBaseline,
      rightBaseline: trainingSession.rightBaseline });
    if(services(this.state).includes('shop'))this.freshOffers();
    if (onTheHouse) {
      this.state.specialOfferEffects.onTheHouse = false;
      this.emit({ type: 'SPECIAL_EFFECT_TRIGGERED', message: 'On The House made the first Dice and individual Training purchases free' });
    }
    this.emit({ type: 'SHOP_OPENED', message: 'Camp opened; gameplay faces preserved' });
    if (postBoss && direction === 'forward'&&!detour) this.beginQuestSettlement();
  }
  openFlameSelection(): void {
    this.restoreMagicianDie();
    this.clearEncounterDice();
    this.state.boss = null; this.state.bossSilenced = false;
    this.state.phase = 'flameSelection'; this.state.shop = null; this.state.specialOffer = null; this.state.roundSummary = null;
    this.state.flameSelection = { offers: [], acquired: false };
    if (!this.state.infernoVisit) this.mapTransition(flameNodeAfter(this.state.round));
    this.freshFlameOffers();
    this.emit({ type: 'FLAME_SELECTION_OPENED', message: 'Flame Selection — choose and assign one new Flame, or skip' });
  }
  openSpecialOffer(): void {
    const chapter = chapterNumberForRound(this.state.round);
    if (this.state.chapterLifecycle[chapter]?.specialOfferConsumed) {
      this.openShop();
      return;
    }
    if ((this.state.rulesRevision ?? 1) >= 4) this.openItemReward(miniBossItemReward);
    else this.beginRewardScreen();
  }

  /** Shared by Mini-Boss rewards and committed Quest settlements. */
  openItemReward(request: ItemRewardRequest): void {
    if ((this.state.rulesRevision ?? 1) < 4) throw new Error('Shared Item rewards require rules revision 4.');
    if (this.state.specialOffer) throw new Error('Finish the open reward first.');
    validateRewardRequest(request);
    if (request.continuation === 'resumeShop' && (this.state.phase !== 'shop' || !this.state.shop))
      throw new Error('A Camp visit is required to resume it after the reward.');
    if (request.continuation === 'postRound' && !this.state.roundSummary) throw new Error('A committed Round summary is required.');
    this.beginRewardScreen(request);
  }

  private beginRewardScreen(request?: ItemRewardRequest): void {
    if (!request || request.continuation === 'openShop') {
      this.restoreMagicianDie();
      this.clearEncounterDice();
      this.state.boss = null; this.state.bossSilenced = false;
      this.state.shop = null;
    }
    this.state.phase = 'specialOffer'; this.state.flameSelection = null;
    if (request?.continuation !== 'postRound') this.state.roundSummary = null;
    this.state.specialOffer = { offers: [], acquired: false, pendingItemOfferId: null,
      ...(request && { reward: { ...request, ...(this.state.chapterOpening?.rewinds && {rewind:this.state.chapterOpening.rewinds}), claimedOfferIds: [], step: 0 } }) };
    if (!request || request.source === 'specialOffer') this.mapTransition(specialOfferNodeAfter(this.state.round));
    this.freshSpecialOffers();
    this.emit({ type: 'SPECIAL_OFFER_OPENED', message: request?.heading ?? 'Special Offer — choose one' });
  }
  chooseSpecialOffer(offerId: number): void {
    const selection = this.state.specialOffer!;
    const offer = selection.offers.find(item => item.id === offerId)!;
    if (offer.type === 'item') {
      const emptySlot = this.state.itemInventory.slots.findIndex(item => item === null);
      if (emptySlot < 0) {
        if (!replaceableHeldItems(this.state).length) throw new Error(fullActiveInventoryReason(this.state));
        selection.pendingItemOfferId = offer.id;
        if (selection.reward) selection.reward.step++;
        return;
      }
      this.settleItemOffer(offer);
      return;
    }
    this.resolveLegacyOffer(offer);
    this.continueSpecialOffer();
  }

  private resolveLegacyOffer(offer: Exclude<SpecialOffer, { type: 'item' }>): void {
    const selection = this.state.specialOffer!;
    selection.acquired = true;
    selection.chosen = structuredClone(offer);
    selection.pendingItemOfferId = null;
    const chapter = chapterNumberForRound(this.state.round);
    this.state.chapterLifecycle[chapter] = { specialOfferConsumed: true };
    let captureBadDream = false;
    let timeTravelDestination: number | null = null;
    switch (offer.type) {
      case 'onTheHouse': this.state.specialOfferEffects.onTheHouse = true; break;
      case 'greatFairy':
        if (this.state.lives >= this.state.infernoRewards.upgrades.maxLives) this.addGold(15, 'Great Fairy: +15 Gold', 'specialOffer');
        else this.state.lives = this.state.infernoRewards.upgrades.maxLives;
        break;
      case 'focus':
        if (!offer.hand) throw new Error('Focus offer is missing its fixed hand.');
        this.state.handLevels[offer.hand] += 4;
        this.recordUltimateTargets('focus');
        this.recordBenchWarmerTarget('focus');
        break;
      case 'timeTravel': {
        timeTravelDestination = timeTravelDestinationRound(this.state.round);
        break;
      }
      case 'carePackage': this.state.specialOfferEffects.carePackageRerolls += 3; break;
      case 'silence': this.state.specialOfferEffects.silence = true; break;
      case 'taxEvasion': this.state.specialOfferEffects.taxEvasionRounds += 3; break;
      case 'fireKeeper': {
        const embers = flameInstances(this.state).filter(flame => flame.stage === 'ember');
        const flame = embers[randomIndex(this.fixedRng('reward.fireKeeper',
          this.state.specialOffer?.screenOrdinal ?? 0, 'fireKeeper'), embers.length)];
        const from = flame.investedGold;
        flame.investedGold = fireKeeperInvestment(from);
        this.state.infernoProgress.recentAction = 'flame_invested';
        this.emit({ type: 'FLAME_INVESTED', flame: flame.type, amount: flame.investedGold - from,
          message: `Fire Keeper stoked ${FLAMES[flame.type].name}: ${this.format(from)} → ${this.format(flame.investedGold)} / 100` });
        if (flame.investedGold === 100) {
          flame.stage = 'bonfire';
          this.state.infernoProgress.recentAction = 'bonfire_created';
          this.addTemper(10, 'bonfire', 'BONFIRE CREATED');
          this.emit({ type: 'BONFIRE_CREATED', flame: flame.type, message: `${FLAMES[flame.type].name} became a Bonfire` });
        }
        recalculateMaxCharge(this.state);
        break;
      }
      case 'bottledFairy': this.state.specialOfferEffects.bottledFairyRounds += 3; break;
      case 'badDream':
        this.state.specialOfferEffects.badDreamRounds = 3;
        captureBadDream = true;
        break;
      case 'teamTraining': {
        const levelsBefore = structuredClone(this.state.handLevels);
        for (const hand of availableHandIds(this.state)) this.state.handLevels[hand]++;
        this.emitV2({ kind: 'team_training_applied', offerId: offer.id, levelsBefore,
          levelsAfter: structuredClone(this.state.handLevels) });
        this.recordUltimateTargets('team_training');
        this.recordBenchWarmerTarget('team_training');
        break;
      }
    }
    const rarity = SPECIAL_OFFERS[offer.type].rarity;
    this.commitSpecialOfferAcceptance(offer);
    this.emit({ type: 'SPECIAL_OFFER_SELECTED', hand: offer.hand, rarity,
      message: `${specialOfferName(offer)} [${rarityLabel(rarity)}] selected — ${specialOfferDescription(offer, this.state.rulesRevision ?? 1)}` });
    if (timeTravelDestination !== null) {
      this.nextTimeline('time_travel', timeTravelDestination, 1, 'chapter_start');
      this.state.round = timeTravelDestination;
    }
    if (captureBadDream) {
      this.state.badDreamCheckpoint = { chapter };
    }
  }
  confirmItemReplacement(offerId: number, replacedItemId: number): void {
    const selection = this.state.specialOffer!;
    const offer = selection.offers.find(item => item.id === offerId);
    if (!offer || offer.type !== 'item' || selection.pendingItemOfferId !== offer.id)
      throw new Error('That item offer is not awaiting replacement.');
    this.settleItemOffer(offer, replacedItemId);
  }

  private settleItemOffer(offer: Extract<SpecialOffer, { type: 'item' }>, replacedItemId?: number): void {
    const selection = this.state.specialOffer!;
    const reward = selection.reward;
    const result = acquireItem(this.state, offer.itemType, replacedItemId);
    if (result.replaced && itemSellingEnabled(this.state)) this.creditItemSale(result.replaced, result.item);
    selection.pendingItemOfferId = null;
    if (reward) {
      reward.claimedOfferIds.push(offer.id);
      reward.step++;
    } else {
      selection.acquired = true;
      selection.chosen = structuredClone(offer);
      this.state.chapterLifecycle[chapterNumberForRound(this.state.round)] = { specialOfferConsumed: true };
    }
    this.emitItemAcquisition(result, reward?.source ?? 'specialOffer');
    this.commitSpecialOfferAcceptance(offer);
    if (remainingItemSelections(selection) === 0) {
      if (reward) this.completeItemReward('claimed');
      else this.continueSpecialOffer();
    }
  }

  cancelItemReplacement(): void {
    const selection = this.state.specialOffer!;
    if (selection.pendingItemOfferId == null) throw new Error('No item replacement is pending.');
    selection.pendingItemOfferId = null;
    if (selection.reward) selection.reward.step++;
  }

  skipSpecialOffer(): void {
    const selection = this.state.specialOffer!;
    this.emit({ type: 'SPECIAL_OFFER_SKIPPED', message: selection.reward
      ? `Skipped remaining ${selection.reward.heading} selections`
      : `Skipped Special Offer for round ${this.format(this.state.round)}` });
    if (selection.reward) this.completeItemReward('skipped');
    else {
      this.state.chapterLifecycle[chapterNumberForRound(this.state.round)] = { specialOfferConsumed: true };
      this.openShop();
    }
  }

  private completeItemReward(reason: 'skipped' | 'claimed'): void {
    const selection = this.state.specialOffer!;
    const reward = selection.reward!;
    if (reward.source === 'specialOffer') {
      const chapter = chapterNumberForRound(this.state.round);
      this.state.chapterLifecycle[chapter] = { ...this.state.chapterLifecycle[chapter], specialOfferConsumed: true };
    }
    this.emitV2({ kind: 'shop_transaction', transaction: { type: 'item_reward_completed', reason,
      source: reward.source, screenOrdinal: selection.screenOrdinal!, claimedOfferIds: [...reward.claimedOfferIds] } });
    if (reward.settlementId) {
      const q = currentQuest(this.state);
      if (!q?.settlement || q.stage !== 'rewards' || q.settlement.id !== reward.settlementId) throw new Error('Quest reward mismatch.');
      q.stage = 'completed';
      this.recordQuest(q);
    }
    this.state.specialOffer = null;
    this.continueItemReward(reward.continuation);
  }

  private continueItemReward(continuation: ItemRewardRequest['continuation']) {
    if (continuation === 'resumeShop') this.state.phase = 'shop';
    else if (continuation === 'postRound') this.continuePostRoundDestination();
    else this.openShop();
  }

  continueSpecialOffer(): void {
    const selection = this.state.specialOffer;
    if (!selection?.acquired) throw new Error('Choose a Special Offer before continuing.');
    const timeTravel = selection.chosen?.type === 'timeTravel';
    if (timeTravel) {
      this.state.roundAttemptNumber = 1;
      this.startRound(false, 'backward');
    }
    else this.openShop();
  }
  continueRoundSummary(): void {
    const summary = this.state.roundSummary;
    if (!summary) throw new Error('Round Summary is not available.');
    if (this.state.infernoMeter.current) this.state.phase = 'infernoMeter';
    else this.continuePostRoundFlow();
  }
  continueInfernoMeter(): void {
    const meter = this.state.infernoMeter.current;
    if (!meter) throw new Error('Inferno meter is not available.');
    if (this.state.infernoEvaluation) {
      if (this.state.runMode === 'normal' && (this.state.rulesRevision ?? 1) < 11) activateHexer(this.state,
        this.fixedRng('hexer.activate', this.state.round, this.state.roundAttemptNumber,
          this.state.hexer.encounterCount, this.state.hexer.nextEncounterId),
        event => { this.emitV2({ kind: 'hexer_lifecycle', event }); });
      this.state.phase = 'inferno';
    }
    else if (this.state.infernoVisit) this.openChapterGift();
    else this.continuePostRoundFlow();
  }
  continueInfernoEvaluation(): void {
    if (!this.state.infernoEvaluation) throw new Error('Inferno evaluation is not available.');
    if (this.state.infernoEvaluation.success && !this.state.infernoEvaluation.engulfed)
      throw new Error('Choose whether to Engulf now or not yet.');
    if (this.state.infernoEvaluation.engulfed) {
      if (this.state.runMode === 'scenario' && this.state.scenario?.completionPending) {
        this.state.phase = 'scenarioComplete';
        return;
      }
      this.openInfernoReward();
      return;
    }
    if (this.state.runMode === 'scenario' && this.state.scenario?.completionPending) {
      this.state.phase = 'scenarioComplete';
      return;
    }
    if (this.state.infernoEvaluation.suspendAfterContinue) {
      this.state.infernoEvaluationSuspendedUntilNewFlame = true;
      this.emitV2({ kind: 'inferno_suspension_changed', suspended: true, reason: 'collection_insufficient' });
    }
    this.state.infernoEvaluation = null;
    this.continuePostRoundFlow(true);
  }
  continueScenarioRun(): void {
    if (this.state.phase !== 'scenarioComplete' || !this.state.scenario?.completionPending)
      throw new Error('Scenario completion is not awaiting continuation.');
    this.state.scenario.completionPending = false;
    this.state.scenario.completionAcknowledged = true;
    this.state.infernoEvaluation = null;
    this.state.infernoRewards.pending = null;
  }
  private completeSpecialOfferRound(): void {
    const effects = this.state.specialOfferEffects;
    for (const key of ['taxEvasionRounds', 'bottledFairyRounds', 'badDreamRounds'] as const)
      if (effects[key] > 0) effects[key]--;
    if (effects.badDreamRounds === 0) this.state.badDreamCheckpoint = null;
  }
  /** The coordinator has already decided the winner. No Goal crossing is required. */
  settleCompetitiveRound(outcome: 'victory' | 'defeat' | 'escape', mandatory: boolean) {
    if (this.state.participant || this.state.phase !== 'round') throw Error('Invalid battle settlement.');
    if (outcome === 'victory') this.evaluateClear(true);
    else if (mandatory) this.resolveBust(outcome === 'escape' ? 'retreat' : 'bust');
    else {
      this.updateQuestObjective(outcome === 'defeat' ? 'bust' : 'retreat');
      this.commitRoundTemper();
    }
  }

  commitEncounterTemper() { this.commitRoundTemper(); }

  evaluate(): void { this.evaluateClear(false); }

  private refreshMint(hit = false) {
    const t = this.state.treasury;
    if (t?.pot && t.id === 'mint' && !t.settledPreviously)
      mintTarget(t, this.state.seed, this.state.round, activeEncounterDice(this.state).map(d => d.id), hit);
  }

  private potChange(before: number, hand?: HandId, dieIds?: number[]) {
    const t = this.state.treasury!;
    const potDelta = t.bonus - before;
    if (potDelta) this.emit({ type: 'BOSS_HAND_CHANGED', boss: TREASURIES[t.id].mechanic,
      hand, dieIds, amount: t.bonus, potDelta, message: 'Treasury pot · ' + t.bonus + ' Gold' });
  }

  private creditTreasury(dieId?: number) {
    const t = this.state.treasury;
    if (!t || t.pot || (this.state.rulesRevision ?? 1) < 22 || t.settledPreviously || t.id === 'tax' || t.id === 'vault') return;
    // The Bank can still lose its first package to a wager or score sacrifice.
    if (t.id === 'bank' && (this.state.scoreWagers.pendingDoubleOrNothing?.packageId === t.bankPackage
      || this.chargeFlameSource('burnItDown'))) return;
    const amount = t.bonus - (t.credited ?? 0);
    if (amount <= 0) return;
    t.credited = t.bonus;
    const name = TREASURIES[t.id].name;
    if (t.id === 'foundry') this.addTemper(amount, 'treasury', name, true);
    else this.addGold(amount, name + ' · +' + amount + ' Gold', 'treasury', dieId, undefined, true);
  }

  private evaluateClear(competitive: boolean): void {
    if (this.state.participant || this.state.phase !== 'round') return;
    this.refreshMint();
    const bank = this.state.treasury;
    if (bank?.pot && bank.bankPackage && this.state.scoreWagers.pendingDoubleOrNothing?.packageId !== bank.bankPackage) {
      const before = bank.bonus;
      bank.bonus = bankGold(bank.bankScore ?? 0n, this.state.target);
      this.potChange(before);
    } else if (bank?.id === 'bank') this.creditTreasury();
    const current = this.state.stats.rounds.at(-1)!;
    current.finalScore = this.state.score;
    const mandatoryBossSatisfied = this.state.bossSilenced || this.state.boss?.type !== 'warden'
      || this.state.boss.startingDieId !== null;
    if (competitive || (reachedRoundGoal(this.state) && mandatoryBossSatisfied)) {
      this.updateQuestObjective('roundCleared');
      current.cleared = true; current.clearMargin = this.state.score - this.state.target;
      current.manualRerollsRemainingAtClear = this.state.manualRerollsRemaining;
      if (this.state.boss) {
        this.restoreMagicianDie();
        cleanupTemporaryBossFaces(this.state.dice);
        const encounter = this.state.stats.bossEncounters.at(-1);
        if (encounter?.round === this.state.round && encounter.attempt === this.state.roundAttemptNumber) {
          encounter.cleared = true;
          if (this.state.boss.type === 'caller') {
            encounter.callerManualPlays = this.state.boss.manualHandsPlayed ?? Math.max(0, 3 - this.state.boss.playsRemaining);
            encounter.callerSatisfied = this.state.boss.satisfied;
            encounter.callerSatisfyingSource = this.state.boss.satisfyingSource;
          }
          if (this.state.boss.type === 'warden') encounter.wardenActiveDiceAtEnd = this.state.boss.activeDieIds.length;
        }
        this.emit({ type: 'BOSS_CLEARED', boss: this.state.boss.type,
          message: `${this.state.boss.type.toUpperCase()} cleared with ${this.format(this.state.score)} / ${this.format(this.state.target)}` });
      }
      for (const item of activeItems(this.state).filter(active =>
        ['littleInferno', 'lifeInsurance', 'hotIron'].includes(active.type))) {
        removeItem(this.state, item.id);
        this.emitItem(item, 'ITEM_EXPIRED', `${item.type} expired when the Round cleared`, undefined,
          { outcome: 'cleared', goldPayout: 0, temperAwarded: 0 });
      }
      this.repairBrokenBrittleDice();
      this.emit({ type: 'ROUND_CLEARED', ...(competitive && {boss:this.state.bossSchedule[this.state.round]}), message: `Round ${this.format(this.state.round)} cleared with ${this.format(this.state.score)} / ${this.format(this.state.target)}` });
      const bossType = this.state.boss?.type ?? (competitive || this.state.treasury?.pot ? this.state.bossSchedule[this.state.round] : null) ?? null;
      if (bossType && chapterNumberForRound(this.state.round) === 1 && chapterRoundForRound(this.state.round) === 6)
        this.state.itemDiscovery.chapterOneCompleted = true;
      const mini = !!bossType && miniBossAt(this.state.round, bossType, this.state.rulesRevision);
      const trial = bossType && trialAt(this.state, this.state.round, bossType);
      const bossRewardLabel = mini ? 'Mini-Boss Reward' : trial ? 'Final Trial Reward' : 'Boss Reward';
      const chapter = chapterNumberForRound(this.state.round);
      const trialState = this.state.treasury;
      let treasury: import('./types').RoundSummary['treasury'];
      if (trialState || this.state.attemptHands) {
        const lifecycle = this.state.chapterLifecycle[chapter] ??= { specialOfferConsumed: false };
        if (this.state.attemptHands) (lifecycle.precedingHands ??= {})[this.state.round] = [...this.state.attemptHands];
        if (trialState) {
          const pays = !lifecycle.treasuryPaid;
          const outstanding = trialState.bonus - (trialState.credited ?? 0);
          treasury = { trial: structuredClone(trialState), guaranteedGold: pays && !trialState.pot ? TREASURY_GOLD : 0,
            guaranteedTemper: pays && !trialState.pot ? TREASURY_TEMPER : 0, bonusGold: pays && trialState.id !== 'foundry' ? outstanding : 0,
            bonusTemper: pays && trialState.id === 'foundry' ? outstanding : 0 };
          lifecycle.treasuryPaid = true;
        }
      }
      const treasuryGold = treasury ? treasury.guaranteedGold + treasury.bonusGold : 0;
      const treasuryTemper = treasury ? treasury.guaranteedTemper + treasury.bonusTemper : 0;
      const taxPolicy = activeItems(this.state, 'taxEvasion')[0];
      const heldGoldSnapshot = this.state.gold;
      const payout = { ...(treasury && { treasuryGold }), baseGold: roundReward(this.state.round, this.state.rulesRevision), unusedRerollGold: this.state.manualRerollsRemaining,
        interestGold: interestForGoldAtCap(heldGoldSnapshot, this.state.infernoRewards.upgrades.interestCap,
          this.state.specialOfferEffects.taxEvasionRounds > 0 || taxPolicy ? 2 : 1, this.state.rulesRevision, interestStart(this.state)),
        bossRewardGold: bossType && !treasury ? bossRewardForEncounter(mini) : 0,
        heldGoldSnapshot, totalRoundRewardGold: 0 };
      payout.totalRoundRewardGold = payout.baseGold + payout.unusedRerollGold + payout.interestGold + payout.bossRewardGold + treasuryGold;
      current.payout = payout; this.state.lastRoundPayout = payout;
      this.addGold(payout.baseGold, `Round clear base: +${this.format(payout.baseGold)} gold`, 'roundBase');
      if (payout.unusedRerollGold) this.addGold(payout.unusedRerollGold, `Unused rerolls: +${this.format(payout.unusedRerollGold)} gold`, 'unusedRerolls');
      if (payout.interestGold) this.addGold(payout.interestGold, `Interest on ${this.format(heldGoldSnapshot)} held Gold: +${this.format(payout.interestGold)}`, 'interest');
      if (payout.bossRewardGold) this.addGold(payout.bossRewardGold, `${bossRewardLabel}: +${this.format(payout.bossRewardGold)} gold`, 'bossReward');
      this.addTemper(overkillTemper(this.state.score, this.state.target, this.state.infernoRewards.upgrades.overkillTemperCap), 'overkill', 'Overkill');
      if (treasuryGold) this.addGold(treasuryGold, 'Treasury payout: +' + treasuryGold + ' Gold', 'treasury', undefined, undefined, !!trialState?.pot);
      if (treasuryTemper) this.addTemper(treasuryTemper, 'treasury', 'Treasury payout');
      if (bossType && !treasury) this.addTemper(bossTemperForEncounter(mini),
        mini ? 'miniBoss' : 'boss', mini ? 'Mini-Boss defeated' : trial ? 'Final Trial cleared' : 'Boss defeated');
      this.commitRoundTemper();
      const goldenGold = this.state.stats.goldBySource.golden - current.goldBySourceBefore.golden;
      const jackpotGold = this.state.stats.goldBySource.jackpot - current.goldBySourceBefore.jackpot;
      const credited = trialState?.credited ?? 0;
      const knownGold = (trialState?.id === 'foundry' ? 0 : credited) + payout.baseGold + payout.unusedRerollGold + payout.interestGold + payout.bossRewardGold + treasuryGold + goldenGold + jackpotGold;
      const itemSaleGold = (this.state.stats.goldBySource.itemSale ?? 0) - (current.goldBySourceBefore.itemSale ?? 0);
      const totalGoldEarned = Object.entries(this.state.stats.goldBySource)
        .filter(([source]) => source !== 'itemSale')
        .reduce((total, [source, amount]) => total + amount - (current.goldBySourceBefore[source as GoldSource] ?? 0), 0);
      const temperTotal = Object.values(this.state.roundTemper).reduce((sum, amount) => sum + amount, 0);
      const summary = this.state.roundSummary = {
        round: this.state.round, encounterType: treasury ? 'treasury' : bossType ? 'boss' : 'normal', bossType,
        score: this.state.score, target: this.state.target, goldBefore: current.goldBefore + itemSaleGold, goldAfter: this.state.gold,
        ...(treasury && { treasury }), totalGoldEarned, sources: {
          ...(treasury && { treasuryGold }),
          ...(credited && trialState?.id !== 'foundry' && { treasuryEarnedGold: credited }),
          baseRewardGold: payout.baseGold, unusedRerollGold: payout.unusedRerollGold, interestGold: payout.interestGold,
          bossRewardGold: payout.bossRewardGold, goldenGold, jackpotGold, otherGold: totalGoldEarned - knownGold,
        },
        temper: { ...this.state.roundTemper, total: temperTotal + treasuryTemper + (trialState?.id === 'foundry' ? credited : 0) },
      };
      if (Object.values(summary.sources).reduce((sum, amount) => sum + amount, 0) !== totalGoldEarned)
        throw new Error('Round Summary Gold sources do not reconcile.');
      clearBootlegCopies(this.state.diceInventory);
      this.state.phase = 'roundSummary';
      if (taxPolicy?.active?.kind === 'taxEvasion') {
        taxPolicy.active.roundsRemaining--;
        this.emitV2({ kind: 'item_lifecycle', transition: 'applied', itemId: taxPolicy.id, itemType: taxPolicy.type,
          rarity: ITEMS.taxEvasion.rarity, details: { bonusInterest: payout.interestGold / 2, roundsRemaining: taxPolicy.active.roundsRemaining } });
        if (taxPolicy.active.roundsRemaining === 0) {
          removeItem(this.state, taxPolicy.id);
          consumeItemInCheckpoint(this.state, taxPolicy.id);
          this.emitItem(taxPolicy, 'ITEM_RESOLVED', (this.state.rulesRevision ?? 1) >= 16 ? 'Tax Evasion completed four Round payouts' : 'Tax Evasion completed two Round payouts');
        }
      }
      if (this.state.silencerUsed) {
        this.state.bossSilenced = false;
        delete this.state.silencerUsed;
      }
      this.completeSpecialOfferRound();
      this.emit({ type: 'ROUND_SUMMARY_SHOWN', boss: bossType ?? undefined, roundSummary: structuredClone(summary), amount: totalGoldEarned,
        encounterType: summary.encounterType, goldBefore: summary.goldBefore, goldAfter: summary.goldAfter,
        goldEarnedTotal: totalGoldEarned, baseRewardGold: payout.baseGold, unusedRerollGold: payout.unusedRerollGold,
        interestGold: payout.interestGold, bossRewardGold: payout.bossRewardGold, goldenGold, jackpotGold,
        message: `${treasury ? 'Treasury cleared' : trial ? `Kingdom conquered · ${trial.name}` : bossType ? `${mini ? 'Mini-Boss' : 'Boss'} defeated` : `Round ${this.format(this.state.round)} cleared`} · Gold ${this.format(summary.goldBefore)} → ${this.format(summary.goldAfter)} (+${this.format(totalGoldEarned)})` });
      if ((this.state.rulesRevision ?? 1) < 15) this.performInfernoEvaluation();
      else if (isBigBossRound(this.state.round)) {
        const chapter = chapterNumberForRound(this.state.round);
        const lifecycle = this.state.chapterLifecycle[chapter] ??= { specialOfferConsumed: true };
        lifecycle.infernoEvidenceThrough ??= this.state.nextHistorySeq - 1;
      }
    } else if (this.state.bossSilenced || this.state.boss?.type !== 'warden' || this.state.boss.startingDieId !== null) {
      if (hasPlayableHand(activeEncounterDice(this.state), unavailableEncounterHands(this.state),
        requiredEncounterDieIds(this.state), this.state.dieRoundState)) return;
      const rerolls = usableManualRerolls(this.state);
      const canReroll = hasLegalManualReroll(this.state);
      if (!canReroll && this.state.treasury?.id === 'vault' && !this.state.treasury.pot && this.state.treasury.bonus >= STEP && activeEncounterDice(this.state).length) {
        this.emit({ type: 'DEAD_BOARD', message: 'Buy an emergency Manual Reroll from the Treasury to continue.' });
        return;
      }
      if (canReroll) {
        this.emit({ type: 'DEAD_BOARD', message: rerolls > 0
          ? `No playable hands — ${this.format(rerolls)} rerolls remain`
          : 'No playable hands — a free Flywheel reroll remains' });
        return;
      }
      if (this.state.scoreWagers.pendingDoubleOrNothing) return;
      if (this.state.specialOfferEffects.bottledFairyRounds > 0 && !this.state.specialOfferEffects.bottledFairyTriggeredThisRound) {
        this.state.manualRerollsRemaining = this.state.infernoRewards.upgrades.manualRerolls;
        this.state.specialOfferEffects.bottledFairyTriggeredThisRound = true;
        this.emit({ type: 'SPECIAL_EFFECT_TRIGGERED', amount: this.state.infernoRewards.upgrades.manualRerolls,
          message: `Bottled Fairy refilled ${this.format(this.state.infernoRewards.upgrades.manualRerolls)} Manual Rerolls` });
        return;
      }
      this.resolveBust();
    }
  }
}
