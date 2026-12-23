import type {
  BossFaceMutation, BossType, ChallengeId, DiceRarity, DiceSlotRef, DieType, EngulfmentAssetRef, Flame, FlameInstanceId, GoldSource, GoldSpendSource, HandId, HandLevels, HandPlaySource,
  FlameSlotIndex, FlameStage, InfernoEvaluationState, InfernoRewardCategory, InfernoRewardOfferId,
  InfernoRewardRarity, Rarity, Rank, RunNodeType, ShopStage, SpecialOfferIdentity, SpecialOfferType,
  SpecialDieType, TemperSource, TemperSpendSource, ChargeGrowthRecord, ItemInstanceId, ItemRewardRequest, ItemRarity, ItemTarget, ItemType,
} from './types';
import type { RoundGoalBreakdown } from './goals';
import type { ExactDecimal, ExactScore } from './scoreMath';

export const RUN_HISTORY_V2_SCHEMA_VERSION = 35 as const;
export const RUN_HISTORY_V2_RULESET = 'dice-pips-hand-mult-v1' as const;

export interface RunHistoryV2Coverage {
  complete: boolean;
  firstRound: number;
  firstActionId: number;
  firstSeq: number;
}

export type FlameOrigin = 'ember' | 'bonfire' | 'charge' | 'boss' | 'special_offer' | 'external';
export type RollReason = 'initial_round' | 'warden_opening' | 'manual' | 'post_hand' | 'winning_settle'
  | 'live_cargo' | 'jumping_bean_followup' | 'juggler' | 'magician_return' | 'dare_devil' | 'shop' | 'other';

export interface RunHistoryV2Envelope {
  guardian?:boolean;
  nonQualifyingBattle?: true;
  participant?: import('./participantScope').ParticipantScope;
  seq: number;
  kind: RunHistoryV2Event['kind'];
  round: number;
  attempt: number;
  actionId: number;
  timelineId: number;
  parentSeq?: number;
}

export interface HistoryDieState {
  copiedFrom?: number;
  copiedEffects?: { type: SpecialDieType; level: number }[];
  blackMarketAppreciation?: number;
  dieId: number;
  owner: 'player' | 'boss';
  rosterSlot: number | null;
  effects?: import('./types').DieEffectInstance[];
  encounterId?: string;
  physicalFace: Rank;
  face: Rank;
  pips: number;
  bossMutation: BossFaceMutation | null;
  specialRuntime?: import('./types').DieRoundRuntime;
}

export interface PipsContribution {
  exactHalfPips?: string;
  source: 'die_base' | 'special_die' | 'team_player';
  amount: number;
  occurrenceId?: string;
  dieId?: number;
  face?: Rank;
  role?: 'selected' | 'hitchhiker';
  sourceDieIds?: number[];
  effectType?: SpecialDieType;
}

export interface MultContribution {
  source: 'hand';
  factor: number;
  before: number;
  after: number;
  stacks?: number;
}

export interface XMultContribution {
  sourceId: Flame | 'charge' | 'littleInferno' | BossType | SpecialOfferType | 'other';
  origin: FlameOrigin;
  factor: number;
  sourceInstanceId?: FlameInstanceId;
  dieId?: number;
  input?: number;
  diagnostics?: import('./types').FlameActivationDiagnostics;
  /** Counterfactual factors attributing a consumed shared Charge factor to its producing Flames. */
  chargeSources?: { flame: Flame; instanceId?: FlameInstanceId; origin?: Exclude<FlameOrigin, 'charge' | 'boss' | 'special_offer' | 'external'>;
    attributed?: number; factor: number }[];
  /** Authoritative ordered inputs for counterfactual replay of a consumed Charge factor. */
  chargeReplay?: {
    flames: { instanceId: FlameInstanceId; flame: Flame; investedGold: number }[];
    events: ChargeGrowthRecord[];
  };
}

