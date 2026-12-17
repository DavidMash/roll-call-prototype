import { describe, expect, it } from 'vitest';
import { hexerChapterStart, type HexerChapterFixture } from '../dev/characters/hexerChapterFixtures';
import { availableShopStages, dispatch, normalizeGameState } from './engine';
import { Resolver } from './effects';
import { activateHexer, canInflictCurse, HEXER_CURSES, processHexerRound } from './hexer';
import { eligibleItemTypes, grantItem, itemSellValue, ITEMS, ITEM_TYPES } from './items';
import { currentQuest, emptyQuestJournal, liveQuestRegistry, questRandom, selectChapterCharacter } from './quests';
import { compactGameStateForPersistence } from './persistence';
import { effectOf, createDieEffect } from './specialDice';
import { renderRunSummaryV2 } from './runHistoryV2Export';
import type { Action, GameState } from './types';

function act(state: GameState, action: Action) {
  const result = dispatch(state, action);
  expect(result.error ?? result.state.stats.resolutionError).toBeFalsy();
  return result;
}
function begin(kind: HexerChapterFixture = 'hexerChapter') {
  return act(hexerChapterStart(kind).state, {type:'NEXT_CHAPTER'});
}
function enter(state: GameState) {
  return act(state,{type:'CONTINUE_HEXER_ENCOUNTER',encounterId:state.hexer.pendingEncounter!.id});
}
const restore = (state: GameState) => normalizeGameState(compactGameStateForPersistence(state));

