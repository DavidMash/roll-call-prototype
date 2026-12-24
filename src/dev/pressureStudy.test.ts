import { placeFlameInstance } from '../game/flames';
import { unlockFixtureShop } from './kingdoms/fixtures';
import { availableRanks } from '../game/dice';
import { HANDS, handMultiplier } from '../game/hands';
import { specialize } from './signatureReview';
import { canonicalPlayPreview } from '../game/playPreview';
import { test, expect } from 'vitest';
import fs from 'node:fs';
import { archive, recordedBefore } from '../../tests/playtestReplay';
import { guardCamp, taughtCamp } from './guardianFixture';
import { graduatedKing, guardianLaunch, signatureFloors } from './king';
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
  const gear = launch.offer.opponent;
  const hand = study ? signatureFloors[id as KingdomId][0] : undefined;
  const spec = model === 'mixed' && hand
    ? {hand, available: gear.hands.includes(hand), level: gear.levels?.[hand] ?? 1, marked: !!gear.signature}
    : study ? specialize(launch, id as KingdomId, model) : undefined;
  const stats: unknown[][] = [];
  const goal = spec ? undefined : pressureLaunch(s, launch, model, pct);
  const b = openEncounter(s, launch).battle;
  const team = b instanceof TeamBattle;
  const zone = team ? b.zone : b.endZone;
  if (spec) expect(zone).toBe((s.battleJournal!.pending!.terms!.referenceGoal*33n+99n)/100n);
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
    let selected: BattleAction | undefined;
    let best = 0n, possible = 0n, offered = false;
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
          action = options[study === 'casual' && options.length > 1 && plays % 2 === 0 ? 1 : 0].p;
          isPlay = true;
          plays++;
          bet = h.scoreWagers.allInArmed;
        } else {
          const dieIds: number[] = [];
          recoveryRoll(h, (i) => dieIds.push(i));
          action = { type: 'MANUAL_REROLL', dieIds };
        }
      }
      selected = action;
      if (spec || mode === 'clips' || mode === 'spar') moves[b.sequence] = action;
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
      if (spec && actor === 'opponent' && b.status(actor).stage === 'play') {
        const board = b.inspect(actor).board;
        for (const p of battlePlays(board)) {
          const value = canonicalPlayPreview(board,p.hand,p.dieIds,0,p.qualificationClaims).score;
          if (value > best) best = value;
          if (p.hand === spec.hand) {
            offered = true;
            if (value > possible) possible = value;
          }
        }
      }
      if (team) {
        const r = b.request();
        const decision = planNpc(r.observation, r.config);
        selected = decision.action;
        b.accept({request:r.request,decision});
      } else {
        selected = planNpc(observeBattle(b), launch.controller).action;
        expect(b.submit(b.command(selected)).error).toBeFalsy();
      }
    }
    const delta = lead(),
      attack = (delta - before) * (home ? 1n : -1n),
      total = (delta - start) * (home ? 1n : -1n);
    if (spec) stats.push([actor, turns, selected.type === 'PLAY' ? selected.hand : selected.type, attack, delta, best, offered, possible, stand]);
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
          goal: goal ?? s.battleJournal!.pending!.terms!.referenceGoal, spec, stats, study,
          hands: spec && b.events.flatMap(row => row.events.filter(e => e.type === 'HAND_SCORE_FINALIZED')
            .map(e => [row.participantId, e.hand, e.amount])),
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