export type HandSideEffect =
  | { type: 'gold'; source: GoldSource; amount: number; dieId?: number }
  | { type: 'gold_spent'; source: GoldSpendSource; amount: number; dieId?: number }
  | { type: 'double_time'; dieId: number; succeeded: boolean }
  | { type: 'special_die'; dieId: number; dieType: import('./types').SpecialDieType; effectInstanceId: string; detail: string;
      invocationBefore?: number; invocationAfter?: number }
  | { type: 'charge'; operation: 'gain' | 'consume_reset' | 'arm' | 'disarm'; before: number; after: number; source?: Flame }
  | { type: 'flame_activation'; flame: Flame; origin: FlameOrigin; dieId?: number; factor?: number }
  | { type: 'free_play'; dieId: number; rerollEventId: string; pipsMultiplier?: number }
  | { type: 'sustainable'; dieId: number; hand: HandId; chargesRemaining: number }
  | { type: 'conjoined'; dieId: number; hand: HandId }
  | { type: 'boss_state'; boss: BossType; change: string; amount?: number | ExactScore;
    hand?: HandId; hands?: HandId[]; dieIds?: number[]; state?: string };

export interface RunStartedEvent extends RunHistoryV2Envelope {
  rulesRevision?: import('./rulesRevision').RulesRevision;
  kind: 'run_started';
  schemaVersion: typeof RUN_HISTORY_V2_SCHEMA_VERSION;
  ruleset: typeof RUN_HISTORY_V2_RULESET;
  randomRuleset: 'addressed-v1';
  gameVersion?: string;
  seed: string;
  initialLives: number;
  initialGold: number;
  initialTemper?: number;
  initialHandLevels: HandLevels;
  runMode?: 'scenario';
  scenarioId?: string;
  scenarioVersion?: number;
  scenarioName?: string;
}

export interface ChapterStartedEvent extends RunHistoryV2Envelope {
  kind: 'chapter_started';
  merchantRound?:number;
  kingdom?: import('./kingdoms').KingdomId;
  treasury?: import('./treasuries').TreasuryId;
  finalTrial?: import('./kingdoms').Kingdom['trial'];
  chapter: number;
  miniBoss: BossType;
  boss: BossType;
}

export interface RoundAttemptStartedEvent extends RunHistoryV2Envelope {
  kind: 'round_attempt_started';
  kingdom?: import('./kingdoms').KingdomId;
  treasury?: import('./treasuries').TreasuryId;
  chapter: number;
  chapterRound: number;
  retry: boolean;
  target: Omit<RoundGoalBreakdown, 'chapter' | 'localRound'>;
  boss: BossType | null;
  lives: number;
  dice: HistoryDieState[];
  flames?: Array<{ instanceId: FlameInstanceId; type: Flame; investedGold: number; stage: FlameStage }>;
}

export interface RollResult {
  dieId: number;
  beforePhysicalFace: Rank;
  afterPhysicalFace: Rank;
  beforeFace: Rank;
  afterFace: Rank;
  previousFaceExcluded: boolean;
  /** Earlier rolls may also include metadata for the former single-rank bias. */
  weighted: null | { destinationWeight: number; sourceFace?: Rank; stacks?: number;
    selectedNumber?: Rank; matchingPhysicalFaces?: number };
  magneticAnchorIds: number[];
  controller: import('./resolution').RollController;
  controllerDieId?: number;
  locked?: boolean;
  intercepted?: boolean;
}

export type RollEffect =
  | { type: 'charge'; source: Flame; before: number; after: number }
  | { type: 'flame_activation'; flame: Flame; origin: FlameOrigin; dieIds: number[] }
  | { type: 'boss'; boss: BossType; change: string; dieIds: number[] }
  | { type: 'special_die'; dieId: number; dieType: import('./types').SpecialDieType; effectInstanceId: string; detail: string;
      invocationBefore?: number; invocationAfter?: number };

export interface RollBatchEvent extends RunHistoryV2Envelope {
  kind: 'roll_batch';
  reason: RollReason;
  context: 'gameplay' | 'settle' | 'warden_setup' | 'shop' | 'flame_selection';
  dieIds: number[];
  heldDieIds: number[];
  results: RollResult[];
  spend: null | { normalCharges: number; carePackageCharges: number; remaining: number; flywheelDieIds?: number[] };
  effects: RollEffect[];
}

