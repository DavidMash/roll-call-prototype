import { chapterNumberForRound, chapterRoundForRound } from './chapters';
import { park, type Stop } from './encounterRoutes';
import { risk } from './patrol';
import { addressedRng } from './rng';
import type { GameState } from './types';
import type { Resolver } from './effects';
import { duePresenter, emptyQuestJournal } from './quests';

export const rates = [
  [10, 20, 30, 40],
  [20, 30, 40, 50],
  [40, 50, 60, 70],
  [70, 75, 80, 85],
  [15, 20, 25, 30],
];
export function merchantChance(gold: number, leg: number) {
  return gold < 40 ? 0 : (rates[leg - 2]?.[Math.min(3, Math.floor(gold / 20) - 2)] ?? 0);
}
export function merchantRoll(seed: string, ch: number, leg: number, gold: number) {
  return ch >= 3 && addressedRng(seed, 'road.merchant', ch, leg).next() * 100 < merchantChance(gold, leg);
}
// Pure prediction for preparation. Only dispatch commits the selected visit.
export function roadside(s: GameState) {
  if (
    (s.rulesRevision??1)<27 ||
    s.runMode !== 'normal' ||
    s.participant ||
    s.phase !== 'shop' ||
    s.bust ||
    !s.shop ||
    s.shop.road ||
    s.routing?.gate ||
    s.battleJournal?.retry
  )
    return;
  const round = s.round + 1,
    ch = chapterNumberForRound(round),
    leg = chapterRoundForRound(round);
  const scheduled = s.routing?.stops.find(
    (o) => o.at === 'map' && o.round === round && o.source === 'cartel-debt',
  );
  if (scheduled?.source === 'cartel-debt') return 'enforcer';
  if ((s.rulesRevision ?? 1) >= 30 && s.routing?.stops.some(o=>o.at==='map' && o.round===round && o.source==='hexer-revenge')) return 'hexer';
  // Authored exceptional routes own their destination. Future debt does not
  // suppress normal stops on earlier legs.
  if (s.routing?.stops.some((o) => o.source !== 'cartel-debt' || o.round === round)) return;
  if (leg !== 3 && addressedRng(s.seed, 'police.detect', round).next() * 100 < risk(s).chance)
    return 'police';
  if (duePresenter(s,round)) return 'deferred';
  if (s.rulesRevision===27 && leg === 2 && s.chapterPlans[ch]?.displacedOpening) return 'deferred';
  if (s.merchant?.chapter !== ch && merchantRoll(s.seed, ch, leg, s.gold)) return 'merchant';
}
export function interrupt(r: Resolver) {
  const s = r.state,
    kind = roadside(s);
  if (!kind || kind === 'deferred') return false;
  s.shop!.road = kind;
  if (kind === 'merchant') return r.openScheduledMerchant(true);
  const round = s.round + 1;
  if (s.rulesRevision===27 && chapterRoundForRound(round) === 1 && round >= 13)
    s.chapterPlans[chapterNumberForRound(round)]!.displacedOpening = true;
  const stop: Stop = {
    at: 'map',
    kind: 'additional',
    round,
    source: kind === 'hexer' ? 'hexer-revenge' : kind === 'police' ? 'police' : 'cartel-debt',
    ...(kind === 'hexer' && { initiative: 'generic' as const }),
    ...(kind === 'enforcer' && { initiative: 'debt' as const }),
  };
  s.routing = { stops: [...(s.routing?.stops.filter((o) => o.round !== round) ?? []), stop] };
  park(s, stop);
  if (kind === 'police') {
    s.quests ??= emptyQuestJournal();
    r.emitV2({ kind: 'contraband', operation: 'detected' });
  }
  return true;
}
