import { CompetitiveBattle, actionCost } from '../../../src/game/battle';
import { TeamBattle } from '../../../src/game/teamBattle';
import { authoredBattle, configuredBattle, equipHuman } from '../../../src/dev/battleFixtures';
import { reviewEducation } from '../../../src/dev/educationFixtures';
import { targetForRound } from '../../../src/game/goals';
import { planNpc } from '../../../src/game/npcController';
import { observeBattle } from '../../../src/game/npcObservation';
import { battlePlays } from '../../../src/game/battleAvailability';

function play(i: number, variant: string) {
  const seed = 'allied-study-' + Math.floor(i / 2);
  const chapter = [2, 5, 10, 15][Math.floor(i / 2) % 4];
  const profile = (['Police', 'Hunter', 'Enforcer', 'Wanderer'] as const)[
    (Math.floor(i / 2) + Math.floor(i / 8)) % 4
  ];
  const f = authoredBattle(profile, chapter, seed);
  equipHuman(f, ['basic', 'balanced', 'right', 'left'][Math.floor(i / 8) % 4]);
  const c = configuredBattle(f);
  c.id = seed;
  c.first = i % 2 === 1 ? 'opponent' : 'human';
  c.referenceGoal = c.endZone = targetForRound(chapter * 6, null, undefined, undefined, 17);
  const a = authoredBattle(
    variant === 'Hunter' ? 'Hunter' : 'Wanderer',
    variant === 'Early' ? 1 : variant === 'Hunter' ? 10 : 50,
    seed,
    reviewEducation(variant === 'Graduate' ? 'Graduate' : 'Taught', 6),
  );
  const b =
    variant === 'Solo'
      ? new CompetitiveBattle(c)
      : new TeamBattle({
          ...c,
          scheduled: true,
          windows: [],
          attempt: '1',
          ally: configuredBattle(a).opponent,
          allyAP: a.baseAP.opponent,
          controllers: {
            ally: { profile: a.combat!.character, tier: a.combat!.tier, combat: a.combat },
            opponent: { profile, tier: f.combat!.tier, combat: f.combat },
          },
        });
  const origin = JSON.stringify(b.serialize()).length;
  let autoTime = 0,
    ap = 0,
    stands = 0,
    recovered = 0,
    counter = 0,
    auto = 0,
    plan = 0,
    npc = 0,
    ms = 0;
  for (let k = 0; !b.result && k < 90; k++) {
    const actor = b.active!,
      stand = b.lastStand,
      begin = performance.now();
    const turn = b instanceof TeamBattle ? b.teamTurn : b.turn;
    const after = b.status('human').stage === 'finished';
    if (after) auto++;
    let start = performance.now();
    if (actor === 'human') {
      const board = b.inspect('human').board;
      const plays = battlePlays(board);
      const action = plays
        .map((p) => ({
          p,
          v:
            b instanceof TeamBattle
              ? b.preview('human', p).score
              : b.preview('human', p.hand, p.dieIds, p.qualificationClaims).score,
        }))
        .sort((x, y) => (x.v > y.v ? -1 : x.v < y.v ? 1 : 0))[0]?.p ??
        b.status('human').recoveries[0] ?? { type: 'MANUAL_REROLL' as const, dieIds: [board.dice[0].id] };
      start = performance.now();
      if (b instanceof TeamBattle) b.human(b.ticket(), action);
      else {
        const r = b.submit(b.command(action));
        if (r.error) throw Error(r.error);
      }
    } else {
      if (b instanceof TeamBattle) {
        const r = b.request(),
          decision = planNpc(r.observation, r.config);
        plan += performance.now() - start;
        start = performance.now();
        b.accept({ request: r.request, decision });
      } else {
        const d = planNpc(observeBattle(b), { profile, tier: f.combat!.tier, combat: f.combat });
        plan += performance.now() - start;
        start = performance.now();
        const r = b.submit(b.command(d.action));
        if (r.error) throw Error(r.error);
      }
      npc++;
    }
    ms += performance.now() - start;
    if (after) autoTime += performance.now() - begin;
    ap += actionCost(b.lastCommand!.action);
    if ((b instanceof TeamBattle ? b.teamTurn : b.turn) !== turn || b.result) {
      if (stand && b.result?.reason !== 'knockout') recovered++;
      if (!b.result && b.lastStand) {
        stands++;
        if (stand) counter++;
      }
    }
  }
  const result = b.result;
  const wire = JSON.stringify(b.serialize());
  const t = performance.now();
  if (i < 2) (b instanceof TeamBattle ? TeamBattle : CompetitiveBattle).restore(JSON.parse(wire));
  const restore = performance.now() - t;
  console.log(
    JSON.stringify({
      i,
      chapter,
      profile,
      variant,
      first: c.first,
      win: Number(result?.outcome === 'victory'),
      ko: Number(result?.reason === 'knockout'),
      reason: result?.reason ?? 'open',
      stands,
      recovered,
      counter,
      ap,
      turns: b.turn,
      auto,
      autoTime,
      plan,
      npc,
      ms,
      actions: b.sequence,
      bytes: wire.length,
      growth: wire.length - origin,
      restore: i < 2 ? restore : null,
      h: Number(result?.humanScore ?? 0n),
      a: Number(result?.allyScore ?? 0n),
      he: Number(b.status('human').stage === 'finished'),
      ae: Number(b instanceof TeamBattle && b.status('ally').stage === 'finished'),
    }),
  );
}
for (let i = 0; i < Math.min(32, Number(process.argv[2] ?? 2)); i++)
  for (const name of ['Solo', 'Early', 'Developed', 'Graduate', 'Hunter']) play(i, name);
