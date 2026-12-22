import { createDieEffect, resetDieRoundState } from './specialDice';
import { rosterDice } from './inventory';
import { it, expect } from 'vitest';
import { questFixture, fixtureRegistry, lessonAction, type Fixture } from '../dev/characters/questFixtures';
import { currentQuest, questCommand } from './quests';
import { dispatch, normalizeGameState } from './engine';
import type { Action, GameState } from './types';
import { assistance, candidates, demonstrations, graduated, teacher } from './teaching';
import { advanceProgression, npcFavor, openingWorld } from './npcProgression';
import { generateCombat } from './combatProfiles';
import { FINAL_RIGHT_HAND_ORDER, rightHand } from './hands';
import { liveQuestRegistry } from './quests';
// Legacy isolated resolver checks. The development UI always uses the encounter journal.
function reviewAction(s:GameState,kind:'victory'|'defeat'|'free'){
 const l=currentQuest(s)?.lesson;
 if(!l||s.phase!=='round')throw Error('No active lesson');
 return execute(s,r=>{
  if(kind==='free'){
    const ids=legalHandCombinations(s,l.hand)[0];
    if(!ids||s.round%6===0)throw Error('No legal demonstration');
    r.play(l.hand,ids,'freePlay');
    r.evaluate();
  }else{
    if(s.round%6!==0||l.assistance!=='guaranteed')throw Error('No guaranteed ally');
    r.settleCompetitiveRound(kind,true);
  }
 },undefined,{questRegistry:{pilgrim:teacher}});
}

import { loadPersistedRun, savePersistedRun } from './persistence';
import { MemoryRunRepository } from './runRepository';
import { legalHandCombinations } from './selection';
import { grantItem } from './items';
import { newRun } from './engine';
import { execute } from './engine';

function step(s: GameState, action: Action, f: Fixture = 'lesson') {
  const r = dispatch(s, action, undefined, { questRegistry: fixtureRegistry(f) });
  if (r.error || r.state.phase === 'error')
    throw Error([s.round, s.phase, action.type, r.error ?? r.state.stats.resolutionError].join(' '));
  return normalizeGameState(r.state);
}
it.each(['lesson', 'lessonLate', 'lessonFail', 'lessonNext', 'lessonGraduate', 'lessonAbsent'] as const)(
  'journey %s',
  (f) => {
    let s = step(questFixture(f).state, { type: 'NEXT_CHAPTER' }, f);
    for (let i = 0; i < 90; i++) {
      const q = currentQuest(s);
      if (!q || q.lesson?.pending || s.round % 6 === 0) {
        if (f === 'lessonAbsent') {
          expect(q).toBeUndefined();
          expect(graduated(s)).toBe(false);
          return;
        }
        if (f === 'lessonFail') {
          expect(q?.lesson?.banked).toBe(0);
          return;
        }
        expect(q?.lesson?.pending).toBe(true);
        expect(assistance(s)).toMatchObject({ hearts: 2, percent: 100 });
        if (f === 'lessonLate') expect(s.round).toBe(11);
        if (f === 'lessonNext') expect(q?.lesson?.hand).not.toBe('pair');
        if (f === 'lessonGraduate') {
          expect(graduated(s)).toBe(true);
          expect(s.quests?.excluded).toContain('pilgrim');
          expect(npcFavor(s, 'Wanderer')).toBe(3);
          expect(candidates(s)).toEqual([]);
          s.npcProgression = advanceProgression(s.npcProgression, 71, s.quests?.favor);
          expect(graduated(s)).toBe(true);
          expect(assistance(s).percent).toBe(60);
        }
        return;
      }
      const a =
        q.stage === 'encounter'
          ? questCommand(q, 'SHOW_QUEST_OFFER')
          : q.stage === 'offer'
            ? questCommand(q, 'ACCEPT_QUEST')
            : lessonAction(s, f);
      if (!a) throw Error('missing ' + s.phase);
      s = step(s, a, f);
    }
    throw Error('budget');
  },
);

