import type { GameState, GoldSource } from './types';
import type { HandScoredEvent, RunHistoryV2Event } from './runHistoryV2';
import { classifyRunHistoryV2Timelines } from './runHistoryV2Timeline';
import { decodePortableJson } from './portableJson';

export function conquered(run: GameState) {
  const receipt = run.battleJournal?.receipts.at(-1);
  if (
    (run.rulesRevision ?? 1) < 30 ||
    !receipt ||
    receipt.kind !== 'finalTrial' ||
    receipt.result.outcome !== 'victory' ||
    receipt.round !== run.round ||
    receipt.chapter * 6 !== run.round ||
    run.phase !== 'roundSummary' ||
    !run.roundSummary
  )
    return;
  const id = run.chapterPlans[receipt.chapter]?.kingdom;
  if (id && receipt.source === 'king:' + id) return receipt;
}

function scope(e: RunHistoryV2Event) {
  return JSON.stringify([
    e.timelineId,
    e.round,
    e.attempt,
    e.participant?.encounterId,
    e.participant?.attempt,
    e.participant?.participantId,
  ]);
}
export function greatestHand(run: GameState, chapter: number) {
  // A bust reverses the wallet, but a played Hand is still a personal accomplishment.
  const events = classifyRunHistoryV2Timelines(
    run.historyV2,
    run.historyV2Coverage,
    (e) => e.reason !== 'bust' && e.reason !== 'retreat',
  ).canonicalEvents();
  const seen = new Set<string>();
  const hands = new Map<string, Map<string, HandScoredEvent>>();
  for (const e of events) {
    if (Math.ceil(e.round / 6) !== chapter || (e.participant && e.participant.participantId !== 'human'))
      continue;
    if (e.kind === 'hand_scored') {
      if (!e.scorePackageId || typeof e.score?.awarded !== 'bigint' || e.score.awarded <= 0n) continue;
      const k = scope(e),
        group = hands.get(k) ?? new Map<string, HandScoredEvent>();
      const id = JSON.stringify([k, e.scorePackageId]);
      if (seen.has(id)) continue;
      seen.add(id);
      group.set(e.scorePackageId, e);
      hands.set(k, group);
    } else if (e.kind === 'score_package_removed') hands.get(scope(e))?.delete(e.packageId);
    else if (e.kind === 'flame_action' && e.action.type === 'burn_it_down') hands.delete(scope(e));
  }
  let best: HandScoredEvent | undefined;
  for (const group of hands.values())
    for (const h of group.values())
      if (
        !best ||
        h.score.awarded > best.score.awarded ||
        (h.score.awarded === best.score.awarded && h.seq < best.seq)
      )
        best = h;
  return best;
}

export const income = {
  golden: true,
  jackpot: true,
  diceSale: false,
  itemSale: false,
  roundBase: true,
  unusedRerolls: true,
  interest: true,
  bossReward: true,
  specialOffer: true,
  infernoReward: true,
  lifeInsurance: true,
  quest: true,
  treasury: true,
} satisfies Record<GoldSource, boolean>;
export function chapterGold(run: GameState, chapter: number) {
  const opening = run.chapterOpening;
  if (!opening || opening.chapter !== chapter) return;
  try {
    const before = (decodePortableJson(JSON.parse(opening.payload)) as { stats: GameState['stats'] }).stats
      .goldBySource;
    let total = 0n;
    for (const key of Object.keys(income) as GoldSource[]) {
      if (!income[key]) continue;
      const delta = (run.stats.goldBySource[key] ?? 0) - (before[key] ?? 0);
      if (!Number.isSafeInteger(delta) || delta < 0) return;
      total += BigInt(delta);
    }
    // Attempt rollback restores the board wallet but keeps statistical counters.
    // A full Chapter rewind already restores the counters, so only reconcile
    // attempts since the last such restore. Bad Dream keeps the current wallet.
    const reset = [...run.historyV2]
      .reverse()
      .find((e) => e.kind === 'checkpoint_restored' && e.preservedState === 'chapter_opening');
    const floor = Math.max(opening.firstSeq, (reset?.seq ?? -1) + 1);
    const events = run.historyV2.filter((e) => e.seq >= floor);
    const attempts = classifyRunHistoryV2Timelines(
      events,
      run.historyV2Coverage,
      (e) => e.reason === 'bust' || e.reason === 'retreat',
    );
    const counted = new Set<number>();
    for (const e of events) {
      if (
        !attempts.abandonedSeqs.has(e.seq) ||
        counted.has(e.seq) ||
        (e.participant && e.participant.participantId !== 'human')
      )
        continue;
      counted.add(e.seq);
      if (e.kind === 'hand_scored') {
        for (const effect of e.sideEffects)
          if (effect.type === 'gold' && income[effect.source]) total -= BigInt(effect.amount);
      } else if (
        e.kind === 'shop_transaction' &&
        e.transaction.type === 'gold_earned' &&
        income[e.transaction.source]
      ) {
        total -= BigInt(e.transaction.amount);
      }
    }
    return total >= 0n ? total : undefined;
  } catch {
    return;
  }
}
