import { test, expect } from 'vitest';
import { writeFileSync } from 'node:fs';
import { setup, pilot, power, type Options, type Model } from './model';
import { TeamBattle } from '../../game/teamBattle';
import { actionCost } from '../../game/battle';
import { planNpc } from '../../game/npcController';
import { observeBattle } from '../../game/npcObservation';
import { canonicalPlayPreview } from '../../game/playPreview';
import { decimalPips, finalizeScore } from '../../game/scoring';
import { KINGDOMS, type KingdomId } from '../../game/kingdoms';
import { exactRatioNumber } from '../../game/scoreMath';
import { battlePlays } from '../../game/battleAvailability';
const cases: Options[] = [];
const ids = Object.keys(KINGDOMS) as KingdomId[];
for (const chapter of [1, 2, 3, 5, 7, 10, 13, 15, 16, 20, 30, 50, 100]) {
  const eligible = ids.filter((k) => KINGDOMS[k].chapter <= chapter);
  const picks = [1, 5, 16].includes(chapter)
    ? eligible
    : [eligible[chapter % eligible.length], eligible[(chapter + 3) % eligible.length]];
  for (const [i, kingdom] of [...new Set(picks)].entries()) {
    const o: Options = {
      chapter,
      kingdom,
      model: 'B',
      role: 'Guardian',
      build: chapter === 1 ? 'basic' : chapter < 4 ? 'developing' : i % 3 === 1 ? 'strong' : 'established',
      seed: 'ember-' + chapter + '-' + i,
    };
    cases.push(o);
    if (!i && [2, 5, 10, 16, 30].includes(chapter))
      cases.push({ ...o, first: 'opponent' }, { ...o, ally: 'Wanderer' }, { ...o, build: 'exceptional' });
  }
}
for (const chapter of [5, 16])
  for (const role of ['Police', 'Enforcer', 'Hexer', 'Wanderer', 'Hunter'] as const) {
    const o: Options = {
      chapter,
      role,
      model: 'B',
      build: 'established',
      seed: 'road-' + chapter,
      kingdom: 'clockwork',
    };
    cases.push(o);
    if (role === 'Police') cases.push({ ...o, failed: true });
    if (role === 'Hexer') cases.push({ ...o, curse: 'hollow' });
  }
// Supplemental controls share the R5 Kingdom, never its private commands.
for (const [chapter, kingdom] of [
  [10, 'hypnotized'],
  [13, 'draconian'],
] as const)
  cases.push({
    chapter,
    kingdom,
    seed: 'compare-' + chapter,
    model: 'B',
    role: 'Guardian',
    build: 'established',
  });