const study = process.env.G3_STUDY;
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
                mode === 'teamReply' ? 'Wanderer' : build === 'hunter'
                  ? 'Hunter'
                  : ['aided', 'student', 'graduated', 'teamTraining'].includes(build)
                    ? 'Wanderer'
                    : undefined,
                ch,
              );
      equipReview(s, ch, build);
      const launch = guardianLaunch(s);
      const actual = s.chapterPlans[ch]!.kingdom!;
      if (study === 'mixed') {
        play(s,launch,actual,ch,build,index,'mixed',33);
        return;
      }
      // Reproduce the earlier studies from their original graduated baseline.
      launch.offer.opponent = graduatedKing(s.seed,ch).opponent;
      if (study) {
        if (study === 'first') launch.offer.first = 'opponent';
        for (const model of study === 'first' ? ['A'] : mode === 'rescue' ? ['C','D'] : ['A','B','C','D'])
          play(cloneGameState(s),structuredClone(launch),actual,ch,build,index,model,33);
        return;
      }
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
    if (mode === 'teamReply') {
      for (const id of ['draconian', 'vassalized'] as const)
        for (let i = 0; i < 20; i++) match(id, 2, 'grace', i);
      return;
    }
    if (mode === 'rescue') {
      for (let i=0; i<10; i++) match('militant', 2, 'teamTraining', i);
      return;
    }
    if (mode === 'sensitivity') {
      for (const id of ['clockwork','militant','hypnotized'] as const)
        for (let i=0;i<10;i++) match(id,1,i%2?'starter':'training',i);
      return;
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
      for (const ch of study ? [6, 10, 16] : [6, 10, 15, 16, 20, 25, 30, 50]) {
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

test('a seeded King can force a human response and win through accepted actions', () => {
  const s = equipReview(guardCamp('clockwork', 7), 1, 'starter');
  const l = guardianLaunch(s);
  const untouched = cloneGameState(s);
  specialize(l, 'clockwork', 'D');
  const b = openEncounter(s, l).battle;
  if (b instanceof TeamBattle) throw Error('Expected a solo battle');
  const submit = (a: BattleAction) => expect(b.submit(b.command(a)).error).toBeFalsy();
  submit({type:'PLAY', hand:'chance', dieIds:[0,1,2,3,4]});
  const action = planNpc(observeBattle(b),l.controller).action;
  expect(action).toMatchObject({type:'PLAY',hand:'smallStraight'});
  submit(action);
  expect(b.difference).toBe(-286n);
  expect(b.active).toBe('human');
  expect(b.lastStand).toBe(true);
  submit({type:'PLAY', hand:'threeKind', dieIds:[0,1,4]});
  submit({type:'PLAY', hand:'fives', dieIds:[0,1]});
  expect(b.result).toMatchObject({outcome:'defeat',reason:'knockout'});
  expect(guardianLaunch(untouched).offer.opponent.levels?.smallStraight).toBe(1);
});

test.each(KINGDOM_IDS)('specialization is local, deterministic and size legal for %s', id => {
  for (const ch of [1, 2, 3, 4, 5, 6, 10, 16, 100, 250].filter(n => n >= guardian(id).chapter)) {
    const s = equipReview(guardCamp(id,0,undefined,ch), ch, 'starter');
    const adopted = guardianLaunch(s);
    const baseline = structuredClone(adopted);
    baseline.offer.opponent = graduatedKing(s.seed,ch).opponent;
    const expected = structuredClone(baseline);
    if (ch >= 2) {
      const model = ['hypnotized','corrupted','militant'].includes(id) ? 'C' : 'D';
      const {hand,level} = specialize(expected,id,model);
      const gear = adopted.offer.opponent;
      expected.offer.opponent.signature = {kingdom:id, hand};
      expect(gear.hands).toContain(hand);
      expect(handMultiplier(hand,gear.levels![hand]!)).toBe(handMultiplier(hand,level));
      expect(gear.inventory.roster.length).toBeGreaterThanOrEqual(HANDS[hand].size ?? 1);
      for (const die of Object.values(gear.inventory.instances))
        expect(availableRanks(die)).toEqual(expect.arrayContaining([1,2,3,4,5,6]));
    }
    expect(adopted).toEqual(expected);
    const budget = (l: Launch) => l.offer.opponent.hands.reduce((n,h) => n+(l.offer.opponent.levels?.[h]??1)-1,0);
    for (const model of ['A','B','C','D']) {
      const l = structuredClone(baseline);
      const info = specialize(l,id,model);
      expect(specialize(structuredClone(baseline),id,model)).toEqual(info);
      if (model === 'A') expect(l).toEqual(baseline);
      else expect(info.available).toBe(true);
      if (model === 'B') expect(budget(l)).toBe(budget(baseline));
      expect(l.offer.opponent.inventory).toEqual(baseline.offer.opponent.inventory);
      expect(l.controller).toEqual(baseline.controller);
    }
    expect(guardianLaunch(s)).toEqual(adopted);
  }
});

test('unmodified graduated King can win a controlled low-scoring response', () => {
  const s = equipReview(guardCamp('hypnotized',4),1,'starter');
  const launch = guardianLaunch(s);
  const b = openEncounter(s,launch).battle;
  if (b instanceof TeamBattle) throw Error('Expected solo');
  let threatened = false;
  for(let n=0;n<50 && !b.result;n++){
    let a: BattleAction;
    if(b.active==='human'){
      threatened ||= b.lastStand;
      const h = b.inspect('human').board;
      const choices = battlePlays(h).map(p=>({p,score:b.preview('human',p.hand,p.dieIds,p.qualificationClaims).movement}));
      choices.sort((x,y)=>Number(x.score-y.score));
      const dieIds:number[]=[];
      if (!choices.length) recoveryRoll(h,i=>dieIds.push(i));
      a = b.status('human').stage==='recovery' ? {type:'DECLINE_RECOVERY'} :
        choices[0]?.p ?? {type:'MANUAL_REROLL',dieIds};
    } else a=planNpc(observeBattle(b),launch.controller).action;
    expect(b.submit(b.command(a)).error).toBeFalsy();
  }
  expect([b.endZone, b.result?.humanScore, b.result?.opponentScore]).toEqual([132n, 47n, 181n]);
  expect(threatened).toBe(true);
  expect(b.result).toMatchObject({outcome:'defeat',reason:'knockout'});
});
