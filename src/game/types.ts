import type { RollReason, RunHistoryV2Coverage, RunHistoryV2Event } from './runHistoryV2';
import type { DebugTraceState } from './debugTrace';
import type { ExactDecimal, ExactScore } from './scoreMath';

export type Rank = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9;
export type StandardRank = 1 | 2 | 3 | 4 | 5 | 6;
export type Rarity = 'common' | 'uncommon' | 'rare';
export type BigBossType = 'magician' | 'juggler' | 'caller' | 'warden' | 'marathon' | 'fly' | 'snakeEyes' | 'infected';
export type MiniBossType = 'capitalReturn' | 'neglected'
  | 'tightrope' | 'crawler' | 'quickdraw' | 'pendulum';
/** Retained only so old history/save payloads can still be inspected. New runs never schedule Mugger. */
export type LegacyBossType = 'mugger';
export type BossType = BigBossType | MiniBossType | LegacyBossType | 'archive' | 'foundry';
export type MidpointMechanic = MiniBossType | 'juggler' | 'archive' | 'foundry';
export interface ChapterPlan {
  merchantRound?: number;
  presenterOrder?: import('./characters').ChapterCharacter[];
  displacedOpening?: boolean;
  chapterNumber: number;
  miniBoss: MidpointMechanic;
  treasury?: import('./treasuries').TreasuryId;
  boss: BigBossType | 'pendulum';
  kingdom?: import('./kingdoms').KingdomId;
}
export type RunNodeType = 'normal_round' | 'treasury_round' | 'mini_boss_round' | 'boss_round' | 'shop' | 'flame_selection' | 'special_offer';
export type Flame =
  | 'ultimate' | 'minigun' | 'hailMary' | 'fullOfGrace'
  | 'momentum' | 'thirdRail' | 'jumpStart' | 'powerSurge'
  | 'speedDemon' | 'sixPack' | 'fluxCapacitor'
  | 'fatCat' | 'vineyard' | 'fetch' | 'targetPractice'
  | 'hotStreak' | 'lowball' | 'straightShooter' | 'doubleDown'
  | 'threesCompany' | 'boxSet' | 'missingPair' | 'oneShort'
  | 'potentialEnergy' | 'allHandsOnDeck' | 'casual' | 'freeRealEstate'
  | 'heavyHitters' | 'frankenstein' | 'highRoller' | 'cleanSweep'
  | 'benchWarmer' | 'epinephrine' | 'punchCard' | 'blackHole'
  | 'assemblyLine' | 'gymBros'
  | 'burnItDown' | 'greaseTheEngine' | 'lightningStrike' | 'hotPotatoClock' | 'dareDevil'
  | 'doubleOrNothing' | 'allIn' | 'topDown' | 'countDown' | 'bribery';
export type FlameInstanceId = number;
export type FlameStage = 'ember' | 'bonfire';
export type FlameSlotIndex = 0 | 1 | 2 | 3 | 4;
export interface FlameInstance {
  instanceId: FlameInstanceId;
  type: Flame;
  investedGold: number;
  stage: FlameStage;
}
export type FlameSlots = [FlameInstance | null, FlameInstance | null, FlameInstance | null, FlameInstance | null, FlameInstance | null];
export type DieId = number;
export type SpecialDieType =
  | 'basic' | 'bonus' | 'workout' | 'vintage' | 'golden'
  | 'hitchhiker' | 'weighted' | 'clockwork' | 'magnetic' | 'jackpot'
  | 'teamPlayer' | 'loneWolf' | 'tank' | 'freePlay'
  | 'mirror' | 'missingLink' | 'doubleTime' | 'jumpingBean'
  | 'chameleon' | 'flywheel' | 'magic' | 'conjoined' | 'furnace' | 'sustainable'
  | 'liveCargo' | 'heavyCargo' | 'fragileCargo' | 'blackMarket' | 'bootleg' | 'kingpin'
  | 'jealous' | 'brittle' | 'greedy' | 'hollow' | 'pandora' | 'diminished';
export type DieType = 'normal' | SpecialDieType;
export type DieEffectInstanceId = string;
export type DiceRarity = 'common' | 'uncommon' | 'rare' | 'legendary';
export type HandId =
  | 'ones' | 'twos' | 'threes' | 'fours' | 'fives' | 'sixes' | 'sevens' | 'eights' | 'nines'
  | 'odds' | 'evens' | 'chance'
  | 'pair' | 'twoPair' | 'miniStraight' | 'threeKind' | 'oddStraight' | 'evenStraight'
  | 'smallStraight' | 'threePair' | 'fullHouse' | 'fourKind' | 'wideStraight'
  | 'doubleTriple' | 'largeStraight' | 'fullerHouse' | 'fiveKind' | 'xlStraight' | 'sixKind';
export type ItemType =
  | 'littleInferno' | 'batteryPack' | 'emergencyPack' | 'refreshment' | 'rewinder' | 'escapeRope'
  | 'cherryBomb' | 'lifeInsurance' | 'hotIron' | 'discountCard' | 'growthHormone' | 'cloneMachine'
  | 'andresHammer' | 'infernoLure' | 'hexerLure' | 'firewood'
  | 'playbook' | 'whistle' | 'fairyInABottle' | 'taxEvasion' | 'silencer' | 'timeMachine' | 'pelt';
export type ItemInstanceId = number;
export type ItemRarity = DiceRarity;
export type ItemEnvironment = 'round' | 'shop';
export type ItemTargetKind = 'hand' | 'die' | 'ember';
export type ItemTarget =
  | { kind: 'hand'; hand: HandId }
  | { kind: 'die'; dieId: DieId }
  | { kind: 'ember'; flameInstanceId: FlameInstanceId };
export type ItemActiveState =
  | { kind: 'littleInferno'; hand: HandId; factor: 5 }
  | { kind: 'lifeInsurance' }
  | { kind: 'hotIron' }
  | { kind: 'playbook' }
  | { kind: 'taxEvasion'; roundsRemaining: number }
  | { kind: 'discountCard'; shopVisitId: number }
  | { kind: 'andresHammer' }
  | { kind: 'infernoLure'; factor: 1.65 }
  | { kind: 'hexerLure'; simulatedRounds: 5 };
export interface ItemInstance {
  id: ItemInstanceId;
  type: ItemType;
  state: 'held' | 'active';
  active: ItemActiveState | null;
}
export interface ItemInventory {
  /** First installed Item on this timeline. Absent on historical boards. */
  discovered?: true;
  capacity: number;
  slots: Array<ItemInstance | null>;
  nextItemId: number;
}
export interface ItemDiscoveryState {
  chapterOneCompleted: boolean;
  infernoEncountered: boolean;
  curseReceived: boolean;
}
export type LeftHandId = 'ones' | 'twos' | 'threes' | 'fours' | 'fives' | 'sixes' | 'sevens' | 'eights' | 'nines'
  | 'odds' | 'evens' | 'chance';
export type RightHandId = Exclude<HandId, LeftHandId>;
export type HandSection = 'left' | 'right';
export type Phase = 'infernoVisit' | 'merchant' | 'quest' | 'round' | 'roundSummary' | 'infernoMeter' | 'inferno' | 'infernoReward' | 'hexer' | 'scenarioComplete' | 'bust' | 'flameSelection' | 'specialOffer' | 'shop' | 'lost' | 'error';
export type ScoreSource = 'hand' | 'curtainCall' | 'jumpingBean' | 'hitchhiker' | 'boss' | 'cherryBomb';
export type HandPlaySource = 'manual' | 'jumpingBean' | 'freePlay';
export type RunMode = 'normal' | 'tutorial' | 'scenario';
export interface ScenarioRunState {
  id: string;
  version: number;
  name: string;
  /** Authoritative Chapter 1 base used by the shared normal target calculation. */
  startingTarget: ExactScore;
  completionPending: boolean;
  completionAcknowledged: boolean;
}
export interface ItemSaleReceipt {
  merchantChapter?: number;
  soldIncoming?: true;
  itemId: ItemInstanceId;
  itemType: ItemType;
  rarity: ItemRarity;
  incoming?: { itemId: ItemInstanceId; itemType: ItemType };
}

