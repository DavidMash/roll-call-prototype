import * as m from '../../../artifacts/phase-5b4c/api.mjs';
import { appendFileSync, writeFileSync } from 'node:fs';
const path = 'artifacts/phase-5b4c/battles.jsonl';
writeFileSync(path, '');
const names = ['Wanderer', 'Police', 'Hunter', 'Enforcer'];
const levels = [1, 3, 5, 10, 15, 20, 30];
const builds = ['basic', 'intermediate', 'forged'];
function run(id, l, build, seed, first, control = 'default', zone = 100) {
  const f = m.authoredBattle(id, l, 'gear-' + seed),
    combat = f.combat;
  f.zone = String(zone);
  f.seed = 'study-' + seed;
  f.first = first;
  if (build !== 'basic') {
    f.human.dice =
      build === 'intermediate'
        ? [[['basic', 2]], [['weighted', 2]], [['clockwork', 1]], [], []]
        : [
            [
              ['basic', 3],
              ['weighted', 2],
            ],
            [
              ['magic', 1],
              ['basic', 2],
            ],
            [['doubleTime', 1]],
            [['golden', 2]],
            [['kingpin', 1]],
          ];
    f.human.training = Object.fromEntries(f.human.hands.map((h) => [h, build === 'intermediate' ? 3 : 6]));
  }
  if (control === 'equipment') f.opponent.dice = f.opponent.dice.map(() => [['basic', 1]]);
  if (control === 'training') f.opponent.training = {};
  if (control === 'ap') f.baseAP.opponent = combat.character === 'Hunter' ? 1 : 2;
  if (control === 'intelligence') combat.tier = 1;
  if (control === 'personality') combat.personality = 'cautious';
  if (control === 'strategy') combat.strategy = 'Soldier';
  const b = new m.CompetitiveBattle(m.configuredBattle(f));
  const row = {
    id,
    zone,
    l,
    build,
    seed,
    first,
    control,
    actions: 0,
    turns: 0,
    plays: 0,
    rolls: 0,
    refresh: 0,
    stands: 0,
    recovery: 0,
    allStands: 0,
    allRecovery: 0,
    both: 0,
    normalTurns: 0,
    normalBoth: 0,
    normalScoredTwice: 0,
    standBoth: 0,
    fourSpent: 0,
    renew: 0,
    interruptions: 0,
    twice: 0,
    turnCount: 0,
    prep: 0,
    left: 0,
    leftPoints: 0,
    damage: 0,
    three: 0,
    four: 0,
    five: 0,
    formed: 0,
    early: 0,
    pressure: 0,
    hit: 0,
    hitSurvived: 0,
    attackStand: false,
    plan: [],
    peakAP: 0,
  };
  let paid = 0,
    scored = 0,
    assembled = false;
  while (!b.result && row.actions < 100) {
    const o = m.observeBattle(b),
      npc = o.actor === 'opponent',
      board = o.visible;
    const t = performance.now();
    const d = m.planNpc(o, npc ? { profile: id, tier: combat.tier, combat } : { profile: 'Police', tier: 2 });
    const ms = performance.now() - t,
      a = d.action;
    const t2 = performance.now();
    const r = b.submit(b.command(a));
    const resolution = performance.now() - t2;
    if (r.error) throw Error(JSON.stringify([id, l, seed, first, control, a, r.error]));
    row.turns = o.turn;
    row.actions++;
    if (npc) {
      row.plan.push([
        ms,
        d.legalPlays,
        d.evaluations,
        d.projections,
        d.groupForecasts.length,
        d.sequences.length,
        resolution,
      ]);
      const after = b.inspect(o.actor).board;
      row.peakAP = Math.max(row.peakAP, o.ap.starting);
      row.rolls += board.manualRerollsRemaining - after.manualRerollsRemaining;
      if (assembled && after.score > board.score && row.refresh) row.renew = 1;
      row.refresh += r.events.filter((e) => e.type === 'SCORECARD_REFRESHED').length;
      paid += d.apCost;
      if (d.formation?.locked === 5) {
        row.formed = 1;
        assembled = true;
      }
      if (a.type === 'PLAY') {
        scored++;
        row.plays++;
        const pts = Number(after.score - board.score);
        row.damage += pts;
        if (m.leftHand(a.hand)) {
          row.left++;
          row.leftPoints += pts;
        }
        if (a.hand === 'threeKind') row.three++;
        if (a.hand === 'fourKind') row.four++;
        if (a.hand === 'fiveKind') {
          row.five++;
          if (assembled && pts > row.hit) {
            row.hit = pts;
            row.hitSurvived = 0;
            row.attackStand = true;
          }
        }
        if (!assembled) row.early = 1;
        if (!assembled && d.pressure !== 'normal') row.pressure = 1;
        if (!assembled && (d.reason.startsWith('Abandon') || o.required > 0n)) row.interruptions = 1;
      }
    }
    if (!npc && row.attackStand && (b.result || b.turn !== o.turn)) {
      row.hitSurvived = +(b.result?.reason !== 'knockout' && (!b.result || b.result.outcome === 'victory'));
      row.attackStand = false;
    }
    if (b.result || b.turn !== o.turn) {
      if (o.lastStand) {
        row.allStands++;
        if (b.result?.reason !== 'knockout') row.allRecovery++;
      }
      if (npc) {
        row.turnCount++;
        if (!o.lastStand) {
          row.normalTurns++;
          if (paid >= 2) row.normalBoth++;
          if (scored >= 2) row.normalScoredTwice++;
        } else {
          if (paid >= 2) row.standBoth++;
          if (paid === 4) row.fourSpent++;
        }
        if (paid >= 2) row.both++;
        if (scored >= 2) row.twice++;
        if (!scored && !row.plays) row.prep++;
        if (o.lastStand) {
          row.stands++;
          if (b.result?.reason !== 'knockout') row.recovery++;
        }
        paid = 0;
        scored = 0;
      }
    }
  }
  row.limit = +!b.result;
  row.win = +(b.result?.outcome === 'defeat');
  row.ko = +(b.result?.reason === 'knockout');
  row.starter = +(row.win === (first === 'opponent' ? 1 : 0) && !row.limit);
  row.final = String(b.inspect('opponent').board.score);
  row.peer = String(b.inspect('human').board.score);
  appendFileSync(path, JSON.stringify(row) + '\n');
}
for (const id of names) {
  for (const l of levels)
    for (const build of builds)
      for (let s = 0; s < 6; s++) for (const first of ['human', 'opponent']) run(id, l, build, s, first);
  console.log(id, 'levels done');
}
for (const id of ['Hunter', 'Enforcer'])
  for (const c of ['equipment', 'training', 'ap', 'intelligence', 'personality', 'strategy']) {
    for (const build of builds)
      for (let s = 0; s < 6; s++) for (const first of ['human', 'opponent']) run(id, 10, build, s, first, c);
    console.log(id, c);
  }

for (const z of [100, 500, 2500, 5000]) {
  for (const build of builds)
    for (let seed = 0; seed < 20; seed++)
      for (const first of ['human', 'opponent']) run('Enforcer', 10, build, seed, first, 'formation', z);
  console.log('formation', z);
}
