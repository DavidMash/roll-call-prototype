import { placeFlameInstance } from '../game/flames';
import { unlockFixtureShop } from './kingdoms/fixtures';
import { test, expect } from 'vitest';
import fs from 'node:fs';
import { archive, recordedBefore } from '../../tests/playtestReplay';
import { guardCamp, taughtCamp } from './guardianFixture';
import { guardianLaunch } from './king';
import { guardian, KINGDOM_IDS, type KingdomId } from '../game/kingdoms';
import { TeamBattle } from '../game/teamBattle';
import { openEncounter, type Launch } from '../game/battlePersistence';
import { planNpc } from '../game/npcController';
import { observeBattle } from '../game/npcObservation';
import { battlePlays, recoveryRoll } from '../game/battleAvailability';
import type { BattleAction } from '../game/battle';
import { cloneGameState } from '../game/ledger';
import type { GameState } from '../game/types';
import { equipReview, experimentalZone, pressureLaunch, zones } from './pressureReview';
import { cartelFixture } from './cartelFixture';
import { streetLaunch } from './alliedTrial';
import { makeCampaign, campaignLaunch, campaignStep, reviewStop } from './campaign';
import { dispatch } from '../game/engine';

test('zone arithmetic is symmetric, exact and independent of the original Goal', () => {
  expect(zones.map((p) => experimentalZone(101n, p))).toEqual([101n, 76n, 51n, 34n, 26n]);
  expect(experimentalZone(0n, 25)).toBe(1n);
  for (const pct of zones) {
    const s = equipReview(guardCamp('clockwork'), 1, 'starter');
    const l = guardianLaunch(s);
    expect(l.offer.endZone).toBeUndefined();
    expect(pressureLaunch(s, l, null, pct)).toBe(400n);
    const b = openEncounter(s, l).battle;
    for (const id of ['human', 'opponent'] as const)
      expect(b.inspect(id).board.participant?.referenceGoal).toBe(400n);
    expect(b instanceof TeamBattle ? b.zone : b.endZone).toBe(BigInt(4 * pct));
  }
});

