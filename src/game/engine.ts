import {collectionOnly,firstGift,progressive,services,showTemper} from './campProgress';
import {roadside,interrupt} from './roadside';
import {policeDecision} from './patrol';
import {validateRoute,mapStop,openingStop,parkInteraction,resumeParent,routeError,type Stop} from './encounterRoutes';
import { initialProgression, normalizeProgression } from './npcProgression';
import { reachedRoundGoal } from './participantScope';
import { exceedsContrabandScoreBudget } from './contraband';
import { INFERNO_GREETINGS } from './infernoDialogue';
import { assertMerchant, merchantError } from './merchant';
import { trialAt } from './kingdoms';
import { saleFailsDelivery, heavyRestraints } from './cargo';
import { CURRENT_RULES_REVISION, snapshotRuleset } from './rulesRevision';
import { CONFIG, lifeRestoreCost, offerRerollCost } from './config';
import { createDiceInventory, distinctDieOutcomes, reconcileDieRankPool, sameOutcomeIdentity, wholeDieEffectSuppressed } from './dice';
import { Resolver } from './effects';
import { isRoundOpeningRoll } from './openingThrow';
import { trackPrey } from './hunter';
import { currentQuest, assertQuestJournal, isQuestAction, questActionError } from './quests';
import type { ResolverOptions } from './effects';
import {
  createFlameInstance, emptyFlameSlots, flameByType, flameEffectText, flameInstances, flameStokeLimits, FLAMES, hasOwnedChargeFlame,
  HAND_FAMILY_FLAME_IDS, hasOwnedFlame, isFlame, ownedFlameIds, recalculateMaxCharge,
  normalizeFlameInstanceRuntime, sixPackMultiplierAfterLeftHands, sixPackStartingMultiplier,
  FLAME_SCALING, BRIBERY_ROUND_GOLD_CAP,
} from './flames';
import { ALL_HAND_IDS, availableHandIds, HANDS, initialHandLevels, initialHandPlayCounts, planQualification, ultimateHands } from './hands';
import { addressedRng, hashSeed, RUN_RANDOM_RULESET, SeededRng } from './rng';
import { boardSnapshot, createStats } from './telemetry';
import { activeEncounterDice, bossSchedule, currentlyPlayableManualHands, isBigBossRound, requiredEncounterDieIds, unavailableEncounterHands } from './bosses';
import { awaitsChapterInferno, chapterNumberForRound, ensureChapterPlan } from './chapters';
import { formatPlayerNumber } from './copy';
import { appendCriticalDiagnostic, appendDebugTrace, createDebugTrace, normalizeDebugTrace, type DebugTraceMode } from './debugTrace';
import { isRollbackState } from './rollback';
import { assertDiceInventory, collectibleDieById, ownedDice, rosterDice, rosterDieLabel, syncActiveDiceProjection } from './inventory';
import { effectInstanceId, effectOf, effectRuntime, isBrittleBroken, isCollectibleCursed, normalizeDieRoundRuntime, requireEffect, resetDieRoundState, SPECIAL_DICE } from './specialDice';
import { itemRewardScope, remainingItemSelections, validateSavedItemReward } from './itemRewards';
import { dicePurchaseIsFree, initialSpecialOfferEffects, SPECIAL_OFFER_IDS } from './specialOffers';
import { initialSpecialOfferRepetitionState, normalizeSpecialOfferRepetitionState } from './specialOfferRepetition';
import { createTrainingSession, quoteTraining } from './training';
import { firstPurchaseSlot, purchaseDie, setSlotValue, slotExists, slotValue } from './diceEconomy';
import { dieForgeRating, dieSellBreakdown, dieValuationBreakdown, forgeCompatibilityError, forgeRevealEligible, formatForgeValue, previewForge } from './forge';
import { formatEffectLevel } from './effectLevel';
import { Decimal, exactInferno, scoreFromUnknown, type ExactScore } from './scoreMath';
import { attachLedger, chunkForResolution, cloneGameState, createRunLedger, sessionForState } from './ledger';
import { getEncounterGoalBreakdown, NORMAL_STARTING_TARGET, startingTargetForScenario, targetForRound } from './goals';
import { applyScenarioStart, scenarioById, type ScenarioDefinition } from './scenarios';
import { initialInfernoRewardState, INFERNO_REWARD_IDS, infernoRewardEligible, infernoRewardIsRepeatable } from './infernoRewards';
import { STEP as TREASURY_STEP } from './treasuries';
import { canAffordManualReroll } from './manualRerolls';
import { eligibleFetchTargets, fetchTargetIsEligible } from './fetchTarget';
import { qualifiesForEngulfment, createInfernoEvaluation, evaluateEngulfmentOffering, infernoDieInterest, infernoEvidenceInsights, ownedEngulfmentAssets } from './engulfment';
import { initialInfernoMeterPresentation, normalizeInfernoMeterPresentation } from './infernoMeter';
import { initialHexerState, normalizeHexerState } from './hexer';
import { effectiveForgePrice, discountedDicePrice, initialItemDiscovery, initialItemInventory, itemActivationError,
  isOrdinaryItemType, itemById, itemSaleError, itemSellingEnabled, fullActiveInventoryReason, normalizeItemInventory } from './items';
import type { Action, Board, DiceInventory, FlameSlotIndex, GameState, MagicRerollChoice, RandomSource, Resolution, ScenarioRunState, Shop, ShopStage } from './types';

const exact = (value: unknown, fallback: ExactScore = 0n): ExactScore => value === undefined || value === null
  ? fallback : scoreFromUnknown(value);
const exactDecimal = (value: unknown): string => typeof value === 'string' ? new Decimal(value).toFixed()
  : new Decimal(String(value ?? 0)).toFixed();
const exactHistoricalInferno = (value: unknown): ExactScore => {
  if (typeof value === 'number' && Number.isFinite(value) && value > 0) {
    const level = Math.round(Math.log(value) / Math.log(25));
    if (Number.isSafeInteger(level) && level >= 0 && 25 ** level === value) return exactInferno(level);
  }
  return exact(value, 1n);
};

function normalizeBoardScores(board: Board): void {
  board.score = exact(board.score);
  board.target = exact(board.target, BigInt(CONFIG.baseTarget));
  board.effectScore = exact(board.effectScore);
  board.scoreByHand = Object.fromEntries(Object.entries(board.scoreByHand ?? {}).map(([hand, score]) => [hand, exact(score)]));
  if (board.roundSummary) {
    board.roundSummary.score = exact(board.roundSummary.score);
    board.roundSummary.target = exact(board.roundSummary.target);
  }
  if (board.infernoEvaluation) {
    board.infernoEvaluation.infernoMultiplierBefore = exact(board.infernoEvaluation.infernoMultiplierBefore,
      board.infernoMultiplier);
    board.infernoEvaluation.infernoMultiplierAfter = exact(board.infernoEvaluation.infernoMultiplierAfter,
      board.infernoEvaluation.infernoMultiplierBefore);
  }
  if (board.bust) {
    board.bust.score = exact(board.bust.score);
    board.bust.target = exact(board.bust.target);
    board.bust.shortfall = exact(board.bust.shortfall);
  }
}

function normalizeHistoricalScores(state: GameState): void {
  state.historyV2 ??= [];
  state.stats.rounds ??= [];
  state.stats.scoreBySource ??= { hand: 0n, curtainCall: 0n, jumpingBean: 0n, hitchhiker: 0n, boss: 0n, cherryBomb: 0n };
  state.stats.scoreBySource.curtainCall ??= 0n;
  state.stats.handScores ??= [];
  state.stats.standaloneScores ??= [];
  state.stats.jumpingBeanFreePlays ??= [];
  state.stats.busts ??= [];
  state.stats.bossEncounters ??= [];
  state.stats.wardenEvents ??= [];
  for (const round of state.stats.rounds) {
    round.target = exact(round.target);
    round.firstCrossedScore = round.firstCrossedScore === null ? null : exact(round.firstCrossedScore);
    round.finalScore = exact(round.finalScore);
    round.clearMargin = round.clearMargin === null ? null : exact(round.clearMargin);
    round.scoreByHand = Object.fromEntries(Object.entries(round.scoreByHand ?? {}).map(([hand, score]) => [hand, exact(score)]));
    round.effectScore = exact(round.effectScore);
  }
  state.stats.scoreBySource = Object.fromEntries(Object.entries(state.stats.scoreBySource)
    .map(([source, score]) => [source, exact(score)])) as typeof state.stats.scoreBySource;
  for (const score of state.stats.handScores) {
    score.infernoMultiplier = exactHistoricalInferno(score.infernoMultiplier);
    score.rawScore = exactDecimal(score.rawScore);
    score.score = exact(score.score);
  }
  for (const score of state.stats.standaloneScores) {
    score.rawScore = exactDecimal(score.rawScore);
    score.score = exact(score.score);
  }
  for (const play of state.stats.jumpingBeanFreePlays) play.score = exact(play.score);
  for (const bust of state.stats.busts) {
    bust.score = exact(bust.score); bust.target = exact(bust.target); bust.shortfall = exact(bust.shortfall);
  }
  for (const encounter of state.stats.bossEncounters)
    if (encounter.wardenUnlockTargets) encounter.wardenUnlockTargets = encounter.wardenUnlockTargets.map(value => exact(value));
  for (const event of state.stats.wardenEvents) if (event.threshold !== undefined) event.threshold = exact(event.threshold);
  if (state.stats.loss) state.stats.loss.score = exact(state.stats.loss.score);

  for (const event of state.historyV2) {
    if (event.kind === 'round_attempt_started') {
      event.target.chapterBase = exactDecimal(event.target.chapterBase);
      event.target.neutralRawGoal = exactDecimal(event.target.neutralRawGoal);
      event.target.postBossRawGoal = exactDecimal(event.target.postBossRawGoal);
      event.target.coarseCandidate = exact(event.target.coarseCandidate);
      event.target.fineFallback = event.target.fineFallback === undefined ? undefined : exact(event.target.fineFallback);
      event.target.finalGoal = exact(event.target.finalGoal);
    } else if (event.kind === 'hand_scored') {
      event.score.infernoMultiplier = exactHistoricalInferno(event.score.infernoMultiplier);
      event.score.raw = exactDecimal(event.score.raw);
      event.score.awarded = exact(event.score.awarded);
      event.score.rounding.delta = exactDecimal(event.score.rounding.delta);
      event.roundScore.before = exact(event.roundScore.before);
      event.roundScore.afterAward = exact(event.roundScore.afterAward);
      event.roundScore.after = exact(event.roundScore.after);
    } else if (event.kind === 'round_attempt_finished' || event.kind === 'run_finished') {
      event.score = exact(event.score); event.target = exact(event.target);
    } else if (event.kind === 'engulfment_attempted') {
      event.infernoMultiplierBefore = exact(event.infernoMultiplierBefore, exactInferno(event.infernoLevelBefore));
      event.infernoMultiplierAfter = exact(event.infernoMultiplierAfter, exactInferno(event.infernoLevelAfter));
    } else if (event.kind === 'inferno_evaluated') {
      event.evaluation.infernoMultiplierBefore = exact(event.evaluation.infernoMultiplierBefore,
        exactInferno(event.evaluation.infernoLevelBefore));
      event.evaluation.infernoMultiplierAfter = exact(event.evaluation.infernoMultiplierAfter,
        exactInferno(event.evaluation.infernoLevelAfter));
    } else if (event.kind === 'boss_state_changed' && (event.change === 'warden_target' || event.change === 'warden_unlock')
      && event.amount !== undefined) event.amount = exact(event.amount);
    else if (event.kind === 'score_package_completed') event.score = exact(event.score);
    else if (event.kind === 'score_package_removed') {
      event.amount = exact(event.amount); event.roundScoreBefore = exact(event.roundScoreBefore);
      event.roundScoreAfter = exact(event.roundScoreAfter);
    } else if (event.kind === 'double_or_nothing') {
      event.packageScore = exact(event.packageScore); event.roundScore = exact(event.roundScore); event.target = exact(event.target);
      if (event.scoreRemoved !== undefined) event.scoreRemoved = exact(event.scoreRemoved);
    } else if (event.kind === 'all_in') {
      if (event.packageScore !== undefined) event.packageScore = exact(event.packageScore);
      if (event.prePackageRoundScore !== undefined) event.prePackageRoundScore = exact(event.prePackageRoundScore);
      if (event.temporaryRoundScore !== undefined) event.temporaryRoundScore = exact(event.temporaryRoundScore);
      if (event.scoreRemoved !== undefined) event.scoreRemoved = exact(event.scoreRemoved);
    }
  }
  const exactAmountEvents = new Set([
    'HAND_SCORE_FINALIZED', 'STANDALONE_SCORE_CALCULATED', 'SCORE_ROUNDING_AUDIT',
    'SCORE_ADDED', 'ROUND_BUST', 'WARDEN_UNLOCK_TARGET',
  ]);
  for (const event of state.history ?? []) {
    if (event.rawScore !== undefined) event.rawScore = exactDecimal(event.rawScore);
    if (event.amount !== undefined && exactAmountEvents.has(event.type)) event.amount = exact(event.amount);
    if (event.handScore) {
      event.handScore.infernoMultiplier = exactHistoricalInferno(event.handScore.infernoMultiplier);
      event.handScore.rawScore = event.handScore.rawScore === null ? null : exactDecimal(event.handScore.rawScore);
      event.handScore.finalScore = event.handScore.finalScore === null ? null : exact(event.handScore.finalScore);
    }
    if (event.roundSummary) {
      event.roundSummary.score = exact(event.roundSummary.score);
      event.roundSummary.target = exact(event.roundSummary.target);
    }
  }
}

function normalizeShop(shop: Shop, state: Pick<Board, 'rulesRevision'|'campLevel'|'nextShopVisitId' | 'handLevels' | 'flameSlots' | 'forgeUnlocked'
  | 'infernoRewards' | 'round' | 'bossSchedule' | 'bust'>): void {
  if (!shop.stage || !['shop', 'forge', 'train', 'flames'].includes(shop.stage)) shop.stage = 'shop';
  if (shop.stage === 'flames' && !state.flameSlots.some(Boolean)) shop.stage = 'train';
  if (shop.stage === 'forge' && !state.forgeUnlocked) shop.stage = 'shop';
  const allowedStages = new Set(availableShopStages(state));
  if(progressive(state)&&!allowedStages.has(shop.stage))shop.stage=services(state)[0]??'train';
  const history = (shop.navigationHistory ?? []).filter((stage): stage is ShopStage => allowedStages.has(stage));
  shop.navigationHistory = history.length ? history : progressive(state)?[shop.stage]:shop.stage === 'shop' ? ['shop'] : ['shop', shop.stage];
  if (shop.navigationHistory.at(-1) !== shop.stage) shop.navigationHistory.push(shop.stage);
  shop.navigationHistory = shop.navigationHistory.filter((stage, index, entries) => index === 0 || stage !== entries[index - 1]);
  shop.forgeSelection ??= { dieAId: null, dieBId: null };
  if (shop.trainingSession) {
    for (const hand of availableHandIds(state)) shop.trainingSession.purchasesByHand[hand] = Math.max(0,
      Math.floor(shop.trainingSession.purchasesByHand[hand] ?? 0));
    shop.trainingSession.freeTrainingAvailable = shop.trainingSession.freeTrainingAvailable === true;
  }
  shop.lifeRestores = Math.max(0, Math.floor(shop.lifeRestores ?? 0));
  shop.freeOfferRerollsUsed = Math.max(0, Math.floor(shop.freeOfferRerollsUsed ?? 0));
  shop.diePurchased = shop.diePurchased === true;
  const encounterRound = state.round + 1;
  const encounterBoss = !state.bust && shop.kind !== 'post_boss' ? state.bossSchedule[encounterRound] : undefined;
  if (!encounterBoss) {
    shop.encounterIntro = null;
  } else if (!shop.encounterIntro || shop.encounterIntro.round !== encounterRound || shop.encounterIntro.boss !== encounterBoss) {
    shop.encounterIntro = { round: encounterRound, boss: encounterBoss, acknowledged: false };
  } else {
    shop.encounterIntro.acknowledged = shop.encounterIntro.acknowledged === true;
  }
  if (!Number.isInteger(shop.visitId) || (shop.visitId ?? 0) < 1) shop.visitId = state.nextShopVisitId++;
  else state.nextShopVisitId = Math.max(state.nextShopVisitId, shop.visitId! + 1);
}

