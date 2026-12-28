import type { Board, GameState, RunStats } from './types';
import { toExactJsonValue } from './scoreMath';
import { RUN_RANDOM_RULESET } from './rng';

export function createStats(seed: string): RunStats {
  return {
    seed, roundReached: 1, rounds: [], busts: [],
    mapTransitions: [], bossEncounters: [], callerEvents: [], wardenEvents: [], hexerEvents: [],
    lifeRestores: [],
    trainingPurchases: [], trainingPurchasesTotal: 0, trainingGoldSpent: 0,
    flameAcquisitions: [], flameStokes: [], totalFlameInvestment: 0, flameTriggers: {},
    chargeGained: 0, chargeArmed: 0,
    chargeConsumed: 0, chargeResets: 0, hotStreakCharges: 0, hotStreakSkippedHands: [],
    lifetimeNormalShopGoldSpent: 0, diceOfferRerolls: 0,
    goldEarned: 0,
    goldBySource: { golden: 0, jackpot: 0, diceSale: 0, roundBase: 0, unusedRerolls: 0, interest: 0, bossReward: 0, specialOffer: 0, infernoReward: 0, lifeInsurance: 0 },
    goldSpent: 0,
    goldSpentBySource: { merchantPurchase:0, merchantRefresh:0, dicePurchase: 0, diceOfferReroll: 0, handTraining: 0, flameInvestment: 0, lifeRestore: 0,
      furnace: 0, greaseTheEngine: 0, bribery: 0, greedy: 0, diceRemoval: 0 },
    temperEarned: 0, temperSpent: 0,
    temperBySource: { overkill: 0, boardRefresh: 0, miniBoss: 0, boss: 0, bonfire: 0, engulfment: 0, infernoReward: 0, hotIron: 0 },
    temperSpentBySource: { fusion: 0, forge: 0 }, temperTransactions: [],
    fusions: 0, forges: 0, highestEffectCount: 0, highestForgeRating: '0', mostValuableDieSold: 0,
    manualRerollActions: 0, manualDiceRerolled: 0, manualRerolls: [], deadBoardRescues: 0,
    scoreBySource: { hand: 0n, curtainCall: 0n, jumpingBean: 0n, hitchhiker: 0n, boss: 0n, cherryBomb: 0n },
    handScores: [], jumpingBeanFreePlays: [], standaloneScores: [], handBonusPips: 0, hitchhikerPipsContributed: 0,
    loss: null, resolutionError: null,
  };
}
export function boardSnapshot(state: GameState): Board {
  const { phase, runMode, scenario, round, target, score, gold, temper, forgeUnlocked, roundTemper, lives, engulfmentLevel, infernoMultiplier, nextShopVisitId, nextFlameInstanceId, roundAttemptNumber, randomState, hexer, itemInventory, itemDiscovery, bossSchedule, chapterPlans, presentedChapters, chapterLifecycle, boss, currentNodeId, bust, bustPresentationDice,
    manualRerollsRemaining, manualRerollsUsedThisRound, specialOfferEffects, bossSilenced, dice, dieRoundState, flameSlots, chargeAttribution, chargeEvents, infernoProgress, infernoEvaluation, infernoEvaluationSuspendedUntilNewFlame, infernoDealCooldownRounds, infernoMeter, chargeXMult, maxCharge, decisionId, sixPackXMult, sixPackLeftHandsPlayed, minigunLeftStreak, roundPlayCount, roundStartLives, roundStartRosterSize, precedingShopDiePurchase, interactiveFlames, scoreWagers,
    chargeArmed, hotStreakGoal, hotStreakCharges, handFamilyFlameStages, progressiveFlames, lifetimeNormalShopGoldSpent, consumed, scorecardCycleConsumed, scoreByHand, effectScore,
    handLevels, handPlayCounts, targetPracticeHand, fetchTarget, lastRoundPayout, roundSummary, shop, flameSelection, specialOffer, infernoRewards } = state;
  return structuredClone({ ...(state.participant && { participant: state.participant }), ...(state.treasury && { treasury: state.treasury }), ...(state.attemptHands && { attemptHands: state.attemptHands }),
    ...(state.infernoVisit && {infernoVisit:state.infernoVisit}), ...(state.merchant && {merchant:state.merchant}), ...(state.prey && { prey: state.prey }), ...(state.silencerUsed && { silencerUsed: true }), ...(state.campLevel!==undefined && {campLevel:state.campLevel}), ...(state.rulesRevision && { rulesRevision: state.rulesRevision }), phase, runMode, scenario, round, target, score, gold, temper, forgeUnlocked, roundTemper, lives, engulfmentLevel, infernoMultiplier, nextShopVisitId, nextFlameInstanceId, roundAttemptNumber, randomState, hexer, itemInventory, itemDiscovery, bossSchedule, chapterPlans, presentedChapters, chapterLifecycle, boss, currentNodeId, bust, bustPresentationDice,
    manualRerollsRemaining, manualRerollsUsedThisRound, specialOfferEffects, bossSilenced, dice, dieRoundState, flameSlots, chargeAttribution, chargeEvents, infernoProgress, infernoEvaluation, infernoEvaluationSuspendedUntilNewFlame, infernoDealCooldownRounds, infernoMeter,
    chargeXMult, maxCharge, chargeArmed, decisionId, sixPackXMult, sixPackLeftHandsPlayed, minigunLeftStreak, roundPlayCount, roundStartLives, roundStartRosterSize, precedingShopDiePurchase, interactiveFlames, scoreWagers, hotStreakGoal, hotStreakCharges, handFamilyFlameStages, progressiveFlames, lifetimeNormalShopGoldSpent, consumed, scorecardCycleConsumed, scoreByHand, effectScore,
    handLevels, handPlayCounts, targetPracticeHand, fetchTarget, lastRoundPayout, roundSummary, shop, flameSelection, specialOffer, infernoRewards });
}
export function exportRun(state: GameState) {
  return toExactJsonValue({ schemaVersion: 39, scoringModel: 'dice-pips-hand-mult-v1',
    randomRuleset: RUN_RANDOM_RULESET, randomState: structuredClone(state.randomState), ...state.stats,
    runMode: state.runMode, ...(state.scenario ? { scenarioId: state.scenario.id,
      scenarioVersion: state.scenario.version, scenarioName: state.scenario.name } : {}),
    actions: structuredClone(state.actionJournal),
    scoreByHand: structuredClone(state.scoreByHand),
    finalHandLevels: structuredClone(state.handLevels),
    finalFlameSlots: structuredClone(state.flameSlots),
    rngState: state.rngState, board: boardSnapshot(state) });
}
