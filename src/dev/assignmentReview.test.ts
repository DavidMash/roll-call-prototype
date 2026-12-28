import { it, expect } from 'vitest';
import { assignmentReview, issuers } from './assignmentReview';
import { currentQuest, questCommand, type QuestAction } from '../game/quests';
import { dispatch, normalizeGameState } from '../game/engine';
import { suggested } from './campaign';
import { assistance } from '../game/teaching';
for (const revision of [28, 29] as const) for (const id of issuers)
  for (const leg of [1, 2, 3]) {
    it.each(['offer', 'active', 'full', 'partial', 'fail'])('%s ' + id + ' leg ' + leg + ' revision ' + revision, (stage) => {
      const restore = (state: GameState) =>
        normalizeGameState(
          decodePortableJson(JSON.parse(JSON.stringify(encodePortableJson(state)))) as GameState,
        );
      let s = restore(assignmentReview(id, leg, stage, revision));
      const get = () => currentQuest(s)!;
      const q = get();
      expect(q.arrival).toBe(leg);
      expect(q.allowance).toBe(1);
      if (revision === 29) {
        expect(!!s.itemInventory.discovered).toBe(!!q.hunt && ['full','partial'].includes(stage));
      }
      if (stage === 'offer' || stage === 'active') return;
      function step(type: QuestAction['type'], dieId?: number) {
        const result = dispatch(s, { ...questCommand(get(), type), ...(dieId !== undefined && { dieId }) });
        expect(result.error).toBeFalsy();
        expect(result.state.phase).not.toBe('error');
        s = restore(result.state);
      }
      const gold = s.gold;
      const sample = q.collection?.review?.dice[0];
      if (sample) step('SELECT_SPECIMEN', sample.id);
      if (sample || q.cartel || q.delivery?.quote?.physicalDice) step('REVIEW_HANDOVER');
      const repeat = questCommand(get(), 'SETTLE_QUEST');
      step('SETTLE_QUEST');
      const t = s.quests!.contracts.at(-1)!;
      expect(s.gold - gold).toBe(t.settlement!.gold);
      expect(dispatch(s, repeat).error).toBeTruthy();
      if (stage === 'partial' && q.cartel && revision === 29) expect(t.settlement!.gold).toBe(8);
      if (stage === 'partial' && q.collection) expect(t.settlement!.gold).toBe(q.collection.unitPrice);
      if (stage === 'full') {
        expect(s.phase).toBe('specialOffer');
        expect(s.specialOffer!.reward!.allowance).toBe(1);
        expect(t.settlement!.gold).toBe(
          q.hunt ? q.terms.requirements[0].required * 20 : q.terms.expectedGold,
        );
      } else if (stage === 'fail') {
        expect(t.settlement!.gold).toBe(0);
        expect(s.phase).toBe('shop');
      }
      if (stage === 'full') {
        const claim = suggested(s, false);
        const r = dispatch(s, claim);
        expect(r.error).toBeFalsy();
        s = restore(r.state);
        expect(s.phase).toBe('shop');
        expect(dispatch(s, claim).error).toBeTruthy();
        if (revision === 29) expect(s.itemInventory.discovered).toBe(true);
        if (t.lesson) expect(assistance(s).kind).toBe('quest');
      }
    });
  }

import { guardianLaunch } from './king';
import { openEncounter, checkBattleSave, acknowledgeBattle } from '../game/battlePersistence';
import { playTeachingLoss, visitorRetry } from './visitorRetry';
import { TeamBattle } from '../game/teamBattle';

import { Resolver } from '../game/effects';
import { grantItem } from '../game/items';
import type { GameState, Action } from '../game/types';
import { roadside } from '../game/roadside';
import { journey } from './camp/journey';
import { encodePortableJson, decodePortableJson } from '../game/portableJson';
import { lessonTarget, contractGold } from '../game/assignment';
import { createDieEffect } from '../game/specialDice';