function normalizeSpecialRuntime(state: Board): void {
  if (!state) return;
  state.specialOfferEffects = { ...initialSpecialOfferEffects(), ...(state.specialOfferEffects ?? {}) };
  state.specialOfferEffects.carePackageRerolls = Math.max(0, Math.floor(state.specialOfferEffects.carePackageRerolls));
  for (const key of ['taxEvasionRounds', 'bottledFairyRounds', 'badDreamRounds'] as const)
    state.specialOfferEffects[key] = Math.max(0, Math.floor(state.specialOfferEffects[key]));
  state.bossSilenced ??= false;
  state.specialOffer ??= null;
  if (state.specialOffer?.reward) {
    if ((state.rulesRevision ?? 1) < 4 || state.phase !== 'specialOffer'
      || (state.specialOffer.reward.continuation === 'resumeShop' && !state.shop)
      || (state.specialOffer.reward.continuation === 'postRound' && !state.roundSummary))
      throw new Error('Saved Item reward has an incompatible continuation or rules revision.');
    validateSavedItemReward(state.specialOffer, state.rulesRevision ?? 1);
    return;
  }
  if (state.specialOffer) {
    state.specialOffer.acquired = state.specialOffer.acquired === true;
    state.specialOffer.offers = (state.specialOffer.offers ?? []).filter(offer => Number.isSafeInteger(offer.id)
      && (offer.type === 'item' ? isOrdinaryItemType(offer.itemType, state.rulesRevision ?? 1) : SPECIAL_OFFER_IDS.includes(offer.type)));
    const pending = state.specialOffer.pendingItemOfferId;
    state.specialOffer.pendingItemOfferId = Number.isSafeInteger(pending)
      && state.specialOffer.offers.some(offer => offer.id === pending && offer.type === 'item') ? pending : null;
  }
}

function normalizeInfernoRewards(state: Board, inventory?: DiceInventory): void {
  const defaults = initialInfernoRewardState(state.rulesRevision);
  state.infernoRewards = { ...defaults, ...(state.infernoRewards ?? {}),
    upgrades: { ...defaults.upgrades, ...(state.infernoRewards?.upgrades ?? {}) },
    claimedOfferIds: [...new Set(state.infernoRewards?.claimedOfferIds ?? [])].filter(id => INFERNO_REWARD_IDS.includes(id)),
    deferredOffers: state.infernoRewards?.deferredOffers ?? {},
    unlockedHands: [...new Set(state.infernoRewards?.unlockedHands ?? [])].filter(hand => ALL_HAND_IDS.includes(hand)),
    pending: state.infernoRewards?.pending ?? null,
  };
  const upgrades = state.infernoRewards.upgrades;
  upgrades.rosterCap = Math.max(5, Math.min(7, Math.floor(upgrades.rosterCap ?? 5)));
  upgrades.manualRerolls = Math.max(3, Math.min(5, Math.floor(upgrades.manualRerolls ?? 3)));
  upgrades.maxLives = Math.max(3, Math.min(5, Math.floor(upgrades.maxLives ?? 3)));
  upgrades.interestCap = (state.rulesRevision ?? 1) >= 33 ? 10 : Math.max(10, Math.min(25, Math.floor(upgrades.interestCap ?? 10)));
  upgrades.freeShopRerolls = Math.max(0, Math.min(2, Math.floor(upgrades.freeShopRerolls ?? 0)));
  upgrades.overkillTemperCap = Math.max(defaults.upgrades.overkillTemperCap, Math.min(20, Math.floor(upgrades.overkillTemperCap ?? defaults.upgrades.overkillTemperCap)));
  state.infernoRewards.screenCount = Math.max(0, Math.floor(state.infernoRewards.screenCount ?? 0));
  if (inventory) {
    while (inventory.roster.length < upgrades.rosterCap) inventory.roster.push(null);
    if (inventory.roster.length > upgrades.rosterCap && inventory.roster.slice(upgrades.rosterCap).every(id => id === null))
      inventory.roster.length = upgrades.rosterCap;
  }
  for (const hand of ALL_HAND_IDS) {
    state.handLevels[hand] = Math.max(1, Math.floor(state.handLevels[hand] ?? 1));
    state.handPlayCounts[hand] = Math.max(0, Math.floor(state.handPlayCounts[hand] ?? 0));
  }
  if (state.infernoRewards.pending) {
    state.infernoRewards.pending.claimedOnScreen = (state.infernoRewards.pending.claimedOnScreen ?? [])
      .filter(id => INFERNO_REWARD_IDS.includes(id));
    state.infernoRewards.pending.offers = state.infernoRewards.pending.offers.filter(id => INFERNO_REWARD_IDS.includes(id)
      && (infernoRewardIsRepeatable(id) || !state.infernoRewards.claimedOfferIds.includes(id)
        || state.infernoRewards.pending!.claimedOnScreen.includes(id)));
    state.infernoRewards.pending.recycledOfferIds ??= [];
    state.infernoRewards.pending.makeRoomOfferId ??= null;
    state.infernoRewards.pending.claimCount = Math.max(1, Math.min(3,
      Math.floor(state.infernoRewards.pending.claimCount ?? 1)));
  }
}

function normalizeBossRuntime(state: Board): void {
  if (state.boss?.type === 'warden') {
    const legacyBoss = state.boss as typeof state.boss & Record<string, unknown>;
    const rosterIds = state.dice.filter(die => die.owner === 'player').map(die => die.id);
    const recordedIds = Array.isArray(legacyBoss.encounterDieIds)
      ? legacyBoss.encounterDieIds.filter((id): id is number => Number.isInteger(id) && rosterIds.includes(id as number))
      : [];
    const encounterIds = rosterIds.length ? rosterIds : [...new Set(recordedIds)];
    const activeIds = Array.isArray(legacyBoss.activeDieIds)
      ? legacyBoss.activeDieIds.filter((id): id is number => Number.isInteger(id) && encounterIds.includes(id as number)) : [];
    state.boss.encounterDieIds = encounterIds;
    state.boss.activeDieIds = [...new Set(activeIds)];
    state.boss.startingDieId = typeof legacyBoss.startingDieId === 'number'
      && state.boss.activeDieIds.includes(legacyBoss.startingDieId)
      ? legacyBoss.startingDieId : state.boss.activeDieIds[0] ?? null;
    delete legacyBoss.pendingReinforcements;
    delete legacyBoss.nextUnlockTarget;
    delete legacyBoss.unlockCosts;
    delete legacyBoss.unlockTargets;
    return;
  }
  if (state.boss?.type !== 'neglected') return;
  state.boss.handsPlayed = Math.max(0, Math.min(6,
    Math.floor(typeof state.boss.handsPlayed === 'number' && Number.isFinite(state.boss.handsPlayed) ? state.boss.handsPlayed : 0)));
  state.boss.restored = state.boss.restored === true;
}

function normalizeChapterLifecycle(state: Board): void {
  state.chapterLifecycle ??= {};
  for (const lifecycle of Object.values(state.chapterLifecycle)) if (lifecycle)
    lifecycle.specialOfferConsumed = !!lifecycle.specialOfferConsumed;
}

function normalizeSixPackRuntime(state: Pick<Board, 'flameSlots' | 'sixPackXMult' | 'sixPackLeftHandsPlayed'>): void {
  const startingFactor = sixPackStartingMultiplier(flameByType(state, 'sixPack')?.investedGold ?? 0);
  const missingCount = state.sixPackLeftHandsPlayed === undefined;
  const progress = Math.max(0, (startingFactor - 1) / 3);
  const inferred = progress <= 0 ? 0
    : Math.round((startingFactor - Math.max(1, state.sixPackXMult ?? 1)) / (.5 * progress));
  state.sixPackLeftHandsPlayed = Math.max(0, Math.min(6, Math.floor(missingCount ? inferred : state.sixPackLeftHandsPlayed)));
  state.sixPackXMult = missingCount ? sixPackMultiplierAfterLeftHands(startingFactor, state.sixPackLeftHandsPlayed)
    : Math.max(1, state.sixPackXMult ?? 1);
}

function normalizeHandFamilyFlameRuntime(state: Pick<Board, 'flameSlots' | 'handFamilyFlameStages'>): void {
  const stages = state.handFamilyFlameStages ?? {};
  const owned = ownedFlameIds(state);
  state.handFamilyFlameStages = Object.fromEntries(HAND_FAMILY_FLAME_IDS.filter(id => owned.has(id)).map(id => {
    const stage = stages[id];
    return [id, stage === 'payoff' || stage === 'spent' ? stage : 'setup'];
  }));
}

function normalizeProgressiveFlameRuntime(state: Pick<Board, 'progressiveFlames'>): void {
  state.progressiveFlames ??= { topDown: 0, countDown: 0 };
  state.progressiveFlames.topDown = Math.max(0, Math.min(8, Math.floor(state.progressiveFlames.topDown ?? 0)));
  state.progressiveFlames.countDown = Math.max(0, Math.min(6, Math.floor(state.progressiveFlames.countDown ?? 0)));
}

function normalizeInteractiveFlameRuntime(state: Pick<Board, 'interactiveFlames'>): void {
  const legacy = state.interactiveFlames as unknown as {
    briberyPurchasedThisRound?: number; briberyPendingCount?: number;
    briberyGoldSpentThisRound?: number; briberyPendingGold?: number;
    greaseTheEngineUses?: number; greaseTheEngineGoldSpentThisRound?: number;
  } | undefined;
  state.interactiveFlames ??= { burnItDownUses: 0, greaseTheEngineGoldSpentThisRound: 0,
    hotPotatoDieId: null, hotPotatoStreak: 0, dareDevilCount: 0,
    briberyGoldSpentThisRound: 0, briberyPendingGold: 0 };
  state.interactiveFlames.burnItDownUses = Math.max(0, Math.floor(state.interactiveFlames.burnItDownUses ?? 0));
  const legacyGreaseUses = Math.max(0, Math.min(30, Math.floor(legacy?.greaseTheEngineUses ?? 0)));
  const legacyGreaseGold = 5 * (2 ** legacyGreaseUses - 1);
  state.interactiveFlames.greaseTheEngineGoldSpentThisRound = Math.max(0, Math.floor(
    legacy?.greaseTheEngineGoldSpentThisRound ?? legacyGreaseGold));
  state.interactiveFlames.hotPotatoDieId = Number.isInteger(state.interactiveFlames.hotPotatoDieId)
    ? state.interactiveFlames.hotPotatoDieId : null;
  state.interactiveFlames.hotPotatoStreak = Math.max(0, Math.floor(state.interactiveFlames.hotPotatoStreak ?? 0));
  state.interactiveFlames.dareDevilCount = Math.max(0, Math.min(FLAME_SCALING.dareDevil.maximumDares,
    Math.floor(state.interactiveFlames.dareDevilCount ?? 0)));
  const legacyPurchased = Math.max(0, Math.floor(legacy?.briberyPurchasedThisRound ?? 0));
  const legacyPending = Math.max(0, Math.floor(legacy?.briberyPendingCount ?? 0));
  state.interactiveFlames.briberyGoldSpentThisRound = Math.max(0, Math.min(BRIBERY_ROUND_GOLD_CAP,
    Math.floor(legacy?.briberyGoldSpentThisRound ?? (5 * legacyPurchased * (legacyPurchased + 1) / 2))));
  state.interactiveFlames.briberyPendingGold = Math.max(0, Math.min(
    state.interactiveFlames.briberyGoldSpentThisRound,
    Math.floor(legacy?.briberyPendingGold ?? Math.min(BRIBERY_ROUND_GOLD_CAP, legacyPending * 5))));
}

function normalizeScoreWagerRuntime(state: Pick<Board, 'scoreWagers'>): void {
  state.scoreWagers ??= { nextPackageId: 1, packages: [], pendingDoubleOrNothing: null,
    doubleOrNothing: null, allInArmed: false, allInUsedThisRound: false };
  state.scoreWagers.nextPackageId = Math.max(1, Math.floor(state.scoreWagers.nextPackageId ?? 1));
  state.scoreWagers.packages = (state.scoreWagers.packages ?? []).map(scorePackage => ({
    ...scorePackage,
    scoreBefore: exact(scorePackage.scoreBefore),
    score: exact(scorePackage.score),
    removedScore: exact(scorePackage.removedScore),
    plays: Array.isArray(scorePackage.plays) ? scorePackage.plays : [],
    contributions: (scorePackage.contributions ?? []).map(contribution => ({ ...contribution,
      amount: exact(contribution.amount) })),
    complete: scorePackage.complete === true,
    allIn: scorePackage.allIn === true,
    doubleOrNothingRedemption: scorePackage.doubleOrNothingRedemption === true,
    doubleOrNothingEligibleAtStart: scorePackage.doubleOrNothingEligibleAtStart === true,
  }));
  const pending = state.scoreWagers.pendingDoubleOrNothing;
  if (pending) state.scoreWagers.pendingDoubleOrNothing = { ...pending,
    packageScore: exact(pending.packageScore), roundScore: exact(pending.roundScore), target: exact(pending.target) };
  state.scoreWagers.allInArmed = state.scoreWagers.allInArmed === true;
  state.scoreWagers.allInUsedThisRound = state.scoreWagers.allInUsedThisRound === true;
}

function normalizeSilencedBossGoal(state: GameState): void {
  if (state.phase !== 'round' || !state.bossSilenced || state.silencerUsed || !state.boss) return;
  const breakdown = getEncounterGoalBreakdown(state.round, state.boss.type, true, () => null,
    startingTargetForScenario(state.scenario), state.rulesRevision);
  state.target = breakdown.finalGoal;
  const currentRound = [...state.stats.rounds].reverse().find(round =>
    round.round === state.round && round.attempt === state.roundAttemptNumber && !round.cleared);
  if (currentRound) currentRound.target = breakdown.finalGoal;
  const started = [...state.historyV2].reverse().find(event => event.kind === 'round_attempt_started'
    && event.timelineId === state.historyV2TimelineId && event.round === state.round
    && event.attempt === state.roundAttemptNumber);
  if (started?.kind === 'round_attempt_started') {
    const { chapter: _chapter, localRound: _localRound, ...target } = breakdown;
    started.target = target;
  }
}

type LegacyScenarioTargetState = ScenarioRunState & {
  startingGoal?: unknown;
  targetOverrides?: Record<number, unknown>;
};

function normalizeScenarioTargetState(board: Pick<Board, 'scenario'>): void {
  if (!board.scenario) return;
  const legacy = board.scenario as LegacyScenarioTargetState;
  const configured = scenarioById(legacy.id)?.startingTarget;
  const candidate = legacy.startingTarget ?? legacy.startingGoal ?? legacy.targetOverrides?.[1] ?? configured;
  const normalized = exact(candidate, NORMAL_STARTING_TARGET);
  legacy.startingTarget = normalized > 0n ? normalized : configured ?? NORMAL_STARTING_TARGET;
  delete legacy.startingGoal;
  delete legacy.targetOverrides;
}

function authoritativeTargetForState(state: Pick<Board, 'scenario' | 'round' | 'bossSchedule' | 'boss' | 'bossSilenced' | 'silencerUsed' | 'rulesRevision'>): ExactScore {
  const boss = state.boss?.type ?? state.bossSchedule?.[state.round] ?? null;
  const bossForRound = (round: number) => state.bossSchedule?.[round] ?? null;
  return getEncounterGoalBreakdown(state.round, boss, state.bossSilenced && !state.silencerUsed, bossForRound,
    startingTargetForScenario(state.scenario), state.rulesRevision).finalGoal;
}

function repairFetchTargetOnLoad(state: GameState): void {
  state.fetchTarget ??= null;
  if (!flameByType(state, 'fetch')) { state.fetchTarget = null; return; }
  if (fetchTargetIsEligible(state, state.fetchTarget)) return;
  const previous = state.fetchTarget ? { ...state.fetchTarget } : null;
  const targets = eligibleFetchTargets(state);
  const repairRng = addressedRng(state.seed, 'flame.fetch.loadRepair', state.round, state.roundAttemptNumber,
    previous?.dieId ?? 'none', previous?.physicalFace ?? 'none');
  state.fetchTarget = targets.length ? targets[Math.floor(repairRng.next() * targets.length)] : null;
  if (previous || state.fetchTarget) state.historyV2.push({ kind: 'fetch_target_changed', reason: 'load_repair', previous,
    target: state.fetchTarget ? { ...state.fetchTarget } : null,
    seq: state.nextHistorySeq++, round: state.round, attempt: state.roundAttemptNumber,
    actionId: state.nextActionId, timelineId: state.historyV2TimelineId });
}

