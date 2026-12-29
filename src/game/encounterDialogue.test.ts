import { describe, expect, it } from 'vitest';
import { newRun } from './engine';
import { createChapterQuest, emptyQuestJournal, liveQuestRegistry } from './quests';
import { chapterHexerRemark, hexerRemarks, merchantGreeting, merchantGreetings, observationDue, questGreetings } from './encounterDialogue';
import { chapterGreeting } from './infernoDialogue';
import { ensureChapterPlan } from './chapters';
import { characters } from './characters';
import { liveMerchantFixture } from '../dev/merchant/liveFixture';
import { savePersistedRun, loadPersistedRun } from './persistence';
import { hunterReward } from './hunter';

function contextualRun(speaker: string, chapter: number, due = true) {
  let n = 0;
  while (observationDue(String(n), speaker, chapter) !== due) n++;
  const state = newRun(String(n), undefined, { rulesRevision: 23 }).state;
  state.quests = emptyQuestJournal();
  return state;
}
const registry = liveQuestRegistry(15);
describe('character dialogue', () => {
  it.each(['caravan', 'collector', 'hunter'] as const)('keeps the first %s request and rotates returning greetings', id => {
    const state = contextualRun(id, 5, false);
    const first = createChapterQuest(state, 2, id, registry);
    const next = createChapterQuest(state, 3, id, registry);
    expect(first.terms.dialogue?.[0]).toBeTruthy();
    expect(next.terms.dialogue![0]).toBe(questGreetings[id].returning[0]);
    state.quests!.favor[id] = 2;
    const favored = createChapterQuest(state, 5, id, registry);
    expect(favored.terms.dialogue![0]).toBe(questGreetings[id].favored);
    const another = createChapterQuest(state, 6, id, registry);
    expect(another.terms.dialogue![0]).not.toBe(favored.terms.dialogue![0]);
    if (favored.collection) {
      const {label, required} = favored.terms.requirements[0];
      expect(favored.terms.objective).toContain(required + ' ' + label + (required === 1 ? ' Die' : ' Dice'));
      expect(favored.terms.dialogue!.slice(1).join(' ')).toContain(label);
    }
  });
  it('uses the current kingdom only on occasional returning meetings', () => {
    const s = contextualRun('caravan', 8);
    ensureChapterPlan(s, 8).kingdom = 'draconian';
    createChapterQuest(s, 2, 'caravan', registry);
    expect(createChapterQuest(s, 8, 'caravan', registry).terms.dialogue![0]).toBe(questGreetings.caravan.kingdom);
    const late = contextualRun('hunter', 8);
    createChapterQuest(late, 2, 'hunter', registry);
    expect(createChapterQuest(late, 8, 'hunter', registry).terms.dialogue![0]).toBe(questGreetings.hunter.late);
  });
  it('keeps Hexer observations grounded in completed visits and accepted Deals', () => {
    const s = contextualRun('hexer', 5);
    expect(chapterHexerRemark(s, 5, 1)).toBeUndefined();
    expect(chapterHexerRemark(s, 5, 2)).toBe(hexerRemarks.returning);
    s.chapterLifecycle[1] = {specialOfferConsumed: false, infernoCompleted: true};
    expect(chapterHexerRemark(s, 5, 2)).toBe(hexerRemarks.inferno);
    s.engulfmentLevel = 2;
    expect(chapterHexerRemark(s, 5, 2)).toBe(hexerRemarks.promises);
  });
  it('requires an actual successful Pelt delivery for praise', () => {
    const s = contextualRun('inferno', 3);
    const q = createChapterQuest(s, 3, 'hunter', registry);
    q.settlement = {id:q.id + '/settled', outcome:'completed', gold:0};
    for (const n of [0, 1, 2, 6]) {
      q.hunt!.delivered = n;
      expect(chapterGreeting(s, 3) === 'hunt').toBe(hunterReward(n, false).selections > 0);
    }
  });
  it('uses the settled Caravan decision for the Inferno observation', () => {
    const s = contextualRun('inferno', 3);
    const q = createChapterQuest(s, 3, 'caravan', registry);
    for (const [outcome, line] of [['unsuccessful','familiar'], ['completed','delivery'], ['refused','keptCargo']] as const) {
      q.settlement = {id:q.id + '/settled', outcome, gold:0};
      expect(chapterGreeting(s, 3)).toBe(line);
    }
    expect(chapterGreeting(s, 1)).toBe('first');
  });
  it('comments on repeated Deal refusals only with two recorded decisions', () => {
    const state = contextualRun('inferno', 5);
    for (const chapter of [2, 3]) {
      expect(chapterGreeting(state, 5)).not.toBe('declines');
      state.historyV2.push({kind:'chapter_inferno', step:'declined', chapter,
        seq:state.nextHistorySeq++, round:chapter * 6, actionId:state.nextActionId, timelineId:1, attempt:1});
    }
    expect(chapterGreeting(state, 5)).toBe('declines');
  });
  it('restores the Merchant greeting and consumes no gameplay state', () => {
    const s = liveMerchantFixture(3, 'friendly');
    const snapshot = structuredClone(s);
    const greeting = merchantGreeting(s);
    expect(greeting.at(-1)).toBe(merchantGreetings.free[1]);
    expect(s).toEqual(snapshot);
    let raw = '';
    const store = {getItem: () => raw, setItem: (_: string, value: string) => {raw = value;}};
    expect(savePersistedRun(store,s)).toBe(true);
    expect(merchantGreeting(loadPersistedRun(store,s.seed)!)).toEqual(greeting);
  });
  it('keeps the Wanderer gallery identity and the internal character key', () => {
    expect(characters.pilgrim[0]).toBe('The Wanderer');
    expect(characters.pilgrim[3].join(' ')).not.toMatch(/companion|friend/i);
    expect(registry.pilgrim).toBeUndefined();
  });
});
