import { test, expect } from 'vitest';
import { guardCamp, taughtCamp } from '../dev/guardianFixture';
import { guardianLaunch, kingProfile } from '../dev/king';
import { KINGDOM_IDS, guardian, kingdomForChapter } from './kingdoms';
import {
  openEncounter,
  openBattle,
  acceptedBattleCommand,
  restoreBattle,
  acknowledgeBattle,
} from './battlePersistence';
import { TeamBattle } from './teamBattle';
import { battlePlays } from './battleAvailability';
import { resumeLesson, saveLessonMove } from '../dev/alliedTrial';
import { activeFace, scoringPips } from './dice';
import { placeFlameInstance } from './flames';
import { rosterDice } from './inventory';
import { planNpc } from './npcController';
import { observeBattle } from './npcObservation';
import { dispatch, newRun, normalizeGameState } from './engine';
import { fixtureAction } from '../dev/characters/questFixtures';
import { cloneGameState } from './ledger';
import { unlockFixtureShop } from '../dev/kingdoms/fixtures';
import { grantItem } from './items';
import { dailyChallengeAt, replayDailyActions, type DailySetupFactory } from '../../server/dailyRunVerifier';
import { snapshotRuleset } from './rulesRevision';
import { activeEncounterDice } from './bosses';
import type { BattleAction } from './battle';
import type { GameState } from './types';
import { currentQuest, questCommand } from './quests';
import { HANDS } from './hands';
import { createDieEffect } from './specialDice';

for (const id of KINGDOM_IDS) {
  test(id + ' affects only the player, restores and respects Silence', () => {
    const s = guardCamp(id, 0, 'Wanderer');
    const quiet = cloneGameState(s);
    const b = openEncounter(s, guardianLaunch(s)).battle;
    if (!(b instanceof TeamBattle)) throw Error('No volunteer');
    const h = () => b.inspect('human').board;
    expect(b.active).toBe('human');
    expect(h().boss?.type).toBe(guardian(id).mechanic);
    expect(b.inspect('opponent').board.boss).toBeFalsy();
    expect(b.inspect('ally').board.boss).toBeFalsy();
    expect(b.zone).toBe(b.configuration.referenceGoal);
    let state = s;
    if (id === 'draconian') {
      b.human(b.ticket(), { type: 'UNLOCK_WARDEN_DIE', dieId: 1 });
      expect(b.ap('human').remaining).toBe(1);
      state = saveLessonMove(s, b).state;
      expect(resumeLesson(state).inspect('human').board.boss).toMatchObject({ activeDieIds: [1] });
    }
    const plays = battlePlays(h());
    const p = plays.find((p) => p.hand === 'chance') ?? plays[0];
    const preview = b.preview('human', p);
    const before = h();
    b.human(b.ticket(), p);
    expect(h().score).toBe(preview.score);
    if (id === 'draconian') expect(h().boss).toMatchObject({ activeDieIds: [1, 0] });
    if (id === 'feudal') {
      expect(preview.tribute).toBeGreaterThan(0n);
      expect(b.inspect('opponent').board.score).toBe(preview.tribute);
      expect(preview.movement).toBe(h().score - preview.tribute);
    }
    if (id === 'corrupted' || id === 'militant') {
      const d = before.dice.find((d) => p.dieIds.includes(d.id) && activeFace(d).rank !== 1)!;
      const face = h().dice.find((f) => f.id === d.id)!.faces[d.value - 1];
      if (id === 'corrupted') expect(face.bossMutation).toMatchObject({ blight: true });
      else expect(face.rank).toBe(1);
    }
    if (id === 'hypnotized') expect(before.boss).toMatchObject({ returned: false });
    const saved = saveLessonMove(state, b).state;
    const restored = resumeLesson(saved);
    expect(restored.inspect('human').board).toEqual(h());
    const trial = h().boss;
    expect(b.active).toBe('ally');
    b.step();
    expect(h().boss).toEqual(trial);
    quiet.specialOfferEffects.silence = true;
    const silent = openEncounter(quiet, guardianLaunch(quiet)).battle;
    expect(silent.inspect('human').board.bossSilenced).toBe(true);
  });
}
test('Chapter budgets', () => {
  for (const [ch, count, rolls, tier] of [
    [1, 4, 3, 1],
    [2, 5, 3, 2],
    [3, 5, 4, 2],
    [5, 5, 5, 2],
    [10, 6, 5, 3],
    [20, 7, 6, 3],
  ]) {
    const k = kingProfile('a', ch);
    expect(k.controller.tier).toBe(tier);
    expect(Object.keys(k.opponent.inventory.instances)).toHaveLength(count);
    expect(k.opponent.rerolls).toBe(rolls);
    expect(k.ap).toBe(1);
  }
});