export function normalizeGameState(state: GameState): GameState {
  if (state.participant) throw Error('An isolated participant board cannot be restored as an ordinary run.');
  snapshotRuleset(state.rulesRevision);
  const next = cloneGameState(state);
  normalizeProgression(next,chapterNumberForRound(next.round));
  next.randomState = next.randomState?.ruleset === RUN_RANDOM_RULESET
    ? { ruleset: RUN_RANDOM_RULESET, roundOrdinals: { ...(next.randomState.roundOrdinals ?? {}) } }
    : { ruleset: RUN_RANDOM_RULESET, roundOrdinals: {} };
  const visit = next.infernoVisit;
  if (next.phase === 'infernoVisit' && !visit) throw new Error('Missing Chapter-ending Inferno visit.');
  if (visit) {
    const chapter = chapterNumberForRound(next.round);
    const validPhase = visit.stage === 'gift' ? next.phase === 'flameSelection'
      : visit.stage === 'performance' ? ['infernoMeter', 'inferno', 'infernoReward', 'specialOffer'].includes(next.phase)
      : ['intro', 'invest', 'closing'].includes(visit.stage) && next.phase === 'infernoVisit';
    if (visit.chapter !== chapter || !awaitsChapterInferno(next) || !Object.hasOwn(INFERNO_GREETINGS, visit.greeting) || !validPhase
      || (visit.stage === 'invest' && !next.flameSlots.some(flame => flame && flame.instanceId === visit.flameInstanceId)))
      throw new Error('Invalid Chapter-ending Inferno visit.');
  }
  next.runMode ??= 'normal';
  next.itemInventory = normalizeItemInventory(next.itemInventory);
  if ((next.rulesRevision ?? 1) >= 29 && next.itemInventory.slots.some(Boolean)) next.itemInventory.discovered = true;
  next.itemDiscovery = { ...initialItemDiscovery(), ...(next.itemDiscovery ?? {}) };
  next.scenario ??= null;
  normalizeScenarioTargetState(next);
  delete (next as GameState & { goalProgressionOffset?: unknown }).goalProgressionOffset;
  next.nextActionId = Math.max(0, Math.floor(next.nextActionId ?? next.actionJournal.length));
  next.nextHistorySeq = Math.max(0, Math.floor(next.nextHistorySeq
    ?? next.historyV2.reduce((maximum, event) => Math.max(maximum, event.seq + 1), 0)));
  next.temper = Math.max(0, Math.floor(next.temper ?? 0));
  next.roundTemper ??= { overkill: 0, boardRefresh: 0, miniBoss: 0, boss: 0, hotIron: 0 };
  next.roundTemper.hotIron ??= 0;
  if (!next.diceInventory || !Array.isArray(next.encounterDice))
    throw new Error('Saved run does not match the current collectible-dice schema.');
  next.forgeUnlocked = progressive(next)?showTemper(next):next.forgeUnlocked === true || forgeRevealEligible(next.diceInventory, next.temper);
  for (const die of Object.values(next.diceInventory.instances)) {
    die.lineage = [...new Set((die.lineage?.length ? die.lineage : [die.id]).filter(Number.isSafeInteger))];
    for (const effect of die.effects) {
      effect.persistent ??= { vintageAppreciation: 0, greedyVintageInvestment: 0, weightedFace: 6, jumpingBeanNumber: 1 };
      effect.persistent.vintageAppreciation ??= 0;
      effect.persistent.greedyVintageInvestment ??= 0;
      effect.persistent.weightedFace = [1, 2, 3, 4, 5, 6].includes(effect.persistent.weightedFace as number)
        ? effect.persistent.weightedFace : 6;
      effect.persistent.jumpingBeanNumber = [1, 2, 3, 4, 5, 6].includes(effect.persistent.jumpingBeanNumber as number)
        ? effect.persistent.jumpingBeanNumber : 1;
    }
    reconcileDieRankPool(die);
  }
  assertDiceInventory(next.diceInventory, next.encounterDice);
  syncActiveDiceProjection(next);
  next.dieRoundState ??= {};
  normalizeInfernoRewards(next, next.diceInventory);
  next.dieRoundState = Object.fromEntries(ownedDice(next).filter(die => next.diceInventory.roster.includes(die.id))
    .map(die => [die.id, normalizeDieRoundRuntime(die, next.dieRoundState[die.id])]));
  if (next.scenario && next.phase === 'round') next.target = authoritativeTargetForState(next);
  else if (typeof next.target === 'number' && !Number.isSafeInteger(next.target))
    next.target = targetForRound(next.round, next.boss?.type ?? next.bossSchedule?.[next.round] ?? null, undefined, startingTargetForScenario(next.scenario), next.rulesRevision);
  next.engulfmentLevel = Math.max(0, Math.floor(next.engulfmentLevel ?? 0));
  next.infernoMultiplier = exact(next.infernoMultiplier, exactInferno(next.engulfmentLevel));
  normalizeBoardScores(next);
  normalizeHistoricalScores(next);
  next.infernoProgress ??= { evaluationIndex: 0, previousReadiness: null, recentMessageIds: [], recentAction: 'none', declinedAtEvidenceRoundId: null };
  next.infernoProgress.evaluationIndex = Math.max(0, Math.floor(next.infernoProgress.evaluationIndex ?? 0));
  next.infernoProgress.previousReadiness = next.infernoProgress.previousReadiness === null ? null
    : Math.max(0, Math.min(1, next.infernoProgress.previousReadiness));
  next.infernoProgress.recentMessageIds = (next.infernoProgress.recentMessageIds ?? []).slice(-3);
  next.infernoProgress.recentAction ??= 'none';
  next.infernoProgress.declinedAtEvidenceRoundId ??= null;
  next.infernoEvaluation ??= null;
  next.infernoEvaluationSuspendedUntilNewFlame = !!next.infernoEvaluationSuspendedUntilNewFlame;
  next.infernoDealCooldownRounds = Math.max(0, Math.min(3, Math.floor(next.infernoDealCooldownRounds ?? 0)));
  next.infernoMeter = normalizeInfernoMeterPresentation(next.infernoMeter);
  next.bustPresentationDice ??= null;
  if (next.infernoEvaluation?.dealVersion !== 1 && next.infernoEvaluation) {
    next.infernoEvaluation = createInfernoEvaluation(next);
    if (!next.infernoEvaluation && next.phase === 'inferno')
      next.phase = next.roundSummary ? 'roundSummary' : 'round';
  }
  if (next.infernoEvaluation) {
    next.infernoEvaluation.engulfed ??= false;
    next.infernoEvaluation.maximumPossibleReadiness ??= next.infernoEvaluation.threshold;
    next.infernoEvaluation.currentCollectionTheoreticallySufficient ??= true;
    next.infernoEvaluation.suspendAfterContinue ??= false;
    next.infernoEvaluation.selectedFlameInstanceIds ??= next.infernoEvaluation.flamesSnuffed.map(asset => asset.instanceId);
    next.infernoEvaluation.selectedEffectiveValue ??= 1;
    next.infernoEvaluation.earnedInfernoFactor ??= Math.max(1, Math.floor(next.infernoEvaluation.selectedEffectiveValue));
    next.infernoEvaluation.engulfmentCountBefore ??= next.infernoEvaluation.infernoLevelBefore;
    next.infernoEvaluation.engulfmentCountAfter ??= next.infernoEvaluation.infernoLevelAfter;
    if (!Array.isArray(next.infernoEvaluation.feedbackMessages)) {
      next.infernoEvaluation.feedbackMessages = infernoEvidenceInsights(next,
        next.infernoEvaluation.engulfed ? next.infernoEvaluation.flamesPreserved
          : next.infernoEvaluation.flames.map(item => item.asset));
      next.infernoEvaluation.feedbackMessageId = 'inferno-evidence';
      next.infernoEvaluation.feedbackMessage = next.infernoEvaluation.feedbackMessages[0] ?? null;
    }
  }
  next.nextShopVisitId = Math.max(1, Math.floor(next.nextShopVisitId ?? 1));
  next.hexer = normalizeHexerState(next.hexer);
  next.nextFlameInstanceId = Math.max(1, Math.floor(next.nextFlameInstanceId ?? 1));
  normalizeFlameInstanceRuntime(next);
  next.nextPlaybackEventId = Math.max(0, Math.floor(next.nextPlaybackEventId
    ?? (next.history.length ? Math.max(...next.history.map(record => record.id)) + 1 : 0)));
  next.historyV2 ??= [];
  for (const event of next.historyV2) if (event.kind === 'hand_scored') event.score.infernoMultiplier ??= 1n;
  for (const score of next.stats.handScores) score.infernoMultiplier ??= 1n;
  next.historyV2TimelineId = Math.max(0, Math.floor(next.historyV2TimelineId ?? 0));
  next.historyV2Coverage ??= next.historyV2.some(event => event.kind === 'run_started')
    ? { complete: true, firstRound: 1, firstActionId: 0, firstSeq: 0 }
    : { complete: false, firstRound: next.historyV2[0]?.round ?? next.round,
      firstActionId: next.historyV2[0]?.actionId ?? next.nextActionId,
      firstSeq: next.historyV2[0]?.seq ?? 0 };
  next.debugTrace = normalizeDebugTrace(next.debugTrace);
  normalizeBossRuntime(next);
  next.scorecardCycleConsumed ??= next.consumed.filter(hand =>
    next.bossSilenced || next.boss?.type !== 'neglected' || next.boss.restored || !next.boss.neglectedHands.includes(hand));
  validateRoute(next);
  const gate = next.routing?.gate;
  const parkedPhase = next.phase;
  // A Camp detour suspends the parent. A terminal defeat retains it only as history.
  const lastOrigin = next.battleJournal?.receipts.at(-1)?.origin;
  if (gate?.stage === 'detour') next.phase = gate.parent;
  else if (next.routing && parkedPhase === 'lost' && !next.lives) {
    if (lastOrigin === 'review' || lastOrigin === 'character') next.phase = 'quest';
    if (lastOrigin === 'rewards') next.phase = 'specialOffer';
  }
  normalizeSpecialRuntime(next);
  assertQuestJournal(next);
  next.phase = parkedPhase;
  assertMerchant(next);
  if ((next.rulesRevision ?? 1) >= 11) {
    const pending = next.hexer.pendingEncounter;
    if ((next.phase === 'hexer') !== !!pending || (pending && (pending.chapter !== chapterNumberForRound(next.round)
      || pending.id !== `${next.seed}/${pending.chapter}/hexer` || !next.quests?.opportunities.includes(pending.chapter)
      || !next.diceInventory.roster.includes(pending.dieId)
      || next.diceInventory.instances[pending.dieId]?.effects.find(e => e.type === pending.curse)?.level !== pending.resultingLevel)))
      throw new Error('Invalid saved Chapter Hexer encounter.');
  }
  next.specialOfferRepetition = normalizeSpecialOfferRepetitionState(next.specialOfferRepetition);
  if (next.specialOffer?.reward && next.specialOffer.screenOrdinal !== next.specialOfferRepetition.screenOrdinal)
    throw new Error('Saved Item reward does not match the experienced reward screen.');
  normalizeSilencedBossGoal(next);
  normalizeChapterLifecycle(next);
  if (next.shop) {
    next.shop.offers = next.shop.offers.filter(offer => offer.dieType && offer.rarity && offer.price !== undefined);
    normalizeShop(next.shop, next);
    if (!next.shop.kind && next.phase === 'shop' && !next.bust && isBigBossRound(next.round)) next.shop.kind = 'post_boss';
  }
  if (next.roundCheckpoint) {
    if (!isRollbackState(next.roundCheckpoint))
      throw new Error('Saved checkpoint does not match the current rollback schema.');
    assertDiceInventory(next.roundCheckpoint.diceInventory, next.roundCheckpoint.encounterDice);
    const checkpoint = next.roundCheckpoint.board;
    if (snapshotRuleset(checkpoint.rulesRevision) !== snapshotRuleset(next.rulesRevision))
      throw new Error('Saved checkpoint rules revision differs from its run.');
    checkpoint.randomState = checkpoint.randomState?.ruleset === RUN_RANDOM_RULESET
      ? { ruleset: RUN_RANDOM_RULESET, roundOrdinals: { ...(checkpoint.randomState.roundOrdinals ?? {}) } }
      : { ruleset: RUN_RANDOM_RULESET, roundOrdinals: {} };
    normalizeScenarioTargetState(checkpoint);
    delete (checkpoint as Board & { goalProgressionOffset?: unknown }).goalProgressionOffset;
    checkpoint.dice = [...rosterDice({ diceInventory: next.roundCheckpoint.diceInventory }), ...next.roundCheckpoint.encounterDice];
    checkpoint.engulfmentLevel = Math.max(0, Math.floor(checkpoint.engulfmentLevel ?? 0));
    checkpoint.infernoMultiplier = exact(checkpoint.infernoMultiplier, exactInferno(checkpoint.engulfmentLevel));
    checkpoint.runMode ??= next.runMode;
    checkpoint.scenario ??= structuredClone(next.scenario);
    normalizeScenarioTargetState(checkpoint);
    if (checkpoint.scenario || (typeof checkpoint.target === 'number' && !Number.isSafeInteger(checkpoint.target)))
      checkpoint.target = authoritativeTargetForState(checkpoint);
    normalizeBoardScores(checkpoint);
    checkpoint.infernoProgress ??= structuredClone(next.infernoProgress);
    checkpoint.infernoEvaluation ??= null;
    if (checkpoint.infernoEvaluation) checkpoint.infernoEvaluation.engulfed ??= false;
    checkpoint.infernoProgress.declinedAtEvidenceRoundId ??= null;
    for (const die of Object.values(next.roundCheckpoint.diceInventory.instances)) {
      die.lineage = [...new Set((die.lineage?.length ? die.lineage : [die.id]).filter(Number.isSafeInteger))];
    }
    checkpoint.infernoEvaluationSuspendedUntilNewFlame = !!checkpoint.infernoEvaluationSuspendedUntilNewFlame;
    checkpoint.infernoDealCooldownRounds = Math.max(0, Math.min(3,
      Math.floor(checkpoint.infernoDealCooldownRounds ?? next.infernoDealCooldownRounds)));
    checkpoint.infernoMeter = normalizeInfernoMeterPresentation(checkpoint.infernoMeter ?? next.infernoMeter);
    checkpoint.bustPresentationDice ??= null;
    checkpoint.nextShopVisitId = Math.max(1, Math.floor(checkpoint.nextShopVisitId ?? 1));
    checkpoint.hexer = normalizeHexerState(checkpoint.hexer);
    checkpoint.nextFlameInstanceId = Math.max(1, Math.floor(checkpoint.nextFlameInstanceId ?? next.nextFlameInstanceId));
    checkpoint.chargeEvents ??= [];
    normalizeFlameInstanceRuntime(checkpoint);
    normalizeBossRuntime(checkpoint);
    checkpoint.scorecardCycleConsumed ??= checkpoint.consumed.filter(hand =>
      checkpoint.bossSilenced || checkpoint.boss?.type !== 'neglected'
      || checkpoint.boss.restored || !checkpoint.boss.neglectedHands.includes(hand));
    checkpoint.chapterPlans ??= structuredClone(next.chapterPlans ?? {});
    checkpoint.presentedChapters ??= Array.from(
      { length: chapterNumberForRound(checkpoint.round) }, (_, index) => index + 1,
    );
    ensureChapterPlan({ ...checkpoint, seed: next.seed }, chapterNumberForRound(checkpoint.round));
    normalizeSpecialRuntime(checkpoint);
    normalizeInfernoRewards(checkpoint, next.roundCheckpoint.diceInventory);
    if (checkpoint.specialOfferEffects.silence && checkpoint.bossSchedule[checkpoint.round])
      checkpoint.target = getEncounterGoalBreakdown(checkpoint.round, checkpoint.bossSchedule[checkpoint.round] ?? null, true,
        () => null, startingTargetForScenario(checkpoint.scenario), checkpoint.rulesRevision).finalGoal;
    normalizeChapterLifecycle(checkpoint);
    if (checkpoint.shop) normalizeShop(checkpoint.shop, checkpoint);
    recalculateMaxCharge(checkpoint);
    checkpoint.decisionId = Math.max(0, Math.floor(checkpoint.decisionId ?? 0));
    normalizeSixPackRuntime(checkpoint);
    checkpoint.minigunLeftStreak = Math.max(0, Math.floor(checkpoint.minigunLeftStreak ?? 0));
    checkpoint.roundPlayCount = Math.max(0, Math.floor(checkpoint.roundPlayCount ?? 0));
    checkpoint.roundStartLives = Math.max(0, Math.floor(checkpoint.roundStartLives ?? checkpoint.lives));
    checkpoint.roundStartRosterSize = Math.max(0, Math.floor(checkpoint.roundStartRosterSize
      ?? checkpoint.dice.filter(die => die.owner === 'player').length));
    checkpoint.precedingShopDiePurchase = checkpoint.precedingShopDiePurchase === true;
    checkpoint.manualRerollsUsedThisRound = Math.max(0, Math.floor(checkpoint.manualRerollsUsedThisRound ?? 0));
    normalizeInteractiveFlameRuntime(checkpoint);
    normalizeScoreWagerRuntime(checkpoint);
    normalizeHandFamilyFlameRuntime(checkpoint);
    normalizeProgressiveFlameRuntime(checkpoint);
    checkpoint.fetchTarget ??= null;
    if (!flameByType(checkpoint, 'fetch')) checkpoint.fetchTarget = null;
    else if (!fetchTargetIsEligible({ ...checkpoint, diceInventory: next.roundCheckpoint.diceInventory }, checkpoint.fetchTarget)) {
      const targets = eligibleFetchTargets({ ...checkpoint, diceInventory: next.roundCheckpoint.diceInventory });
      const repairRng = addressedRng(next.seed, 'flame.fetch.checkpointRepair', checkpoint.round,
        checkpoint.roundAttemptNumber);
      checkpoint.fetchTarget = targets.length ? targets[Math.floor(repairRng.next() * targets.length)] : null;
    }
  }
  if (next.flameSelection) next.flameSelection.offers = next.flameSelection.offers
    .map(offer => ({ ...offer, flame: (offer.flame as string) === 'charge' ? 'momentum' as const : offer.flame }))
    .filter(offer => isFlame(offer.flame));
  next.roundSummary ??= null;
  next.fetchTarget ??= null;
  next.stats.jumpingBeanFreePlays ??= [];
  next.bossSchedule ??= bossSchedule(next.seed, 60, next.rulesRevision);
  next.chapterPlans ??= {};
  next.presentedChapters ??= Array.from({ length: chapterNumberForRound(next.round) }, (_, index) => index + 1);
  ensureChapterPlan(next, chapterNumberForRound(next.round));
  next.boss ??= null;
  if (next.boss?.type === 'caller') {
    next.boss.manualHandsPlayed ??= Math.max(0, 3 - next.boss.playsRemaining);
    next.boss.callDeadline ??= next.boss.manualHandsPlayed + next.boss.playsRemaining;
  }
  next.currentNodeId ??= '';
  next.lives = Math.max(0, Math.min(next.infernoRewards.upgrades.maxLives, Math.floor(next.lives ?? CONFIG.maxLives)));
  next.roundAttemptNumber = Math.max(1, Math.floor(next.roundAttemptNumber ?? 1));
  next.bust ??= null;
  // Old tutorial saves may carry this retired presentation-only field. It is never converted into a real run.
  delete (next as GameState & { flameTutorial?: unknown }).flameTutorial;
  next.roundCheckpoint ??= null;
  next.badDreamCheckpoint ??= null;
  next.stats.mapTransitions ??= [];
  next.stats.bossEncounters ??= [];
  next.stats.callerEvents ??= [];
  next.stats.wardenEvents ??= [];
  next.stats.hexerEvents ??= [];
  next.stats.scoreBySource.boss ??= 0n;
  next.stats.scoreBySource.cherryBomb ??= 0n;
  next.stats.busts ??= [];
  next.stats.busts = next.stats.busts.map(bust => ({ ...bust,
    checkpointRestored: bust.checkpointRestored ?? true,
    returnedToShop: bust.returnedToShop ?? bust.livesAfter > 0 }));
  next.stats.lifeRestores ??= [];
  next.stats.rounds = next.stats.rounds.map(round => ({ ...round, attempt: round.attempt ?? 1,
    goldBefore: round.goldBefore ?? next.gold,
    goldBySourceBefore: round.goldBySourceBefore ?? structuredClone(next.stats.goldBySource) }));
  next.stats.flameStokes ??= [];
  next.stats.flameStokes = next.stats.flameStokes.map(stoke => ({ ...stoke,
    from: stoke.from ?? Math.max(0, stoke.total - stoke.amount),
    source: stoke.source ?? 'flame_selection' }));
  next.stats.goldBySource.diceSale ??= 0;
  next.stats.goldBySource.specialOffer ??= 0;
  next.stats.goldBySource.infernoReward ??= 0;
  next.stats.goldBySource.lifeInsurance ??= 0;
  next.stats.goldSpentBySource.merchantPurchase ??= 0;
  next.stats.goldSpentBySource.merchantRefresh ??= 0;
  next.stats.goldSpentBySource.lifeRestore ??= 0;
  next.stats.goldSpentBySource.dicePurchase ??= 0;
  next.stats.goldSpentBySource.diceOfferReroll ??= 0;
  next.stats.goldSpentBySource.greaseTheEngine ??= 0;
  next.stats.goldSpentBySource.bribery ??= 0;
  next.stats.goldSpentBySource.greedy ??= 0;
  next.stats.goldSpentBySource.diceRemoval ??= 0;
  next.stats.diceOfferRerolls ??= 0;
  next.stats.temperEarned ??= 0;
  next.stats.temperSpent ??= 0;
  next.stats.temperBySource ??= { overkill: 0, boardRefresh: 0, miniBoss: 0, boss: 0, bonfire: 0, engulfment: 0, infernoReward: 0, hotIron: 0 };
  next.stats.temperBySource.infernoReward ??= 0;
  next.stats.temperBySource.hotIron ??= 0;
  next.stats.temperSpentBySource ??= { fusion: 0, forge: 0 };
  next.stats.temperTransactions ??= [];
  next.stats.fusions ??= 0; next.stats.forges ??= 0;
  next.stats.highestEffectCount ??= 0; next.stats.highestForgeRating ??= '0'; next.stats.mostValuableDieSold ??= 0;
  next.decisionId = Math.max(0, Math.floor(next.decisionId ?? 0));
  normalizeSixPackRuntime(next);
  next.minigunLeftStreak = Math.max(0, Math.floor(next.minigunLeftStreak ?? 0));
  next.roundPlayCount = Math.max(0, Math.floor(next.roundPlayCount ?? 0));
  next.roundStartLives = Math.max(0, Math.floor(next.roundStartLives ?? next.lives));
  next.roundStartRosterSize = Math.max(0, Math.floor(next.roundStartRosterSize ?? rosterDice(next).length));
  next.precedingShopDiePurchase = next.precedingShopDiePurchase === true;
  next.manualRerollsUsedThisRound = Math.max(0, Math.floor(next.manualRerollsUsedThisRound ?? 0));
  normalizeInteractiveFlameRuntime(next);
  normalizeScoreWagerRuntime(next);
  normalizeHandFamilyFlameRuntime(next);
  normalizeProgressiveFlameRuntime(next);
  next.chargeEvents ??= [];
  recalculateMaxCharge(next);
  repairFetchTargetOnLoad(next);
  return next;
}

