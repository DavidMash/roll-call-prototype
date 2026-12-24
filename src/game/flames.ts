import { effectiveEffects } from './specialDice';
import {
  isChargeFlame, chargePairBonus, HAND_FAMILY_FLAMES, type HandFamilyFlame, HAND_FAMILY_FLAME_IDS,
  HOT_STREAK_SEQUENCE, PROGRESSIVE_FLAME_SEQUENCES, FLAME_SCALING,
  standardFlameMultiplier, targetPracticeMultiplier, momentumChargeGain, thirdRailChargeGain,
  jumpStartChargeGain, fluxCapacitorChargeMultiplier, powerSurgeChargeMultiplier, handFamilyFlameMultiplier,
  speedDemonMultiplier, sixPackStartingMultiplier, minigunMultiplier, maxChargeContribution,
  hotStreakMultiplier, lowballMultiplier, fatCatMultiplier, vineyardMultiplier,
  missingPairMultiplier, oneShortMultiplier, potentialEnergyChargeGain, allHandsOnDeckChargeGain,
  casualMultiplier, freeRealEstateMultiplier, heavyHittersMultiplier, frankensteinMultiplier,
  highRollerMultiplier, cleanSweepMultiplier, benchWarmerMultiplier, epinephrineMultiplier,
  punchCardMultiplier, blackHoleMultiplier, assemblyLineMultiplier, gymBrosMultiplier,
  burnItDownChargeGain, greaseTheEngineChargeGain, lightningStrikeChargeGain, hotPotatoClockChargeGain,
  dareDevilMultiplier, doubleOrNothingMultiplier, allInMultiplier, BRIBERY_ROUND_GOLD_CAP,
  briberyXMultPerGold, briberyFactor, progressiveSequenceMultiplier
} from './flameScaling';
export * from './flameScaling';
import { activeFace, wholeDieEffectSuppressed } from './dice';
import { activeEncounterDice, availablePlayableDice, currentlyPlayableManualHands, lastPlayDanger } from './bosses';
import { availableHandIds, benchWarmerHand, casualHands, encounterHandIds, handIsStructurallyImpossible, HANDS,
  rightHand as isRightHand, rankedHands, ultimateHands, leftHand } from './hands';
import type { Board, Flame, FlameActivationDiagnostics, FlameInstance, FlameInstanceId, FlameSlotIndex, FlameSlots, GameState, HandId, Rarity, SpecialDieType, XMultFactor } from './types';
import { formatPlayerNumber } from './copy';
import type { ExactScore } from './scoreMath';
import type { RichText } from './richText';
import { flameDescriptionAtInvestment, flameVerboseDescription, plainDescription } from './effectDescriptions';

