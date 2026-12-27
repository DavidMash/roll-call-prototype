import { firewoodHistory } from './firewoodHistory';
import { chapterNumberForRound, chapterRoundForRound } from './chapters';
import { classifyRunHistoryV2Timelines } from './runHistoryV2Timeline';
import { infernoMultiplier } from './scoring';
import { ownedDice } from './inventory';
import { availableHandIds } from './hands';
import type {
  DiceRarity, DieEffectInstance, Flame, FlameInstance, GoldBySource, GoldSource, GoldSpendSource, HandId, HexerCurseType,
  InfernoPermanentUpgrades, InfernoRewardCategory, InfernoRewardOfferId, InfernoRewardRarity,
  ItemRarity, ItemType, Rarity, SpecialDieType, SpecialOfferIdentity, SpecialOfferType,
  TemperSource, TemperSpendSource, GameState,
} from './types';
import type { RunHistoryV2Coverage, RunHistoryV2Event } from './runHistoryV2';
import { exactRatioNumber, scoreMax, type ExactScore } from './scoreMath';
import { CHARGE_FLAME_IDS } from './flames';
import { isSpecialDieType } from './specialDice';
import { ITEMS } from './items';

type Counts<Key extends string> = Partial<Record<Key, number>>;
type ScoreCounts<Key extends string> = Partial<Record<Key, ExactScore>>;
type LargestHand = null | { round: number; attempt: number; hand: HandId; score: ExactScore; timelineId: number; abandoned: boolean };

export interface OfferImpressions {
  total: number;
  byRarity: Counts<DiceRarity>;
  bySource: Record<string, number>;
}

export interface LargestHandShareSummary {
  samples: number;
  median: number | null;
  p90: number | null;
  maximum: number | null;
  over50Percent: number;
  over80Percent: number;
}

export interface FlameBalanceMetric {
  activations: number;
  roundsOwned: number;
  activeRounds: number;
  totalFactorApplications: number;
  averageActivationsPerActiveRound: number;
  maximumActivationsInOneRound: number;
  averageAppliedFactor: number | null;
  maximumAppliedFactor: number | null;
  chargeRequested: number;
  chargeGained: number;
  chargeLostToCap: number;
  chargeBuildConsumptions: number;
  chargeMultiplicativeEvents: number;
  chargeCappedEvents: number;
  chargeFactorRequestedTotal: number;
  chargeFactorAppliedTotal: number;
  diagnostics: {
    maxLeftDecay: number; maxStreak: number; sequenceAdvances: number; sequenceCompletions: number;
    sequenceResets: number; maxSequenceProgress: number; lightningHits: number; lightningMisses: number;
    burnItDownUses: number; burnItDownSacrificeFractionTotal: number;
    briberyPurchases: number; briberyGoldSpent: number; briberyPayoffHands: number;
    briberyMaxStack: number; briberyMaxFactor: number;
    doubleOrNothingOffers: number; doubleOrNothingAcceptances: number; doubleOrNothingExpirations: number;
    doubleOrNothingRedemptions: number; doubleOrNothingScoreSacrificed: ExactScore;
    allInArmed: number; allInSuccesses: number; allInFailures: number; allInScoreRetained: ExactScore; allInScoreRemoved: ExactScore;
  };
}

export interface ExperiencedRunMetrics {
  roundsCleared: number;
  attempts: number;
  busts: number;
  bustsByChapter: Record<number, number>;
  livesLost: number;
  livesRestored: number;
  largestHand: LargestHand;
  largestCanonicalTimelineHand: LargestHand;
  highestRoundScore: ExactScore;
  highestClearedRoundScore: ExactScore;
  handUsage: Counts<HandId>;
  scoreByHand: ScoreCounts<HandId>;
  highestHandLevels: Counts<HandId>;
  goldEarnedBySource: Counts<GoldSource>;
  goldSpentByCategory: Counts<GoldSpendSource>;
  offerImpressions: Record<'dice' | 'flame' | 'special_offer', OfferImpressions>;
  trainingPurchases: number;
  trainingGoldSpent: number;
  individualTrainingGoldSpent: number;
  trainingByHand: Partial<Record<HandId, { purchases: number; goldSpent: number; waived: number;
    catchUpPurchases: number; relativeTierTotal: number; maximumRelativeTier: number; maximumNormalPrice: number }>>;
  diceEconomy: {
    purchases: number; sales: number; moves: number; fusions: number; purchaseGold: number; saleGold: number;
    byType: Partial<Record<SpecialDieType, { purchased: number; sold: number; fused: number }>>;
  };
  specialDice: Partial<Record<SpecialDieType, SpecialDieBalanceMetric>>;
  shopRerollSpend: number;
  temperEarned: number;
  temperSpent: number;
  temperBySource: Counts<TemperSource>;
  temperSpentBySource: Counts<TemperSpendSource>;
  flameTimeline: { round: number; attempt: number; type: string; flame?: Flame; abandoned: boolean }[];
  flameActivations: Counts<Flame>;
  flames: Partial<Record<Flame, FlameBalanceMetric>>;
  flameLifecycle: { acquired: number; replaced: number; stokedGold: number; bonfires: number; engulfed: number };
  charge: { gains: number; arms: number; consumes: number; resets: number;
    multiplicativeEvents: number; cappedEvents: number; factorRequestedTotal: number; factorAppliedTotal: number;
    consumptionSamples: number; chargeAtConsumptionTotal: number; maximumChargeAtConsumption: number;
    capacityUseAtConsumptionTotal: number };
  engulfments: { fullCollectionEffectivePower: number; individualFlamePowers: { flame: Flame; effectivePower: number }[];
    selectedInstanceIds: number[]; selectedEffectivePower: number; earnedInfernoFactor: number }[];
  specialOffers: Counts<SpecialOfferType>;
  bossOutcomes: Record<string, number>;
  hexer: HexerHistoryMetrics;
  largestHandShare: LargestHandShareSummary;
}

export interface HexerHistoryMetrics {
  activations: number;
  cooldownAdvancements: number;
  eligibleChecks: number;
  hits: number;
  misses: number;
  manifestations: number;
  afflictions: number;
  deferredByReason: Record<string, number>;
  cursesInflicted: Counts<HexerCurseType>;
}

export interface EconomyAuditBucket {
  goldEarnedBySource: GoldBySource;
  goldSpentBySource: Record<GoldSpendSource, number>;
  temperEarnedBySource: Record<TemperSource, number>;
  temperSpentBySource: Record<TemperSpendSource, number>;
  goldEarnedTotal: number;
  goldSpentTotal: number;
  temperEarnedTotal: number;
  temperSpentTotal: number;
}

export interface EconomyAudit {
  startingGold: number;
  startingTemper: number;
  canonical: EconomyAuditBucket;
  deferred: EconomyAuditBucket;
  rolledBack: EconomyAuditBucket;
  finalGold: number;
  finalTemper: number;
  expectedFinalGold: number;
  expectedFinalTemper: number;
  goldReconciliationDelta: number;
  temperReconciliationDelta: number;
  goldReconciles: boolean | null;
  temperReconciles: boolean | null;
}

export interface ItemHistoryAggregate {
  offers: { total: number; byItem: Counts<ItemType>; byRarity: Counts<ItemRarity> };
  acquisitions: { total: number; byItem: Counts<ItemType>; bySource: Record<string, number> };
  sales: { count: number; gold: number; byItem: Counts<ItemType> };
  activationsByItem: Counts<ItemType>;
  resolutionsByItem: Counts<ItemType>;
  expirationsByItem: Counts<ItemType>;
  replacements: Array<{ acquiredItemId: number; acquiredItemType: ItemType;
    discardedItemId: number; discardedItemType: ItemType }>;
  holdingDuration: { samples: number; totalExperiencedRounds: number; averageExperiencedRounds: number;
    maximumExperiencedRounds: number; byItem: Partial<Record<ItemType, { samples: number; total: number; maximum: number }>> };
  conditional: Partial<Record<ItemType, { successful: number; unsuccessful: number }>>;
  actualGoldEarned: number;
  actualTemperEarned: number;
  purchaseGoldSaved: number;
  forgeTemperSaved: number;
  cherryBombScore: ExactScore;
  growthHormoneEffectLevels: number;
  cloneMachineDiceCreated: number;
  inventoryCapacityUpgrades: number;
  infernoLureFactorTotal: number;
  hexerLureSimulatedRounds: number;
}