export type GoldSource = 'golden' | 'jackpot' | 'diceSale' | 'itemSale' | 'roundBase' | 'unusedRerolls' | 'interest' | 'bossReward' | 'specialOffer' | 'infernoReward' | 'lifeInsurance' | 'quest' | 'treasury';
export type GoldBySource = Record<Exclude<GoldSource, 'quest' | 'itemSale' | 'treasury'>, number> & { quest?: number; itemSale?: number; treasury?: number };
export type GoldSpendSource = 'merchantPurchase' | 'merchantRefresh' | 'dicePurchase' | 'diceOfferReroll' | 'handTraining' | 'flameInvestment' | 'lifeRestore'
  | 'furnace' | 'greaseTheEngine' | 'bribery' | 'greedy' | 'diceRemoval';
export type TemperSource = 'overkill' | 'boardRefresh' | 'miniBoss' | 'boss' | 'bonfire' | 'engulfment' | 'infernoReward' | 'hotIron' | 'treasury';
export type TemperSpendSource = 'fusion' | 'forge';
export type RoundTemperState = { overkill: number; boardRefresh: number; miniBoss: number; boss: number; hotIron: number };
/** Persisted scorecard levels. Bonus Hands are added lazily by old-save migration. */
export type HandLevels = Record<string, number>;
export type HandFamilyFlameStage = 'setup' | 'payoff' | 'spent';
export interface ProgressiveFlameRuntime {
  topDown: number;
  countDown: number;
}

export interface RunNode {
  treasury?: import('./treasuries').TreasuryId;
  id: string;
  type: RunNodeType;
  round: number;
  boss?: BossType;
}
export interface CallerBossState {
  penaltyDue?: boolean;
  type: 'caller';
  calledHand: HandId;
  playsRemaining: number;
  satisfied: boolean;
  satisfyingSource: HandPlaySource | null;
  callsCompleted?: number;
  callsMissed?: number;
  manualHandsPlayed?: number;
  callDeadline?: number;
}
export interface WardenBossState {
  type: 'warden';
  /** The equipped player dice that belong to this encounter, in Roster order. */
  encounterDieIds: number[];
  activeDieIds: number[];
  startingDieId: number | null;
}
export interface MarathonBossState { share?: boolean; type: 'marathon'; cooldowns: Partial<Record<HandId, number>> }
export interface QuickdrawBossState { type: 'quickdraw'; rightShotUsed: boolean; playedRightHand: HandId | null }
export interface PendulumBossState { type: 'pendulum'; requestedSection: HandSection; switches: number }
export interface FlyBossState { type: 'fly'; flyHand: HandId | null; caught: boolean; moves: number; mercyActive?: boolean }
export interface SnakeEyesBossState { type: 'snakeEyes'; mutatedFaces: { dieId: number; physicalFace: Rank }[] }
export interface InfectedBossState { type: 'infected'; infectedFaces: { dieId: number; physicalFace: Rank }[] }
export interface JugglerBossState { type: 'juggler' }
export interface CapitalReturnBossState { type: 'capitalReturn' }
export interface NeglectedBossState {
  type: 'neglected';
  neglectedHands: HandId[];
  handsPlayed: number;
  restored: boolean;
}
export interface TightropeBossState { type: 'tightrope' }
export interface CrawlerBossState { type: 'crawler' }
export interface MagicianBossState {
  type: 'magician';
  missingDieId: number | null;
  calledHands: HandId[];
  completedHands: HandId[];
  returned: boolean;
}
export interface MuggerBossState { type: 'mugger'; hiddenHand: HandId; revealedHand: HandId | null; spent: boolean }
export type BossRuntimeState = CallerBossState | WardenBossState | MarathonBossState
  | QuickdrawBossState | FlyBossState | SnakeEyesBossState | InfectedBossState
  | { type: 'archive' | 'foundry' } | JugglerBossState | CapitalReturnBossState | NeglectedBossState
  | TightropeBossState | CrawlerBossState | MagicianBossState | MuggerBossState | PendulumBossState;

export interface XMultFactor {
  source: Flame | 'charge' | 'littleInferno';
  value: number;
  dieId: number | null;
  flameInstanceId?: FlameInstanceId;
  detail?: string;
  input?: number;
  diagnostics?: FlameActivationDiagnostics;
}
export interface FlameActivationDiagnostics {
  currentFactor?: number;
  leftDecayStep?: number;
  leftStreak?: number;
  streakReset?: boolean;
  playedDiceCount?: number;
  qualifyingLowFaceCount?: number;
  matchingPlayedDiceCount?: number;
  decisionMs?: number;
  ultimateHand?: HandId;
  qualifyingHands?: HandId[];
  alternativeHand?: HandId;
  chargeGained?: number;
  chargeFactorRequested?: number;
  chargeFactorApplied?: number;
  chargeMaximum?: number;
  chargeFactorLostToCap?: number;
  availableDiceCount?: number;
  manualRerollsUsed?: number;
  freePlaySource?: HandPlaySource;
  playedFaceValueTotal?: number;
  playedDiceScoringPips?: number;
  scoringDiceEnhancementCount?: number;
  enhancementThreshold?: number;
  qualifyingHighFaceCount?: number;
  scorecardCycleCompletion?: boolean;
  benchWarmerHand?: HandId;
  roundStartLives?: number;
  precedingShopDiePurchase?: boolean;
  roundStartRosterSize?: number;
  missingRosterDice?: number;
  scoreSacrificed?: ExactScore;
  targetFraction?: number;
  chargeRequested?: number;
  chargeBefore?: number;
  useCount?: number;
  goldCost?: number;
  goldBefore?: number;
  goldAfter?: number;
  predictedDieIds?: DieId[];
  predictionHit?: boolean;
  predictionCount?: number;
  successfulPredictions?: number;
  normalRerollsSpent?: number;
  carePackageRerollsSpent?: number;
  chargeAfter?: number;
  combinedChargeFactorRequested?: number;
  hotPotatoBefore?: DieId | null;
  hotPotatoPlayed?: boolean;
  hotPotatoStreak?: number;
  hotPotatoAfter?: DieId | null;
  dareCount?: number;
  availableDieIds?: DieId[];
  storedUltimateFactor?: number;
  sequenceStepIndex?: number;
  sequenceRequiredHand?: HandId;
  sequenceCompleted?: boolean;
}

export interface InteractiveFlameRuntime {
  burnItDownUses: number;
  greaseTheEngineGoldSpentThisRound: number;
  hotPotatoDieId: DieId | null;
  hotPotatoStreak: number;
  dareDevilCount: number;
  briberyGoldSpentThisRound: number;
  briberyPendingGold: number;
}

export interface ScorePackagePlay {
  playId: string;
  parentPlayId: string | null;
  hand: HandId;
  source: HandPlaySource;
}

export interface ScorePackageContribution {
  playId: string;
  hand: HandId | null;
  source: Exclude<ScoreSource, 'hitchhiker'>;
  amount: ExactScore;
}

/** Canonical Score lineage for one root Play and every directly generated scoring descendant. */
export interface ScorePackage {
  tribute?: bigint;
  id: string;
  rootPlayId: string;
  initiatingHand: HandId;
  initiatingSource: HandPlaySource;
  scoreBefore: ExactScore;
  score: ExactScore;
  plays: ScorePackagePlay[];
  contributions: ScorePackageContribution[];
  complete: boolean;
  removedScore: ExactScore;
  allIn: boolean;
  doubleOrNothingRedemption: boolean;
  doubleOrNothingEligibleAtStart: boolean;
}

export interface PendingDoubleOrNothingOffer {
  packageId: string;
  hand: HandId;
  packageScore: ExactScore;
  factor: number;
  roundScore: ExactScore;
  target: ExactScore;
}

export interface DoubleOrNothingWager {
  hand: HandId;
  acceptedPackageId: string;
  factor: number;
  acceptedAtPlayCount: number;
}

export interface ScoreWagerRuntime {
  nextPackageId: number;
  packages: ScorePackage[];
  pendingDoubleOrNothing: PendingDoubleOrNothingOffer | null;
  doubleOrNothing: DoubleOrNothingWager | null;
  allInArmed: boolean;
  allInUsedThisRound: boolean;
}
export interface HandScoreAccumulator {
  reviewPower?: import('./participantScope').ReviewPower;
  hand: HandId;
  handLevel: number;
  infernoMultiplier: ExactScore;
  dieIds: number[];
  handMultiplier: number;
  handMultRevealed: boolean;
  currentPips: number;
  exactHalfPips?: string;
  currentMultiplier: number;
  xMultFactors: XMultFactor[];
  currentXMult: number;
  bossFactor: number;
  bonusPips: number;
  hitchhikerPips: number;
  rawScore: ExactDecimal | null;
  finalScore: ExactScore | null;
}
export interface HandScoreRecord {
  round: number;
  hand: HandId;
  handLevel: number;
  infernoMultiplier: ExactScore;
  dieIds: number[];
  handMultiplier: number;
  pips: number;
  multiplier: number;
  xMult: number;
  bossFactor: number;
  xMultFactors: XMultFactor[];
  rawScore: ExactDecimal;
  score: ExactScore;
  bonusPips: number;
  hitchhikerPips: number;
  playSource: HandPlaySource;
  consumedHand: boolean;
}

