import { canonicalPlayPreview } from './playPreview';
import { handOptions } from './hands';
import { unavailableEncounterHands } from './bosses';
import { test, expect } from 'vitest';
import { fixtureAction } from '../dev/characters/questFixtures';
import { dispatch, newRun, normalizeGameState, validateAction } from './engine';
import { currentQuest, questCommand } from './quests';
import { streetLaunch } from '../dev/alliedTrial';
import { manifest } from './cartel';
import { guardianLaunch } from '../dev/king';
import { openEncounter, acceptedBattleCommand, acknowledgeBattle } from './battlePersistence';
import { battlePlays } from './battleAvailability';
import { planNpc } from './npcController';
import { observeBattle } from './npcObservation';
import type { Action, GameState } from './types';
import { TeamBattle } from './teamBattle';
import { activeEncounterDice } from './bosses';
import { dailyChallengeAt, replayDailyActions, verifyDailySave, type DailySetupFactory } from '../../server/dailyRunVerifier';
import { CARTEL_RULESET, SUSTAINED_RULESET } from './rulesRevision';
import { MemoryRunRepository } from './runRepository';
import { sessionForState, cloneGameState } from './ledger';

function step(s: GameState): Action | undefined {
  const q = currentQuest(s);
  if (s.phase === 'round') {
    for (const d of activeEncounterDice(s)) {
      if (
        d.owner === 'player' &&
        d.effects.some((e) => e.type === 'tank') &&
        !validateAction(s, { type: 'DEPLOY_TANK', dieId: d.id })
      )
        return { type: 'DEPLOY_TANK', dieId: d.id };
    }
    const opts = handOptions(activeEncounterDice(s), unavailableEncounterHands(s), [], s.dieRoundState)
      .filter((o) => !o.consumed)
      .flatMap((o) =>
        o.combinations.map((ids) => ({
          hand: o.id,
          dieIds: ids,
          score: canonicalPlayPreview(s, o.id, ids).score,
        })),
      )
      .sort((a, b) => Number(b.score - a.score));
    const best = opts.find(p => !validateAction(s, { type:'PLAY', hand:p.hand, dieIds:p.dieIds, decisionMs:600 }));
    if (best) return { type: 'PLAY', hand: best.hand, dieIds: best.dieIds, decisionMs: 600 };
    // A spent qualification Die can no longer complete the apparent formation.
    const reroll: Action = { type:'MANUAL_REROLL', dieIds:[activeEncounterDice(s)[0].id] };
    if (!validateAction(s, reroll)) return reroll;
  }
  if (s.phase === 'quest' && q)
    return questCommand(q, q.stage === 'encounter' ? 'SHOW_QUEST_OFFER' : 'DECLINE_QUEST');
  if (s.phase === 'flameSelection') {
    const f = s.flameSelection!;
    if (f.acquired) return { type: 'CONTINUE_FLAME_SELECTION' };
    const priorities = [
      'speedDemon',
      'jumpStart',
      'casual',
      'highRoller',
      'lowball',
      'heavyHitters',
      'momentum',
      'missingPair',
      'hotStreak',
      'fetch',
      'doubleDown',
      'minigun',
      'thirdRail',
    ];
    const offer = priorities.map((t) => f.offers.find((o) => o.flame === t)).find(Boolean);
    if (offer) return { type: 'CHOOSE_FLAME', offerId: offer.id };
  }
  if (s.phase === 'shop') {
    if (s.lives < 2 && !validateAction(s, { type: 'RESTORE_LIFE' })) return { type: 'RESTORE_LIFE' };
    const bag = s.diceInventory;
    if (s.shop?.stage === 'shop') {
      if (s.round === 24 && bag.storage.filter((id) => id === null).length < 2) {
        const index = bag.storage.findIndex((id) => id !== null);
        const sell = {
          type: 'SELL_DIE',
          slot: { area: 'storage', index },
          expectedDieId: bag.storage[index]!,
        } as const;
        if (!validateAction(s, sell)) return sell;
      }
      const i = bag.roster.findIndex((id) => id === null || !bag.instances[id].effects.length);
      if (i >= 0) {
        const j = bag.storage.findIndex((id) => id !== null && !!bag.instances[id].effects.length);
        if (j >= 0)
          return {
            type: 'MOVE_DIE',
            source: { area: 'storage', index: j },
            destination: { area: 'roster', index: i },
            expectedSourceDieId: bag.storage[j]!,
            expectedDestinationDieId: bag.roster[i],
          };
        for (const t of ['teamPlayer', 'tank', 'doubleTime', 'golden', 'bonus', 'mirror'])
          for (const o of s.shop.offers) {
            if (o.dieType !== t) continue;
            const a = { type: 'BUY_DIE', offerId: o.id } as const;
            if (!validateAction(s, a)) return a;
          }
      }
    }
    if (s.shop?.stage === 'shop' && !validateAction(s, { type: 'SET_SHOP_STAGE', stage: 'train' }))
      return { type: 'SET_SHOP_STAGE', stage: 'train' };
    if (s.shop?.stage === 'train' && s.gold > (s.round < 3 ? 0 : 12)) {
      for (const hand of [
        'largeStraight',
        'fullHouse',
        'smallStraight',
        'threeKind',
        'fourKind',
        'pair',
        'fiveKind',
      ] as const) {
        const a = { type: 'TRAIN_HAND', hand } as const;
        if (
          s.handLevels[hand] >
          Math.min(
            s.handLevels.largeStraight,
            s.handLevels.threeKind,
            s.handLevels.smallStraight,
            s.handLevels.fullHouse,
            s.handLevels.pair,
            s.handLevels.fourKind,
            s.handLevels.fiveKind,
          )
        )
          continue;
        if (!validateAction(s, a)) return a;
      }
    }
  }
  return fixtureAction(s);
}
// At the first Camp after acceptance, equip the issued Dice through ordinary swaps.
function deliveryStep(s: GameState): Action | undefined {
  const q = currentQuest(s);
  const gate = s.routing?.gate;
  if (gate?.stop.at === 'patrol' && !gate.stop.initiative)
    return { type: 'POLICE', choice: 'attack', token: gate.token };
  if (q?.cartel && q.stage === 'settlement')
    return questCommand(q, q.cartel.review?.decision ? 'REFUSE_QUEST' : 'REVIEW_REFUSAL');
  if (s.round === 25 && s.phase === 'shop' && s.shop?.stage === 'shop') {
    const goods = manifest(s);
    const stored = goods.find(d => d.slot === 'storage');
    const i = s.diceInventory.roster.findIndex(id => !goods.some(d => d.id === id));
    if (stored && i >= 0) {
      const swap = { type: 'MOVE_DIE', source: {area:'storage',index:stored.index},
        destination:{area:'roster',index:i},expectedSourceDieId:stored.id,
        expectedDestinationDieId:s.diceInventory.roster[i] } as const;
      if (!validateAction(s, swap)) return swap;
    }
  }
  return step(s);
}