export interface ItemHistoryAudit {
  experienced: ItemHistoryAggregate;
  canonical: ItemHistoryAggregate;
  remaining: Array<{ slot: number; itemId: number; itemType: ItemType; rarity: ItemRarity; state: 'held' | 'active' }>;
  finalCapacity: number;
  retainedEvents: number;
  rolledBackEvents: number;
}

export interface CanonicalRunMetrics {
  outcome: 'active' | 'lost' | 'completed';
  finalChapter: number;
  finalRound: number;
  finalLocalRound: number;
  finalBoss: string | null;
  roundsCleared: number;
  initialGold: number;
  initialTemper: number;
  finalGold: number;
  finalTemper: number;
  finalLives: number;
  infernoLevel: number;
  infernoMultiplier: ExactScore;
  finalHandLevels: Record<HandId, number>;
  scoreByHand: ScoreCounts<HandId>;
  highestClearedRoundScore: ExactScore;
  goldEarnedBySource: GoldBySource;
  goldSpentByCategory: Record<GoldSpendSource, number>;
  temperEarnedBySource: Record<TemperSource, number>;
  temperSpentByCategory: Record<TemperSpendSource, number>;
  hexer: HexerHistoryMetrics & { finalCooldown: number; finalAccumulatedBaseChanceBps: number;
    finalCurseBag: HexerCurseType[]; encounterCount: number };
  ownedDice: { dieId: number; effects: DieEffectInstance[];
    rosterSlot: number | null; storageSlot: number | null }[];
  flameSlots: Array<{ slot: number; flame: FlameInstance }>;
  retainedPurchases: number;
  retainedTrainingPurchases: number;
  trainingGoldSpent: number;
  retainedOffers: { dice: { dieType: SpecialDieType; rarity: DiceRarity; price: number }[]; trainableHands: number };
  infernoRewards: {
    screens: number;
    claimed: InfernoRewardOfferId[];
    categoryCounts: Counts<InfernoRewardCategory>;
    rarityCounts: Counts<InfernoRewardRarity>;
    recycledOffersShown: number;
    recycledOffersClaimed: number;
    finalPermanentUpgrades: InfernoPermanentUpgrades | null;
    unlockedBonusHands: HandId[];
  };
}

export interface RunHistoryV2Summary {
  identity: { schemaVersion: number | null; ruleset: string | null; seed: string | null;
    runMode: 'normal' | 'scenario'; scenarioId: string | null; scenarioVersion: number | null; scenarioName: string | null };
  coverage: RunHistoryV2Coverage & { metricsComplete: boolean };
  timelines: { count: number; abandonedRanges: ReturnType<typeof classifyRunHistoryV2Timelines>['ranges'] };
  experienced: ExperiencedRunMetrics;
  canonical: CanonicalRunMetrics;
  economy: EconomyAudit;
  items: ItemHistoryAudit;
  specialOfferRepetition: SpecialOfferRepetitionAudit;
}

export interface SpecialOfferRepetitionAggregate {
  screens: number;
  presented: number;
  presentedByIdentity: Counts<SpecialOfferIdentity>;
  accepted: number;
  acceptedByIdentity: Counts<SpecialOfferIdentity>;
  ordinaryOffers: number;
  itemOffers: number;
  ordinaryRarity: Counts<Rarity>;
  itemRarity: Counts<ItemRarity>;
  consecutivePairs: number;
  consecutiveOverlap: number;
  screensWithOverlap: number;
  repeatedAcceptedWithinCooldown: number;
  fallbackScreens: number;
  unselectedRelaxations: number;
  acceptedRelaxations: number;
  familyFallbacks: number;
  rarityFallbacks: number;
}

export interface SpecialOfferRepetitionAudit {
  experienced: SpecialOfferRepetitionAggregate;
  canonical: SpecialOfferRepetitionAggregate;
  currentScreenOrdinal: number;
  retainedEvents: number;
  rolledBackEvents: number;
}

const add = <Key extends string>(record: Counts<Key>, key: Key, amount: number) => {
  record[key] = (record[key] ?? 0) + amount;
};
const addScore = <Key extends string>(record: ScoreCounts<Key>, key: Key, amount: ExactScore) => {
  record[key] = (record[key] ?? 0n) + amount;
};
const emptyOffers = (): OfferImpressions => ({ total: 0, byRarity: {}, bySource: {} });
const emptyHexer = (): HexerHistoryMetrics => ({ activations: 0, cooldownAdvancements: 0, eligibleChecks: 0,
  hits: 0, misses: 0, manifestations: 0, afflictions: 0, deferredByReason: {}, cursesInflicted: {} });
const percentile = (values: number[], position: number): number | null => {
  if (!values.length) return null;
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.min(sorted.length - 1, Math.max(0, Math.ceil(position * sorted.length) - 1))];
};

function initialExperienced(): ExperiencedRunMetrics {
  return {
    roundsCleared: 0, attempts: 0, busts: 0, bustsByChapter: {}, livesLost: 0, livesRestored: 0,
    largestHand: null, largestCanonicalTimelineHand: null, highestRoundScore: 0n, highestClearedRoundScore: 0n,
    handUsage: {}, scoreByHand: {}, highestHandLevels: {}, goldEarnedBySource: {}, goldSpentByCategory: {},
    offerImpressions: { dice: emptyOffers(), flame: emptyOffers(), special_offer: emptyOffers() },
    trainingPurchases: 0, trainingGoldSpent: 0,
    individualTrainingGoldSpent: 0,
    trainingByHand: {},
    diceEconomy: { purchases: 0, sales: 0, moves: 0, fusions: 0, purchaseGold: 0, saleGold: 0, byType: {} },
    specialDice: {},
    shopRerollSpend: 0, temperEarned: 0, temperSpent: 0, temperBySource: {}, temperSpentBySource: {},
    flameTimeline: [], flameActivations: {}, flames: {},
    flameLifecycle: { acquired: 0, replaced: 0, stokedGold: 0, bonfires: 0, engulfed: 0 },
    charge: { gains: 0, arms: 0, consumes: 0, resets: 0, multiplicativeEvents: 0, cappedEvents: 0,
      factorRequestedTotal: 0, factorAppliedTotal: 0, consumptionSamples: 0, chargeAtConsumptionTotal: 0,
      maximumChargeAtConsumption: 1, capacityUseAtConsumptionTotal: 0 }, engulfments: [], specialOffers: {},
    bossOutcomes: {}, hexer: emptyHexer(),
    largestHandShare: { samples: 0, median: null, p90: null, maximum: null, over50Percent: 0, over80Percent: 0 },
  };
}

export interface SpecialDieBalanceMetric {
  offersShown: number;
  purchases: number;
  purchaseRate: number;
  rosterPlacements: number;
  scoringParticipations: number;
  activations: number;
  invocationsSpent: number;
  commandUses: number;
  scoreOccurrences: number;
  additionalScores: number;
}