export interface ResolvedPipsComponent {
  exactHalfPips?: string;
  occurrenceId: string;
  kind: 'base' | 'special' | 'teamPlayer';
  amount: number;
  effectType?: SpecialDieType;
  sourceDieIds?: number[];
}

/** Canonical ordered Pips result for one scoring die across all of its Score occurrences. */
export interface ResolvedDiePips {
  resolutionId: string;
  dieId: number;
  role: 'selected' | 'hitchhiker';
  face: Face;
  occurrenceIds: string[];
  components: ResolvedPipsComponent[];
  totalPips: number;
  exactHalfPipsBefore?: string;
  exactHalfPipsAfter?: string;
  runningPipsBefore: number;
  runningPipsAfter: number;
}

export type BossFaceMutation =
  | { kind: 'snakeEyes'; originalRank: Rank }
  | { kind: 'infected'; blight?: boolean };

export interface PhysicalFace {
  rank: Rank;
  /** The authored rank slot before persistent Chameleon rewrites. */
  baseRank?: Rank;
  bossMutation?: BossFaceMutation;
}

/** Canonical prediction identity for a resolved die outcome. Extend this union when faces gain non-rank outcomes. */
export type DieOutcomeIdentity = { kind: 'rank'; rank: Rank };
export interface LightningStrikePrediction {
  dieId: DieId;
  outcome: DieOutcomeIdentity;
}
/** Optional per-die controller choices committed atomically with one Manual Reroll. */
export interface MagicRerollChoice {
  dieId: DieId;
  outcome: DieOutcomeIdentity;
}

export type Face = PhysicalFace;
export interface StandaloneScoreRecord {
  round: number;
  dieId: number;
  pips: number;
  multiplier: number;
  xMult: number;
  xMultFactors: XMultFactor[];
  rawScore: ExactDecimal;
  score: ExactScore;
}
export interface CollectibleDie {
  blackMarketAppreciation?: number;
  copiedVintageAppreciation?: number;
  copiedVintageInvestment?: number;
  /** Round-opening snapshot, separate from permanent components and sale value. */
  bootlegCopy?: { sourceId: DieId; effects: DieEffectInstance[]; originalFaces?: PhysicalFace[] };
  id: DieId;
  /** Stable die IDs in this die's single inherited Forge lineage, oldest first. */
  lineage: DieId[];
  value: Rank;
  faces: PhysicalFace[];
  owner: 'player';
  /** Ordered for stable presentation only. Gameplay resolves effects by explicit phases. */
  effects: DieEffectInstance[];
}
export interface DieEffectPersistentState {
  /** Persistent value added to this die's future sale price by Vintage. */
  vintageAppreciation: number;
  /** Persistent Vintage value funded by Greedy expenditures. */
  greedyVintageInvestment: number;
  /** Legacy save field. Weighted uses the ranks of all current faces. */
  weightedFace: StandardRank;
  /** Legacy save field. Jumping Bean now derives its trigger from the die's current faces. */
  jumpingBeanNumber: StandardRank;
}
export interface DieEffectInstance {
  id: DieEffectInstanceId;
  type: SpecialDieType;
  level: number;
  persistent: DieEffectPersistentState;
}
export interface EncounterDie {
  id: DieId;
  value: Rank;
  faces: PhysicalFace[];
  owner: 'boss';
  encounterId: string;
}
export type Die = CollectibleDie | EncounterDie;
export type RosterSlots = Array<DieId | null>;
export type StorageSlots = [DieId | null, DieId | null, DieId | null, DieId | null, DieId | null];
export interface DiceInventory {
  instances: Record<DieId, CollectibleDie>;
  roster: RosterSlots;
  storage: StorageSlots;
  nextDieId: number;
}
/** Authoritative resources that exist only for one Round attempt. */
export interface DieEffectRoundRuntime {
  effectId: DieEffectInstanceId;
  type: SpecialDieType;
  invocationsRemaining: number;
  goldenGoldEarned: number;
  temporaryPips: number;
  /** Tank is explicitly deployed on its current face for the rest of the Round. */
  tankDeployed: boolean;
  /** Brittle is unavailable after completing its first Hand participation. */
  brittleBroken: boolean;
  clockworkRolls: number;
  furnaceGoldFed: number;
  furnacePips: number;
  /** Legacy save field. New Magic choices exist only inside a committed Manual Reroll action. */
  magicArmedFace: StandardRank | null;
  weightedFace: StandardRank;
  jumpingBeanNumber: StandardRank;
}
export interface DieRoundRuntime {
  dieId: DieId;
  effects: Record<DieEffectInstanceId, DieEffectRoundRuntime>;
}
export type DieRoundState = Record<DieId, DieRoundRuntime>;
export interface DiceOffer {
  id: number;
  dieType: Exclude<DieType, 'normal'>;
  rarity: DiceRarity;
  price: number;
  purchased: boolean;
}
export type DiceSlotRef = { area: 'roster' | 'storage'; index: number };
export type ShopStage = 'shop' | 'forge' | 'train' | 'flames';
export interface ForgeSelection { dieAId: DieId | null; dieBId: DieId | null }
export interface FrozenTrainingSession {
  leftLevelsAtEntry: Record<LeftHandId, number>;
  rightLevelsAtEntry: Record<RightHandId, number>;
  leftBaseline: number;
  rightBaseline: number;
  purchasesByHand: Record<HandId, number>;
  /** On The House: the first individual Training purchase in this visit costs no Gold. */
  freeTrainingAvailable: boolean;
}
export interface ShopEncounterIntro {
  round: number;
  boss: BossType;
  acknowledged: boolean;
}
export interface Shop {
  road?: 'merchant' | 'police' | 'enforcer' | 'hexer';
  arrival?: import('./campProgress').Arrival;
  /** Monotonic identity for one semantic Shop visit, including Bust/Bad Dream returns. */
  visitId?: number;
  /** The authoritative section of this persistent Shop visit currently being viewed. */
  stage?: ShopStage;
  /** Browser-like local history for this semantic Shop visit. */
  navigationHistory?: ShopStage[];
  /** Lifecycle ownership; post-Boss Shops remain in the completed Chapter until NEXT_CHAPTER. */
  kind?: 'between_rounds' | 'post_boss';
  /** Persisted gate shown once before a Shop that prepares the player for a Boss encounter. */
  encounterIntro?: ShopEncounterIntro | null;
  /** False only during the one-second progression lock for this concrete Shop entry. */
  exitUnlocked?: boolean;
  offers: DiceOffer[];
  /** Frozen when this semantic Shop visit is created and retained through navigation/Bust restoration. */
  trainingSession?: FrozenTrainingSession;
  offerRerolls: number;
  /** Inferno Reward free rerolls spent in this semantic Shop visit. */
  freeOfferRerollsUsed?: number;
  lifeRestores: number;
  /** On The House: the first collectible-die purchase in this visit costs no Gold. */
  freeDicePurchaseAvailable?: boolean;
  /** Canonical binary purchase record for Punch Card during this semantic Shop visit. */
  diePurchased?: boolean;
  /** Persisted within a semantic Shop visit so tab navigation/reload does not lose Forge work. */
  forgeSelection?: ForgeSelection;
}
export interface FlameOffer { id: number; flame: Flame }
export interface FlameSelection { offers: FlameOffer[]; acquired: boolean }
export type SpecialOfferType = 'onTheHouse' | 'greatFairy' | 'focus' | 'timeTravel' | 'carePackage'
  | 'silence' | 'taxEvasion' | 'fireKeeper' | 'bottledFairy' | 'badDream' | 'teamTraining';
export type SpecialOffer = { id: number; type: SpecialOfferType; hand?: HandId }
  | { id: number; type: 'item'; itemType: ItemType };
