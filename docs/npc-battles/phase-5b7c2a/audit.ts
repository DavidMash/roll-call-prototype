// Offline only. See README for bounds and assumptions.
import { writeFileSync, readFileSync, appendFileSync } from 'node:fs';
import { targetForRound } from '../../../src/game/goals';
import { handMultiplier, HANDS } from '../../../src/game/hands';
import { generateCombat, combatProfiles } from '../../../src/game/combatProfiles';
import { finalizeExactScore } from '../../../src/game/scoreMath';
import { authoredBattle, configuredBattle, equipHuman } from '../../../src/dev/battleFixtures';
import { CompetitiveBattle, actionCost } from '../../../src/game/battle';
import { observeBattle } from '../../../src/game/npcObservation';
import { planNpc } from '../../../src/game/npcController';
const dir = 'artifacts/phase-5b7c2a/';
const profiles = Object.keys(combatProfiles) as (keyof typeof combatProfiles)[];
const chapters = [1, 2, 3, 5, 10, 15, 20, 25, 30, 40, 50, 75, 100, 250, 500, 1000];
const goal = (c: number, r = 6, b = null) => targetForRound(c * 6 - 6 + r, b, undefined, 100n, 17);
const fmt = (x) =>
  Number(x) < 1e7
    ? String(x)
    : typeof x === 'bigint'
      ? String(x)[0] + '.' + String(x).slice(1, 5) + 'e' + (String(x).length - 1)
      : x.toExponential(4);
const table = (headers, rows) =>
  [headers, headers.map(() => '---'), ...rows].map((r) => '| ' + r.join(' | ') + ' |').join('\n') + '\n';
