import { describe, expect, it } from 'vitest';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MantineProvider } from '@mantine/core';
import { DiceRow } from '../components/DiceRow';
import { participantFixture, participantLoadout } from '../dev/participantFixture';
import { cargoFixture } from '../dev/characters/cargoFixtures';
import { hunterScenario } from '../dev/characters/hunterFixtures';
import { collectorScenario } from '../dev/characters/collectorFixtures';
import { riveCuesForEvent } from '../RiveDice';
import { createInitialState, normalizeGameState } from './engine';
import { savePersistedRun } from './persistence';
import { grantItem } from './items';
import { activeFace } from './dice';
import { createOpeningThrowPresentation, isRoundOpeningRoll } from './openingThrow';
import { effectOf, runtimeFor, SPECIAL_DIE_TYPES } from './specialDice';
import { eventForDieSurface, type ParticipantScope } from './participantScope';
import type { ParticipantAction } from './participants';
import type { HandId } from './types';

const play = (hand: HandId = 'chance', ...dieIds: number[]): ParticipantAction =>
  ({type:'PLAY', hand, dieIds:dieIds.length ? dieIds : [0]});
const reroll: ParticipantAction = {type:'MANUAL_REROLL', dieIds:[0]};

describe('participant board resolution', () => {
  it('qualifies, previews and scores independently for equal physical IDs', () => {
    const loadout = participantLoadout([[]], [2]);
    const f = participantFixture(loadout, {...loadout, levels:{chance:1000}});
    for (const [actor, peer] of [['human','opponent'],['opponent','human']] as const) {
      const before = f.inspect(actor), other = f.inspect(peer), sequence = f.encounter.nextSequence;
      const scope = f.scope(actor);
      const preview = f.encounter.preview(scope,'chance',[{...scope,dieId:0}]);
      expect(f.inspect(actor)).toEqual(before);
      expect(f.inspect(peer)).toEqual(other);
      expect(f.encounter.nextSequence).toBe(sequence);
      f.encounter.select(scope,{hand:'chance',dieIds:[0]});
      expect(f.inspect(actor).selection.dieIds).toEqual([0]);
      const response = f.act(actor,play());
      expect(response.error).toBeUndefined();
      expect(response.events.length).toBeGreaterThan(0);
      for (const event of response.events) expect(event.participant).toMatchObject(scope);
      expect(f.inspect(actor).board).toMatchObject({score:preview.score, phase:'round', consumed:['chance'], lastRoundPayout:null});
      expect(f.inspect(peer)).toEqual(other);
    }
    expect(f.inspect('opponent').board.score).toBeGreaterThan(f.inspect('opponent').board.target);
    expect(f.encounter.journal.every(r=>r.history.every(e=>e.participant?.participantId===r.participantId))).toBe(true);
  });

  it('rejects foreign, stale, missing and invalid commands atomically', () => {
    const f=participantFixture(), human=f.scope('human'), opponent=f.scope('opponent');
    const snapshot=()=>[f.inspect('human'),f.inspect('opponent'),f.encounter.journal];
    const before=snapshot();
    const command={...human,expectedSequence:f.encounter.nextSequence,action:reroll};
    expect(f.encounter.validate(human,command)).toBeNull();
    expect(snapshot()).toEqual(before);
    for(const bad of [undefined,{...human,participantId:'unknown'},{...human,encounterId:'past'},opponent]) {
      expect(f.encounter.submit(bad as ParticipantScope,command).error).toBeTruthy();
    }
    expect(f.act('human',{type:'MANUAL_REROLL',dieIds:[212]}).error).toBeTruthy();
    expect(f.act('human',{type:'LEAVE_SHOP'} as unknown as ParticipantAction).error).toBeTruthy();
    expect(f.act('human',{...reroll, invalid:()=>0} as ParticipantAction).error).toBeTruthy();
    expect(()=>f.encounter.preview(human,'chance',[{...opponent,dieId:0}])).toThrow();
    expect(snapshot()).toEqual(before);
    expect(f.encounter.submit(human,command).error).toBeUndefined();
    const committed=snapshot();
    expect(f.encounter.submit(human,command).error).toMatch(/stale/i);
    expect(snapshot()).toEqual(committed);
  });

  it('isolates roll draws, counters, pending choices and available Rerolls', () => {
    const loadout=participantLoadout([[['heavyCargo',1],['clockwork',1]]]);
    const f=participantFixture(loadout,{...loadout,rerolls:9}), control=participantFixture(loadout,{...loadout,rerolls:9});
    const peer=f.inspect('opponent');
    expect(f.act('human',reroll).error).toBeUndefined();
    expect(f.inspect('opponent')).toEqual(peer);
    expect(f.inspect('human').board.manualRerollsRemaining).toBe(3);
    expect(f.inspect('opponent').board.manualRerollsRemaining).toBe(9);
    for(let i=0;i<3;i++) {
      expect(f.act('opponent',reroll).error).toBeUndefined();
      expect(control.act('opponent',reroll).error).toBeUndefined();
    }
    expect(f.inspect('opponent')).toEqual(control.inspect('opponent'));
  });

  it('credits Golden, debits Furnace and appreciates the owned Vintage and Black Market', () => {
    const rich=participantLoadout([[['furnace',1],['golden',1],['vintage',1],['blackMarket',2]]],[2]);
    const f=participantFixture(rich,{...rich,gold:0});
    expect(f.act('opponent',{type:'FEED_FURNACE',dieId:0,amount:1}).error).toMatch(/gold/i);
    expect(f.act('human',{type:'FEED_FURNACE',dieId:0,amount:4}).error).toBeUndefined();
    expect(f.inspect('human').board.gold).toBe(16);
    for (const actor of ['human','opponent'] as const) {
      const peer=actor==='human'?'opponent':'human', before=f.inspect(peer);
      expect(f.act(actor,play()).error).toBeUndefined();
      const {inventory,board}=f.inspect(actor);
      expect(board.gold).toBe(actor==='human'?17:1);
      expect(inventory.instances[0].blackMarketAppreciation).toBe(20);
      expect(effectOf(inventory.instances[0],'vintage')?.persistent.vintageAppreciation).toBe(1);
      expect(f.inspect(peer)).toEqual(before);
    }
  });

  it('keeps local Kingpin running PIPS and actual Rive cue targets distinct', () => {
    const a=participantLoadout([[['kingpin',1]],[['basic',1]]],[2,2]);
    const b=participantLoadout([[['basic',1]],[['kingpin',1]]],[2,2]);
    const f=participantFixture({...a,hands:['pair']},{...b,hands:['pair']});
    for(const [actor,expected,id] of [['human',6,0],['opponent',8,1]] as const) {
      const scope=f.scope(actor), peer=f.scope(actor==='human'?'opponent':'human');
      const preview=f.encounter.preview(scope,'pair',[0,1].map(dieId=>({...scope,dieId})));
      expect(preview.pips).toBe(expected);
      const result=f.act(actor,play('pair',0,1));
      expect(result.error).toBeUndefined();
      expect(f.inspect(actor).board.score).toBe(preview.score);
      const cues=(owner?: ParticipantScope)=>result.events.flatMap(e=>riveCuesForEvent(id,eventForDieSurface(e,owner)));
      expect(cues(scope)).toContain('triggerKingpin');
      expect(cues(peer)).toEqual([]);
      expect(cues()).toEqual([]);
    }
  });

  it('keeps chained Bootleg copies, activation counts and expiration local', () => {
    const a=participantLoadout([[['bootleg',2]],[['bootleg',1]],[['heavyCargo',1]]]);
    const b=participantLoadout([[['bootleg',1]],[['clockwork',1]]]);
    const f=participantFixture(a,b), other=f.inspect('opponent');
    expect(effectOf(f.inspect('human').inventory.instances[0],'heavyCargo')?.level).toBe(2);
    expect(effectOf(other.inventory.instances[0],'clockwork')?.level).toBe(1);
    expect(f.act('human',reroll).error).toBeUndefined();
    const human=f.inspect('human');
    expect(runtimeFor(human.inventory.instances[0],human.board.dieRoundState[0],'heavyCargo')?.invocationsRemaining).toBe(1);
    expect(f.inspect('opponent')).toEqual(other);
    f.encounter.close();
    for(const actor of ['human','opponent'] as const) expect(f.inspect(actor).inventory.instances[0].bootlegCopy).toBeUndefined();
    expect(f.act('human',reroll).error).toMatch(/closed/);
  });

  it('refreshes six available Hands repeatedly with exactly two owner-local Temper each time', () => {
    const hands: HandId[]=['ones','twos','threes','fours','fives','sixes'];
    const a=participantLoadout([[],[],[],[],[],[]],[1,2,3,4,5,6]);
    const f=participantFixture({...a,hands},{...a,temper:19});
    expect(f.act('opponent',play('chance',0,1,2,3,4,5)).error).toBeUndefined();
    const peer=f.inspect('opponent');
    expect(f.act('human',play()).error).toMatch(/unavailable/i);
    for(let cycle=1;cycle<=2;cycle++) {
      hands.forEach((hand,id)=>expect(f.act('human',play(hand,id)).error).toBeUndefined());
      expect(f.inspect('human').board).toMatchObject({consumed:[],temper:1+2*cycle,phase:'round'});
      expect(f.inspect('opponent')).toEqual(peer);
    }
  });

  it('protects human Cargo contracts and transformations from opponent Fragile breakage', () => {
    const a=participantLoadout([[['fragileCargo',20]]],[2]);
    const f=participantFixture({...a,quests:cargoFixture('cargoBreak').state.quests},a,'cargo',7);
    const before=f.inspect('human');
    expect(f.act('opponent',play('twos')).error).toBeUndefined();
    expect(effectOf(f.inspect('opponent').inventory.instances[0],'fragileCargo')).toBeUndefined();
    expect(f.inspect('human')).toEqual(before);
    expect(f.act('human',play('twos')).error).toBeUndefined();
    expect(f.inspect('human').quests?.contracts.at(-1)?.stage).toBe('failed');
  });

  it('keeps PREY, a pending Pelt decision and item instance IDs local', () => {
    const base=hunterScenario('huntFull').at(-1)!.state;
    const a=participantLoadout();
    const f=participantFixture({...a,hands:['chance'],quests:base.quests,prey:base.prey,items:base.itemInventory},a,'prey',7);
    const before=f.inspect('human');
    expect(f.act('opponent',reroll).error).toBeUndefined();
    expect(f.act('opponent',play()).error).toBeUndefined();
    expect(f.inspect('human')).toEqual(before);
    expect(f.act('human',play()).error).toBeUndefined();
    const quest=f.inspect('human').quests!.contracts.at(-1)!;
    expect(quest.hunt?.pendingRound).toBe(7);
    const resolve={type:'RESOLVE_PELT',questId:quest.id,round:7,decision:'sell'} as const;
    expect(f.act('opponent',resolve).error).toBeTruthy();
    expect(f.act('human',resolve).error).toBeUndefined();
    expect(f.inspect('human').quests!.contracts.at(-1)!.hunt?.pendingRound).toBeUndefined();
  });

  it('isolates identical held Item IDs and excludes human Flames from the opponent', () => {
    const state=createInitialState('items'), item=grantItem(state,'playbook');
    state.flameSlots[0]={type:'hotStreak',stage:'ember',investedGold:0,instanceId:1};
    const a={...participantLoadout(),items:state.itemInventory,flames:state.flameSlots};
    const f=participantFixture(a,a);
    const other=f.inspect('opponent');
    expect(f.act('human',{type:'ACTIVATE_ITEM',itemId:item.id}).error).toBeUndefined();
    expect(f.inspect('human').board.itemInventory).not.toEqual(other.board.itemInventory);
    expect(f.inspect('opponent')).toEqual(other);
    expect(f.inspect('human').board.hotStreakGoal).toBe('pair');
    expect(f.inspect('opponent').board.flameSlots.every(x=>x===null)).toBe(true);
    expect(f.inspect('opponent').board.hotStreakGoal).toBeNull();
  });

  it('keeps opening gates separate even when both opening events have the same local ID', () => {
    const f=participantFixture();
    const keys=f.encounter.journal.map(r=>{
      const event=r.events.find(isRoundOpeningRoll)!;
      expect(eventForDieSurface(event,f.scope(r.participantId))).toBe(event);
      const presentation=createOpeningThrowPresentation('same-run',{round:1,roundAttemptNumber:1,historyV2TimelineId:0},event);
      expect(presentation.participant?.participantId).toBe(r.participantId);
      return presentation.key;
    });
    expect(new Set(keys).size).toBe(2);
  });

  it.each(['pips','numerals'] as const)('renders the scoring cue on only the owning physical Die in %s', display => {
    const f=participantFixture(), beat=f.act('human',play()).events.find(e=>e.type==='DIE_PIPS_RESOLVED')!;
    for (const actor of ['human','opponent'] as const) {
      const tray=createElement(DiceRow,{participant:f.scope(actor),dice:f.inspect(actor).board.dice,
        display,event:beat,disabled:false,onClick:()=>{},onDetails:()=>{}});
      const html=renderToStaticMarkup(createElement(MantineProvider,{children:tray}));
      expect(html).toContain('data-die-id="0"');
      expect(html.includes('class="resolution-pop die-pips-pop"')).toBe(actor==='human');
      expect(html.includes('data-resolving="true"')).toBe(actor==='human');
    }
  });

  it('leaves Collector ownership and progress unchanged when the opponent owns requested specimens', () => {
    const base=collectorScenario('collectorShop').at(-1)!.state;
    const type=base.quests!.contracts.at(-1)!.collection!.type;
    const a=participantLoadout(), b=participantLoadout([[[type,1]],[[type,1]]]);
    const f=participantFixture({...a,quests:base.quests},b,'specimens',base.round);
    const human=f.inspect('human');
    expect(f.act('opponent',play('chance',0,1)).error).toBeUndefined();
    expect(f.inspect('human')).toEqual(human);
    expect(f.inspect('opponent').quests).toBeUndefined();
  });

  it('keeps isolated workspaces out of ordinary run persistence', () => {
    const state=createInitialState('diagnostic');
    state.participant={encounterId:'diagnostic',participantId:'opponent',availableHands:['chance']};
    let writes=0;
    expect(savePersistedRun({getItem:()=>null,setItem:()=>{writes++;}},state)).toBe(false);
    expect(writes).toBe(0);
    expect(()=>normalizeGameState(state)).toThrow(/ordinary run/);
  });

  it('reproduces both boards and their receipts from the ordered commands', () => {
    const a=participantLoadout([[['freePlay',1]],[['clockwork',1]]]);
    const f=participantFixture(a,a), replay=participantFixture(a,a);
    expect(f.act('opponent',reroll).error).toBeUndefined();
    expect(f.act('human',play('chance',0,1)).error).toBeUndefined();
    expect(f.act('opponent',play('chance',0,1)).error).toBeUndefined();
    for (const receipt of f.encounter.journal) {
      if (!receipt.action) continue;
      const scope=replay.scope(receipt.participantId);
      const result=replay.encounter.submit(scope,{...scope,expectedSequence:receipt.sequence,action:receipt.action});
      expect(result.error).toBeUndefined();
    }
    expect(replay.encounter.journal).toEqual(f.encounter.journal);
    for(const actor of ['human','opponent'] as const) expect(replay.inspect(actor)).toEqual(f.inspect(actor));
  });

  it('allows a one-Hand cycle to repeat without ordinary settlement or autonomous manual plays', () => {
    const a=participantLoadout([[['jackpot',1]]],[6]);
    const f=participantFixture({...a,hands:['sixes'],levels:{sixes:1000}},a);
    const peer=f.inspect('opponent');
    for(let cycle=1;cycle<=3;cycle++) {
      expect(f.act('human',play('sixes')).error).toBeUndefined();
      expect(f.inspect('human').board).toMatchObject({roundPlayCount:cycle, gold:a.gold, temper:a.temper+2*cycle,
        phase:'round', consumed:[], lastRoundPayout:null, shop:null});
    }
    expect(f.inspect('opponent')).toEqual(peer);
  });

  it('keeps Magnetic targeting and Conjoined/Hitchhiker contributions on the same roster', () => {
    const loadout=participantLoadout([[['magnetic',1]],[['conjoined',1]],[['hitchhiker',1]]]);
    loadout.hands=['pair','chance'];
    const f=participantFixture(loadout,loadout), peer=f.inspect('opponent');
    const anchor=activeFace(f.inspect('human').inventory.instances[0]).rank;
    expect(f.act('human',{type:'MANUAL_REROLL',dieIds:[1]}).error).toBeUndefined();
    expect(activeFace(f.inspect('human').inventory.instances[1]).rank).toBe(anchor);
    expect(f.act('human',play('pair',1)).error).toBeUndefined();
    const scored=f.encounter.journal.at(-1)!.history.find(e=>e.kind==='hand_scored')!;
    expect(scored.scoreOccurrences.map(o=>o.cause)).toEqual(expect.arrayContaining(['conjoined','hitchhiker']));
    expect(scored.scoringDice.map(d=>d.dieId)).toEqual([1,2]);
    expect(f.inspect('opponent')).toEqual(peer);
  });

  it('restores only the actor’s spent Clockwork and resolves its genuine Free Play on a reroll', () => {
    const state=createInitialState('rewind'), item=grantItem(state,'rewinder');
    const a=participantLoadout([[['clockwork',1],['freePlay',1],['liveCargo',1]]]);
    const f=participantFixture({...a,items:state.itemInventory},{...a,items:state.itemInventory});
    const before=f.inspect('opponent');
    expect(f.act('human',reroll).error).toBeUndefined();
    expect(f.encounter.journal.at(-1)!.history.some(e=>e.kind==='hand_scored' && e.playSource==='freePlay')).toBe(true);
    expect(f.inspect('human').board.consumed).toEqual([]);
    expect(f.act('human',{type:'ACTIVATE_ITEM',itemId:item.id}).error).toBeUndefined();
    const restored=f.inspect('human');
    expect(runtimeFor(restored.inventory.instances[0],restored.board.dieRoundState[0],'clockwork')?.clockworkRolls).toBe(0);
    expect(f.inspect('opponent')).toEqual(before);
  });

  it('respects Sustainable and Refreshment without crediting premature scorecard Temper', () => {
    const state=createInitialState('refresh'), item=grantItem(state,'refreshment');
    const a=participantLoadout([[['sustainable',1]]],[2]);
    const f=participantFixture({...a,hands:['twos','chance'],items:state.itemInventory},a);
    const peer=f.inspect('opponent');
    expect(f.act('human',play('twos')).error).toBeUndefined();
    expect(f.inspect('human').board.consumed).toEqual([]);
    expect(f.act('human',play('twos')).error).toBeUndefined();
    expect(f.inspect('human').board.consumed).toEqual(['twos']);
    expect(f.act('human',{type:'ACTIVATE_ITEM',itemId:item.id}).error).toBeUndefined();
    expect(f.inspect('human').board).toMatchObject({consumed:[],temper:a.temper});
    expect(f.inspect('opponent')).toEqual(peer);
  });

  it.each(SPECIAL_DIE_TYPES)('opens and resolves %s without modifying the peer board or effects', type => {
    const a=participantLoadout([[[type,1]],[]]);
    const f=participantFixture(a,a), before=f.inspect('human');
    const r=f.act('opponent',play('chance',0,1));
    expect(r.error).toBeUndefined();
    expect(f.inspect('human')).toEqual(before);
    expect(r.events.every(e=>e.participant?.participantId==='opponent')).toBe(true);
  });
});
