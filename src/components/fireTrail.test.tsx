import { expect, it } from 'vitest';
import { mkdirSync, writeFileSync } from 'node:fs';
import { outskirts } from '../game/worldMap';
import { KINGDOM_IDS } from '../game/kingdoms';
import { departure } from '../dev/departure';
import { fireTrail, models, type Model } from './fireTrail';
import { roundFire } from '../dev/camp/hearth';
import { fireDefaults } from '../dev/camp/clearing';
import { chapterDamage } from '../game/engulfment';
import { journey } from '../dev/camp/journey';
import { MemoryRunRepository } from '../game/runRepository';
import { dispatch } from '../game/engine';
import { grantItem } from '../game/items';

it('leaves opening fires ordinary and bounds the hearth pool', () => {
  expect(roundFire(0)).toEqual(fireDefaults);
  for (const i of [1, 2, 3]) {
    const f = roundFire(i);
    expect(f.height).toBeGreaterThan(roundFire(i - 1).height);
    expect(f.particles + 7 * f.sparks + 6).toBeLessThanOrEqual(260);
  }
});
it('retains active human evidence through portable transfer and clears abandoned fires', async () => {
  const { run, chunks } = journey('castle-44', 26, 'right', 'later');
  const a = new MemoryRunRepository(),
    b = new MemoryRunRepository();
  await a.commit('normal', run.session, chunks);
  await b.importSnapshot(await a.exportSnapshot('normal'), { replaceExisting: false });
  const copy = (await b.load('normal'))!.session.state;
  const heat = chapterDamage(copy, 2, true);
  console.log('castle-44', heat);
  expect(heat).toEqual(chapterDamage(run.state, 2, true));
  expect(chapterDamage(copy, 3, true)).toEqual([0, 0, 0, 0, 0, 0]);
  const full = journey('clock-22', 26, 'right', 'full').run.state;
  const device = grantItem(full, 'timeMachine');
  const back = dispatch(full, { type: 'ACTIVATE_ITEM', itemId: device.id });
  expect(back.error).toBeFalsy();
  expect(chapterDamage(back.state, 2, true)).toEqual([0, 0, 0, 0, 0, 0]);
});
it('only consumes completed sites and preserves scars under a peaceful victory', () => {
  for (const k of KINGDOM_IDS) {
    const { map } = departure('coal', 5, k);
    for (const step of [1, 2, 3, 4, 5, 6]) {
      const state = fireTrail(map, [0, 3, 3, 3, 3, 3, 0], step);
      expect(state).toEqual(fireTrail(structuredClone(map), [0, 3, 3, 3, 3, 3, 3], step));
      expect(state.sites.slice(step).every((x) => !x)).toBe(true);
      expect(state.sites[0]).toBe(0);
      if (step === 6) {
        const final = fireTrail(map, [0, 3, 3, 3, 3, 3, 0], 6, 'B', true);
        expect(final.castle).toBeGreaterThanOrEqual(state.castle);
        state.marks.forEach((x, i) => expect(final.marks[i]).toBeGreaterThanOrEqual(x));
      }
    }
    expect(fireTrail(map, [0, 1], 6).affected).toBe(0);
    expect(fireTrail(map, [0, 0, 0, 0, 0, 0, 3], 6, 'B', true).castle).toBe(3);
  }
});
it.runIf(process.env.ROAD_STUDY)(
  'matched fuel and spread',
  () => {
    const rows = [];
    for (const k of KINGDOM_IDS)
      for (const edge of outskirts)
        for (let i = 0; i < 6; i++) {
          const seed = 'coal-' + i;
          const { map } = departure(seed, 5, k, edge);
          for (const model of Object.keys(models) as Model[])
            for (const pattern of [
              '000000',
              '100000',
              '300000',
              '000030',
              '122330',
              '332100',
              '303030',
              '333330',
              '000003',
              '333333',
              '111111',
              '212122',
              '232223',
            ]) {
              const bands = [0, ...Array.from(pattern, Number)];
              const states = Array.from({ length: 7 }, (_, n) =>
                fireTrail(map, bands, Math.min(6, n + 1), model, n === 6),
              );
              const { eligible, marks } = states[5];
              if (marks.some((x, j) => x && ['water', 'rock', 'peaks', 'pond'].includes(map.scenery[j].kind)))
                throw Error(seed);
              rows.push({
                k,
                edge,
                seed,
                pattern,
                model,
                eligible,
                series: states.map((s) => [
                  s.affected,
                  s.castle,
                  +s.merged,
                  +s.infernal,
                  s.sites.filter(Boolean).length,
                  s.marks.filter((x) => x && x < 4).length,
                ]),
              });
            }
        }
    mkdirSync('artifacts/phase-7d3b1', { recursive: true });
    writeFileSync('artifacts/phase-7d3b1/study.json', JSON.stringify(rows));
  },
  30000,
);

import { appendFlameHand, appendClear } from '../dev/inferno/fixture';
import { newRun } from '../game/engine';
it('keeps tiny realized gains, ignores failed and autonomous hands, and credits a human Final Trial', () => {
  const s = newRun('trail', undefined, { rulesRevision: 26 }).state;
  s.round = 12;
  for (let r = 7; r <= 12; r++) {
    appendFlameHand(s, r, 34, r === 7 ? 1.01 : 20);
    const h = s.historyV2.at(-1)!;
    if (h.kind !== 'hand_scored') throw Error();
    if (r === 7) {
      appendFlameHand(s, r, 34, 1);
      const other = s.historyV2.at(-1)!;
      if (other.kind === 'hand_scored') other.score.awarded = 10n ** 20n;
    }
    if (r === 8 || r === 9 || r === 12)
      Object.assign(h, { participant: { participantId: r === 8 ? 'ally' : r === 9 ? 'opponent' : 'human' } });
    if (r === 10) h.nonQualifyingBattle = true;
    if (r === 11) h.score.awarded = 0n;
    appendClear(s, r);
  }
  expect(chapterDamage(s, 2)).toEqual([0, 0, 0, 0, 0, 3]);
  expect(chapterDamage(s, 2, true)).toEqual([1, 0, 0, 0, 0, 3]);
  expect(chapterDamage(s, 1, true)).toEqual([0, 0, 0, 0, 0, 0]);
});

import { integrationFixture } from '../dev/integratedFixtures';
import { enterRunBattle, settleRunBattle } from '../game/runBattle';
import { battlePlays } from '../game/battleAvailability';
it('carries a human permanent multiplier through successful Final Trial settlement', () => {
  const { run, offer } = integrationFixture('trial', 2);
  run.infernoMultiplier = 20n;
  const b = enterRunBattle(run, offer);
  for (let i = 0; i < 25 && !b.result; i++) {
    const options = battlePlays(b.inspect(b.active).board);
    const a = options.find((v) => v.hand === 'chance') ?? options[0];
    expect(b.submit(b.command(a)).error).toBeFalsy();
  }
  expect(b.result?.outcome).toBe('victory');
  settleRunBattle(run, b, b.result!.id);
  expect(chapterDamage(run, 2, true)).toEqual([0, 0, 0, 0, 0, 3]);
});