export type SpecialOfferIdentity = `ordinary:${SpecialOfferType}` | `item:${ItemType}`;
export interface ItemRewardRequest {
  settlementId?: string;
  source: 'specialOffer' | 'quest';
  heading: string;
  allowance: 1 | 2 | 3;
  continuation: 'openShop' | 'resumeShop' | 'postRound';
}
export interface ItemRewardSession extends ItemRewardRequest {
  rewind?: number;
  claimedOfferIds: number[];
  /** Increments on a claim, opening replacement, or cancellation. */
  step: number;
}
export interface ItemRewardScope {
  rewind?: number;
  screenOrdinal: number;
  step: number;
}
export interface SpecialOfferRepetitionState {
  /** Monotonic within a Chapter timeline. Round rollbacks preserve it. */
  screenOrdinal: number;
  /** Only the most recently generated screen is needed for the one-screen unselected restriction. */
  lastPresented: { screenOrdinal: number; identities: SpecialOfferIdentity[] } | null;
  /** Latest acceptance per identity, pruned after its three-screen restriction expires. */
  recentAccepted: { screenOrdinal: number; identity: SpecialOfferIdentity }[];
}
export interface SpecialOfferSelection {
  /** Absent on historical choose-one screens. */
  reward?: ItemRewardSession;
  offers: SpecialOffer[];
  acquired: boolean;
  chosen?: SpecialOffer;
  /** Frozen experienced screen identity; reload/cancellation must not allocate another ordinal. */
  screenOrdinal?: number;
  /** Frozen item offer awaiting a separately confirmed full-inventory replacement. */
  pendingItemOfferId?: number | null;
}
export interface ChapterLifecycleState {
  /** The post-R3 reward for this Chapter has already been selected. */
  specialOfferConsumed: boolean;
  flameRewardConsumed?: boolean;
  infernoEvidenceThrough?: number;
  infernoCompleted?: boolean;
  /** Carry the Camp purchase through the Inferno and any Chapter-opening character until the first opening roll. */
  pendingDiePurchaseForNextRound?: boolean;
  archiveTargets?: HandId[];
  precedingHands?: Partial<Record<number, HandId[]>>;
  treasuryPaid?: boolean;
}
export interface SpecialOfferEffects {
  onTheHouse: boolean;
  carePackageRerolls: number;
  silence: boolean;
  taxEvasionRounds: number;
  bottledFairyRounds: number;
  bottledFairyTriggeredThisRound: boolean;
  badDreamRounds: number;
}

export type ChallengeId = 'fiveAlive' | 'theLongWay' | 'leftClass' | 'rightClass' | 'varietyPack'
  | 'closeCall' | 'noTakebacks' | 'leftManagement' | 'rollCall' | 'lowProfile' | 'oppositesAttract'
  | 'beanSalad' | 'bonusRound' | 'goldRush' | 'agedToPerfection' | 'magneticPersonality'
  | 'jackpot' | 'getYourRepsIn' | 'fullyLoaded';
export interface BadDreamCheckpoint {
  chapter: number;
}

export type InfernoRewardRarity = 'common' | 'uncommon' | 'rare' | 'legendary';
export type InfernoRewardCategory = 'upgrade' | 'hand' | 'resource' | 'die' | 'item';
export type InfernoRewardOfferId =
  | 'quicken' | 'quicken2' | 'quicken3' | 'quicken4' | 'quicken5' | 'flurry'
  | 'expandedRoster' | 'expandedRoster2' | 'extraReroll' | 'extraReroll2'
  | 'maxHeart' | 'maxHeart2' | 'higherInterest' | 'higherInterest2'
  | 'freeShopReroll' | 'freeShopReroll2' | 'temperCapacity' | 'temperCapacity2'
  | 'goldWindfall' | 'temperWindfall'
  | 'handOdds' | 'handEvens' | 'handTwoPair' | 'handMiniStraight' | 'handOddStraight'
  | 'handEvenStraight' | 'handThreePair' | 'handWideStraight' | 'handDoubleTriple'
  | 'handFullerHouse' | 'handXlStraight' | 'handSixKind'
  | 'dieInvestor' | 'dieMagicMirror' | 'dieGroundAssault' | 'dieSustainableIndustry'
  | 'dieGymRat' | 'diePopcornMachine'
  | 'itemStockpile' | 'biggerBackpack';
export interface InfernoRewardOffer {
  id: InfernoRewardOfferId;
  name: string;
  category: InfernoRewardCategory;
  rarity: InfernoRewardRarity;
  description: string;
}
export interface InfernoPermanentUpgrades {
  rosterCap: number;
  manualRerolls: number;
  maxLives: number;
  interestCap: number;
  freeShopRerolls: number;
  overkillTemperCap: number;
}
export interface DeferredInfernoReward {
  deferredAtScreen: number;
}
export interface InfernoRewardSelection {
  screenNumber: number;
  offers: InfernoRewardOfferId[];
  recycledOfferIds: InfernoRewardOfferId[];
  /** Set only while a full collection is choosing a no-sale replacement destination. */
  makeRoomOfferId: InfernoRewardOfferId | null;
  /** Frozen number of successful claims allowed from this original offer set. */
  claimCount: number;
  /** Offers whose transactional claim has completed on this screen. */
  claimedOnScreen: InfernoRewardOfferId[];
}
export interface InfernoRewardState {
  /** Enabled only by trusted competitive Chapter setups. Absent on existing runs. */
  competitivePowers?: true;
  claimedOfferIds: InfernoRewardOfferId[];
  deferredOffers: Partial<Record<InfernoRewardOfferId, DeferredInfernoReward>>;
  screenCount: number;
  pending: InfernoRewardSelection | null;
  upgrades: InfernoPermanentUpgrades;
  unlockedHands: HandId[];
}
export type InfernoTrend = 'first' | 'improving' | 'worsening' | 'stable';
export type InfernoWeakness = 'quantity' | 'investment' | 'utilization' | 'close';
export type InfernoRecentAction = 'flame_acquired' | 'flame_invested' | 'bonfire_created' | 'flame_removed'
  | 'contribution_improved' | 'contribution_declined' | 'none';
