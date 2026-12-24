import { test, expect } from 'vitest';
import fs from 'node:fs';
import { recordedBefore, archive } from '../../tests/playtestReplay';
import { guardCamp } from './guardianFixture';
import { guardianLaunch, kingProfile } from './king';
import { reviewModel } from './guardianModels';
import { KINGDOM_IDS, guardian, type KingdomId } from '../game/kingdoms';
import { TeamBattle } from '../game/teamBattle';
import { openEncounter } from '../game/battlePersistence';
import { planNpc } from '../game/npcController';
import { observeBattle } from '../game/npcObservation';
import { battlePlays, recoveryRoll } from '../game/battleAvailability';

import type { BattleAction } from '../game/battle';
import { cloneGameState } from '../game/ledger';
import { placeFlameInstance, recalculateMaxCharge } from '../game/flames';
import { rosterDice, syncActiveDiceProjection } from '../game/inventory';
import { createDieEffect } from '../game/specialDice';
import { HAND_IDS, leftHand } from '../game/hands';
import { unlockFixtureShop } from './kingdoms/fixtures';
import type { GameState } from '../game/types';

function buildCamp(id: KingdomId, ch: number, build: string, index: number) {
  if (build === 'archive') return recordedBefore(ch === 1 ? 85 : 239);
  const aided = build === 'aided' || build === 'solo';
  const s = guardCamp(id, index, aided ? 'Wanderer' : undefined, ch);
  if (build === 'solo') s.quests!.favor.pilgrim = 0;
  s.rulesRevision = 23;
  if (build === 'starter' || aided) return s;
  const level = ch + 2;
  for (const h of HAND_IDS) {
    const specialized = build === 'left' || build === 'right';
    s.handLevels[h] = specialized ? (leftHand(h) === (build === 'left') ? 2 * level : 1) : level;
  }
  if (ch >= 3) {
    for (const [i, d] of rosterDice(s).entries()) {
      d.effects = [createDieEffect(d.id, 'basic', Math.ceil(ch / 2))];
      if (i === 0) d.effects.push(createDieEffect(d.id, 'weighted', 2));
      if (i === 1) d.effects.push(createDieEffect(d.id, 'bonus', Math.ceil(ch / 5)));
    }
    syncActiveDiceProjection(s);
  }
  if (build === 'charge' || build === 'extreme') placeFlameInstance(s, 'thirdRail', 100);
  if (build === 'heart' || build === 'extreme') {
    s.lives = 1;
    placeFlameInstance(s, 'epinephrine', 100);
  }
  if (build === 'left' || build === 'extreme') {
    s.shop!.diePurchased = true;
    placeFlameInstance(s, 'punchCard', 100);
    s.battleUpgrades = { quicken: build === 'extreme' ? 5 : 2, flurry: true };
  }
  recalculateMaxCharge(s);
  unlockFixtureShop(s);
  return s;
}

function play(s: GameState, id: KingdomId, ch: number, build: string, model: string) {
  const launch = guardianLaunch(s);
  launch.offer.opponent = kingProfile(s.seed, ch).opponent;
  reviewModel(launch, model, id);
  const b = openEncounter(s, launch).battle;
  const team = b instanceof TeamBattle;
  const zone = team ? b.zone : b.endZone;
  let turns = 0,
    sign = 0,
    changes = 0,
    last = 0,
    stands = 0,
    recoveries = 0,
    counters = 0,
    refresh = 0,
    tail = 0;
  let prevStand = false;
  const lead = () => (team ? b.position('home').lead : b.difference);
  for (let i = 0; !b.result && i < 90; i++) {
    const actor = b.active!;
    const home = actor !== 'opponent';
    const stand = b.lastStand;
    if (b.turn !== turns) {
      turns = b.turn;
      if (stand) stands++;
      if (stand && prevStand && !team) counters++;
      prevStand = stand;
      if (b.status('opponent').stage === 'finished' || (!team && b.status('human').stage === 'finished'))
        tail++;
    }
    if (actor === 'human') {
      const h = b.inspect('human').board;
      const status = b.status('human');
      let action: BattleAction;
      if (status.dungeon) action = { type: 'UNLOCK_WARDEN_DIE', dieId: h.dice[0].id };
      else if (status.stage === 'recovery') action = { type: 'DECLINE_RECOVERY' };
      else if (h.chargeXMult > 1 && !h.chargeArmed && status.stage === 'play')
        action = { type: 'TOGGLE_CHARGE' };
      else {
        const options = battlePlays(h).map((p) => ({
          p,
          v: (team ? b.preview('human', p) : b.preview('human', p.hand, p.dieIds, p.qualificationClaims))
            .movement,
        }));
        options.sort((a, b) => Number(b.v - a.v));
        if (options.length) action = options[0].p;
        else {
          const dieIds: number[] = [];
          recoveryRoll(h, (id) => dieIds.push(id));
          action = { type: 'MANUAL_REROLL', dieIds };
        }
      }
      if (team) b.human(b.ticket(), action);
      else expect(b.submit(b.command(action)).error).toBeFalsy();
    } else if (team) b.step();
    else expect(b.submit(b.command(planNpc(observeBattle(b), launch.controller).action)).error).toBeFalsy();
    const delta = lead();
    const next = delta > 0n ? 1 : delta < 0n ? -1 : 0;
    if (next && next !== sign) {
      if (sign) changes++;
      last = turns;
      sign = next;
    }
    if (stand && (home ? delta : -delta) > -zone && (b.result || b.turn !== turns)) recoveries++;
  }
  for (const row of b.events) refresh += row.events.filter((e) => e.type === 'SCORECARD_REFRESHED').length;
  const r = b.result;
  const out = {
    id,
    ch,
    build,
    model,
    seed: s.seed,
    turns,
    changes,
    last,
    stands,
    recoveries,
    counters,
    refresh,
    tail,
    zone: String(zone),
    human: String(b.inspect('human').board.score),
    king: String(b.inspect('opponent').board.score),
    ally: team ? String(b.inspect('ally').board.score) : '0',
    delta: String(lead()),
    outcome: r?.outcome ?? 'open',
    reason: r?.reason ?? 'open',
  };
  console.log((build === 'silence' ? 'G1SILENT ' : 'G1ROW ') + JSON.stringify(out));
}

test.skipIf(!process.env.G1_STUDY)(
  'matched Guardian models on disposable Camps',
  () => {
    const match = (id: KingdomId, ch: number, build: string, index = 0) => {
      const camp = buildCamp(id, ch, build, index);
      for (const m of 'ABCDE') play(cloneGameState(camp), id, ch, build, m);
    };
    if (fs.existsSync(archive)) {
      match('clockwork', 1, 'archive');
      match('militant', 2, 'archive');
    }
    if (process.env.G1_STUDY === 'pilot') return;
    for (const id of KINGDOM_IDS) {
      if (guardian(id).chapter === 1) for (const build of ['starter', 'training']) match(id, 1, build);
      for (const n of [0, 1]) {
        match(id, 3, 'balanced', n);
        const quiet = buildCamp(id, 3, 'balanced', n);
        quiet.specialOfferEffects.silence = true;
        play(quiet, id, 3, 'silence', 'A');
      }
    }
    for (const ch of [2, 5, 10, 15, 20, 30]) {
      for (const [i, build] of (ch === 2
        ? ['training', 'heart']
        : ['left', 'right', 'heart', 'charge', 'extreme']
      ).entries())
        match(ch === 2 ? 'militant' : KINGDOM_IDS[(ch + i) % 7], ch, build);
    }
    for (const build of ['solo', 'aided']) match('militant', 3, build);
  },
  300000,
);
