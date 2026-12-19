import { writeFileSync, appendFileSync } from 'node:fs';
const batch = Number(process.argv[2] || 0);
let part = batch;
const root = 'artifacts/phase-5b4d/simulations/';
const file = root + 'run' + batch + '.jsonl';
const api = async (p) => import('../../../' + root + 'api' + p + '.mjs');
const normal = await api(10);
writeFileSync(file, '');
function run(m, build, id, level, first, q, f, control = 'grid', pct = 10) {
  const s = m.authoredBattle(id, level, 'gear-' + part);
  s.seed = 'upgrade-' + part;
  s.first = first;
  m.equipHuman(s, build);
  s.referenceGoal = String(m.targetForRound(level === 5 ? 1 : 13, null, undefined, undefined, 17));
  if (control === 'zone') s.zone = '6400';
  if (control === 'ap') s.baseAP.human = 4;
  if (control === 'training') s.human.training = {};
  if (control === 'roster') s.human.dice = [[], [], [], [], []];
  if (control === 'gear') s.opponent.dice = s.opponent.dice.map(() => []);
  if (control.startsWith('paired')) {
    s.zone = control.endsWith('low') ? '100' : '1600';
    if (control.includes('flame')) s.flames = [{ type: 'minigun', investment: 50 }];
    if (control.includes('only')) s.human.hands = s.human.hands.filter((hand) => !m.leftHand(hand));
  }
  s.upgrades = { quicken: q, flurry: f };
  const b = new m.CompetitiveBattle(m.configuredBattle(s));
  const r = {
    build,
    id,
    level,
    first,
    q,
    f,
    control,
    pct,
    seed: part,
    zone: Number(b.endZone),
    turns: 0,
    actions: 0,
    humanTurns: 0,
    manual: 0,
    left: 0,
    right: 0,
    leftScore: 0,
    rightScore: 0,
    free: 0,
    stands: 0,
    saved: 0,
    threat: 0,
    refresh: 0,
    flurry: 0,
    unused: 0,
    postClaim: 0,
    minimum: 0,
    ms: [],
    maxPaid: 0,
    openingLoss: 0,
    normalActions: 0,
    normalTurns: 0,
    normalMax: 0,
  };
  const human = {
    profile: 'Hunter',
    tier: control === 'tier' ? 1 : 3,
    combat: { ...s.combat, character: 'Hunter', strategy: 'Rogue', personality: 'agile' },
  };
  const npc = { profile: id, tier: s.combat.tier, combat: s.combat };
  let remaining = 0,
    paid = 0;
  while (!b.result && r.actions < 140) {
    const o = m.observeBattle(b),
      player = o.actor === 'human',
      t = performance.now();
    const d = m.planNpc(o, player ? human : npc);
    let a = d.action;
    if (player && o.claimable && control === 'farm' && r.postClaim < 10) {
      const next = m.battlePlays(o.visible).sort((x, y) => y.dieIds.length - x.dieIds.length)[0];
      if (next) {
        a = next;
        r.postClaim++;
      }
    } else if (player && b.flurryAvailable && a.type === 'PLAY' && o.ap.remaining === 1) {
      // Prefer a refund when it keeps a second scoring option alive and survival isn't already secured.
      const picks = d.candidates
        .filter((p) => p.score > 0n && p.score * 100n < o.endZone * BigInt(pct))
        .sort((x, y) => Number(y.score - x.score));
      if (picks.length && (!o.required || d.expected < o.required) && o.lead + d.expected < o.endZone)
        a = picks[0].action;
    }
    r.ms.push(performance.now() - t);
    const result = b.submit(b.command(a));
    if (result.error) throw Error(JSON.stringify([r.build, id, a, result.error]));
    r.turns = o.turn;
    r.actions++;
    if (player) {
      remaining =
        o.ap.remaining -
        Number(['PLAY', 'MANUAL_REROLL', 'ACTIVATE_ITEM', 'ACTIVATE_LIGHTNING_STRIKE'].includes(a.type)) +
        Number(!!result.flurry);
      paid += o.ap.remaining + Number(!!result.flurry) - remaining;
      r.maxPaid = Math.max(r.maxPaid, paid);
      r.flurry += Number(!!result.flurry);
      for (const e of result.events) {
        if (e.type === 'SCORECARD_REFRESHED') r.refresh++;
        if (e.type !== 'HAND_SCORE_FINALIZED') continue;
        const k = m.leftHand(e.hand) ? 'left' : 'right';
        r[k]++;
        r[k + 'Score'] += Number(e.amount);
        if (k === 'right' && e.amount === 1n && q) r.minimum++;
        if (e.playSource === 'manual') r.manual++;
        else r.free++;
      }
      if (b.turn !== o.turn || b.result) {
        r.humanTurns++;
        if (!o.lastStand) {
          r.normalActions += paid;
          r.normalTurns++;
          r.normalMax = Math.max(r.normalMax, paid);
        }
        paid = 0;
        r.unused += remaining;
        if (o.lastStand) {
          r.stands++;
          if (b.result?.reason !== 'knockout') r.saved++;
        }
        if (o.turn === 1 && b.lastStand && b.active === 'opponent') r.threat = 1;
      }
    }
  }
  const h = b.inspect('human').board;
  r.gold = h.gold - s.human.gold;
  r.temper = h.temper - s.human.temper;
  r.rolls = s.human.rerolls - h.manualRerollsRemaining;
  r.vintage = h.dice.reduce(
    (a, d) => a + d.effects.reduce((x, e) => x + (e.persistent?.vintageAppreciation || 0), 0),
    0,
  );
  r.market = h.dice.reduce((a, d) => a + (d.blackMarketAppreciation || 0), 0);
  r.win = Number(b.result?.outcome === 'victory');
  r.ko = Number(b.result?.reason === 'knockout');
  r.openingLoss = Number(r.threat && r.ko && r.turns === 2);
  r.limit = Number(!b.result);
  appendFileSync(file, JSON.stringify(r) + '\n');
}
if (batch >= 3) {
  const thresholds = [await api(5), normal, await api(15)];
  for (part = 3 + (batch - 3) * 10; part < 13 + (batch - 3) * 10; part++) {
    for (const build of ['left', 'right', 'rogue'])
      for (const id of ['Hunter', 'Enforcer'])
        for (const first of ['human', 'opponent'])
          for (const z of ['low', 'high']) {
            const paired = 'paired-' + z;
            for (const q of [0, 1, 3, 5])
              for (const enabled of [false, true]) run(normal, build, id, 10, first, q, enabled, paired);
            for (const i of [0, 2]) run(thresholds[i], build, id, 10, first, 3, true, paired, 5 + i * 5);
            if (build === 'rogue' || build === 'right')
              for (const q of [0, 5])
                run(
                  normal,
                  build,
                  id,
                  10,
                  first,
                  q,
                  true,
                  'paired-' + (build === 'rogue' ? 'flame' : 'only') + '-' + z,
                );
          }
    console.log('paired', part);
  }
} else {
  for (const build of normal.humanBuilds) {
    for (const id of ['Wanderer', 'Police', 'Hunter', 'Enforcer'])
      for (const level of [5, 10])
        for (const first of ['human', 'opponent'])
          for (let q = 0; q <= 5; q++) for (const f of [false, true]) run(normal, build, id, level, first, q, f);
    console.log(build);
  }
  for (const pct of [5, 15]) {
    const m = await api(pct);
    for (const build of ['left', 'right', 'income', 'rogue'])
      for (const id of ['Hunter', 'Enforcer'])
        for (const first of ['human', 'opponent'])
          for (const q of [0, 1, 3, 5]) run(m, build, id, 10, first, q, true, 'threshold', pct);
  }
  for (const control of ['roster', 'training', 'ap', 'tier', 'gear', 'zone', 'farm'])
    for (const id of ['Hunter', 'Enforcer'])
      for (const first of ['human', 'opponent'])
        for (const build of ['rogue', 'income'])
          run(normal, build, id, 10, first, control === 'ap' ? 0 : 3, true, control);
}
