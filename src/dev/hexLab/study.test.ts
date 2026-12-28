import { it, expect } from 'vitest';
import fs from 'node:fs';
import { Duel, defaults, builds, funding, type Options } from './model';
import { cards, signature } from './catalog';
const dir = 'artifacts/phase-7d3e3a/';
function run(o: Options) {
  const d = new Duel(o),
    b = d.b;
  let sign = 0,
    changes = 0,
    counter = 0,
    spent = 0,
    feed = 0,
    peak = 0,
    peakHand = '',
    dry = 0;
  const stands = [0, 0],
    saves = [0, 0],
    pips: Record<number, number> = {},
    hits: Record<number, number> = {},
    effects: Record<string, number> = {};
  const trace: string[] = [];
  const attribution: Record<string, number> = {};
  const openings = b.inspect('opponent').board.score.toString();
  const record = (key: string, value: number) => (attribution[key] = (attribution[key] ?? 0) + value);
  for (let i = 0; i < 80 && !b.result; i++) {
    const t = b.turn,
      stand = b.lastStand,
      side = Number(b.active === 'opponent');
    const walletBefore = b.inspect('human').board.gold;
    const { actor, action, events, bites, paid } = d.step();
    expect(paid).toBeLessThanOrEqual(walletBefore);
    if (side) expect(b.inspect('human').board.gold).toBe(walletBefore - paid + (b.result ? d.returned : 0));
    trace.push(
      actor[0] +
        (stand ? '!' : '') +
        (action.type === 'PLAY' ? action.hand : action.type) +
        ' ' +
        b.difference,
    );
    if (side) {
      spent += bites.reduce((v, e) => v + e.amount, 0);
      if (action.type === 'FEED_FURNACE') feed += action.amount;
      const used = new Set<number>();
      for (const e of events) {
        if (e.type === 'DIE_PIPS_RESOLVED') {
          const id = e.dieIds![0];
          pips[id] = (pips[id] ?? 0) + Number(e.amount);
          hits[id] = (hits[id] ?? 0) + 1;
          used.add(id);
          const res = e.resolvedDiePips!;
          const parts = d.spec.config.opponent.inventory.instances[id].effects;
          for (const c of parts) {
            if (signature[c.type]) record('host:' + c.type, res.totalPips);
            if (c.type === 'brittle')
              record(
                'brittleBonus',
                (res.components.filter((x) => x.kind !== 'base').reduce((v, x) => v + x.amount, 0) *
                  c.level) /
                  (1 + c.level),
              );
            if (c.type === 'jealous') record('extraOccurrences', res.occurrenceIds.length - 1);
          }
          for (const x of res.components) record('source:' + (x.effectType ?? x.kind), x.amount);
        }
        if (e.type === 'SPECIAL_DIE_EFFECT' && e.dieType) effects[e.dieType] = (effects[e.dieType] ?? 0) + 1;
        if (e.type === 'HAND_SCORE_FINALIZED' && Number(e.amount) > peak) {
          peak = Number(e.amount);
          peakHand = e.hand ?? '';
        }
      }
      for (const id of used)
        if (
          d.spec.config.opponent.inventory.instances[id].effects.some((e) => e.type === 'greedy') &&
          !bites.some((e) => e.id === id)
        )
          dry++;
    }
    const next = Math.sign(Number(b.difference));
    if (next && sign && next !== sign) changes++;
    if (next) sign = next;
    if (stand && (t !== b.turn || b.result)) {
      stands[side]++;
      const lead = b.difference * (side ? -1n : 1n);
      if (lead > -b.endZone) saves[side]++;
      if (lead >= b.endZone) counter++;
    }
  }
  const wallet = b.inspect('human').board.gold;
  expect(wallet).toBeGreaterThanOrEqual(0);
  return {
    ...o,
    zone: String(b.endZone),
    outcome: b.result?.outcome ?? 'open',
    reason: b.result?.reason ?? 'limit',
    turns: b.turn,
    changes,
    stands,
    saves,
    counter,
    peak,
    peakHand,
    pips,
    hits,
    effects,
    attribution,
    openings,
    dry,
    spent,
    feed,
    stolen: d.stolen,
    returned: d.returned,
    wallet,
    trace,
    gear: d.spec.config.opponent,
    controller: d.spec.controller,
    ap: d.spec.config.baseAP,
  };
}
it('charges only accepted physical Greedy uses and returns at most once', () => {
  for (const gold of [0, 1, 2, 3, 5, 100]) {
    const o = { ...defaults, model: 'Greedy', fund: 'G3', gold, build: 'forged' };
    const r = run(o);
    expect(r.stolen).toBe(Math.min(gold, r.spent));
    expect(r.returned).toBe(r.outcome === 'victory' ? r.stolen : 0);
    expect(r.wallet).toBe(gold - r.stolen + r.returned);
    if (gold === 100) {
      expect(r.spent).toBeGreaterThan(0);
      expect(run(o)).toEqual(r);
    }
  }
});
it.runIf(!!process.env.HEX)(
  'bounded equipment study',
  () => {
    const rows: ReturnType<typeof run>[] = [run({ ...defaults, model: 'Recovery' })];
    for (const card of Object.keys(cards)) rows.push(run({ ...defaults, model: 'Card', card }));
    for (const curse of Object.keys(signature)) rows.push(run({ ...defaults, model: 'D', curse }));
    for (const ch of [3, 5, 8, 10, 15, 20]) {
      for (const [i, build] of builds.entries()) {
        const o = {
          ...defaults,
          ch,
          build,
          seed: 'ash' + ch + '-' + i,
          curse: Object.keys(signature)[(i + ch) % 6],
          gold: [0, 1, 2, 5, 20, 100, 10, 20][i],
        };
        for (const model of ['A', 'B', 'C', 'D', 'E', 'Enforcer', 'Guardian'])
          rows.push(run({ ...o, model }));
      }
      fs.writeFileSync(
        dir + 'study.json',
        JSON.stringify(rows, (_, v) => (typeof v === 'bigint' ? String(v) : v)),
      );
    }
    for (const build of ['basic', 'balanced', 'forged', 'income'])
      for (const gold of [0, 1, 2, 5, 20, 100])
        for (const fund of funding) {
          const r = run({ ...defaults, build, gold, fund, model: 'Greedy' });
          expect(r.stolen).toBeLessThanOrEqual(fund === 'G4' ? 5 : gold + (build === 'income' ? 6 : 0));
          rows.push(r);
        }
    fs.writeFileSync(
      dir + 'study.json',
      JSON.stringify(rows, (_, v) => (typeof v === 'bigint' ? String(v) : v)),
    );
  },
  600000,
);