const newFlameMetric = (): FlameBalanceMetric => ({
  activations: 0, roundsOwned: 0, activeRounds: 0, totalFactorApplications: 0,
  averageActivationsPerActiveRound: 0, maximumActivationsInOneRound: 0,
  averageAppliedFactor: null, maximumAppliedFactor: null,
  chargeRequested: 0, chargeGained: 0, chargeLostToCap: 0, chargeBuildConsumptions: 0,
  chargeMultiplicativeEvents: 0, chargeCappedEvents: 0, chargeFactorRequestedTotal: 0, chargeFactorAppliedTotal: 0,
  diagnostics: { maxLeftDecay: 0, maxStreak: 0, sequenceAdvances: 0, sequenceCompletions: 0,
    sequenceResets: 0, maxSequenceProgress: 0, lightningHits: 0, lightningMisses: 0,
    burnItDownUses: 0, burnItDownSacrificeFractionTotal: 0,
    briberyPurchases: 0, briberyGoldSpent: 0, briberyPayoffHands: 0, briberyMaxStack: 0, briberyMaxFactor: 1,
    doubleOrNothingOffers: 0, doubleOrNothingAcceptances: 0, doubleOrNothingExpirations: 0,
    doubleOrNothingRedemptions: 0, doubleOrNothingScoreSacrificed: 0n,
    allInArmed: 0, allInSuccesses: 0, allInFailures: 0, allInScoreRetained: 0n, allInScoreRemoved: 0n } });

const newSpecialDieMetric = (): SpecialDieBalanceMetric => ({
  offersShown: 0, purchases: 0, purchaseRate: 0, rosterPlacements: 0, scoringParticipations: 0,
  activations: 0, invocationsSpent: 0, commandUses: 0, scoreOccurrences: 0, additionalScores: 0,
});

const goldEarnedRecord = (): GoldBySource => ({ golden: 0, jackpot: 0, diceSale: 0,
  roundBase: 0, unusedRerolls: 0, interest: 0, bossReward: 0, specialOffer: 0, infernoReward: 0,
  lifeInsurance: 0 });
const goldSpentRecord = (): Record<GoldSpendSource, number> => ({ merchantPurchase:0, merchantRefresh:0, dicePurchase: 0, diceOfferReroll: 0,
  handTraining: 0, flameInvestment: 0, lifeRestore: 0, furnace: 0, greaseTheEngine: 0, bribery: 0,
  greedy: 0, diceRemoval: 0 });
const temperEarnedRecord = (): Record<TemperSource, number> => ({ overkill: 0, boardRefresh: 0,
  treasury: 0, miniBoss: 0, boss: 0, bonfire: 0, engulfment: 0, infernoReward: 0, hotIron: 0 });
const temperSpentRecord = (): Record<TemperSpendSource, number> => ({ fusion: 0, forge: 0 });
const emptyEconomyBucket = (): EconomyAuditBucket => ({ goldEarnedBySource: goldEarnedRecord(),
  goldSpentBySource: goldSpentRecord(), temperEarnedBySource: temperEarnedRecord(),
  temperSpentBySource: temperSpentRecord(), goldEarnedTotal: 0, goldSpentTotal: 0,
  temperEarnedTotal: 0, temperSpentTotal: 0 });

function addGoldEarned(bucket: EconomyAuditBucket, source: GoldSource, amount: number): void {
  bucket.goldEarnedBySource[source] = (bucket.goldEarnedBySource[source] ?? 0) + amount;
  bucket.goldEarnedTotal += amount;
}
function addGoldSpent(bucket: EconomyAuditBucket, source: GoldSpendSource, amount: number): void {
  bucket.goldSpentBySource[source] += amount;
  bucket.goldSpentTotal += amount;
}
function addTemperEarned(bucket: EconomyAuditBucket, source: TemperSource, amount: number): void {
  bucket.temperEarnedBySource[source] += amount;
  bucket.temperEarnedTotal += amount;
}
function addTemperSpent(bucket: EconomyAuditBucket, source: TemperSpendSource, amount: number): void {
  bucket.temperSpentBySource[source] += amount;
  bucket.temperSpentTotal += amount;
}

function addWalletSideEffects(bucket: EconomyAuditBucket, effects: readonly import('./runHistoryV2').HandSideEffect[]): void {
  for (const effect of effects) {
    if (effect.type === 'gold') addGoldEarned(bucket, effect.source, effect.amount);
    if (effect.type === 'gold_spent') addGoldSpent(bucket, effect.source, effect.amount);
  }
}

function auditEconomy(events: readonly RunHistoryV2Event[], state: GameState | undefined,
  coverage: RunHistoryV2Coverage): EconomyAudit {
  const classification = classifyRunHistoryV2Timelines(events, coverage);
  const start = events.find(event => event.kind === 'run_started');
  const canonical = emptyEconomyBucket(), deferred = emptyEconomyBucket(), rolledBack = emptyEconomyBucket();
  const clearedAttempts = new Set(classification.canonicalEvents().filter(event =>
    event.kind === 'round_attempt_finished' && event.outcome === 'cleared')
    .map(event => `${event.timelineId}:${event.round}:${event.attempt}`));
  const retainedHandSources = new Set(classification.canonicalEvents().flatMap(event =>
    event.kind === 'checkpoint_restored' ? (event.retainedHandSideEffects ?? []).map(item => item.sourceSeq) : []));

  for (const event of events) {
    const status = classification.status(event);
    if (status === 'unknown') continue;
    const bucket = status === 'abandoned' ? rolledBack : canonical;
    if (event.kind === 'hand_scored') {
      if (status === 'abandoned' && retainedHandSources.has(event.seq)) continue;
      const settledBucket = status === 'abandoned' ? rolledBack
        : clearedAttempts.has(`${event.timelineId}:${event.round}:${event.attempt}`) ? canonical : deferred;
      addWalletSideEffects(settledBucket, event.sideEffects);
      continue;
    }
    if (event.kind === 'checkpoint_restored') {
      for (const retained of event.retainedHandSideEffects ?? []) addWalletSideEffects(canonical, retained.sideEffects);
      continue;
    }
    if (event.kind === 'shop_transaction') {
      const transaction = event.transaction;
      if (transaction.type === 'gold_earned') addGoldEarned(bucket, transaction.source, transaction.amount);
      if (transaction.type === 'round_payout') for (const [source, amount] of Object.entries(transaction.sources) as [GoldSource, number][]) addGoldEarned(bucket, source, amount);
      if (transaction.type === 'gold_spent') addGoldSpent(bucket, transaction.source, transaction.amount);
      continue;
    }
    if (event.kind === 'temper_changed') {
      if (event.operation === 'earned') addTemperEarned(bucket, event.source as TemperSource, event.amount);
      else addTemperSpent(bucket, event.source as TemperSpendSource, event.amount);
    }
  }

  const startingGold = start?.kind === 'run_started' ? start.initialGold : 0;
  const startingTemper = start?.kind === 'run_started' ? start.initialTemper ?? 0 : 0;
  const finalGold = state?.gold ?? 0, finalTemper = state?.temper ?? 0;
  const expectedFinalGold = startingGold + canonical.goldEarnedTotal + deferred.goldEarnedTotal
    - canonical.goldSpentTotal - deferred.goldSpentTotal;
  const expectedFinalTemper = startingTemper + canonical.temperEarnedTotal + deferred.temperEarnedTotal
    - canonical.temperSpentTotal - deferred.temperSpentTotal;
  const checkable = coverage.complete && start?.kind === 'run_started' && state !== undefined;
  return { startingGold, startingTemper, canonical, deferred, rolledBack, finalGold, finalTemper,
    expectedFinalGold, expectedFinalTemper, goldReconciliationDelta: finalGold - expectedFinalGold,
    temperReconciliationDelta: finalTemper - expectedFinalTemper,
    goldReconciles: checkable ? finalGold === expectedFinalGold : null,
    temperReconciles: checkable ? finalTemper === expectedFinalTemper : null };
}

