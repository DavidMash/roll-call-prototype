import { dailyChallengeAt, replayDailyActions, type DailySetupFactory } from '../../server/dailyRunVerifier';
import { CARTEL_RULESET } from './rulesRevision';
import { createCollectibleDie } from './dice';
import { shipment } from './cartel';
import { addressedRng } from './rng';
import { advanceProgression } from './npcProgression';
import { rosterDice } from './inventory';
import { createDieEffect } from './specialDice';
import { fixtureAction } from '../dev/characters/questFixtures';
import { sessionForState, cloneGameState } from './ledger';
import { MemoryRunRepository } from './runRepository';
import { fixtureChunks } from '../dev/battleRecovery';
import { Resolver } from './effects';
import { targetForRound } from './goals';
import { expect, test } from 'vitest';
import { cartelFixture, openingSeed } from '../dev/cartelFixture';
import { streetLaunch, resumeLesson } from '../dev/alliedTrial';
import { dispatch, newRun, normalizeGameState } from './engine';
import { currentQuest, questCommand, type QuestAction } from './quests';
import { risk, seized } from './patrol';
import { cartelQuote, manifest } from './cartel';
import { acceptedBattleCommand, acknowledgeBattle, openEncounter } from './battlePersistence';
import { TeamBattle } from './teamBattle';
import { battlePlays } from './battleAvailability';
import { observeBattle } from './npcObservation';
import { planNpc } from './npcController';
import type { Action, GameState } from './types';
import type { BattleAction } from './battle';
import { encodePortableJson, decodePortableJson } from './portableJson';

