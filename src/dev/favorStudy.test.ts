import { caravanLines } from '../game/caravan';
import { huntIntroductions } from '../game/hunter';
import { collectorIntroductions } from '../game/collector';
import { questGreetings, hexerRemarks } from '../game/encounterDialogue';
import { addressedRng } from '../game/rng';
import fs from 'node:fs';
import { it, expect } from 'vitest';
import { chapterCharacters, type ChapterCharacter } from '../game/characters';
import { liveQuestRegistry, questRarityWeights, questRandom } from '../game/quests';
import { adjustedFavor } from '../game/relationships';
import { assignmentLines } from '../game/assignmentLines';
import { revengeRoll, retaliationChance } from './retaliation';

it.runIf(!!process.env.FAVOR)(
  'compares matched removal and restoration policies',
  () => {
    const n = 2000,
      root = 'artifacts/phase-7d3e3b/';
    const ids = Object.keys(liveQuestRegistry(29)) as ChapterCharacter[];
    fs.mkdirSync(root, { recursive: true });
    const reports = ['normal', 'noGuard', 'blocked', 'catalog', 'patrol'].map((mode) => {
      const legs = [0, 0, 0];
      const order =
        mode === 'catalog'
          ? (Object.keys(chapterCharacters) as ChapterCharacter[]).filter((id) => ids.includes(id))
          : ids;
      const assignments = Array(29).fill(0) as number[];
      const rows = [0, 0.25, 0.5, 0.75, 1].flatMap((p) =>
        [true, false].flatMap((old) =>
          [false, true].map((win) => ({
            p,
            old,
            win,
            first: [] as number[],
            repeat: 0,
            total: 0,
            favor: Array(7).fill(0),
            debt: 0,
            debtRuns: 0,
          })),
        ),
      );
      for (let i = 0; i < n; i++) {
        const seed = 'road-ash-' + i;
        let previous: ChapterCharacter | undefined;
        const path = [];
        for (let ch = 3; ch <= 30; ch++) {
          if (mode === 'blocked' && questRandom(seed, ch, 'blocked').next() < 0.2) {
            previous = undefined;
            continue;
          }
          const leg = [0.6, 0.75, 1].findIndex(
            (threshold, k) =>
              !(mode === 'patrol' && k < 2 && questRandom(seed, ch, 'block', k).next() < 0.2) &&
              addressedRng(seed, 'study.arrival', ch, k + 1).next() < threshold,
          );
          legs[leg]++;
          const pool = order.filter((id) => chapterCharacters[id].chapter <= ch);
          const w = (id: ChapterCharacter) => questRarityWeights[chapterCharacters[id].rarity];
          function pick(u: number) {
            let ticket = u * pool.reduce((s, id) => s + w(id), 0);
            return pool.find((id) => (ticket -= w(id)) < 0)!;
          }
          let id: ChapterCharacter = pick(questRandom(seed, ch, 'character').next());
          if (mode !== 'noGuard' && id === previous) {
            pool.splice(pool.indexOf(id), 1);
            id = pick(questRandom(seed, ch, 'reserve', 1).next());
          }
          previous = id;
          if (id === 'hexer' || id === 'cartel')
            path.push({ id, ch, u: questRandom(seed, ch, 'remove').next(), roll: revengeRoll(seed, ch) });
        }
        assignments[path.filter((e) => e.id === 'hexer').length]++;
        for (const row of rows) {
          let favor = 0,
            cartel = 0,
            hits = 0,
            debts = 0;
          for (const { id, ch, u, roll } of path) {
            const fail = u < row.p;
            if (id === 'cartel') {
              cartel = adjustedFavor(cartel, fail ? -1 : 1);
              if (fail && cartel <= -2) debts++;
              continue;
            }
            favor = adjustedFavor(favor, fail ? -1 : 1);
            if (fail && roll < retaliationChance(favor, row.old)) {
              if (!hits++) row.first.push(ch);
              if (row.win) favor = adjustedFavor(favor, 1);
            }
          }
          row.favor[favor + 3]++;
          row.debt += debts;
          row.debtRuns += Number(debts > 0);
          row.total += hits;
          row.repeat += Number(hits > 1);
        }
      }
      return {
        mode,
        legs,
        n,
        assignments,
        rows: rows.map(({ first, ...r }) => {
          first.sort((a, b) => a - b);
          const m = first.length;
          return {
            ...r,
            cumulative: [5, 10, 15, 20, 30].map((ch) => first.filter((x) => x <= ch).length),
            earliest: first[0] ?? null,
            mean: m ? first.reduce((a, b) => a + b, 0) / m : null,
            median: m ? (first[(m - 1) >> 1] + first[m >> 1]) / 2 : null,
          };
        }),
      };
    });
    fs.writeFileSync(root + 'study.json', JSON.stringify(reports, null, 2));
    fs.writeFileSync(
      root + 'prior.json',
      JSON.stringify(
        { caravanLines, huntIntroductions, collectorIntroductions, questGreetings, hexerRemarks },
        null,
        2,
      ),
    );
    expect(reports[4].rows).toEqual(reports[0].rows);
    fs.writeFileSync(root + 'catalog.json', JSON.stringify(assignmentLines, null, 2));
    expect(reports[0].rows.filter((r) => r.old && !r.win).map((r) => r.cumulative[3])).toEqual([
      0,
      23,
      78,
      expect.any(Number),
      377,
    ]);
  },
  120000,
);
