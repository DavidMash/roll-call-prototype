import { describe, expect, it } from 'vitest';
import { fixtureAction } from '../dev/characters/questFixtures';
import { KINGDOM_IDS } from './kingdoms';
import { TREASURIES } from './treasuries';
import { grantItem } from './items';
import { MemoryRunRepository } from './runRepository';
import { dispatch, newRun } from './engine';
import { currentQuest, questCommand } from './quests';
import { itemRewardScope } from './itemRewards';
import { loadPersistedRun, savePersistedRun } from './persistence';
import type { Action, GameState } from './types';

function restore(state: GameState) {
  let serialized = '';
  const storage = {
    getItem: () => serialized,
    setItem: (_key: string, value: string) => {
      serialized = value;
    },
  };
  expect(savePersistedRun(storage, state)).toBe(true);
  const restored = loadPersistedRun(storage, state.seed);
  expect(restored).not.toBeNull();
  return restored!;
}

function nextAction(state: GameState, accept: boolean): Action {
  const quest = currentQuest(state);
  if (quest?.hunt?.pendingRound !== undefined)
    return { type: 'RESOLVE_PELT', questId: quest.id, round: quest.hunt.pendingRound, decision: 'sell' };
  if (state.phase === 'quest' && quest) {
    if (quest.stage === 'encounter') return questCommand(quest, 'SHOW_QUEST_OFFER');
    if (quest.stage === 'offer') return questCommand(quest, accept ? 'ACCEPT_QUEST' : 'DECLINE_QUEST');
    if (
      (quest.delivery && !quest.delivery.decision) ||
      (quest.collection?.review?.dice.length && !quest.collection.review.decision)
    )
      return questCommand(quest, 'REVIEW_HANDOVER');
    return questCommand(quest, 'SETTLE_QUEST');
  }
  if (state.phase === 'flameSelection')
    return { type: 'CHOOSE_FLAME', offerId: state.flameSelection!.offers[0].id };
  if (state.phase === 'specialOffer') {
    const offer = state.specialOffer!;
    const available = offer.offers.find((o) => !offer.reward?.claimedOfferIds.includes(o.id));
    if (available && state.itemInventory.slots.includes(null))
      return { type: 'CHOOSE_SPECIAL_OFFER', offerId: available.id, scope: itemRewardScope(offer) };
  }
  const action = fixtureAction(state);
  if (!action) throw Error('No action for ' + state.phase);
  return action;
}

describe('consecutive ordinary Chapters', () => {
  it.each([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11])(
    'restores and advances generated boundaries on seed %i',
    (index) => {
      let state = newRun('continuation-' + index, undefined, { rulesRevision: 18 }).state;
      // Keep these journeys bounded without bypassing scoring, scheduling or payout.
      state.infernoMultiplier = 10000n;
      const cleared = [],
        openings = [],
        merchantStops = [];
      for (let step = 0; step < 200; step++) {
        const action = nextAction(state, index % 2 === 0);
        if (state.infernoVisit) action.infernoActionId = state.nextActionId;
        if (state.phase === 'merchant') merchantStops.push(state.round);
        if (state.phase === 'roundSummary') cleared.push(state.round);
        if (state.phase !== 'round') {
          const saved = restore(state);
          expect(saved.chapterPlans).toEqual(state.chapterPlans);
          expect(saved.npcProgression).toEqual(state.npcProgression);
          expect(saved.chapterLifecycle).toEqual(state.chapterLifecycle);
          expect(saved.randomState).toEqual(state.randomState);
          expect(saved.diceInventory).toEqual(state.diceInventory);
          expect(saved.specialOffer).toEqual(state.specialOffer);
          expect(saved.merchant).toEqual(state.merchant);
          expect(saved.infernoVisit).toEqual(state.infernoVisit);
          expect(saved.quests).toEqual(state.quests);
          expect(saved.itemInventory).toEqual(state.itemInventory);
          expect([saved.gold, saved.temper, saved.nextActionId]).toEqual([
            state.gold,
            state.temper,
            state.nextActionId,
          ]);
          state = saved;
        }
        const result = dispatch(state, action);
        expect(result.error, JSON.stringify(action)).toBeUndefined();
        expect(result.state.phase).not.toBe('error');
        if (result.events.some((e) => e.type === 'ROUND_STARTED' || e.type === 'BOSS_STARTED'))
          openings.push(result.state.round);
        state = result.state;
        const transitions = Math.floor((state.round-1)/6);
        expect(state.npcProgression.chapter).toBe(transitions+1);
        expect(state.npcProgression.characters.Wanderer.quarters).toBe(4+3*transitions);
        if (state.round === 13 && action.type === 'PLAY') break;
      }
      expect(cleared).toEqual(Array.from({ length: 12 }, (_, i) => i + 1));
      expect(openings).toEqual(Array.from({ length: 12 }, (_, i) => i + 2));
      expect(merchantStops).toEqual([
        state.chapterPlans[1]!.merchantRound,
        state.chapterPlans[2]!.merchantRound,
      ]);
      expect(state.presentedChapters).toEqual([1, 2, 3]);
      expect(state.round).toBe(13);
      expect(state.roundPlayCount).toBeGreaterThan(0);
    },
  );
});