export interface HandScoredEvent extends RunHistoryV2Envelope {
  kind: 'hand_scored';
  scorePackageId: string;
  rootPlayId: string;
  parentPlayId: string | null;
  hand: HandId;
  level: number;
  playSource: HandPlaySource;
  selectedDice: number[];
  scoringDice: (HistoryDieState & { role: 'selected' | 'hitchhiker' })[];
  scoreOccurrences: {
    id: string;
    rootId: string;
    dieId: number;
    cause: import('./resolution').ScoreOccurrenceCause;
    originallySelected: boolean;
    playerSelected: boolean;
    additional: boolean;
    suppressedEffects: import('./resolution').ScoreEffectSuppression[];
  }[];
  consumed: boolean;
  score: {
    infernoMultiplier?: ExactScore;
    exactHalfPips?: string;
    finalPips: number;
    handMult: number;
    finalMult: number;
    finalXMult: number;
    bossFactor: number;
    /** Only recorded when Quicken applies to this competitive Hand. */
    quicken?: number;
    raw: ExactDecimal;
    awarded: ExactScore;
    rounding: { mode: 'nearest_integer'; delta: ExactDecimal };
  };
  roundScore: { before: ExactScore; afterAward: ExactScore; after: ExactScore };
  pipsContributions: PipsContribution[];
  resolvedDicePips: import('./types').ResolvedDiePips[];
  multContributions: MultContribution[];
  xMultContributions: XMultContribution[];
  sideEffects: HandSideEffect[];
}

export interface ShopVisitStartedEvent extends RunHistoryV2Envelope {
  kind: 'shop_visit_started';
  shopVisitId: number;
  reason: 'normal' | 'bust' | 'bad_dream';
  initialStage: ShopStage;
}

/** One whole-die activation, including automatic and On Command uses outside a Play or Roll batch. */
export interface SpecialDieActivatedEvent extends RunHistoryV2Envelope {
  kind: 'special_die_activated';
  dieId: number;
  dieType: SpecialDieType;
  effectInstanceId: string;
  level: number;
  context: 'hand' | 'roll' | 'command' | 'other';
  effectCause: string;
  detail: string;
  invocationBefore?: number;
  invocationAfter?: number;
}

export interface FetchTargetChangedEvent extends RunHistoryV2Envelope {
  kind: 'fetch_target_changed';
  reason: import('./fetchTarget').FetchRetargetReason;
  previous: { dieId: number; physicalFace: Rank } | null;
  target: { dieId: number; physicalFace: Rank } | null;
}

export interface ShopStageChangedEvent extends RunHistoryV2Envelope {
  kind: 'shop_stage_changed';
  shopVisitId: number;
  from: ShopStage;
  to: ShopStage;
}

export interface TrainingSessionStartedEvent extends RunHistoryV2Envelope {
  kind: 'training_session_started';
  shopVisitId: number;
  leftLevelsAtEntry: Record<import('./types').LeftHandId, number>;
  rightLevelsAtEntry: Record<import('./types').RightHandId, number>;
  leftBaseline: number;
  rightBaseline: number;
}

export interface TeamTrainingAppliedEvent extends RunHistoryV2Envelope {
  kind: 'team_training_applied';
  offerId: number;
  levelsBefore: HandLevels;
  levelsAfter: HandLevels;
}

export interface ShopVisitCompletedEvent extends RunHistoryV2Envelope {
  kind: 'shop_visit_completed';
  shopVisitId: number;
  stage: ShopStage;
  progression: 'next_round' | 'retry_round' | 'next_chapter' | 'time_machine';
}

export interface EngulfmentOfferingTelemetry {
  asset: EngulfmentAssetRef;
}

export interface EngulfmentEvidenceRoundTelemetry {
  round: number;
  attempt: number;
  timelineId: number;
  handCount: number;
  multiplier: number;
}