function addHexerEvent(metric: HexerHistoryMetrics, event: import('./types').HexerEventRecord): void {
  if (event.kind === 'activated') metric.activations++;
  else if (event.kind === 'cooldown_advanced') metric.cooldownAdvancements++;
  else if (event.kind === 'check') {
    metric.eligibleChecks++;
    if (event.success) metric.hits++; else metric.misses++;
  } else if (event.kind === 'deferred') metric.deferredByReason[event.reason ?? 'unknown']
    = (metric.deferredByReason[event.reason ?? 'unknown'] ?? 0) + 1;
  else {
    if (event.kind === 'manifestation') metric.manifestations++;
    else metric.afflictions++;
    if (event.curse) add(metric.cursesInflicted, event.curse, 1);
  }
}

function canonicalFromState(state: GameState | undefined, events: readonly RunHistoryV2Event[],
  coverage: RunHistoryV2Coverage): CanonicalRunMetrics {
  const canonical = classifyRunHistoryV2Timelines(events, coverage).canonicalEvents();
  const economy = auditEconomy(events, state, coverage);
  const finished = [...canonical].reverse().find(event => event.kind === 'run_finished');
  const finalRound = state?.round ?? finished?.round ?? events.at(-1)?.round ?? 1;
  const cleared = canonical.filter((event): event is Extract<RunHistoryV2Event, { kind: 'round_attempt_finished' }> =>
    event.kind === 'round_attempt_finished' && event.outcome === 'cleared');
  const latestEngulfment = canonical.filter((event): event is Extract<RunHistoryV2Event, { kind: 'engulfment_attempted' }> =>
    event.kind === 'engulfment_attempted' && event.success).at(-1);
  const scoreByHand: ScoreCounts<HandId> = {};
  const earned = economy.canonical.goldEarnedBySource;
  const spent = economy.canonical.goldSpentBySource;
  const hexer = emptyHexer();
  let retainedPurchases = 0;
  let retainedTrainingPurchases = 0;
  let individualTraining = 0;
  const rewardOffered = canonical.filter((event): event is Extract<RunHistoryV2Event, { kind: 'inferno_reward_offered' }> =>
    event.kind === 'inferno_reward_offered');
  const rewardClaimed = canonical.filter((event): event is Extract<RunHistoryV2Event, { kind: 'inferno_reward_claimed' }> =>
    event.kind === 'inferno_reward_claimed');
  const rewardCategoryCounts: Counts<InfernoRewardCategory> = {};
  const rewardRarityCounts: Counts<InfernoRewardRarity> = {};
  for (const event of rewardClaimed) { add(rewardCategoryCounts, event.category, 1); add(rewardRarityCounts, event.rarity, 1); }
  for (const event of canonical) {
    if (event.kind === 'hand_scored') addScore(scoreByHand, event.hand, event.score.awarded);
    if (event.kind === 'hexer_lifecycle') addHexerEvent(hexer, event.event);
    if (event.kind !== 'shop_transaction') continue;
    const transaction = event.transaction;
    if (transaction.type === 'dice_purchased') retainedPurchases++;
    if (transaction.type === 'training') {
      retainedTrainingPurchases++;
      individualTraining += transaction.cost;
    }
  }
  return {
    outcome: finished?.kind === 'run_finished' ? finished.outcome : state?.phase === 'lost' ? 'lost' : 'active',
    finalChapter: chapterNumberForRound(finalRound), finalRound, finalLocalRound: chapterRoundForRound(finalRound),
    finalBoss: state?.boss?.type ?? (finished?.kind === 'run_finished' ? finished.finalBoss : null),
    roundsCleared: cleared.length,
    initialGold: economy.startingGold, initialTemper: economy.startingTemper,
    finalGold: state?.gold ?? 0, finalTemper: state?.temper ?? 0, finalLives: state?.lives ?? 0,
    infernoLevel: state?.engulfmentLevel ?? latestEngulfment?.infernoLevelAfter ?? 0,
    infernoMultiplier: state?.infernoMultiplier ?? latestEngulfment?.infernoMultiplierAfter
      ?? infernoMultiplier(latestEngulfment?.infernoLevelAfter ?? 0),
    finalHandLevels: structuredClone(state?.handLevels ?? (finished?.kind === 'run_finished' ? finished.finalHandLevels : {})) as Record<HandId, number>,
    scoreByHand,
    highestClearedRoundScore: cleared.reduce((highest, round) => round.score > highest ? round.score : highest, 0n),
    goldEarnedBySource: earned,
    goldSpentByCategory: spent,
    temperEarnedBySource: economy.canonical.temperEarnedBySource,
    temperSpentByCategory: economy.canonical.temperSpentBySource,
    hexer: { ...hexer, finalCooldown: state?.hexer.cooldownRemaining ?? 0,
      finalAccumulatedBaseChanceBps: state?.hexer.accumulatedBaseChanceBps ?? 0,
      finalCurseBag: [...(state?.hexer.curseBag ?? [])], encounterCount: state?.hexer.encounterCount ?? 0 },
    ownedDice: state ? ownedDice(state).map(die => ({ dieId: die.id, effects: structuredClone(die.effects),
      rosterSlot: state.diceInventory.roster.indexOf(die.id) >= 0 ? state.diceInventory.roster.indexOf(die.id) : null,
      storageSlot: state.diceInventory.storage.indexOf(die.id) >= 0 ? state.diceInventory.storage.indexOf(die.id) : null })) : [],
    flameSlots: state ? state.flameSlots.flatMap((flame, slot) => flame ? [{ slot, flame: structuredClone(flame) }] : []) : [],
    retainedPurchases, retainedTrainingPurchases,
    trainingGoldSpent: individualTraining,
    retainedOffers: {
      dice: state?.shop?.offers.filter(offer => !offer.purchased).map(offer => ({ dieType: offer.dieType,
        rarity: offer.rarity, price: offer.price })) ?? [],
      trainableHands: state?.shop ? availableHandIds(state).length : 0,
    },
    infernoRewards: {
      screens: rewardOffered.length,
      claimed: rewardClaimed.map(event => event.offerId),
      categoryCounts: rewardCategoryCounts,
      rarityCounts: rewardRarityCounts,
      recycledOffersShown: rewardOffered.reduce((sum, event) => sum + event.offers.filter(offer => offer.recycled).length, 0),
      recycledOffersClaimed: rewardClaimed.filter(event => event.recycled).length,
      finalPermanentUpgrades: state ? structuredClone(state.infernoRewards.upgrades) : null,
      unlockedBonusHands: state ? [...state.infernoRewards.unlockedHands] : [],
    },
  };
}

const itemAggregate = (): ItemHistoryAggregate => ({
  offers: { total: 0, byItem: {}, byRarity: {} },
  acquisitions: { total: 0, byItem: {}, bySource: {} },
  sales: { count: 0, gold: 0, byItem: {} }, activationsByItem: {}, resolutionsByItem: {}, expirationsByItem: {}, replacements: [],
  holdingDuration: { samples: 0, totalExperiencedRounds: 0, averageExperiencedRounds: 0,
    maximumExperiencedRounds: 0, byItem: {} },
  conditional: {}, actualGoldEarned: 0, actualTemperEarned: 0, purchaseGoldSaved: 0,
  forgeTemperSaved: 0, cherryBombScore: 0n, growthHormoneEffectLevels: 0,
  cloneMachineDiceCreated: 0, inventoryCapacityUpgrades: 0, infernoLureFactorTotal: 0,
  hexerLureSimulatedRounds: 0,
});

