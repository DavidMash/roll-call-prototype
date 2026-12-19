import { configuredBattle, fixtureSettings, type Preset } from '../../../src/dev/battleFixtures';
import { CompetitiveBattle } from '../../../src/game/battle';
import { planNpc, profiles, type Profile, type Tier } from '../../../src/game/npcController';
import { observeBattle } from '../../../src/game/npcObservation';
import { battlePlays } from '../../../src/game/battleAvailability';

const samples = Number(process.argv[2] ?? 8);
const cases: [string, Preset, Profile, Tier][] = [
  ...([1, 2, 3] as const).map(
    (t) => ['tier ' + t, 'Equal boards', 'Police', t] as [string, Preset, Profile, Tier],
  ),
  ...(['Wanderer', 'Enforcer'] as const).map(
    (p) => ['style ' + p, 'Equal boards', p, 2] as [string, Preset, Profile, Tier],
  ),
  ['Wanderer', 'Beginner opponent', 'Wanderer', 1],
  ['Police', 'Police-inspired', 'Police', 2],
  ['Enforcer', 'Enforcer-inspired', 'Enforcer', 3],
  ['Enforcer gear only', 'Enforcer-inspired', 'Police', 2],
];
const quant = (a: number[], q: number) => a.sort((x, y) => x - y)[Math.floor((a.length - 1) * q)];
for (const [group, preset, profile, tier] of cases) {
  const times: number[] = [],
    points: bigint[] = [],
    evaluated: number[] = [],
    wins = [0, 0];
  let hands = 0,
    rolls = 0,
    cycles = 0,
    exhausted = 0,
    guarantees = 0,
    smallChecks = 0,
    missedWins = 0,
    strategic = 0,
    pruned = 0,
    capped = 0;
  for (let seed = 0; seed < samples; seed++)
    for (const [i, first] of (['human', 'opponent'] as const).entries()) {
      const f = fixtureSettings(preset);
      f.seed = 'npc-study-' + seed;
      f.first = first;
      const config = configuredBattle(f);
      config.id = 'matched-npc-battle';
      const b = new CompetitiveBattle(config);
      for (let j = 0; j < 120 && !b.result; j++) {
        const o = observeBattle(b),
          op = b.active === 'opponent',
          start = performance.now();
        const d = planNpc(o, op ? { profile, tier } : { profile: 'Police', tier: profiles.Police.tier });
        if (op) {
          times.push(performance.now() - start);
          evaluated.push(d.evaluations);
          if (d.reason.startsWith('Secure')) guarantees++;
          if (d.action.type === 'PLAY') hands++;
          if (d.action.type === 'MANUAL_REROLL') rolls++;
          if (o.visible.dice.length <= 4 && d.action.type === 'PLAY') {
            const all = battlePlays(b.inspect(b.active).board);
            const scores = all.map((p) => b.preview(b.active, p.hand, p.dieIds, p.qualificationClaims).score);
            const max = scores.reduce((a, z) => (a > z ? a : z), 0n);
            smallChecks++;
            if (
              o.peerFinished &&
              max + o.visible.score > o.peerScore &&
              d.expected + o.visible.score <= o.peerScore
            )
              missedWins++;
            if (max > d.expected) {
              if (d.candidates.some((c) => c.score === max)) strategic++;
              else pruned++;
            }
          }
        }
        const r = b.submit(b.command(d.action));
        if (r.error) throw Error(JSON.stringify([group, seed, i, j, d.action, r.error]));
        if (op) cycles += r.events.filter((e) => e.type === 'SCORECARD_REFRESHED').length;
      }
      if (!b.result) capped++;
      if (b.result?.outcome === 'defeat') wins[i]++;
      if (b.status('opponent').stage === 'finished') exhausted++;
      points.push(b.inspect('opponent').board.score);
    }
  points.sort((a, b) => (a > b ? 1 : a < b ? -1 : 0));
  console.log(
    JSON.stringify({
      group,
      n: points.length,
      wins,
      score: [points[0], points[(points.length - 1) >> 1], points.at(-1)].map(String),
      hands,
      rolls,
      cycles,
      exhausted,
      guarantees,
      smallChecks,
      missedWins,
      strategic,
      pruned,
      capped,
      evalMedian: quant(evaluated, 0.5),
      ms: [0.5, 0.95, 1].map((q) => +quant(times, q).toFixed(2)),
    }),
  );
}

// A full seven-Die stress board, including compound scoring and a copied Kingpin.
for (const tier of [1, 2, 3] as const) {
  const times: number[] = [],
    evaluations: number[] = [];
  for (let i = 0; i < samples * 2; i++) {
    const f = fixtureSettings('Enforcer-inspired');
    f.seed = 'npc-stress-' + i;
    f.first = 'opponent';
    f.opponent.dice = [
      [['bootleg', 2]],
      [
        ['kingpin', 2],
        ['doubleTime', 2],
      ],
      [['weighted', 1]],
      [['clockwork', 1]],
      [['magnetic', 1]],
      [['chameleon', 1]],
      [['basic', 3]],
    ];
    const b = new CompetitiveBattle(configuredBattle(f)),
      o = observeBattle(b),
      start = performance.now();
    const d = planNpc(o, { profile: 'Police', tier });
    times.push(performance.now() - start);
    evaluations.push(d.evaluations);
  }
  console.log(
    JSON.stringify({
      group: 'seven Dice tier ' + tier,
      n: times.length,
      evalMedian: quant(evaluations, 0.5),
      ms: [0.5, 0.95, 1].map((q) => +quant(times, q).toFixed(2)),
    }),
  );
}