export interface EngulfmentAttemptedEvent extends RunHistoryV2Envelope {
  kind: 'engulfment_attempted';
  shopVisitId: number;
  attemptNumber: 1;
  infernoLevelBefore: number;
  infernoLevelAfter: number;
  infernoMultiplierBefore: ExactScore;
  infernoMultiplierAfter: ExactScore;
  engulfmentCountBefore: number;
  engulfmentCountAfter: number;
  offerings: EngulfmentOfferingTelemetry[];
  evidenceRounds: EngulfmentEvidenceRoundTelemetry[];
  offeringMultiplier: number;
  fullCollectionEffectivePower: number;
  individualFlamePowers: { asset: EngulfmentAssetRef; effectivePower: number }[];
  selectedInstanceIds: FlameInstanceId[];
  selectedEffectivePower: number;
  earnedInfernoFactor: number;
  requiredMultiplier: number;
  success: boolean;
  overqualification: number;
  left: { levelsBefore: { hand: HandId; level: number }[]; average: number; unifiedLevel: number };
  right: { levelsBefore: { hand: HandId; level: number }[]; average: number; unifiedLevel: number };
  flamesSnuffed: EngulfmentAssetRef[];
  questForfeited: boolean;
  forfeitedQuestId?: ChallengeId;
  returnedToShop: true;
}

export interface ShopOffersPresentedEvent extends RunHistoryV2Envelope {
  kind: 'shop_offers_presented';
  pool: 'dice' | 'flame' | 'special_offer';
  itemReward?: Pick<ItemRewardRequest, 'source' | 'allowance'>;
  reason: 'initial' | 'reroll' | 'reward';
  /** Present for normal-Shop Dice impressions so transactions can be joined to one persistent visit. */
  shopVisitId?: number;
  offers: { id: number; contentId: DieType | Flame | SpecialOfferType | ItemType; rarity: Rarity | DiceRarity;
    price?: number; identity?: SpecialOfferIdentity }[];
  repetition?: {
    screenOrdinal: number;
    excluded: { unselected: SpecialOfferIdentity[]; accepted: SpecialOfferIdentity[] };
    relaxed: { unselected: SpecialOfferIdentity[]; accepted: SpecialOfferIdentity[] };
    generationFallbacks: { family: number; rarity: number };
  };
}

export type ShopTransaction =
  | { type: 'gold_earned'; source: GoldSource; amount: number; itemSale?: import('./types').ItemSaleReceipt }
  | { type: 'round_payout'; treasury?: import('./types').RoundSummary['treasury']; sources: Partial<Record<GoldSource, number>>; total: number }
  | { type: 'gold_spent'; source: GoldSpendSource; amount: number }
  | { type: 'dice_purchased'; shopVisitId: number; offerId: number; dieId: number; dieType: SpecialDieType; level: number;
      rarity: DiceRarity; listedPrice: number; pricePaid: number; destination: DiceSlotRef }
  | { type: 'dice_sold'; dieId: number; effects: import('./types').DieEffectInstance[]; source: DiceSlotRef;
      componentSalvage: number; complexityPremium: number; vintageAppreciation: number; blackMarketAppreciation?: number; cursedLiability?: number;
      proceeds: number }
  | { type: 'dice_moved'; source: DiceSlotRef; destination: DiceSlotRef; sourceDieId: number; destinationDieId: number | null }
  | { type: 'dice_fused'; ingredientIds: [number, number]; resultId: number; destination: DiceSlotRef;
      effects: import('./types').DieEffectInstance[]; temperCost: string; forgeRating: string; operation: 'fusion' | 'forge';
      normalCost?: string; combinedHollowLevel?: number; discountDivisor?: string;
      rounding?: { mode: 'ceiling'; numerator: string; denominator: string; roundedCost: string;
        adjustmentNumerator: string } }
  | { type: 'dice_offers_rerolled'; cost: number; oldOfferIds: number[]; newOfferIds: number[]; rerollCount: number }
  | { type: 'training'; shopVisitId: number; hand: HandId; family: import('./types').HandSection; fromLevel: number; toLevel: number;
      frozenBaseline: number; relativeTier: number; normalPrice: number | null; cost: number;
      waivedByOnTheHouse: boolean; purchaseCount: number }
  | { type: 'life_restored'; cost: number; livesBefore: number; livesAfter: number }
  | { type: 'item_reward_completed'; source: ItemRewardRequest['source']; screenOrdinal: number;
      claimedOfferIds: number[]; reason: 'claimed' | 'skipped' }
  | { type: 'special_offer_selected'; source?: ItemRewardRequest['source']; offerId?: number; identity: SpecialOfferIdentity; screenOrdinal: number;
      offer?: SpecialOfferType; itemType?: ItemType; rarity: Rarity | ItemRarity; hand?: HandId };