function act(s: GameState, a: Action) {
  const r = dispatch(s, a);
  expect(r.error, a.type).toBeFalsy();
  expect(r.state.phase, a.type).not.toBe('error');
  return normalizeGameState(r.state);
}
function leave(s: GameState) {
  if (s.shop!.arrival) s = act(s, { type: 'ACK_CAMP', visitId: s.shop!.visitId! });
  if (s.shop!.encounterIntro && !s.shop!.encounterIntro.acknowledged)
    s = act(s, { type: 'CONTINUE_BOSS_INTRO' });
  if (!s.shop!.exitUnlocked) s = act(s, { type: 'UNLOCK_SHOP_EXIT' });
  return s;
}
it.each([28,29] as const)('preserves the completed lesson through the actual Guardian loss and mandatory retry v%i', revision => {
  let s = assignmentReview('pilgrim', 3, 'full',revision);
  s = act(s, questCommand(currentQuest(s)!, 'SETTLE_QUEST'));
  s = leave(act(s, suggested(s, false)));
  s.quests!.favor.hunter = 3;
  const launch = guardianLaunch(s);
  expect(launch.offer.intervention?.source).toBe('quest');
  const loss=playTeachingLoss(s,launch), b=loss.b;
  s=loss.s;
  expect(b.result?.outcome).toBe('defeat');
  expect(s.lives).toBe(1);
  expect(s.battleJournal?.retry?.team).toEqual(launch.team);
  acknowledgeBattle(s, s.battleJournal!.awaiting!);
  s = leave(normalizeGameState(s));
  const retry = openEncounter(s, guardianLaunch(s));
  checkBattleSave(retry.resolution.state);
  expect(retry.battle).toBeInstanceOf(TeamBattle);
  expect(retry.resolution.state.quests?.contracts).toEqual(s.quests!.contracts);
});
it.each([28,29] as const)('protects an earned Enforcer stop until the final departure v%i', revision => {
  let s = assignmentReview('cartel', 2, 'full',revision);
  for (const type of ['REVIEW_REFUSAL', 'REFUSE_QUEST'] as const)
    s = act(s, questCommand(currentQuest(s)!, type));
  s = leave(s);
  expect(roadside(s)).toBe('enforcer');
  expect(act(s, { type: 'NEXT_ROUND' }).routing?.gate?.stop.round).toBe(30);
});
it('keeps a frozen cost through forging and rejects a different identical curse after removal', () => {
  let s = assignmentReview('hexer', 1, 'active');
  const a = currentQuest(s)!.curse!,
    bag = s.diceInventory;
  s.gold = 200;
  s.temper = 10000;
  const other = bag.roster.find((id) => id !== null && id !== a.dieId)!;
  bag.instances[other].effects = [createDieEffect(other, 'golden', 1)];
  new Resolver(s).openShop();
  s = leave(s);
  s = act(s, { type: 'SET_SHOP_STAGE', stage: 'forge' });
  s = act(s, { type: 'SET_FORGE_INGREDIENT', socket: 'A', dieId: a.dieId });
  s = act(s, { type: 'SET_FORGE_INGREDIENT', socket: 'B', dieId: other });
  const index = bag.roster.indexOf(a.dieId);
  s = act(s, { type: 'CONFIRM_FORGE', destination: { area: 'roster', index } });
  const result = s.diceInventory.roster[index]!;
  expect(currentQuest(s)!.curse).toEqual({ ...a, dieId: result });
  expect(currentQuest(s)!.stage).toBe('active');
  s = act(s, { type: 'SET_SHOP_STAGE', stage: 'shop' });
  const copy = s.diceInventory.roster.find((id) => id !== null && id !== result)!;
  s.diceInventory.instances[copy].effects = [createDieEffect(copy, a.type, a.level)];
  s = act(s, { type: 'SELL_DIE', slot: { area: 'roster', index }, expectedDieId: result });
  expect(currentQuest(s)!.stage).toBe('failed');
});
it('restores the same reservation through Time Machine', () => {
  let s = journey('castle-87', 28, 'right', 'leg-13').run.state;
  const order = s.chapterPlans[3]!.presenterOrder!;
  expect(order.length).toBe(5);
  const saved = decodePortableJson(JSON.parse(JSON.stringify(encodePortableJson(s)))) as GameState;
  expect(saved.chapterPlans[3]!.presenterOrder).toEqual(order);
  const item = grantItem(s, 'timeMachine');
  s = act(s, { type: 'NEXT_CHAPTER' });
  if (s.phase === 'quest') {
    s = act(s, questCommand(currentQuest(s)!, 'SHOW_QUEST_OFFER'));
    s = act(s, questCommand(currentQuest(s)!, 'ACCEPT_QUEST'));
  }
  const r = new Resolver(s);
  s.score = s.target;
  r.evaluate();
  r.continuePostRoundDestination();
  s = leave(s);
  s = act(s, { type: 'ACTIVATE_ITEM', itemId: item.id });
  expect(s.chapterPlans[3]!.presenterOrder).toEqual(order);
  expect(currentQuest(s)).toBeUndefined();
}, 15000);
it('caps surplus levels per type and preserves demonstration tiers', () => {
  const q = currentQuest(assignmentReview('caravan', 1, 'offer'))!;
  q.terms.requirements = [
    { id: 'live', required: 2, label: 'Live' },
    { id: 'heavy', required: 2, label: 'Heavy' },
  ];
  expect(contractGold(q, { live: 50 }, false)).toBe(25);
  expect([1, 2, 3].map((leg) => [4, 3, 2, 1].map((n) => lessonTarget(n, leg)))).toEqual([
    [4, 3, 2, 1],
    [3, 3, 2, 1],
    [3, 2, 2, 1],
  ]);
});

