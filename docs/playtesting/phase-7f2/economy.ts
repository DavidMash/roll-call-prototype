import { archive } from '../phase-7f1/study';
import { journey } from '../../../src/dev/camp/journey';
import { activeItems, effectiveForgePrice } from '../../../src/game/items';
import { interestForGoldAtCap as pay, roundReward } from '../../../src/game/config';
import { overkillTemper } from '../../../src/game/overkill';
import { previewForge } from '../../../src/game/forge';
import * as engine from '../../../src/game/engulfment';
import { diePurchasePrice } from '../../../src/game/diceEconomy';
import assert from 'node:assert/strict';
import fs from 'node:fs';
function write(name: string, data: unknown) {
  fs.writeFileSync(
    'artifacts/phase-7f2/' + name + '.json',
    JSON.stringify(data, (_, v) => (typeof v === 'bigint' ? String(v) : v), 1),
  );
}
const changes: any[] = [],
  windows: any[] = [];
if (process.argv[2] === 'history') {
  let gold = 0,
    temper = 0;
  archive('artifacts/phase-7a/r34.json', 'R5', undefined, (prev, s, action, i) => {
    const e: any = {
      i,
      round: s.round,
      action,
      beforeG: prev.gold,
      beforeT: prev.temper,
      afterG: s.gold,
      afterT: s.temper,
    };
    if (s.stats.goldBySource.roundBase > prev.stats.goldBySource.roundBase) {
      const p = s.lastRoundPayout!,
        held = p.heldGoldSnapshot,
        cap = s.infernoRewards.upgrades.interestCap;
      const tax =
        prev.specialOfferEffects.taxEvasionRounds > 0 || activeItems(prev, 'taxEvasion').length ? 2 : 1;
      assert.equal(pay(held, cap, tax, 23), p.interestGold);
      const old = s.stats.temperBySource.overkill - prev.stats.temperBySource.overkill;
      assert.equal(old, overkillTemper(s.score, s.target, s.infernoRewards.upgrades.overkillTemperCap));
      const newCap = Math.min(20, s.infernoRewards.upgrades.overkillTemperCap + 5);
      Object.assign(e, {
        held,
        cap,
        tax,
        base: p.baseGold,
        interest: p.interestGold,
        revised: pay(held, cap, tax, 32),
        sequence: pay(held + gold, cap, tax, 32),
        old,
        newT: overkillTemper(s.score, s.target, newCap),
        jackpot: s.stats.goldBySource.jackpot - prev.stats.goldBySource.jackpot,
      });
      gold += roundReward(1, 32) - p.baseGold + e.sequence - p.interestGold;
      temper += e.newT - old;
    }
    if (action === 'CONFIRM_FORGE') {
      const { dieAId, dieBId } = prev.shop!.forgeSelection!;
      const a = prev.diceInventory.instances[dieAId!],
        b = prev.diceInventory.instances[dieBId!];
      const quote = previewForge(a, b, 32);
      const cost = Number(effectiveForgePrice(prev, quote.cost).cost);
      assert.equal(
        prev.temper - s.temper,
        Number(effectiveForgePrice(prev, previewForge(a, b, 23).cost).cost),
      );
      Object.assign(e, {
        kind: quote.kind,
        cost,
        paid: prev.temper - s.temper,
        result: quote.effects.map((f) => f.type + f.level),
      });
      temper += e.paid - cost;
    }
    if (s.infernoMeter.current && !windows.some((w) => w.round === s.round)) {
      const cases: any = { round: s.round };
      for (const model of ['A', 'B', 'C', 'D']) {
        const state = {
          ...s,
          historyV2: s.historyV2,
          rulesRevision: ('CD'.includes(model) ? 32 : 23) as 23 | 32,
        };
        const env = globalThis as typeof globalThis & { studyWindow?: number };
        if (model === 'B' || model === 'C') env.studyWindow = model === 'B' ? 32 : 23;
        const full = engine.evaluateEngulfmentOffering(state, engine.ownedEngulfmentAssets(state));
        const best = engine.rankInfernoDice(state, full.evidenceRounds)[0];
        const deal = engine.createInfernoEvaluation(state);
        if (model === 'A') assert.equal(deal?.earnedInfernoFactor, s.infernoEvaluation?.earnedInfernoFactor);
        cases[model] = {
          power: full.offeringMultiplier,
          rounds: full.evidenceRounds.map((v) => v.multiplier),
          bestId: best?.dieId,
          equipment: best && state.diceInventory.instances[best.dieId].effects.map((e) => e.type + e.level),
          available: best?.interest,
          die: deal?.requestedDieId,
          interest: deal?.requestedDieInterest,
          tier: deal?.tier,
          award: deal?.earnedInfernoFactor,
          flames: deal?.flamesSnuffed.map((f) => f.flame),
        };
        delete env.studyWindow;
      }
      windows.push(cases);
    }
    if (e.held !== undefined || e.kind || s.gold !== prev.gold || s.temper !== prev.temper)
      changes.push({ ...e, projectedG: s.gold + gold, projectedT: s.temper + temper });
  });
  assert.equal(changes.filter((e) => e.held !== undefined).length, 96);
  write('historical', { windows, changes });
} else {
  const runs: any[] = [];
  for (const seed of ['clock-22', 'castle-87', 'dispatch-147'])
    for (const style of ['train', 'dice', 'save', 'right', 'invest'] as const)
      for (const rev of [31, 32] as const) {
        const preparations = new Map<number, number>();
        let merchant = 0,
          clears = 0,
          visible = 0,
          bonfire = false,
          first = 0;
        const {
          run: { state: s },
          metrics,
        } = journey(seed, rev, style === 'invest' ? 'right' : style, 'leg-31', 'pass', undefined, {
          invest: style === 'invest',
          observe(s) {
            if (s.phase === 'roundSummary' && s.round > clears) {
              clears = s.round;
              if (s.gold >= 40) visible++;
              if (clears === 1) first = s.gold;
            }
            if (
              s.phase === 'shop' &&
              s.shop &&
              !s.shop.road &&
              !s.bust &&
              s.round >= 13 &&
              s.round % 6 !== 0 &&
              s.merchant?.chapter !== Math.ceil(s.round / 6)
            )
              preparations.set(s.round, s.gold);
            if (s.phase === 'merchant') merchant++;
            if (s.flameSlots.some((f) => f?.stage === 'bonfire')) bonfire = true;
          },
        });
        runs.push({
          seed,
          style,
          rev,
          clears,
          preparations: [...preparations],
          smith: metrics.smith,
          pairs: metrics.pairs,
          firstGift: metrics.gift,
          end: s.phase,
          first,
          merchant: !!merchant,
          visible,
          bonfire,
          training: s.stats.trainingPurchasesTotal,
          income: s.stats.goldEarned,
          spend: s.stats.goldSpentBySource,
          temper: s.stats.temperEarned,
          craft: s.stats.temperSpentBySource,
          level: s.engulfmentLevel,
        });
        write('runs', runs);
      }
  const balanced = (n: number): number =>
    n <= 1 ? 0 : 2 * n + balanced(Math.floor(n / 2)) + balanced(Math.ceil(n / 2));
  write('curves', {
    interest: Array.from({ length: 26 }, (_, i) => {
      const held = i ? 5 * 2 ** (i - 1) : 0;
      return { held, old: pay(held, 10), now: pay(held, 10, 1, 32), upgraded: pay(held, 25, 1, 32) };
    }),
    jackpot: [1, 2, 3, 5, 10, 20].map((n) => ({
      n,
      buy: n * diePurchasePrice('jackpot'),
      payout: 3 * n,
      linear: n * (n + 1) - 2,
      balanced: balanced(n),
    })),
  });
}