export interface ShopTransactionEvent extends RunHistoryV2Envelope {
  kind: 'shop_transaction';
  transaction: ShopTransaction;
}

export type FlameChange =
  | { type: 'acquired' | 'replaced'; flame: Flame; instanceId: FlameInstanceId; slot: FlameSlotIndex;
      replaced?: { instanceId: FlameInstanceId; flame: Flame; stage: FlameStage; investedGold: number }; rarity: Rarity }
  | { type: 'skipped' }
  | { type: 'stoked'; flame: Flame; instanceId: FlameInstanceId; slot: FlameSlotIndex; amount: number; from: number; to: number }
  | { type: 'bonfire_created'; flame: Flame; instanceId: FlameInstanceId; slot: FlameSlotIndex }
  | { type: 'activated'; flame: Flame; instanceId: FlameInstanceId; slot: FlameSlotIndex; origin: FlameOrigin;
      factor?: number; diagnostics?: import('./types').FlameActivationDiagnostics };

export interface FlameChangedEvent extends RunHistoryV2Envelope {
  kind: 'flame_changed';
  change: FlameChange;
}

export interface ChargeChangedEvent extends RunHistoryV2Envelope {
  kind: 'charge_changed';
  operation: 'gain' | 'arm' | 'disarm' | 'consume_reset' | 'round_reset';
  before: number;
  after: number;
  source?: Flame;
  sourceInstanceId?: FlameInstanceId;
  dieIds: number[];
}

export interface BossStateChangedEvent extends RunHistoryV2Envelope {
  kind: 'boss_state_changed';
  kingdom?: import('./kingdoms').KingdomId;
  treasury?: import('./treasuries').TreasuryId;
  boss: BossType;
  change: 'started' | 'cleared' | 'state' | 'warden_target' | 'warden_unlock' | 'warden_release' | 'face'
    | 'called' | 'target' | 'requested' | 'remained' | 'caught';
  hand?: HandId;
  hands?: HandId[];
  dieIds: number[];
  amount?: number | ExactScore;
  state?: string;
}

export interface FlameChargeGeneratedEvent extends RunHistoryV2Envelope {
  kind: 'flame_charge_generated';
  flame: Flame;
  sourceInstanceId: FlameInstanceId;
  order: number;
  factorRequested: number;
  factorApplied: number;
  maxCharge: number;
  factorLostToCap: number;
  /** Derived additive deltas retained for compatibility; never authoritative attribution. */
  requested?: number;
  gained?: number;
  lostToCap?: number;
  before: number;
  after: number;
  diagnostics?: import('./types').FlameActivationDiagnostics;
}

export interface FlameRuntimeChangedEvent extends RunHistoryV2Envelope {
  kind: 'flame_runtime_changed';
  flame: Flame;
  change: 'sequence_stage' | 'streak_reset';
  hand?: HandId;
  from?: import('./types').HandFamilyFlameStage | number;
  to?: import('./types').HandFamilyFlameStage | number;
  reason: 'setup_play' | 'payoff_play' | 'scorecard_refresh' | 'marathon_reuse' | 'right_play';
}

export interface FlameSequenceEvent extends RunHistoryV2Envelope {
  kind: 'flame_sequence';
  flame: 'hotStreak' | 'topDown' | 'countDown';
  stepIndex: number;
  requiredHandBefore: HandId | null;
  playedHand: HandId | null;
  advanced: boolean;
  factorApplied?: number;
  newRequiredHand: HandId | null;
  completed: boolean;
  resetReason?: 'scorecard_refresh';
  playSource?: HandPlaySource;
}