export interface FlameDefinition {
  name: string;
  shortName: string;
  description: string;
  verboseDescription: RichText;
  affectsXMult: boolean;
  rarity: Rarity;
}
const flameDefinition = (id: Flame, name: string, shortName: string, rarity: Rarity): FlameDefinition => {
  const verboseDescription = flameVerboseDescription(id);
  return { name, shortName, rarity, affectsXMult: true, description: plainDescription(verboseDescription), verboseDescription };
};
export const FLAMES: Record<Flame, FlameDefinition> = {
  ultimate: flameDefinition('ultimate', 'Ultimate', 'ULT', 'uncommon'),
  minigun: flameDefinition('minigun', 'Minigun', 'MINI', 'common'),
  hailMary: flameDefinition('hailMary', 'Hail Mary', 'HAIL', 'common'),
  fullOfGrace: flameDefinition('fullOfGrace', 'Full of Grace', 'GRACE', 'common'),
  momentum: flameDefinition('momentum', 'Momentum', 'MOM', 'common'),
  thirdRail: flameDefinition('thirdRail', 'Third Rail', 'RAIL', 'uncommon'),
  jumpStart: flameDefinition('jumpStart', 'Jump Start', 'JUMP', 'uncommon'),
  powerSurge: flameDefinition('powerSurge', 'Power Surge', 'SURGE', 'rare'),
  speedDemon: flameDefinition('speedDemon', 'Speed Demon', 'SPEED', 'rare'),
  sixPack: flameDefinition('sixPack', 'Six Pack', 'SIX', 'rare'),
  fluxCapacitor: flameDefinition('fluxCapacitor', 'Flux Capacitor', 'FLUX', 'rare'),
  fatCat: flameDefinition('fatCat', 'Fat Cat', 'CAT', 'uncommon'),
  vineyard: flameDefinition('vineyard', 'Vineyard', 'VINE', 'uncommon'),
  fetch: flameDefinition('fetch', 'Fetch', 'FETCH', 'uncommon'),
  targetPractice: flameDefinition('targetPractice', 'Target Practice', 'TARGET', 'rare'),
  hotStreak: flameDefinition('hotStreak', 'Hot Streak', 'STREAK', 'uncommon'),
  lowball: flameDefinition('lowball', 'Lowball', 'LOW', 'common'),
  straightShooter: flameDefinition('straightShooter', 'Straight Shooter', 'STR8', 'uncommon'),
  doubleDown: flameDefinition('doubleDown', 'Double Down', 'DBL', 'uncommon'),
  threesCompany: flameDefinition('threesCompany', 'Three’s Company', 'THREE', 'uncommon'),
  boxSet: flameDefinition('boxSet', 'Box Set', 'BOX', 'uncommon'),
  missingPair: flameDefinition('missingPair', 'Missing Pair', 'MISS', 'common'),
  oneShort: flameDefinition('oneShort', 'One Short', 'SHORT', 'common'),
  potentialEnergy: flameDefinition('potentialEnergy', 'Potential Energy', 'POT', 'uncommon'),
  allHandsOnDeck: flameDefinition('allHandsOnDeck', 'All Hands on Deck', 'DECK', 'uncommon'),
  casual: flameDefinition('casual', 'Casual', 'CAS', 'common'),
  freeRealEstate: flameDefinition('freeRealEstate', 'Free Real Estate', 'FREE', 'uncommon'),
  heavyHitters: flameDefinition('heavyHitters', 'Heavy Hitters', 'HEAVY', 'uncommon'),
  frankenstein: flameDefinition('frankenstein', 'Frankenstein', 'FRANK', 'rare'),
  highRoller: flameDefinition('highRoller', 'High Roller', 'HIGH', 'common'),
  cleanSweep: flameDefinition('cleanSweep', 'Clean Sweep', 'SWEEP', 'rare'),
  benchWarmer: flameDefinition('benchWarmer', 'Bench Warmer', 'BENCH', 'uncommon'),
  epinephrine: flameDefinition('epinephrine', 'Epinephrine', 'EPI', 'rare'),
  punchCard: flameDefinition('punchCard', 'Punch Card', 'PUNCH', 'common'),
  blackHole: flameDefinition('blackHole', 'Black Hole', 'BLACK', 'rare'),
  assemblyLine: flameDefinition('assemblyLine', 'Assembly Line', 'LINE', 'uncommon'),
  gymBros: flameDefinition('gymBros', 'Gym Bros', 'GYM', 'uncommon'),
  burnItDown: flameDefinition('burnItDown', 'Burn It Down', 'BURN', 'rare'),
  greaseTheEngine: flameDefinition('greaseTheEngine', 'Grease the Engine', 'GREASE', 'uncommon'),
  lightningStrike: flameDefinition('lightningStrike', 'Lightning Strike', 'STRIKE', 'rare'),
  hotPotatoClock: flameDefinition('hotPotatoClock', 'Hot Potato Clock', 'POTATO', 'uncommon'),
  dareDevil: flameDefinition('dareDevil', 'Dare Devil', 'DARE', 'rare'),
  doubleOrNothing: flameDefinition('doubleOrNothing', 'Double or Nothing', 'DOUBLE', 'rare'),
  allIn: flameDefinition('allIn', 'All In', 'ALL IN', 'rare'),
  topDown: flameDefinition('topDown', 'Top Down', 'TOP', 'rare'),
  countDown: flameDefinition('countDown', 'Count Down', 'COUNT', 'uncommon'),
  bribery: flameDefinition('bribery', 'Bribery', 'BRIBE', 'uncommon'),
};
export const FLAME_IDS = Object.keys(FLAMES) as Flame[];
export const XMult_FLAME_IDS = FLAME_IDS.filter(flame => FLAMES[flame].affectsXMult);
export function greaseTheEngineFeedProjection(investedGold: number, goldSpentThisRound: number, amount: number,
  chargeBefore: number, maxCharge: number): { acceptedGold: number; factor: number; chargeAfter: number } {
  let acceptedGold = 0;
  let chargeAfter = chargeBefore;
  while (acceptedGold < Math.max(0, Math.floor(amount)) && chargeAfter < maxCharge - 1e-9) {
    const marginal = greaseTheEngineChargeGain(investedGold, goldSpentThisRound + acceptedGold);
    if (marginal <= 1) break;
    chargeAfter = Number(Math.min(maxCharge, chargeAfter * marginal).toFixed(12));
    acceptedGold++;
  }
  return { acceptedGold,
    factor: acceptedGold > 0 ? greaseTheEngineChargeGain(investedGold, goldSpentThisRound, acceptedGold) : 1,
    chargeAfter };
}
export const DOUBLE_OR_NOTHING_HAND_COUNT = 3;
export function doubleOrNothingEligibleHands(
  state: Pick<Board, 'handLevels' | 'dice' | 'boss' | 'bossSilenced'>,
): HandId[] {
  const activeDieCount = activeEncounterDice(state).length;
  const possibleHands = encounterHandIds(state)
    .filter(hand => !handIsStructurallyImpossible(hand, activeDieCount));
  return rankedHands(state.handLevels, possibleHands).slice(0, DOUBLE_OR_NOTHING_HAND_COUNT);
}
/** Representative base factor, derived from the same full-strength formulas used by Flame details. */
export function flameBaseMultiplier(id: Flame, investedGold = 100, revision = 1): number {
  const investment = Math.max(0, Math.min(100, investedGold));
  if (isChargeFlame(id)) return maxChargeContribution(investment);
  if (id === 'hotStreak') return hotStreakMultiplier(investment, HOT_STREAK_SEQUENCE.length);
  if (id === 'topDown' || id === 'countDown')
    return progressiveSequenceMultiplier(id, investment, PROGRESSIVE_FLAME_SEQUENCES[id].hands.length - 1);
  if (id === 'bribery') return briberyFactor(investment, BRIBERY_ROUND_GOLD_CAP);
  return id === 'targetPractice' ? targetPracticeMultiplier(investment)
    : id === 'speedDemon' ? speedDemonMultiplier(investment, 0)
      : id === 'sixPack' ? sixPackStartingMultiplier(investment)
        : id === 'minigun' ? minigunMultiplier(investment, FLAME_SCALING.minigun.cappedStreak)
          : isHandFamilyFlame(id) ? handFamilyFlameMultiplier(id, investment)
            : id === 'lowball' ? lowballMultiplier(investment)
              : id === 'fatCat' ? fatCatMultiplier(investment, FLAME_SCALING.fatCat.maximumPlayedDice)
                : id === 'vineyard' ? vineyardMultiplier(investment, FLAME_SCALING.vineyard.maximumPlayedDice)
                  : id === 'missingPair' ? missingPairMultiplier(investment)
                    : id === 'oneShort' ? oneShortMultiplier(investment)
                      : id === 'casual' ? casualMultiplier(investment)
                        : id === 'freeRealEstate' ? freeRealEstateMultiplier(investment)
                          : id === 'heavyHitters' ? heavyHittersMultiplier(investment)
                            : id === 'frankenstein' ? frankensteinMultiplier(investment)
                              : id === 'highRoller' ? highRollerMultiplier(investment)
                                : id === 'cleanSweep' ? cleanSweepMultiplier(investment)
                                  : id === 'benchWarmer' ? benchWarmerMultiplier(investment)
                                    : id === 'epinephrine' ? epinephrineMultiplier(investment, revision)
                                      : id === 'punchCard' ? punchCardMultiplier(investment, revision)
                                        : id === 'blackHole' ? blackHoleMultiplier(investment, 4)
                                          : id === 'assemblyLine' ? assemblyLineMultiplier(investment, 5)
                                            : id === 'gymBros' ? gymBrosMultiplier(investment, 5)
                                              : id === 'dareDevil' ? dareDevilMultiplier(investment, 4)
                                                : id === 'doubleOrNothing' ? doubleOrNothingMultiplier(investment)
                                                  : id === 'allIn' ? allInMultiplier(investment)
                                                    : standardFlameMultiplier(investment);
}
export function flameEffectText(id: Flame, investedGold: number, board: Board): string {
  return plainDescription(flameDescriptionAtInvestment(id, investedGold, board));
}