function camp(s: GameState) {
  for (let n = 0; n < 125; n++) {
    const a = fixtureAction(s);
    if (s.round === 5 && a?.type === 'NEXT_ROUND') return s;
    if (!a) break;
    const r = dispatch(s, a);
    if (r.error) break;
    s = r.state;
  }
  throw Error('No Camp ' + s.seed + ' ' + s.phase);
}
function journey(s: GameState, size?: number, planningMs?: number[]) {
  const launch = guardianLaunch(s);
  if (size) {
    const k = kingProfile(s.seed, 1, size);
    launch.offer.opponent = k.opponent;
    launch.controller = k.controller;
  }
  const b = openEncounter(s, launch).battle;
  let opening = false;
  for (let i = 0; i < 55 && !b.result; i++) {
    if (b.active === 'human') {
      const h = b.inspect('human').board;
      let a: BattleAction;
      if (b.status('human').dungeon) a = { type: 'UNLOCK_WARDEN_DIE', dieId: 0 };
      else if (b.status('human').stage === 'recovery') a = { type: 'DECLINE_RECOVERY' };
      else {
        const options = battlePlays(h).map((p) => ({
          p,
          v: (b instanceof TeamBattle ? b.preview('human', p) : b.preview('human', p.hand, p.dieIds))
            .movement,
        }));
        options.sort((a, b) => Number(b.v - a.v));
        a = options[0]?.p ?? { type: 'MANUAL_REROLL', dieIds: [activeEncounterDice(h)[0].id] };
      }
      if (b instanceof TeamBattle) b.human(b.ticket(), a);
      else expect(b.submit(b.command(a)).error).toBeFalsy();
    } else if (b instanceof TeamBattle) b.step();
    else {
      const started = performance.now();
      const decision = planNpc(observeBattle(b), launch.controller);
      planningMs?.push(performance.now() - started);
      expect(b.submit(b.command(decision.action)).error).toBeFalsy();
    }
    if (b.turn <= 2 && b.lastStand) opening = true;
    acceptedBattleCommand(s, b, b.lastCommand!);
  }
  if (!b.result) throw Error('Diagnostic budget reached ' + s.seed);
  const r = b.result;
  acknowledgeBattle(s, s.battleJournal!.awaiting!);
  return [
    s.seed,
    r.outcome,
    r.reason,
    r.turn,
    Number(r.humanScore),
    Number(r.opponentScore),
    Number(r.allyScore ?? 0n),
    opening,
  ];
}
test.each([19,20,21,22,23] as const)('authoritative local Daily replay of a natural Chapter through settlement v%i', (rulesRevision) => {
  const seed = 'clock-22';
  const start = newRun(seed, undefined, { rulesRevision });
  const setup: DailySetupFactory = () => ({ ...start, state: cloneGameState(start.state) });
  const challenge = { ...dailyChallengeAt(Date.now(), snapshotRuleset(rulesRevision)), seed };
  const s = camp(setup(challenge).state);
  setup.encounter = (_, run) =>
    run.round === 5 && fixtureAction(run)?.type === 'NEXT_ROUND' ? guardianLaunch(run) : undefined;
  const result = journey(s);
  expect(result.slice(1, 6)).toEqual(['victory', 'exhaustion', 20, 149, 123]);
  const restored = replayDailyActions(challenge, JSON.parse(JSON.stringify(s.actionJournal)), setup).state;
  const standard = replayDailyActions(challenge, JSON.parse(JSON.stringify(s.actionJournal)));
  expect(standard.state.battleJournal).toEqual({
    ...s.battleJournal, receipts: s.battleJournal!.receipts.map(r => ({ ...r, runId:standard.chunks[0].runId })),
  });
  expect(restored.battleJournal).toEqual(s.battleJournal);
  expect(restored.lives).toBe(s.lives);
});
test.each([19, 20, 21, 22, 23] as const)('Time Machine recreates the Guardian opportunity and initial boards v%i', (rulesRevision) => {
  const s = camp(newRun('clock-22', undefined, { rulesRevision }).state);

  const launch = guardianLaunch(s);
  const b = openBattle(s, launch).battle;
  const opportunity = s.battleJournal!.pending!.opportunity;

  const before = restoreBattle(s);
  expect(before.inspect('human')).toEqual(b.inspect('human'));
  const other = camp(newRun('clock-22', undefined, { rulesRevision }).state);
  const device = grantItem(other, 'timeMachine');
  const escape = grantItem(other, 'escapeRope');
  const fight = openBattle(other, guardianLaunch(other)).battle;
  const cmd = fight.command({ type: 'ACTIVATE_ITEM', itemId: escape.id });
  expect(fight.submit(cmd).error).toBeFalsy();
  acceptedBattleCommand(other, fight, cmd);
  acknowledgeBattle(other, other.battleJournal!.awaiting!);
  const travel = dispatch(other, { type: 'ACTIVATE_ITEM', itemId: device.id });
  expect(travel.error).toBeFalsy();
  const again = camp(travel.state);
  expect(guardianLaunch(again)).toEqual(launch);
  const repeat = openBattle(again, guardianLaunch(again)).battle;
  expect(again.battleJournal!.pending!.opportunity).toBe(opportunity);
  expect(repeat.endZone).toBe(b.endZone);
  expect(before.endZone).toBe(b.endZone);
  expect(repeat.inspect('human').board.boss).toEqual(b.inspect('human').board.boss);
  expect(repeat.inspect('opponent').board.dice).toEqual(b.inspect('opponent').board.dice);
});
test('tribute debits gross Score once and reverses failed All In', () => {
  const s = guardCamp('feudal');
  for (const d of rosterDice(s)) for (const face of d.faces) face.rank = 6;
  s.flameSlots[0] = { instanceId: 1, type: 'allIn', investedGold: 10, stage: 'ember' };
  unlockFixtureShop(s);
  const b = openBattle(s, guardianLaunch(s)).battle;
  expect(b.submit(b.command({ type: 'TOGGLE_ALL_IN' })).error).toBeFalsy();
  const p = battlePlays(b.inspect('human').board).find((p) => p.hand === 'chance')!;
  const v = b.preview('human', p.hand, p.dieIds);
  expect(v.tribute).toBeGreaterThan(0n);
  expect(v.movement).toBe(0n);
  expect(b.submit(b.command(p)).error).toBeFalsy();
  expect(b.inspect('human').board.score).toBe(0n);
  expect(b.inspect('opponent').board.score).toBe(0n);
});
test.skipIf(!process.env.GUARDIAN_STUDY)(
  'bounded campaign sample',
  () => {
    for (const id of KINGDOM_IDS) {
      let used = 0;
      for (let i = 0; i < 90 && used < 4 && guardian(id).chapter === 1; i++) {
        const seed = 'castle-' + i;
        if (kingdomForChapter(seed, 1) !== id) continue;
        let run: GameState;
        try {
          run = camp(newRun(seed, undefined, { rulesRevision: 19 }).state);
        } catch {
          continue;
        }
        used++;
        for (const size of [2, 3, 4, 5])
          console.log('MATCH ' + JSON.stringify([id, size, ...journey(cloneGameState(run), size)]));
      }
      const aided = guardCamp(id, 0, 'Wanderer'),
        solo = cloneGameState(aided);
      solo.quests!.favor.pilgrim = 0;
      for (const s of [solo, aided]) console.log('PAIR ' + JSON.stringify([id, ...journey(s)]));
    }
  },
  90000,
);