const report = (name, s) => writeFileSync(dir + name + '.md', s);
const levels = [1, 2, 5, 10, 20, 30, 50, 100, 250, 500, 1000, 10000, 100000, 1000000];
function math() {
  let s =
    '# Numerical evidence\n\nNeutral R1, R4, R5 and R6, modified R3 and Harvest. Last column compares neutral R6 to previous row. Scientific Goal mantissas truncated.\n\n';
  s += table(
    ['Chapter', 'First', 'Middle', 'Last ordinary', 'Reference', 'Bank/Vault', 'Harvest', 'Ratio'],
    chapters.map((c, i) => [
      c,
      ...[1, 4, 5, 6].map((r) => fmt(goal(c, r))),
      fmt(goal(c, 3, 'quickdraw')),
      fmt(goal(c, 6, 'marathon')),
      i ? (Number((goal(c) * 1000n) / goal(chapters[i - 1])) / 1000).toPrecision(6) : '–',
    ]),
  );
  const hands = [
    'ones',
    'pair',
    'miniStraight',
    'threeKind',
    'smallStraight',
    'fullHouse',
    'fourKind',
    'largeStraight',
    'fiveKind',
    'xlStraight',
    'sixKind',
  ];
  s +=
    '\n## Engine MULT by starting factor\n\n' +
    table(
      ['Training', ...hands.map((h) => HANDS[h].startingMultiplier)],
      levels.map((l) => [l, ...hands.map((h) => handMultiplier(h, l))]),
    );
  s +=
    '\n## Marginal MULT and isolated calls\n\n' +
    table(
      ['Training', 'Δ Ones', 'Δ Five Kind', 'µs/call Ones', 'Quarter precision possible'],
      levels.map((l) => {
        const n = Math.min(1000, Math.ceil(1e6 / l)),
          start = performance.now();
        let m = 0;
        for (let j = 0; j < n; j++) m = handMultiplier('ones', l);
        const micros = ((performance.now() - start) * 1000) / n;
        return [
          l,
          ...['ones', 'fiveKind'].map((h) => handMultiplier(h, l + 1) - handMultiplier(h, l)),
          micros.toFixed(2),
          Number.isSafeInteger(m * 4) ? 'yes' : 'no',
        ];
      }),
    );
  s +=
    '\n## First Training level reaching the indicated share\n\nSixes on one 6, and Five Kind on 330 PIPS (five deployed Tank III sixes). Binary search uses engine MULT and final rounding through 10,000. Tilde marks continuous estimates beyond that.\n\n';
  s += table(
    ['C', '6 at 10%', '6 at 100%', '330 at 10%', '330 at 100%'],
    chapters.map((c) => [
      c,
      ...[6, 330].flatMap((p) =>
        [10n, 1n].map((d) => {
          const h = p === 6 ? 'sixes' : 'fiveKind',
            g = goal(c),
            ok = (l) => finalizeExactScore(1n, p, handMultiplier(h, l), 1).finalScore * d >= g;
          if (!ok(10000))
            return (
              '~' +
              (
                6 *
                  10 **
                    ((Math.log10(Number(String(g).slice(0, 10))) +
                      Math.max(0, String(g).length - 10) -
                      Math.log10(p * Number(d) * HANDS[h].startingMultiplier)) /
                      3.3) -
                5
              ).toExponential(2)
            );
          let a = 1,
            b = 10000;
          while (a < b) {
            const mid = (a + b) >> 1;
            if (ok(mid)) b = mid;
            else a = mid + 1;
          }
          return a;
        }),
      ),
    ]),
  );
  s +=
    '\n## Analytical sensitivity, one component at a time\n\nBasic at rank 6, Bonus and deployed Tank increases (Basic includes natural face), maximum Weighted ratio before exclusions, Clockwork advances, Magic/Chameleon uses and potential extra Double Time occurrences. The last columns are counts, never expanded by this calculation.\n\n';
  s += table(
    ['L', 'Basic total', 'Bonus +', 'Tank +', 'Weight', 'Clock', 'Uses', 'Extra'],
    [1, 2, 3, 5, 10, 20, 50, 100, 250, 1000].map((l) => [
      l,
      6 * l,
      4 * l,
      20 * l,
      (1 + (4 * l) / (l + 2)).toFixed(3),
      3 * l,
      l,
      l,
    ]),
  );
  s +=
    '\n## Equipment examples\n\nSeed c2a. L≤30 generated. Later rows provisional D. Each comma separates Dice, + denotes a Forge. Focus T before specialist, then rerolls.\n\n';
  for (const p of profiles)
    s +=
      '\n### ' +
      p +
      '\n\n' +
      table(
        ['L', 'Equipment', 'T', 'RR'],
        [1, 5, 10, 20, 30, 50, 100, 250].map((l) => {
          const g = generateCombat(p, Math.min(30, l), 'c2a');
          const t = Object.values(g.training).sort((a, b) => b - a)[1] ?? 1;
          return [
            l,
            (l > 30 ? proposal(p, l).dice : g.dice)
              .map((d) => d.map((e) => e.join(' ')).join('+'))
              .join(', '),
            l > 30 ? proposal(p, l).t : t,
            g.rerolls,
          ];
        }),
      );
  report('numbers', s);
}
function proposal(p, l) {
  const i = profiles.indexOf(p),
    k = Math.min(4, Math.floor((l - 30) / 20)),
    v = 2 ** k;
  const t = [9, 14, 24, 7][i] * v,
    a = 4 * v;
  const dice = [
    [
      [
        ['basic', a],
        ['weighted', 2],
      ],
      [['basic', a]],
      [['weighted', 2]],
      [['clockwork', 1]],
      [['basic', a]],
    ],
    [
      [
        ['weighted', 4],
        ['basic', a],
      ],
      [
        ['weighted', 4],
        ['basic', a],
      ],
      [['clockwork', 3]],
      [
        ['basic', a],
        ['magic', 2],
      ],
      [['basic', a]],
    ],
    [
      [
        ['magic', 3],
        ['bonus', v],
      ],
      [
        ['chameleon', 3],
        ['basic', a],
      ],
      [
        ['clockwork', 3],
        ['bonus', v],
      ],
      [
        ['weighted', 3],
        ['basic', a],
      ],
    ],
    [
      [['bootleg', 1]],
      [['bootleg', 1]],
      [['bootleg', 1]],
      [['bootleg', 1]],
      [
        ['tank', 3 * v],
        ['basic', v],
      ],
    ],
  ][i];
  return { dice, t };
}
if (process.argv[2] === 'math') math();
if (process.argv[2] === 'tails') {
  const original = readFileSync(dir + 'sample.jsonl', 'utf8')
    .trim()
    .split('\n')
    .map((x) => JSON.parse(x));
  const tails = original.filter((x) => x.reason === 'limit');
  if (tails.length !== 38) throw Error('Unexpected sample');
  const out = dir + 'tails.jsonl';
  writeFileSync(out, '');
  for (const x of tails)
    appendFileSync(
      out,
      JSON.stringify(fight(x.profile, x.c, x.build, x.first, x.seed, x.model, x.l, 160)) + '\n',
    );
}
if (process.argv[2] === 'report') {
  const ds = readFileSync(dir + 'sample.jsonl', 'utf8')
    .trim()
    .split('\n')
    .map((x) => JSON.parse(x));
  const rows = [];
  for (const c of [1, 5, 10, 20, 30, 50])
    for (const model of c === 50 ? ['current', 'D'] : ['current']) {
      const r = ds.filter((x) => x.c === c && x.build === 'developed' && x.model === model);
      const mean = (k) => Math.round(r.reduce((a, x) => a + x.human[k], 0) / r.length);
      rows.push([
        c,
        model,
        mean('points'),
        mean('open'),
        ...profiles.map((p) => r.filter((x) => x.profile === p && x.winner === 'opponent').length),
        r.filter((x) => x.human.open >= Number(goal(c))).length,
        r.filter((x) => x.opponent.open >= Number(goal(c))).length,
      ]);
    }
  let s =
    '# Scaling cross-checks\n\nDeveloped fixture, eight matches per NPC per row. Means over 32 battles, wins by NPC and opening totals ≥ G by side.\n\n' +
    table(['C', 'Model', 'Player total', 'Opening', ...profiles, 'Player ≥ G', 'NPC ≥ G'], rows);
  const baseline = handMultiplier('fiveKind', 7) * 330;
  s +=
    '\n## Attack model comparison\n\nFive sixes, all deployed. A–D rounded to scores. Last column is analytical Training to maintain the L30 share.\n\n';
  s += table(
    ['L', 'Reference', 'A', 'B', 'C', 'D', 'Goal-linked T'],
    [30, 40, 50, 75, 100, 250, 500, 1000].map((l) => {
      const r = l / 30,
        t = Math.round(7 * r),
        k = Math.round(3 * r),
        v = Math.min(4, Math.floor((l - 30) / 20)),
        a = 2 ** v;
      const score = (m, p) => fmt(finalizeExactScore(1n, p, handMultiplier('fiveKind', m), 1).finalScore);
      return [
        l,
        fmt(goal(l)),
        score(t, 330),
        score(7, 30 + 100 * k),
        score(t, 30 + 100 * k),
        score(7 * a, l === 30 ? 330 : 330 * a),
        (6 * (baseline / 2640) ** (1 / 3.3) * 1.26 ** ((6 * (l - 30)) / 3.3) - 5).toPrecision(5),
      ];
    }),
  );
  s +=
    '\n## Independent levels and relative raw difficulty\n\nEach cell is effective level and log10 of raw G(level)/G(Chapter). Rates are minimum, natural and maximum.\n\n';
  s += table(
    ['C', ...profiles],
    chapters.map((c) => [
      c,
      ...profiles.map((p) =>
        [0.5, p === 'Wanderer' ? 0.75 : 1, 1.5]
          .map((g) => {
            const l = Math.floor((p === 'Enforcer' ? 2 : 1) + g * (c - 1));
            return l + ' (' + ((l - c) * 6 * Math.log10(1.26)).toFixed(1) + ')';
          })
          .join(' / '),
      ),
    ]),
  );
  report('models', s);
}