function move(s: GameState, a: Action) {
  const r = dispatch(s, a);
  expect(r.error).toBeFalsy();
  expect(r.state.phase).not.toBe('error');
  return r.state;
}
function decide(s: GameState, type: QuestAction['type'], dieId?: number) {
  return move(s, { ...questCommand(currentQuest(s)!, type), dieId });
}
function portable(s: GameState) {
  return normalizeGameState(decodePortableJson(JSON.parse(JSON.stringify(encodePortableJson(s)))) as GameState);
}
function police(s: GameState, choice: 'attack' | 'run' | 'surrender') {
  return move(s, { type: 'POLICE', choice, token: s.routing!.gate!.token });
}
test.each([2, 3, 4])('Chapter 5, %i Dice, storage and rewind', (size) => {
  let s = cartelFixture('offer', size);
  console.log(s.seed, currentQuest(s)?.cartel);
  const box = currentQuest(s)!.cartel!.shipment;
  expect(box.length).toBe(size);
  s = decide(decide(s, 'SHOW_QUEST_OFFER'), 'ACCEPT_QUEST');
  expect(manifest(s).length).toBe(size);
  expect(risk(s).chance).toBe(0);
  new Resolver(s).openShop();
  s = move(s, {
    type: 'ACTIVATE_ITEM',
    itemId: s.itemInventory.slots.find((i) => i?.type === 'timeMachine')!.id,
  });
  expect(currentQuest(s)?.cartel?.shipment).toEqual(box);
  expect(manifest(s)).toHaveLength(0);
  s = decide(decide(s, 'SHOW_QUEST_OFFER'), 'DECLINE_QUEST');
  expect(s.quests?.favor.cartel).toBe(-1);
  expect(s.routing).toBeFalsy();
});
test('physical seizure, tax, run and stale decisions', () => {
  const s = portable(cartelFixture('police'));
  expect(risk(s)).toEqual({ goods: 110, chance: 100, tax: 0 });
  expect(seized(s)).toHaveLength(2);
  const next = police(s, 'surrender');
  expect(next.quests!.favor).toMatchObject({ police: 1, cartel: -3 });
  expect(manifest(next)).toHaveLength(2);
  expect(currentQuest(next)).toBeUndefined();
  expect(dispatch(next, { type: 'POLICE', choice: 'run', token: s.routing!.gate!.token }).error).toBeTruthy();
  expect(police(s, 'run').quests!.favor.police).toBe(-1);
  expect(police(cartelFixture('failed'), 'run').routing?.gate?.stop.initiative).toBe('failedEscape');
  const tax = cartelFixture('tax');
  expect(risk(tax).tax).toBe(25);
  expect(risk(police(tax, 'surrender')).tax).toBe(0);
});
test('settlement, partial compensation and replay guard', () => {
  for (const scene of ['delivery', 'extra', 'partial']) {
    let s = cartelFixture(scene === 'partial' ? 'delivery' : scene);
    if (scene === 'partial') s = decide(s, 'SELECT_SPECIMEN', manifest(s)[0].id);
    const quote = cartelQuote(currentQuest(s)!);
    console.log(scene, quote.gold, quote.levels);
    const success = scene !== 'partial';
    expect(quote.complete).toBe(success);
    expect(quote.gold).toBe(quote.dice.reduce((n, d) => n + d.value, 0) * (success ? 2 : 1));
    s = portable(decide(s, 'REVIEW_HANDOVER'));
    const cmd = questCommand(currentQuest(s)!, 'SETTLE_QUEST');
    const next = move(s, cmd);
    expect(next.quests!.favor.cartel).toBe(success ? 1 : -1);
    expect(next.npcProgression.characters.Enforcer.rate).toBe(success ? 5 : 4);
    expect(dispatch(next, cmd).error).toBeTruthy();
    expect(manifest(next).length).toBe(success ? 0 : 1);
  }
});
function encounter(s: GameState, rope = false) {
  const launch = streetLaunch(s);
  const b = openEncounter(s, launch).battle;
  expect(b.inspect('human').board.boss).toBeFalsy();
  expect(resumeLesson(s).active).toBe(b.active);
  for (let n = 0; n < 48 && !b.result; n++) {
    if (b.active === 'human') {
      const h = b.inspect('human').board;
      const a: BattleAction = rope
        ? { type: 'ACTIVATE_ITEM', itemId: s.itemInventory.slots.find((i) => i?.type === 'escapeRope')!.id }
        : b.status('human').stage === 'recovery'
          ? { type: 'DECLINE_RECOVERY' }
          : (battlePlays(h).sort((a, c) => Number(c.hand === 'chance') - Number(a.hand === 'chance'))[0] ?? {
              type: 'MANUAL_REROLL',
              dieIds: [h.dice[0].id],
            });
      if (b instanceof TeamBattle) b.human(b.ticket(), a);
      else expect(b.submit(b.command(a)).error).toBeFalsy();
    } else if (b instanceof TeamBattle) b.step();
    else expect(b.submit(b.command(planNpc(observeBattle(b), launch.controller).action)).error).toBeFalsy();
    acceptedBattleCommand(s, b, b.lastCommand!);
  }
  expect(b.result).toBeTruthy();
  acknowledgeBattle(s, s.battleJournal!.awaiting!);
  return portable(s);
}
test.each(['police', 'failed', 'win', 'rope', 'ally', 'debt', 'debtWin', 'debtRope'])(
  'live battle %s',
  (scene) => {
    const debt = scene.startsWith('debt'),
      rope = scene.toLowerCase().endsWith('rope');
    let s = cartelFixture(rope ? (debt ? 'debt' : 'police') : scene);
    if (!debt) s = police(s, scene === 'failed' ? 'run' : 'attack');
    const before = s.lives;
    const next = encounter(s, rope);
    const rec = next.battleJournal!.receipts.at(-1)!;
    console.log(
      scene,
      rec.result.outcome,
      rec.result.turn,
      next.phase,
      rec.result.opponentScore,
      rec.result.humanScore,
    );
    expect(rec.result.outcome).toBe(
      rope ? 'escape' : ['win', 'debtWin', 'ally'].includes(scene) ? 'victory' : 'defeat',
    );
    if (debt) {
      expect(next.quests!.favor.cartel).toBe(-3);
      expect(next.phase).toBe('shop');
      expect(manifest(next)).toHaveLength(scene === 'debt' ? 0 : 2);
    }
    if (scene === 'win') expect(next.quests!.favor.police).toBe(-2);
    if (scene === 'rope') {
      expect(next.itemInventory.slots.some((i) => i?.type === 'escapeRope')).toBe(false);
      let camp = next;
      for (let i = 0; i < 8 && camp.phase === 'shop'; i++) camp = move(camp, fixtureAction(camp)!);
      expect(camp.round).toBe(25);
      expect(camp.phase).toBe('round');
      expect(camp.routing).toBeUndefined();
    }
    expect(rec.terms!.first).toBe(debt || scene === 'failed' ? 'opponent' : 'human');
    expect(rec.terms!.goalRound).toBe(debt ? 30 : 25);
    expect(next.routing).toBeUndefined();
    expect(next.battleJournal?.retry).toBeUndefined();
    if (rope) {
      expect(rec.result.outcome).toBe('escape');
      expect(next.lives).toBe(before);
      expect(manifest(next).length).toBeGreaterThan(0);
    } else if (rec.result.outcome === 'defeat') {
      expect(next.lives).toBe(before - 1);
      expect(seized(next, debt)).toHaveLength(0);
      if (!debt) expect(currentQuest(next)?.stage).toBe('active');
    } else if (!debt) expect(next.npcProgression.patrol?.suppressed).toBe(true);
  },
);
test('ordinary development entry', () => {
  expect(newRun(openingSeed(), undefined, { rulesRevision: 21 }).state.round).toBe(1);
});