export interface FlameDetailsPresentation {
  currentLabel: 'Current XMULT' | 'Current Effect';
  currentValue: string;
  maxChargeContribution: number | null;
}

/** Player-facing numeric Flame state, derived exclusively from the authoritative Flame formulas above. */
export function flameDetailsPresentation(id: Flame, investedGold: number, board: Board): FlameDetailsPresentation {
  const investment = Math.max(0, Math.min(100, investedGold));
  if (isChargeFlame(id)) {
    const currentValue = id === 'momentum' ? `×${formatPlayerNumber(momentumChargeGain(investment))} Charge per Play`
      : id === 'thirdRail' ? `×${formatPlayerNumber(thirdRailChargeGain(investment))} Charge per Rolled 3`
        : id === 'jumpStart' ? `×${formatPlayerNumber(jumpStartChargeGain(investment))} Charge per rerolled die`
          : id === 'powerSurge' ? `×${formatPlayerNumber(powerSurgeChargeMultiplier(investment))} Charge on highest-level Hand`
            : id === 'fluxCapacitor' ? `×${formatPlayerNumber(fluxCapacitorChargeMultiplier(investment, 1))} Charge when 1 other die is affected`
              : id === 'potentialEnergy' ? `×${formatPlayerNumber(potentialEnergyChargeGain(investment))} Charge per qualifying Play`
                : id === 'allHandsOnDeck' ? `×${formatPlayerNumber(allHandsOnDeckChargeGain(investment, availablePlayableDice(board).length))} Charge for Playing all ${availablePlayableDice(board).length} available dice`
                  : id === 'burnItDown' ? `up to ×${formatPlayerNumber(burnItDownChargeGain(investment, 1))} Charge per sacrifice`
                    : id === 'greaseTheEngine' ? `next 1 Gold: ×${formatPlayerNumber(greaseTheEngineChargeGain(
                      investment, board.interactiveFlames.greaseTheEngineGoldSpentThisRound))} Charge · ${board.interactiveFlames.greaseTheEngineGoldSpentThisRound} Gold fed this Round`
                      : id === 'lightningStrike' ? `×${formatPlayerNumber(lightningStrikeChargeGain(investment))} Charge on a correct prediction`
                        : `×${formatPlayerNumber(hotPotatoClockChargeGain(investment, board.interactiveFlames.hotPotatoStreak + 1))} Charge on the next avoidance`;
    return { currentLabel: 'Current Effect', currentValue,
      maxChargeContribution: maxChargeContribution(investment) };
  }
  if (id === 'hotStreak') {
    return { currentLabel: 'Current XMULT',
      currentValue: board.hotStreakGoal ? `×${formatPlayerNumber(hotStreakMultiplier(investment, board.hotStreakCharges + 1))} on ${HANDS[board.hotStreakGoal].name}` : 'No target Hand',
      maxChargeContribution: null };
  }
  if (id === 'topDown' || id === 'countDown') {
    const sequence = PROGRESSIVE_FLAME_SEQUENCES[id];
    const progress = Math.max(0, Math.min(sequence.hands.length, board.progressiveFlames[id] ?? 0));
    return { currentLabel: 'Current XMULT',
      currentValue: progress >= sequence.hands.length
        ? `Complete · ${progress}/${sequence.hands.length}`
        : `Next: ${HANDS[sequence.hands[progress]].name} · ${progress}/${sequence.hands.length} · ×${formatPlayerNumber(progressiveSequenceMultiplier(id, investment, progress))}`,
      maxChargeContribution: null };
  }
  if (id === 'bribery') {
    const pending = board.interactiveFlames.briberyPendingGold;
    const factor = briberyFactor(investment, pending);
    return { currentLabel: 'Current XMULT',
      currentValue: pending > 0
        ? `×${formatPlayerNumber(factor)} armed · ${pending} Gold pending`
        : `+${formatPlayerNumber(briberyXMultPerGold(investment))} per Gold · ${BRIBERY_ROUND_GOLD_CAP} Gold Round cap`,
      maxChargeContribution: null };
  }
  const multiplier = flameBaseMultiplier(id, investment, board.rulesRevision);
  const strength = `×${formatPlayerNumber(multiplier)}`;
  const perMatchingDie = id === 'fatCat' || id === 'vineyard' || id === 'assemblyLine' || id === 'gymBros';
  return { currentLabel: 'Current XMULT', currentValue: perMatchingDie ? `${strength} with five matching dice` : `up to ${strength}`,
    maxChargeContribution: null };
}

export function flameFullEffectText(id: Flame): string {
  return FLAMES[id].description;
}
export const isFlame = (value: unknown): value is Flame => typeof value === 'string' && Object.hasOwn(FLAMES, value);
export const FLAME_SLOT_COUNT = 5;
export const emptyFlameSlots = (): FlameSlots => [null, null, null, null, null];
export const flameInstances = (state: Pick<Board, 'flameSlots'>): FlameInstance[] =>
  state.flameSlots.filter((flame): flame is FlameInstance => flame !== null);
export const flameInstanceById = (state: Pick<Board, 'flameSlots'>, instanceId: FlameInstanceId): FlameInstance | null =>
  flameInstances(state).find(flame => flame.instanceId === instanceId) ?? null;
export const flameSlotOf = (state: Pick<Board, 'flameSlots'>, instanceId: FlameInstanceId): FlameSlotIndex | null => {
  const index = state.flameSlots.findIndex(flame => flame?.instanceId === instanceId);
  return index < 0 ? null : index as FlameSlotIndex;
};
export const flameByType = (state: Pick<Board, 'flameSlots'>, type: Flame): FlameInstance | null =>
  flameInstances(state).find(flame => flame.type === type) ?? null;
export const flameInvestment = (flame: FlameInstance | null | undefined) =>
  Math.max(0, Math.min(100, flame?.investedGold ?? 0));

export interface FlameStokeLimits {
  remainingCapacity: number;
  affordableAmount: number;
  maximumAmount: number;
}

