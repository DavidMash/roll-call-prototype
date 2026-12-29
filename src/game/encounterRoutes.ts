import type { GameState, Action } from './types';
import type { Resolver } from './effects';
import { currentQuest } from './quests';
import { encounterNode } from './progression';
import { chapterRoundForRound } from './chapters';

export type Stop = { initiative?: import('./battleTerms').Initiative; round: number; source: string } & (
  | { at:'patrol' }
  | { at: 'opening'; occupies?: boolean }
  | { at: 'map'; kind: 'interception' | 'finalTrial' | 'additional' }
  | { at: 'character' | 'review' | 'rewards' | 'conquest' | 'between' | 'ending'; afterClaims?: number }
);
type Gate = { stop: Stop; parent: GameState['phase']; stage: 'ready' | 'resume' | 'detour'; token: number };
export type Routing = { stops: Stop[]; gate?: Gate; preparedFinal?: number; escapedInterception?: number };
export const kindOf = (stop: Stop) => (stop.at==='patrol'?'interception':stop.at === 'map' ? stop.kind : 'additional');

function stopAt(s: GameState, at: Stop['at'], round = s.round) {
  return s.routing?.stops.find(
    (o) =>
      o.at === at &&
      o.round === round &&
      !s.battleJournal?.receipts.some(
        (r) =>
          r.source === o.source &&
          r.round === o.round &&
          !(kindOf(o) === 'finalTrial' && s.battleJournal?.retry?.round === round),
      ),
  );
}
export function park(s: GameState, stop: Stop) {
  s.routing!.gate = { stop, parent: s.phase, stage: 'ready', token: s.nextActionId };
}
export function openingStop(r: Resolver) {
  const s = r.state,
    stop = stopAt(s, 'opening');
  if (!stop) return false;
  if (chapterRoundForRound(s.round) !== 1) throw Error('Expected Chapter opening.');
  s.phase = 'round';
  r.enterChapterIfNeeded(s.round);
  park(s, stop);
  return true;
}
export function mapStop(r: Resolver) {
  const s = r.state,
    round = s.round + Number(!s.bust),
    stop = stopAt(s, 'map', round);
  if (!stop) {
    if (s.routing?.escapedInterception === round) {
      delete s.routing.escapedInterception;
      r.emitV2({
        kind: 'shop_visit_completed',
        shopVisitId: s.shop!.visitId!,
        stage: s.shop!.stage ?? 'shop',
        progression: 'next_round',
      });
      s.round = round;
      s.roundAttemptNumber = 2;
      r.startRound();
      return true;
    }
    return false;
  }
  park(s, stop);
  r.mapTransition(encounterNode(round, s.bossSchedule[round]));
  return true;
}
export function parkInteraction(s: GameState) {
  if (!s.routing || s.routing.gate || s.participant) return;
  const q = currentQuest(s);
  const at =
    s.phase === 'quest' && q?.stage === 'encounter'
      ? 'character'
      : s.phase === 'quest' &&
          q?.stage === 'settlement' &&
          (q.delivery?.decision || q.collection?.review?.decision || q.hunt)
        ? 'review'
        : s.phase === 'specialOffer' && s.specialOffer?.reward?.settlementId
          ? 'rewards'
          : s.phase === 'roundSummary' && chapterRoundForRound(s.round) === 6
            ? 'conquest'
            : s.phase === 'shop' && !s.bust
              ? s.shop?.kind === 'post_boss'
                ? 'ending'
                : 'between'
              : undefined;
  const stop = at && stopAt(s, at);
  if (
    stop &&
    !(
      stop.at === 'rewards' && (s.specialOffer?.reward?.claimedOfferIds.length ?? 0) < (stop.afterClaims ?? 0)
    )
  )
    park(s, stop);
}
export function routeError(s: GameState, a: Action): string | null | undefined {
  const gate = s.routing?.gate;
  if(a.type==='POLICE')return (s.rulesRevision??1)>=21 && (gate?.stop.at==='patrol'||((s.rulesRevision??1)>=27&&gate?.stop.at==='map'&&gate.stop.source==='police'&&s.shop?.road==='police')) && !gate.stop.initiative && gate.token===a.token && ['attack','run','surrender'].includes(a.choice)?null:'Expired Police encounter.';
  if (a.type === 'RETURN_FROM_BATTLE') {
    if (!gate || gate.stage === 'ready' || gate.token !== a.token) return 'Expired encounter continuation.';
    return null;
  }
  if (!gate) return;
  if (gate.stage !== 'detour') return 'Finish the outstanding encounter first.';
  if (
    a.type === 'ACTIVATE_ITEM' &&
    s.itemInventory.slots.some((i) => i?.id === a.itemId && i.type === 'timeMachine')
  )
    return 'Finish the suspended encounter before time travel.';
  if (['NEXT_ROUND', 'RETRY_ROUND', 'NEXT_CHAPTER'].includes(a.type))
    return 'Resume the suspended interaction first.';
  if (
    (gate.parent === 'quest' || gate.parent === 'specialOffer' || gate.parent === 'roundSummary') &&
    !['SET_SHOP_STAGE', 'SHOP_BACK', 'TRAIN_HAND', 'UNLOCK_SHOP_EXIT', 'REROLL_OFFERS'].includes(a.type)
  )
    return 'Complete the pending settlement before changing inventory.';
}
export function resumeParent(r: Resolver) {
  const s = r.state,
    { stop, parent, stage } = s.routing!.gate!;
  delete s.routing!.gate;
  s.phase = parent;
  if (stop.at === 'opening') {
    if (stage === 'detour')
      r.emitV2({
        kind: 'shop_visit_completed',
        shopVisitId: s.shop!.visitId!,
        stage: s.shop!.stage ?? 'shop',
        progression: 'next_round',
      });
    r.startChapterRound(true, stop.occupies);
  } else if (stop.at === 'map') {
    r.emitV2({
      kind: 'shop_visit_completed',
      shopVisitId: s.shop!.visitId!,
      stage: s.shop!.stage ?? 'shop',
      progression: s.bust ? 'retry_round' : 'next_round',
    });
    if (!s.bust) {
      s.round++;
      s.roundAttemptNumber = 1;
    }
    r.startRound(!!s.bust);
  }
  parkInteraction(s);
}
export function finishRoute(s: GameState, escaped: boolean) {
  const gate = s.routing?.gate;
  if (!gate) return;
  if (escaped && kindOf(gate.stop) === 'interception') s.routing!.escapedInterception = gate.stop.round;
  if (kindOf(gate.stop) !== 'additional' || !s.lives) {
    delete s.routing!.gate;
    return;
  }
  gate.stage = escaped ? 'detour' : 'resume';
  gate.token = s.nextActionId;
}