export interface InfernoProgressState {
  evaluationIndex: number;
  previousReadiness: number | null;
  recentMessageIds: string[];
  recentAction: InfernoRecentAction;
  /** Evidence clear identity at which a deal was declined; a newer clear is required. */
  declinedAtEvidenceRoundId: string | null;
}
export interface InfernoMeterSnapshot {
  round: number;
  /** Latest factual all-Flame power, even while the presentation is frozen. */
  actualFlamePower: number;
  startFlamePower: number;
  displayedFlamePower: number;
  dieBasePower: number | null;
  dieFinalPower: number | null;
  startCheckpointCount: number;
  checkpointCount: number;
  startScaleMaxPower: number;
  scaleMaxPower: number;
  maximumPotential: number;
  dormant: boolean;
  /** The blocked completed Round represented by this screen (3, then 2, then 1). */
  cooldownRounds: number;
  reconciling: boolean;
}
export interface FrozenInfernoMeterState {
  flamePower: number;
  dieBasePower: number | null;
  dieFinalPower: number | null;
  checkpointCount: number;
  scaleMaxPower: number;
}
export interface InfernoMeterPresentationState {
  /** Count of leading offer checkpoints permanently discovered by this run. */
  revealedCheckpointCount: number;
  lastPresentedFlamePower: number;
  lastPresentedDieBasePower: number | null;
  lastPresentedDieFinalPower: number | null;
  lastScaleMaxPower: number;
  frozen: FrozenInfernoMeterState | null;
  current: InfernoMeterSnapshot | null;
}
export interface InfernoFlameDiagnostic {
  asset: EngulfmentAssetRef;
  status: 'ember' | 'bonfire';
  investment: number;
  hiddenStrength: number;
}
export interface InfernoPrefixEvaluation {
  flameInstanceIds: FlameInstanceId[];
  effectiveValue: number;
  success: boolean;
}
export interface InfernoEvaluationState {
  evaluationIndex: number;
  round: number;
  chapter: number;
  flames: InfernoFlameDiagnostic[];
  evidenceRounds: { round: number; attempt: number; timelineId: number; handCount: number; multiplier: number }[];
  effectiveValue: number;
  threshold: number;
  readiness: number;
  /** Diagnostic upper bound expressed in the evaluator's multiplier units. */
  maximumPossibleReadiness: number;
  currentCollectionTheoreticallySufficient: boolean;
  suspendAfterContinue: boolean;
  previousReadiness: number | null;
  trend: InfernoTrend;
  weakness: InfernoWeakness;
  recentAction: InfernoRecentAction;
  feedbackMessageId: string | null;
  feedbackMessage: string | null;
  feedbackMessages: string[];
  /** True only after the player accepts this frozen ready evaluation. */
  engulfed: boolean;
  success: boolean;
  strongestFirst: EngulfmentAssetRef[];
  prefixEvaluations: InfernoPrefixEvaluation[];
  flamesSnuffed: EngulfmentAssetRef[];
  flamesPreserved: EngulfmentAssetRef[];
  selectedFlameInstanceIds: FlameInstanceId[];
  selectedEffectiveValue: number;
  earnedInfernoFactor: number;
  engulfmentCountBefore: number;
  engulfmentCountAfter: number;
  infernoLevelBefore: number;
  infernoLevelAfter: number;
  infernoMultiplierBefore: ExactScore;
  infernoMultiplierAfter: ExactScore;
  left: { levelsBefore: { hand: HandId; level: number }[]; average: number; unifiedLevel: number };
  right: { levelsBefore: { hand: HandId; level: number }[]; average: number; unifiedLevel: number };
  consumedFinalFlame: boolean;
  /** Deterministic Inferno Deal v1 fields, frozen when this object is created. */
  dealVersion: 1;
  perceivedFlamePower: number;
  flameInterest: number;
  requestedDieId: DieId | null;
  requestedDieInterest: number;
  finalInterest: number;
  tier: number;
  rewardClaimCount: number;
}
export interface RoundPayout {
  treasuryGold?: number;
  baseGold: number;
  unusedRerollGold: number;
  interestGold: number;
  bossRewardGold: number;
  heldGoldSnapshot: number;
  totalRoundRewardGold: number;
}
export interface RoundSummaryGoldSources {
  treasuryEarnedGold?: number;
  treasuryGold?: number;
  baseRewardGold: number;
  unusedRerollGold: number;
  interestGold: number;
  bossRewardGold: number;
  goldenGold: number;
  jackpotGold: number;
  otherGold: number;
}
export interface RoundSummary {
  treasury?: { trial: import('./treasuries').TreasuryState; guaranteedGold: number; bonusGold: number; guaranteedTemper: number; bonusTemper: number };
  round: number;
  encounterType: 'normal' | 'boss' | 'treasury';
  bossType: BossType | null;
  score: ExactScore;
  target: ExactScore;
  goldBefore: number;
  goldAfter: number;
  totalGoldEarned: number;
  sources: RoundSummaryGoldSources;
  temper: {
    overkill: number;
    boardRefresh: number;
    miniBoss: number;
    boss: number;
    hotIron?: number;
    total: number;
  };
}
export interface ChargeGrowthRecord {
  order: number;
  sourceInstanceId: FlameInstanceId;
  sourceFlame: Flame;
  factorRequested: number;
  factorApplied: number;
  before: number;
  after: number;
  maxCharge: number;
  factorLostToCap: number;
}
export interface AddressedRandomState {
  ruleset: 'addressed-v1';
  /** Attempt-local counters, keyed by a structured domain/entity address. */
  roundOrdinals: Record<string, number>;
}
export interface Board {
  participant?: import('./participantScope').ParticipantBoardScope;
  merchant?: import('./merchant').MerchantVisit;
  treasury?: import('./treasuries').TreasuryState;
  attemptHands?: HandId[];
  prey?: import('./hunter').Prey;
  /** Absent on saves made before the balance update. */
  rulesRevision?: import('./rulesRevision').RulesRevision;
  phase: Phase;
  runMode: RunMode;
  scenario: ScenarioRunState | null;
  round: number;
  target: ExactScore;
  score: ExactScore;
  gold: number;
  temper: number;
  /** Permanently enabled after the first positive Temper award in this run. */
  campLevel?: number;
  forgeUnlocked: boolean;
  /** Attempt-local Temper; restored with the Round checkpoint and committed to telemetry only on clear. */
  roundTemper: RoundTemperState;
  lives: number;
  /** Permanent in-run Engulfment count. Kept separately from the dynamic multiplier. */
  engulfmentLevel: number;
  /** Authoritative cumulative Inferno multiplier. */
  infernoMultiplier: ExactScore;
  /** Allocates semantic Shop visit identities; included in build-state rollback snapshots. */
  nextShopVisitId: number;
  /** Allocates stable identities for individual Flame lifecycles. */
  nextFlameInstanceId: number;
  roundAttemptNumber: number;
  randomState: AddressedRandomState;
  /** Persistent antagonist lifecycle. Hidden probability values are never player-facing. */
  hexer: HexerState;
  /** Authoritative carried consumables. Slot position is not item identity. */
  itemInventory: ItemInventory;
  /** Run-specific acquisition gates; hidden probabilities are never stored here. */
  itemDiscovery: ItemDiscoveryState;
  bossSchedule: Partial<Record<number, BossType>>;
  chapterPlans: Partial<Record<number, ChapterPlan>>;
  presentedChapters: number[];
  chapterLifecycle: Partial<Record<number, ChapterLifecycleState>>;
  boss: BossRuntimeState | null;
  bossSilenced: boolean;
  /** Mid-round suppression preserves the encounter's original goal. */
  silencerUsed?: boolean;
  currentNodeId: string;
  bust: BustSummary | null;
  /** Playback-only terminal dice. Never used as authoritative gameplay state. */
  bustPresentationDice: Die[] | null;
  manualRerollsRemaining: number;
  manualRerollsUsedThisRound: number;
  specialOfferEffects: SpecialOfferEffects;
  infernoRewards: InfernoRewardState;
  /**
   * Active encounter reference projection in Roster order. Player entries alias the
   * authoritative inventory instances; array membership and order never establish ownership.
   */
  dice: Die[];
  /** Round-attempt resources for equipped collectible dice, keyed by stable die ID. */
  dieRoundState: DieRoundState;
  /** The sole authoritative live Flame inventory. Slots never compact implicitly. */
  flameSlots: FlameSlots;
  /** Legacy additive attribution retained only to read older saves/history. */
  chargeAttribution: Partial<Record<FlameInstanceId, number>>;
  /** Ordered multiplicative events that produced the currently stored Charge. */
  chargeEvents: ChargeGrowthRecord[];
  infernoProgress: InfernoProgressState;
  infernoEvaluation: InfernoEvaluationState | null;
  infernoEvaluationSuspendedUntilNewFlame: boolean;
  infernoVisit?: {
    timeTravelled?: true;
    chapter: number;
    greeting: keyof typeof import('./infernoDialogue').INFERNO_GREETINGS;
    stage: 'intro' | 'performance' | 'gift' | 'invest' | 'closing';
    flameInstanceId?: number;
    declined?: boolean;
  };
  /** Historical per-Round Deal cooldown through revision 14. */
  infernoDealCooldownRounds: number;
  /** Durable presentation-only state; never participates in scoring or offer selection. */
  infernoMeter: InfernoMeterPresentationState;
  chargeXMult: number;
  maxCharge: number;
  chargeArmed: boolean;
  decisionId: number;
  sixPackXMult: number;
  sixPackLeftHandsPlayed: number;
  minigunLeftStreak: number;
  /** Number of genuine Play events resolved in this Round attempt, including Free Plays. */
  roundPlayCount: number;
  roundStartLives: number;
  roundStartRosterSize: number;
  precedingShopDiePurchase: boolean;
  interactiveFlames: InteractiveFlameRuntime;
  scoreWagers: ScoreWagerRuntime;
  hotStreakGoal: HandId | null;
  hotStreakCharges: number;
  handFamilyFlameStages: Partial<Record<Flame, HandFamilyFlameStage>>;
  progressiveFlames: ProgressiveFlameRuntime;
  lifetimeNormalShopGoldSpent: number;
  consumed: HandId[];
  /** Hands normally consumed since the current Round's last scorecard refresh. */
  scorecardCycleConsumed: HandId[];
  scoreByHand: Partial<Record<HandId, ExactScore>>;
  effectScore: ExactScore;
  handLevels: HandLevels;
  handPlayCounts: Record<HandId, number>;
  targetPracticeHand: HandId | null;
  fetchTarget: { dieId: number; physicalFace: Rank } | null;
  lastRoundPayout: RoundPayout | null;
  roundSummary: RoundSummary | null;
  shop: Shop | null;
  flameSelection: FlameSelection | null;
  specialOffer: SpecialOfferSelection | null;
}