export type FlameActionDetail =
  | { type: 'burn_it_down'; scoreSacrificed: ExactScore; target: ExactScore; fraction: number;
      chargeBefore: number; chargeRequested: number; chargeGained: number; useCount: number }
  | { type: 'grease_the_engine'; cost: number; goldBefore: number; goldAfter: number; useCount: number;
      chargeRequested: number; chargeGained: number }
  | { type: 'grease_invested'; amount: number; source: 'on_command' | 'greedy_shared_spend';
      goldSpentThisRound: number; goldBefore: number; goldAfter: number; chargeBefore: number; chargeAfter: number;
      chargeRequested: number; chargeGained: number; armed?: boolean }
  | { type: 'lightning_strike'; predictions: { dieId: number; predictedOutcome: import('./types').DieOutcomeIdentity;
      actualOutcome: import('./types').DieOutcomeIdentity; hit: boolean }[]; hit: boolean; hitDieIds: number[];
      normalRerollsSpent: number; carePackageRerollsSpent: number; perPredictionFactor: number;
      combinedFactorRequested: number; combinedFactorApplied: number; chargeBefore: number; chargeAfter: number;
      chargeGained: number }
  | { type: 'hot_potato_play'; targetBefore: number; played: boolean; streak: number;
      chargeRequested: number; chargeGained: number; targetAfter: number | null }
  | { type: 'dare_activated'; dareCount: number; dieIds: number[]; storedFactor: number }
  | { type: 'dare_payoff'; dareCount: number; hand: HandId; factor: number }
  | { type: 'bribery_invested'; amount: number; xMultPerGold: number; goldSpentThisRound: number; pendingGold: number;
      pendingFactor: number; goldBefore: number; goldAfter: number }
  | { type: 'bribery_consumed'; hand: HandId; pendingGold: number; factor: number }
  | { type: 'bribery_round_reset'; spentGold: number; pendingGold: number };

export interface FlameActionEvent extends RunHistoryV2Envelope {
  kind: 'flame_action';
  flame: Flame;
  action: FlameActionDetail;
}

export interface ScorePackageCompletedEvent extends RunHistoryV2Envelope {
  kind: 'score_package_completed';
  packageId: string;
  rootPlayId: string;
  hand: HandId;
  initiatingSource: HandPlaySource;
  score: ExactScore;
  playIds: string[];
  allIn: boolean;
  doubleOrNothingRedemption: boolean;
}

export interface ScorePackageRemovedEvent extends RunHistoryV2Envelope {
  kind: 'score_package_removed';
  packageId: string;
  reason: 'double_or_nothing' | 'all_in_failure';
  amount: ExactScore;
  roundScoreBefore: ExactScore;
  roundScoreAfter: ExactScore;
}

export interface DoubleOrNothingEvent extends RunHistoryV2Envelope {
  kind: 'double_or_nothing';
  phase: 'offered' | 'accepted' | 'expired' | 'ignored' | 'redeemed';
  packageId: string;
  hand: HandId;
  packageScore: ExactScore;
  factor: number;
  roundScore: ExactScore;
  target: ExactScore;
  handReopened?: boolean;
  scoreRemoved?: ExactScore;
  clearedRound?: boolean;
  playsToRedemption?: number;
}

export interface AllInEvent extends RunHistoryV2Envelope {
  kind: 'all_in';
  phase: 'armed' | 'disarmed' | 'resolved';
  hand?: HandId;
  packageId?: string;
  factor: number;
  packageScore?: ExactScore;
  prePackageRoundScore?: ExactScore;
  temporaryRoundScore?: ExactScore;
  success?: boolean;
  scoreRemoved?: ExactScore;
}

export interface UltimateTargetsChangedEvent extends RunHistoryV2Envelope {
  kind: 'ultimate_targets_changed';
  targets: HandId[];
  reason: 'acquired' | 'training' | 'whistle' | 'playbook' | 'focus' | 'team_training' | 'engulfment' | 'round_start' | 'retry';
}

export interface BenchWarmerTargetChangedEvent extends RunHistoryV2Envelope {
  kind: 'bench_warmer_target_changed';
  target: HandId;
  reason: UltimateTargetsChangedEvent['reason'];
}

export interface TemperChangedEvent extends RunHistoryV2Envelope {
  kind: 'temper_changed';
  operation: 'earned' | 'spent';
  source: TemperSource | TemperSpendSource;
  amount: number;
  balance: number;
  shopVisitId: number | null;
}

export interface InfernoEvaluatedEvent extends RunHistoryV2Envelope {
  kind: 'inferno_evaluated';
  evaluation: InfernoEvaluationState;
}

export interface InfernoSuspensionChangedEvent extends RunHistoryV2Envelope {
  kind: 'inferno_suspension_changed';
  suspended: boolean;
  reason: 'collection_insufficient' | 'new_flame_acquired';
  flame?: Flame;
  instanceId?: FlameInstanceId;
}

