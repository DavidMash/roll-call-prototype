import { assignmentReview } from './assignmentReview';
import { dispatch, newRun } from '../game/engine';
import { grantItem, increaseItemCapacity } from '../game/items';
import { createCollectibleDie } from '../game/dice';
import { Resolver } from '../game/effects';
import { placeFlameInstance } from '../game/flames';
import { currentQuest, questCommand } from '../game/quests';
import { suggested } from './campaign';

import type { GameState, Action } from '../game/types';

function step(s: GameState, a: Action) {
  const r = dispatch(s, a);
  if (r.error) throw Error(r.error);
  return r.state;
}

export function pocketReview(mode: string, revision:29|30=29) {
  if (mode === 'early') {
    const s = newRun('early-storage', undefined, { rulesRevision: 29 }).state;
    grantItem(s, 'whistle');
    return s;
  }
  if (mode === 'merchant' || mode === 'replacement') {
    const s = assignmentReview('hunter', 2, 'depart', 29);
    s.gold = 100;
    delete s.shop!.arrival;
    s.shop!.road = 'merchant';
    if (mode === 'replacement')
      for (const type of ['whistle', 'silencer', 'playbook'] as const) grantItem(s, type);
    new Resolver(s).openScheduledMerchant(true);
    return s;
  }
  const ally = mode === 'ally';
  let s = ally ? assignmentReview('pilgrim', 3, 'full', revision) : assignmentReview('hunter', 1, 'active', 29);
  if (!ally && mode === 'pelt') {
    s.prey!.hand = 'chance';
    return s;
  }
  if (ally) {
    s = step(s, questCommand(currentQuest(s)!, 'SETTLE_QUEST'));
    s = step(s, suggested(s, false));
    if (s.shop!.arrival) s = step(s, { type: 'ACK_CAMP', visitId: s.shop!.visitId! });
    if (s.shop!.encounterIntro && !s.shop!.encounterIntro.acknowledged)
      s = step(s, { type: 'CONTINUE_BOSS_INTRO' });
    if (!s.shop!.exitUnlocked) s = step(s, { type: 'UNLOCK_SHOP_EXIT' });
  }
  s.gold = 12345678;
  s.temper = 987654;
  const bag = s.diceInventory;
  while (bag.roster.length < 7) {
    const id = bag.nextDieId++;
    bag.instances[id] = createCollectibleDie(id);
    bag.roster.push(id);
  }
  placeFlameInstance(s, 'momentum', 100);
  while (s.itemInventory.capacity < 5) increaseItemCapacity(s);
  for (const type of ['whistle', 'firewood', 'silencer', 'timeMachine', 'playbook'] as const)
    if (s.itemInventory.slots.includes(null)) grantItem(s, type);
  if (ally) return s;
  new Resolver(s).startRound();
  return s;
}