export type HexerCurseType = 'jealous' | 'brittle' | 'greedy' | 'hollow' | 'pandora' | 'diminished';
export type HexerEncounterKind = 'manifestation' | 'affliction';
export interface HexerEncounter {
  chapter?: number;
  id: string;
  round: number;
  attempt: number;
  encounterCount: number;
  kind: HexerEncounterKind;
  curse: HexerCurseType;
  dieId: DieId;
  targetDieId: DieId | null;
  displacedDieId: DieId | null;
  previousLevel: number;
  resultingLevel: number;
  valuation: number;
  firstLine: string;
  secondLine: string;
  dialogueId: string;
  /** True only until the first presentation mount commits its started state. */
  presentationPending: boolean;
}
export interface HexerState {
  activated: boolean;
  cooldownRemaining: number;
  accumulatedBaseChanceBps: number;
  encounterCount: number;
  curseBag: HexerCurseType[];
  lastInflictedCurse: HexerCurseType | null;
  pendingEncounter: HexerEncounter | null;
  lastProcessedRoundKey: string | null;
  nextEncounterId: number;
}
export interface RoundStats {
  round: number;
  attempt: number;
  target: ExactScore;
  firstCrossedScore: ExactScore | null;
  finalScore: ExactScore;
  clearMargin: ExactScore | null;
  cleared: boolean;
  lastHand: HandId | null;
  lastAction: 'PLAY' | 'MANUAL_REROLL' | 'JUMPING_BEAN' | null;
  manualRerollsGranted: number;
  manualRerollChargesSpent: number;
  manualRerollsRemainingAtClear: number | null;
  manualRerollActions: number;
  deadBoardRescues: number;
  scoreByHand: Partial<Record<HandId, ExactScore>>;
  effectScore: ExactScore;
  goldBefore: number;
  goldBySourceBefore: GoldBySource;
  payout: RoundPayout | null;
}
export interface ManualRerollStats {
  round: number;
  dieIds: number[];
  charges: number;
  flywheelDieIds?: number[];
  remaining: number;
  startedDeadBoard: boolean;
  rescuedDeadBoard: boolean;
}
export interface RoundSummaryRecord extends RoundSummary {
  shown: boolean;
}
export interface BustRecord {
  round: number; attempt: number; score: ExactScore; target: ExactScore; shortfall: ExactScore;
  livesBefore: number; livesAfter: number; checkpointRestored: boolean; returnedToShop: boolean;
  retryStarted: boolean; runEndedNoLives: boolean;
}
export interface MapTransitionRecord {
  fromNode: string | null;
  toNode: string;
  nodeType: RunNodeType;
  round: number;
  boss?: BossType;
  direction: 'forward' | 'backward';
}
export interface BossEncounterRecord {
  boss: BossType;
  round: number;
  attempt: number;
  started: boolean;
  cleared: boolean;
  busted: boolean;
  calledHand?: HandId;
  callerManualPlays?: number;
  callerSatisfied?: boolean;
  callerSatisfyingSource?: HandPlaySource | null;
  wardenUnlockTargets?: ExactScore[];
  wardenStartingDieId?: number | null;
  wardenActiveDiceAtEnd?: number;
}
export interface CallerEventRecord {
  round: number; attempt: number; calledHand: HandId; playsRemaining: number;
  satisfied: boolean; source: HandPlaySource; expired: boolean;
}
export interface WardenEventRecord {
  round: number; attempt: number;
  /** target/reinforcement are retained so imported telemetry from the former score-gate mechanic remains readable. */
  kind: 'starting_die' | 'release' | 'target' | 'reinforcement';
  threshold?: ExactScore; dieId?: number; activeDice: number; hand?: HandId; playId?: string;
}
export interface HexerEventRecord {
  chapter?: number; character?: 'hexer'; encounterId?: string;
  round: number; attempt: number;
  kind: 'activated' | 'cooldown_advanced' | 'check' | 'deferred' | 'manifestation' | 'affliction';
  roundKey: string;
  cooldownBefore?: number;
  cooldownAfter?: number;
  baseChanceBps?: number;
  performanceBonusBps?: number;
  finalChanceBps?: number;
  /** Exact uniform RNG sample in [0, 1) used by an eligible probability check. */
  rngOutcome?: number;
  success?: boolean;
  reason?: 'protected_round' | 'inferno_deal' | 'no_legal_target';
  /** Genuine committed Plays in the successfully cleared Round. */
  committedHandPlayCount?: number;
  accumulatedBaseChanceAfter?: number;
  curse?: HexerCurseType;
  dieId?: DieId;
  targetDieId?: DieId;
  displacedDieId?: DieId;
  displacedDestination?: DiceSlotRef;
  previousLevel?: number;
  resultingLevel?: number;
  bagBefore?: HexerCurseType[];
  bagAfter?: HexerCurseType[];
  bagRefilledBeforeDraw?: boolean;
  bagRefilledAfterDraw?: boolean;
  encounterCount?: number;
}
export interface LifeRestorePurchase {
  round: number; purchaseNumber: number; cost: number; goldBefore: number; goldAfter: number;
  livesBefore: number; livesAfter: number; lifetimeSpendBefore: number; lifetimeSpendAfter: number;
}
export interface TrainingPurchase {
  round: number;
  hand: HandId | 'all';
  fromLevel?: number;
  toLevel?: number;
  cost: number;
  shopVisitId?: number;
  family?: HandSection;
  frozenBaseline?: number;
  relativeTier?: number;
  normalPrice?: number | null;
  waivedByOnTheHouse?: boolean;
  purchaseCount?: number;
}
export interface FlameAcquisition {
  round: number; slot: FlameSlotIndex; instanceId: FlameInstanceId; flame: Flame;
  replaced: { instanceId: FlameInstanceId; flame: Flame; stage: FlameStage; investedGold: number } | null;
}
export type FlameStokeSource = 'flame_selection' | 'shop' | 'firewood';
export interface FlameStoke {
  round: number;
  slot: FlameSlotIndex;
  instanceId: FlameInstanceId;
  flame: Flame;
  amount: number;
  from: number;
  total: number;
  source: FlameStokeSource;
}
export interface JumpingBeanPlayRecord {
  round: number;
  dieId: number;
  face: Rank;
  hand: HandId;
  handLevel: number;
  handMultiplier: number;
  score: ExactScore;
  xMultFactors: XMultFactor[];
  previousPlayCount: number;
  handPlayCountAfter: number;
  consumedHand: false;
  followupRerolled: boolean;
  roundCleared: boolean;
  jackpotPayout: number;
}
export interface TemperTransaction {
  round: number;
  shopVisitId: number | null;
  kind: 'earned' | 'spent';
  source: TemperSource | TemperSpendSource;
  amount: number;
  balance: number;
}
export interface RunStats {
  seed: string;
  roundReached: number;
  rounds: RoundStats[];
  busts: BustRecord[];
  mapTransitions: MapTransitionRecord[];
  bossEncounters: BossEncounterRecord[];
  callerEvents: CallerEventRecord[];
  wardenEvents: WardenEventRecord[];
  hexerEvents: HexerEventRecord[];
  lifeRestores: LifeRestorePurchase[];
  trainingPurchases: TrainingPurchase[];
  trainingPurchasesTotal: number;
  trainingGoldSpent: number;
  flameAcquisitions: FlameAcquisition[];
  flameStokes: FlameStoke[];
  totalFlameInvestment: number;
  flameTriggers: Partial<Record<Flame, number>>;
  chargeGained: number;
  chargeArmed: number;
  chargeConsumed: number;
  chargeResets: number;
  hotStreakCharges: number;
  hotStreakSkippedHands: { round: number; hand: HandId }[];
  lifetimeNormalShopGoldSpent: number;
  diceOfferRerolls: number;
  manualRerollActions: number;
  manualDiceRerolled: number;
  manualRerolls: ManualRerollStats[];
  deadBoardRescues: number;
  goldEarned: number;
  goldBySource: GoldBySource;
  goldSpent: number;
  goldSpentBySource: Record<GoldSpendSource, number>;
  temperEarned: number;
  temperSpent: number;
  temperBySource: Record<Exclude<TemperSource, 'treasury'>, number> & { treasury?: number };
  temperSpentBySource: Record<TemperSpendSource, number>;
  temperTransactions: TemperTransaction[];
  fusions: number;
  forges: number;
  highestEffectCount: number;
  highestForgeRating: string;
  mostValuableDieSold: number;
  scoreBySource: Record<ScoreSource, ExactScore>;
  handScores: HandScoreRecord[];
  jumpingBeanFreePlays: JumpingBeanPlayRecord[];
  standaloneScores: StandaloneScoreRecord[];
  handBonusPips: number;
  hitchhikerPipsContributed: number;
  loss: null | { round: number; afterHand: HandId | null; afterAction: 'PLAY' | 'MANUAL_REROLL' | 'JUMPING_BEAN' | null;
    score: ExactScore; values: Rank[]; consumed: HandId[]; manualRerollsRemaining: number };
  resolutionError: string | null;
}
export type EventType =
  | 'CHAPTER_STARTED' | 'MAP_TRANSITION' | 'ROUND_STARTED' | 'BOSS_STARTED' | 'BOSS_CLEARED' | 'HAND_STARTED' | 'ABILITY_EVALUATED'
  | 'DIE_PIPS_RESOLVED' | 'HAND_MULTIPLIER_CHANGED' | 'HAND_INFERNO_APPLIED'
  | 'HAND_SCORE_BREAKDOWN' | 'HAND_SCORE_FINALIZED' | 'STANDALONE_SCORE_CALCULATED' | 'SCORE_ROUNDING_AUDIT'
  | 'SCORE_ADDED' | 'GOLD_ADDED'
  | 'DICE_REROLL_STARTED' | 'DIE_ROLLED' | 'DIE_FLIPPED' | 'HAND_CONSUMED' | 'SCORECARD_REFRESHED' | 'ROUND_CLEARED'
  | 'ROUND_SUMMARY_SHOWN'
  | 'SHOP_OPENED' | 'TRAINING_PURCHASED' | 'OFFERS_REFRESHED' | 'GOLD_SPENT'
  | 'FLAME_SELECTION_OPENED' | 'FLAME_OFFERS_REFRESHED' | 'FLAME_ACQUIRED' | 'FLAME_REPLACED'
  | 'SPECIAL_OFFER_OPENED' | 'SPECIAL_OFFER_SELECTED' | 'SPECIAL_EFFECT_TRIGGERED'
  | 'SPECIAL_OFFER_SKIPPED'
  | 'FLAME_SKIPPED' | 'FLAME_INVESTED' | 'BONFIRE_CREATED' | 'FLAME_TRIGGERED' | 'HAND_XMULT_CHANGED'
  | 'TARGET_PRACTICE_SELECTED' | 'CHARGE_CHANGED' | 'CHARGE_ARMED' | 'HOT_STREAK_CHANGED'
  | 'SPEED_DEMON_REVEALED' | 'SIX_PACK_CHANGED'
  | 'FETCH_TARGET_CHANGED'
  | 'JUMPING_BEAN_FREE_PLAY' | 'JUMPING_BEAN_FOLLOWUP'
  | 'ROUND_BUST' | 'SHOP_REOPENED_AFTER_BUST' | 'ROUND_RETRY_STARTED' | 'LIFE_RESTORED'
  | 'CALLER_CALLED' | 'CALLER_CHANGED' | 'WARDEN_UNLOCK_TARGET' | 'WARDEN_REINFORCEMENT' | 'WARDEN_DIE_RELEASED'
  | 'BOSS_HAND_CHANGED' | 'BOSS_FACE_CHANGED'
  | 'RUN_LOST' | 'RESOLUTION_ERROR' | 'MANUAL_REROLL_STARTED' | 'DEAD_BOARD' | 'DEAD_BOARD_RESCUED'
  | 'INFERNO_EVALUATED' | 'INFERNO_REWARD_OFFERED' | 'INFERNO_REWARD_CLAIMED'
  | 'SPECIAL_DIE_EFFECT' | 'BRITTLE_BROKEN' | 'BRITTLE_REPAIRED' | 'TEMPER_CHANGED' | 'DICE_FORGED'
  | 'ITEM_ACQUIRED' | 'ITEM_REPLACED' | 'ITEM_CAPACITY_INCREASED'
  | 'ITEM_ACTIVATED' | 'ITEM_RESOLVED' | 'ITEM_EXPIRED' | 'ITEM_SCORE_AWARDED' | 'ROUND_RETREATED';
