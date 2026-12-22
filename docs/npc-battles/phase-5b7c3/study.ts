import { appendFileSync, writeFileSync } from 'node:fs';
import { authoredBattle, configuredBattle, equipHuman } from '../../../src/dev/battleFixtures';
import { actionCost, CompetitiveBattle } from '../../../src/game/battle';
import { observeBattle } from '../../../src/game/npcObservation';
import { planNpc } from '../../../src/game/npcController';
import { recurring, recurringIds } from '../../../src/game/npcProgression';
import { targetForRound } from '../../../src/game/goals';
import { activeFace } from '../../../src/game/dice';
import { runtimeFor } from '../../../src/game/specialDice';

const opening = process.argv.includes('opening');
const pilot = process.argv.includes('pilot');
const path = 'artifacts/phase-5b7c3/' + (pilot ? 'pilot' : opening ? 'opening' : 'pairs') + '.jsonl';
writeFileSync(path, '');
for (const profile of recurringIds)
  for (const chapter of pilot ? [1] : opening ? [1, 5] : [1, 5, 20, 50, 250])
    for (const rate of profile === 'Hunter' && [5, 20, 50].includes(chapter)
      ? [4, 6]
      : [recurring[profile].rate])
      for (const build of opening
        ? ['basic', 'balanced']
        : ['balanced', 'income', 'rogue', 'right', 'elite', 'developed'])
        for (let i = 0; i < (pilot ? 1 : opening ? 4 : 2); i++) {
          const seed = 'c2a-' + i,
            level = recurring[profile].start + Math.floor(((chapter - 1) * rate) / 4);
          const f = authoredBattle(profile, level, seed);
          f.seed = seed;
          f.zone = f.referenceGoal = String(
            targetForRound(6 * chapter - (opening ? 5 : 0), null, undefined, 100n, 17),
          );
          if (build === 'elite' || build === 'developed') {
            if (build === 'elite')
              f.human.dice = Array.from({ length: 5 }, () => [
                ['basic', 10],
                ['kingpin', 2],
              ]);
            else {
              equipHuman(f, 'right');
              f.flames = [{ type: 'ultimate', investment: 100 }];
            }
            f.human.training = Object.fromEntries(
              f.human.hands.map((h) => [h, Math.min(2 * chapter, build === 'elite' ? 250 : 60)]),
            );
          } else equipHuman(f, build);
          if (build === 'rogue') f.upgrades = { quicken: 3, flurry: true };
          let initial = '';
          for (const first of ['human', 'opponent'] as const) {
            f.first = first;
            const b = new CompetitiveBattle(configuredBattle(f));
            const faces = JSON.stringify(
              ['human', 'opponent'].map((id) =>
                b.inspect(id as 'human' | 'opponent').board.dice.map((d) => d.value),
              ),
            );
            if (initial && initial !== faces) throw Error('unmatched rolls');
            initial = faces;
            let firstSpend = 0,
              prev = 0,
              spent = 0,
              budget = 0,
              threat = false,
              stand = false,
              saved = false,
              formed = false,
              peak = 0,
              plays = 0,
              hits = 0,
              detail = '',
              hunt4 = 0;
            while (!b.result && b.sequence < 80) {
              const turn = b.turn,
                npc = b.active === 'opponent',
                ls = b.lastStand;
              if (turn !== prev) {
                budget += b.ap.starting;
                prev = turn;
                if (turn === 2) stand = ls;
                if (npc && ls && b.ap.starting === 4) hunt4++;
              }
              const { action } = planNpc(
                observeBattle(b),
                npc ? { profile, tier: f.combat!.tier, combat: f.combat } : { profile: 'Hunter', tier: 2 },
              );
              const before = npc && action.type === 'PLAY' ? b.inspect('opponent').board : null;
              spent += actionCost(action);
              if (turn === 1) firstSpend += actionCost(action);
              const r = b.submit(b.command(action));
              if (r.error) throw Error(r.error);
              if (r.flurry) budget++;
              if (turn !== b.turn || b.result) {
                const lead = npc ? -b.difference : b.difference;
                if (turn === 1) threat = lead >= b.endZone;
                if (turn === 2 && ls) saved = lead > -b.endZone;
              }
              if (npc && action.type === 'DEPLOY_TANK') {
                const board = b.inspect('opponent').board;
                formed ||= board.dice.every(
                  (d) =>
                    runtimeFor(d, board.dieRoundState[d.id], 'tank')?.tankDeployed &&
                    activeFace(d).rank === activeFace(board.dice[0]).rank,
                );
              }
              if (before && action.type === 'PLAY') {
                const score = Number(
                  r.events.find((e) => e.type === 'HAND_SCORE_FINALIZED' && e.playSource === 'manual')!
                    .amount,
                );
                plays++;
                peak = Math.max(score, peak);
                if (score >= 1900000000) {
                  hits++;
                  detail = JSON.stringify({
                    score,
                    action,
                    faces: before.dice.map((d) => [d.id, activeFace(d).rank]),
                    training: before.handLevels[action.hand],
                    gear: f.opponent.dice,
                  });
                }
              }
            }
            appendFileSync(
              path,
              JSON.stringify({
                profile,
                chapter,
                level,
                rate,
                seed,
                build,
                first,
                firstSpend,
                spent,
                budget,
                threat,
                stand,
                saved,
                formed,
                peak,
                plays,
                hits,
                detail,
                hunt4,
                turn: b.turn,
                diff: String(b.difference),
                result: b.result?.outcome,
                reason: b.result?.reason ?? 'limit',
              }) + '\n',
            );
          }
        }