function travel(s: GameState, delivery = false) {
  for (let i = 0; i < 670; i++) {
    if (s.round === (delivery ? 31 : 25) || s.phase === 'lost') break;
    s = normalizeGameState(s);
    const street = !!s.routing?.gate?.stop.initiative;
    let a = street ? undefined : delivery ? deliveryStep(s) : step(s);
    if (a?.type === 'MANUAL_REROLL' && s.treasury?.id === 'vault' && !s.manualRerollsRemaining)
      a = { type:'BUY_VAULT_REROLL', attemptKey:s.treasury.attemptKey!, purchases:s.treasury.progress };
    if (street || (a?.type === 'NEXT_ROUND' && s.round % 6 === 5) || (a?.type === 'RETRY_ROUND' && s.round % 6 === 0)) {
      const launch = street ? streetLaunch(s) : guardianLaunch(s),
        b = openEncounter(s, launch).battle;
      if (b instanceof TeamBattle) throw Error('Unexpected volunteer');
      for (let j = 0; j < 75 && !b.result; j++) {
        const h = b.inspect('human').board;
        const action =
          b.active !== 'human'
            ? planNpc(observeBattle(b), launch.controller).action
            : b.status('human').dungeon
              ? { type: 'UNLOCK_WARDEN_DIE' as const, dieId: s.diceInventory.roster[0]! }
              : b.status('human').stage === 'recovery'
                ? { type: 'DECLINE_RECOVERY' as const }
                : (battlePlays(h)
                    .map((p) => ({ p, v: b.preview('human', p.hand, p.dieIds).movement }))
                    .sort((a, c) => Number(c.v - a.v))[0]?.p ?? {
                    type: 'MANUAL_REROLL' as const,
                    dieIds: [activeEncounterDice(h)[0].id],
                  });
        const reply = b.submit(b.command(action));
        if (reply.error) throw Error(reply.error);
        acceptedBattleCommand(s, b, b.lastCommand!);
      }
      acknowledgeBattle(s, s.battleJournal!.awaiting!);
    } else {
      if (!a) throw Error('No campaign action for ' + s.phase);
      const r = dispatch(s, s.infernoVisit ? { ...a, infernoActionId: s.nextActionId } : a);
      if (r.error) throw Error([r.error,s.round,s.phase,JSON.stringify(a)].join(' '));
      s = r.state;
    }
  }
  return s;
}
test.each(['dispatch-147', 'clock-22', 'castle-87', 'castle-44', 'roll-1ulvv9w-1gxjgop'])('release campaign replays from the issued revision 23 start for %s', async seed => {
  const result = travel(newRun(seed,undefined,{rulesRevision:23}).state);
  expect(result.rulesRevision).toBe(23);
  if (seed === 'dispatch-147') expect([result.round, result.phase]).toEqual([9, 'lost']);
  else if (seed === 'roll-1ulvv9w-1gxjgop') expect([result.round, result.phase]).toEqual([8, 'lost']);
  else expect(result.round).toBe(25);
  const daily = { ...dailyChallengeAt(Date.now(),SUSTAINED_RULESET), seed };
  const replay = replayDailyActions(daily, result.actionJournal);
  expect(replay.state.quests).toEqual(result.quests);
  expect(replay.state.npcProgression).toEqual(result.npcProgression);
  expect([replay.state.round, replay.state.phase, replay.state.gold, replay.state.lives])
    .toEqual([result.round, result.phase, result.gold, result.lives]);
  const runId = sessionForState(replay.state).ledger.runId;
  expect(replay.state.battleJournal).toEqual({
    ...result.battleJournal, receipts: result.battleJournal!.receipts.map(r => ({ ...r, runId })),
  });
  const repo = new MemoryRunRepository();
  await repo.commit('daily', sessionForState(replay.state), replay.chunks);
  await verifyDailySave(daily, (await repo.exportSnapshot('daily'))!);
  console.log('release campaign', result.round, result.phase, result.actionJournal.length);
}, 60000);