// Exercise the current campaign without the profile overrides in the comparison above.
test.skipIf(!process.env.GUARDIAN_STUDY)('first Chapter outcomes and natural openings', () => {
  const planningMs: number[] = [];
  for (const seed of ['clock-22', 'castle-3', 'castle-44', 'castle-87', ...Array.from({length: 12}, (_, i) => 'castle-' + (i+4))]) {
    let s = newRun(seed, undefined, { rulesRevision: 21 }).state;
    const kingdom = kingdomForChapter(seed, 1);
    const phases = new Set<string>();
    const results = [];
    for (let n = 0; n < 180 && s.round < 7 && s.phase !== 'lost'; n++) {
      s = normalizeGameState(s);
      phases.add(s.phase);
      let a = fixtureAction(s);
      if (a?.type === 'MANUAL_REROLL' && s.treasury?.id === 'vault' && !s.manualRerollsRemaining)
        a = { type:'BUY_VAULT_REROLL', attemptKey:s.treasury.attemptKey!, purchases:s.treasury.progress };
      if (!a) throw Error(seed + ' stopped in ' + s.phase);
      if ((s.round === 5 && a.type === 'NEXT_ROUND') || (s.round === 6 && a.type === 'RETRY_ROUND')) {
        results.push(journey(s, undefined, planningMs).slice(1, 6));
        continue;
      }
      const r = dispatch(s, s.infernoVisit ? { ...a, infernoActionId: s.nextActionId } : a);
      expect(r.error).toBeFalsy();
      s = r.state;
    }
    expect(s.round === 7 || s.phase === 'lost').toBe(true);
    const q = currentQuest(s);
    console.log('CAMPAIGN', JSON.stringify({ seed, kingdom, results, phases:[...phases], lives:s.lives,
      round:s.round, opening:q?.character ?? s.phase }));
    if (s.round !== 7) continue;
    expect(s.quests!.opportunities).toEqual([2]);
    if (q?.stage !== 'encounter') continue;
    const offer = dispatch(s, questCommand(q, 'SHOW_QUEST_OFFER')).state;
    for (const type of ['ACCEPT_QUEST','DECLINE_QUEST'] as const) {
      const next = dispatch(offer, questCommand(currentQuest(offer)!, type));
      expect(next.error).toBeFalsy();
      expect(next.state.quests!.opportunities).toEqual([2]);
      expect(next.state.quests!.contracts).toHaveLength(1);
    }
  }
  planningMs.sort((a,b) => a-b);
  console.log('Guardian planning ms', planningMs.length, planningMs[Math.floor(planningMs.length/2)],
    planningMs[Math.floor(planningMs.length*0.95)], planningMs.at(-1));
}, 120000);