/** Shared investment limits used by both action validation and the Shop control. */
export function flameStokeLimits(state: Pick<Board, 'flameSlots' | 'gold'>,
  instanceId: FlameInstanceId): FlameStokeLimits {
  const flame = flameInstanceById(state, instanceId);
  const remainingCapacity = flame?.stage === 'ember' ? Math.max(0, 100 - flameInvestment(flame)) : 0;
  const affordableAmount = Math.max(0, Math.floor(state.gold));
  return { remainingCapacity, affordableAmount,
    maximumAmount: Math.min(remainingCapacity, affordableAmount) };
}

type FlameInstanceRuntime = Pick<Board, 'flameSlots' | 'nextFlameInstanceId'>;

export function normalizeFlameInstanceRuntime(state: FlameInstanceRuntime): void {
  if (!Array.isArray(state.flameSlots) || state.flameSlots.length !== FLAME_SLOT_COUNT) state.flameSlots = emptyFlameSlots();
  state.nextFlameInstanceId = Math.max(1, Math.floor(state.nextFlameInstanceId ?? 1));
  const normalized = emptyFlameSlots();
  const used = new Set<number>();
  const types = new Set<Flame>();
  for (let index = 0; index < state.flameSlots.length; index++) {
    const candidate = state.flameSlots[index];
    if (!candidate || !isFlame(candidate.type) || types.has(candidate.type)) continue;
    let instanceId = Number.isInteger(candidate.instanceId) && candidate.instanceId > 0 && !used.has(candidate.instanceId)
      ? candidate.instanceId : state.nextFlameInstanceId++;
    while (used.has(instanceId)) instanceId = state.nextFlameInstanceId++;
    const investedGold = flameInvestment(candidate);
    normalized[index as FlameSlotIndex] = { ...candidate, instanceId, investedGold,
      stage: investedGold >= 100 || candidate.stage === 'bonfire' ? 'bonfire' : 'ember' };
    used.add(instanceId); types.add(candidate.type);
  }
  state.flameSlots = normalized;
  if (used.size) state.nextFlameInstanceId = Math.max(state.nextFlameInstanceId, Math.max(...used) + 1);
}

export function currentFlameInstanceId(state: Pick<Board, 'flameSlots'>, flame: Flame): FlameInstanceId | null {
  return flameByType(state, flame)?.instanceId ?? null;
}

export function createFlameInstance(state: Pick<Board, 'nextFlameInstanceId'>, flame: Flame): FlameInstance {
  const instanceId = Math.max(1, Math.floor(state.nextFlameInstanceId));
  state.nextFlameInstanceId = instanceId + 1;
  return { instanceId, type: flame, investedGold: 0, stage: 'ember' };
}

/** Low-level authoritative placement used by acquisition and curated/debug fixtures. */
export function placeFlameInstance(state: Pick<Board, 'flameSlots' | 'nextFlameInstanceId'>,
  type: Flame, investedGold = 0, requestedSlot?: FlameSlotIndex): FlameInstance {
  if (flameByType(state, type)) throw new Error(`Flame type ${type} is already owned.`);
  const available = state.flameSlots.findIndex(slot => slot === null);
  const slot = requestedSlot ?? (available < 0 ? undefined : available as FlameSlotIndex);
  if (slot === undefined || slot < 0 || slot >= FLAME_SLOT_COUNT || state.flameSlots[slot] !== null)
    throw new Error('Choose an empty Flame slot.');
  const instance = createFlameInstance(state, type);
  instance.investedGold = Math.max(0, Math.min(100, investedGold));
  instance.stage = instance.investedGold >= 100 ? 'bonfire' : 'ember';
  state.flameSlots[slot] = instance;
  return instance;
}

export function removeFlameInstance(state: Pick<Board, 'flameSlots'>, instanceId: FlameInstanceId): void {
  const slot = flameSlotOf(state, instanceId);
  if (slot !== null) state.flameSlots[slot] = null;
}
export const hasOwnedFlame = (state: Pick<Board, 'flameSlots'>, id: Flame) => flameByType(state, id) !== null;
export const hasOwnedChargeFlame = (state: Pick<Board, 'flameSlots'>) => flameInstances(state).some(flame => isChargeFlame(flame.type));
export function calculateMaxChargeForInstances(instances: readonly Pick<FlameInstance, 'type' | 'investedGold'>[]): number {
  const investments = instances
    .filter(flame => isChargeFlame(flame.type))
    .map(flame => flame.investedGold);
  const individual = investments.reduce((sum, gold) => sum + (maxChargeContribution(gold) - 1), 0);
  let pairSynergy = 0;
  for (let left = 0; left < investments.length; left++) {
    for (let right = left + 1; right < investments.length; right++) {
      pairSynergy += chargePairBonus(investments[left], investments[right]);
    }
  }
  return Number((1 + individual + pairSynergy).toFixed(12));
}
export function calculateMaxCharge(state: Pick<Board, 'flameSlots'>): number {
  return calculateMaxChargeForInstances(flameInstances(state));
}
export function recalculateMaxCharge(state: Pick<Board, 'flameSlots' | 'chargeXMult' | 'maxCharge' | 'chargeArmed'>): void {
  state.maxCharge = calculateMaxCharge(state);
  state.chargeXMult = Number(Math.min(Math.max(1, state.chargeXMult), state.maxCharge).toFixed(12));
  if (state.chargeXMult <= 1) state.chargeArmed = false;
}
export const hasXMultFlame = (state: Pick<Board, 'flameSlots'>) =>
  flameInstances(state).some(flame => FLAMES[flame.type].affectsXMult);