function summarizeItemEvents(sourceEvents: readonly RunHistoryV2Event[]): ItemHistoryAggregate {
  const result = itemAggregate();
  const heldRounds = new Map<number, { type: ItemType; rounds: number }>();
  const duration = (itemId: number, type: ItemType) => {
    const held = heldRounds.get(itemId);
    if (!held) return;
    heldRounds.delete(itemId);
    const metric = result.holdingDuration.byItem[type] ??= { samples: 0, total: 0, maximum: 0 };
    metric.samples++; metric.total += held.rounds; metric.maximum = Math.max(metric.maximum, held.rounds);
    result.holdingDuration.samples++;
    result.holdingDuration.totalExperiencedRounds += held.rounds;
    result.holdingDuration.maximumExperiencedRounds = Math.max(result.holdingDuration.maximumExperiencedRounds, held.rounds);
  };
  const conditional = (type: ItemType, success: boolean) => {
    const metric = result.conditional[type] ??= { successful: 0, unsuccessful: 0 };
    if (success) metric.successful++; else metric.unsuccessful++;
  };
  const numeric = (event: Extract<RunHistoryV2Event, { kind: 'item_lifecycle' }>, key: string) => {
    const value = event.details?.[key];
    return typeof value === 'number' && Number.isFinite(value) ? value : 0;
  };
  for (const event of [...sourceEvents].sort((left, right) => left.seq - right.seq)) {
    if (event.kind === 'round_attempt_started') {
      for (const held of heldRounds.values()) held.rounds++;
      continue;
    }
    if (event.kind === 'shop_offers_presented' && event.pool === 'special_offer') {
      for (const offer of event.offers) if (typeof offer.contentId === 'string' && Object.hasOwn(ITEMS, offer.contentId)) {
        const type = offer.contentId as ItemType;
        result.offers.total++; add(result.offers.byItem, type, 1); add(result.offers.byRarity, ITEMS[type].rarity, 1);
      }
      continue;
    }
    if (event.kind === 'item_inventory_changed') {
      if (event.change === 'capacity_upgraded') result.inventoryCapacityUpgrades++;
      continue;
    }
    if (event.kind === 'quest_lifecycle' && event.hunt?.type === 'delivery') {
      for (const itemId of event.hunt.itemIds) duration(itemId, 'pelt');
      continue;
    }
    if (event.kind === 'shop_transaction' && event.transaction.type === 'gold_earned' && event.transaction.itemSale) {
      const { itemId, itemType } = event.transaction.itemSale;
      result.sales.count++;
      result.sales.gold += event.transaction.amount;
      add(result.sales.byItem, itemType, 1);
      if (!event.transaction.itemSale.soldIncoming) duration(itemId, itemType);
      continue;
    }
    if (event.kind !== 'item_lifecycle') continue;
    if (event.transition === 'acquired' || event.transition === 'replaced') {
      result.acquisitions.total++; add(result.acquisitions.byItem, event.itemType, 1);
      const acquisitionSource = event.source ?? String(event.details?.source ?? 'unknown');
      result.acquisitions.bySource[acquisitionSource] = (result.acquisitions.bySource[acquisitionSource] ?? 0) + 1;
      heldRounds.set(event.itemId, { type: event.itemType, rounds: 0 });
      if (event.discardedItem) {
        duration(event.discardedItem.itemId, event.discardedItem.itemType);
        result.replacements.push({ acquiredItemId: event.itemId, acquiredItemType: event.itemType,
          discardedItemId: event.discardedItem.itemId, discardedItemType: event.discardedItem.itemType });
      }
      continue;
    }
    if (event.transition === 'activated') {
      add(result.activationsByItem, event.itemType, 1);
      duration(event.itemId, event.itemType);
      continue;
    }
    if (event.transition === 'applied') {
      if (event.itemType === 'taxEvasion') result.actualGoldEarned += numeric(event, 'bonusInterest');
      if (event.itemType === 'discountCard') result.purchaseGoldSaved += numeric(event, 'goldSaved');
      continue;
    }
    if (event.transition === 'expired') {
      add(result.expirationsByItem, event.itemType, 1);
      if (['lifeInsurance', 'hotIron', 'infernoLure', 'hexerLure'].includes(event.itemType)) conditional(event.itemType, false);
      continue;
    }
    add(result.resolutionsByItem, event.itemType, 1);
    if (['lifeInsurance', 'hotIron', 'infernoLure', 'hexerLure'].includes(event.itemType)) conditional(event.itemType, true);
    if (event.itemType === 'lifeInsurance') result.actualGoldEarned += numeric(event, 'goldPayout');
    if (event.itemType === 'hotIron') result.actualTemperEarned += numeric(event, 'temperAwarded');
    if (event.itemType === 'firewood' && event.details?.bonfireCompleted === true) result.actualTemperEarned += 10;
    if (event.itemType === 'cherryBomb') {
      const amount = event.details?.awardedScore;
      if (typeof amount === 'string' && /^\d+$/.test(amount)) result.cherryBombScore += BigInt(amount);
    }
    if (event.itemType === 'growthHormone') result.growthHormoneEffectLevels += numeric(event, 'effectLevelsGained');
    if (event.itemType === 'cloneMachine' && numeric(event, 'cloneDieId') > 0) result.cloneMachineDiceCreated++;
    if (event.itemType === 'andresHammer') result.forgeTemperSaved += numeric(event, 'ordinaryCost');
    if (event.itemType === 'infernoLure') result.infernoLureFactorTotal += numeric(event, 'factor');
    if (event.itemType === 'hexerLure') result.hexerLureSimulatedRounds += numeric(event, 'simulatedRounds');
  }
  for (const [itemId, held] of heldRounds) duration(itemId, held.type);
  result.holdingDuration.averageExperiencedRounds = result.holdingDuration.samples
    ? result.holdingDuration.totalExperiencedRounds / result.holdingDuration.samples : 0;
  return result;
}

function auditItems(events: readonly RunHistoryV2Event[], state: GameState | undefined,
  coverage: RunHistoryV2Coverage): ItemHistoryAudit {
  const classification = classifyRunHistoryV2Timelines(events, coverage);
  const itemEvent = (event: RunHistoryV2Event) => event.kind === 'item_lifecycle' || event.kind === 'item_inventory_changed'
    || (event.kind === 'shop_transaction' && event.transaction.type === 'gold_earned' && !!event.transaction.itemSale)
    || (event.kind === 'shop_offers_presented' && event.offers.some(offer => typeof offer.contentId === 'string'
      && Object.hasOwn(ITEMS, offer.contentId)))
    || (event.kind === 'inferno_reward_offered' && event.offers.some(offer => offer.id === 'itemStockpile' || offer.id === 'biggerBackpack'))
    || (event.kind === 'inferno_reward_claimed' && (event.offerId === 'itemStockpile' || event.offerId === 'biggerBackpack'));
  return {
    experienced: summarizeItemEvents(events),
    canonical: summarizeItemEvents(classification.canonicalEvents()),
    remaining: state?.itemInventory.slots.flatMap((item, slot) => item ? [{ slot, itemId: item.id,
      itemType: item.type, rarity: ITEMS[item.type].rarity, state: item.state }] : []) ?? [],
    finalCapacity: state?.itemInventory.capacity ?? 3,
    retainedEvents: events.filter(event => itemEvent(event) && classification.status(event) === 'retained').length,
    rolledBackEvents: events.filter(event => itemEvent(event) && classification.status(event) === 'abandoned').length,
  };
}

const emptySpecialOfferRepetition = (): SpecialOfferRepetitionAggregate => ({
  screens: 0, presented: 0, presentedByIdentity: {}, accepted: 0, acceptedByIdentity: {},
  ordinaryOffers: 0, itemOffers: 0, ordinaryRarity: {}, itemRarity: {}, consecutivePairs: 0,
  consecutiveOverlap: 0, screensWithOverlap: 0, repeatedAcceptedWithinCooldown: 0,
  fallbackScreens: 0, unselectedRelaxations: 0, acceptedRelaxations: 0,
  familyFallbacks: 0, rarityFallbacks: 0,
});