function play(
  s: GameState,
  launch: Launch,
  id: string,
  ch: number,
  build: string,
  index: number,
  model: string,
  pct: number,
) {
  const goal = pressureLaunch(s, launch, model, pct);
  const b = openEncounter(s, launch).battle;
  const team = b instanceof TeamBattle;
  const zone = team ? b.zone : b.endZone;
  const lead = () => (team ? b.position('home').lead : b.difference);
  let turns = 0,
    actions = 0,
    last = 0,
    sign = 0,
    changes = 0,
    tail = 0,
    opening = 0n,
    peak = 0n,
    turnPeak = 0n,
    start = 0n;
  let hs = 0,
    ks = 0,
    hr = 0,
    kr = 0,
    counters = 0,
    chain = 0,
    streak = 0,
    previous = false,
    round = 0,
    threat = false;
  let flurry = 0,
    standFlurry = 0,
    plays = 0,
    armed = false,
    won = 0,
    wager = 0n,
    accepted = 0,
    blocked = 0,
    continued = 0;
  const actors = new Set<string>(),
    recovery: string[] = [];
  const trace: string[] = [];
  const moves: Record<number, BattleAction> = {};
  for (; !b.result && actions < 90; actions++) {
    const actor = b.active!,
      home = actor !== 'opponent',
      stand = b.lastStand;
    const cycle = team ? b.teamTurn : b.turn;
    if (round !== cycle) {
      round = cycle;
      if (stand) {
        if (home) hs++;
        else ks++;
        if (previous) counters++;
        streak = previous ? streak + 1 : 0;
        chain = Math.max(chain, streak);
      } else streak = 0;
      previous = stand;
    }
    if (turns !== b.turn) {
      turns = b.turn;
      start = lead();
      if (b.status('opponent').stage === 'finished' || (!team && b.status('human').stage === 'finished'))
        tail++;
      if (team && actor === 'ally' && b.status('human').stage === 'finished') continued++;
    }
    const before = lead();
    let isPlay = false,
      bet = false;
    if (actor === 'human') {
      const h = b.inspect('human').board;
      const status = b.status('human');
      let action: BattleAction;
      if (b.wagerDecision) {
        if (b.wagerDecision.blocked) {
          blocked++;
          action = { type: 'DECLINE_DOUBLE_OR_NOTHING', reason: 'ignored' };
        } else {
          accepted++;
          action = { type: 'ACCEPT_DOUBLE_OR_NOTHING' };
        }
      } else if (status.dungeon) action = { type: 'UNLOCK_WARDEN_DIE', dieId: h.dice[0].id };
      else if (status.stage === 'recovery') action = { type: 'DECLINE_RECOVERY' };
      else if (build === 'allIn' && !armed && status.stage === 'play') {
        action = { type: 'TOGGLE_ALL_IN' };
        armed = true;
      } else if (h.chargeXMult > 1 && !h.chargeArmed && status.stage === 'play')
        action = { type: 'TOGGLE_CHARGE' };
      else {
        const options = battlePlays(h).map((p) => ({
          p,
          v: (team ? b.preview('human', p) : b.preview('human', p.hand, p.dieIds, p.qualificationClaims))
            .movement,
        }));
        options.sort((a, b) => Number(b.v - a.v));
        if (options.length) {
          action = options[0].p;
          isPlay = true;
          plays++;
          bet = h.scoreWagers.allInArmed;
        } else {
          const dieIds: number[] = [];
          recoveryRoll(h, (i) => dieIds.push(i));
          action = { type: 'MANUAL_REROLL', dieIds };
        }
      }
      if (mode === 'clips' || mode === 'spar') moves[b.sequence] = action;
      if (team) b.human(b.ticket(), action);
      else {
        const result = b.submit(b.command(action));
        if (result.error) throw Error([id, ch, build, index, pct, action.type, result.error].join(' '));
        if (result.flurry) {
          flurry++;
          if (stand) standFlurry++;
        }
      }
      if (isPlay || action.type === 'MANUAL_REROLL') actors.add('home');
    } else {
      actors.add(home ? 'home' : 'away');
      if (team) b.step();
      else expect(b.submit(b.command(planNpc(observeBattle(b), launch.controller).action)).error).toBeFalsy();
    }
    const delta = lead(),
      attack = (delta - before) * (home ? 1n : -1n),
      total = (delta - start) * (home ? 1n : -1n);
    if (bet) {
      wager = attack;
      if (attack > 0n) won++;
    }
    if (turns === 1) opening = total;
    if (attack > peak) peak = attack;
    if (total > turnPeak) turnPeak = total;
    if (delta >= zone || delta <= -zone) threat = true;
    const next = delta > 0n ? 1 : delta < 0n ? -1 : 0;
    if (next && next !== sign) {
      if (sign) changes++;
      last = turns;
      sign = next;
    }
    if (b.result || b.turn !== turns) trace.push(actor[0] + (stand ? '!' : '') + String(delta));
    if (stand && (b.result || (team ? b.teamTurn : b.turn) !== cycle)) {
      recovery.push(String((home ? delta : -delta) + zone - 1n));
      if ((home ? delta : -delta) > -zone) {
        if (home) hr++;
        else kr++;
      }
    }
  }
  const r = b.result;
  const refresh = b.events.some((row) => row.events.some((e) => e.type === 'SCORECARD_REFRESHED'));
  const grace = b.events.some((row) =>
    row.events.some((e) => e.type === 'HAND_XMULT_CHANGED' && e.flame === 'fullOfGrace'),
  );
  console.log(
    'G2 ' +
      JSON.stringify(
        {
          id,
          ch,
          build,
          index,
          model,
          pct,
          seed: s.seed,
          goal,
          zone,
          turns,
          actions,
          changes,
          last,
          tail,
          opening,
          peak,
          turnPeak,
          hs,
          ks,
          hr,
          kr,
          counters,
          chain,
          threat,
          flurry,
          standFlurry,
          plays,
          won,
          wager,
          accepted,
          blocked,
          continued,
          refresh,
          grace,
          recovery,
          trace,
          moves,
          both: actors.size === 2,
          human: b.inspect('human').board.score,
          king: b.inspect('opponent').board.score,
          ally: team ? b.inspect('ally').board.score : 0,
          delta: lead(),
          outcome: r?.outcome ?? 'open',
          reason: r?.reason ?? 'open',
        },
        (_, v) => (typeof v === 'bigint' ? String(v) : v),
      ),
  );
}