test('fresh campaign through four Guardians, shipment, local Daily and portable replay', async () => {
  const seed = 'dispatch-147';
  const initial = newRun(seed, undefined, { rulesRevision: 21 });
  let s = travel(cloneGameState(initial.state));
  expect(s.round).toBe(25);
  expect(currentQuest(s)?.character).toBe('cartel');
  for (const type of ['SHOW_QUEST_OFFER', 'ACCEPT_QUEST'] as const) {
    const r = dispatch(s, questCommand(currentQuest(s)!, type));
    expect(r.error).toBeFalsy();
    s = r.state;
  }
  expect(currentQuest(s)?.cartel?.issued).toHaveLength(2);
  const setup: DailySetupFactory = () => ({ ...initial, state: cloneGameState(initial.state) });
  setup.encounter = (_, run) => {
    if (run.phase !== 'shop' || (run.round + Number(!run.bust)) % 6) return;
    const a = step(normalizeGameState(run));
    if (a?.type === 'NEXT_ROUND' || a?.type === 'RETRY_ROUND') return guardianLaunch(run);
  };
  const daily = replayDailyActions(
    { ...dailyChallengeAt(Date.now(), CARTEL_RULESET), seed },
    JSON.parse(JSON.stringify(s.actionJournal)),
    setup,
  );
  expect(daily.state.quests).toEqual(s.quests);
  expect(daily.state.battleJournal).toEqual(s.battleJournal);
  const repo = new MemoryRunRepository(),
    remote = new MemoryRunRepository();
  await repo.commit('normal', sessionForState(daily.state), daily.chunks);
  await remote.importSnapshot(JSON.parse(JSON.stringify(await repo.exportSnapshot('normal'))), {
    replaceExisting: false,
  });
  expect((await remote.load('normal'))!.session.state.quests).toEqual(s.quests);
}, 45000);

test.skipIf(!process.env.GUARDIAN_STUDY)('follow the natural shipment through the fifth Chapter', async () => {
  let s = travel(newRun('dispatch-147', undefined, {rulesRevision:21}).state);
  for (const type of ['SHOW_QUEST_OFFER','ACCEPT_QUEST'] as const) {
    const r = dispatch(s,questCommand(currentQuest(s)!,type));
    expect(r.error).toBeFalsy();
    s = r.state;
  }
  const result = travel(s,true);
  console.log('Shipment journey', JSON.stringify({
    round:result.round, phase:result.phase, patrol:result.npcProgression.patrol,
    contracts:result.quests?.contracts.map(q=>[q.character,q.stage]),
    receipts:result.battleJournal?.receipts.map(r=>[r.source,r.result.outcome,r.result.turn]),
    actions:[...new Set(result.actionJournal.map(a=>a.type))]
  }));
  expect(result.round).toBe(31);
  const checked = replayDailyActions({ ...dailyChallengeAt(Date.now(), CARTEL_RULESET), seed:result.seed }, result.actionJournal);
  // A new replay allocates a fresh repository identity. Compare every receipt with that identity.
  const runId = sessionForState(checked.state).ledger.runId;
  expect(checked.state.battleJournal).toEqual({
    ...result.battleJournal, receipts: result.battleJournal!.receipts.map(r => ({ ...r, runId })),
  });
  const repo = new MemoryRunRepository();
  await repo.commit('daily',sessionForState(checked.state),checked.chunks);
  await verifyDailySave({...dailyChallengeAt(Date.now(), CARTEL_RULESET),seed:result.seed},(await repo.exportSnapshot('daily'))!);
  expect(checked.state.npcProgression).toEqual(result.npcProgression);
  expect(result.battleJournal?.receipts.slice(-3).map(r => [r.source,r.result.outcome])).toEqual([
    ['police','victory'], ['king:feudal','victory'], ['cartel-debt','victory'],
  ]);
},60000);
