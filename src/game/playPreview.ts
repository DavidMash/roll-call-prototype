import { battleHandScore } from './battleUpgrades';
import { activeEncounterDice } from './bosses';
import { activeFace, wholeDieEffectSuppressed } from './dice';
import { BRIBERY_ROUND_GOLD_CAP, captureHandStart, composeXMult, countScoringDiceEnhancementComponents,
  flameByType, greaseTheEngineFeedProjection, handXMultContributions } from './flames';
import { handStats, planQualification } from './hands';
import { numericPips, decimalPips, finalizeScore, resolvedDiePipsContributions, type ScoringParticipant } from './scoring';
import { effectiveEffects, effectOf, effectRuntime, isCursedEffect } from './specialDice';
import { doubleTimeScores, CONFIG } from './config';
import { activeItems, littleInfernoFactor, PLAYBOOK_LEVELS } from './items';
import type { Board, CollectibleDie, HandId, XMultFactor } from './types';

export interface CanonicalPlayPreview {
  hand: HandId;
  pips: number;
  exactPips?: string;
  multiplier: number;
  xMult: number;
  bossFactor: number;
  effectiveXMult: number;
  infernoMultiplier: bigint;
  score: bigint;
  ordinaryScore?: bigint;
  diePips: { dieId: number; pips: number; role: 'selected' | 'hitchhiker' }[];
  xMultFactors: XMultFactor[];
}