const frac = (x: bigint, y: bigint) => +exactRatioNumber(x, y).toPrecision(6);
function run(o: Options) {
  const { battle: b, config: c, controller } = setup(o);
  const events = [],
    zone = c.endZone!,
    gear = c.opponent;
  const start = b.inspect('human').board;
  const setupInfo = {
    goal: c.referenceGoal,
    zone,
    first: c.first,
    gear: gear.inventory.roster.map((i) =>
      i === null ? [] : gear.inventory.instances[i].effects.map((e) => e.type + e.level),
    ),
    training: gear.levels,
    ap: c.baseAP,
    power: gear.npcPower?.exact ?? '1',
    human: start.infernoMultiplier,
  };
  for (let step = 0; step < 72 && !b.result; step++) {
    const actor = b.active!,
      team = b instanceof TeamBattle,
      turn = b.turn,
      board = b.inspect(actor as 'human' | 'opponent').board,
      stand = b.lastStand,
      need = b.required,
      ap = team ? b.ap(actor) : b.ap;
    const req = team && actor !== 'human' ? b.request() : undefined;
    const decision =
      actor === 'human'
        ? null
        : req
          ? planNpc(req.observation, req.config)
          : planNpc(observeBattle(b as Exclude<typeof b, TeamBattle>), controller);
    const a = decision?.action ?? pilot(b);
    const preview = (p: ReturnType<typeof battlePlays>[number]) =>
      canonicalPlayPreview(board, p.hand, p.dieIds, 0, p.qualificationClaims).score;
    const expected = a.type === 'PLAY' ? preview(a) : undefined;
    const best =
      decision && need > 0n && ap.remaining === 1
        ? battlePlays(board).reduce((x, p) => {
            const v = preview(p);
            return v > x ? v : x;
          }, 0n)
        : undefined;
    const raw = team
      ? req
        ? b.accept({ request: req.request, decision: decision! })
        : b.human(b.ticket(), a)
      : (() => {
          const r = b.submit(b.command(a));
          if (r.error) throw Error(r.error);
          return r.events;
        })();
    const hands = raw
      .filter((e) => e.type === 'HAND_SCORE_FINALIZED')
      .map((e) => {
        const h = e.handScore!;
        const pre = finalizeScore(
          h.exactHalfPips ? decimalPips(h.exactHalfPips) : h.currentPips,
          h.currentMultiplier,
          h.currentXMult * h.bossFactor,
          h.infernoMultiplier,
        );
        return {
          hand: h.hand,
          pre: pre.rawScore,
          score: h.finalScore,
          x: h.currentXMult,
          ratio: frac(h.finalScore!, zone),
          ids: h.dieIds,
          source: e.playSource,
        };
      });
    const after = b.inspect(actor as 'human' | 'opponent').board;
    const lead =
      b.inspect('human').board.score +
      (team ? b.inspect('ally').board.score : 0n) -
      b.inspect('opponent').board.score;
    events.push({
      actor,
      turn,
      stand,
      need,
      available: ap.remaining,
      cost: actionCost(a),
      action: a.type,
      expected,
      best,
      reason: decision?.reason,
      hands,
      delta: after.score - board.score,
      lead,
      ratio: frac(after.score - board.score, zone),
      spent: board.gold - after.gold,
      ended: b.turn !== turn || !!b.result,
    });
  }
  return {
    o,
    ...setupInfo,
    events,
    result: b.result,
    stolen: b.inspect('opponent').board.participant?.hexer?.stolen,
  };
}
test('single rounding, conditional factor, precise extreme and fractional values', () => {
  const p = power(12, 'Guardian', 'B', '', 100, '0.5')!;
  expect(finalizeScore('0.75', 1, 1, 1n, p).finalScore).toBe(0n);
  expect(finalizeScore('0.5', 1, 2, 1n, p).finalScore).toBe(1n);
  const extreme = power(6000, 'Guardian', 'B', '')!;
  expect(finalizeScore(4, 1, 1.5, 1n, extreme).finalScore).toBe(6n * extreme.numerator);
  expect(power(30, 'Hexer', 'B', '')?.exact).toBe('212.5');
  expect(power(30, 'Guardian', 'C', '')?.exact).toBe('187.5');
  expect(power(30, 'Enforcer', 'B', '')?.exact).toBe('300');
  expect(power(30, 'Wanderer', 'B', '')?.exact).toBe('150');
  expect(power(30, 'Guardian', 'Current', '')).toBeUndefined();
});
test('scoped opponents, solo and allied automation, Last Stand, Trial and settlement', () => {
  const m = setup(cases[12]);
  expect(m.battle.inspect('human').board.participant?.npcPower).toBeUndefined();
  expect(m.battle.inspect('human').board.boss?.type).toBe('warden');
  expect(
    m.battle instanceof TeamBattle && m.battle.inspect('ally').board.participant?.npcPower?.exact,
  ).toBe('150');
  expect(m.battle.inspect('opponent').board.participant?.npcPower?.exact).toBe('250');
  const opening = run(cases[0]);
  expect(opening).toEqual({ ...run({ ...cases[0], model: 'Current' }), o: cases[0] });
  expect(opening.result?.reason).toBe('exhaustion');
  const mixed = run({ ...cases[3], pair: true });
  expect(mixed.events.some((e) => e.actor === 'opponent' && e.hands.some((h) => h.x > 1))).toBe(true);
  const r = run(cases[29]);
  expect(r.events.some((e) => e.actor === 'opponent' && e.stand && e.ended && e.lead < -r.zone)).toBe(true);
  expect(r.events.at(-1)?.stand).toBe(true);
  expect(r.result?.reason).toBe('knockout');
  expect(run(cases[11]).events[0].actor).toBe('opponent');
  for (const battle of [mixed, r, run(cases[12]), run(cases[62])]) {
    expect(battle.result).toBeTruthy();
    for (const e of battle.events) if (e.expected !== undefined) expect(e.hands[0].score).toBe(e.expected);
  }
}, 30000);
const comparison = process.env.POWER_COMPARE;
const path = comparison ? 'artifacts/phase-7f3b/' : 'artifacts/phase-7f3a/';
const json = (v: unknown) => JSON.stringify(v, (_, v) => (typeof v === 'bigint' ? String(v) : v));
test.skipIf(!process.env.POWER_BATCH)(
  'bounded matched encounters',
  () => {
    const batch = process.env.POWER_BATCH!,
      start = Number(batch) * 12;
    const rows = [];
    for (const o of batch === 'pilot'
      ? [cases[0], cases[5], cases[6], cases.at(-4)!]
      : cases.slice(start, start + 12)) {
      for (const model of (comparison ? ['B','Final'] : ['Current', 'A', 'B', 'C']) as Model[]) {
        try {
          rows.push(run({ ...o, model }));
        } catch (e) {
          console.error(o, model, e);
          throw e;
        }
      }
      writeFileSync(path + batch + '.json', json(rows));
    }
    console.log(cases.length, rows.length, rows.filter((r) => !r.result).length);
  },
  300000,
);
test('chapter one is unchanged and later ratios are exact', () => {
  expect(power(6, 'Guardian', 'B', '')).toBeUndefined();
  for (const [ch, n] of [
    [2, 4],
    [3, 16],
    [4, 65],
    [5, 250],
    [16, 1075000000],
  ]) {
    expect(power(ch * 6, 'Guardian', 'B', '')?.exact).toBe(String(n));
  }
  expect(power(12, 'Police', 'B', '')?.exact).toBe('2.8');
  expect(power(6000, 'Guardian', 'B', '')!.numerator.toString().length).toBeGreaterThan(500);
});