export interface HandStartSnapshot {
  score: ExactScore;
  target: ExactScore;
  infernoMultiplier: ExactScore;
  gold: number;
  manualRerollsRemaining: number;
  manualRerollsUsed: number;
  playSource: import('./types').HandPlaySource;
  roundPlayCount: number;
  lives: number;
  roundStartLives: number;
  rulesRevision?: Board['rulesRevision'];
  roundStartRosterSize: number;
  precedingShopDiePurchase: boolean;
  dareDevilCount: number;
  briberyPendingGold: number;
  allIn: boolean;
  doubleOrNothingRedemption: boolean;
  previousPlays: number;
  ultimateHands: HandId[];
  casualHands: HandId[];
  ultimatePlayable: boolean;
  benchWarmerHand: HandId;
  targetPracticeHand: HandId | null;
  hotStreakGoal: HandId | null;
  hotStreakCharges: number;
  handFamilyFlameStages: Partial<Record<Flame, import('./types').HandFamilyFlameStage>>;
  progressiveFlames: import('./types').ProgressiveFlameRuntime;
  chargeXMult: number;
  chargeArmed: boolean;
  speedDemonDecisionMs: number | null;
  sixPackXMult: number;
  sixPackLeftHandsPlayed: number;
  minigunLeftStreak: number;
  lastPlayDanger: import('./bosses').LastPlayDanger;
  selectedDieIds: number[];
  availablePlayableDieIds: number[];
  playedDiceScoringPips: number;
  cleanSweepCompletesCycle: boolean;
  scoringDiceEnhancementCount: number;
  bossFactor: number;
  lifetimeNormalShopGoldSpent: number;
  flames: FlameInstance[];
  fetchTarget: { dieId: number; physicalFace: import('./types').Rank } | null;
  dice: { dieId: number; rosterSlot: number | null; faceValue: number; physicalFace: import('./types').Rank;
    activeEffects: SpecialDieType[]; enhancementCount: number }[];
}

export function captureHandStart(state: Pick<GameState, 'rulesRevision' | 'score' | 'target' | 'infernoMultiplier' | 'gold' | 'manualRerollsRemaining' | 'manualRerollsUsedThisRound' | 'specialOfferEffects' | 'handPlayCounts' | 'handLevels' | 'targetPracticeHand' | 'hotStreakGoal' | 'hotStreakCharges' | 'handFamilyFlameStages' | 'progressiveFlames' | 'chargeXMult' | 'chargeArmed' | 'sixPackXMult' | 'sixPackLeftHandsPlayed' | 'minigunLeftStreak' | 'flameSlots' | 'dice' | 'dieRoundState' | 'lifetimeNormalShopGoldSpent' | 'boss' | 'bossSilenced' | 'consumed' | 'scorecardCycleConsumed' | 'fetchTarget' | 'roundPlayCount' | 'lives' | 'roundStartLives' | 'roundStartRosterSize' | 'precedingShopDiePurchase' | 'interactiveFlames' | 'infernoRewards'>, hand: HandId, selectedDieIds: number[], speedDemonDecisionMs: number | null = null, playSource: import('./types').HandPlaySource = 'manual', wager: { allIn?: boolean; doubleOrNothingRedemption?: boolean } = {}): HandStartSnapshot {
  const hands = availableHandIds(state);
  const ultimate = ultimateHands(state.handLevels, hands);
  const availableDice = availablePlayableDice(state);
  return {
    score: state.score,
    target: state.target,
    infernoMultiplier: state.infernoMultiplier,
    gold: state.gold,
    manualRerollsRemaining: state.manualRerollsRemaining,
    manualRerollsUsed: state.manualRerollsUsedThisRound,
    playSource,
    roundPlayCount: state.roundPlayCount,
    lives: state.lives,
    roundStartLives: state.roundStartLives,
    rulesRevision: state.rulesRevision,
    roundStartRosterSize: state.roundStartRosterSize,
    precedingShopDiePurchase: state.precedingShopDiePurchase,
    dareDevilCount: state.interactiveFlames.dareDevilCount,
    briberyPendingGold: state.interactiveFlames.briberyPendingGold,
    allIn: wager.allIn === true,
    doubleOrNothingRedemption: wager.doubleOrNothingRedemption === true,
    previousPlays: state.handPlayCounts[hand] ?? 0,
    ultimateHands: ultimate,
    casualHands: casualHands(state.handLevels, hands),
    ultimatePlayable: ultimate.some(target => currentlyPlayableManualHands(state).includes(target)),
    benchWarmerHand: benchWarmerHand(state.handLevels, hands, state.rulesRevision ?? 1),
    targetPracticeHand: state.targetPracticeHand,
    hotStreakGoal: state.hotStreakGoal,
    hotStreakCharges: state.hotStreakCharges,
    handFamilyFlameStages: { ...state.handFamilyFlameStages },
    progressiveFlames: { ...state.progressiveFlames },
    chargeXMult: state.chargeXMult,
    chargeArmed: state.chargeArmed,
    speedDemonDecisionMs,
    sixPackXMult: state.sixPackXMult,
    sixPackLeftHandsPlayed: state.sixPackLeftHandsPlayed,
    minigunLeftStreak: state.minigunLeftStreak,
    lastPlayDanger: lastPlayDanger(state, hand, selectedDieIds),
    selectedDieIds: [...selectedDieIds],
    availablePlayableDieIds: availableDice.map(die => die.id),
    playedDiceScoringPips: 0,
    cleanSweepCompletesCycle: false,
    scoringDiceEnhancementCount: 0,
    bossFactor: state.bossSilenced ? 1
      : state.boss?.type === 'fly' && !state.boss.caught && hand !== state.boss.flyHand ? .5
        : state.boss?.type === 'quickdraw' && isRightHand(hand) && state.boss.rightShotUsed ? .25
          : state.boss?.type === 'pendulum'
            && (leftHand(hand) ? 'left' : 'right') !== state.boss.requestedSection ? .5 : 1,
    lifetimeNormalShopGoldSpent: state.lifetimeNormalShopGoldSpent,
    fetchTarget: state.fetchTarget ? { ...state.fetchTarget } : null,
    flames: structuredClone(flameInstances(state)),
    dice: state.dice.map(die => ({ dieId: die.id,
      rosterSlot: die.owner === 'player' ? state.dice.filter(item => item.owner === 'player').findIndex(item => item.id === die.id) : null,
      faceValue: activeFace(die).rank, physicalFace: die.value,
      activeEffects: die.owner === 'player' && !wholeDieEffectSuppressed(die)
        ? [...new Set(effectiveEffects(die).map(effect => effect.type))] : [],
      enhancementCount: die.owner === 'player' ? effectiveEffects(die).length : 0 })),
  };
}

export const playedDice = (snapshot: HandStartSnapshot) => {
  const selected = new Set(snapshot.selectedDieIds);
  return snapshot.dice.filter(die => selected.has(die.dieId));
};

