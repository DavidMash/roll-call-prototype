import { dispatch } from '../../game/engine';
import { questCommand, currentQuest } from '../../game/quests';
import { test, expect } from 'vitest';
import { writeFileSync } from 'node:fs';
import { curses, revengeReview } from '../revengeReview';
import { cards, signature } from './catalog';
import { hexerGear } from '../alliedTrial';
import { configuredBattle } from '../battleFixtures';
import { CompetitiveBattle } from '../../game/battle';
import { battlePlays, recoveryRoll } from '../../game/battleAvailability';
import { planNpc } from '../../game/npcController';
import { observeBattle } from '../../game/npcObservation';
import { targetForRound } from '../../game/goals';
import { revengeRoll } from '../../game/retaliation';

test.skipIf(!process.env.HEXSTUDY)(
  'matched loadouts',
  () => {
    const rows = [];
    for (const curse of curses)
      for (const [build, gold] of [
        ['', 80],
        ['medium', 1],
        ['strong', 80],
        ['', 0],
      ] as const) {
        const s = revengeReview(curse, '', false, gold, build);
        const origin = dispatch(s, questCommand(currentQuest(s)!, 'SETTLE_QUEST')).state;
        origin.shop!.road = 'hexer';
        for (const chapter of [3, 5, 10])
          for (const model of ['A', 'B', 'C']) {
            const seed = 'hx-' + curse + '-' + chapter + '-' + build + '-' + gold;
            const { settings, controller } = hexerGear(chapter, seed, curse);
            if (model === 'A') settings.opponent.dice[3] = [];
            if (model === 'C') settings.opponent.dice[3] = cards[signature[curse]!].parts;
            settings.seed = seed;
            settings.first = 'human';
            settings.referenceGoal = String(targetForRound(chapter * 6));
            const config = configuredBattle(settings);
            config.round = chapter * 6;
            config.human.origin = { state: origin, additional: true, runId: 'controlled' };
            const b = new CompetitiveBattle(config);
            const pips: Record<number, number> = {};
            let plays = 0,
              rerolls = 0,
              choices = 0,
              free = 0,
              stands = 0,
              saves = 0,
              feed = 0;
            for (let step = 0; step < 80 && !b.result; step++) {
              const side = b.active,
                h = b.inspect(side).board,
                ai = side === 'opponent',
                stand = b.lastStand,
                turn = b.turn;
              const options = battlePlays(h);
              if (ai) choices += options.length;
              const ids: number[] = [];
              if (!ai && !options.length) recoveryRoll(h, (i) => ids.push(i));
              const action = ai
                ? planNpc(observeBattle(b), controller).action
                : b.status(side).stage === 'recovery'
                  ? { type: 'DECLINE_RECOVERY' as const }
                  : (options.sort((a, c) => Number(c.hand === 'chance') - Number(a.hand === 'chance'))[0] ?? {
                      type: 'MANUAL_REROLL' as const,
                      dieIds: ids,
                    });
              const result = b.submit(b.command(action));
              expect(result.error).toBeFalsy();
              if (turn !== b.turn && b.lastStand) stands++;
              if (stand && turn !== b.turn && !b.lastStand) saves++;
              if (ai) {
                if (action.type === 'PLAY') plays++;
                if (action.type === 'MANUAL_REROLL') rerolls++;
                if (action.type === 'FEED_FURNACE') feed += action.amount;
                for (const e of result.events) {
                  if (e.type === 'HAND_SCORE_FINALIZED' && e.playSource !== 'manual') free++;
                  if (e.type === 'DIE_PIPS_RESOLVED') {
                    const id = e.dieIds![0];
                    pips[id] = (pips[id] ?? 0) + Number(e.amount);
                  }
                }
              }
            }
            const r = b.result,
              ledger = b.inspect('opponent').board.participant!.hexer!;
            rows.push({
              seed,
              chapter,
              model,
              curse,
              build: build || 'basic',
              gold,
              choices,
              plays,
              rerolls,
              free,
              stands,
              saves,
              feed,
              pips,
              outcome: r?.outcome ?? 'open',
              reason: r?.reason,
              turn: b.turn,
              human: Number(r?.humanScore),
              hex: Number(r?.opponentScore),
              ...ledger,
            });
          }
      }
    // Repeated eligible failures in different Chapters with a controlled victory branch.
    const repeat = [false, true].map((win) => {
      let first = 0,
        second = 0;
      for (let i = 0; i < 500; i++) {
        const seed = 'repeat-' + i;
        if (revengeRoll(seed, 5) < 0.5) {
          first++;
          if (!win || revengeRoll(seed, 8) < 0.5) second++;
        }
      }
      return { win, first, second };
    });
    writeFileSync('artifacts/phase-7d3e3c/results.json', JSON.stringify({ rows, repeat }));
    expect(rows.filter((r) => r.outcome === 'open')).toHaveLength(0);
  },
  160000,
);
