import { describe, expect, it } from 'vitest';
import { advanceFixture, fixtureAction, fixtureRegistry, questFixture, type Fixture } from '../dev/characters/questFixtures';
import { ordinaryCharacters, specialCharacters } from './characters';
import { dispatch, newRun, normalizeGameState } from './engine';
import { Resolver } from './effects';
import { itemRewardScope } from './itemRewards';
import { grantItem } from './items';
import { loadPersistedRun, savePersistedRun } from './persistence';
import { liveQuestRegistry, selectChapterCharacter, createChapterQuest, currentQuest, emptyQuestJournal, encounterChance, offerChapterQuest, questAllowance, questRandom, relationship, type QuestAction, type QuestRegistry } from './quests';
import { MemoryRunRepository } from './runRepository';
import { classifyRunHistoryV2Timelines } from './runHistoryV2Timeline';
import type { Action, GameState } from './types';

function reload(state: GameState) {
  const cache = new Map<string,string>();
  const storage = { getItem: (k: string) => cache.get(k) ?? null, setItem: (k: string,v: string) => { cache.set(k,v); } };
  expect(savePersistedRun(storage,state)).toBe(true);
  return loadPersistedRun(storage,state.seed)!;
}
function perform(s: GameState, action: Action, preset: Fixture) {
  const step = dispatch(s,action,undefined,{ questRegistry: fixtureRegistry(preset) });
  expect(step.error ?? step.state.stats.resolutionError).toBeFalsy();
  return step;
}
const decide = (s: GameState, type: QuestAction['type'], f: Fixture) =>
  perform(s,{type,questId: currentQuest(s)!.id},f);
function start(f: Fixture) {
  const initial = questFixture(f);
  const first = perform(initial.state,{ type: 'NEXT_CHAPTER' },f);
  expect(first.events.filter(e => ['CHAPTER_STARTED','MAP_TRANSITION','DICE_REROLL_STARTED'].includes(e.type)).map(e=>e.type)).toEqual(['CHAPTER_STARTED']);
  expect(currentQuest(reload(first.state))?.stage).toBe('encounter');
  return decide(first.state,'SHOW_QUEST_OFFER',f);
}
function accepted(f: Fixture) {
  const offer = start(f);
  expect(currentQuest(reload(offer.state))?.stage).toBe('offer');
  const result = decide(offer.state,'ACCEPT_QUEST',f);
  expect(result.events.some(e => e.type === 'MAP_TRANSITION')).toBe(true);
  expect(result.events.filter(e => e.type === 'DICE_REROLL_STARTED' && e.rollReason === 'initial_round')).toHaveLength(1);
  return result;
}