function summarizeSpecialOfferRepetition(sourceEvents: readonly RunHistoryV2Event[]): SpecialOfferRepetitionAggregate {
  const result = emptySpecialOfferRepetition();
  let previous: Set<SpecialOfferIdentity> | null = null;
  const lastAccepted = new Map<SpecialOfferIdentity, number>();
  const seenOrdinals = new Set<number>();
  for (const event of [...sourceEvents].sort((left, right) => left.seq - right.seq)) {
    if (event.kind === 'shop_offers_presented' && event.pool === 'special_offer') {
      const ordinal = event.repetition?.screenOrdinal;
      if (ordinal !== undefined && seenOrdinals.has(ordinal)) continue;
      if (ordinal !== undefined) seenOrdinals.add(ordinal);
      result.screens++;
      const identities = new Set<SpecialOfferIdentity>();
      for (const offer of event.offers) {
        const identity = offer.identity;
        if (!identity) continue;
        identities.add(identity); result.presented++; add(result.presentedByIdentity, identity, 1);
        if (identity.startsWith('item:')) {
          result.itemOffers++; add(result.itemRarity, offer.rarity as ItemRarity, 1);
        } else {
          result.ordinaryOffers++; add(result.ordinaryRarity, offer.rarity as Rarity, 1);
        }
      }
      if (previous) {
        result.consecutivePairs++;
        const overlap = [...identities].filter(identity => previous!.has(identity)).length;
        result.consecutiveOverlap += overlap;
        if (overlap) result.screensWithOverlap++;
      }
      previous = identities;
      const repetition = event.repetition;
      if (repetition) {
        const usedFallback = repetition.relaxed.unselected.length || repetition.relaxed.accepted.length;
        if (usedFallback) result.fallbackScreens++;
        result.unselectedRelaxations += repetition.relaxed.unselected.length;
        result.acceptedRelaxations += repetition.relaxed.accepted.length;
        result.familyFallbacks += repetition.generationFallbacks.family;
        result.rarityFallbacks += repetition.generationFallbacks.rarity;
      }
      continue;
    }
    if (event.kind !== 'shop_transaction' || event.transaction.type !== 'special_offer_selected') continue;
    const accepted = event.transaction;
    result.accepted++; add(result.acceptedByIdentity, accepted.identity, 1);
    const previousOrdinal = lastAccepted.get(accepted.identity);
    if (previousOrdinal !== undefined && accepted.screenOrdinal - previousOrdinal <= 3)
      result.repeatedAcceptedWithinCooldown++;
    lastAccepted.set(accepted.identity, accepted.screenOrdinal);
  }
  return result;
}

function auditSpecialOfferRepetition(events: readonly RunHistoryV2Event[], state: GameState | undefined,
  coverage: RunHistoryV2Coverage): SpecialOfferRepetitionAudit {
  const classification = classifyRunHistoryV2Timelines(events, coverage);
  const relevant = (event: RunHistoryV2Event) => (event.kind === 'shop_offers_presented' && event.pool === 'special_offer')
    || (event.kind === 'shop_transaction' && event.transaction.type === 'special_offer_selected');
  return {
    experienced: summarizeSpecialOfferRepetition(events),
    canonical: summarizeSpecialOfferRepetition(classification.canonicalEvents()),
    currentScreenOrdinal: state?.specialOfferRepetition.screenOrdinal ?? 0,
    retainedEvents: events.filter(event => relevant(event) && classification.status(event) === 'retained').length,
    rolledBackEvents: events.filter(event => relevant(event) && classification.status(event) === 'abandoned').length,
  };
}