describe('Chapter Hexer', () => {
  it('assigns individual rarity-weighted tickets including both Common characters', () => {
    const registry = liveQuestRegistry(11), s = hexerChapterStart('hexerChapter').state;
    const counts = {caravan:0,hunter:0,collector:0,hexer:0};
    for (let i=0;i<2000;i++) {
      s.seed='chapter-selection-'+i; s.quests=emptyQuestJournal();
      const chosen=selectChapterCharacter(s,2,registry);
      if (questRandom(s.seed,2,'opportunity').next() >= .4) { expect(chosen).toBeUndefined(); continue; }
      const ticket=questRandom(s.seed,2,'character').next()*147;
      const expected=ticket<50?'caravan':ticket<100?'hunter':ticket<132?'collector':'hexer';
      expect(chosen).toBe(expected);
      counts[expected]++;
    }
    expect(Object.values(counts).every(n=>n>0)).toBe(true);
  });
  it('shares one opportunity, irrespective of a Deal, and records a character without creating a contract', () => {
    const noDeal = begin(), afterDeal = begin('hexerAfterInferno');
    const s = noDeal.state;
    expect(afterDeal.state.hexer).toEqual(s.hexer);
    expect(s.hexer).toMatchObject({activated:false, cooldownRemaining:0, encounterCount:1, lastProcessedRoundKey:null});
    expect(s.quests).toEqual({...emptyQuestJournal(),opportunities:[2]});
    expect(currentQuest(s)).toBeUndefined();
    expect(noDeal.events.some(e=>e.type==='CHAPTER_STARTED')).toBe(true);
    expect(noDeal.events.some(e=>e.type==='MAP_TRANSITION')).toBe(false);
    expect(s.stats.hexerEvents).toHaveLength(1);
    expect(s.stats.hexerEvents[0]).toMatchObject({character:'hexer',chapter:2,round:7,encounterCount:1,previousLevel:0,resultingLevel:1});
    expect(s.stats.hexerEvents[0]).not.toHaveProperty('cooldownAfter');
    expect(renderRunSummaryV2(s)).not.toContain('Hexer final state:');
    expect(selectChapterCharacter(s,2,liveQuestRegistry(11))).toBeUndefined();
    expect(selectChapterCharacter(s,1,liveQuestRegistry(11))).toBeUndefined();
    expect(liveQuestRegistry(10).hexer).toBeUndefined();
    const throwing = { next() {throw new Error('unexpected scheduling draw');} };
    expect(activateHexer(s,throwing)).toBe(false);
    expect(processHexerRound(s,throwing,false).processed).toBe(false);
  });
  it.each(['hexerOpen','hexerChapter','hexerFull'] as const)('commits exactly once and checkpoints the correct stable Die for %s', kind => {
    const state = begin(kind).state, result = state.hexer.pendingEncounter!;
    expect(result.kind).toBe(kind==='hexerFull'?'affliction':'manifestation');
    expect(result.displacedDieId !== null).toBe(kind==='hexerChapter');
    if (result.displacedDieId !== null) expect(state.diceInventory.storage).toContain(result.displacedDieId);
    if (kind==='hexerFull') expect(effectOf(state.diceInventory.instances[result.dieId],'golden')).toBeDefined();
    const resumed = restore(state);
    expect(resumed.hexer).toEqual(state.hexer);
    expect(dispatch(resumed,{type:'CONTINUE_HEXER_ENCOUNTER',encounterId:'stale'}).error).toBeTruthy();
    const showing = act(resumed,{type:'START_HEXER_PRESENTATION',encounterId:result.id}).state;
    expect(dispatch(showing,{type:'START_HEXER_PRESENTATION',encounterId:result.id}).error).toBeTruthy();
    const round = enter(restore(showing));
    expect(round.events.some(e=>e.type==='CHAPTER_STARTED')).toBe(false);
    expect(round.events.filter(e=>e.type==='MAP_TRANSITION')).toHaveLength(1);
    expect(round.state.phase).toBe('round');
    expect(round.state.roundCheckpoint!.board.hexer).toEqual(round.state.hexer);
    expect(round.state.roundCheckpoint!.diceInventory.instances[result.dieId]).toEqual(state.diceInventory.instances[result.dieId]);
    expect(dispatch(round.state,{type:'CONTINUE_HEXER_ENCOUNTER',encounterId:result.id}).error).toBeTruthy();
    let recovery = round.state;
    if (kind === 'hexerOpen') {
      const rope = grantItem(recovery,'escapeRope');
      recovery = act(recovery,{type:'ACTIVATE_ITEM',itemId:rope.id}).state;
    } else {
      new Resolver(recovery).retreat(); // A dead board costs a Life and restores the Round checkpoint.
    }
    recovery.shop!.stage=availableShopStages(recovery).at(-1)!; recovery.shop!.exitUnlocked=true;
    const retry = act(recovery,{type:'RETRY_ROUND'}).state;
    expect(retry.hexer.encounterCount).toBe(1);
    expect(effectOf(retry.diceInventory.instances[result.dieId],result.curse)?.level).toBe(result.resultingLevel);
    retry.round = 9; new Resolver(retry).startRound(); new Resolver(retry).openShop();
    const machine = retry.itemInventory.slots.find(i=>i?.type==='timeMachine')!;
    const rewind = act(retry,{type:'ACTIVATE_ITEM',itemId:machine.id}).state;
    expect(rewind.round).toBe(7);
    expect(rewind.hexer).toEqual(retry.hexer);
    expect(rewind.quests?.opportunities).toEqual([2]);
    expect(effectOf(rewind.diceInventory.instances[result.dieId],result.curse)?.level).toBe(result.resultingLevel);
  });
  it.each([
    ['hexerJealous','jealous'],['hexerBrittle','brittle'],['hexerGreedy','greedy'],
    ['hexerHollow','hollow'],['hexerPandora','pandora'],['hexerDiminished','diminished'],
  ] as const)('commits the existing %s Die and advances exactly one bag entry', (fixture,curse) => {
    const s=begin(fixture).state;
    const e=s.hexer.pendingEncounter!;
    expect(e.curse).toBe(curse);
    expect(s.hexer.curseBag).toEqual(HEXER_CURSES.filter(c=>c!==curse));
    expect(effectOf(s.diceInventory.instances[e.dieId],curse)?.level).toBe(1);
    expect(begin(fixture).state.hexer).toEqual(s.hexer);
  });
  it('allows consecutive Chapters and refills the six-Curse bag without a boundary repeat', () => {
    const first = begin('hexerRepeat').state;
    expect(first.hexer.pendingEncounter?.curse).toBe('hollow');
    expect([...first.hexer.curseBag].sort()).toEqual([...HEXER_CURSES].sort());
    expect(first.hexer.curseBag[0]).not.toBe('hollow');
    const next = enter(first).state;
    next.round=13; new Resolver(next).startChapterRound();
    expect(next.phase).toBe('hexer');
    expect(next.quests?.opportunities).toEqual([2,3]);
    expect(next.hexer.encounterCount).toBe(2);
    expect(next.hexer.pendingEncounter?.curse).toBe(first.hexer.curseBag[0]);
    expect(restore(next).hexer.curseBag).toHaveLength(5);
  });
  it('skips an exhausted bag when no legal target exists', () => {
    const s = hexerChapterStart('hexerFull').state;
    for (const die of Object.values(s.diceInventory.instances)) die.effects.push(createDieEffect(die.id,'diminished',5));
    s.hexer.curseBag=['diminished'];
    expect(canInflictCurse(s)).toBe(false);
    expect(selectChapterCharacter(s,2,liveQuestRegistry(11))).not.toBe('hexer');
    expect(s.hexer.curseBag).toEqual(['diminished']);
  });
  it('retires only Hexer Lure from new draws and preserves held copies and historical prices', () => {
    const s = hexerChapterStart('hexerChapter').state;
    s.itemDiscovery={chapterOneCompleted:true,infernoEncountered:true,curseReceived:true};
    const all=eligibleItemTypes({...s,rulesRevision:14},true);
    expect(all.filter(t=>t!=='infernoLure')).toEqual(ITEM_TYPES);
    expect(all).toHaveLength(21);
    expect(all).toContain('infernoLure');
    expect(all).not.toContain('pelt');
    expect(eligibleItemTypes({...s,rulesRevision:10},true).filter(id=>!all.includes(id))).toEqual(['hexerLure']);
    expect(eligibleItemTypes(s)).not.toContain('hexerLure');
    const old = grantItem(s,'hexerLure');
    expect(restore(s).itemInventory.slots).toContainEqual(old);
    expect(itemSellValue(ITEMS.hexerLure)).toBe(10);
    expect(dispatch(s,{type:'ACTIVATE_ITEM',itemId:old.id}).error).toBeTruthy();
  });
});