describe('ordinary Quest foundations', () => {
  it('uses chapter boundaries, available rarity tiers and independent addresses', () => {
    expect([1,2,4,5,9,10,14,15,20,21,99].map(encounterChance)).toEqual([0,.4,.4,.55,.55,.7,.7,.8,.8,.9,.9]);
    const registry: QuestRegistry = Object.fromEntries(Object.keys(ordinaryCharacters).map(k => [k, fixtureRegistry('standard').caravan]));
    const state = newRun('pool', undefined, { rulesRevision: 18 }).state;
    const seen = new Set<string>();
    for (let i=0; i<240; i++) {
      state.seed = 'seed-' + i; delete state.quests;
      const offer = offerChapterQuest(state,21,registry);
      const expected = questRandom(state.seed,21,'opportunity').next() < .9;
      expect(!!offer).toBe(expected);
      const journal = structuredClone(state.quests);
      expect(offerChapterQuest(state,21,registry)).toBeUndefined();
      delete state.quests;
      questRandom(state.seed,21,'event','cartel',2).next();
      offerChapterQuest(state,21,registry);
      expect(state.quests).toEqual(journal);
      if (offer) seen.add(offer.character);
    }
    expect([...seen].sort()).toEqual(Object.keys(ordinaryCharacters).sort());
    expect(specialCharacters.every(id => !seen.has(id))).toBe(true);
    delete state.quests;
    expect(offerChapterQuest(state,1,registry)).toBeUndefined();
    const onlyLate = { hitman: registry.hitman };
    expect(offerChapterQuest(state,7,onlyLate)).toBeUndefined();
    state.quests = emptyQuestJournal();
    state.quests.excluded.push('hitman');
    expect(offerChapterQuest(state,8,onlyLate)).toBeUndefined();
    expect(offerChapterQuest(state,12,{ caravan: { ...registry.caravan!,eligible: () => false } })).toBeUndefined();
    expect(state.quests.opportunities).toEqual([]);
  });
  it('keeps empty registries and earlier Daily rules on their existing opening path', () => {
    for (const revision of [1,2,3,4] as const) {
      const s=questFixture('standard').state; s.rulesRevision=revision; s.roundCheckpoint!.board.rulesRevision=revision;
      const r=dispatch(s,{type:'NEXT_CHAPTER'},undefined,revision < 4 ? {questRegistry:fixtureRegistry('standard')} : {});
      expect(r.state.phase).toBe('round'); expect(r.state.quests).toBeUndefined();
      expect(r.events.findIndex(e=>e.type==='CHAPTER_STARTED')).toBeLessThan(r.events.findIndex(e=>e.type==='MAP_TRANSITION'));
    }
  });
  it('pins Chapter 8 outcomes across all four rarity tiers', () => {
    const registry = Object.fromEntries(Object.keys(ordinaryCharacters).map(id => [id, fixtureRegistry('standard').caravan]));
    for (const [seed, character, quantity] of [
      [2, 'caravan', 2], [3, 'cartel', 2], [4, 'hunter', 1], [5, 'hitman', 1],
      [8, 'broker', 2], [10, 'collector', 1], [14, 'gambler', 2], [23, 'pilgrim', 2],
    ] as const) {
      const q = offerChapterQuest(newRun('pool-golden-' + seed, undefined, {rulesRevision:10}).state, 8, registry);
      expect([q?.character, q?.terms.requirements[0].required]).toEqual([character, quantity]);
    }
  });
  it('rejects stale decisions, rejects mandatory decline, and consumes an optional decline once', () => {
    for (const f of ['standard','mandatory'] as const) {
      const s=start(f).state, id=currentQuest(s)!.id;
      expect(dispatch(s,{type:'ACCEPT_QUEST',questId:id+'old'}).error).toBeTruthy();
      const a: Action={type:'DECLINE_QUEST',questId:id};
      if (f==='mandatory') { expect(dispatch(s,a).error).toBeTruthy(); expect(decide(s,'ACCEPT_QUEST',f).state.phase).toBe('round'); continue; }
      const after=perform(s,a,f).state;
      expect(currentQuest(reload(after))).toBeUndefined(); expect(after.quests?.favor).toEqual({});
      expect(dispatch(after,a).error).toBeTruthy();
      expect(offerChapterQuest(after,2,fixtureRegistry(f))).toBeUndefined();
    }
  });
  it.each(['standard','highRisk','favored','favoredRisk','incomplete','failed','automatic'] as const)
    ('plays an entire seeded Chapter, settles %s once and preserves its quote', f => {
      const active=accepted(f).state;
      expect(currentQuest(reload(active))).toEqual(currentQuest(active));
      const last=advanceFixture(active,f,'settlement').at(-1)!.state;
      const quote=currentQuest(last)!;
      expect(last.chapterPlans[quote.chapter]?.kingdom).toBe(active.chapterPlans[quote.chapter]?.kingdom);
      const failed=f==='incomplete'||f==='failed';
      expect(quote.stage).toBe(f==='automatic' ? 'rewards':'settlement');
      expect(quote.settlementGold).toBe(failed?12:35);
      const baselineGold=last.gold;
      const after=f==='automatic' ? last : decide(reload(last),'SETTLE_QUEST',f).state;
      expect(after.gold-baselineGold).toBe(f==='automatic'?0:failed?12:35);
      expect(after.quests!.favor.caravan).toBe(failed?-1:f.startsWith('favored')?3:1);
      expect(dispatch(after,{type:'SETTLE_QUEST',questId:quote.id}).error).toBeTruthy();
      if (failed) expect(after.phase).toBe('shop');
      else {
        expect(after.specialOffer!.reward?.allowance).toBe(questAllowance(f==='highRisk'||f==='favoredRisk',f.startsWith('favored')?2:0));
        const visit=after.shop!.visitId;
        const end=perform(after,{type:'SKIP_SPECIAL_OFFER',scope:itemRewardScope(after.specialOffer!)},f).state;
        expect(end.shop!.visitId).toBe(visit); expect(currentQuest(end)).toBeUndefined();
        const item=grantItem(end,'timeMachine'); const rewound=perform(end,{type:'ACTIVATE_ITEM',itemId:item.id},f).state;
        expect(rewound.round).toBe(7); expect(rewound.quests).toEqual(end.quests); expect(rewound.gold).toBe(end.gold);
        expect(offerChapterQuest(rewound,2,fixtureRegistry(f))).toBeUndefined();
      }
    });
  it('records a High Risk Bust irreversibly, and refusal replaces the failure penalty', () => {
    const s=accepted('highRisk').state;
    new Resolver(s).retreat();
    expect(s.phase).toBe('shop');
    expect(currentQuest(reload(s))?.stage).toBe('failed');
    expect(s.quests?.favor.caravan ?? 0).toBe(0);
    const item=grantItem(s,'timeMachine');
    const back=perform(s,{type:'ACTIVATE_ITEM',itemId:item.id},'highRisk').state;
    expect(currentQuest(back)?.failure).toMatch(/Busted/);
    const last=advanceFixture(back,'highRisk','settlement').at(-1)!.state;
    const end=decide(last,'REFUSE_QUEST','highRisk').state;
    expect(end.quests?.favor.caravan).toBe(-3); expect(end.gold).toBe(last.gold); expect(end.specialOffer).toBeNull();
    expect(end.quests?.contracts.at(-1)?.stage).toBe('refused');
  });
  it('preserves an active High Risk contract through Escape Rope retreat', () => {
    const s = accepted('highRisk').state;
    const rope = grantItem(s, 'escapeRope');
    const after = perform(s, { type: 'ACTIVATE_ITEM', itemId: rope.id }, 'highRisk').state;
    expect(after.bust?.reason).toBe('retreat');
    expect(currentQuest(reload(after))?.stage).toBe('active');
    expect(after.lives).toBe(s.lives);
  });
  it('can continue a settlement into the ordinary Mini-Boss reward with a different selection scope', () => {
    const preset = 'standard';
    let state = accepted(preset).state;
    for (let i = 0; i < 100 && !(state.round === 9 && state.phase === 'roundSummary'); i++)
      state = perform(state, fixtureAction(state)!, preset).state;
    expect(state.roundSummary?.encounterType).toBe('boss');
    // Exercise the destination hook at the Mini-Boss boundary. Ordinary Quests use the final Shop.
    new Resolver(state, undefined, {questRegistry:fixtureRegistry(preset)}).beginQuestSettlement('postRound');
    const paid = decide(reload(state), 'SETTLE_QUEST', preset).state;
    const skip = {type:'SKIP_SPECIAL_OFFER', scope:itemRewardScope(paid.specialOffer!)} as const;
    const next = perform(reload(paid), skip, preset).state;
    expect(next.phase).toBe('specialOffer');
    expect(next.specialOffer?.reward?.source).toBe('specialOffer');
    expect(next.quests!.contracts[0].stage).toBe('completed');
    expect(dispatch(next, skip).error).toBeTruthy();
  });
  it('runs acceptance grants once and refreshes measured objectives after committed actions', () => {
    const offer = start('standard').state;
    const registry = fixtureRegistry('standard');
    registry.caravan!.accepted = (_state, quest) => { quest.data = { grants: Number(quest.data?.grants ?? 0) + 1 }; };
    registry.caravan!.measure = (state, quest) => ({ ...quest.progress, live: state.manualRerollsRemaining });
    const accept = { type: 'ACCEPT_QUEST', questId: currentQuest(offer)!.id } as const;
    const active = dispatch(offer, accept, undefined, { questRegistry: registry }).state;
    expect(currentQuest(active)?.progress.live).toBe(active.manualRerollsRemaining);
    expect(dispatch(reload(active), accept, undefined, { questRegistry: registry }).error).toBeTruthy();
    const next = dispatch(active, { type: 'MANUAL_REROLL', dieIds: [active.dice[0].id] }, undefined, { questRegistry: registry });
    expect(next.error).toBeFalsy();
    expect(currentQuest(next.state)?.progress.live).toBe(active.manualRerollsRemaining - 1);
    expect(currentQuest(next.state)?.data?.grants).toBe(1);
  });
  it('clamps both limits, preserves the settlement quote, and retains the payment history across a rewind', () => {
    const f = 'standard';
    const pending = advanceFixture(accepted(f).state, f, 'settlement').at(-1)!.state;
    const registry = fixtureRegistry(f);
    registry.caravan!.compensation = () => 999;
    for (const refuse of [false, true]) {
      const restored = reload(pending);
      restored.quests!.favor.caravan = refuse ? -2 : 3;
      const end = dispatch(restored, { type: refuse ? 'REFUSE_QUEST' : 'SETTLE_QUEST',
        questId: currentQuest(restored)!.id }, undefined, { questRegistry: registry }).state;
      expect(end.quests!.favor.caravan).toBe(refuse ? -3 : 3);
      expect(end.gold - restored.gold).toBe(refuse ? 0 : 35);
      if (refuse) continue;
      const shop = perform(end, {type:'SKIP_SPECIAL_OFFER', scope:itemRewardScope(end.specialOffer!)}, f).state;
      const machine = grantItem(shop, 'timeMachine');
      const back = perform(shop, {type:'ACTIVATE_ITEM', itemId:machine.id}, f).state;
      const history = classifyRunHistoryV2Timelines(back.historyV2).canonicalEvents();
      expect(history.filter(e => e.kind === 'quest_lifecycle' && e.stage === 'rewards')).toHaveLength(1);
      expect(history.filter(e => e.kind === 'shop_transaction' && e.transaction.type === 'gold_earned' && e.transaction.source === 'quest')).toHaveLength(1);
      expect(back.stats.goldBySource.quest).toBe(35);
    }
  });
  it('earns Favor on two completions and freezes only subsequent allowances', () => {
    let s=questFixture('standard').state;
    for(let i=0;i<3;i++){
      s=advanceFixture(s,'standard','chapter').at(-1)!.state;
      s=decide(s,'SHOW_QUEST_OFFER','standard').state;
      expect(currentQuest(s)?.allowance).toBe(i===2?2:1);
      s=decide(s,'ACCEPT_QUEST','standard').state;
      s=advanceFixture(s,'standard','settlement').at(-1)!.state;
      s=decide(s,'SETTLE_QUEST','standard').state;
      s=perform(s,{type:'SKIP_SPECIAL_OFFER',scope:itemRewardScope(s.specialOffer!)},'standard').state;
    }
    expect(s.quests?.favor.caravan).toBe(3); expect(s.quests?.favor.cartel).toBeUndefined();
    expect([-3,-2,-1,0,1,2,3].map(relationship)).toEqual(['distrusted','distrusted','neutral','neutral','neutral','favored','favored']);
    expect(newRun(s.seed).state.quests?.favor).toBeUndefined();
  });
  it('restores a partial reward through the cloud transport, including its action journal and stable settlement', async () => {
    const initial=questFixture('highRisk'), f='highRisk';
    let s=initial.state; const steps=[initial];
    function add(action: Action){ const r=perform(s,action,f);steps.push(r);s=r.state; }
    add({type:'NEXT_CHAPTER'}); const id=currentQuest(s)!.id;
    add({type:'SHOW_QUEST_OFFER',questId:id}); add({type:'ACCEPT_QUEST',questId:id});
    const chapter=advanceFixture(s,f,'settlement');steps.push(...chapter);s=chapter.at(-1)!.state;
    add({type:'SETTLE_QUEST',questId:id});
    add({type:'CHOOSE_SPECIAL_OFFER',offerId:s.specialOffer!.offers[0].id,scope:itemRewardScope(s.specialOffer!)});
    const a=new MemoryRunRepository(), b=new MemoryRunRepository();
    await a.commit('normal',steps.at(-1)!.session,steps.map(r=>r.ledgerChunk));
    const wire=await a.exportSnapshot('normal');
    await b.importSnapshot(JSON.parse(JSON.stringify(wire)),{replaceExisting:false});
    const restored=(await b.load('normal'))!.session.state;
    expect(restored.specialOffer).toEqual(s.specialOffer);expect(restored.quests).toEqual(s.quests);
    expect(restored.itemInventory).toEqual(s.itemInventory);
    let replay=questFixture(f).state;
    for(const action of s.actionJournal) replay=perform(replay,action,f).state;
    expect(replay.quests).toEqual(s.quests);expect(replay.specialOffer).toEqual(s.specialOffer);expect(replay.historyV2).toEqual(s.historyV2);
    expect(dispatch(restored,{type:'SETTLE_QUEST',questId:id}).error).toBeTruthy();
    const bad=structuredClone(restored);bad.specialOffer!.reward!.settlementId='old';expect(()=>normalizeGameState(bad)).toThrow(/Quest/);
  });
});