test('permanent components, low standing, storage and Chapter reset', () => {
  const s = cartelFixture('rewind');
  s.quests!.favor.police = -3;
  expect(risk(s).chance).toBe(0);
  const d = rosterDice(s)[0];
  for (let l = 1; l <= 5; l++) {
    d.effects = [createDieEffect(d.id, 'bootleg', l)];
    for (const f of [-3, -2, -1, 0, 1, 2, 3]) {
      s.quests!.favor.police = f;
      expect(risk(s).chance).toBe(10 + 10 * l - 5 * f);
    }
  }
  s.npcProgression.patrol!.suppressed = true;
  expect(risk(s).chance).toBe(0);
  s.npcProgression = advanceProgression(s.npcProgression, 6, s.quests!.favor);
  expect(risk(s).chance).toBe(45);
});
test('bounded shipment and patrol sample', () => {
  for (const favor of [-2, 0, 2]) {
    const counts = [0, 0, 0],
      types = { kingpin: 0, blackMarket: 0, bootleg: 0 };
    let hit = 0,
      evade = 0,
      repeat = 0;
    for (let i = 0; i < 1000; i++) {
      const seed = 'route-' + i;
      const box = shipment(
        addressedRng(seed, 'quest.parameters', 5, 'cartel'),
        addressedRng(seed, 'quest.difficulty', 5, 'cartel'),
        favor,
      );
      counts[box.length - 2]++;
      for (const t of box) types[t]++;
      if (addressedRng(seed, 'police.detect', 25).next() * 100 < 20 - 5 * favor) {
        hit++;
        if (addressedRng(seed, 'police.run', 25).next() < 0.75) {
          evade++;
          if (addressedRng(seed, 'police.detect', 26).next() * 100 < 25 - 5 * favor) repeat++;
        }
      }
    }
    console.log({ favor, counts, types, hit, evade, repeat });
    expect(Math.abs(hit - (20 - 5 * favor) * 10)).toBeLessThan(45);
    expect(Math.abs(evade / hit - 0.75)).toBeLessThan(0.13);
    if (favor === -2) expect(counts).toEqual([1000, 0, 0]);
  }
});
test('partial debt threshold and type-specific shortfall despite surplus', () => {
  let s = cartelFixture('extra');
  s.quests!.favor.cartel = -1;
  const id = manifest(s).find((d) => d.levels.kingpin)!.id;
  s = decide(s, 'SELECT_SPECIMEN', id);
  expect(cartelQuote(currentQuest(s)!).complete).toBe(false);
  s = decide(decide(s, 'REVIEW_HANDOVER'), 'SETTLE_QUEST');
  expect(s.quests!.favor.cartel).toBe(-2);
  expect(s.routing?.gate?.stop.source).toBe('cartel-debt');
  expect(manifest(s).map((d) => d.id)).toEqual([id]);
});
test('Tax Evasion alone, active-only confiscation and fallback', () => {
  const s = police(cartelFixture('tax'), 'surrender');
  expect(s.quests!.favor).toEqual({ police: 1 });
  expect(manifest(s)).toHaveLength(0);
  const p = cartelFixture('police');
  for (const d of rosterDice(p)) d.effects = [createDieEffect(d.id, 'kingpin')];
  const after = police(p, 'surrender');
  expect(rosterDice(after)).toHaveLength(1);
  expect(manifest(after)).toHaveLength(2);
});
test('abandoned Police decisions restore shipment, risk and route', () => {
  const p = cartelFixture('police');
  const before = p.routing!.gate!;
  let s = police(p, 'surrender');
  new Resolver(s).openShop();
  s = move(s, {
    type: 'ACTIVATE_ITEM',
    itemId: s.itemInventory.slots.find((i) => i?.type === 'timeMachine')!.id,
  });
  expect(s.quests!.favor).toEqual({});
  expect(manifest(s).length).toBe(2);
  s = decide(decide(s, 'SHOW_QUEST_OFFER'), 'ACCEPT_QUEST');
  expect(s.routing!.gate!.stop).toEqual(before.stop);
  expect(dispatch(s, { type: 'POLICE', choice: 'attack', token: before.token }).error).toBeTruthy();
});
test.each(['police', 'debt', 'delivery'])('portable interruption %s', async (scene) => {
  const run = cartelFixture(scene);
  const s =
    scene === 'police' ? police(run, 'attack') : scene === 'delivery' ? decide(run, 'REVIEW_HANDOVER') : run;
  if (scene !== 'delivery') openEncounter(s, streetLaunch(s));
  const repo = new MemoryRunRepository(),
    remote = new MemoryRunRepository();
  await repo.commit('normal', sessionForState(s), fixtureChunks(s));
  await remote.importSnapshot(JSON.parse(JSON.stringify(await repo.exportSnapshot('normal'))), {
    replaceExisting: false,
  });
  const next = (await remote.load('normal'))!.session.state;
  expect(next.routing).toEqual(s.routing);
  if (scene === 'delivery') expect(decide(next, 'SETTLE_QUEST').quests!.favor.cartel).toBe(1);
  else expect(resumeLesson(next).active).toEqual(resumeLesson(cloneGameState(s)).active);
});

