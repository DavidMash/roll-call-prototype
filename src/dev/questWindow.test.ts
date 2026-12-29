import { expect, it } from 'vitest';
import { writeFileSync, mkdirSync } from 'node:fs';
import { addressedRng } from '../game/rng';
import { merchantRoll } from '../game/roadside';
import {
  emptyQuestJournal,
  liveQuestRegistry,
  selectChapterCharacter,
  type QuestRegistry,
} from '../game/quests';
import type { GameState } from '../game/types';
import { hunterReward } from '../game/hunter';
import { caravanPayment } from '../game/cargoEconomy';
import { collectorPayment } from '../game/collector';

const schedules = { A: [100, 100, 0], B: [60, 75, 100], C: [70, 80, 100], D: [50, 70, 100] };
const trials = [
  ['steady', [40, 40, 40, 40, 40], 0, 0],
  ['wealthy', [100, 100, 100, 100, 100], 0, 0],
  ['saving', [20, 40, 60, 80, 100], 0, 0],
  ['spend', [60, 30, 20, 30, 20], 0, 0],
  ['patrol', [60, 60, 60, 60, 60], 40, 0],
  ['debt', [60, 60, 60, 60, 60], 40, 6],
  ['blocked', [60, 60, 60, 60, 60], 100, 3],
] as const;
// Isolate the scheduling effects with all predicates satisfied. Keep the
// actual catalog, exclusions, minimum Chapters and alternate presenter draw.
const registry = Object.fromEntries(Object.keys(liveQuestRegistry(27)).map((k) => [k, {}])) as QuestRegistry;
function presenter(seed: string, ch: number, leg: number, previous?: string) {
  const quests = emptyQuestJournal();
  if (previous)
    quests.contracts.push({
      chapter: ch - 1,
      character: previous,
      stage: 'declined',
    } as (typeof quests.contracts)[number]);
  return selectChapterCharacter(
    {
      seed,
      quests,
      round: (ch - 1) * 6 + leg,
      rulesRevision: 27,
      runMode: 'normal',
      presentedChapters: [] as number[],
    } as GameState,
    ch,
    registry,
  );
}
it.runIf(process.env.QUEST_WINDOW)(
  'pairs conditional departures with unchanged Merchant rolls',
  () => {
    const rows = [],
      N = 10000;
    for (const [scenario, wallet, risk, debt] of trials)
      for (const [model, rates] of Object.entries(schedules)) {
        const contracts = [0, 0, 0, 0],
          q = [0, 0, 0, 0],
          m = [0, 0, 0, 0, 0, 0, 0],
          who: Record<string, number> = {};
        let contractBoth = 0,
          contractFirst = 0,
          repeat = 0,
          pq = 0,
          eq = 0,
          em = 0,
          pm = 0,
          qm = 0,
          streak = 0,
          full = 0,
          both = 0,
          first = 0,
          lostM = 0,
          delayed = 0;
        for (let i = 0; i < N; i++) {
          const seed = 'window-' + i,
            ch = 4 + (i % 10),
            prev = presenter(seed, ch - 1, 1);
          const reserved = presenter(seed, ch, 1, prev);
          let contract = 0,
            arrival = 0,
            visit = 0,
            spent = false,
            last = false,
            adj = false,
            head = 0,
            blocked = false,
            wouldVisit = false;
          for (let leg = 1; leg <= 6; leg++) {
            const police =
              leg !== 3 && addressedRng(seed, 'police.detect', (ch - 1) * 6 + leg).next() * 100 < risk;
            const trigger =
              !spent &&
              leg <= 3 &&
              addressedRng(seed, 'study.arrival', ch, leg).next() * 100 < rates[leg - 1];
            const merchant = leg > 1 && merchantRoll(seed, ch, leg, wallet[leg - 2]);
            wouldVisit ||= merchant;
            let stop = true;
            if (leg === debt) {
              eq += +trigger;
              em += +(merchant && !visit);
            } else if (police) {
              pq += +trigger;
              pm += +(merchant && !visit);
            } else if (trigger) {
              spent = true;
              const id = model === 'A' && leg === 2 ? presenter(seed, ch, 2, prev) : reserved;
              if (id) {
                who[id] = (who[id] ?? 0) + 1;
                arrival = leg;
                if (id !== 'hexer') contract = leg;
                repeat += +(id === prev && id !== 'hexer');
                delayed += +blocked;
              }
              qm += +(merchant && !visit);
              stop = !!id;
            } else if (!visit && merchant) visit = leg;
            else stop = false;
            if (trigger && !spent) blocked = true;
            if (stop && leg <= 3) head++;
            adj ||= last && stop;
            last = stop;
          }
          contracts[contract]++;
          contractBoth += +!!(contract && visit);
          contractFirst += +!!(visit && visit < contract);
          q[arrival]++;
          m[visit]++;
          streak += +adj;
          full += +(head === 3);
          both += +!!(visit && arrival);
          first += +!!(visit && visit < arrival);
          lostM += +(!visit && wouldVisit);
        }
        expect(q.reduce((a, b) => a + b)).toBe(N);
        expect(repeat).toBe(0);
        rows.push({
          scenario,
          model,
          N,
          q,
          m,
          who,
          contracts,
          contractBoth,
          contractFirst,
          repeat,
          pq,
          eq,
          em,
          pm,
          qm,
          streak,
          full,
          both,
          first,
          lostM,
          delayed,
        });
      }
    const economics = [];
    for (const p of [0.25, 0.5, 0.75])
      for (const turns of [6, 5, 4, 3]) {
        const prob = [1];
        for (let i = 0; i < turns; i++)
          for (let j = i + 1; j >= 0; j--) prob[j] = (prob[j] ?? 0) * (1 - p) + (prob[j - 1] ?? 0) * p;
        const mean = (f: (n: number) => number) => prob.reduce((a, v, n) => a + v * f(n), 0);
        economics.push({
          p,
          turns,
          zero: prob[0],
          one: prob[1],
          twoPlus: 1 - prob[0] - prob[1],
          gold: mean((n) => hunterReward(n, false).gold),
          items: mean((n) => hunterReward(n, false).selections),
          flat: mean((n) => n * 20),
          sale: mean((n) => n * 10),
          pair4: mean((n) => +(n >= 4)),
          pair3: mean((n) => +(n >= 3)),
          pair2: mean((n) => +(n >= 2)),
        });
      }
    const root = 'artifacts/phase-7d3c1/';
    mkdirSync(root, { recursive: true });
    writeFileSync(
      root + 'study.json',
      JSON.stringify(
        {
          rows,
          economics,
          cargo: [3, 4, 5, 6].map((n) => caravanPayment(n, true, 27)),
          weighted: [1, 2, 3, 4, 5].map((n) => collectorPayment('weighted', n)),
        },
        null,
        2,
      ),
    );
  },
  45000,
);
