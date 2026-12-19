// Run from the checkout with the pre-change and current engine bundles.
import { writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
const dir = 'artifacts/phase-5b4b/',
  rows = [];
const cases = [
  ['equal', 'Equal boards', 'Police', 2],
  ['novice', 'Equal boards', 'Police', 1],
  ['expert', 'Equal boards', 'Police', 3],
  ['Wanderer', 'Beginner opponent', 'Wanderer', 1],
  ['Police', 'Police-inspired', 'Police', 2],
  ['Enforcer', 'Enforcer-inspired', 'Enforcer', 3],
  ['forged', 'Equal boards', 'Police', 2],
  ['double', 'Equal boards', 'Police', 2],
];
const apStudy = process.argv.includes('--ap');
for (const phase of apStudy ? ['after'] : ['before', 'after']) {
  const m = await import(pathToFileURL(resolve(dir + phase + '.mjs')));
  for (const [group, name, profile, tier] of cases) {
    if (apStudy && !['equal', 'double'].includes(group)) continue;
    if (phase === 'before' && group === 'double') continue;
    for (const zone of apStudy ? [100] : phase === 'before' ? [0] : [75, 100, 125])
      for (let i = 0; i < (apStudy ? 100 : 10); i++)
        for (const first of ['human', 'opponent']) {
          const f = m.fixtureSettings(name);
          f.first = first;
          f.seed = 'matched-' + i;
          if (group === 'forged')
            f.opponent.dice = f.human.dice = [
              [
                ['kingpin', 2],
                ['bootleg', 1],
              ],
              [
                ['clockwork', 1],
                ['doubleTime', 2],
              ],
              [['liveCargo', 1]],
              [],
              [],
            ];
          const config = m.configuredBattle(f);
          config.id = 'matched-npc-battle';
          if (zone) {
            config.endZone = BigInt(zone);
            config.baseAP = { human: 1, opponent: group === 'double' ? 2 : 1 };
          }
          const b = new m.CompetitiveBattle(config);
          const r = {
            group,
            zone,
            i,
            first,
            turns: 0,
            actions: 0,
            hands: 0,
            rolls: 0,
            dice: 0,
            spent: 0,
            items: 0,
            stands: 0,
            recovered: 0,
            counter: 0,
            opening: 0,
            ms: [],
          };
          const scored = new Set();
          while (!b.result && r.actions < 100) {
            const o = m.observeBattle(b),
              t = performance.now();
            const { action: a } = m.planNpc(
              o,
              o.actor === 'human' ? { profile: 'Police', tier: 2 } : { profile, tier },
            );
            r.ms.push(performance.now() - t);
            r.actions++;
            r.turns = b.turn;
            const reply = b.submit(b.command(a));
            if (reply.error) throw Error(reply.error);
            const board = b.inspect(o.actor).board;
            if (a.type === 'PLAY') {
              r.hands++;
              if (board.score > o.visible.score) scored.add(o.actor);
            }
            if (a.type === 'MANUAL_REROLL') {
              r.rolls++;
              r.dice += a.dieIds.length;
              r.spent += o.visible.manualRerollsRemaining - board.manualRerollsRemaining;
            }
            if (a.type === 'ACTIVATE_ITEM') r.items++;
            if (b.turn !== o.turn || b.result) {
              if (o.lastStand && b.result?.reason !== 'knockout') r.recovered++;
              if (b.lastStand) {
                r.stands++;
                if (o.lastStand) r.counter++;
                if (o.turn === 1) r.opening++;
              }
            }
          }
          rows.push({
            ...r,
            missing: +(scored.size < 2),
            win: b.result?.outcome,
            reason: b.result?.reason,
            limit: +!b.result,
          });
        }
    console.log(phase, group, rows.length);
    writeFileSync(dir + (apStudy ? 'ap.json' : 'study.json'), JSON.stringify(rows));
  }
}
