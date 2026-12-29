import { interestStart } from './config';
import { firewoodHistory } from './firewoodHistory';
import { FLAMES } from './flames';
import { availableHandIds, HANDS } from './hands';
import { SPECIAL_DICE } from './specialDice';
import { formatExactScore, formatPlayerNumber } from './copy';
import { RUN_HISTORY_V2_RULESET, RUN_HISTORY_V2_SCHEMA_VERSION } from './runHistoryV2';
import { RUN_RANDOM_RULESET } from './rng';
import { renderGroupedRunHistoryV2 } from './runHistoryV2Renderer';
import { summarizeRunHistoryV2, type OfferImpressions } from './runHistoryV2Summary';
import { classifyRunHistoryV2Timelines } from './runHistoryV2Timeline';
import type { DiceRarity, GameState } from './types';
import { toExactJsonValue } from './scoreMath';
import { infernoOffer } from './infernoRewards';
import { ITEMS } from './items';

const number = (value: number | bigint) => typeof value === 'bigint' ? formatExactScore(value) : formatPlayerNumber(value);
const entries = (record: Record<string, number | bigint> | Partial<Record<string, number | bigint>>) => Object.entries(record)
  .filter(([, value]) => value !== 0 && value !== 0n).map(([key, value]) => `${key === 'diceOfferReroll' ? 'Dice offer refresh' : key} ${number(value ?? 0)}`).join(' · ') || 'None';
const forgeSpendEntries = (record: Partial<Record<string, number | bigint>>) => {
  const combined: Partial<Record<string, number | bigint>> = {
    ...record, forge: Number(record.forge ?? 0) + Number(record.fusion ?? 0),
  };
  delete combined.fusion;
  return entries(combined);
};
const percent = (value: number) => `${number(value * 100)}%`;

function offerLine(label: string, offers: OfferImpressions): string {
  const rarities = (Object.entries(offers.byRarity) as [DiceRarity, number][])
    .map(([rarity, count]) => `${rarity} ${number(count)} (${offers.total ? percent(count / offers.total) : '0%'})`).join(' · ');
  const sources = Object.entries(offers.bySource)
    .map(([source, count]) => `${source} ${number(count)} (${offers.total ? percent(count / offers.total) : '0%'})`).join(' · ');
  return `${label}: ${number(offers.total)} total${rarities ? ` · rarity: ${rarities}` : ''}${sources ? ` · source: ${sources}` : ''}`;
}