export interface InfernoRewardOfferedEvent extends RunHistoryV2Envelope {
  kind: 'inferno_reward_offered';
  screenNumber: number;
  offers: { id: InfernoRewardOfferId; name: string; category: InfernoRewardCategory;
    rarity: InfernoRewardRarity; recycled: boolean }[];
}

export interface InfernoRewardClaimedEvent extends RunHistoryV2Envelope {
  kind: 'inferno_reward_claimed';
  screenNumber: number;
  offerId: InfernoRewardOfferId;
  name: string;
  category: InfernoRewardCategory;
  rarity: InfernoRewardRarity;
  effect: string;
  recycled: boolean;
  deferredOfferIds: InfernoRewardOfferId[];
}

export interface ScorecardRefreshedEvent extends RunHistoryV2Envelope {
  kind: 'scorecard_refreshed';
  refreshedHands: HandId[];
}

export interface RoundAttemptFinishedEvent extends RunHistoryV2Envelope {
  kind: 'round_attempt_finished';
  kingdom?: import('./kingdoms').KingdomId;
  treasury?: import('./treasuries').TreasuryId;
  outcome: 'cleared' | 'bust';
  score: ExactScore;
  target: ExactScore;
  boss: BossType | null;
  livesBefore: number;
  livesAfter: number;
}

export interface CheckpointRestoredEvent extends RunHistoryV2Envelope {
  kind: 'checkpoint_restored';
  reason: 'bust' | 'retreat' | 'bad_dream' | 'time_travel';
  fromTimelineId: number;
  toTimelineId: number;
  abandonedFromSeq: number;
  abandonedThroughSeq: number;
  canonicalRound: number;
  canonicalAttempt: number;
  /** Persistent build/economy events retained across a progression-only relocation. */
  retainedSeqs?: number[];
  relocation?: 'chapter_start' | 'post_r3_shop';
  itemSource?: 'timeMachine';
  /** Declares that relocation changed progression only; the live build remains authoritative. */
  preservedState?: 'current_build' | 'chapter_opening';
  /** Canonical copies of persistent side effects from otherwise rewound hand events. */
  retainedHandSideEffects?: { sourceSeq: number; sideEffects: HandSideEffect[] }[];
  /** Persistent Care Package spending from otherwise rewound roll events. */
  retainedCarePackageSpends?: { sourceSeq: number; charges: number }[];
}

/** Committed contract transitions and objective progress survive Round rewinds. */
export interface QuestLifecycleEvent extends RunHistoryV2Envelope {
  kind: 'quest_lifecycle';
  questId: string;
  character: import('./characters').OrdinaryCharacter;
  stage: import('./quests').QuestStage;
  hunt?: {type:'capture'; hand: HandId; round:number} | {type:'decision'; decision:'replace'|'sell'|'leave'; round:number} | {type:'delivery'; itemIds:number[]};
  issuedDice?: number[];
  surrenderedDice?: number[];
  collection?: {required:number; owned:number; delivered:number};
  offer?: Pick<import('./quests').QuestTerms, 'objective' | 'requirements' | 'highRisk' | 'expectedGold'> & ({ allowance: 1 | 2 | 3 } | { rewardBasis: 'deliveredPelts' });
  progress: Record<string, number>;
  settlementId?: string;
  failure?: string;
  gold?: number;
}

/** Durable Hexer diagnostics. Probabilities are intentionally exposed only in exported history/debug surfaces. */
export interface HexerLifecycleEvent extends RunHistoryV2Envelope {
  kind: 'hexer_lifecycle';
  event: import('./types').HexerEventRecord;
}

/** Authoritative consumable lifecycle; final export presentation expands in Phase 4. */
export interface ItemLifecycleEvent extends RunHistoryV2Envelope {
  kind: 'item_lifecycle';
  itemId: ItemInstanceId;
  itemType: ItemType;
  rarity: ItemRarity;
  transition: 'acquired' | 'replaced' | 'activated' | 'applied' | 'resolved' | 'expired';
  source?: ItemRewardRequest['source'] | 'itemStockpile' | 'hunt' | 'merchant' | 'development';
  slot?: number;
  discardedItem?: { itemId: ItemInstanceId; itemType: ItemType; rarity: ItemRarity };
  target?: ItemTarget;
  details?: Record<string, string | number | boolean | null>;
}