test('full storage uses the existing optional make-room transaction', () => {
  let s = cartelFixture('offer');
  const bag = s.diceInventory;
  for (let i = 0; i < bag.storage.length; i++) {
    const id = bag.nextDieId++;
    bag.storage[i] = id;
    bag.instances[id] = createCollectibleDie(id, 'basic');
  }
  s = decide(decide(s, 'SHOW_QUEST_OFFER'), 'ACCEPT_QUEST');
  expect(currentQuest(s)?.cartel?.room).toBe(true);
  expect(manifest(s)).toHaveLength(0);
  for (let i = 0; i < 2; i++) {
    const q = currentQuest(s)!;
    const sell: Action = {
      type: 'SELL_DIE',
      slot: { area: 'storage', index: i },
      expectedDieId: s.diceInventory.storage[i]!,
      questId: q.id,
      epoch: q.cartel!.epoch,
    };
    s = move(s, sell);
    expect(dispatch(s, sell).error).toBeTruthy();
  }
  s = decide(s, 'ACCEPT_QUEST');
  expect(manifest(s)).toHaveLength(2);
  expect(Object.keys(s.diceInventory.instances)).toHaveLength(10);
});
test('committed Round checks skip Treasury, Guardian and repeated attempts', () => {
  const s = cartelFixture('police');
  const escaped = police(s, 'run');
  expect(escaped.npcProgression.patrol!.checked).toEqual([25]);
  expect(escaped.stats.mapTransitions.filter((n) => n.round === 25)).toHaveLength(1);
  for (const round of [25, 26, 27, 28, 29, 30]) {
    const copy = cloneGameState(escaped);
    copy.round = round;
    const r = new Resolver(copy);
    r.startRound();
    expect(!!copy.routing?.gate).toBe([26, 28, 29].includes(round));
  }
});
test('lost patrol decision and deliberate debt roll back at the same Chapter opening', () => {
  const debt = encounter(cartelFixture('debt'));
  const rewind = move(debt, {
    type: 'ACTIVATE_ITEM',
    itemId: debt.itemInventory.slots.find((i) => i?.type === 'timeMachine')!.id,
  });
  expect(rewind.battleJournal?.receipts.length ?? 0).toBe(0);
  expect(rewind.quests!.favor).toEqual({});
  expect(rewind.npcProgression.patrol).toBeUndefined();
  expect(currentQuest(rewind)?.stage).toBe('encounter');
});
test('stored surplus, reward skip, Growth and Favor rewind together', () => {
  let s = cartelFixture('delivery');
  s = decide(decide(s, 'REVIEW_HANDOVER'), 'SETTLE_QUEST');
  expect(s.phase).toBe('specialOffer');
  s = move(s, fixtureAction(s)!);
  expect(s.phase).toBe('shop');
  expect(s.quests!.favor.police).toBeUndefined();
  expect(s.npcProgression.characters.Enforcer.rate).toBe(5);
  const rewound = move(s, {
    type: 'ACTIVATE_ITEM',
    itemId: s.itemInventory.slots.find((i) => i?.type === 'timeMachine')!.id,
  });
  expect(rewound.npcProgression.characters.Enforcer.rate).toBe(4);
  expect(rewound.quests!.favor).toEqual({});
});