function start(f: Fixture = 'lesson', accept = true) {
  let s = step(questFixture(f).state, { type: 'NEXT_CHAPTER' }, f);
  const q = currentQuest(s)!;
  s = step(s, questCommand(q, 'SHOW_QUEST_OFFER'), f);
  return step(s, questCommand(q, accept ? 'ACCEPT_QUEST' : 'DECLINE_QUEST'), f);
}
function until(s: GameState, test: (s: GameState) => boolean, f: Fixture = 'lesson') {
  for (let i = 0; i < 90; i++) {
    if (test(s)) return s;
    const q = currentQuest(s);
    const a = q?.lesson?.pending ? questCommand(q, 'ACK_LESSON') : lessonAction(s, f);
    if (!a) throw Error('no action ' + s.phase);
    s = step(s, a, f);
  }
  throw Error('budget');
}
it('has a complete stable catalog and no live registration', () => {
  expect(Object.keys(demonstrations).sort()).toEqual([...FINAL_RIGHT_HAND_ORDER].sort());
  expect(liveQuestRegistry(17).pilgrim).toBeUndefined();
  expect(newRun('first').state.quests).toBeUndefined();
  for (const level of [1, 3, 5, 15, 30, 40, 50, 250]) {
    const g = generateCombat('Wanderer', level, 'seed');
    expect(g.hands).toEqual(['ones', 'twos', 'threes', 'fours', 'fives', 'sixes']);
    expect(g.ap).toBe(1);
    if (level === 1) expect(g.dice).toEqual([[['basic', 1]], [['basic', 1]]]);
  }
  const s = start();
  s.npcProgression.characters.Wanderer.quarters = 200;
  s.infernoRewards.unlockedHands = [...FINAL_RIGHT_HAND_ORDER];
  expect(candidates(s).every(rightHand)).toBe(true);
  expect(candidates(s)).not.toContain('sixKind');
  expect(generateCombat('Wanderer', 50, 'seed').dice).toHaveLength(6);
});
it('declines once and suppresses repeats', () => {
  const s = start('lesson', false);
  expect(npcFavor(s, 'Wanderer')).toBe(-1);
  expect(s.npcProgression.characters.Wanderer.rate).toBe(2);
  expect(currentQuest(s)).toBeUndefined();
  expect(dispatch(s, questCommand(s.quests!.contracts[0], 'DECLINE_QUEST')).error).toBeTruthy();
});
it('retains only cleared progress after retreat and waits for the post-round destination', () => {
  const f = 'lessonActive';
  const s = until(start(f), (s) => currentQuest(s)?.progress.pair === 4, f);
  expect(s.phase).toBe('round');
  expect(s.npcProgression.education).toBeUndefined();
  const lost = step(s, { type: 'ACTIVATE_ITEM', itemId: grantItem(s, 'escapeRope').id }, f);
  expect(currentQuest(lost)?.progress.pair).toBe(3);
  const learned = until(s, (s) => !!currentQuest(s)?.lesson?.pending, f);
  expect(learned.npcProgression.education?.pair?.baseline).toBe(5);
  expect(openingWorld(learned).npcProgression.education).toBeUndefined();
});
it('resolves a legal Free Play through the same scoring path', () => {
  const s = until(start(), (s) => legalHandCombinations(s, 'pair').length > 0);
  const r = reviewAction(s, 'free');
  expect(r.state.stats.resolutionError).toBeFalsy();
  expect(currentQuest(r.state)?.progress.pair).toBe(1);
  expect(
    r.state.historyV2.some(
      (e) => e.kind === 'hand_scored' && e.playSource === 'freePlay' && e.hand === 'pair',
    ),
  ).toBe(true);
});
it('restores the pending receipt locally and by portable transfer and keeps its baseline', async () => {
  const initial = questFixture('lesson');
  const chunks = [initial.ledgerChunk];
  let r = initial;
  for (let i = 0; i < 80; i++) {
    const s = r.state,
      q = currentQuest(s);
    if (q?.lesson?.pending) break;
    const a =
      q?.stage === 'encounter'
        ? questCommand(q, 'SHOW_QUEST_OFFER')
        : q?.stage === 'offer'
          ? questCommand(q, 'ACCEPT_QUEST')
          : lessonAction(s, 'lesson')!;
    r = dispatch(s, a, undefined, { questRegistry: { pilgrim: teacher } });
    chunks.push(r.ledgerChunk);
  }
  const repo = new MemoryRunRepository(),
    remote = new MemoryRunRepository();
  await repo.commit('normal', r.session, chunks);
  await remote.importSnapshot(JSON.parse(JSON.stringify(await repo.exportSnapshot('normal'))), {
    replaceExisting: false,
  });
  let data = '';
  const store = {
    getItem: () => data,
    setItem: (_: string, v: string) => {
      data = v;
    },
  };
  expect(savePersistedRun(store, r.state)).toBe(true);
  for (const s of [loadPersistedRun(store, r.state.seed)!, (await remote.load('normal'))!.session.state]) {
    expect(npcFavor(s, 'Wanderer')).toBe(1);
    expect(s.npcProgression.characters.Wanderer.rate).toBe(4);
    const ack = questCommand(currentQuest(s)!, 'ACK_LESSON');
    const after = step(s, ack);
    expect(dispatch(after, ack).error).toBeTruthy();
    expect(generateCombat('Wanderer', 1, 'x', s.npcProgression.education).training.pair).toBe(5);
    expect(generateCombat('Wanderer', 50, 'x', s.npcProgression.education).training.pair).toBeGreaterThan(5);
  }
});
it.each(['victory', 'defeat'] as const)('settles allied %s once', (outcome) => {
  const s = until(start(), (s) => s.round === 12 && s.phase === 'round');
  const r = reviewAction(s, outcome);
  expect(r.state.stats.resolutionError).toBeFalsy();
  expect(() => reviewAction(r.state, outcome)).toThrow();
  expect(r.state.npcProgression.education).toEqual(s.npcProgression.education);
  expect(r.state.lives).toBe(s.lives - (outcome === 'defeat' ? 2 : 0));
  if (outcome === 'defeat') {
    expect(assistance(r.state).percent).toBe(0);
    const retry = until(r.state, (t) => t.phase === 'round');
    expect(currentQuest(retry)?.stage).toBe('failed');
    expect(assistance(retry).hearts).toBe(1);
  }
  const pending = until(r.state, (t) => t.phase === 'quest');
  const end = step(pending, questCommand(currentQuest(pending)!, 'SETTLE_QUEST'));
  expect(!!end.specialOffer).toBe(outcome === 'victory');
  expect(npcFavor(end, 'Wanderer')).toBe(1);
});
it('no lesson, no reward or penalty', () => {
  const f = 'lessonFail';
  const s = until(start(f), (t) => t.phase === 'quest', f);
  const end = step(s, questCommand(currentQuest(s)!, 'SETTLE_QUEST'), f);
  expect(end.phase).toBe('shop');
  expect(npcFavor(end, 'Wanderer')).toBe(0);
  expect(end.npcProgression.characters.Wanderer.rate).toBe(3);
});