export interface EventRecord {
  tributeTransfer?: ExactScore;
  wagerRemoval?: { before: ExactScore; after: ExactScore };
  participant?: import('./participantScope').ParticipantScope;
  id: number;
  round: number;
  type: EventType;
  message: string;
  dieIds?: number[];
  flame?: Flame;
  boss?: BossType;
  hands?: HandId[];
  bossState?: string;
  fromNode?: string | null;
  toNode?: string;
  nodeType?: RunNodeType;
  direction?: 'forward' | 'backward';
  chapterNumber?: number;
  chapterMiniBoss?: MidpointMechanic;
  treasury?: import('./treasuries').TreasuryId;
  chapterBoss?: ChapterPlan['boss'];
  kingdom?: import('./kingdoms').KingdomId;
  hand?: HandId;
  playSource?: HandPlaySource;
  handConsumed?: boolean;
  pips?: number;
  multiplier?: number;
  xMult?: number;
  xMultFactor?: XMultFactor;
  rawScore?: ExactDecimal;
  amount?: number | ExactScore;
  source?: ScoreSource;
  potDelta?: number;
  treasuryCredit?: 'gold' | 'temper';
  goldSource?: GoldSource;
  goldSpendSource?: GoldSpendSource;
  rarity?: DiceRarity;
  dieType?: DieType;
  dieLevel?: number;
  itemId?: ItemInstanceId;
  itemType?: ItemType;
  itemTarget?: ItemTarget;
  itemState?: 'held' | 'active' | 'resolved' | 'expired';
  itemSale?: ItemSaleReceipt;
  itemDetails?: Record<string, string | number | boolean | null>;
  effectInstanceId?: DieEffectInstanceId;
  /** Presentation-only grouping for simultaneous Rive cues; never used by gameplay resolution. */
  riveCueTypes?: SpecialDieType[];
  temperSource?: TemperSource;
  temperSpendSource?: TemperSpendSource;
  temperBalance?: number;
  invocationBefore?: number;
  invocationAfter?: number;
  effectCause?: string;
  offerSet?: { name: string; rarity: DiceRarity }[];
  face?: Rank;
  rollSource?: 'manual_reroll' | 'automatic';
  rollReason?: RollReason;
  previousFace?: Rank;
  resultFace?: Rank;
  sameFaceExcluded?: boolean;
  /** Resolved controller provenance for the simultaneous roll presentation beat. */
  rollResults?: Array<{
    dieId: number;
    resultFace: Rank;
    controller: 'tank' | 'clockworkDie' | 'magicDie' | 'magneticDie' | 'rng';
    controllerDieId?: number;
    weighted: boolean;
    attracted: boolean;
    /** A deployed Tank held its face instead of accepting this ordinary Roll. */
    intercepted?: boolean;
  }>;
  roundSummary?: RoundSummary;
  encounterType?: 'normal' | 'boss' | 'treasury';
  goldBefore?: number;
  goldAfter?: number;
  goldEarnedTotal?: number;
  baseRewardGold?: number;
  unusedRerollGold?: number;
  interestGold?: number;
  bossRewardGold?: number;
  goldenGold?: number;
  jackpotGold?: number;
  decisionMs?: number;
  flameDiagnostics?: FlameActivationDiagnostics;
  terminalDice?: { dieId: number; physicalFace: Rank; face: Rank; pips: number }[];
  bustPresentationUsedFrozenDice?: boolean;
  handScore?: HandScoreAccumulator;
  /** Ordered canonical Pips resolution for presentation and diagnostics. */
  resolvedDiePips?: ResolvedDiePips;
  resolvedDicePips?: ResolvedDiePips[];
  /** Presentation fact distinguishing an ordinary full-card refresh from item or effect refreshes. */
  refreshCause?: 'all_hands_used' | 'item';
}
export interface GameEvent extends EventRecord {
  board: Board;
  /** Ephemeral, composed by the playback projection only. */
  scorecardHand?: HandId;
  dieGoldAward?: { source: 'golden' | 'jackpot'; amount: number };
  breakdownGold?: { source: 'golden' | 'jackpot'; amount: number; dieId?: number }[];
  scoreAward?: { before: ExactScore; after: ExactScore; roll?: GameEvent };
  outcomeCue?: 'win' | 'bust';
  failedRoundBoard?: Board;
}
export interface BustSummary {
  round: number;
  attempt: number;
  score: ExactScore;
  target: ExactScore;
  shortfall: ExactScore;
  livesBefore: number;
  livesAfter: number;
  /** Frozen terminal facts used by result presentation and read-only tips. */
  reason?: 'bust' | 'retreat';
  manualRerollsRemaining?: number;
  playableHandsRemaining?: number;
  lifeInsuranceGold?: number;
  lifeInsuranceHandPlays?: number;
  lifeInsuranceTriggered?: boolean;
}
export interface GameStateBase extends Board {
  npcProgression: import('./npcProgression').NpcProgression;
  /** Experienced opportunities live outside the rewindable Round checkpoint. */
  routing?: import('./encounterRoutes').Routing;
  battleJournal?: import('./runBattle').BattleJournal;
  battleUpgrades?: import('./battleUpgrades').BattleUpgrades;
  /** Experienced run history, outside the rewindable Board. Absent in runs without Quest content. */
  quests?: import('./quests').QuestJournal;
  /** Journaled opt-in for ordinary runs started under an earlier ruleset. */
  adoptedItemOffers?: true;
  /** Authoritative owned-die collection. Board.dice is only the active encounter reference projection. */
  diceInventory: DiceInventory;
  /** Temporary, non-owned dice created by the current encounter. */
  encounterDice: EncounterDie[];
  seed: string;
  rngState: number;
  nextOfferId: number;
  nextPlaybackEventId: number;
  /** Monotonic durable action identifier; unlike the in-memory journal tail, this never resets during a run. */
  nextActionId: number;
  /** Monotonic Run History V2 sequence identifier. */
  nextHistorySeq: number;
  /** Experienced-run reward-variety state, deliberately outside Board rollback snapshots. */
  specialOfferRepetition: SpecialOfferRepetitionState;
  stats: RunStats;
  actionJournal: Action[];
  history: EventRecord[];
  historyV2: RunHistoryV2Event[];
  historyV2TimelineId: number;
  historyV2Coverage: RunHistoryV2Coverage;
  debugTrace: DebugTraceState;
}
export interface RollbackState {
  board: Board;
  diceInventory: DiceInventory;
  encounterDice: EncounterDie[];
  rngState: number;
  nextOfferId: number;
}
export interface GameState extends GameStateBase {
  chapterOpening?: {chapter:number; firstSeq:number; rewinds:number; payload:string};
  roundCheckpoint: RollbackState | null;
  badDreamCheckpoint: BadDreamCheckpoint | null;
}
export interface EngulfmentAssetRef {
  kind: FlameStage;
  flame: Flame;
  instanceId: FlameInstanceId;
  slot: FlameSlotIndex;
}
export type Action = RunAction & { adoptItemOffers?: true; infernoActionId?: number };