/** Counts selected/Played dice with at least one requested active effect. Each die counts at most once. */
export function countPlayedDiceWithActiveEffects(snapshot: HandStartSnapshot,
  requestedEffects: readonly SpecialDieType[]): number {
  const requested = new Set<SpecialDieType>(requestedEffects);
  return playedDice(snapshot).filter(die => die.activeEffects.some(effect => requested.has(effect))).length;
}

export function playedDiceFaceMajorityCounts(snapshot: HandStartSnapshot, faces: readonly number[]): {
  played: number; matching: number; qualifies: boolean;
} {
  const dice = playedDice(snapshot);
  const requested = new Set(faces);
  const matching = dice.filter(die => requested.has(die.faceValue)).length;
  return { played: dice.length, matching, qualifies: matching > dice.length / 2 };
}
export function lowballPlayedDiceCounts(snapshot: HandStartSnapshot): { played: number; low: number; qualifies: boolean } {
  const { played, matching, qualifies } = playedDiceFaceMajorityCounts(snapshot, [1, 2, 3]);
  return { played, low: matching, qualifies };
}
export function highRollerPlayedDiceCounts(snapshot: HandStartSnapshot): { played: number; high: number; qualifies: boolean } {
  const { played, matching, qualifies } = playedDiceFaceMajorityCounts(snapshot, [4, 5, 6]);
  return { played, high: matching, qualifies };
}
export function countScoringDiceEnhancementComponents(snapshot: HandStartSnapshot, scoringDieIds: readonly number[]): number {
  const scoring = new Set(scoringDieIds);
  return snapshot.dice.filter(die => scoring.has(die.dieId)).reduce((sum, die) => sum + die.enhancementCount, 0);
}