test('Chapter 2 teaching and guaranteed Guardian conquest', () => {
  const s = taughtCamp();
  expect(s.chapterPlans[2]?.kingdom).toBe('draconian');
  expect(currentQuest(s)?.lesson?.assistance).toBe('guaranteed');
  expect(guardianLaunch(s).offer.intervention).toMatchObject({ selected: 'Wanderer', source: 'quest' });
  expect(journey(s)[1]).toBe('victory');
  expect(currentQuest(s)?.lesson?.assistance).toBe('victory');
  expect(s.npcProgression.education?.pair).toBeDefined();
});
test('Decree applies on Play three, using the settled personal total', () => {
  const s = guardCamp('vassalized');
  s.battleUpgrades = { quicken: 2, flurry: false };
  const b = openBattle(s, guardianLaunch(s)).battle;
  for (let i = 0; i < 3; i++) {
    const h = b.inspect('human').board;
    if (h.boss?.type !== 'caller') throw Error('No demand');
    const demand = h.boss.calledHand;
    const p = battlePlays(h).find((p) => p.hand !== demand)!;
    const v = b.preview('human', p.hand, p.dieIds);
    const total = h.score + v.score;
    expect(v.penalty).toBe(i === 2 ? total / 2n : 0n);
    expect(b.submit(b.command(p)).error).toBeFalsy();
    expect(b.inspect('human').board.score).toBe(h.score + v.movement);
  }
});
test('Blight preserves rank and clamps only ordinary pips', () => {
  for (const rank of [1, 3, 5, 6] as const) {
    const face = { rank, bossMutation: { kind: 'infected' as const, blight: true } };
    expect(scoringPips(face)).toBe(Math.max(rank - 3, 0));
    expect(scoringPips({ rank, bossMutation: { kind: 'infected' } })).toBe(rank);
  }
});
test('Double or Nothing returns the exact tribute once', () => {
  const s = guardCamp('feudal');
  s.flameSlots[0] = { instanceId: 1, type: 'doubleOrNothing', investedGold: 10, stage: 'ember' };
  s.handLevels.chance = 12;
  unlockFixtureShop(s);
  const b = openBattle(s, guardianLaunch(s)).battle;
  const p = battlePlays(b.inspect('human').board).find((p) => p.hand === 'chance')!;
  const v = b.preview('human', p.hand, p.dieIds);
  expect(v.tribute).toBeGreaterThan(0n);
  expect(b.submit(b.command(p)).error).toBeFalsy();
  expect(b.inspect('opponent').board.score).toBe(v.tribute);
  const cmd = b.command({ type: 'ACCEPT_DOUBLE_OR_NOTHING' });
  expect(b.submit(cmd).error).toBeFalsy();
  expect(b.submit(cmd).error).toBeTruthy();
  expect(b.inspect('opponent').board.score).toBe(0n);
  expect(b.inspect('human').board.score).toBe(0n);
});