function formation(tank, copy, extra = [], training = 1) {
  const f = authoredBattle('Enforcer', 30, 'c2a');
  f.first = 'opponent';
  f.zone = f.referenceGoal = '1' + '0'.repeat(60);
  f.opponent.dice = [...Array.from({ length: 4 }, () => [['bootleg', copy]]), [['tank', tank], ...extra]];
  f.opponent.ranks = [6, 6, 6, 6, 6];
  f.opponent.training = { fiveKind: training };
  const b = new CompetitiveBattle(configuredBattle(f));
  const go = (a) => {
    const r = b.submit(b.command(a));
    if (r.error) throw Error(r.error);
    return r.events;
  };
  const dieIds = [0, 1, 2, 3, 4];
  for (const dieId of dieIds) go({ type: 'DEPLOY_TANK', dieId });
  const preview = b.preview('opponent', 'fiveKind', dieIds).score;
  const start = performance.now();
  const ev = go({ type: 'PLAY', hand: 'fiveKind', dieIds });
  const ms = performance.now() - start;
  const snap = b.serialize(),
    then = performance.now(),
    restored = CompetitiveBattle.restore(snap);
  if (restored.difference !== b.difference || preview !== -b.difference) throw Error('parity');
  const replay = performance.now() - then;
  return [
    tank,
    copy,
    extra.flat().join(' ') || '–',
    training,
    String(-b.difference),
    ev.length,
    JSON.stringify(ev, (_, x) => (typeof x === 'bigint' ? String(x) : x)).length,
    ms.toFixed(2),
    JSON.stringify(snap).length,
    replay.toFixed(2),
  ];
}
if (process.argv[2] === 'report') {
  const data = readFileSync(dir + 'sample.jsonl', 'utf8')
    .trim()
    .split('\n')
    .map((x) => JSON.parse(x));
  if (data.length !== 768) throw Error('Incomplete matrix');
  const balanced = data.filter((x) => x.build === 'balanced');
  const rows = (ds, side) => {
    const sum = (k) => ds.reduce((s, x) => s + x[side][k], 0);
    const avg = (key, den = ds.length) => (den ? (sum(key) / den).toFixed(1) : '–');
    const rate = (k) => ds.filter(k).length;
    const w = (f) => rate((x) => x.first === f && x.winner === side);
    return [
      ds.length,
      w(side) + '/' + w(side === 'human' ? 'opponent' : 'human'),
      avg('manual', sum('plays')),
      avg('points', sum('turns')),
      avg('open'),
      Math.max(...ds.map((x) => x[side].max)),
      (sum('points') / (sum('turns') || 1) / Number(goal(ds[0].c))).toExponential(2),
      sum('spent') + '/' + sum('budget'),
      sum('refresh'),
      sum('recovered') + '/' + sum('ls'),
      sum('five'),
      (ds.reduce((a, x) => a + x.turns, 0) / ds.length).toFixed(1),
      avg('ms', sum('turns')),
    ];
  };
  const head = [
    'N',
    'W first/second',
    'per Play',
    'per turn',
    'opening',
    'peak',
    'turn/G',
    'AP',
    'renew',
    'saved/LS',
    '5K',
    'length',
    'ms/turn',
  ];
  let s =
    '# Battle evidence\n\n' +
    table(
      ['NPC', 'C', 'L', 'model', ...head],
      profiles.flatMap((p) =>
        [1, 5, 10, 20, 30, 50, 51].map((j) => {
          const r = balanced.filter(
            (x) => x.profile === p && x.c === Math.min(j, 50) && x.model === (j === 51 ? 'D' : 'current'),
          );
          return [p, r[0].c, r[0].l, r[0].model, ...rows(r, 'opponent')];
        }),
      ),
    );
  s +=
    '\n## Synthetic player, C10\n\n' +
    table(
      ['Build', ...head],
      [...new Set(data.map((x) => x.build))].map((b) => [
        b,
        ...rows(
          data.filter((x) => x.c === 10 && x.build === b),
          'human',
        ),
      ]),
    );
  s +=
    '\n## End reasons across the full matrix\n\n' +
    table(
      ['Reason', 'Count'],
      [...new Set(data.map((x) => x.reason))].map((r) => [r, data.filter((x) => x.reason === r).length]),
    );
  s +=
    '\n## Controlled matching sixes\n\n' +
    table(
      [
        'Tank',
        'Copy',
        'Primary Forge',
        'Training',
        'Score',
        'Events',
        'Event chars',
        'ms',
        'Save chars',
        'Restore ms',
      ],
      [
        ...[1, 2, 3, 5, 10, 20, 50, 100, 250, 1000].map((x) => formation(x, 1)),
        formation(3, 2),
        formation(3, 3),
        ...['basic', 'workout', 'bonus', 'kingpin', 'teamPlayer'].map((e) => formation(3, 1, [[e, 2]])),
        formation(3, 2, [['kingpin', 2]]),
        formation(3, 1, [], 100),
        formation(3, 1, [], 1000),
        formation(3, 1, [], 10000),
      ],
    );
  report('battles', s);
}
function fight(profile, c, build, first, seed, model = 'current', l = c, limit = 48) {
  const f = authoredBattle(profile, Math.min(l, 30), seed);
  f.seed = seed;
  f.first = first;
  f.zone = f.referenceGoal = String(goal(c));
  if (build !== 'extreme') equipHuman(f, build);
  if (build === 'rogue') f.upgrades = { quicken: 3, flurry: true };
  if (build === 'trained') f.human.training = Object.fromEntries(f.human.hands.map((h) => [h, 15]));
  if (build === 'developed') {
    equipHuman(f, 'right');
    f.human.training = Object.fromEntries(f.human.hands.map((h) => [h, Math.min(c * 2, 60)]));
    f.flames = [{ type: 'ultimate', investment: 100 }];
  }
  if (build === 'flame') {
    equipHuman(f, 'income');
    f.flames = [
      { type: 'fatCat', investment: 100 },
      { type: 'vineyard', investment: 100 },
    ];
  }
  if (build === 'extreme') {
    f.human.dice = Array.from({ length: 5 }, () => [
      ['basic', 10],
      ['kingpin', 2],
    ]);
    f.human.training = Object.fromEntries(f.human.hands.map((h) => [h, 30]));
  }
  if (model === 'D') {
    const { dice, t } = proposal(profile, l);
    f.opponent.dice = dice;
    for (const h of f.opponent.hands)
      f.opponent.training[h] = combatProfiles[profile].preferred.includes(h) ? t : Math.ceil(t / 4);
  }
  const b = new CompetitiveBattle(configuredBattle(f));
  const stats = () => ({
    turns: 0,
    plays: 0,
    manual: 0,
    points: 0,
    open: 0,
    max: 0,
    refresh: 0,
    ls: 0,
    recovered: 0,
    five: 0,
    spent: 0,
    budget: 0,
    events: 0,
    ms: 0,
  });
  const sides = { human: stats(), opponent: stats() };
  let turn = -1;
  while (!b.result && b.sequence < limit) {
    const id = b.active,
      r = sides[id],
      ls = b.lastStand;
    if (turn !== b.turn) {
      turn = b.turn;
      r.turns++;
      r.budget += b.ap.starting;
      r.ls += +ls;
    }
    const start = performance.now();
    const { action } = planNpc(
      observeBattle(b),
      id === 'human' ? { profile: 'Hunter', tier: 2 } : { profile, tier: f.combat.tier, combat: f.combat },
    );
    r.ms += performance.now() - start;
    const before = b.difference;
    const res = b.submit(b.command(action));
    if (res.error) throw Error(res.error);
    const delta = Math.abs(Number(b.difference - before));
    r.points += delta;
    r.max = Math.max(delta, r.max);
    if (r.turns === 1) r.open += delta;
    r.plays += +(action.type === 'PLAY');
    r.manual += Number(
      res.events.find((e) => e.type === 'HAND_SCORE_FINALIZED' && e.playSource === 'manual')?.amount ?? 0,
    );
    r.five += +(action.type === 'PLAY' && action.hand === 'fiveKind');
    r.spent += actionCost(action);
    r.budget += +!!res.flurry;
    r.events += res.events.length;
    r.refresh += res.events.filter((e) => e.type === 'SCORECARD_REFRESHED').length;
    if (ls && (b.result || b.turn !== turn) && (id === 'human' ? b.difference : -b.difference) > -b.endZone)
      r.recovered++;
  }
  return {
    profile,
    c,
    l,
    build,
    first,
    seed,
    model,
    ...sides,
    actions: b.sequence,
    turns: b.turn,
    reason: b.result?.reason ?? 'limit',
    winner: b.result ? (b.result.outcome === 'victory' ? 'human' : 'opponent') : 'open',
  };
}

if (['pilot', 'sample'].includes(process.argv[2])) {
  const out = dir + process.argv[2] + '.jsonl';
  writeFileSync(out, '');
  const pilot = process.argv[2] === 'pilot';
  for (const p of profiles)
    for (const c of pilot ? [1] : [1, 5, 10, 20, 30, 50]) {
      for (const build of c === 10
        ? [
            'basic',
            'balanced',
            'income',
            'trained',
            'right',
            'left',
            'free',
            'rogue',
            'forged',
            'flame',
            'extreme',
            'developed',
          ]
        : ['balanced', 'developed']) {
        for (const first of ['human', 'opponent'])
          for (let i = 0; i < (pilot ? 1 : 4); i++) {
            const l = Math.floor((p === 'Enforcer' ? 2 : 1) + (c - 1) * (p === 'Wanderer' ? 0.75 : 1));
            for (const m of c === 50 ? ['current', 'D'] : ['current'])
              appendFileSync(out, JSON.stringify(fight(p, c, build, first, 'c2a-' + i, m, l)) + '\n');
          }
      }
    }
}