describe('presenter rotation', () => {
  it.each(['completed','declined','unsuccessful'] as const)('uses only the preceding Chapter after %s', stage => {
    const s = newRun('rotation',undefined,{rulesRevision:23}).state;
    const only = {caravan:fixtureRegistry('standard').caravan};
    const previous = offerChapterQuest(s,2,only)!;
    previous.stage = stage;
    const other = {...only, hunter:only.caravan};
    const clone = structuredClone(s);
    expect(selectChapterCharacter(clone,3,only)).toBe('caravan');
    const restricted = structuredClone(s);
    restricted.quests!.excluded.push('hunter');
    expect(selectChapterCharacter(restricted,3,other)).toBe('caravan');
    expect(selectChapterCharacter(structuredClone(s),3,other)).toBe('hunter');
    expect(selectChapterCharacter(structuredClone(s),4,only)).toBe('caravan');
    expect(selectChapterCharacter(s,3,other)).toBe('hunter');
    expect(selectChapterCharacter(s,3,other)).toBeUndefined();
  });

  it('preserves mandatory selections and never repeats with the full early roster', () => {
    for (const rulesRevision of [22,23] as const) {
      const counts:Record<string,number> = {};
      let diversity=0, repeats=0, early=0;
      const registry = liveQuestRegistry(rulesRevision);
      for (let i=0;i<100;i++) {
        const s = newRun('rotation-'+i,undefined,{rulesRevision}).state;
        const seen = new Set<string>();
        for (let chapter=2;chapter<=9;chapter++) {
          s.round=(chapter-1)*6+1;
          const old = structuredClone(s);
          old.rulesRevision = 22;
          const original = selectChapterCharacter(old,chapter,registry);
          const id = selectChapterCharacter(s,chapter,registry)!;
          expect(id==='hexer').toBe(original==='hexer');
          expect(id).toBeTruthy();
          counts[id]=(counts[id]??0)+1;
          if(id==='hexer') continue;
          seen.add(id);
          const prev = s.quests?.contracts.at(-1);
          if(prev?.chapter===chapter-1 && prev.character===id) {
            repeats++;
            if(chapter===3) early++;
          }
          createChapterQuest(s,chapter,id,registry).stage='declined';
        }
        diversity+=seen.size;
      }
      console.log('Rotation',rulesRevision,JSON.stringify({counts,diversity,repeats,early}));
      if(rulesRevision===23) expect(repeats).toBe(0);
      else expect(repeats).toBeGreaterThan(0);
    }
  },30000);
});