test.each([19,23] as const)('guaranteed Escape Rope retry keeps the lesson, equipment and attempt cost v%i', revision => {
  const s = taughtCamp();
  s.rulesRevision = revision;
  const rope = grantItem(s, 'escapeRope');
  const lives = s.lives,
    launch = guardianLaunch(s);
  const b = openEncounter(s, launch).battle;
  if (!(b instanceof TeamBattle)) throw Error('Expected the student');
  b.human(b.ticket(), { type: 'UNLOCK_WARDEN_DIE', dieId: 0 });
  acceptedBattleCommand(s, b, b.lastCommand!);
  b.human(b.ticket(), { type: 'ACTIVATE_ITEM', itemId: rope.id });
  acceptedBattleCommand(s, b, b.lastCommand!);
  acknowledgeBattle(s, s.battleJournal!.awaiting!);
  expect(s.lives).toBe(lives);
  expect(currentQuest(s)?.lesson?.assistance).toBe('guaranteed');
  expect(guardianLaunch(s).team).toEqual(launch.team);
  expect(guardianLaunch(s).offer.opponent).toEqual(launch.offer.opponent);
});
test.each([19,20,21,22,23] as const)('defeat preserves mandatory opponent, next attempt starts with a clean Trial v%i', (rulesRevision) => {
  const s = camp(newRun('castle-87', undefined, { rulesRevision }).state);
  const lives = s.lives,
    launch = guardianLaunch(s);
  expect(journey(s)[1]).toBe('defeat');
  expect(s.lives).toBe(lives - 1);
  expect(guardianLaunch(s).offer.opponent).toEqual(launch.offer.opponent);
  let retry = s;
  for (let i = 0; i < 16; i++) {
    const a = fixtureAction(retry);
    if (!a) throw Error(retry.phase + ' ' + retry.lives + ' ' + retry.stats.resolutionError);
    if (a.type === 'RETRY_ROUND') break;
    retry = dispatch(retry, a).state;
  }
  const frozen = retry.battleJournal!.retry!.terms!;
  const second = openEncounter(retry, guardianLaunch(retry)).battle;
  expect(second instanceof TeamBattle ? second.zone : second.endZone).toBe(frozen.endZone);
  expect(retry.battleJournal!.pending!.terms).toEqual(frozen);
  if (rulesRevision >= 20)expect(second.events.flatMap(receipt=>receipt.events).some(e=>e.type==='MAP_TRANSITION' && e.toNode==='boss:6')).toBe(false);
  expect(second.inspect('human').board.boss).toMatchObject({
    switches: 0,
  });
});
test.each([19,20,21,22,23] as const)('conquest returns through the ordinary reward and Inferno path v%i', (rulesRevision) => {
  let s = camp(newRun('clock-22', undefined, { rulesRevision }).state);
  journey(s);
  const phases = new Set<string>();
  for (let n = 0; n < 35 && s.round === 6; n++) {
    phases.add(s.phase);
    const a = fixtureAction(s);
    if (!a) break;
    const r = dispatch(s, s.infernoVisit ? { ...a, infernoActionId: s.nextActionId } : a);
    expect(r.error).toBeFalsy();
    s = r.state;
  }
  expect(phases.has('roundSummary')).toBe(true);
  expect(phases.has('shop')).toBe(true);
  expect([...phases].some((p) => p.startsWith('inferno'))).toBe(true);
  expect(s.round).toBe(7);
  if (rulesRevision >= 20) expect(s.quests?.opportunities).toContain(2);
  expect(s.battleJournal!.receipts).toHaveLength(1);
  expect(s.boss).toBeFalsy();
});

