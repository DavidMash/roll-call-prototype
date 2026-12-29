import { changeFavor, manifest, policy } from './cartel';
import { chapterRoundForRound } from './chapters';
import type { Resolver } from './effects';
import { park, type Stop } from './encounterRoutes';
import { activeItems, removeItem } from './items';
import { encounterNode } from './progression';
import { surrenderOwnedDice } from './questInventory';
import { currentQuest, emptyQuestJournal } from './quests';
import { addressedRng } from './rng';
import { contrabandTypes } from './specialDice';
import type { Action, GameState } from './types';

export function risk(s: GameState) {
  const active = manifest(s).filter((d) => d.slot === 'roster');
  const goods = active.reduce(
    (sum, d) =>
      sum +
      contrabandTypes.reduce(
        (n, t) => n + (d.levels[t] ? policy.component + policy.perLevel * d.levels[t] : 0),
        0,
      ),
    0,
  );
  const tax =
    activeItems(s, 'taxEvasion').length || s.specialOfferEffects.taxEvasionRounds > 0 ? policy.tax : 0;
  const chance =
    goods + tax && !s.npcProgression.patrol?.suppressed
      ? Math.max(0, Math.min(100, goods + tax - policy.favor * (s.quests?.favor.police ?? 0)))
      : 0;
  return { goods, tax, chance };
}
export function patrolStop(r: Resolver) {
  const s = r.state;
  if (
    (s.rulesRevision ?? 1) < 21 ||
    s.runMode !== 'normal' ||
    s.participant ||
    s.routing ||
    ![1, 2, 4, 5].includes(chapterRoundForRound(s.round))
  )
    return false;
  const p = (s.npcProgression.patrol ??= { checked: [] });
  if (p.checked.includes(s.round)) return false;
  p.checked.push(s.round);
  const { chance } = risk(s);
  if (!chance || addressedRng(s.seed, 'police.detect', s.round).next() * 100 >= chance) return false;
  s.quests ??= emptyQuestJournal();
  r.enterChapterIfNeeded(s.round);
  s.phase = 'round';
  const stop: Stop = { at: 'patrol', source: 'police', round: s.round };
  s.routing = { stops: [stop] };
  park(s, stop);
  r.emitV2({ kind: 'contraband', operation: 'detected' });
  r.mapTransition(encounterNode(s.round, null));
  return true;
}
export function debtStop(s: GameState) {
  const stop: Stop = { at: 'conquest', source: 'cartel-debt', initiative: 'debt', round: s.round };
  s.routing = { stops: [stop] };
  park(s, stop);
}
export function seized(s: GameState, debt = false) {
  return manifest(s).filter((d) => debt || !policy.protectStorage || d.slot === 'roster');
}
export function confiscate(r: Resolver, debt = false) {
  const s = r.state,
    dice = seized(s, debt);
  if (!debt) {
    for (const i of activeItems(s, 'taxEvasion')) removeItem(s, i.id);
    s.specialOfferEffects.taxEvasionRounds = 0;
  }
  if (dice.length) {
    surrenderOwnedDice(s, dice);
    r.revalidateFetchTarget('die_removed');
    r.refreshQuestProgress();
  }
  return dice.map((d) => d.id);
}
export function policeDecision(r: Resolver, a: Extract<Action, { type: 'POLICE' }>) {
  const s = r.state,
    g = s.routing!.gate!,
    q = currentQuest(s);
  if (
    a.choice === 'attack' ||
    (a.choice === 'run' && addressedRng(s.seed, 'police.run', g.stop.round).next() >= policy.escape)
  ) {
    r.emitV2({ kind: 'contraband', operation: a.choice === 'attack' ? 'attack' : 'failed escape' });
    g.stop.initiative = a.choice === 'attack' ? 'policeAttack' : 'failedEscape';
    s.routing!.stops = [g.stop];
    return;
  }
  if (a.choice === 'run') {
    changeFavor(s, 'police', -1);
    r.emitV2({ kind: 'contraband', operation: 'evaded' });
  } else {
    const ids = confiscate(r);
    r.emitV2({ kind: 'contraband', operation: 'surrender', removed: ids });
    changeFavor(s, 'police', 1);
    if (ids.length || q?.cartel) changeFavor(s, 'cartel', -3);
    if(q?.cartel&&q.arrival){
      // Surrender already applied its trust cost. Close the failed assignment
      // at final Camp without charging again or seizing protected Storage.
      q.cartel.surrendered=true;
      q.stage='failed';
      q.failure='Surrendered to Police';
      r.emitV2({kind:'quest_lifecycle',character:q.character,questId:q.id,stage:q.stage,
        progress:q.progress,failure:q.failure,surrenderedDice:ids});
    }else if (q?.cartel) {
      q.stage = 'unsuccessful';
      q.failure = 'Surrendered to Police';
      q.settlementGold = 0;
      q.continuation = 'postRound';
      q.settlement = { id: q.id + '/settled', outcome: 'unsuccessful', gold: 0 };
      r.emitV2({
        kind: 'quest_lifecycle',
        character: q.character,
        questId: q.id,
        stage: q.stage,
        progress: q.progress,
        failure: q.failure,
        settlementId: q.settlement.id,
        gold: 0,
        surrenderedDice: ids,
      });
    }
  }
  const remaining=s.shop?.road?s.routing!.stops.filter(o=>o.round!==g.stop.round):[];
  if(remaining.length)s.routing={stops:remaining};
  else delete s.routing;
  if((s.rulesRevision??1)<27 || !s.shop?.road) r.startRound();
}