export interface ItemInventoryChangedEvent extends RunHistoryV2Envelope {
  kind: 'item_inventory_changed';
  change: 'capacity_upgraded';
  source: 'biggerBackpack' | 'development';
  beforeCapacity: number;
  afterCapacity: number;
}

export interface RunFinishedEvent extends RunHistoryV2Envelope {
  kind: 'run_finished';
  outcome: 'lost' | 'completed';
  finalChapter: number;
  finalRound: number;
  finalBoss: BossType | null;
  score: ExactScore;
  target: ExactScore;
  finalHandLevels: HandLevels;
}

export interface ErrorEvent extends RunHistoryV2Envelope {
  kind: 'error';
  code: 'resolution_error';
  detail: string;
}

export interface MapTransitionV2Event extends RunHistoryV2Envelope {
  kind: 'map_transition';
  fromNode: string | null;
  toNode: string;
  nodeType: RunNodeType;
  direction: 'forward' | 'backward';
}

export interface MerchantEvent extends RunHistoryV2Envelope {
  kind:'merchant_visit'; chapter:number; generation:number; operation:'arrived'|'bought'|'sold'|'refreshed'|'departed';
  offers: { type:ItemType; price:number; sold:boolean; specialty:boolean }[];
  balance:number; paidRefreshes:number; favor:number; itemId?:number; outgoingId?:number; offerId?:number; price?:number;
}
export interface InfernoVisitEvent extends RunHistoryV2Envelope {
  kind: 'chapter_inferno'; chapter: number;
  step: 'arrived' | 'evaluated' | 'declined' | 'gift' | 'completed';
  power?: number; tier?: number; flameInstanceId?: number;
}
export interface CompetitiveSettlementEvent extends RunHistoryV2Envelope {
  kind: 'battle_settled';
  equippedCurse?: boolean;
  settlement: import('./runBattle').BattleReceipt;
}

export interface ContrabandEvent extends RunHistoryV2Envelope {
  kind: 'contraband';
  operation: 'detected'|'evaded'|'failed escape'|'attack'|'surrender'|'confiscation'|'repossession';
  removed?: number[];
}
export type RunHistoryV2Event = ContrabandEvent | CompetitiveSettlementEvent | InfernoVisitEvent | MerchantEvent | RunStartedEvent | ChapterStartedEvent | RoundAttemptStartedEvent | RollBatchEvent
  | HandScoredEvent | SpecialDieActivatedEvent | FetchTargetChangedEvent | ShopVisitStartedEvent | ShopStageChangedEvent | TrainingSessionStartedEvent | TeamTrainingAppliedEvent | ShopVisitCompletedEvent
  | ShopOffersPresentedEvent | ShopTransactionEvent | TemperChangedEvent | FlameChangedEvent | ChargeChangedEvent | FlameChargeGeneratedEvent
  | EngulfmentAttemptedEvent | InfernoEvaluatedEvent | InfernoSuspensionChangedEvent
  | InfernoRewardOfferedEvent | InfernoRewardClaimedEvent
  | BossStateChangedEvent | UltimateTargetsChangedEvent | BenchWarmerTargetChangedEvent | FlameRuntimeChangedEvent | FlameSequenceEvent | ScorecardRefreshedEvent | RoundAttemptFinishedEvent
  | FlameActionEvent
  | ScorePackageCompletedEvent | ScorePackageRemovedEvent | DoubleOrNothingEvent | AllInEvent
  | QuestLifecycleEvent | HexerLifecycleEvent | ItemLifecycleEvent | ItemInventoryChangedEvent | CheckpointRestoredEvent | RunFinishedEvent | ErrorEvent | MapTransitionV2Event;

type EnvelopeKeys = Exclude<keyof RunHistoryV2Envelope, 'kind'>;
export type RunHistoryV2EventInput = RunHistoryV2Event extends infer Event
  ? Event extends RunHistoryV2Event ? Omit<Event, EnvelopeKeys> & { parentSeq?: number } : never
  : never;
