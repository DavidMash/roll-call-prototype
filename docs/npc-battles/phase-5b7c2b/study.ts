import { appendFileSync, writeFileSync } from 'node:fs';
import { authoredBattle, configuredBattle, equipHuman } from '../../../src/dev/battleFixtures';
import { CompetitiveBattle } from '../../../src/game/battle';
import { observeBattle } from '../../../src/game/npcObservation';
import { planNpc } from '../../../src/game/npcController';
import { recurring, recurringIds } from '../../../src/game/npcProgression';
import { targetForRound } from '../../../src/game/goals';
import { generateCombat, reviewLevels } from '../../../src/game/combatProfiles';
import { runtimeFor } from '../../../src/game/specialDice';
import { activeFace } from '../../../src/game/dice';

const pilot = process.argv.includes('pilot');
const elite = process.argv.includes('elite');
const out = 'artifacts/phase-5b7c2b/' + (pilot ? 'pilot' : elite ? 'elite' : 'sample') + '.jsonl';
writeFileSync(out, '');
let table =
  '# Authored equipment · seed c2a-0\n\nA plus joins components of one physical Die. Bootleg I copies the effective components to its right. Training is exact, including the specialist.\n';
for (const profile of recurringIds) {
  table += '\n## ' + profile + '\n\n| Level | Dice | AP | RR | Training |\n| --- | --- | --- | --- | --- |\n';
  for (const l of reviewLevels) {
    const g = generateCombat(profile, l, 'c2a-0');
    table +=
      '| ' +
      [
        l,
        g.dice.map((slot) => slot.map(([t, n]) => t + ' ' + n).join('+')).join(', '),
        g.ap,
        g.rerolls,
        Object.entries(g.training)
          .map(([h, t]) => h + ' ' + t)
          .join(', '),
      ].join(' | ') +
      ' |\n';
  }
  for (const c of pilot ? [30] : elite ? [5,10,30,50,100,250] : [1, 5, 10, 20, 30, 50, 100, 250]) {
    const { start, rate } = recurring[profile];
    for (const q of !pilot && !elite && [20, 50, 100].includes(c) ? [2, rate, 6] : [rate]) {
      const l = start + Math.floor(((c - 1) * q) / 4);
      const count = pilot ? 1 : elite ? 2 : q !== rate || c > 50 ? 2 : 4;
      for (let i = 0; i < count; i++)
        for (const first of ['human', 'opponent'] as const)
          for (const build of elite ? ['elite'] : profile === 'Enforcer' && c === 10
            ? ['developed', 'balanced', 'extreme', 'forged']
            : q === rate
              ? ['developed', 'balanced']
              : ['developed']) {
            const seed = 'c2a-' + i,
              f = authoredBattle(profile, l, seed);
            f.seed = seed;
            f.first = first;
            f.zone = f.referenceGoal = String(targetForRound(6 * c, null, undefined, 100n, 17));
            if (build === 'developed') {
              equipHuman(f, 'right');
              f.human.training = Object.fromEntries(f.human.hands.map((h) => [h, Math.min(c * 2, 60)]));
              f.flames = [{ type: 'ultimate', investment: 100 }];
            } else if (build === 'extreme' || build === 'elite') {
              f.human.dice = Array.from({ length: 5 }, () => [
                ['basic', 10],
                ['kingpin', 2],
              ]);
              f.human.training = Object.fromEntries(f.human.hands.map((h) => [h, elite ? Math.min(250, 2*c) : 30]));
            } else equipHuman(f, build);
            const b = new CompetitiveBattle(configuredBattle(f));
            let turns = 0,
              prev = -1,
              manual = 0,
              plays = 0,
              peak = 0,
              ls = 0,
              saved = 0,
              refresh = 0,
              ms = 0,
              actions = 0,
              events = 0,
              maxEvents = 0,
              chars = 0,
              formed = false,
              open = false,
              after = 0;
            while (!b.result && b.sequence < 64) {
              const id = b.active,
                npc = id === 'opponent',
                stand = b.lastStand;
              if (npc && prev !== b.turn) {
                prev = b.turn;
                turns++;
                ls += +stand;
              }
              const t = performance.now();
              const { action } = planNpc(
                observeBattle(b),
                npc ? { profile, tier: f.combat!.tier, combat: f.combat } : { profile: 'Hunter', tier: 2 },
              );
              if (npc) {
                ms += performance.now() - t;
                actions++;
              }
              const res = b.submit(b.command(action));
              if (res.error) throw Error([profile, c, seed, build, res.error].join(' '));
              if (!npc) continue;
              events += res.events.length;
              maxEvents = Math.max(maxEvents, res.events.length);
              if (action.type === 'DEPLOY_TANK') {
                const board = b.inspect('opponent').board;
                formed = board.dice.every(
                  (d) =>
                    d.owner === 'player' &&
                    runtimeFor(d, board.dieRoundState[d.id], 'tank')?.tankDeployed &&
                    activeFace(d).rank === activeFace(board.dice[0]).rank,
                );
              }
              if (action.type === 'PLAY') {
                plays++;
                after += +formed;
                const score = Number(
                  res.events.find((e) => e.type === 'HAND_SCORE_FINALIZED' && e.playSource === 'manual')!
                    .amount,
                );
                if(!Number.isSafeInteger(score+manual))throw Error('Unsafe summary');
                manual += score;
                peak = Math.max(peak, score);
                chars += JSON.stringify(res.events, (_, v) => (typeof v === 'bigint' ? String(v) : v)).length;
              }
              refresh += res.events.filter((e) => e.type === 'SCORECARD_REFRESHED').length;
              if (b.result || b.turn !== prev) {
                if (stand && b.difference < b.endZone) saved++;
                if (turns === 1 && -b.difference >= b.endZone) open = true;
              }
            }
            appendFileSync(
              out,
              JSON.stringify({
                profile,
                c,
                l,
                q,
                build,
                first,
                seed,
                turns,
                manual,
                plays,
                peak,
                ls,
                saved,
                refresh,
                ms,
                actions,
                events,
                maxEvents,
                chars,
                formed,
                after,
                open,
                openingKO:open && turns===1 && b.result?.reason==='knockout' && b.result.outcome==='defeat',
                length: b.turn,
                reason: b.result?.reason ?? 'limit',
                winner: b.result?.outcome,
                goal: f.zone,
              }) + '\n',
            );
          }
    }
  }
}
writeFileSync('artifacts/phase-5b7c2b/gear.md', table);