export function summarizeRunHistoryV2(events: readonly RunHistoryV2Event[], state?: GameState,
  coverage: RunHistoryV2Coverage = state?.historyV2Coverage ?? { complete: true, firstRound: 1, firstActionId: 0, firstSeq: 0 }): RunHistoryV2Summary {
  const experienced = initialExperienced();
  const classification = classifyRunHistoryV2Timelines(events, coverage);
  const start = events.find(event => event.kind === 'run_started');
  const handMaxByAttempt = new Map<string, ExactScore>();
  const ownedByAttempt = new Map<string, Flame[]>();
  const activationCounts = new Map<string, number>();
  const activeAttempts = new Map<Flame, Set<string>>();
  const factorTotals = new Map<Flame, number>();
  const effectsByDieId = new Map<number, SpecialDieType[]>();
  const metricFor = (flame: Flame) => experienced.flames[flame] ??= newFlameMetric();
  const specialDieMetricFor = (effect: SpecialDieType) => experienced.specialDice[effect] ??= newSpecialDieMetric();
  for (const event of firewoodHistory(events).events) {
    const abandoned = !classification.isCanonical(event);
    const attemptKey = `${event.timelineId}:${event.round}:${event.attempt}`;
    switch (event.kind) {
      case 'round_attempt_started': {
        experienced.attempts++;
        const flames = event.flames?.map(flame => flame.type) ?? [];
        ownedByAttempt.set(attemptKey, flames);
        for (const flame of flames) metricFor(flame).roundsOwned++;
        break;
      }
      case 'hand_scored': {
        add(experienced.handUsage, event.hand, 1); addScore(experienced.scoreByHand, event.hand, event.score.awarded);
        experienced.highestHandLevels[event.hand] = Math.max(experienced.highestHandLevels[event.hand] ?? 0, event.level);
        const candidate: NonNullable<LargestHand> = { round: event.round, attempt: event.attempt, hand: event.hand,
          score: event.score.awarded, timelineId: event.timelineId, abandoned };
        if (!experienced.largestHand || candidate.score > experienced.largestHand.score) experienced.largestHand = candidate;
        if (!abandoned && (!experienced.largestCanonicalTimelineHand || candidate.score > experienced.largestCanonicalTimelineHand.score))
          experienced.largestCanonicalTimelineHand = candidate;
        handMaxByAttempt.set(attemptKey, scoreMax(handMaxByAttempt.get(attemptKey) ?? 0n, event.score.awarded));
        for (const contribution of event.xMultContributions) if (contribution.sourceId === 'charge' && contribution.factor > 1) {
          const capacity = contribution.chargeReplay?.events.at(-1)?.maxCharge ?? contribution.factor;
          experienced.charge.consumptionSamples++;
          experienced.charge.chargeAtConsumptionTotal += contribution.factor;
          experienced.charge.maximumChargeAtConsumption = Math.max(experienced.charge.maximumChargeAtConsumption,
            contribution.factor);
          experienced.charge.capacityUseAtConsumptionTotal += contribution.factor / Math.max(1, capacity);
        }
        for (const effect of event.sideEffects) {
          if (effect.type === 'gold') add(experienced.goldEarnedBySource, effect.source, effect.amount);
          if (effect.type === 'gold_spent') add(experienced.goldSpentByCategory, effect.source, effect.amount);
          if (effect.type === 'charge') {
            if (effect.operation === 'gain') experienced.charge.gains += Math.max(0, effect.after - effect.before);
            else if (effect.operation === 'arm') experienced.charge.arms++;
            else if (effect.operation === 'consume_reset') {
              experienced.charge.consumes++;
              for (const flame of ownedByAttempt.get(attemptKey) ?? [])
                if ((CHARGE_FLAME_IDS as readonly Flame[]).includes(flame)) metricFor(flame).chargeBuildConsumptions++;
            }
          }
        }
        for (const die of event.scoringDice)
          for (const effect of die.effects ?? []) specialDieMetricFor(effect.type).scoringParticipations++;
        for (const occurrence of event.scoreOccurrences) {
          const effects = event.scoringDice.find(die => die.dieId === occurrence.dieId)?.effects ?? [];
          for (const effect of effects) {
            const metric = specialDieMetricFor(effect.type);
            metric.scoreOccurrences++;
            if (occurrence.additional) metric.additionalScores++;
          }
        }
        break;
      }
      case 'special_die_activated': {
        const metric = specialDieMetricFor(event.dieType);
        metric.activations++;
        metric.invocationsSpent += Math.max(0, (event.invocationBefore ?? 0) - (event.invocationAfter ?? event.invocationBefore ?? 0));
        if (event.context === 'command') metric.commandUses++;
        break;
      }
      case 'round_attempt_finished': {
        experienced.highestRoundScore = scoreMax(experienced.highestRoundScore, event.score);
        if (event.outcome === 'cleared') {
          experienced.roundsCleared++;
          experienced.highestClearedRoundScore = scoreMax(experienced.highestClearedRoundScore, event.score);
          const largest = handMaxByAttempt.get(attemptKey) ?? 0n;
          if (event.score > 0n) {
            const share = exactRatioNumber(largest, event.score);
            const shares = (experienced.largestHandShare as LargestHandShareSummary & { values?: number[] }).values ??= [];
            shares.push(share);
          }
        } else {
          experienced.busts++;
          const chapter = chapterNumberForRound(event.round);
          experienced.bustsByChapter[chapter] = (experienced.bustsByChapter[chapter] ?? 0) + 1;
          experienced.livesLost += Math.max(0, event.livesBefore - event.livesAfter);
        }
        break;
      }
      case 'shop_offers_presented': {
        const pool = experienced.offerImpressions[event.pool];
        for (const offer of event.offers) {
          pool.total++; add(pool.byRarity, offer.rarity, 1);
          if (event.pool === 'dice' && isSpecialDieType(offer.contentId)) specialDieMetricFor(offer.contentId).offersShown++;
        }
        const source = event.itemReward?.source ?? event.reason;
        pool.bySource[source] = (pool.bySource[source] ?? 0) + event.offers.length;
        break;
      }
      case 'shop_transaction': {
        const transaction = event.transaction;
        if (transaction.type === 'gold_earned') add(experienced.goldEarnedBySource, transaction.source, transaction.amount);
        if (transaction.type === 'round_payout') for (const [source, amount] of Object.entries(transaction.sources) as [GoldSource, number][])
          add(experienced.goldEarnedBySource, source, amount);
        if (transaction.type === 'gold_spent') {
          add(experienced.goldSpentByCategory, transaction.source, transaction.amount);
          if (transaction.source === 'diceOfferReroll')
            experienced.shopRerollSpend += transaction.amount;
        }
        if (transaction.type === 'training') {
          experienced.trainingPurchases++; experienced.trainingGoldSpent += transaction.cost;
          experienced.individualTrainingGoldSpent += transaction.cost;
          const metric = experienced.trainingByHand[transaction.hand] ??= { purchases: 0, goldSpent: 0, waived: 0,
            catchUpPurchases: 0, relativeTierTotal: 0, maximumRelativeTier: 0, maximumNormalPrice: 0 };
          metric.purchases++; metric.goldSpent += transaction.cost;
          metric.waived += transaction.waivedByOnTheHouse ? 1 : 0;
          metric.catchUpPurchases += transaction.relativeTier === 0 ? 1 : 0;
          metric.relativeTierTotal += transaction.relativeTier;
          metric.maximumRelativeTier = Math.max(metric.maximumRelativeTier, transaction.relativeTier);
          metric.maximumNormalPrice = Math.max(metric.maximumNormalPrice, transaction.normalPrice ?? 0);
        }
        if (transaction.type === 'dice_purchased') {
          experienced.diceEconomy.purchases++; experienced.diceEconomy.purchaseGold += transaction.pricePaid;
          const type = experienced.diceEconomy.byType[transaction.dieType] ??= { purchased: 0, sold: 0, fused: 0 };
          type.purchased++;
          const metric = specialDieMetricFor(transaction.dieType);
          metric.purchases++;
          if (transaction.destination.area === 'roster') metric.rosterPlacements++;
          effectsByDieId.set(transaction.dieId, [transaction.dieType]);
        } else if (transaction.type === 'dice_sold') {
          experienced.diceEconomy.sales++; experienced.diceEconomy.saleGold += transaction.proceeds;
          for (const effect of transaction.effects) {
            const type = experienced.diceEconomy.byType[effect.type] ??= { purchased: 0, sold: 0, fused: 0 };
            type.sold++;
          }
          effectsByDieId.delete(transaction.dieId);
        } else if (transaction.type === 'dice_moved') {
          experienced.diceEconomy.moves++;
          if (transaction.source.area !== 'roster' && transaction.destination.area === 'roster')
            for (const effect of effectsByDieId.get(transaction.sourceDieId) ?? []) specialDieMetricFor(effect).rosterPlacements++;
        }
        else if (transaction.type === 'dice_fused') {
          experienced.diceEconomy.fusions++;
          for (const effect of transaction.effects) {
            const type = experienced.diceEconomy.byType[effect.type] ??= { purchased: 0, sold: 0, fused: 0 };
            type.fused++;
          }
          for (const ingredientId of transaction.ingredientIds) effectsByDieId.delete(ingredientId);
          const effects = transaction.effects.map(effect => effect.type);
          effectsByDieId.set(transaction.resultId, effects);
          if (transaction.destination.area === 'roster')
            for (const effect of effects) specialDieMetricFor(effect).rosterPlacements++;
        }
        if (transaction.type === 'life_restored') experienced.livesRestored += transaction.livesAfter - transaction.livesBefore;
        if (transaction.type === 'special_offer_selected' && transaction.offer)
          add(experienced.specialOffers, transaction.offer, 1);
        break;
      }
      case 'flame_changed': {
        const change = event.change;
        experienced.flameTimeline.push({ round: event.round, attempt: event.attempt, type: change.type, abandoned,
          ...('flame' in change ? { flame: change.flame } : {}) });
        if (change.type === 'activated') {
          add(experienced.flameActivations, change.flame, 1);
          const metric = metricFor(change.flame);
          metric.activations++;
          activeAttempts.set(change.flame, (activeAttempts.get(change.flame) ?? new Set()).add(attemptKey));
          const key = `${change.flame}:${attemptKey}`;
          activationCounts.set(key, (activationCounts.get(key) ?? 0) + 1);
          if (change.factor !== undefined) {
            metric.totalFactorApplications++;
            factorTotals.set(change.flame, (factorTotals.get(change.flame) ?? 0) + change.factor);
            metric.maximumAppliedFactor = Math.max(metric.maximumAppliedFactor ?? change.factor, change.factor);
          }
          metric.diagnostics.maxLeftDecay = Math.max(metric.diagnostics.maxLeftDecay, change.diagnostics?.leftDecayStep ?? 0);
          metric.diagnostics.maxStreak = Math.max(metric.diagnostics.maxStreak, change.diagnostics?.leftStreak ?? 0,
            change.diagnostics?.hotPotatoStreak ?? 0);
        }
        if (change.type === 'acquired') experienced.flameLifecycle.acquired++;
        else if (change.type === 'replaced') { experienced.flameLifecycle.acquired++; experienced.flameLifecycle.replaced++; }
        else if (change.type === 'stoked') experienced.flameLifecycle.stokedGold += change.amount;
        else if (change.type === 'bonfire_created') experienced.flameLifecycle.bonfires++;
        break;
      }
      case 'temper_changed':
        if (event.operation === 'earned') {
          experienced.temperEarned += event.amount;
          add(experienced.temperBySource, event.source as TemperSource, event.amount);
        } else {
          experienced.temperSpent += event.amount;
          add(experienced.temperSpentBySource, event.source as TemperSpendSource, event.amount);
        }
        break;
      case 'engulfment_attempted':
        if (event.success && !abandoned) {
          experienced.flameLifecycle.engulfed++;
          experienced.engulfments.push({
            fullCollectionEffectivePower: event.fullCollectionEffectivePower ?? event.offeringMultiplier,
            individualFlamePowers: (event.individualFlamePowers ?? []).map(item => ({
              flame: item.asset.flame, effectivePower: item.effectivePower,
            })),
            selectedInstanceIds: [...(event.selectedInstanceIds ?? event.flamesSnuffed.map(asset => asset.instanceId))],
            selectedEffectivePower: event.selectedEffectivePower ?? event.offeringMultiplier,
            earnedInfernoFactor: event.earnedInfernoFactor ?? 25,
          });
        }
        break;
      case 'charge_changed':
        if (event.operation === 'gain') experienced.charge.gains += Math.max(0, event.after - event.before);
        else if (event.operation === 'arm') experienced.charge.arms++;
        else if (event.operation === 'consume_reset') experienced.charge.consumes++;
        else if (event.operation === 'round_reset') experienced.charge.resets++;
        break;
      case 'flame_charge_generated': {
        const metric = metricFor(event.flame);
        metric.chargeRequested += event.requested ?? 0;
        metric.chargeGained += event.gained ?? 0;
        metric.chargeLostToCap += event.lostToCap ?? 0;
        const factorRequested = event.factorRequested ?? (event.before > 0
          ? (event.before + (event.requested ?? 0)) / event.before : 1);
        const factorApplied = event.factorApplied ?? (event.before > 0 ? event.after / event.before : 1);
        const factorLostToCap = event.factorLostToCap ?? Math.max(0, factorRequested - factorApplied);
        metric.chargeMultiplicativeEvents++;
        metric.chargeFactorRequestedTotal += factorRequested;
        metric.chargeFactorAppliedTotal += factorApplied;
        if (factorLostToCap > 0) metric.chargeCappedEvents++;
        experienced.charge.multiplicativeEvents++;
        experienced.charge.factorRequestedTotal += factorRequested;
        experienced.charge.factorAppliedTotal += factorApplied;
        if (factorLostToCap > 0) experienced.charge.cappedEvents++;
        break;
      }
      case 'flame_action': {
        const metric = metricFor(event.flame);
        if (event.action.type === 'lightning_strike') {
          metric.diagnostics.lightningHits += event.action.hitDieIds.length;
          metric.diagnostics.lightningMisses += event.action.predictions.length - event.action.hitDieIds.length;
        }
        if (event.action.type === 'burn_it_down') {
          metric.diagnostics.burnItDownUses++;
          metric.diagnostics.burnItDownSacrificeFractionTotal += event.action.fraction;
        }
        if (event.action.type === 'hot_potato_play') metric.diagnostics.maxStreak = Math.max(
          metric.diagnostics.maxStreak, event.action.streak);
        if (event.action.type === 'bribery_invested') {
          metric.diagnostics.briberyPurchases++;
          metric.diagnostics.briberyGoldSpent += event.action.amount;
          metric.diagnostics.briberyMaxStack = Math.max(metric.diagnostics.briberyMaxStack, event.action.pendingGold);
          metric.diagnostics.briberyMaxFactor = Math.max(metric.diagnostics.briberyMaxFactor, event.action.pendingFactor);
        }
        if (event.action.type === 'bribery_consumed') {
          metric.diagnostics.briberyPayoffHands++;
          metric.diagnostics.briberyMaxStack = Math.max(metric.diagnostics.briberyMaxStack, event.action.pendingGold);
          metric.diagnostics.briberyMaxFactor = Math.max(metric.diagnostics.briberyMaxFactor, event.action.factor);
        }
        break;
      }
      case 'flame_sequence': {
        const metric = metricFor(event.flame);
        if (event.advanced) metric.diagnostics.sequenceAdvances++;
        if (event.advanced && event.completed) metric.diagnostics.sequenceCompletions++;
        if (event.resetReason) metric.diagnostics.sequenceResets++;
        metric.diagnostics.maxSequenceProgress = Math.max(metric.diagnostics.maxSequenceProgress,
          event.advanced ? event.stepIndex + 1 : event.stepIndex);
        break;
      }
      case 'double_or_nothing': {
        const d = metricFor('doubleOrNothing').diagnostics;
        if (event.phase === 'offered') d.doubleOrNothingOffers++;
        if (event.phase === 'accepted') {
          d.doubleOrNothingAcceptances++;
          d.doubleOrNothingScoreSacrificed += event.scoreRemoved ?? event.packageScore;
        }
        if (event.phase === 'expired') d.doubleOrNothingExpirations++;
        if (event.phase === 'redeemed') d.doubleOrNothingRedemptions++;
        break;
      }
      case 'all_in': {
        const d = metricFor('allIn').diagnostics;
        if (event.phase === 'armed') d.allInArmed++;
        else if (event.phase === 'disarmed') break;
        else if (event.success) {
          d.allInSuccesses++;
          d.allInScoreRetained += event.packageScore ?? 0n;
        } else {
          d.allInFailures++;
          d.allInScoreRemoved += event.scoreRemoved ?? event.packageScore ?? 0n;
        }
        break;
      }
      case 'boss_state_changed': add(experienced.bossOutcomes, `${event.boss}:${event.change}`, 1); break;
      case 'hexer_lifecycle': addHexerEvent(experienced.hexer, event.event); break;
    }
  }
  for (const [flame, metric] of Object.entries(experienced.flames) as [Flame, FlameBalanceMetric][]) {
    metric.activeRounds = activeAttempts.get(flame)?.size ?? 0;
    metric.averageActivationsPerActiveRound = metric.activeRounds ? metric.activations / metric.activeRounds : 0;
    metric.maximumActivationsInOneRound = Math.max(0, ...[...activationCounts.entries()]
      .filter(([key]) => key.startsWith(`${flame}:`)).map(([, count]) => count));
    metric.averageAppliedFactor = metric.totalFactorApplications
      ? (factorTotals.get(flame) ?? 0) / metric.totalFactorApplications : null;
  }
  for (const metric of Object.values(experienced.specialDice)) if (metric)
    metric.purchaseRate = metric.offersShown ? metric.purchases / metric.offersShown : 0;
  const shares = ((experienced.largestHandShare as LargestHandShareSummary & { values?: number[] }).values ?? []);
  experienced.largestHandShare = { samples: shares.length, median: percentile(shares, .5), p90: percentile(shares, .9),
    maximum: shares.length ? Math.max(...shares) : null,
    over50Percent: shares.filter(share => share > .5).length, over80Percent: shares.filter(share => share > .8).length };
  const economy = auditEconomy(events, state, coverage);
  return {
    identity: { schemaVersion: start?.kind === 'run_started' ? start.schemaVersion : null,
      ruleset: start?.kind === 'run_started' ? start.ruleset : null,
      seed: start?.kind === 'run_started' ? start.seed : state?.seed ?? null,
      runMode: start?.kind === 'run_started' && start.runMode === 'scenario' ? 'scenario' : 'normal',
      scenarioId: start?.kind === 'run_started' ? start.scenarioId ?? null : state?.scenario?.id ?? null,
      scenarioVersion: start?.kind === 'run_started' ? start.scenarioVersion ?? null : state?.scenario?.version ?? null,
      scenarioName: start?.kind === 'run_started' ? start.scenarioName ?? null : state?.scenario?.name ?? null },
    coverage: { ...coverage, metricsComplete: coverage.complete },
    timelines: { count: Math.max(1, classification.timelineIds.length), abandonedRanges: classification.ranges },
    experienced,
    canonical: canonicalFromState(state, events, coverage),
    economy,
    items: auditItems(events, state, coverage),
    specialOfferRepetition: auditSpecialOfferRepetition(events, state, coverage),
  };
}

export const V2_SUMMARY_RUNSTATS_DEPENDENCIES = [
  'decision-time distributions',
  'detailed standalone and Boss score attribution',
  'counterfactual effect attribution beyond emitted score contributions',
] as const;