describe('Chapter two opening decisions', () => {
  for (const [seed, character] of [
    [3, 'caravan'],
    [6, 'hunter'],
    [10, 'collector'],
  ] as const) {
    it.each([true, false])(
      'restores ' + character + ' and follows its decision (accept=%s)',
      async (accept) => {
        let result = newRun('boundary-' + seed, undefined, { rulesRevision: 18 });
        result.state.infernoMultiplier = 10000n;
        const source = new MemoryRunRepository();
        await source.commit('normal', result.session, [result.ledgerChunk]);
        for (let step = 0; step < 120 && result.state.phase !== 'quest'; step++) {
          const action = nextAction(result.state, accept);
          if (result.state.infernoVisit) action.infernoActionId = result.state.nextActionId;
          result = dispatch(result.state, action);
          expect(result.error).toBeUndefined();
          await source.commit('normal', result.session, [result.ledgerChunk]);
        }
        const opening = currentQuest(result.state)!;
        expect([opening.character, opening.stage, result.state.round]).toEqual([character, 'encounter', 7]);
        result = dispatch(result.state, questCommand(opening, 'SHOW_QUEST_OFFER'));
        expect(result.error).toBeUndefined();
        await source.commit('normal', result.session, [result.ledgerChunk]);
        const destination = new MemoryRunRepository();
        const wire = JSON.stringify(await source.exportSnapshot('normal'));
        await destination.importSnapshot(JSON.parse(wire), { replaceExisting: false });
        const resumed = (await destination.load('normal'))!.session.state;
        expect(resumed.quests).toEqual(result.state.quests);
        expect(resumed.chapterPlans).toEqual(result.state.chapterPlans);
        const decision = questCommand(opening, accept ? 'ACCEPT_QUEST' : 'DECLINE_QUEST');
        const firstRound = dispatch(resumed, decision);
        expect(firstRound.error).toBeUndefined();
        expect(firstRound.state.phase).toBe('round');
        expect(firstRound.events.filter((e) => e.type === 'ROUND_STARTED')).toHaveLength(1);
        expect(dispatch(firstRound.state, decision).error).toBeTruthy();
        expect(firstRound.state.quests!.opportunities.filter((c) => c === 2)).toHaveLength(1);
        const ready = restore(firstRound.state);
        const played = dispatch(ready, nextAction(ready, accept));
        expect(played.error).toBeUndefined();
        expect(played.state.roundPlayCount).toBe(1);
      },
    );
  }
});

it('clears a full kingdom and Treasury bag with committed purchases, sales and payouts', () => {
  let state = newRun('seven-conquests', undefined, { rulesRevision: 18 }).state;
  state.infernoMultiplier = 10000000000n;
  state.gold = 300;
  for (const type of ['rewinder', 'whistle', 'playbook'] as const) grantItem(state, type);
  const bought = new Set<number>();
  const cleared = new Set<number>();
  for (let step = 0; step < 500 && state.round < 43; step++) {
    let action =
      state.phase === 'flameSelection'
        ? ({ type: 'SKIP_FLAME_SELECTION' } as Action)
        : nextAction(state, false);
    if (action.type === 'MERCHANT' && action.chapter % 2 && !bought.has(action.chapter)) {
      const offer = state.merchant!.offers[0];
      const outgoing = state.itemInventory.slots[0]!.id;
      action = { ...action, decision: { kind: 'buy', offerId: offer.id, outgoing } };
      bought.add(action.chapter);
    }
    if (state.infernoVisit) action.infernoActionId = state.nextActionId;
    if (state.phase === 'roundSummary') {
      expect(cleared.has(state.round)).toBe(false);
      cleared.add(state.round);
    }
    const result = dispatch(state, action);
    expect(result.error, JSON.stringify(action)).toBeUndefined();
    state = result.state;
    if (action.type === 'MERCHANT' || state.phase === 'infernoVisit') {
      const resumed = restore(state);
      expect(resumed.chapterLifecycle).toEqual(state.chapterLifecycle);
      expect(resumed.itemInventory).toEqual(state.itemInventory);
      expect(resumed.gold).toBe(state.gold);
      state = resumed;
    }
  }
  const plans = Array.from({ length: 7 }, (_, i) => state.chapterPlans[i + 1]!);
  expect(new Set(plans.map((p) => p.kingdom))).toEqual(new Set(KINGDOM_IDS));
  expect(new Set(plans.map((p) => p.treasury))).toEqual(new Set(Object.keys(TREASURIES)));
  expect([...cleared]).toEqual(Array.from({ length: 42 }, (_, i) => i + 1));
  expect([...bought]).toEqual([1, 3, 5, 7]);
  expect(state.round).toBe(43);
});