const mode = process.env.G2_STUDY;
test.skipIf(!mode)(
  'matched pressure study',
  () => {
    function match(id: KingdomId, ch: number, build: string, index: number) {
      const s =
        build === 'archive'
          ? recordedBefore(ch === 1 ? 85 : 239)
          : build === 'lesson'
            ? taughtCamp()
            : guardCamp(
                id,
                index,
                build === 'hunter'
                  ? 'Hunter'
                  : ['aided', 'student', 'graduated'].includes(build)
                    ? 'Wanderer'
                    : undefined,
                ch,
              );
      equipReview(s, ch, build);
      const launch = guardianLaunch(s);
      const actual = s.chapterPlans[ch]!.kingdom!;
      if (mode === 'spar' || mode === 'clips') {
        play(
          cloneGameState(s),
          structuredClone(launch),
          actual,
          ch,
          build,
          index,
          build === 'spar' ? 'spar' : 'G',
          Number(process.env.G2_PCT || 25),
        );
        return;
      }
      for (const model of ['A', 'D', 'G']) {
        for (const pct of model === 'G' ? zones : [100]) {
          play(cloneGameState(s), structuredClone(launch), actual, ch, build, index, model, pct);
        }
      }
    }
    if (mode === 'spar') {
      for (let i = 0; i < 25; i++) match('militant', 1, 'spar', i);
    }
    if (mode === 'clips') {
      match('draconian', 2, 'lesson', 0);
      match('hypnotized', 1, 'training', 10);
      match('militant', 1, 'training', 14);
      match('militant', 2, 'aided', 0);
      match('militant', 2, 'allIn', 3);
      match('clockwork', 1, 'training', 0);
    }
    if (mode === 'thin') {
      for (const id of KINGDOM_IDS)
        for (const ch of [2, 3])
          if (ch >= guardian(id).chapter) for (let i = 10; i < 13; i++) match(id, ch, 'starter', i);
    }
    if (mode === 'pilot') {
      for (const build of ['starter', 'training', 'allIn', 'double', 'grace', 'quick'])
        match('clockwork', 1, build, 0);
      match('militant', 3, 'aided', 0);
      return;
    }
    if (mode === 'effects') {
      for (const id of ['clockwork', 'militant'] as const)
        for (const build of ['allIn', 'grace', 'double', 'flurry', 'quick', 'extreme', 'training'])
          for (let i = 20; i < 23; i++) match(id, 1, build, i);
    }
    if (mode === 'opening') {
      if (fs.existsSync(archive)) {
        match('clockwork', 1, 'archive', 0);
        match('militant', 2, 'archive', 0);
      }
      for (const id of KINGDOM_IDS)
        if (guardian(id).chapter === 1)
          for (let i = 0; i < 16; i++) match(id, 1, i % 2 ? 'starter' : 'training', i);
    }
    if (mode === 'early' || mode === 'middle') {
      for (const ch of mode === 'early' ? [2, 3] : [4, 5]) {
        for (const [j, id] of KINGDOM_IDS.entries()) {
          if (guardian(id).chapter > ch) continue;
          const builds = [
            'training',
            'heart',
            'punch',
            'charge',
            'quick',
            'flurry',
            'grace',
            'left',
            'right',
            'balanced',
            'double',
            'allIn',
          ];
          for (let i = 0; i < (ch < 4 ? 6 : 4); i++)
            match(id, ch, builds[(i + j * 3 + ch) % builds.length], i);
        }
      }
    }
    if (mode === 'late') {
      for (const ch of [6, 10, 15, 16, 20, 25, 30, 50]) {
        for (const [i, build] of ['left', 'right', 'seven', 'extreme', 'heart'].entries())
          match(KINGDOM_IDS[(ch + i) % 7], ch, build, i);
      }
    }
    if (mode === 'allies') {
      match('clockwork', 2, 'lesson', 0);
      for (const [i, build] of ['aided', 'student', 'graduated', 'hunter'].entries()) {
        const ch = [2, 5, 85, 3][i];
        for (let j = 0; j < 2; j++) match('militant', ch, build, j);
      }
    }
  },
  300000,
);

test.skipIf(mode !== 'other')('secondary comparisons using recurring equipment', () => {
  for (const id of ['police', 'failed', 'debt', 'Wanderer', 'Hunter', 'ambush']) {
    for (let i = 0; i < 3; i++) {
      let s: GameState;
      let launch: Launch;
      if (['police', 'failed', 'debt'].includes(id)) {
        s = cartelFixture(id, 2 + i);
        if (id !== 'debt')
          s = dispatch(s, {
            type: 'POLICE',
            choice: id === 'failed' ? 'run' : 'attack',
            token: s.routing!.gate!.token,
          }).state;
        launch = streetLaunch(s);
      } else {
        const key = id === 'Wanderer' ? 'friendly' : id === 'Hunter' ? 'challenge' : 'ambush';
        s = makeCampaign(key).state;
        for (let n = 0; n < 160 && s.routing?.gate?.stop.source !== reviewStop(key)!.source; n++)
          s = campaignStep(s).state;
        launch = campaignLaunch(s)!;
      }
      const ch = Math.ceil(s.round / 6);
      const build = i === 0 ? 'starter' : i === 1 ? 'training' : 'heart';
      equipReview(s, ch, build);
      for (const pct of [100, 50, 25])
        play(cloneGameState(s), structuredClone(launch), id, ch, build, i, 'G', pct);
    }
  }
});

test.skipIf(mode !== 'defense')('matched controlled recovery mechanics', () => {
  for (const i of [2, 3, 6, 7, 10, 11])
    for (const build of ['spar', 'grace', 'flurry', 'quick', 'double']) {
      const s = equipReview(guardCamp('militant', i), 1, 'spar');
      if (build === 'grace' || build === 'double') {
        placeFlameInstance(s, build === 'grace' ? 'fullOfGrace' : 'doubleOrNothing', 100);
        unlockFixtureShop(s);
      }
      if (build === 'flurry' || build === 'quick')
        s.battleUpgrades = { quicken: build === 'quick' ? 2 : 0, flurry: true };
      for (const pct of zones)
        play(cloneGameState(s), guardianLaunch(s), 'militant', 1, build, i, 'spar', pct);
    }
}, 90000);