export function availableShopStages(state: Pick<Board, 'forgeUnlocked' | 'flameSlots' | 'rulesRevision' | 'campLevel'>): ShopStage[] {
  if(progressive(state))return services(state);
  return ['shop', ...(state.forgeUnlocked ? ['forge' as const] : []), 'train',
    ...(state.flameSlots.some(Boolean) ? ['flames' as const] : [])];
}

function validateMagicRerollChoices(state: Board | GameState, dieIds: readonly number[],
  choices: readonly MagicRerollChoice[] = []): string | null {
  if (new Set(choices.map(choice => choice.dieId)).size !== choices.length)
    return 'Submit at most one Magic choice for each selected die.';
  const selected = new Set(dieIds);
  for (const choice of choices) {
    if (!selected.has(choice.dieId)) return 'Magic choices must belong to the pending Manual Reroll.';
    const die = activeEncounterDice(state).find(candidate => candidate.id === choice.dieId);
    if (!die || die.owner !== 'player') return 'Choose an equipped Magic die.';
    if (heavyRestraints(state, die)) return 'Release Heavy Cargo restraints before choosing a Magic outcome.';
    const effect = effectOf(die, 'magic');
    const runtime = effectRuntime(state.dieRoundState[die.id], effect);
    if (!effect || !runtime) return 'Choose a die with an active Magic effect.';
    if (wholeDieEffectSuppressed(die)) return "That die's Magic effect is suppressed while its infected face is exposed.";
    if (runtime.invocationsRemaining <= 0) return 'That Magic effect has no Uses remaining.';
    if (!distinctDieOutcomes(die).some(outcome => sameOutcomeIdentity(outcome, choice.outcome)))
      return 'Choose a Magic outcome currently defined by that die.';
  }
  return null;
}

function validateManualReroll(state: Board | GameState, dieIds: readonly number[],
  magicChoices: readonly MagicRerollChoice[] = []): string | null {
  if (state.phase !== 'round') return 'Manual rerolls can only be used during a gameplay round.';
  if (!state.bossSilenced && state.boss?.type === 'warden' && state.boss.startingDieId === null)
    return trialAt(state, state.round, 'warden') ? 'Choose the initial active Die for The Dungeon before taking another action.' : "Choose The Warden's initial active die before taking another action.";
  if (!dieIds.length) return 'Select at least one die to reroll.';
  if (new Set(dieIds).size !== dieIds.length
    || dieIds.some(id => !Number.isInteger(id) || !activeEncounterDice(state).some(die => die.id === id)))
    return 'Select distinct unlocked dice that are on the board.';
  if (!canAffordManualReroll(state, dieIds))
    return 'Not enough manual rerolls for these dice.';
  return validateMagicRerollChoices(state, dieIds, magicChoices);
}

function validateInteractiveFlame(state: Board | GameState, flame: import('./types').Flame): string | null {
  if (state.phase !== 'round') return 'Flame actions can only be used during an active Round.';
  if (!state.bossSilenced && state.boss?.type === 'warden' && state.boss.startingDieId === null)
    return trialAt(state, state.round, 'warden') ? 'Choose the initial active Die for The Dungeon before taking another action.' : "Choose The Warden's initial active die before taking another action.";
  const instance = flameByType(state, flame);
  if (!instance) return `This run does not own ${FLAMES[flame].name}.`;
  if (instance.investedGold <= 0) return `${FLAMES[flame].name} needs investment before it can be used.`;
  return null;
}

function saleError(state: Board | GameState, action: Extract<Action,{type:'SELL_DIE'}>): string | null {
  if (!('diceInventory' in state)) return 'The authoritative Dice inventory is required.';
  if (!slotExists(state.diceInventory, action.slot) || slotValue(state.diceInventory, action.slot) !== action.expectedDieId)
    return 'The collection changed before that sale could be completed.';
  const die = collectibleDieById(state, action.expectedDieId);
  if (!die) return 'Choose an owned die.';
  if (action.slot.area === 'roster' && rosterDice(state).length <= 1) return 'The final equipped die cannot be sold.';
  const value = dieSellBreakdown(die, state.rulesRevision ?? 1).total;
  if (value < 0 && state.gold < -value) return `Not enough Gold; ${-value} required to remove this die.`;
  return null;
}