/** Read-only projection of the same contribution primitives used by resolution. */
export function canonicalPlayPreview(board: Board, hand: HandId, selectedDieIds: number[], decisionMs = 0, claims?: NonNullable<Parameters<typeof planQualification>[3]>['claims']): CanonicalPlayPreview {
  const dice = activeEncounterDice(board);
  const selectedSet = new Set(selectedDieIds);
  const selectedDice = dice.filter((die): die is CollectibleDie => selectedSet.has(die.id) && die.owner === 'player'
    && !wholeDieEffectSuppressed(die));
  const participants: ScoringParticipant[] = dice.filter(die => selectedSet.has(die.id)).map(die => ({
    id: die.id, face: structuredClone(activeFace(die)), role: 'selected' as const,
  }));
  for (const die of dice) {
    if (selectedSet.has(die.id) || die.owner !== 'player' || wholeDieEffectSuppressed(die)) continue;
    const hitchhiker = effectOf(die, 'hitchhiker');
    if (hitchhiker && (effectRuntime(board.dieRoundState[die.id], hitchhiker)?.invocationsRemaining ?? 0) > 0) {
      participants.push({ id: die.id, face: structuredClone(activeFace(die)), role: 'hitchhiker' });
    }
  }
  const pipsByDie = new Map<number, { pips: number; role: 'selected' | 'hitchhiker' }>();
  const qualification = planQualification(dice, hand, selectedDieIds, { roundState: board.dieRoundState, claims });
  const previewRuntime = new Map(dice.filter((die): die is CollectibleDie => die.owner === 'player')
    .map(die => [die.id, structuredClone(board.dieRoundState[die.id])]));
  const account=board.participant?.hexer;
  let spendableGold = board.gold + (account ? Math.min(account.available,5-account.stolen) : 0);
  let greedyBriberyGold = 0;
  const grease = flameByType(board, 'greaseTheEngine');
  let previewCharge = board.chargeXMult;
  let previewGreaseGold = board.interactiveFlames.greaseTheEngineGoldSpentThisRound;
  let briberyRoom = Math.max(0, BRIBERY_ROUND_GOLD_CAP - board.interactiveFlames.briberyGoldSpentThisRound);
  for (const participant of participants) {
    const die = dice.find((item): item is CollectibleDie => item.id === participant.id && item.owner === 'player');
    const greedy = die ? effectOf(die, 'greedy') : undefined;
    if (!die || !greedy) continue;
    const spent = Math.min(greedy.level, spendableGold);
    spendableGold -= spent;
    const furnace = !wholeDieEffectSuppressed(die) ? effectOf(die, 'furnace') : undefined;
    const runtime = furnace ? effectRuntime(previewRuntime.get(die.id), furnace) : undefined;
    if (furnace && runtime) {
      const fed = Math.min(spent, Math.max(0, CONFIG.furnaceMaxGoldPerRound - runtime.furnaceGoldFed));
      runtime.furnaceGoldFed += fed;
      runtime.furnacePips += fed * CONFIG.furnacePipsPerGoldPerLevel * furnace.level;
    }
    if (grease) {
      const projection = greaseTheEngineFeedProjection(grease.investedGold, previewGreaseGold, spent,
        previewCharge, board.maxCharge);
      previewGreaseGold += projection.acceptedGold;
      previewCharge = projection.chargeAfter;
    }
    if (board.interactiveFlames.briberyPendingGold > 0 && flameByType(board, 'bribery')) {
      const shared = Math.min(spent, briberyRoom);
      greedyBriberyGold += shared;
      briberyRoom -= shared;
    }
  }
  let priorPips = 0;
  let exactHalfPips: string | undefined;
  for (const participant of participants) {
    const die = dice.find(item => item.id === participant.id);
    const rawCollectible = die?.owner === 'player' ? die : undefined;
    const collectible = rawCollectible && !wholeDieEffectSuppressed(rawCollectible) ? rawCollectible
      : rawCollectible && effectiveEffects(rawCollectible).some(effect => isCursedEffect(effect.type))
        ? { ...rawCollectible, bootlegCopy: undefined, effects: effectiveEffects(rawCollectible).filter(effect => isCursedEffect(effect.type)) } : undefined;
    const contributionContext = {
      die: collectible, runtime: collectible ? previewRuntime.get(collectible.id) : undefined,
      selectedDice, playSource: 'manual',
    } as const;
    let occurrences = qualification.effects.some(effect => effect.dieId === participant.id && effect.effect === 'conjoined') ? 2 : 1;
    if (collectible) {
      const doubleTime = effectOf(collectible, 'doubleTime');
      if (doubleTime) occurrences *= 1 + doubleTimeScores(doubleTime.level, board.rulesRevision ?? 1).guaranteed;
      const loneWolf = effectOf(collectible, 'loneWolf');
      if (loneWolf && selectedDieIds.length === 1 && participant.role === 'selected') occurrences *= loneWolf.level + 1;
      const jealous = effectOf(collectible, 'jealous');
      if (jealous) occurrences *= jealous.level + 1;
    }
    let amount = 0;
    for (let occurrence = 0; occurrence < occurrences; occurrence++) {
      // Tank belongs to the contributing die once per Hand. Workout grows
      // after every Score, so mutate only the cloned preview runtime between
      // occurrences to preserve the resolver's stateful retrigger semantics.
      const contributions = resolvedDiePipsContributions(participant, participants.length,
        { ...contributionContext, runtime: collectible ? previewRuntime.get(collectible.id) : undefined,
          priorPips, priorHalfPips: exactHalfPips, includeTankBonus: occurrence === 0 });
      for (const part of contributions) {
        if (part.exactHalfPips !== undefined || exactHalfPips !== undefined) {
          const after = BigInt(exactHalfPips ?? priorPips * 2) + BigInt(part.exactHalfPips ?? part.amount * 2);
          exactHalfPips = after.toString();
          priorPips = numericPips(after);
        } else priorPips += part.amount;
        amount = Math.min(Number.MAX_VALUE, amount + part.amount);
      }
      if (collectible) {
        const workout = effectOf(collectible, 'workout');
        const workoutRuntime = workout ? effectRuntime(previewRuntime.get(collectible.id), workout) : undefined;
        if (workout && workoutRuntime) workoutRuntime.temporaryPips += CONFIG.workoutPipsPerScore * workout.level;
      }
    }
    pipsByDie.set(participant.id, { pips: amount, role: participant.role });
  }
  const books = activeItems(board, 'playbook').length;
  const handLevel = board.handLevels[hand] + books * PLAYBOOK_LEVELS;
  const scoringBoard = books ? { ...board, handLevels: { ...board.handLevels, [hand]: handLevel } } : board;
  const stats = handStats(hand, handLevel);
  const pips = priorPips;
  const snapshot = captureHandStart(scoringBoard, hand, selectedDieIds, decisionMs, 'manual', {
    allIn: board.scoreWagers.allInArmed,
    doubleOrNothingRedemption: board.scoreWagers.doubleOrNothing?.hand === hand,
  });
  if (snapshot.chargeArmed) snapshot.chargeXMult = previewCharge;
  snapshot.briberyPendingGold += greedyBriberyGold;
  snapshot.playedDiceScoringPips = [...pipsByDie.entries()].filter(([id]) => selectedSet.has(id))
    .reduce((sum, [, item]) => Math.min(Number.MAX_VALUE, sum + item.pips), 0);
  snapshot.scoringDiceEnhancementCount = countScoringDiceEnhancementComponents(snapshot, participants.map(item => item.id));
  const xMultFactors = handXMultContributions(snapshot, hand, handLevel, participants.map(item => item.id));
  const itemFactor = littleInfernoFactor(board, hand);
  if (itemFactor > 1) xMultFactors.push({ source: 'littleInferno', value: itemFactor, dieId: null,
    detail: `${activeItems(board, 'littleInferno').filter(item => item.active?.kind === 'littleInferno'
      && item.active.hand === hand).length} active Little Inferno item(s)` });
  const xMult = composeXMult(xMultFactors);
  const effectiveXMult = Number((xMult * snapshot.bossFactor).toFixed(12));
  const score = finalizeScore(exactHalfPips ? decimalPips(exactHalfPips) : pips, stats.handMultiplier, effectiveXMult, snapshot.infernoMultiplier, board.participant?.reviewPower).finalScore;
  return { hand, pips, ...(exactHalfPips && {exactPips: decimalPips(exactHalfPips)}), multiplier: stats.handMultiplier, xMult, bossFactor: snapshot.bossFactor, effectiveXMult,
    infernoMultiplier: snapshot.infernoMultiplier, score: battleHandScore(board.participant, hand, score),
    ...(board.participant?.quicken && {ordinaryScore: score}),
    diePips: [...pipsByDie.entries()].map(([dieId, item]) => ({ dieId, ...item })), xMultFactors };
}
