import { it, expect } from 'vitest';
import { mkdirSync, writeFileSync } from 'node:fs';
import { assignmentReview, issuers } from './assignmentReview';
import {
  emptyQuestJournal,
  liveQuestRegistry,
  selectChapterCharacter,
  reservePresenters,
  currentQuest,
  type Quest,
} from '../game/quests';
import { roadside } from '../game/roadside';
import { createDieEffect, SHOP_SPECIAL_DIE_TYPES, SPECIAL_DICE } from '../game/specialDice';
import { rosterDice } from '../game/inventory';
import { collectorPayment } from '../game/collector';
import { hunterReward } from '../game/hunter';
import { caravanPayment } from '../game/cargoEconomy';
import { contractGold, assignWindow } from '../game/assignment';
import { cartelBehavior } from '../game/cartel';
import { questRandom } from '../game/quests';

it.runIf(process.env.CONTRACT_STUDY)(
  'matches real schedulers across controlled Chapter 5 departures',
  () => {
    const rows = [];
    for (const revision of [27, 28] as const)
      for (const mode of ['steady', 'save', 'spend', 'police', 'debt', 'blocked', 'equipment']) {
        const s = assignmentReview('hunter', 2, 'depart');
        s.rulesRevision = revision;
        if (['police', 'debt', 'blocked'].includes(mode)) {
          const d = rosterDice(s)[0];
          d.effects = [createDieEffect(d.id, 'bootleg', mode === 'blocked' ? 9 : 3)];
        }
        const legs = [0, 0, 0, 0],
          who: Record<string, number> = {};
        let merchants = 0,
          first = 0,
          police = 0,
          debt = 0,
          adjacent = 0,
          repeats = 0;
        const registry = liveQuestRegistry(revision);
        for (let i = 0; i < 2000; i++) {
          s.seed = 'window-' + i;
          const previous = issuers[i % 6];
          s.quests = emptyQuestJournal();
          s.quests.contracts.push({ character: previous, stage: 'completed', chapter: 4 } as Quest);
          const plan = s.chapterPlans[5]!;
          delete plan.presenterOrder;
          delete plan.displacedOpening;
          reservePresenters(s, 5);
          if (mode === 'equipment') s.quests.excluded.push('pilgrim');
          let visit = 0,
            arrival = 0,
            last = 0,
            pair = false;
          for (let leg = 1; leg <= 6; leg++) {
            s.round = 23 + leg;
            s.gold = mode === 'save' ? leg * 20 : mode === 'spend' ? 100 - 20 * leg : 60;
            s.routing =
              (mode === 'blocked' && leg === 3) || (mode === 'debt' && leg === 1)
                ? {
                    stops: [
                      {
                        at: 'map',
                        kind: 'additional',
                        round: s.round + 1,
                        source: 'cartel-debt',
                        initiative: 'debt',
                      },
                    ],
                  }
                : undefined;
            const stop = roadside(s);
            let seen = false;
            if (stop === 'enforcer' || stop === 'police') {
              if (stop === 'police') police++;
              else debt++;
              if (leg === 1 && revision === 27) plan.displacedOpening = true;
              seen = true;
            } else if (stop === 'merchant' && !visit) {
              visit = leg;
              merchants++;
              seen = true;
            } else if (!arrival && (revision === 28 || leg === 1 || (leg === 2 && plan.displacedOpening))) {
              const id = selectChapterCharacter({ ...s, round: s.round + 1 }, 5, registry, true);
              if (id) {
                arrival = leg;
                seen = true;
                who[id] = (who[id] || 0) + 1;
                if (id === previous) repeats++;
              }
            }
            if (seen) {
              if (last === leg - 1 && last) pair = true;
              last = leg;
            }
          }
          legs[arrival]++;
          if (pair) adjacent++;
          if (visit && visit < arrival) first++;
        }
        if (revision === 28) {
          expect(repeats).toBe(0);
          if (mode === 'steady') expect(legs[0]).toBe(0);
        }
        rows.push({ revision, mode, legs, who, merchants, first, police, debt, adjacent, repeats });
      }
    const shipments = [];
    for (const id of ['cartel', 'caravan'] as const)
      for (let leg = 1; leg <= 3; leg++) {
        const s = assignmentReview(id, leg, 'offer');
        for (let n = id === 'cartel' ? 2 : 3; n <= (id === 'cartel' ? 4 : 6); n++) {
          const q = currentQuest(s)!;
          q.terms.requirements = [{ id: 'test', required: n, label: 'test' }];
          assignWindow(q, 24 + leg);
          const legacy =
            id === 'caravan'
              ? caravanPayment(n, true, 27)
              : cartelBehavior.generate(
                  s,
                  {
                    parameters: questRandom(s.seed, 5, 'parameters'),
                    difficulty: questRandom(s.seed, 5, 'difficulty'),
                  },
                  0,
                );
          shipments.push({
            id,
            leg,
            n,
            old:
              typeof legacy === 'number'
                ? legacy
                : (legacy.terms.expectedGold * n) / legacy.cartel!.shipment.length,
            gold: q.terms.expectedGold,
            partialOne: contractGold(q, { test: 1 }, false),
          });
        }
      }
    const prices = SHOP_SPECIAL_DIE_TYPES.map((type) => {
      const { purchasePrice: unit, rarity } = SPECIAL_DICE[type];
      expect(unit).toBeGreaterThan(0);
      return { type, unit, rarity, oldOne: collectorPayment(type, 1), one: Math.round(unit * 1.5) };
    });
    const hunter = Array.from({ length: 7 }, (_, n) => ({ n, old: hunterReward(n, false), gold: 20 * n }));
    const examples = issuers.flatMap((id) =>
      [1, 2, 3].map((leg) => {
        const q = currentQuest(assignmentReview(id, leg, 'full'))!;
        return {
          id,
          leg,
          terms: q.terms.requirements,
          curseCost: q.curse?.cost,
          gold: q.collection ? q.terms.expectedGold : q.settlementGold,
          items: q.allowance,
        };
      }),
    );
    const folder = 'artifacts/phase-7d3c2';
    mkdirSync(folder, { recursive: true });
    writeFileSync(
      folder + '/economics.json',
      JSON.stringify({ rows, shipments, prices, hunter, examples }, null, 2),
    );
  },
  60000,
);