export function validateAction(state: Board | GameState, action: Action): string | null {
  if (action.type === 'BATTLE') return 'A competitive coordinator is required.';
  if ('battleJournal' in state && !state.participant) {
    if (state.battleJournal?.awaiting) return 'Acknowledge the battle result first.';
    if (state.battleJournal?.pending) return 'Resolve the current battle first.';
    if (!state.routing && state.battleJournal?.retry?.round === state.round + Number(!state.bust) && (action.type === 'RETRY_ROUND' || action.type === 'NEXT_ROUND'))
      return 'This Final Trial requires another battle.';
  }
  if(action.type==='ACK_CAMP')return progressive(state)&&state.phase==='shop'&&state.shop?.arrival&&state.shop.visitId===action.visitId?null:'This arrival has ended.';
  if(progressive(state)){
    if(state.phase==='shop'&&state.shop?.arrival)return 'Finish arriving at Camp.';
    const allowed=services(state);
    if((action.type==='BUY_DIE'||action.type==='REROLL_OFFERS')&&!allowed.includes('shop')||
       action.type==='TRAIN_HAND'&&!allowed.includes('train')||
       (action.type==='SET_FORGE_INGREDIENT'||action.type==='CONFIRM_FORGE')&&!allowed.includes('forge')||
       action.type==='STOKE_FLAME'&&!allowed.includes('flames'))return 'This service is unavailable.';
    if(firstGift(state)&&action.type==='SKIP_FLAME_SELECTION')return 'Select your first Flame.';
  }
  if ((state.rulesRevision??1)>=27 && state.phase==='shop' && state.shop?.road && !state.participant &&
      !['POLICE','NEXT_ROUND','NEXT_CHAPTER'].includes(action.type)) return 'Finish the journey first.';
  const blocked=routeError(state as GameState,action);
  if(blocked!==undefined)return blocked;
  if (state.phase === 'hexer' && state.hexer.pendingEncounter?.chapter !== undefined
    && action.type !== 'START_HEXER_PRESENTATION' && action.type !== 'CONTINUE_HEXER_ENCOUNTER')
    return 'Finish the Hexer encounter first.';
  if (state.infernoVisit && 'nextActionId' in state && state.nextActionId !== action.infernoActionId)
    return 'This Inferno decision has expired.';
  if (action.infernoActionId !== undefined && !state.infernoVisit) return 'This Inferno visit has ended.';
  if (action.type === 'ADVANCE_INFERNO_VISIT') {
    return state.phase === 'infernoVisit' && state.infernoVisit?.chapter === action.chapter && state.infernoVisit.stage === action.stage
      && ['intro','invest','closing'].includes(action.stage) ? null : 'This Inferno decision has expired.';
  }
  if (state.phase === 'infernoVisit' && action.type !== 'STOKE_FLAME') return 'Finish the Inferno encounter first.';
  if (action.type === 'MERCHANT') {
    if (!('nextActionId' in state) || action.expectedActionId !== state.nextActionId || state.merchant?.chapter !== action.chapter || state.merchant?.generation !== action.generation) return 'This transaction has expired.';
    return merchantError(state,action.decision);
  }
  if (state.phase === 'merchant' && action.type !== 'SELL_ITEM') return 'Finish the Merchant visit first.';
  const pendingQuest = 'quests' in state ? currentQuest(state) : undefined;
  if (action.type === 'RESOLVE_PELT') {
    if (!pendingQuest?.hunt || pendingQuest.hunt.pendingRound === undefined || action.questId !== pendingQuest.id
      || action.round !== pendingQuest.hunt.pendingRound) return 'This capture is already resolved.';
    if (action.decision === 'replace') {
      if (state.itemInventory.slots.some(item => item === null) || !state.itemInventory.slots.some(item =>
        item && item.id === action.replacedItemId && item.state === 'held')) return 'Choose a held Item to sell.';
    } else if (!['sell', 'leave'].includes(action.decision) || action.replacedItemId !== undefined) return 'Unknown Pelt decision.';
    return null;
  }
  if (pendingQuest?.hunt?.pendingRound !== undefined) return 'Resolve the captured Pelt first.';
  if (isQuestAction(action)) return 'diceInventory' in state ? questActionError(state, action) : 'Quest decisions require the run state.';
  if (action.type === 'SELL_DIE') {
    if (state.phase === 'quest' || action.questId !== undefined) {
      const q = 'quests' in state ? currentQuest(state) : undefined;
      if (state.phase !== 'quest' || q?.stage !== 'offer' || !(q.delivery??q.cartel)?.room || q.id !== action.questId || (q.delivery??q.cartel)?.epoch !== action.epoch) return 'The Cargo inventory decision has expired.';
    } else if (state.phase !== 'shop' || state.shop?.stage !== 'shop'&&!collectionOnly(state)) return 'Dice can only be sold at Camp.';
    return saleError(state, action);
  }
  if (state.phase === 'quest') return 'Finish the character encounter first.';
  if (action.type === 'SELL_ITEM') {
    if (!('nextActionId' in state) || action.expectedActionId !== state.nextActionId) return 'This sale has expired.';
    return itemSaleError(state, action.itemId);
  }
  if (action.type === 'ACTIVATE_ITEM') return 'diceInventory' in state
    ? itemActivationError(state, action.itemId, action.target)
    : 'The authoritative run state is required to activate an item.';
  if (action.type === 'ACCEPT_DOUBLE_OR_NOTHING') {
    if (state.phase !== 'round' || !state.scoreWagers.pendingDoubleOrNothing) return 'No Double or Nothing offer is pending.';
    return null;
  }
  if (action.type === 'DECLINE_DOUBLE_OR_NOTHING') {
    if (state.phase !== 'round' || !state.scoreWagers.pendingDoubleOrNothing) return 'No Double or Nothing offer is pending.';
    return null;
  }
  if (action.type === 'RETREAT') {
    if (state.phase !== 'round') return 'Retreat is only available during a gameplay Round.';
    if (currentlyPlayableManualHands(state).length > 0) return 'Retreat is only available when no manual Hand can be played.';
    if (state.lives <= 1) return 'Retreating would end the run.';
    return null;
  }
  if (action.type === 'CONTINUE_ROUND_SUMMARY') return state.phase === 'roundSummary' && !!state.roundSummary
    ? null : 'A completed encounter summary is required.';
  if (action.type === 'CONTINUE_INFERNO_METER') return state.phase === 'infernoMeter' && !!state.infernoMeter.current
    ? null : 'An Inferno meter presentation is required.';
  if (action.type === 'CONTINUE_INFERNO_EVALUATION') return state.phase === 'inferno' && !!state.infernoEvaluation
    && (!state.infernoEvaluation.success || state.infernoEvaluation.engulfed)
    ? null : 'A completed or insufficient Inferno evaluation is required.';
  if ((action.type === 'START_HEXER_PRESENTATION' || action.type === 'CONTINUE_HEXER_ENCOUNTER')
    && state.hexer.pendingEncounter?.chapter !== undefined && action.encounterId !== state.hexer.pendingEncounter.id)
    return 'This Hexer encounter has expired.';
  if (action.type === 'START_HEXER_PRESENTATION') return state.phase === 'hexer'
    && !!state.hexer.pendingEncounter && state.hexer.pendingEncounter.presentationPending
    ? null : 'A pending Hexer presentation is required.';
  if (action.type === 'CONTINUE_HEXER_ENCOUNTER') return state.phase === 'hexer' && !!state.hexer.pendingEncounter
    ? null : 'A committed Hexer encounter is required.';
  if (action.type === 'CONTINUE_SCENARIO_RUN') return state.phase === 'scenarioComplete'
    && !!state.scenario?.completionPending
    ? null : 'A completed Scenario is required.';
  if (action.type === 'ENGULF_NOW') return state.phase === 'inferno' && !!state.infernoEvaluation?.success
    && !state.infernoEvaluation.engulfed
    && qualifiesForEngulfment(state.infernoEvaluation, state.rulesRevision)
    ? null : 'Select Flames with enough joint effective power.';
  if (action.type === 'NOT_YET') return state.phase === 'inferno' && !!state.infernoEvaluation?.success
    && !state.infernoEvaluation.engulfed ? null : 'A pending ready Inferno evaluation is required.';
  if (action.type === 'CHOOSE_INFERNO_REWARD') {
    if (state.phase !== 'infernoReward' || !state.infernoRewards.pending) return 'An Inferno Reward screen is required.';
    if (!state.infernoRewards.pending.offers.includes(action.offerId)) return 'Choose an offered Inferno Reward.';
    if (state.infernoRewards.pending.claimedOnScreen.includes(action.offerId)) return 'That Inferno Reward was already claimed.';
    if (!infernoRewardEligible(state as GameState, action.offerId)) return 'That Inferno Reward is no longer eligible.';
    return null;
  }
  if (action.type === 'PLACE_INFERNO_DIE') {
    if (state.phase !== 'infernoReward' || !state.infernoRewards.pending?.makeRoomOfferId)
      return 'A curated Inferno die must be waiting for placement.';
    if (!('diceInventory' in state) || !slotExists(state.diceInventory, action.destination)) return 'Choose a valid occupied slot.';
    if (slotValue(state.diceInventory, action.destination) !== action.expectedDieId) return 'The selected replacement die changed.';
    const replaced = collectibleDieById(state, action.expectedDieId);
    if (replaced && isCollectibleCursed(replaced)) return 'A Cursed Die cannot bypass its removal liability through Make Room.';
    return null;
  }
  if (action.type === 'CANCEL_INFERNO_MAKE_ROOM') return state.phase === 'infernoReward'
    && !!state.infernoRewards.pending?.makeRoomOfferId ? null : 'Make Room is not active.';
  if (action.type === 'BUY_VAULT_REROLL') {
    const t = state.treasury;
    return state.phase === 'round' && t?.id === 'vault' && !t.pot && t.bonus >= TREASURY_STEP
      && t.attemptKey === action.attemptKey && t.progress === action.purchases ? null : 'No matching Vault reroll purchase is available.';
  }
  if (action.type === 'MANUAL_REROLL') {
    return validateManualReroll(state, action.dieIds, action.magicChoices);
  }
  if (action.type === 'ACTIVATE_BURN_IT_DOWN') {
    const invalid = validateInteractiveFlame(state, 'burnItDown');
    if (invalid) return invalid;
    if (state.target > 0n && reachedRoundGoal(state)) return 'The Round is already resolved.';
    if (state.score <= 0n) return 'Build Round Score before sacrificing it.';
    if (state.chargeXMult >= state.maxCharge - 1e-9) return 'Charge is already full.';
    return null;
  }
  if (action.type === 'ACTIVATE_GREASE_THE_ENGINE') {
    const invalid = validateInteractiveFlame(state, 'greaseTheEngine');
    if (invalid) return invalid;
    if (state.chargeXMult >= state.maxCharge - 1e-9) return 'Charge is already full.';
    const cost = FLAME_SCALING.greaseTheEngine.goldPerAction;
    if (state.gold < cost) return `Not enough Gold; ${cost} required.`;
    return null;
  }
  if (action.type === 'ACTIVATE_BRIBERY') {
    const invalid = validateInteractiveFlame(state, 'bribery');
    if (invalid) return invalid;
    if (currentlyPlayableManualHands(state).length === 0) return 'No manual Hand is currently playable.';
    if (state.interactiveFlames.briberyGoldSpentThisRound >= BRIBERY_ROUND_GOLD_CAP)
      return `Bribery's ${BRIBERY_ROUND_GOLD_CAP} Gold Round cap has been reached.`;
    if (state.gold < 1) return 'Not enough Gold; 1 required.';
    return null;
  }
  if (action.type === 'ACTIVATE_LIGHTNING_STRIKE') {
    const invalid = validateInteractiveFlame(state, 'lightningStrike');
    if (invalid) return invalid;
    if (state.chargeXMult >= state.maxCharge - 1e-9) return 'Charge is already full.';
    if (!action.predictions.length) return 'Select at least one die to predict.';
    const dieIds = action.predictions.map(prediction => prediction.dieId);
    if (new Set(dieIds).size !== dieIds.length) return 'Submit exactly one prediction for each selected die.';
    for (const prediction of action.predictions) {
      const die = activeEncounterDice(state).find(candidate => candidate.id === prediction.dieId);
      if (!die || !distinctDieOutcomes(die).some(outcome => sameOutcomeIdentity(outcome, prediction.outcome)))
        return 'Choose an outcome defined by each selected die.';
    }
    return validateManualReroll(state, dieIds, action.magicChoices);
  }
  if (action.type === 'ACTIVATE_DARE_DEVIL') {
    const invalid = validateInteractiveFlame(state, 'dareDevil');
    if (invalid) return invalid;
    if (state.interactiveFlames.dareDevilCount >= FLAME_SCALING.dareDevil.maximumDares)
      return 'Dare Devil is at its stored payoff cap.';
    if (!ultimateHands(state.handLevels, availableHandIds(state)).some(hand => currentlyPlayableManualHands(state).includes(hand)))
      return 'Your Ultimate Hand is not currently playable.';
    if (!activeEncounterDice(state).some(die => die.owner === 'player')) return 'No player die is currently available to Roll.';
    return null;
  }
  if (action.type === 'TOGGLE_ALL_IN') {
    const invalid = validateInteractiveFlame(state, 'allIn');
    if (invalid) return invalid;
    if (state.scoreWagers.allInArmed) return null;
    if (state.scoreWagers.allInUsedThisRound) return 'All In has already been used this Round.';
    if (currentlyPlayableManualHands(state).length === 0) return 'No manual Hand is currently playable.';
    return null;
  }
  if (action.type === 'ARM_MAGIC' || action.type === 'DISARM_MAGIC')
    return 'Magic is chosen as part of a player-initiated Manual Reroll.';
  if (action.type === 'SET_DIE_EFFECT_NUMBER')
    return `${SPECIAL_DICE[action.effect].name} now determines its rank automatically.`;
  if (action.type === 'INVOKE_CHAMELEON' || action.type === 'FEED_FURNACE' || action.type === 'DEPLOY_TANK') {
    if (state.phase !== 'round') return 'Special die commands can only be used during an active Round.';
    const die = 'diceInventory' in state ? collectibleDieById(state, action.dieId)
      : state.dice.find(item => item.id === action.dieId && item.owner === 'player');
    if (!die || die.owner !== 'player') return 'Choose an equipped collectible die.';
    const expected = action.type === 'INVOKE_CHAMELEON' ? 'chameleon'
      : action.type === 'FEED_FURNACE' ? 'furnace' : 'tank';
    const effect = effectOf(die, expected);
    if (!effect) return `That die cannot perform ${action.type}.`;
    const runtime = effectRuntime(state.dieRoundState[die.id], effect);
    if (!runtime) return 'That die has no active Round state.';
    if (isBrittleBroken(die, state.dieRoundState[die.id])) return 'A broken Brittle die is unavailable until Round end.';
    if (wholeDieEffectSuppressed(die))
      return "That die's special effect is suppressed while its infected face is exposed.";
    if (action.type === 'INVOKE_CHAMELEON' && runtime.invocationsRemaining <= 0) return 'That die has no Uses remaining.';
    if (action.type === 'INVOKE_CHAMELEON' && !state.dice.some(item => item.owner === 'player' && item.id !== die.id))
      return 'Chameleon requires another equipped die.';
    if (action.type === 'FEED_FURNACE') {
      if (!Number.isSafeInteger(action.amount) || action.amount <= 0) return 'Feed Furnace a positive whole Gold amount.';
      if (runtime.furnaceGoldFed + action.amount > CONFIG.furnaceMaxGoldPerRound)
        return `Furnace can be fed at most ${CONFIG.furnaceMaxGoldPerRound} Gold per Round.`;
      if (state.gold < action.amount) return 'Not enough Gold to feed Furnace.';
    }
    if (action.type === 'DEPLOY_TANK' && runtime.tankDeployed) return 'Tank is already deployed.';
    return null;
  }
  if (action.type === 'PLAY') {
    if (state.phase !== 'round') return 'Hands can only be played during a round.';
    if (!state.bossSilenced && state.boss?.type === 'warden' && state.boss.startingDieId === null)
      return trialAt(state, state.round, 'warden') ? 'Choose the initial active Die for The Dungeon before committing a Hand.' : "Choose The Warden's initial active die before committing a Hand.";
    if (action.decisionMs !== undefined && (!Number.isFinite(action.decisionMs) || action.decisionMs < 0)) return 'Decision time must be a nonnegative number.';
    if (state.participant && !state.participant.availableHands.includes(action.hand)) return 'Hand unavailable to this participant.';
    if (unavailableEncounterHands(state).includes(action.hand)) return state.boss?.type === 'marathon'
      ? 'That hand is still cooling down.' : 'That hand has already been consumed or is unavailable.';
    const requiredDice = requiredEncounterDieIds(state);
    if (!requiredDice.every(id => action.dieIds.includes(id)))
      return 'Every available required die must participate in the Hand.';
    const qualification = planQualification(activeEncounterDice(state), action.hand, action.dieIds,
      { roundState: state.dieRoundState, claims: action.qualificationClaims });
    if (!qualification.legal) return 'Select a complete valid set of participating dice.';
    if (qualification.ambiguousClaims) return 'Choose which qualification die should spend its Use.';
    if (exceedsContrabandScoreBudget(activeEncounterDice(state), state.dieRoundState, action.hand, action.dieIds, true, qualification))
      return 'This combination exceeds the supported number of scoring events for one action.';
    return null;
  }
  if (action.type === 'UNLOCK_WARDEN_DIE') {
    if (state.phase !== 'round' || state.bossSilenced || state.boss?.type !== 'warden') return 'Dice can only be unlocked during The Warden encounter.';
    if ((state.rulesRevision ?? 1) >= 31) return 'The Dungeon unlocks Dice automatically.';
    if (state.boss.startingDieId !== null) return trialAt(state, state.round, 'warden') ? 'The starting Die has already been chosen.' : "The Warden's initial active die has already been chosen.";
    const die = state.dice.find(item => item.id === action.dieId && item.owner === 'player');
    if (!die || !state.boss.encounterDieIds.includes(die.id) || state.boss.activeDieIds.includes(die.id))
      return 'Choose a locked Roster die.';
    return null;
  }
  if (action.type === 'TOGGLE_CHARGE') {
    if (state.phase !== 'round') return 'Charge can only be armed during a gameplay round.';
    if (!hasOwnedChargeFlame(state)) return 'This run does not own a Charge Flame.';
    if (!state.chargeArmed && state.chargeXMult <= 1) return 'Charge has no stored bonus yet.';
    return null;
  }
  if (action.type === 'STOKE_FLAME') {
    if (state.phase === 'infernoVisit') {
      if (state.infernoVisit?.stage !== 'invest' || state.infernoVisit.flameInstanceId !== action.flameInstanceId) return 'Choose the newly acquired Flame.';
    } else if (state.phase !== 'shop' || state.shop?.stage !== 'flames') return 'Flames can only be Stoked during Flames.';
    const flame = flameInstances(state).find(item => item.instanceId === action.flameInstanceId);
    if (!flame) return 'Choose an active Flame to invest in.';
    if (flame.stage !== 'ember') return 'That Flame is already a Bonfire.';
    if (!Number.isInteger(action.amount) || action.amount <= 0) return 'Stoking requires a positive whole Gold amount.';
    const limits = flameStokeLimits(state, action.flameInstanceId);
    if (action.amount > limits.affordableAmount) return 'Not enough Gold to Stoke that Ember.';
    if (action.amount > limits.remainingCapacity) return 'A Flame cannot hold more than 100 invested Gold.';
    return null;
  }
  if (action.type === 'CHOOSE_FLAME' || action.type === 'CONTINUE_FLAME_SELECTION' || action.type === 'SKIP_FLAME_SELECTION') {
    if (state.phase !== 'flameSelection' || !state.flameSelection) return 'This action requires an open Flame Selection.';
    if (action.type === 'CHOOSE_FLAME') {
      if (state.flameSelection.acquired) return 'Only one new Flame may be acquired per selection.';
      const offer = state.flameSelection.offers.find(item => item.id === action.offerId);
      if (!offer) return 'Choose an available Flame.';
      if (hasOwnedFlame(state as GameState, offer.flame)) return 'That Flame type is already owned by this run.';
      const firstEmpty = state.flameSlots.findIndex(slot => slot === null);
      if (firstEmpty < 0) {
        if (action.replaceSlot === undefined) return 'Choose a Flame slot to replace.';
        if (action.replaceSlot < 0 || action.replaceSlot >= 5 || !state.flameSlots[action.replaceSlot])
          return 'Choose an occupied Flame slot to replace.';
      } else if (action.replaceSlot !== undefined) return 'An empty Flame slot is available.';
    } else if (action.type === 'CONTINUE_FLAME_SELECTION' && !state.flameSelection.acquired)
      return 'Choose a Flame or skip the Flame reward before continuing.';
    else if (action.type === 'SKIP_FLAME_SELECTION' && state.flameSelection.acquired)
      return 'The Flame reward has already been claimed.';
    return null;
  }
  if (action.type === 'CHOOSE_SPECIAL_OFFER' || action.type === 'CONFIRM_ITEM_REPLACEMENT'
    || action.type === 'CANCEL_ITEM_REPLACEMENT' || action.type === 'CONTINUE_SPECIAL_OFFER'
    || action.type === 'SKIP_SPECIAL_OFFER') {
    if (state.phase !== 'specialOffer' || !state.specialOffer) return 'This action requires an open Special Offer.';
    const selection = state.specialOffer;
    const scope = itemRewardScope(selection);
    const supplied = 'scope' in action ? action.scope : undefined;
    if (scope?.rewind !== supplied?.rewind || scope?.screenOrdinal !== supplied?.screenOrdinal || scope?.step !== supplied?.step)
      return 'This reward action is stale. Choose from the current screen.';
    if (action.type === 'CHOOSE_SPECIAL_OFFER' || action.type === 'CONFIRM_ITEM_REPLACEMENT') {
      if (selection.reward?.claimedOfferIds.includes(action.offerId)) return 'This Item has already been taken.';
      if (selection.reward && remainingItemSelections(selection) <= 0) return 'No Item selections remain.';
    }
    if (action.type === 'CHOOSE_SPECIAL_OFFER') {
      if (state.specialOffer.acquired) return 'Only one Special Offer may be chosen.';
      if (state.specialOffer.pendingItemOfferId != null) return 'Finish or cancel the pending item replacement first.';
      const offer = state.specialOffer.offers.find(candidate => candidate.id === action.offerId);
      if (!offer || (offer.type === 'item' && !isOrdinaryItemType(offer.itemType, state.rulesRevision ?? 1))) return 'Choose an available Special Offer.';
      if (offer.type === 'item' && !state.itemInventory.slots.some(slot => slot === null || slot.state === 'held'))
        return fullActiveInventoryReason(state);
    } else if (action.type === 'CONFIRM_ITEM_REPLACEMENT') {
      const offer = selection.offers.find(candidate => candidate.id === action.offerId);
      if (state.specialOffer.pendingItemOfferId !== action.offerId || offer?.type !== 'item' || !isOrdinaryItemType(offer.itemType, state.rulesRevision ?? 1))
        return 'That item offer is not awaiting replacement.';
      if (state.itemInventory.slots.some(slot => slot === null)) return 'An empty item slot is available.';
      const replaced = itemById(state as GameState, action.replacedItemId);
      if (!replaced) return 'The selected replacement item changed.';
      if (replaced.state !== 'held') return itemSellingEnabled(state) ? 'Active Items cannot be sold.' : 'Active items cannot be replaced.';
    } else if (action.type === 'CANCEL_ITEM_REPLACEMENT') {
      if (state.specialOffer.pendingItemOfferId == null) return 'No item replacement is pending.';
    } else if (action.type === 'CONTINUE_SPECIAL_OFFER' && !state.specialOffer.acquired)
      return 'Choose one Special Offer before continuing.';
    else if (action.type === 'SKIP_SPECIAL_OFFER') {
      if (state.specialOffer.acquired) return 'The Special Offer reward has already been claimed.';
      if (state.specialOffer.pendingItemOfferId != null) return 'Cancel the pending item replacement before skipping.';
    }
    return null;
  }
  if (state.phase !== 'shop' || !state.shop) return 'This action requires an open shop.';
  if (action.type === 'CONTINUE_BOSS_INTRO') {
    if (!state.shop.encounterIntro || state.shop.encounterIntro.acknowledged)
      return 'There is no pending Boss encounter introduction.';
    return null;
  }
  if (state.shop.encounterIntro && !state.shop.encounterIntro.acknowledged)
    return 'Continue through the Boss encounter introduction first.';
  if (action.type === 'SET_SHOP_STAGE') {
    if (action.stage === state.shop.stage) return 'That section of Camp is already open.';
    if (!availableShopStages(state).includes(action.stage)) return 'That Camp section is not available.';
    return null;
  }
  if (action.type === 'SHOP_BACK') {
    if ((state.shop.navigationHistory?.length ?? 1) <= 1) return 'There is no previous Camp page.';
    return null;
  }
  if (action.type === 'UNLOCK_SHOP_EXIT') {
    if (state.shop.exitUnlocked !== false) return 'Camp progression is already available.';
    return null;
  }
  if (state.shop.exitUnlocked === false
    && (action.type === 'NEXT_CHAPTER' || action.type === 'NEXT_ROUND' || action.type === 'RETRY_ROUND'))
    return 'Camp progression is available one second after entry.';
  if ((action.type === 'NEXT_CHAPTER' || action.type === 'NEXT_ROUND' || action.type === 'RETRY_ROUND')
    && !progressive(state) && state.shop.stage !== availableShopStages(state).at(-1))
    return `Visit ${availableShopStages(state).at(-1)?.toUpperCase()} before leaving Camp.`;
  if (action.type === 'RETRY_ROUND' && (!state.bust || state.lives <= 0))
    return 'Retry the Round from Camp after a Bust.';
  if (action.type === 'NEXT_CHAPTER') {
    if (state.bust || state.shop.kind !== 'post_boss' || !isBigBossRound(state.round))
      return 'Start the next Chapter from the final Camp of this Chapter.';
  }
  if (action.type === 'NEXT_ROUND' && state.shop.kind === 'post_boss' && !state.bust)
    return 'Use Next Chapter to leave the final Camp of this Chapter.';
  if (action.type === 'NEXT_ROUND' && state.bust) return 'Use Retry Round after preparing for the failed round.';
  if ((action.type === 'NEXT_ROUND' || action.type === 'NEXT_CHAPTER' || action.type === 'RETRY_ROUND')
    && 'diceInventory' in state && rosterDice(state).length === 0) return 'Equip at least one die before starting a Round.';
  if (action.type === 'BUY_DIE') {
    if (state.shop.stage !== 'shop') return 'Dice can only be purchased at Camp.';
    if (!('diceInventory' in state)) return 'The authoritative Dice inventory is required.';
    const offer = state.shop.offers.find(item => item.id === action.offerId);
    if (!offer || offer.purchased || !offer.dieType || !offer.rarity || offer.price === undefined)
      return 'Choose an available Dice offer.';
    if (!firstPurchaseSlot(state.diceInventory)) return 'Collection full.';
    const cost = dicePurchaseIsFree(state.shop) ? 0 : discountedDicePrice(state as GameState, offer.price);
    if (state.gold < cost) return 'Not enough Gold for this die.';
    return null;
  }
  if (action.type === 'MOVE_DIE') {
    if (state.shop.stage !== 'shop' && state.shop.stage !== 'forge'&&!collectionOnly(state)) return 'The collection can only be reorganized during Dice or Forge.';
    if (!('diceInventory' in state)) return 'The authoritative Dice inventory is required.';
    if (!slotExists(state.diceInventory, action.source) || !slotExists(state.diceInventory, action.destination))
      return 'Choose valid collection slots.';
    const sourceId = slotValue(state.diceInventory, action.source);
    const destinationId = slotValue(state.diceInventory, action.destination);
    const staged = state.shop.forgeSelection;
    if (state.shop.stage === 'forge' && staged && [staged.dieAId, staged.dieBId].some(id => id !== null
      && (id === sourceId || id === destinationId))) return 'Remove a staged Forge ingredient before moving that reserved slot.';
    if (sourceId !== action.expectedSourceDieId || destinationId !== action.expectedDestinationDieId)
      return 'The collection changed before that action could be completed.';
    if (sourceId === null || sourceId === undefined) return 'Choose a die to move.';
    if (action.source.area === action.destination.area && action.source.index === action.destination.index)
      return 'Choose a different destination slot.';
    const rosterAfter = [...state.diceInventory.roster];
    if (action.source.area === 'roster') rosterAfter[action.source.index] = destinationId ?? null;
    if (action.destination.area === 'roster') rosterAfter[action.destination.index] = sourceId;
    if (!rosterAfter.some(id => id !== null)) return 'At least one die must remain equipped.';
    const rosterSet = new Set(rosterAfter.filter((id): id is number => id !== null));
    if (Object.values(state.diceInventory.instances).some(die => isCollectibleCursed(die) && !rosterSet.has(die.id)))
      return 'A Cursed Die cannot be moved out of the Roster.';
    return null;
  }
  if (action.type === 'SET_FORGE_INGREDIENT' || action.type === 'CONFIRM_FORGE') {
    if (state.shop.stage !== 'forge' || !state.forgeUnlocked) return 'Forge actions require the Forge section.';
    if (!('diceInventory' in state)) return 'The authoritative Dice inventory is required.';
    const selection = state.shop.forgeSelection ?? { dieAId: null, dieBId: null };
    if (action.type === 'SET_FORGE_INGREDIENT') {
      if (action.dieId === null) return null;
      const die = collectibleDieById(state, action.dieId);
      if (!die) return 'Choose an owned die.';
      const other = action.socket === 'A' ? selection.dieBId : selection.dieAId;
      if (other === action.dieId) return 'Choose two different physical dice.';
      return null;
    }
    if (selection.dieAId === null || selection.dieBId === null) return 'Choose two Forge ingredient dice.';
    const dieA = collectibleDieById(state, selection.dieAId);
    const dieB = collectibleDieById(state, selection.dieBId);
    if (!dieA || !dieB || dieA.id === dieB.id) return 'Choose two eligible dice.';
    const incompatibility = forgeCompatibilityError(dieA, dieB);
    if (incompatibility) return incompatibility;
    if (action.type === 'CONFIRM_FORGE') {
      const preview = previewForge(dieA, dieB, state.rulesRevision ?? 1);
      const { cost: finalCost } = effectiveForgePrice(state, preview.cost);
      if (finalCost > BigInt(state.temper)) return `Not enough Temper; ${formatForgeValue(finalCost)} required.`;
      if (action.destination) {
        if (!slotExists(state.diceInventory, action.destination)) return 'Choose a valid Forge destination.';
        const occupant = slotValue(state.diceInventory, action.destination);
        if (occupant !== null && occupant !== dieA.id && occupant !== dieB.id)
          return 'Place the Forge result in an empty or ingredient slot.';
        if ((isCollectibleCursed(dieA) || isCollectibleCursed(dieB)) && action.destination.area !== 'roster')
          return 'A Cursed Forge result must remain in the Roster.';
      }
    }
    return null;
  }

  if (action.type === 'RESTORE_LIFE') {
    if (state.lives >= state.infernoRewards.upgrades.maxLives) return 'All lives are already restored.';
    if (state.gold < lifeRestoreCost(state.shop.lifeRestores)) return 'Not enough Gold to restore a Life.';
  }
  if (action.type === 'TRAIN_HAND') {
    if (state.shop.stage !== 'train') return 'Hands can only be trained during Train.';
    if (!availableHandIds(state).includes(action.hand)) return 'That Hand is not unlocked.';
    const quote = quoteTraining(state.shop.trainingSession ?? createTrainingSession(state.handLevels, false,
      state.infernoRewards.unlockedHands), state.handLevels, action.hand);
    if (quote.actualPrice === null) return 'This hand is too specialized to train safely.';
    if (state.gold < quote.actualPrice) return 'Not enough Gold to train this hand.';
  }
  if (action.type === 'REROLL_OFFERS') {
    if (state.shop.stage !== 'shop') return 'Dice offers can only be refreshed at Camp.';
    const free = (state.shop.freeOfferRerollsUsed ?? 0) < state.infernoRewards.upgrades.freeShopRerolls;
    if (!free && state.gold < offerRerollCost(state.shop.offerRerolls)) return 'Not enough Gold to refresh Dice offers.';
  }
  return null;
}