it('keeps protected Contraband after surrender without a second penalty or settlement payment', () => {
  let s = assignmentReview('cartel', 1, 'active');
  const d = s.diceInventory.instances[s.diceInventory.roster[0]!];
  d.effects = [createDieEffect(d.id, 'bootleg', 9)];
  new Resolver(s).openShop();
  s = leave(s);
  expect(roadside(s)).toBe('police');
  s = act(s, { type: 'NEXT_ROUND' });
  s = act(s, { type: 'POLICE', choice: 'surrender', token: s.routing!.gate!.token });
  expect(currentQuest(s)?.stage).toBe('failed');
  expect(s.quests!.favor.cartel).toBe(-3);
  s = act(s, { type: 'NEXT_ROUND' });
  const r = new Resolver(s);
  s.round = 29;
  r.startRound();
  s.score = s.target;
  r.evaluate();
  r.continuePostRoundDestination();
  const storage = s.diceInventory.storage.slice();
  s = act(s, questCommand(currentQuest(s)!, 'SETTLE_QUEST'));
  expect(s.diceInventory.storage).toEqual(storage);
  expect(s.quests!.contracts.at(-1)!.settlement!.gold).toBe(0);
  expect(s.phase).toBe('shop');
});
it.each(['cartel', 'hexer'] as const)('rejects decline for %s', (id) => {
  let s = assignmentReview(id, 2, 'offer');
  if (id === 'cartel') s = act(s, questCommand(currentQuest(s)!, 'SHOW_QUEST_OFFER'));
  expect(dispatch(s, questCommand(currentQuest(s)!, 'DECLINE_QUEST')).error).toBeTruthy();
});
it('pays extra Pelts exactly once even when the old allowance would be higher', () => {
  const s = assignmentReview('hunter', 2, 'active');
  while (s.itemInventory.capacity < 5) increaseItemCapacity(s);
  for (let j = 0; j < 5; j++) grantItem(s, 'pelt');
  const r = new Resolver(s);
  s.round = 29;
  r.startRound();
  s.score = s.target;
  r.evaluate();
  r.continuePostRoundDestination();
  const next = act(s, questCommand(currentQuest(s)!, 'SETTLE_QUEST'));
  expect(next.gold - s.gold).toBe(100);
  expect(next.specialOffer?.reward?.allowance).toBe(1);
  expect(next.itemInventory.slots.every((x) => x === null)).toBe(true);
});
import { increaseItemCapacity } from '../game/items';

it('restores an already paid teaching retry',()=>{
 const s=visitorRetry();
 expect(s.battleJournal?.retry?.team).toBeTruthy();
 expect(s.quests!.contracts.at(-1)?.stage).toBe('completed');
});
it.each(['merchant','police'])('keeps the %s road available after successful settlement',stage=>{
 let s=assignmentReview('caravan',2,stage,29);
 for(const type of ['REVIEW_HANDOVER','SETTLE_QUEST'] as const)s=act(s,questCommand(currentQuest(s)!,type));
 s=leave(act(s,suggested(s,false)));
 expect(roadside(s)).toBe(stage);
});