import {recoveryFixture} from '../dev/integratedFixtures'
import {dailyChallengeAt,replayDailyActions,type DailySetupFactory} from '../../server/dailyRunVerifier'
import {acceptedBattleCommand,acknowledgeBattle,openBattle,restoreBattle} from './battlePersistence'
import {battlePlays} from './battleAvailability'
import {planNpc} from './npcController'
import {observeBattle} from './npcObservation'
import {ledgerForState} from './ledger'
import type {Resolution} from './types'

it('interrupts two generated Chapters at every command including additional combat, Trials, Flame Gifts and Camp',async()=>{
 const challenge={...dailyChallengeAt(),seed:'continuation-0',startingSetup:'local-journey'}
 const setup:DailySetupFactory=c=>{
 const r=newRun(c.seed, undefined, { rulesRevision: 18 })
 r.state.infernoMultiplier=10000n
 return r
 }
 const extra=recoveryFixture('additional').launch
 const trial=recoveryFixture('trial').launch
 setup.encounter=(_,s)=>{
 if(s.phase!=='shop'||s.shop?.kind==='post_boss'||nextAction(s,true).type!=='NEXT_ROUND')return
 if(s.round===1&&!s.battleJournal)return extra
 if(s.round===5||s.round===11)return trial
 }
 let r=setup(challenge)
 const repo=new MemoryRunRepository()
 const actions:Action[]=[]
 const runId=ledgerForState(r.state).runId
 let bytes=0
 for(let i=0;i<220;i++){
 await repo.commit('normal',r.session,[r.ledgerChunk])
 const snapshot=(await repo.exportSnapshot('normal'))!
 const next=new MemoryRunRepository()
 const wire=JSON.stringify(snapshot)
 bytes=wire.length
 await next.importSnapshot(JSON.parse(wire),{replaceExisting:false})
 const s=(await next.load('normal'))!.session.state
 expect([s.gold,s.temper,s.randomState,s.quests,s.merchant,s.diceInventory,s.infernoVisit,s.battleJournal]).toEqual([r.state.gold,r.state.temper,r.state.randomState,r.state.quests,r.state.merchant,r.state.diceInventory,r.state.infernoVisit,r.state.battleJournal])
 if(s.round===13&&s.roundPlayCount>0)break
 const j=s.battleJournal
 function step():Resolution{
 if(j?.awaiting)return acknowledgeBattle(s,j.awaiting)
 if(j?.pending){
 const b=restoreBattle(s)
 const q=currentQuest({quests:b.inspect('human').quests})
 const plays=battlePlays(b.inspect(b.active).board)
 const cmd=b.command(b.active==='opponent'?planNpc(observeBattle(b),j.flight!.controller).action:
 q?.hunt?.pendingRound?{type:'RESOLVE_PELT',questId:q.id,round:q.hunt.pendingRound,decision:'sell'}:
 plays.find(p=>p.hand==='chance')??plays[0])
 expect(b.submit(cmd).error).toBeFalsy()
 return acceptedBattleCommand(s,b,cmd)
 }
 const offer=setup.encounter!(challenge,s)
 if(offer)return openBattle(s,offer).resolution
 const a=nextAction(s,true)
 if(s.infernoVisit)a.infernoActionId=s.nextActionId
 return dispatch(s,a)
 }
 r=step()
 expect(r.error).toBeFalsy()
 actions.push(r.ledgerChunk.action!)
 }
 expect(r.state.round).toBe(13)
 expect(r.state.battleJournal?.receipts).toHaveLength(3)
 const start=performance.now()
 const replay=replayDailyActions(challenge,JSON.parse(JSON.stringify(actions)),setup)
 console.log('JOURNEY',actions.length,bytes,JSON.stringify(actions).length,performance.now()-start)
 for(const receipt of replay.state.battleJournal!.receipts)receipt.runId=runId
 expect(replay.state.battleJournal).toEqual(r.state.battleJournal)
 expect(replay.state.randomState).toEqual(r.state.randomState)
 expect(replay.state.diceInventory).toEqual(r.state.diceInventory)
 expect(replay.state.quests).toEqual(r.state.quests)
 expect(replay.state.gold).toBe(r.state.gold)
},90000)