export function execute(state: GameState, run: (resolver: Resolver) => void, random?: RandomSource,
  options?: ResolverOptions, action: Action | null = null, stateIsOwned = false): Resolution {
  const eventStartSeq = state.nextHistorySeq;
  const next = stateIsOwned ? state : cloneGameState(state);
  assertDiceInventory(next.diceInventory, next.encounterDice);
  syncActiveDiceProjection(next);
  const rngBefore = next.rngState;
  const resolver = new Resolver(next, random, options);
  try {
    run(resolver);
    assertDiceInventory(next.diceInventory, next.encounterDice);
  }
  catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error(`[Roll Call engine] ${message}`);
    next.phase = 'error';
    next.stats.resolutionError = message;
    const record = { id: next.nextPlaybackEventId++, round: next.round, type: 'RESOLUTION_ERROR' as const, message };
    resolver.events.push({ ...record, board: boardSnapshot(next) });
    resolver.emitV2Error(message);
    appendCriticalDiagnostic(next.debugTrace, { round: next.round, attempt: next.roundAttemptNumber,
      actionId: next.nextActionId }, { kind: 'error', detail: message });
  }
  next.rngState = resolver.rngStateAfterResolution
    ?? (random instanceof SeededRng ? random.state : next.rngState);
  const opensRound = resolver.events.some(isRoundOpeningRoll);
  const events = action && usesImmediateMutationPresentation(action) && !opensRound
    ? resolver.events.filter(event => event.type === 'MAP_TRANSITION' || event.type === 'CHAPTER_STARTED')
    : resolver.events;
  appendDebugTrace(next.debugTrace, { round: next.round, attempt: next.roundAttemptNumber,
    actionId: next.nextActionId }, { kind: 'resolution', rngBefore, rngAfter: next.rngState,
    playbackEvents: events.length });
  const actionId = action ? next.nextActionId : null;
  const ledgerChunk = chunkForResolution(next, action, actionId, eventStartSeq);
  return { state: next, session: sessionForState(next), events, ledgerChunk };
}

const IMMEDIATE_MUTATION_ACTIONS = new Set<Action['type']>([
  'MERCHANT', 'BUY_DIE', 'MOVE_DIE', 'SET_FORGE_INGREDIENT', 'CONFIRM_FORGE', 'SELL_DIE', 'SELL_ITEM', 'RESOLVE_PELT',
  'TRAIN_HAND', 'STOKE_FLAME', 'REROLL_OFFERS', 'SET_SHOP_STAGE', 'SHOP_BACK',
  'RESTORE_LIFE', 'UNLOCK_SHOP_EXIT', 'ACK_CAMP',
  'CHOOSE_INFERNO_REWARD', 'PLACE_INFERNO_DIE', 'CANCEL_INFERNO_MAKE_ROOM',
  'CHOOSE_SPECIAL_OFFER', 'CONFIRM_ITEM_REPLACEMENT', 'CANCEL_ITEM_REPLACEMENT',
  'CONTINUE_SPECIAL_OFFER', 'SKIP_SPECIAL_OFFER',
  'CHOOSE_FLAME', 'CONTINUE_FLAME_SELECTION', 'SKIP_FLAME_SELECTION',
]);

/** Shop/reward mutations normally present only structural transitions. */
export function usesImmediateMutationPresentation(action: Action): boolean {
  return IMMEDIATE_MUTATION_ACTIONS.has(action.type);
}

function rejectedActionHasLegacyMigration(state: GameState, normalized: GameState): boolean {
  const comparable = structuredClone(normalized);
  if (state.shop && comparable.shop) {
    const allocatedVisit = !Object.hasOwn(state.shop, 'visitId');
    const allocatedStage = !Object.hasOwn(state.shop, 'stage');
    const allocatedNavigationHistory = !Object.hasOwn(state.shop, 'navigationHistory');
    if (allocatedVisit) delete comparable.shop.visitId;
    if (allocatedStage) delete comparable.shop.stage;
    if (allocatedNavigationHistory) delete comparable.shop.navigationHistory;
    // Hand-built current-state fixtures and pre-feature callers may omit only
    // the new Shop lifecycle fields. Those additions are not a reason for a
    // rejected action to return a different object.
    if (allocatedVisit && Object.hasOwn(state, 'nextShopVisitId'))
      comparable.nextShopVisitId = state.nextShopVisitId;
  }
  const exactJson = (value: unknown) => JSON.stringify(value, (_key, item) => typeof item === 'bigint' ? item.toString() : item);
  return exactJson(comparable) !== exactJson(state);
}

export interface NewRunOptions { battleStops?:Stop[]; rulesRevision?: Board['rulesRevision']; debugTraceMode?: DebugTraceMode; scenario?: ScenarioDefinition; runMode?: 'normal' | 'tutorial' }