// A saved route can only restore the destination determined by its initiating transaction.
const parents: Record<Stop['at'], GameState['phase']> = {
  patrol:'round',
  opening: 'round',
  map: 'shop',
  character: 'quest',
  review: 'quest',
  rewards: 'specialOffer',
  conquest: 'roundSummary',
  between: 'shop',
  ending: 'shop',
};
export function validateRoute(s: GameState) {
  const g = s.routing?.gate;
  const road = s.shop?.road;
  const supported=road==='hexer' ? (s.rulesRevision ?? 1) >= 30 : (s.rulesRevision??1)>=27;
  if (road && (!supported || !['hexer','enforcer','police','merchant'].includes(road) ||
      (road === 'merchant' && (!s.merchant || s.merchant.chapter !== Math.ceil((s.round+1)/6))) ||
      (g && (g.stop.at !== 'map' || g.stop.kind !== 'additional' || g.stage !== 'ready' ||
        (road === 'police' ? g.stop.source !== 'police' ||
          (g.stop.initiative && !['policeAttack','failedEscape'].includes(g.stop.initiative))
          : road==='hexer' ? g.stop.source!=='hexer-revenge'||g.stop.initiative!=='generic'
          : road !== 'enforcer' || g.stop.source !== 'cartel-debt' || g.stop.initiative !== 'debt')))))
    throw Error('Invalid roadside continuation.');
  if (!g) return;
  const { stop, parent, stage, token } = g;
  const receipt = s.battleJournal?.receipts.at(-1);
  if (
    (stop.at==='patrol' && ((s.rulesRevision??1)<21 || stop.source!=='police' || stage!=='ready' ||
      !s.npcProgression.patrol?.checked.includes(stop.round) ||
      (stop.initiative!==undefined && stop.initiative!=='failedEscape' && stop.initiative!=='policeAttack'))) ||
    !Object.hasOwn(parents, stop.at) ||
    parents[stop.at] !== parent ||
    !['ready', 'resume', 'detour'].includes(stage) ||
    !(Number.isSafeInteger(token) && token >= 0 && token <= s.nextActionId) ||
    s.phase !== (stage === 'detour' ? 'shop' : parent) ||
    stop.round !== s.round + Number(stop.at === 'map' && !s.bust) ||
    !s.routing!.stops.some(
      (o) =>
        o.source === stop.source &&
        o.round === stop.round &&
        o.at === stop.at &&
        kindOf(o) === kindOf(stop) &&
        (o.at !== 'opening' || (stop.at === 'opening' && o.occupies === stop.occupies)),
    ) ||
    (stage !== 'ready' &&
      (!receipt ||
        receipt.source !== stop.source ||
        receipt.round !== stop.round ||
        receipt.origin !== stop.at ||
        receipt.kind !== 'additional' ||
        (stage === 'detour') !== (receipt.result.outcome === 'escape'))) ||
    (stage === 'detour' && !s.shop)
  )
    throw Error('Invalid saved encounter continuation.');
}