type RunAction =
  | import('./battlePersistence').BattleStep
  | import('./quests').QuestAction
  | { type: 'PLAY'; hand: HandId; dieIds: number[]; decisionMs?: number;
      qualificationClaims?: { dieId: DieId; effect: 'mirror' | 'missingLink' | 'conjoined'; effectInstanceId?: string }[] }
  | { type: 'BUY_VAULT_REROLL'; attemptKey: string; purchases: number }
  | { type: 'MANUAL_REROLL'; dieIds: number[]; magicChoices?: MagicRerollChoice[] }
  | { type: 'INVOKE_CHAMELEON'; dieId: DieId }
  | { type: 'DEPLOY_TANK'; dieId: DieId }
  | { type: 'ARM_MAGIC'; dieId: DieId; face: StandardRank }
  | { type: 'DISARM_MAGIC'; dieId: DieId }
  | { type: 'FEED_FURNACE'; dieId: DieId; amount: number }
  | { type: 'SET_DIE_EFFECT_NUMBER'; dieId: DieId; effect: 'weighted' | 'jumpingBean'; number: StandardRank }
  | { type: 'UNLOCK_WARDEN_DIE'; dieId: number }
  | { type: 'TOGGLE_CHARGE'; hand?: HandId | null; dieIds?: number[] }
  | { type: 'ACTIVATE_BURN_IT_DOWN' }
  | { type: 'ACTIVATE_GREASE_THE_ENGINE' }
  | { type: 'ACTIVATE_BRIBERY' }
  | { type: 'ACTIVATE_LIGHTNING_STRIKE'; predictions: LightningStrikePrediction[]; magicChoices?: MagicRerollChoice[] }
  | { type: 'ACTIVATE_DARE_DEVIL' }
  | { type: 'ACCEPT_DOUBLE_OR_NOTHING' }
  | { type: 'DECLINE_DOUBLE_OR_NOTHING'; reason: 'expired' | 'ignored' }
  | { type: 'TOGGLE_ALL_IN' }
  | { type: 'ACTIVATE_ITEM'; itemId: ItemInstanceId; target?: ItemTarget }
  | { type: 'BUY_DIE'; offerId: number }
  | { type: 'MOVE_DIE'; source: DiceSlotRef; destination: DiceSlotRef;
      expectedSourceDieId: DieId; expectedDestinationDieId: DieId | null }
  | { type: 'SET_FORGE_INGREDIENT'; socket: 'A' | 'B'; dieId: DieId | null }
  | { type: 'CONFIRM_FORGE'; destination?: DiceSlotRef }
  | { type:'MERCHANT'; chapter:number; generation:number; expectedActionId:number; decision:import('./merchant').MerchantDecision }
  | { type: 'SELL_ITEM'; itemId: ItemInstanceId; expectedActionId: number }
  | { type: 'SELL_DIE'; questId?: string; epoch?: number; slot: DiceSlotRef; expectedDieId: DieId }
  | { type: 'TRAIN_HAND'; hand: HandId }
  | { type: 'CHOOSE_FLAME'; offerId: number; replaceSlot?: FlameSlotIndex }
  | { type: 'STOKE_FLAME'; flameInstanceId: FlameInstanceId; amount: number }
  | { type: 'CONTINUE_ROUND_SUMMARY' }
  | { type: 'CONTINUE_INFERNO_METER' }
  | { type: 'CONTINUE_INFERNO_EVALUATION' }
  | { type: 'START_HEXER_PRESENTATION'; encounterId?: string }
  | { type: 'CONTINUE_HEXER_ENCOUNTER'; encounterId?: string }
  | { type: 'CONTINUE_SCENARIO_RUN' }
  | { type: 'ENGULF_NOW' }
  | { type: 'NOT_YET' }
  | { type: 'CHOOSE_INFERNO_REWARD'; offerId: InfernoRewardOfferId }
  | { type: 'PLACE_INFERNO_DIE'; destination: DiceSlotRef; expectedDieId: DieId }
  | { type: 'CANCEL_INFERNO_MAKE_ROOM' }
  | { type: 'CONTINUE_FLAME_SELECTION' }
  | { type: 'SKIP_FLAME_SELECTION' }
  | { type: 'CHOOSE_SPECIAL_OFFER'; offerId: number; scope?: ItemRewardScope }
  | { type: 'RESOLVE_PELT'; questId: string; round: number; decision: 'replace' | 'sell' | 'leave'; replacedItemId?: number }
  | { type: 'CONFIRM_ITEM_REPLACEMENT'; offerId: number; replacedItemId: ItemInstanceId; scope?: ItemRewardScope }
  | { type: 'CANCEL_ITEM_REPLACEMENT'; scope?: ItemRewardScope }
  | { type: 'CONTINUE_SPECIAL_OFFER' }
  | { type: 'SKIP_SPECIAL_OFFER'; scope?: ItemRewardScope }
  | { type: 'RESTORE_LIFE' }
  | { type: 'RETRY_ROUND' }
  | { type: 'RETREAT' }
  | { type: 'REROLL_OFFERS' }
  | { type: 'SET_SHOP_STAGE'; stage: ShopStage }
  | { type: 'SHOP_BACK' }
  | { type: 'CONTINUE_BOSS_INTRO' }
  | { type: 'ACK_CAMP'; visitId: number }
  | { type: 'UNLOCK_SHOP_EXIT' }
  | { type: 'ADVANCE_INFERNO_VISIT'; chapter: number; stage: 'intro' | 'invest' | 'closing' }
  | { type: 'NEXT_CHAPTER' }
  | {type:'POLICE';choice:'attack'|'run'|'surrender';token:number}
  | {type:'RETURN_FROM_BATTLE';token:number}
  | { type: 'NEXT_ROUND' };
export interface RunLedgerRuntime {
  runId: string;
  actions: Action[];
  events: RunHistoryV2Event[];
  coverage: RunHistoryV2Coverage;
  committedActionId: number;
  committedHistorySeq: number;
}

export interface RunLedgerChunk {
  runId: string;
  ordinal: number;
  actionId: number | null;
  action: Action | null;
  events: RunHistoryV2Event[];
}

export interface RunSession { state: GameState; ledger: RunLedgerRuntime }
export interface Resolution {
  state: GameState;
  session: RunSession;
  events: GameEvent[];
  ledgerChunk: RunLedgerChunk;
  error?: string;
}
export interface RandomSource { next(): number }
export interface HandOption { id: HandId; combinations: number[][]; consumed: boolean }