export function createInitialState(seed: string, options?: NewRunOptions): GameState {
  const diceInventory = createDiceInventory();
  const revision = options?.rulesRevision ?? options?.scenario?.rulesRevision ?? CURRENT_RULES_REVISION;
  if (revision >= 19) snapshotRuleset(revision);
  const state: GameState = {
    ...(revision === 1 ? {} : { rulesRevision: revision }), ...(revision>=25&&{campLevel:0}),
    phase: 'round', runMode: options?.runMode ?? 'normal', scenario: null,
    seed, rngState: hashSeed(seed), round: 1, target: BigInt(CONFIG.baseTarget),
    npcProgression: initialProgression(),
    score: 0n, gold: CONFIG.startingGold, temper: 0, forgeUnlocked: false,
    roundTemper: { overkill: 0, boardRefresh: 0, miniBoss: 0, boss: 0, hotIron: 0 },
    lives: CONFIG.maxLives, engulfmentLevel: 0, infernoMultiplier: 1n, nextShopVisitId: 1,
    nextFlameInstanceId: 1, roundAttemptNumber: 1,
    randomState: { ruleset: RUN_RANDOM_RULESET, roundOrdinals: {} },
    hexer: initialHexerState(), itemInventory: initialItemInventory(), itemDiscovery: initialItemDiscovery(),
    bossSchedule: {}, chapterPlans: {}, presentedChapters: [], chapterLifecycle: {}, boss: null, bossSilenced: false, currentNodeId: '',
    bust: null, bustPresentationDice: null,
    diceInventory, encounterDice: [], dice: [], dieRoundState: resetDieRoundState(Object.values(diceInventory.instances)), flameSlots: emptyFlameSlots(),
    chargeAttribution: {}, chargeEvents: [], infernoProgress: { evaluationIndex: 0, previousReadiness: null, recentMessageIds: [], recentAction: 'none', declinedAtEvidenceRoundId: null },
    infernoEvaluation: null, infernoEvaluationSuspendedUntilNewFlame: false,
    infernoDealCooldownRounds: 0, infernoMeter: initialInfernoMeterPresentation(), chargeXMult: 1, maxCharge: 1,
    chargeArmed: false, decisionId: 0, sixPackXMult: 1, sixPackLeftHandsPlayed: 0, minigunLeftStreak: 0,
    roundPlayCount: 0, roundStartLives: CONFIG.maxLives, roundStartRosterSize: CONFIG.diceCount, precedingShopDiePurchase: false,
    interactiveFlames: { burnItDownUses: 0, greaseTheEngineGoldSpentThisRound: 0,
      hotPotatoDieId: null, hotPotatoStreak: 0, dareDevilCount: 0,
      briberyGoldSpentThisRound: 0, briberyPendingGold: 0 },
    scoreWagers: { nextPackageId: 1, packages: [], pendingDoubleOrNothing: null,
      doubleOrNothing: null, allInArmed: false, allInUsedThisRound: false },
    hotStreakGoal: null, hotStreakCharges: 0, handFamilyFlameStages: {}, progressiveFlames: { topDown: 0, countDown: 0 }, lifetimeNormalShopGoldSpent: 0, consumed: [], scorecardCycleConsumed: [], shop: null,
    fetchTarget: null,
    handLevels: initialHandLevels(), handPlayCounts: initialHandPlayCounts(), targetPracticeHand: null,
    scoreByHand: {}, effectScore: 0n, lastRoundPayout: null, roundSummary: null, flameSelection: null, specialOffer: null,
    manualRerollsRemaining: CONFIG.manualRerollsPerRound, manualRerollsUsedThisRound: 0, specialOfferEffects: initialSpecialOfferEffects(),
    infernoRewards: {...initialInfernoRewardState(revision), ...(revision>=19 && {competitivePowers:true})},
    nextOfferId: 0, nextPlaybackEventId: 0, nextActionId: 0, nextHistorySeq: 0,
    stats: createStats(seed), actionJournal: [], history: [], historyV2: [], historyV2TimelineId: 0,
    historyV2Coverage: { complete: true, firstRound: 1, firstActionId: 0, firstSeq: 0 },
    specialOfferRepetition: initialSpecialOfferRepetitionState(),
    debugTrace: createDebugTrace(options?.debugTraceMode),
    roundCheckpoint: null, badDreamCheckpoint: null,
  };
  if (options?.scenario) applyScenarioStart(state, options.scenario);
  return state;
}

export function newRun(seed: string, random?: RandomSource, options?: NewRunOptions): Resolution {
  const state = createInitialState(seed, options);
  attachLedger(state, createRunLedger(seed));
  if(options?.battleStops)state.routing={stops:structuredClone(options.battleStops)}
  return execute(state, resolver => {
    resolver.emitRunStarted();
    if ((state.rulesRevision ?? 1) >= 18) resolver.startChapterRound();
    else if (!openingStop(resolver)) resolver.startRound();
  }, random);
}

/** Subset shared by the ordinary run adapter and explicit encounter participants. */
export function applyBoardCommand(resolver: Resolver, action: Action): boolean {
  const next = resolver.state;
  switch (action.type) {
    case 'UNLOCK_WARDEN_DIE': resolver.unlockWardenDie(action.dieId); break;
    case 'ACCEPT_DOUBLE_OR_NOTHING': resolver.acceptDoubleOrNothing(); break;
    case 'DECLINE_DOUBLE_OR_NOTHING': resolver.declineDoubleOrNothing(action.reason); break;
    case 'TOGGLE_ALL_IN': resolver.toggleAllIn(); break;
    case 'PLAY': resolver.play(action.hand, action.dieIds, 'manual', action.decisionMs ?? null,
      action.qualificationClaims?.map(claim => {
        const die = collectibleDieById(next, claim.dieId)!;
        return { ...claim, effectInstanceId: claim.effectInstanceId ?? requireEffect(die, claim.effect).id,
          resource: 'invocation' as const, amount: 1 };
      }) ?? []); break;
    case 'MANUAL_REROLL': resolver.manualReroll(action.dieIds, action.magicChoices); break;
    case 'ACTIVATE_BURN_IT_DOWN': resolver.burnItDown(); break;
    case 'ACTIVATE_GREASE_THE_ENGINE': resolver.greaseTheEngine(); break;
    case 'ACTIVATE_BRIBERY': resolver.investBriberyGold(); break;
    case 'ACTIVATE_LIGHTNING_STRIKE': resolver.lightningStrike(action.predictions, action.magicChoices); break;
    case 'ACTIVATE_DARE_DEVIL': resolver.dareDevil(); break;
    case 'ACTIVATE_ITEM': resolver.activateItem(action.itemId, action.target); break;
    case 'INVOKE_CHAMELEON': resolver.invokeChameleon(action.dieId); break;
    case 'DEPLOY_TANK': resolver.deployTank(action.dieId); break;
    case 'ARM_MAGIC': resolver.armMagic(action.dieId, action.face); break;
    case 'DISARM_MAGIC': {
      const die = collectibleDieById(next, action.dieId)!;
      effectRuntime(next.dieRoundState[action.dieId], requireEffect(die, 'magic'))!.magicArmedFace = null;
      break;
    }
    case 'FEED_FURNACE': resolver.feedFurnace(action.dieId, action.amount); break;
    case 'SET_DIE_EFFECT_NUMBER': {
      const die = collectibleDieById(next, action.dieId)!;
      const effect = requireEffect(die, action.effect);
      if (action.effect === 'weighted') effect.persistent.weightedFace = action.number;
      else effect.persistent.jumpingBeanNumber = action.number;
      const runtime = effectRuntime(next.dieRoundState[action.dieId], effect);
      if (runtime) {
        if (action.effect === 'weighted') runtime.weightedFace = action.number;
        else runtime.jumpingBeanNumber = action.number;
      }
      resolver.emit({ type: 'SPECIAL_DIE_EFFECT', dieIds: [die.id], dieType: effect.type,
        effectInstanceId: effect.id, dieLevel: effect.level, face: action.number, effectCause: 'configuration',
        message: `${rosterDieLabel(next, die.id)} ${SPECIAL_DICE[action.effect].name} Number set to ${action.number}` });
      break;
    }
    case 'TOGGLE_CHARGE':
      next.chargeArmed = !next.chargeArmed;
      if (next.chargeArmed) next.stats.chargeArmed++;
      resolver.emit({ type: 'CHARGE_ARMED', xMult: next.chargeXMult,
        message: `Charge ${next.chargeArmed ? `armed at ×${resolver.format(next.chargeXMult)}` : 'disarmed'}` });
      break;
    default: return false;
  }
  return true;
}

export function finishPlayerAction(resolver: Resolver): void {
  const next = resolver.state;
  resolver.settleDecree();
  if (next.prey || next.quests?.contracts.at(-1)?.hunt) resolver.collectPeltIfSpaceOpened();
  if (next.prey) trackPrey(next, false);
  if (next.quests) resolver.refreshQuestProgress();
}