test('Illusion returns the same physical Die after the three calls', () => {
  const s = guardCamp('hypnotized');
  const first = openBattle(cloneGameState(s), guardianLaunch(s)).battle.inspect('human').board;
  if (first.boss?.type !== 'magician') throw Error('No calls');
  const { calledHands, missingDieId } = first.boss;
  expect(new Set(calledHands).size).toBe(3);
  const available = rosterDice(s).filter((d) => d.id !== missingDieId);
  for (const [i, h] of calledHands.entries())
    for (const face of available[i].faces) face.rank = HANDS[h].rank!;
  s.battleUpgrades = { quicken: 2, flurry: false };
  const b = openBattle(s, guardianLaunch(s)).battle;
  const human = () => b.inspect('human').board;
  expect(human().manualRerollsRemaining).toBe(6);
  expect(activeEncounterDice(human())).toHaveLength(4);
  const original = human().dice.find((d) => d.id === missingDieId)!;
  for (const hand of calledHands) {
    const p = battlePlays(human()).find((p) => p.hand === hand)!;
    expect(b.submit(b.command(p)).error).toBeFalsy();
  }
  expect(activeEncounterDice(human()).find((d) => d.id === missingDieId)).toMatchObject({
    id: original.id,
    faces: original.faces,
  });
});
test('a known Free Play participates in the new Pendulum schedule', () => {
  const s = camp(newRun('clock-5', undefined, { rulesRevision: 19 }).state);
  const d = rosterDice(s)[0];
  d.effects = [createDieEffect(d.id, 'freePlay')];
  const b = openBattle(s, guardianLaunch(s)).battle;
  const r = b.submit(b.command({ type: 'MANUAL_REROLL', dieIds: [0] }));
  expect(
    r.events.filter((e) => e.type === 'HAND_SCORE_FINALIZED' && e.playSource === 'freePlay'),
  ).toHaveLength(1);
  expect(b.inspect('human').board.boss).toMatchObject({ switches: 1, requestedSection: 'right' });
});

test('the real Curtain Call chain contributes each sustained factor exactly once',()=>{
  const s=camp(newRun('clock-5',undefined,{rulesRevision:23}).state);
  s.lives=1;
  s.shop!.diePurchased=true;
  rosterDice(s)[0].effects=[createDieEffect(0,'freePlay')];
  placeFlameInstance(s,'epinephrine',100);
  placeFlameInstance(s,'punchCard',100);
  unlockFixtureShop(s);
  const b=openBattle(s,guardianLaunch(s)).battle;
  const r=b.submit(b.command({type:'MANUAL_REROLL',dieIds:[0]}));
  expect(r.error).toBeFalsy();
  expect(r.events.filter(e=>e.type==='HAND_SCORE_FINALIZED'&&e.playSource==='freePlay')).toHaveLength(1);
  expect(r.events.filter(e=>e.type==='HAND_XMULT_CHANGED').map(e=>e.flame)).toEqual(['epinephrine','punchCard']);
});

import { graduatedKing } from '../dev/king';
import { reviewModel } from '../dev/guardianModels';

test('revision 23 graduates through the matched models without changing initiative or planning', () => {
  for (const ch of [1,2,3,5,10,15,16,20,25,30,50,100,250,300]) {
    const camp = guardCamp('clockwork', 0, undefined, ch);
    const original = guardianLaunch(camp);
    camp.rulesRevision = 23;
    const current = guardianLaunch(camp);
    expect(current.controller).toEqual(original.controller);
    expect(current.offer.baseAP).toEqual(original.offer.baseAP);
    expect(current.offer.initiative).toBe(original.offer.initiative);
    const baseline = graduatedKing(camp.seed,ch).opponent;
    const expected = structuredClone(baseline);
    if (ch >= 2) {
      expected.signature = {kingdom:'clockwork',hand:'smallStraight'};
      expected.levels!.smallStraight = Math.max(expected.levels!.smallStraight!, [7,9,11,13][Math.min(ch,5)-2]);
    }
    expect(current.offer.opponent).toEqual(expected);
    if (ch <= 15) {
      reviewModel(original, ch === 1 ? 'A' : ch === 2 ? 'B' : 'D', 'clockwork');
      expect(baseline).toEqual(original.offer.opponent);
    }
    const gear = current.offer.opponent;
    const dice = Object.values(gear.inventory.instances).map(d=>d.effects.map(e=>e.type+e.level).join('+'));
    console.log('G2GEAR',ch,dice.join(' '),JSON.stringify(gear.levels));
    expect(guardianLaunch(camp)).toEqual(current);
  }
});

test.each([false, true])('restores the captured v23 opponent with signature present = %s', present => {
  const s = guardCamp('clockwork', 0, undefined, 2);
  s.rulesRevision = 23;
  const launch = guardianLaunch(s);
  if (!present) launch.offer.opponent = graduatedKing(s.seed, 2).opponent;
  const captured = structuredClone(launch.offer.opponent);
  openBattle(s, launch);
  const restored = restoreBattle(cloneGameState(s));
  expect(restored.configuration.opponent).toEqual(captured);
  expect(!!restored.configuration.opponent.signature).toBe(present);
});