test.each(['police', 'delivery'])('local Daily replays the %s decision through settlement', (scene) => {
  const start = cartelFixture(scene);
  const setup: DailySetupFactory = () => ({
    ...newRun(start.seed, undefined, { rulesRevision: 21 }),
    state: cloneGameState(start),
  });
  setup.encounter = (_, s) => (s.routing?.gate?.stop.initiative ? streetLaunch(s) : undefined);
  const live = scene === 'police'
    ? police(start, 'attack')
    : decide(decide(start, 'REVIEW_REFUSAL'), 'REFUSE_QUEST');
  encounter(live);
  expect(live.actionJournal.length).toBeGreaterThan(start.actionJournal.length + 2);
  const replay = replayDailyActions(
    { ...dailyChallengeAt(Date.now(), CARTEL_RULESET), seed: start.seed },
    JSON.parse(JSON.stringify(live.actionJournal.slice(start.actionJournal.length))),
    setup,
  ).state;
  expect(replay.battleJournal).toEqual(live.battleJournal);
  expect(replay.quests).toEqual(live.quests);
  expect(replay.lives).toBe(live.lives);
  expect(manifest(replay)).toEqual(manifest(live));
});

test.each(['failed','collision'] as const)('roadside %s returns to the unresolved castle after settlement',async scene=>{
  const {roadReview}=await import('../dev/roadReview');
  const {guardianLaunch}=await import('../dev/king');
  const s=roadReview(scene).run.state;
  s.lives=3;
  const departed=move(s,{type:'NEXT_ROUND'});
  const ready=scene==='failed'?police(departed,'run'):departed;
  const result=encounter(ready);
  expect(result.round).toBe(17);
  expect(result.routing).toBeUndefined();
  expect(result.shop?.road).toBe(scene==='failed'?'police':'enforcer');
  expect(result.battleJournal?.receipts.at(-1)?.payout).toBeNull();
  expect(result.phase).toBe('shop');
  openEncounter(result,guardianLaunch(result));
  expect(result.battleJournal?.pending?.kind).toBe('finalTrial');
},20000)

test.each(['fail','sold','seized','partial','surrendered','forged'])('final Camp collection and castle continuation · %s',async scene=>{
 const {assignmentReview}=await import('../dev/assignmentReview')
 const {guardianLaunch}=await import('../dev/king')
 let s=assignmentReview('cartel',2,scene,29,false,-1)
 const refuse=scene==='forged'
 if(scene!=='surrendered')s=portable(decide(s,refuse?'REVIEW_REFUSAL':'REVIEW_HANDOVER'))
 const command=questCommand(currentQuest(s)!,refuse?'REFUSE_QUEST':'SETTLE_QUEST')
 s=portable(move(s,command))
 expect(dispatch(s,command).error).toBeTruthy()
 expect(s.quests!.favor.cartel).toBe(refuse||scene==='surrendered'?-3:-2)
 if(scene==='surrendered'){
 expect(s.routing?.stops.some(x=>x.source==='cartel-debt')).toBeFalsy()
 return
 }
 expect(s.routing?.stops.filter(x=>x.source==='cartel-debt')).toHaveLength(1)
 if(s.shop!.arrival)s=move(s,{type:'ACK_CAMP',visitId:s.shop!.visitId!})
 if(s.shop!.encounterIntro&&!s.shop!.encounterIntro.acknowledged)s=move(s,{type:'CONTINUE_BOSS_INTRO'})
 if(!s.shop!.exitUnlocked)s=move(s,{type:'UNLOCK_SHOP_EXIT'})
 s=portable(move(s,{type:'NEXT_ROUND'}))
 expect(s.routing?.gate?.stop.source).toBe('cartel-debt')
 const next=encounter(s)
 expect(next.routing).toBeUndefined()
 expect(next.shop?.road).toBe('enforcer')
 openEncounter(next,guardianLaunch(next))
 expect(next.battleJournal?.pending?.kind).toBe('finalTrial')
},20000)

// The current campaign uses additional roadside battles. Exercise the historical
// interception shape separately so its reference cannot inherit Police escalation.
test.each(['police', 'failed'])('controlled powered interception %s', (scene) => {
  const s = police(cartelFixture(scene), scene === 'failed' ? 'run' : 'attack');
  s.rulesRevision = 34;
  const launch = streetLaunch(s);
  expect(launch.offer.kind).toBe('interception');
  const { battle } = openEncounter(s, launch);
  expect(s.battleJournal!.pending!.terms?.goalRound).toBe(25);
  const neutral = (r: number) => targetForRound(r, null, undefined, undefined, 34);
  expect([neutral(25), neutral(1)]).toEqual([26000n, 100n]);
  expect(battle.inspect('opponent').board.participant?.npcPower?.exact).toBe('182');
  expect(resumeLesson(s).configuration.opponent).toEqual(battle.configuration.opponent);
});