export function renderRunSummaryV2(state: GameState): string {
  const summary = summarizeRunHistoryV2(state.historyV2, state);
  const { identity, experienced, canonical, coverage, economy, items, specialOfferRepetition } = summary;
  const merchantSales=state.historyV2.reduce((total,event)=> event.kind==='shop_transaction'
    && event.transaction.type==='gold_earned' && event.transaction.itemSale?.merchantChapter
    ? total+event.transaction.amount : total,0);
  const incomplete = coverage.complete ? [] : [
    `INCOMPLETE V2 HISTORY · begins at Round ${number(coverage.firstRound)}, action ${number(coverage.firstActionId)}. Earlier activity is unavailable in V2 format.`,
    'Experienced totals and percentages below cover only the available V2 interval.',
  ];
  const largest = experienced.largestHand
    ? `${HANDS[experienced.largestHand.hand].name} ${number(experienced.largestHand.score)} · R${number(experienced.largestHand.round)} A${number(experienced.largestHand.attempt)}${experienced.largestHand.abandoned ? ' · rolled back' : ''}`
    : 'None';
  const dieBuildLabel = (item: typeof canonical.ownedDice[number]) => (item.effects.length
    ? item.effects.map(effect => `${SPECIAL_DICE[effect.type].name} Lv${effect.level}`).join(' + ') : 'Normal')
    + ` [ID #${item.dieId}]`;
  const roster = canonical.ownedDice.filter(item => item.rosterSlot !== null)
    .sort((a, b) => a.rosterSlot! - b.rosterSlot!).map(item => `R${item.rosterSlot! + 1} ${dieBuildLabel(item)}`).join(' · ') || 'None';
  const storage = canonical.ownedDice.filter(item => item.storageSlot !== null)
    .sort((a, b) => a.storageSlot! - b.storageSlot!).map(item => `S${item.storageSlot! + 1} ${dieBuildLabel(item)}`).join(' · ') || 'Empty';
  const flames = canonical.flameSlots.map(item => `Slot ${item.slot + 1} ${FLAMES[item.flame.type].name} ${item.flame.stage} ${number(item.flame.investedGold)}/100`).join(' · ') || 'None';
  const diceEconomy = Object.entries(experienced.diceEconomy.byType)
    .map(([type, metric]) => `${SPECIAL_DICE[type as keyof typeof SPECIAL_DICE].name}: bought ${metric.purchased}, sold ${metric.sold}, forged ${metric.fused}`).join(' · ') || 'None';
  const training = Object.entries(experienced.trainingByHand)
    .map(([hand, metric]) => `${HANDS[hand as keyof typeof HANDS].name}: ${metric.purchases} purchase${metric.purchases === 1 ? '' : 's'}, ${number(metric.goldSpent)}G, max tier ${metric.maximumRelativeTier}, max quote ${number(metric.maximumNormalPrice)}G`).join(' · ') || 'None';
  const specialDice = Object.entries(experienced.specialDice)
    .filter(([type]) => type !== 'normal')
    .map(([type, metric]) => `${SPECIAL_DICE[type as keyof typeof SPECIAL_DICE].name}: offered ${metric.offersShown}, bought ${metric.purchases} (${percent(metric.purchaseRate)}), roster placements ${metric.rosterPlacements}, scoring participations ${metric.scoringParticipations}, ${metric.activations} activations, ${metric.invocationsSpent} Uses, ${metric.commandUses} commands, ${metric.scoreOccurrences} Scores (${metric.additionalScores} additional)`).join(' · ') || 'None';
  const flameBalance = Object.entries(experienced.flames).map(([id, metric]) => {
    const factor = metric.averageAppliedFactor === null ? ''
      : ` · factor avg ×${number(metric.averageAppliedFactor)}, max ×${number(metric.maximumAppliedFactor ?? 1)}`;
    const charge = metric.chargeRequested > 0
      ? ` · Charge ${number(metric.chargeGained)}/${number(metric.chargeRequested)} gained (${number(metric.chargeLostToCap)} capped)` : '';
    return `${FLAMES[id as keyof typeof FLAMES].name}: ${metric.activations} activations · ${metric.activeRounds}/${metric.roundsOwned} active/owned Rounds · avg ${number(metric.averageActivationsPerActiveRound)}, max ${metric.maximumActivationsInOneRound}${factor}${charge}`;
  }).join(' · ') || 'None';
  const bribery = experienced.flames.bribery?.diagnostics;
  const shares = experienced.largestHandShare;
  const infernoRewards = canonical.infernoRewards;
  const claimedInfernoRewards = infernoRewards.claimed
    .map(id => infernoOffer(id, state.rulesRevision)?.name ?? id).join(' · ') || 'None';
  const unlockedBonusHands = infernoRewards.unlockedBonusHands
    .map(hand => HANDS[hand].name).join(' · ') || 'None';
  const permanentInfernoUpgrades = infernoRewards.finalPermanentUpgrades;
  const itemCounts = (record: Partial<Record<keyof typeof ITEMS, number>>) => Object.entries(record)
    .filter(([, count]) => count > 0).map(([type, count]) => `${ITEMS[type as keyof typeof ITEMS].name} ${count}`).join(' · ') || 'None';
  const remainingItems = items.remaining.map(item => `Slot ${item.slot + 1} ${ITEMS[item.itemType].name} #${item.itemId} (${item.state})`).join(' · ') || 'None';
  return [
    'ROLL CALL · RUN HISTORY V2',
    ...incomplete,
    '',
    'RESULT',
    `Seed: ${identity.seed ?? state.seed}`,
    ...(identity.runMode === 'scenario' ? [`Mode: Scenario · ${identity.scenarioName ?? identity.scenarioId} (${identity.scenarioId} v${identity.scenarioVersion})`] : []),
    `Ruleset: ${identity.ruleset ?? RUN_HISTORY_V2_RULESET} · History schema: ${identity.schemaVersion ?? RUN_HISTORY_V2_SCHEMA_VERSION}`,
    `Outcome: ${canonical.outcome} · Chapter ${canonical.finalChapter} · Round ${canonical.finalRound} · Local ${canonical.finalLocalRound}${canonical.finalBoss ? ` · Boss ${canonical.finalBoss}` : ''}`,
    `Cleared: ${number(canonical.roundsCleared)} canonical · ${number(experienced.roundsCleared)} experienced · Attempts ${number(experienced.attempts)} · Busts ${number(experienced.busts)}`,
    `Lives: ${number(canonical.finalLives)} final · ${number(experienced.livesLost)} lost · ${number(experienced.livesRestored)} restored`,
    `Largest hand experienced: ${largest}`,
    `Highest cleared-Round score: ${number(experienced.highestClearedRoundScore)} experienced · ${number(canonical.highestClearedRoundScore)} canonical`,
    '',
    'FINAL CANONICAL BUILD',
    `Inferno: Level ${number(canonical.infernoLevel)} · ×${number(canonical.infernoMultiplier)}`,
    `Hand levels: ${availableHandIds(state).map(hand => `${HANDS[hand].name} ${number(canonical.finalHandLevels[hand] ?? 1)}`).join(' · ')}`,
    `Active Roster: ${roster}`,
    `Storage: ${storage}`,
    `Flame slots: ${flames}`,
    `Flame timeline experienced: ${experienced.flameTimeline.map(item => `R${item.round} ${item.type}${item.flame ? ` ${FLAMES[item.flame].name}` : ''}${item.abandoned ? ' [rolled back]' : ''}`).join(' · ') || 'None'}`,
    '',
    'ECONOMY · CANONICAL',
    `Starting balances: ${number(economy.startingGold)}G · ${number(economy.startingTemper)}T`,
    `Gold earned: ${number(economy.canonical.goldEarnedTotal)}G (${entries(canonical.goldEarnedBySource)})`,
    ...((state.rulesRevision??1)>=14 ? [`Merchant activity experienced: purchases ${number(experienced.goldSpentByCategory.merchantPurchase??0)}G · refreshes ${number(experienced.goldSpentByCategory.merchantRefresh??0)}G · Item sale proceeds ${number(merchantSales)}G`] : []),
    `Gold spent: ${number(economy.canonical.goldSpentTotal)}G (${entries(canonical.goldSpentByCategory)})`,
    `Temper earned: ${number(economy.canonical.temperEarnedTotal)}T (${entries(canonical.temperEarnedBySource)})`,
    `Temper spent: ${number(economy.canonical.temperSpentTotal)}T (${forgeSpendEntries(canonical.temperSpentByCategory)})`,
    `Deferred / unsettled wallet changes: earned ${number(economy.deferred.goldEarnedTotal)}G · spent ${number(economy.deferred.goldSpentTotal)}G · earned ${number(economy.deferred.temperEarnedTotal)}T · spent ${number(economy.deferred.temperSpentTotal)}T`,
    `Rolled-back wallet changes: earned ${number(economy.rolledBack.goldEarnedTotal)}G (${entries(economy.rolledBack.goldEarnedBySource)}) · spent ${number(economy.rolledBack.goldSpentTotal)}G (${entries(economy.rolledBack.goldSpentBySource)}) · earned ${number(economy.rolledBack.temperEarnedTotal)}T · spent ${number(economy.rolledBack.temperSpentTotal)}T`,
    `Final balances: ${number(canonical.finalGold)}G · ${number(canonical.finalTemper)}T`,
    `Gold reconciliation: ${number(economy.startingGold)} + ${number(economy.canonical.goldEarnedTotal)} canonical + ${number(economy.deferred.goldEarnedTotal)} deferred − ${number(economy.canonical.goldSpentTotal)} canonical − ${number(economy.deferred.goldSpentTotal)} deferred = ${number(economy.expectedFinalGold)}G · actual ${number(economy.finalGold)}G · ${economy.goldReconciles === null ? 'NOT CHECKABLE (partial history)' : economy.goldReconciles ? 'PASS' : `FAIL (delta ${number(economy.goldReconciliationDelta)}G)`}`,
    `Temper reconciliation: ${number(economy.startingTemper)} + ${number(economy.canonical.temperEarnedTotal)} canonical + ${number(economy.deferred.temperEarnedTotal)} deferred − ${number(economy.canonical.temperSpentTotal)} canonical − ${number(economy.deferred.temperSpentTotal)} deferred = ${number(economy.expectedFinalTemper)}T · actual ${number(economy.finalTemper)}T · ${economy.temperReconciles === null ? 'NOT CHECKABLE (partial history)' : economy.temperReconciles ? 'PASS' : `FAIL (delta ${number(economy.temperReconciliationDelta)}T)`}`,
    `Training spend: ${number(canonical.trainingGoldSpent)}G`,
    `Dice economy: ${number(experienced.diceEconomy.purchases)} purchases / ${number(experienced.diceEconomy.purchaseGold)}G · ${number(experienced.diceEconomy.sales)} sales / ${number(experienced.diceEconomy.saleGold)}G · ${number(experienced.diceEconomy.moves)} moves · ${number(experienced.diceEconomy.fusions)} matching-effect combinations`,
    `Dice types: ${diceEconomy}`,
    `Training by hand: ${training}`,
    `Dice offer refresh spend experienced: ${number(experienced.shopRerollSpend)}`,
    '',
    'BALANCE',
    offerLine('Dice offers', experienced.offerImpressions.dice),
    offerLine('Flame offers', experienced.offerImpressions.flame),
    offerLine((state.rulesRevision ?? 1) >= 4 ? 'Item reward impressions' : 'Special Offer impressions', experienced.offerImpressions.special_offer),
    `${(state.rulesRevision ?? 1) >= 4 ? 'Item reward' : 'Special Offer'} repetition: ${number(specialOfferRepetition.experienced.screens)} experienced screens · ordinal ${number(specialOfferRepetition.currentScreenOrdinal)} · ${number(specialOfferRepetition.experienced.consecutiveOverlap)} overlapping identities across ${number(specialOfferRepetition.experienced.consecutivePairs)} consecutive pairs · accepted ${number(specialOfferRepetition.experienced.accepted)} (${entries(specialOfferRepetition.experienced.acceptedByIdentity)})`,
    `Repetition fallback: ${number(specialOfferRepetition.experienced.fallbackScreens)} screens · unselected ${number(specialOfferRepetition.experienced.unselectedRelaxations)} / accepted ${number(specialOfferRepetition.experienced.acceptedRelaxations)} relaxations · family ${number(specialOfferRepetition.experienced.familyFallbacks)} / rarity ${number(specialOfferRepetition.experienced.rarityFallbacks)} generation fallbacks`,
    `${(state.rulesRevision ?? 1) >= 4 ? 'Item reward' : 'Special Offer'} distribution: ordinary ${number(specialOfferRepetition.experienced.ordinaryOffers)} (${entries(specialOfferRepetition.experienced.ordinaryRarity)}) · items ${number(specialOfferRepetition.experienced.itemOffers)} (${entries(specialOfferRepetition.experienced.itemRarity)})`,
    `Hands used: ${entries(experienced.handUsage)}`,
    `Score by hand: ${entries(experienced.scoreByHand)}`,
    `Largest-hand share: median ${shares.median === null ? '—' : percent(shares.median)} · P90 ${shares.p90 === null ? '—' : percent(shares.p90)} · max ${shares.maximum === null ? '—' : percent(shares.maximum)} · >50% ${shares.over50Percent}/${shares.samples} · >80% ${shares.over80Percent}/${shares.samples}`,
    `Flame activations: ${entries(experienced.flameActivations)}`,
    `Flame balance: ${flameBalance}`,
    ...(bribery ? [`Bribery: ${number(bribery.briberyPurchases)} purchased · ${number(bribery.briberyGoldSpent)}G spent · ${number(bribery.briberyPayoffHands)} payoff Hands · max ${number(bribery.briberyMaxStack)} stacked / ×${number(bribery.briberyMaxFactor)}`] : []),
    `Flame lifecycle: acquired ${number(experienced.flameLifecycle.acquired)} · replaced ${number(experienced.flameLifecycle.replaced)} · investment ${number(experienced.flameLifecycle.stokedGold)} · Gold spent ${number(experienced.goldSpentByCategory.flameInvestment ?? 0)}G · Firewood credit ${number(firewoodHistory(state.historyV2).credit)} · Bonfires ${number(experienced.flameLifecycle.bonfires)} · Engulfed ${number(experienced.flameLifecycle.engulfed)}`,
    `Inferno Rewards: ${number(infernoRewards.screens)} screens · claimed ${claimedInfernoRewards} · categories ${entries(infernoRewards.categoryCounts)} · rarities ${entries(infernoRewards.rarityCounts)} · recycled shown ${number(infernoRewards.recycledOffersShown)} / claimed ${number(infernoRewards.recycledOffersClaimed)}`,
    `Inferno permanent upgrades: ${permanentInfernoUpgrades ? `roster ${number(permanentInfernoUpgrades.rosterCap)} · rerolls ${number(permanentInfernoUpgrades.manualRerolls)} · Hearts ${number(permanentInfernoUpgrades.maxLives)} · Interest ${(state.rulesRevision ?? 1) >= 33 ? `from ${interestStart(state)}G held, maximum ` : ""}${number(permanentInfernoUpgrades.interestCap)}G · free Dice offer refreshes ${number(permanentInfernoUpgrades.freeShopRerolls)} · Overkill cap ${number(permanentInfernoUpgrades.overkillTemperCap)}T` : 'None'}`,
    `Unlocked bonus Hands: ${unlockedBonusHands}`,
    `Special dice: ${specialDice}`,
    `Charge: armed ${number(experienced.charge.arms)} · consumed ${number(experienced.charge.consumes)} · resets ${number(experienced.charge.resets)}`,
    ...((state.rulesRevision ?? 1) >= 11 ? [
      `Chapter Hexer encounters: ${number(canonical.hexer.encounterCount)} · Manifestations ${number(canonical.hexer.manifestations)} · Afflictions ${number(canonical.hexer.afflictions)} · Curses ${entries(canonical.hexer.cursesInflicted)}`,
      `Curse bag: ${canonical.hexer.finalCurseBag.map(curse => SPECIAL_DICE[curse].name).join(' → ') || 'Empty'}`,
    ] : [`Hexer canonical: activated ${number(canonical.hexer.activations)} · cooldown advances ${number(canonical.hexer.cooldownAdvancements)} · eligible checks ${number(canonical.hexer.eligibleChecks)} (${number(canonical.hexer.hits)} hits / ${number(canonical.hexer.misses)} misses) · deferred ${entries(canonical.hexer.deferredByReason)} · Manifestations ${number(canonical.hexer.manifestations)} · Afflictions ${number(canonical.hexer.afflictions)} · Curses ${entries(canonical.hexer.cursesInflicted)}`,
    `Hexer final state: encounters ${number(canonical.hexer.encounterCount)} · cooldown ${number(canonical.hexer.finalCooldown)} · accumulated base chance ${number(canonical.hexer.finalAccumulatedBaseChanceBps / 100)}% · Curse bag ${canonical.hexer.finalCurseBag.map(curse => SPECIAL_DICE[curse].name).join(' → ') || 'Empty'}`]),
    `Boss outcomes: ${entries(experienced.bossOutcomes)} · Special Offers: ${entries(experienced.specialOffers)}`,
    '',
    'ITEMS',
    `Offers experienced: ${number(items.experienced.offers.total)} (${itemCounts(items.experienced.offers.byItem)}) · rarity ${entries(items.experienced.offers.byRarity)}`,
    `Acquired canonical: ${number(items.canonical.acquisitions.total)} (${itemCounts(items.canonical.acquisitions.byItem)}) · sources ${entries(items.canonical.acquisitions.bySource)}`,
    ...(items.canonical.sales.count ? [`Sold: ${number(items.canonical.sales.count)} Items for ${number(items.canonical.sales.gold)}G (${itemCounts(items.canonical.sales.byItem)})`] : []),
    `Activated canonical: ${itemCounts(items.canonical.activationsByItem)} · resolved ${itemCounts(items.canonical.resolutionsByItem)} · expired ${itemCounts(items.canonical.expirationsByItem)}`,
    `Replacements canonical: ${number(items.canonical.replacements.length)} · capacity upgrades ${number(items.canonical.inventoryCapacityUpgrades)} · final capacity ${number(items.finalCapacity)}`,
    `Remaining: ${remainingItems}`,
    `Holding duration experienced: ${number(items.experienced.holdingDuration.averageExperiencedRounds)} average Rounds · max ${number(items.experienced.holdingDuration.maximumExperiencedRounds)} · ${number(items.experienced.holdingDuration.samples)} samples`,
    `Item resources canonical: ${number(items.canonical.actualGoldEarned)}G earned · ${number(items.canonical.actualTemperEarned)}T earned · Cherry Bomb ${number(items.canonical.cherryBombScore)} Score`,
    `Avoided costs canonical: ${number(items.canonical.purchaseGoldSaved)}G purchases · ${number(items.canonical.forgeTemperSaved)}T Forge`,
    `Permanent outcomes canonical: ${number(items.canonical.growthHormoneEffectLevels)} Effect levels · ${number(items.canonical.cloneMachineDiceCreated)} cloned Dice`,
    ...((state.rulesRevision ?? 1) >= 15 ? [] : [(state.rulesRevision ?? 1) >= 11 ? `Inferno Lure factor total: ${number(items.canonical.infernoLureFactorTotal)}` : `Lures canonical: Inferno factor total ${number(items.canonical.infernoLureFactorTotal)} · Hexer simulated Rounds ${number(items.canonical.hexerLureSimulatedRounds)}`]),
    `Item provenance: ${number(items.retainedEvents)} retained events · ${number(items.rolledBackEvents)} rolled-back events`,
  ].join('\n');
}