export function dispatch(state: GameState, action: Action, random?: RandomSource, options?: ResolverOptions): Resolution {
  const normalized = normalizeGameState(state);
  const error = (normalized.rulesRevision ?? 1) >= 19 && (action.type==='NEXT_ROUND'||action.type==='RETRY_ROUND')
    && !roadside(normalized) && trialAt(normalized,normalized.round+Number(!normalized.bust))
    ? 'Enter the scheduled Guardian battle.' : validateAction(normalized, action);
  if (error) {
    const rejected = rejectedActionHasLegacyMigration(state, normalized) ? normalized : state;
    return { state: rejected, session: sessionForState(rejected), events: [],
      ledgerChunk: chunkForResolution(rejected, null, null, rejected.nextHistorySeq), error };
  }
  const result = execute(normalized, resolver => {
    const next = resolver.state;
    if (action.adoptItemOffers && (next.rulesRevision ?? 1) < 3) next.adoptedItemOffers = true;
    next.actionJournal.push(structuredClone(action));
    next.nextActionId++;
    if(action.type==='POLICE'){policeDecision(resolver,action);return}
    if(action.type==='RETURN_FROM_BATTLE'){resumeParent(resolver);return}
    if((action.type==='NEXT_ROUND'||action.type==='NEXT_CHAPTER') && interrupt(resolver))return
    if((action.type==='NEXT_ROUND'||action.type==='RETRY_ROUND')&&mapStop(resolver))return
    if (!applyBoardCommand(resolver, action)) switch (action.type) {
      case 'MERCHANT': resolver.resolveMerchant(action.decision); break;
      case 'BUY_VAULT_REROLL': resolver.buyVaultReroll(); break;
      case 'RESOLVE_PELT': resolver.resolvePelt(action); break;
      case 'SELL_ITEM': resolver.sellHeldItem(action.itemId); break;
      case 'ACK_LESSON': case 'SHOW_QUEST_OFFER': case 'ACCEPT_QUEST': case 'DECLINE_QUEST': case 'SETTLE_QUEST': case 'REFUSE_QUEST':
      case 'SELECT_SPECIMEN': case 'CANCEL_QUEST_DECISION': case 'REVIEW_HANDOVER': case 'REVIEW_REFUSAL':
        resolver.questDecision(action); break;
      case 'RETREAT': resolver.retreat(); break;

      case 'BUY_DIE': {
        const offer = next.shop!.offers.find(item => item.id === action.offerId)!;
        const freePurchase = dicePurchaseIsFree(next.shop!);
        const cost = freePurchase ? 0 : discountedDicePrice(next, offer.price!);
        if (cost) resolver.spendGold(cost, `Bought ${SPECIAL_DICE[offer.dieType!].name}: −${formatPlayerNumber(cost)} Gold`, 'dicePurchase');
        next.shop!.freeDicePurchaseAvailable = false;
        const { die, slot } = purchaseDie(next.diceInventory, offer.dieType!);
        next.shop!.diePurchased = true;
        if(!progressive(next))next.forgeUnlocked ||= forgeRevealEligible(next.diceInventory, next.temper);
        offer.purchased = true;
        syncActiveDiceProjection(next);
        resolver.emitV2({ kind: 'shop_transaction', transaction: { type: 'dice_purchased',
          shopVisitId: next.shop!.visitId!, offerId: offer.id, dieId: die.id, dieType: offer.dieType, level: 1,
          rarity: offer.rarity!, listedPrice: offer.price!, pricePaid: cost, destination: slot } });
        if (!freePurchase) resolver.recordDiscountCardPurchase(offer.price!, cost);
        break;
      }
      case 'MOVE_DIE': {
        const sourceId = slotValue(next.diceInventory, action.source)!;
        const destinationId = slotValue(next.diceInventory, action.destination) ?? null;
        setSlotValue(next.diceInventory, action.source, destinationId);
        setSlotValue(next.diceInventory, action.destination, sourceId);
        syncActiveDiceProjection(next);
        resolver.revalidateFetchTarget('roster_changed');
        resolver.emitV2({ kind: 'shop_transaction', transaction: { type: 'dice_moved', source: action.source,
          destination: action.destination, sourceDieId: sourceId, destinationDieId: destinationId } });
        break;
      }
      case 'SET_FORGE_INGREDIENT':
        next.shop!.forgeSelection ??= { dieAId: null, dieBId: null };
        if (action.socket === 'A') next.shop!.forgeSelection.dieAId = action.dieId;
        else next.shop!.forgeSelection.dieBId = action.dieId;
        break;
      case 'CONFIRM_FORGE': {
        const selection = next.shop!.forgeSelection!;
        const ingredientA = collectibleDieById(next, selection.dieAId!)!;
        const ingredientB = collectibleDieById(next, selection.dieBId!)!;
        const ingredients = [ingredientA, ingredientB].sort((a, b) => a.id - b.id) as [typeof ingredientA, typeof ingredientB];
        const preview = previewForge(ingredientA, ingredientB, next.rulesRevision ?? 1);
        const { hammerActive, cost: price } = effectiveForgePrice(next, preview.cost);
        const cost = Number(price);
        const evidenceRounds = evaluateEngulfmentOffering(next, ownedEngulfmentAssets(next)).evidenceRounds;
        const interestA = infernoDieInterest(next, ingredientA, evidenceRounds);
        const interestB = infernoDieInterest(next, ingredientB, evidenceRounds);
        const parent = [interestA, interestB].sort((left, right) => right.interest - left.interest
          || right.intrinsicPower - left.intrinsicPower || left.dieId - right.dieId)[0].dieId === ingredientA.id
          ? ingredientA : ingredientB;
        if (cost) resolver.spendTemper(cost, preview.kind);
        const resultId = next.diceInventory.nextDieId++;
        const result = structuredClone(preview.result);
        result.id = resultId;
        result.effects = preview.effects.map(effect => ({ ...effect,
          id: effectInstanceId(resultId, effect.type) }));
        reconcileDieRankPool(result);
        result.lineage = [...(parent.lineage?.length ? parent.lineage : [parent.id]), resultId];
        for (const ingredient of ingredients) {
          const rosterIndex = next.diceInventory.roster.indexOf(ingredient.id);
          const slot = rosterIndex >= 0 ? { area: 'roster' as const, index: rosterIndex }
            : { area: 'storage' as const, index: next.diceInventory.storage.indexOf(ingredient.id) };
          setSlotValue(next.diceInventory, slot, null);
          delete next.diceInventory.instances[ingredient.id];
          delete next.dieRoundState[ingredient.id];
        }
        const destinationSlot = action.destination ?? firstPurchaseSlot(next.diceInventory);
        if (!destinationSlot) throw new Error('Forge result has no collection destination.');
        next.diceInventory.instances[result.id] = result;
        const assigned=currentQuest(next);
        if(assigned?.stage==='active'&&assigned.curse&&ingredients.some(d=>d.id===assigned.curse!.dieId))
          assigned.curse.dieId=result.id;
        setSlotValue(next.diceInventory, destinationSlot, result.id);
        next.stats[preview.kind === 'fusion' ? 'fusions' : 'forges']++;
        next.stats.highestEffectCount = Math.max(next.stats.highestEffectCount, result.effects.length);
        const rating = dieForgeRating(result);
        if (rating > BigInt(next.stats.highestForgeRating)) next.stats.highestForgeRating = rating.toString();
        selection.dieAId = null; selection.dieBId = null;
        syncActiveDiceProjection(next);
        resolver.revalidateFetchTarget('forge_consumed');
        resolver.emit({ type: 'DICE_FORGED', dieIds: [ingredientA.id, ingredientB.id, result.id], amount: cost,
          message: `Forge completed for ${formatForgeValue(BigInt(cost))} Temper` });
        if (hammerActive) resolver.resolveAndresHammer(Number(preview.cost));
        resolver.emitV2({ kind: 'shop_transaction', transaction: { type: 'dice_fused',
          ingredientIds: [ingredients[0].id, ingredients[1].id], resultId: result.id,
          destination: destinationSlot, effects: structuredClone(result.effects),
          temperCost: String(cost), forgeRating: rating.toString(), operation: preview.kind,
          normalCost: preview.normalCost.toString(), combinedHollowLevel: preview.combinedHollowLevel,
          discountDivisor: (1n << BigInt(preview.combinedHollowLevel)).toString(),
          rounding: { mode: 'ceiling', numerator: preview.normalCost.toString(),
            denominator: (1n << BigInt(preview.combinedHollowLevel)).toString(),
            roundedCost: preview.cost.toString(),
            adjustmentNumerator: (preview.cost * (1n << BigInt(preview.combinedHollowLevel))
              - preview.normalCost).toString() } } });
        break;
      }
      case 'SELL_DIE': {
        const die = collectibleDieById(next, action.expectedDieId)!;
        const deliveryFails = saleFailsDelivery(next.diceInventory, die.id, currentQuest(next));
        const room = currentQuest(next)?.delivery ?? currentQuest(next)?.cartel;
        if (room?.room) room.epoch = next.nextActionId;
        const sale = dieSellBreakdown(die, next.rulesRevision ?? 1);
        const valuation = dieValuationBreakdown(die, next.rulesRevision ?? 1);
        setSlotValue(next.diceInventory, action.slot, null);
        delete next.diceInventory.instances[die.id];
        delete next.dieRoundState[die.id];
        syncActiveDiceProjection(next);
        if (deliveryFails) resolver.failCaravanDelivery('Sold required Cargo.');
        resolver.revalidateFetchTarget('die_removed');
        const label = die.effects.length ? die.effects.map(effect => `${SPECIAL_DICE[effect.type].name}${effect.level > 1 ? ` ${formatEffectLevel(effect.level)}` : ''}`).join(' + ') : 'Normal';
        if (sale.total > 0) resolver.addGold(sale.total, `Sold ${label}: +${sale.total} Gold`, 'diceSale', die.id);
        else if (sale.total < 0) resolver.spendGold(-sale.total, `Removed ${label}: −${-sale.total} Gold`, 'diceRemoval');
        else resolver.emit({ type: 'GOLD_SPENT', amount: 0, goldSpendSource: 'diceRemoval',
          message: `Removed ${label} for free` });
        next.stats.mostValuableDieSold = Math.max(next.stats.mostValuableDieSold, sale.total);
        resolver.emitV2({ kind: 'shop_transaction', transaction: { type: 'dice_sold', dieId: die.id,
          effects: structuredClone(die.effects), source: action.slot, componentSalvage: sale.componentSalvage,
          complexityPremium: sale.complexityPremium,
          ...(sale.blackMarketAppreciation && {blackMarketAppreciation: sale.blackMarketAppreciation}),
          vintageAppreciation: sale.vintageAppreciation, cursedLiability: valuation.cursedLiability,
          proceeds: sale.total } });
        break;
      }
      case 'CHOOSE_FLAME': {
        const offer = next.flameSelection!.offers.find(item => item.id === action.offerId)!;
        const emptySlot = next.flameSlots.findIndex(item => item === null);
        const slot = (emptySlot >= 0 ? emptySlot : action.replaceSlot!) as FlameSlotIndex;
        const replaced = next.flameSlots[slot] ? structuredClone(next.flameSlots[slot]!) : null;
        const flame = createFlameInstance(next, offer.flame);
        next.flameSlots[slot] = flame;
        const instanceId = flame.instanceId;
        if (next.infernoEvaluationSuspendedUntilNewFlame) {
          next.infernoEvaluationSuspendedUntilNewFlame = false;
          resolver.emitV2({ kind: 'inferno_suspension_changed', suspended: false,
            reason: 'new_flame_acquired', flame: offer.flame, instanceId });
        }
        next.infernoProgress.recentAction = 'flame_acquired';
        if (replaced?.type === 'fetch') next.fetchTarget = null;
        if (offer.flame === 'fetch') resolver.setFetchTarget(null);
        normalizeHandFamilyFlameRuntime(next);
        recalculateMaxCharge(next);
        next.flameSelection!.acquired = true;
        next.stats.flameAcquisitions.push({ round: next.round, slot, instanceId, flame: offer.flame,
          replaced: replaced ? { instanceId: replaced.instanceId, flame: replaced.type,
            stage: replaced.stage, investedGold: replaced.investedGold } : null });
        resolver.emit({ type: replaced ? 'FLAME_REPLACED' : 'FLAME_ACQUIRED', flame: offer.flame, rarity: FLAMES[offer.flame].rarity,
          message: replaced ? `Flame slot ${slot + 1} replaced ${FLAMES[replaced.type].name} with ${FLAMES[offer.flame].name}; prior investment was lost`
            : `Flame slot ${slot + 1} acquired ${FLAMES[offer.flame].name} as a 0-Gold Ember` });
        resolver.recordUltimateTargets('acquired', offer.flame === 'ultimate');
        resolver.recordBenchWarmerTarget('acquired', offer.flame === 'benchWarmer');
        resolver.finishFlameGift(instanceId);
        break;
      }
      case 'STOKE_FLAME': {
        const flame = flameInstances(next).find(item => item.instanceId === action.flameInstanceId)!;
        const id = flame.type;
        const slot = next.flameSlots.findIndex(item => item?.instanceId === flame.instanceId) as FlameSlotIndex;
        const source = next.infernoVisit ? 'flame_selection' as const : 'shop' as const;
        const from = flame.investedGold;
        resolver.spendGold(action.amount, `Stoked ${FLAMES[id].name}: −${formatPlayerNumber(action.amount)} Gold (${next.infernoVisit ? 'Campfire Gift' : 'Camp'})`, 'flameInvestment');
        flame.investedGold += action.amount;
        next.infernoProgress.recentAction = 'flame_invested';
        recalculateMaxCharge(next);
        next.stats.flameStokes.push({ round: next.round, slot, instanceId: flame.instanceId, flame: id, amount: action.amount,
          from, total: flame.investedGold, source });
        next.stats.totalFlameInvestment += action.amount;
        resolver.emit({ type: 'FLAME_INVESTED', flame: id, amount: action.amount,
          message: `Stoked ${FLAMES[id].name}: ${formatPlayerNumber(from)} → ${formatPlayerNumber(flame.investedGold)} / 100 · ${flameEffectText(id, flame.investedGold, next)}` });
        if (flame.investedGold === 100) {
          flame.stage = 'bonfire';
          next.infernoProgress.recentAction = 'bonfire_created';
          recalculateMaxCharge(next);
          resolver.emit({ type: 'BONFIRE_CREATED', flame: id,
            message: `${FLAMES[id].name} became a Bonfire in Flame slot ${slot + 1} · +10 Temper` });
          resolver.addTemper(10, 'bonfire', 'BONFIRE CREATED');
        }
        if (next.infernoVisit&&!firstGift(next)) next.infernoVisit.stage = 'closing';
        break;
      }
      case 'ADVANCE_INFERNO_VISIT': resolver.advanceChapterInferno(); break;
      case 'CONTINUE_ROUND_SUMMARY': resolver.continueRoundSummary(); break;
      case 'CONTINUE_INFERNO_METER': resolver.continueInfernoMeter(); break;
      case 'CONTINUE_INFERNO_EVALUATION': resolver.continueInfernoEvaluation(); break;
      case 'START_HEXER_PRESENTATION': resolver.startHexerPresentation(); break;
      case 'CONTINUE_HEXER_ENCOUNTER': resolver.continueHexerEncounter(); break;
      case 'CONTINUE_SCENARIO_RUN': resolver.continueScenarioRun(); break;
      case 'ENGULF_NOW': resolver.engulfNow(); break;
      case 'NOT_YET': resolver.deferEngulfment(); break;
      case 'CHOOSE_INFERNO_REWARD': resolver.chooseInfernoReward(action.offerId); break;
      case 'PLACE_INFERNO_DIE': resolver.placeInfernoRewardDie(action.destination, action.expectedDieId); break;
      case 'CANCEL_INFERNO_MAKE_ROOM': resolver.cancelInfernoMakeRoom(); break;
      case 'CONTINUE_FLAME_SELECTION': resolver.finishFlameGift(); break;
      case 'SKIP_FLAME_SELECTION':
        resolver.emit({ type: 'FLAME_SKIPPED', message: `Skipped Flame acquisition for round ${formatPlayerNumber(next.round)}` });
        resolver.finishFlameGift();
        break;
      case 'CHOOSE_SPECIAL_OFFER':
        resolver.chooseSpecialOffer(action.offerId);
        break;
      case 'CONFIRM_ITEM_REPLACEMENT':
        resolver.confirmItemReplacement(action.offerId, action.replacedItemId);
        break;
      case 'CANCEL_ITEM_REPLACEMENT':
        resolver.cancelItemReplacement();
        break;
      case 'CONTINUE_SPECIAL_OFFER': resolver.continueSpecialOffer(); break;
      case 'SKIP_SPECIAL_OFFER': resolver.skipSpecialOffer(); break;
      case 'REROLL_OFFERS': {
        const free = (next.shop!.freeOfferRerollsUsed ?? 0) < next.infernoRewards.upgrades.freeShopRerolls;
        const cost = free ? 0 : offerRerollCost(next.shop!.offerRerolls);
        const oldOfferIds = next.shop!.offers.map(offer => offer.id);
        if (cost) { resolver.spendGold(cost, 'Paid for Dice offer refresh', 'diceOfferReroll'); next.shop!.offerRerolls++; }
        else next.shop!.freeOfferRerollsUsed = (next.shop!.freeOfferRerollsUsed ?? 0) + 1;
        next.stats.diceOfferRerolls++;
        resolver.freshOffers('reroll');
        resolver.emitV2({ kind: 'shop_transaction', transaction: { type: 'dice_offers_rerolled', cost,
          oldOfferIds, newOfferIds: next.shop!.offers.map(offer => offer.id), rerollCount: next.shop!.offerRerolls } });
        resolver.emit({ type: 'OFFERS_REFRESHED', message: 'Three fresh Dice offers' });
        break;
      }
      case 'SET_SHOP_STAGE': {
        const from = next.shop!.stage ?? 'shop';
        if (from === 'forge' && action.stage !== 'forge')
          next.shop!.forgeSelection = { dieAId: null, dieBId: null };
        next.shop!.stage = action.stage;
        next.shop!.navigationHistory ??= from === 'shop' ? ['shop'] : ['shop', from];
        if (next.shop!.navigationHistory.at(-1) !== action.stage) next.shop!.navigationHistory.push(action.stage);
        resolver.emitV2({ kind: 'shop_stage_changed', shopVisitId: next.shop!.visitId!, from, to: action.stage });
        break;
      }
      case 'SHOP_BACK': {
        const history = next.shop!.navigationHistory!;
        const from = next.shop!.stage ?? history.at(-1)!;
        if (from === 'forge') next.shop!.forgeSelection = { dieAId: null, dieBId: null };
        history.pop();
        const to = history.at(-1) ?? 'shop';
        next.shop!.stage = to;
        resolver.emitV2({ kind: 'shop_stage_changed', shopVisitId: next.shop!.visitId!, from, to });
        break;
      }
      case 'CONTINUE_BOSS_INTRO': next.shop!.encounterIntro!.acknowledged = true; break;
      case 'ACK_CAMP': delete next.shop!.arrival;break;
      case 'UNLOCK_SHOP_EXIT': next.shop!.exitUnlocked = true; break;
      case 'TRAIN_HAND': {
        const session = next.shop!.trainingSession ??= createTrainingSession(next.handLevels, false,
          next.infernoRewards.unlockedHands);
        const fromLevel = next.handLevels[action.hand];
        const toLevel = fromLevel + 1;
        const quote = quoteTraining(session, next.handLevels, action.hand);
        const cost = quote.actualPrice!;
        if (cost) resolver.spendGold(cost, `Trained ${HANDS[action.hand].name} to level ${formatPlayerNumber(toLevel)}: −${formatPlayerNumber(cost)} gold`, 'handTraining');
        session.freeTrainingAvailable = false;
        next.handLevels[action.hand] = toLevel;
        session.purchasesByHand[action.hand] = quote.purchaseCount + 1;
        next.stats.trainingPurchases.push({ round: next.round, hand: action.hand, fromLevel, toLevel, cost,
          shopVisitId: next.shop!.visitId, family: quote.family, frozenBaseline: quote.frozenBaseline,
          relativeTier: quote.relativeTier, normalPrice: quote.normalPrice,
          waivedByOnTheHouse: quote.waivedByOnTheHouse, purchaseCount: quote.purchaseCount + 1 });
        next.stats.trainingPurchasesTotal++;
        next.stats.trainingGoldSpent += cost;
        resolver.emit({ type: 'TRAINING_PURCHASED', hand: action.hand, goldSpendSource: 'handTraining', amount: cost,
          message: `${HANDS[action.hand].name} trained to level ${formatPlayerNumber(toLevel)}` });
        resolver.recordUltimateTargets('training');
        resolver.recordBenchWarmerTarget('training');
        break;
      }
      case 'RESTORE_LIFE': {
        const purchaseNumber = next.stats.lifeRestores.length + 1;
        const cost = lifeRestoreCost(next.shop!.lifeRestores);
        const goldBefore = next.gold;
        const livesBefore = next.lives;
        const lifetimeSpendBefore = next.lifetimeNormalShopGoldSpent;
        resolver.spendGold(cost, `Restored life #${formatPlayerNumber(purchaseNumber)}: −${formatPlayerNumber(cost)} Gold`, 'lifeRestore');
        next.lives++;
        next.shop!.lifeRestores++;
        next.stats.lifeRestores.push({ round: next.round, purchaseNumber, cost, goldBefore, goldAfter: next.gold,
          livesBefore, livesAfter: next.lives, lifetimeSpendBefore, lifetimeSpendAfter: next.lifetimeNormalShopGoldSpent });
        resolver.emit({ type: 'LIFE_RESTORED', amount: cost,
          message: `Restore #${formatPlayerNumber(purchaseNumber)}: ${formatPlayerNumber(cost)} Gold · lives ${formatPlayerNumber(livesBefore)} → ${formatPlayerNumber(next.lives)} · lifetime Camp spend +${formatPlayerNumber(cost)}` });
        break;
      }
      case 'RETRY_ROUND':
        resolver.emitV2({ kind: 'shop_visit_completed', shopVisitId: next.shop!.visitId!,
          stage: next.shop!.stage as Exclude<NonNullable<Shop['stage']>, 'shop'>, progression: 'retry_round' });
        resolver.startRound(true); break;
      case 'NEXT_CHAPTER':
        resolver.emitV2({ kind: 'shop_visit_completed', shopVisitId: next.shop!.visitId!,
          stage: next.shop!.stage as Exclude<NonNullable<Shop['stage']>, 'shop'>, progression: 'next_chapter' });
        if (awaitsChapterInferno(next))
          resolver.startChapterInferno();
        else {
          next.round++;
          next.roundAttemptNumber = 1;
          if ((next.rulesRevision??1)>=27 && next.shop?.road) resolver.startRound();
          else resolver.startChapterRound();
        }
        break;
      case 'NEXT_ROUND':
        resolver.emitV2({ kind: 'shop_visit_completed', shopVisitId: next.shop!.visitId!,
          stage: next.shop!.stage as Exclude<NonNullable<Shop['stage']>, 'shop'>, progression: 'next_round' });
        next.round++; next.roundAttemptNumber = 1;
        if(((next.rulesRevision??1)>=28 && !next.shop?.road && next.round%6<=3 && next.round%6>1) || (next.rulesRevision===27 && next.round%6===2 && !next.shop?.road && next.chapterPlans[Math.ceil(next.round/6)]?.displacedOpening))
          resolver.startChapterRound(true);
        else resolver.startRound();
        break;
    }
    finishPlayerAction(resolver);
    parkInteraction(next);
  }, random, options, action, true);
  const failedHuntTransaction = result.state.phase === 'error' && !!currentQuest(state)?.hunt
    && (action.type === 'SETTLE_QUEST' || result.state.prey?.captured && !state.prey?.captured);
  const chapterRewind = action.type === 'ACTIVATE_ITEM' && (state.rulesRevision ?? 1) >= 18
    && state.itemInventory.slots.some(item=>item?.type==='timeMachine' && item.id===action.itemId);
  if (result.state.phase === 'error' && itemSellingEnabled(state)
    && (chapterRewind || action.type==='POLICE' || currentQuest(state)?.cartel || currentQuest(state)?.lesson || state.infernoVisit || failedHuntTransaction || action.type === 'MERCHANT' || action.type === 'SELL_ITEM' || action.type === 'RESOLVE_PELT' || action.type === 'CONFIRM_ITEM_REPLACEMENT')) {
    return { state, session: sessionForState(state), events: [],
      ledgerChunk: chunkForResolution(state, null, null, state.nextHistorySeq),
      error: result.state.stats.resolutionError ?? 'The transaction could not be completed.' };
  }
  return result;
}