it('does not count retriggers or previews as demonstrations', () => {
  const s = until(start(), (s) => legalHandCombinations(s, 'pair').length > 0);
  const ids = legalHandCombinations(s, 'pair')[0];
  const d = s.diceInventory.instances[ids[0]];
  d.effects.push(createDieEffect(d.id, 'doubleTime', 2));
  s.dieRoundState = resetDieRoundState(rosterDice(s));
  expect(currentQuest(s)?.progress.pair).toBe(0);
  const result = step(s, { type: 'PLAY', hand: 'pair', dieIds: ids });
  const scored = result.historyV2.find((e) => e.kind === 'hand_scored');
  expect(scored?.kind === 'hand_scored' && scored.scoreOccurrences.length).toBeGreaterThan(2);
  expect(currentQuest(result)?.progress.pair).toBe(1);
});
it('never charges two Hearts on the solo retry or an ordinary attempt', () => {
  const trial = until(start(), (s) => s.round === 12 && s.phase === 'round');
  trial.lives = 2;
  const loss = reviewAction(trial, 'defeat').state;
  expect(loss.lives).toBe(0);
  expect(loss.phase).toBe('lost');
  expect(currentQuest(loss)?.lesson?.assistance).toBe('defeat');
});
it('keeps voluntary eligibility independent from the active lesson', () => {
  const s = start('lesson', false);
  for (const [i, n] of [0, 0, 0, 0, 10, 25, 40].entries()) {
    s.quests!.favor.pilgrim = i - 3;
    expect(assistance(s)).toEqual({ kind: 'voluntary', hearts: 1, percent: n });
  }
});
it('cannot learn from a discarded Bust attempt', () => {
  const s = until(start('lessonActive'), (s) => currentQuest(s)?.progress.pair === 4, 'lessonActive');
  const lost = execute(s, (r) => r.settleCompetitiveRound('defeat', true)).state;
  expect(lost.lives).toBe(s.lives - 1);
  expect(currentQuest(lost)?.progress.pair).toBe(3);
  expect(lost.npcProgression.education).toBeUndefined();
});

it('a temporary exclusion leaves another issuer available and cannot graduate the student', () => {
  const s = questFixture('lessonAbsent').state;
  const registry = { ...fixtureRegistry('lessonAbsent'), hunter: liveQuestRegistry(17).hunter };
  const r = dispatch(s, { type: 'NEXT_CHAPTER' }, undefined, { questRegistry: registry });
  expect(currentQuest(r.state)?.character).toBe('hunter');
  expect(graduated(r.state)).toBe(false);
  expect(r.state.quests?.excluded).not.toContain('pilgrim');
});
it('keeps the learned repertoire over a new Chapter and respects the six-Die threshold', () => {
  const s = until(start(), (s) => !!currentQuest(s)?.lesson?.pending);
  const p = advanceProgression(s.npcProgression, 60, s.quests?.favor);
  expect(p.opening.education).toEqual(s.npcProgression.education);
  expect(openingWorld({ npcProgression: p }).npcProgression.education).toEqual(p.education);
  const known = Object.fromEntries(
    FINAL_RIGHT_HAND_ORDER.map((h) => [h, { chapter: 60, baseline: 1, level: 50 }]),
  );
  const g = generateCombat('Wanderer', 50, 'graduate', known);
  expect(g.hands.filter(rightHand)).toEqual(FINAL_RIGHT_HAND_ORDER);
  expect(generateCombat('Hunter', 50, 'graduate', known)).toEqual(generateCombat('Hunter', 50, 'graduate'));
});