const qualifies = (id: Flame, snapshot: HandStartSnapshot, hand: HandId, scoringDieIds: number[]) => {
  switch (id) {
    case 'ultimate': return snapshot.ultimateHands.includes(hand);
    case 'minigun': return leftHand(hand);
    case 'hailMary': return snapshot.manualRerollsRemaining === 0;
    case 'fullOfGrace': return snapshot.lastPlayDanger !== 'none';
    case 'lowball': return lowballPlayedDiceCounts(snapshot).qualifies;
    case 'highRoller': return highRollerPlayedDiceCounts(snapshot).qualifies;
    case 'targetPractice': return hand === snapshot.targetPracticeHand;
    case 'fatCat': return countPlayedDiceWithActiveEffects(snapshot, ['golden', 'jackpot']) > 0;
    case 'vineyard': return countPlayedDiceWithActiveEffects(snapshot, ['vintage']) > 0;
    case 'fetch': return snapshot.fetchTarget !== null && snapshot.dice.some(die => scoringDieIds.includes(die.dieId)
      && die.dieId === snapshot.fetchTarget!.dieId && die.physicalFace === snapshot.fetchTarget!.physicalFace);
    case 'straightShooter':
    case 'doubleDown':
    case 'threesCompany':
    case 'boxSet': return snapshot.handFamilyFlameStages[id] === 'payoff' && hand === HAND_FAMILY_FLAMES[id].payoff;
    case 'missingPair': return hand === 'pair' || hand === 'threeKind';
    case 'oneShort': return hand === 'smallStraight' || hand === 'fourKind';
    case 'casual': return snapshot.casualHands.includes(hand) && snapshot.manualRerollsUsed === 0;
    case 'freeRealEstate': return snapshot.playSource !== 'manual';
    case 'heavyHitters': return snapshot.playedDiceScoringPips > playedDice(snapshot)
      .reduce((sum, die) => sum + die.faceValue, 0);
    case 'frankenstein': return snapshot.scoringDiceEnhancementCount > 2 * snapshot.selectedDieIds.length;
    case 'cleanSweep': return snapshot.cleanSweepCompletesCycle;
    case 'benchWarmer': return hand === snapshot.benchWarmerHand;
    case 'epinephrine': return (snapshot.rulesRevision ?? 1) >= 23 ? snapshot.lives === 1 : snapshot.roundStartLives === 1 && snapshot.roundPlayCount === 0;
    case 'punchCard': return snapshot.precedingShopDiePurchase && ((snapshot.rulesRevision ?? 1) >= 23 || snapshot.roundPlayCount === 0);
    case 'blackHole': return snapshot.roundStartRosterSize < 5 && ((snapshot.rulesRevision ?? 1) >= 2 || snapshot.roundPlayCount === 0);
    case 'assemblyLine': return countPlayedDiceWithActiveEffects(snapshot, ['clockwork']) > 0;
    case 'gymBros': return countPlayedDiceWithActiveEffects(snapshot, ['workout']) > 0;
    case 'dareDevil': return snapshot.dareDevilCount > 0 && snapshot.ultimateHands.includes(hand);
    case 'doubleOrNothing': return snapshot.playSource === 'manual' && snapshot.doubleOrNothingRedemption;
    case 'allIn': return snapshot.playSource === 'manual' && snapshot.allIn;
    case 'bribery': return snapshot.playSource === 'manual' && snapshot.briberyPendingGold > 0;
    case 'topDown':
    case 'countDown': {
      const sequence = PROGRESSIVE_FLAME_SEQUENCES[id];
      return sequence.hands[snapshot.progressiveFlames[id]] === hand;
    }
    case 'hotStreak': return hand === snapshot.hotStreakGoal;
    case 'speedDemon': return snapshot.speedDemonDecisionMs !== null;
    default: return true;
  }
};
function factorValue(id: Flame, investedGold: number, snapshot: HandStartSnapshot, _scoringDieIds: number[]): number {
  switch (id) {
    case 'targetPractice': return targetPracticeMultiplier(investedGold);
    case 'minigun': return minigunMultiplier(investedGold, snapshot.minigunLeftStreak + 1);
    case 'lowball': return lowballMultiplier(investedGold);
    case 'fatCat': return fatCatMultiplier(investedGold, countPlayedDiceWithActiveEffects(snapshot, ['golden', 'jackpot']));
    case 'vineyard': return vineyardMultiplier(investedGold, countPlayedDiceWithActiveEffects(snapshot, ['vintage']));
    case 'hotStreak': return hotStreakMultiplier(investedGold, snapshot.hotStreakCharges + 1);
    case 'speedDemon': return speedDemonMultiplier(investedGold, snapshot.speedDemonDecisionMs ?? 10000);
    case 'sixPack': return snapshot.sixPackXMult;
    case 'straightShooter':
    case 'doubleDown':
    case 'threesCompany':
    case 'boxSet': return handFamilyFlameMultiplier(id, investedGold);
    case 'missingPair': return missingPairMultiplier(investedGold);
    case 'oneShort': return oneShortMultiplier(investedGold);
    case 'highRoller': return highRollerMultiplier(investedGold);
    case 'casual': return casualMultiplier(investedGold);
    case 'freeRealEstate': return freeRealEstateMultiplier(investedGold);
    case 'heavyHitters': return heavyHittersMultiplier(investedGold);
    case 'frankenstein': return frankensteinMultiplier(investedGold);
    case 'cleanSweep': return cleanSweepMultiplier(investedGold);
    case 'benchWarmer': return benchWarmerMultiplier(investedGold);
    case 'epinephrine': return epinephrineMultiplier(investedGold, snapshot.rulesRevision);
    case 'punchCard': return punchCardMultiplier(investedGold, snapshot.rulesRevision);
    case 'blackHole': return blackHoleMultiplier(investedGold, Math.max(0, 5 - snapshot.roundStartRosterSize));
    case 'assemblyLine': return assemblyLineMultiplier(investedGold, countPlayedDiceWithActiveEffects(snapshot, ['clockwork']));
    case 'gymBros': return gymBrosMultiplier(investedGold, countPlayedDiceWithActiveEffects(snapshot, ['workout']));
    case 'dareDevil': return dareDevilMultiplier(investedGold, snapshot.dareDevilCount);
    case 'doubleOrNothing': return doubleOrNothingMultiplier(investedGold);
    case 'allIn': return allInMultiplier(investedGold);
    case 'bribery': return briberyFactor(investedGold, snapshot.briberyPendingGold);
    case 'topDown':
    case 'countDown': return progressiveSequenceMultiplier(id, investedGold, snapshot.progressiveFlames[id]);
    default: return standardFlameMultiplier(investedGold);
  }
}
function factorInput(id: Flame, snapshot: HandStartSnapshot, _scoringDieIds: number[]): {
  input?: number; detail?: string; diagnostics?: FlameActivationDiagnostics;
} {
  if (id === 'fatCat') {
    const matching = countPlayedDiceWithActiveEffects(snapshot, ['golden', 'jackpot']);
    return { input: matching, detail: `${matching} matching Played dice`, diagnostics: {
      playedDiceCount: snapshot.selectedDieIds.length, matchingPlayedDiceCount: matching } };
  }
  if (id === 'vineyard') {
    const matching = countPlayedDiceWithActiveEffects(snapshot, ['vintage']);
    return { input: matching, detail: `${matching} matching Played dice`, diagnostics: {
      playedDiceCount: snapshot.selectedDieIds.length, matchingPlayedDiceCount: matching } };
  }
  if (id === 'assemblyLine' || id === 'gymBros') {
    const matching = countPlayedDiceWithActiveEffects(snapshot, [id === 'assemblyLine' ? 'clockwork' : 'workout']);
    return { input: matching, detail: `${matching} matching Played dice`, diagnostics: {
      playedDiceCount: snapshot.selectedDieIds.length, matchingPlayedDiceCount: matching } };
  }
  if (id === 'fetch' && snapshot.fetchTarget) {
    const slot = snapshot.dice.find(die => die.dieId === snapshot.fetchTarget!.dieId)?.rosterSlot;
    return { detail: `FETCH target ${slot === null || slot === undefined ? `die #${snapshot.fetchTarget.dieId}` : `D${slot + 1}`} face ${snapshot.fetchTarget.physicalFace}` };
  }
  if (id === 'lowball') {
    const counts = lowballPlayedDiceCounts(snapshot);
    return { input: counts.low, detail: `${counts.low} of ${counts.played} Played dice showed 1–3`, diagnostics: {
      playedDiceCount: counts.played, qualifyingLowFaceCount: counts.low } };
  }
  if (id === 'highRoller') {
    const counts = highRollerPlayedDiceCounts(snapshot);
    return { input: counts.high, detail: `${counts.high} of ${counts.played} Played dice showed 4–6`, diagnostics: {
      playedDiceCount: counts.played, qualifyingHighFaceCount: counts.high } };
  }
  if (id === 'casual') return { diagnostics: { qualifyingHands: snapshot.casualHands,
    manualRerollsUsed: snapshot.manualRerollsUsed } };
  if (id === 'freeRealEstate') return { diagnostics: { freePlaySource: snapshot.playSource } };
  if (id === 'heavyHitters') return { diagnostics: {
    playedFaceValueTotal: playedDice(snapshot).reduce((sum, die) => sum + die.faceValue, 0),
    playedDiceScoringPips: snapshot.playedDiceScoringPips } };
  if (id === 'frankenstein') return { diagnostics: { scoringDiceEnhancementCount: snapshot.scoringDiceEnhancementCount,
    playedDiceCount: snapshot.selectedDieIds.length, enhancementThreshold: 2 * snapshot.selectedDieIds.length } };
  if (id === 'cleanSweep') return { diagnostics: { scorecardCycleCompletion: true } };
  if (id === 'benchWarmer') return { diagnostics: { benchWarmerHand: snapshot.benchWarmerHand } };
  if (id === 'epinephrine' && (snapshot.rulesRevision ?? 1) >= 23) return { input: snapshot.lives, detail: 'Final Heart' };
  if (id === 'epinephrine') return { diagnostics: { roundStartLives: snapshot.roundStartLives } };
  if (id === 'punchCard') return { diagnostics: { precedingShopDiePurchase: snapshot.precedingShopDiePurchase } };
  if (id === 'blackHole') return { input: Math.max(0, 5 - snapshot.roundStartRosterSize), diagnostics: {
    roundStartRosterSize: snapshot.roundStartRosterSize, missingRosterDice: Math.max(0, 5 - snapshot.roundStartRosterSize) } };
  if (id === 'dareDevil') return { input: snapshot.dareDevilCount, diagnostics: {
    dareCount: snapshot.dareDevilCount, storedUltimateFactor: dareDevilMultiplier(
      snapshot.flames.find(flame => flame.type === 'dareDevil')?.investedGold ?? 0, snapshot.dareDevilCount),
    ultimateHand: snapshot.ultimateHands[0] } };
  if (id === 'bribery') return { input: snapshot.briberyPendingGold,
    detail: `${snapshot.briberyPendingGold} Gold pending` };
  if (id === 'sixPack') return { input: snapshot.sixPackLeftHandsPlayed, diagnostics: {
    currentFactor: snapshot.sixPackXMult, leftDecayStep: snapshot.sixPackLeftHandsPlayed } };
  if (id === 'minigun') return { input: snapshot.minigunLeftStreak + 1, diagnostics: {
    leftStreak: snapshot.minigunLeftStreak + 1 } };
  if (id === 'speedDemon') return { input: snapshot.speedDemonDecisionMs ?? undefined,
    diagnostics: { decisionMs: snapshot.speedDemonDecisionMs ?? undefined } };
  if (id === 'hotStreak') return { input: snapshot.hotStreakCharges + 1, detail: `successful sequence charge ${formatPlayerNumber(snapshot.hotStreakCharges + 1)}` };
  if (id === 'topDown' || id === 'countDown') {
    const step = snapshot.progressiveFlames[id];
    const required = PROGRESSIVE_FLAME_SEQUENCES[id].hands[step];
    return { input: step + 1, detail: `sequence step ${step + 1}`,
      diagnostics: { sequenceStepIndex: step, sequenceRequiredHand: required,
        sequenceCompleted: step + 1 >= PROGRESSIVE_FLAME_SEQUENCES[id].hands.length } };
  }
  return {};
}
function contributions(snapshot: HandStartSnapshot, hand: HandId, scoringDieIds: number[]): XMultFactor[] {
  const result: XMultFactor[] = [];
  if (snapshot.chargeArmed && snapshot.chargeXMult > 1) result.push({ source: 'charge', value: snapshot.chargeXMult, dieId: null, detail: 'armed stored Charge' });
  for (const flame of snapshot.flames) {
    const id = flame.type;
    if (!FLAMES[id]?.affectsXMult || isChargeFlame(id) || !qualifies(id, snapshot, hand, scoringDieIds)) continue;
    const value = factorValue(id, flame.investedGold, snapshot, scoringDieIds);
    if (value > 1 || id === 'speedDemon' || id === 'fetch' || isHandFamilyFlame(id)) {
      const context = factorInput(id, snapshot, scoringDieIds);
      result.push({ source: id, value, dieId: null, flameInstanceId: flame.instanceId, ...context,
        diagnostics: { ...context.diagnostics, currentFactor: value },
        detail: `${flame.stage === 'bonfire' ? 'Bonfire' : 'Ember'}${context.detail ? `; ${context.detail}` : ''}` });
    }
  }
  return result;
}
export function handXMultContributions(snapshot: HandStartSnapshot, hand: HandId, _handLevel: number, scoringDieIds: number[]): XMultFactor[] {
  return contributions(snapshot, hand, scoringDieIds);
}
export const composeXMult = (factors: readonly (number | XMultFactor)[]) =>
  Number(factors.map(item => typeof item === 'number' ? item : item.value).sort((a, b) => a - b)
    .reduce((product, value) => product * value, 1).toFixed(12));
export const ownedFlameIds = (state: Pick<Board, 'flameSlots'>) => new Set<Flame>(flameInstances(state).map(flame => flame.type));
const hasBuildDie = (state: Pick<GameState, 'dice'>, types: readonly import('./types').DieType[]) =>
  state.dice.some(die => die.owner === 'player' && die.effects.some(effect => types.includes(effect.type)));
export const FREE_PLAY_EFFECT_TYPES = ['freePlay', 'jumpingBean'] as const satisfies readonly SpecialDieType[];
export const buildCanProduceFreePlays = (state: Pick<GameState, 'dice'>) => hasBuildDie(state, FREE_PLAY_EFFECT_TYPES);

/** Build prerequisites required by actual Flame activation paths. Self-enabling Flames remain unrestricted. */
export function flameEligible(state: Pick<GameState, 'dice' | 'flameSlots' | 'infernoRewards'>, id: Flame): boolean {
  if (id === 'doubleDown') return availableHandIds(state).includes('twoPair');
  if (id === 'fatCat') return hasBuildDie(state, ['golden', 'jackpot']);
  if (id === 'vineyard') return hasBuildDie(state, ['vintage']);
  if (id === 'fluxCapacitor') return hasBuildDie(state, ['magnetic']);
  if (id === 'freeRealEstate') return buildCanProduceFreePlays(state);
  if (id === 'assemblyLine') return hasBuildDie(state, ['clockwork']);
  if (id === 'gymBros') return hasBuildDie(state, ['workout']);
  return true;
}

export const eligibleFlameIds = (state: Pick<GameState, 'dice' | 'flameSlots' | 'infernoRewards'>): Flame[] =>
  FLAME_IDS.filter(id => flameEligible(state, id));
export const isHandFamilyFlame = (id: Flame | null | undefined): id is HandFamilyFlame =>
  id !== null && id !== undefined && Object.hasOwn(HAND_FAMILY_FLAMES, id);
export function initialHandFamilyFlameStages(state: Pick<GameState, 'flameSlots'>): Pick<Partial<Record<Flame, import('./types').HandFamilyFlameStage>>, HandFamilyFlame> {
  const owned = ownedFlameIds(state);
  return Object.fromEntries(HAND_FAMILY_FLAME_IDS.filter(id => owned.has(id)).map(id => [id, 'setup'])) as Pick<Partial<Record<Flame, import('./types').HandFamilyFlameStage>>, HandFamilyFlame>;
}
export function handFamilyFlameTargets(state: Pick<Board, 'flameSlots' | 'handFamilyFlameStages'>): HandId[] {
  const owned = ownedFlameIds(state);
  return HAND_FAMILY_FLAME_IDS.flatMap(id => {
    if (!owned.has(id)) return [];
    const stage = state.handFamilyFlameStages[id];
    return stage === 'setup' ? [HAND_FAMILY_FLAMES[id].setup] : stage === 'payoff' ? [HAND_FAMILY_FLAMES[id].payoff] : [];
  });
}
export const rightHand = (hand: HandId) => isRightHand(hand);