export function createRunHistoryTextV2(state: GameState): string {
  return `${renderRunSummaryV2(state)}\n\nCHRONOLOGICAL HISTORY\n${renderGroupedRunHistoryV2(state.historyV2, state.historyV2Coverage)}`;
}

export function exportRunHistoryV2(state: GameState) {
  const summary = summarizeRunHistoryV2(state.historyV2, state);
  const timelines = classifyRunHistoryV2Timelines(state.historyV2, state.historyV2Coverage);
  return toExactJsonValue({
    exportType: 'roll_call_run_history_v2',
    schemaVersion: RUN_HISTORY_V2_SCHEMA_VERSION,
    ruleset: RUN_HISTORY_V2_RULESET,
    identity: { seed: state.seed, rngState: state.rngState, randomRuleset: RUN_RANDOM_RULESET,
      randomState: structuredClone(state.randomState), runMode: state.runMode,
      ...(state.scenario ? { scenarioId: state.scenario.id, scenarioVersion: state.scenario.version,
        scenarioName: state.scenario.name } : {}) },
    coverage: state.historyV2Coverage,
    summary,
    timeline: summary.timelines,
    canonicalState: {
      phase: state.phase, round: state.round, attempt: state.roundAttemptNumber, score: state.score,
      target: state.target, gold: state.gold, temper: state.temper, lives: state.lives,
      hexer: structuredClone(state.hexer), currentNodeId: state.currentNodeId,
      engulfmentCount: state.engulfmentLevel, infernoLevel: state.engulfmentLevel,
      infernoMultiplier: state.infernoMultiplier,
      shopVisit: state.shop ? { id: state.shop.visitId } : null,
      build: summary.canonical, consumedHands: [...state.consumed], specialOfferEffects: structuredClone(state.specialOfferEffects),
      specialOfferRepetition: structuredClone(state.specialOfferRepetition),
    },
    events: state.historyV2.map(event => ({ ...event, timelineStatus: timelines.status(event) })),
  });
}

export function exportDebugTrace(state: GameState) {
  return toExactJsonValue({
    exportType: 'roll_call_debug_trace',
    debugTraceSchemaVersion: state.debugTrace.schemaVersion,
    historySchemaVersion: RUN_HISTORY_V2_SCHEMA_VERSION,
    ruleset: RUN_HISTORY_V2_RULESET,
    reproduction: { seed: state.seed, rngState: state.rngState, randomRuleset: RUN_RANDOM_RULESET,
      randomState: structuredClone(state.randomState), phase: state.phase, round: state.round,
      attempt: state.roundAttemptNumber, actionCount: state.nextActionId, traceMode: state.debugTrace.mode },
    historyCoverage: state.historyV2Coverage,
    actionJournal: state.actionJournal,
    trace: { mode: state.debugTrace.mode, firstAvailableSeq: state.debugTrace.firstAvailableSeq,
      nextSeq: state.debugTrace.nextSeq, droppedRecords: state.debugTrace.droppedRecords,
      bufferBytes: state.debugTrace.bufferBytes, records: state.debugTrace.records,
      criticalDiagnostics: state.debugTrace.critical },
  });
}
