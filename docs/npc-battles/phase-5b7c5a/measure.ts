import { TeamBattle } from '../../../src/game/teamBattle';
import { CompetitiveBattle } from '../../../src/game/battle';
import { teamFixture, newDiagnostic } from '../../../src/dev/teamFixtures';
import { observeBattle } from '../../../src/game/npcObservation';
import { planNpc } from '../../../src/game/npcController';
import { battlePlays } from '../../../src/game/battleAvailability';
import { serialize } from 'node:v8';
const { ally, allyAP, controllers, windows, attempt, provenance, ...duel } = teamFixture('Police');
// Present Police the same opening tray in both samples. This script measures ownership, not initiative.
const c = { ...duel, ally, allyAP, controllers, windows: [windows[0], windows[2]], attempt, provenance };
function time(fn: () => unknown, prepare?: () => void) {
  const samples = [];
  for (let i = 0; i < 21; i++) {
    prepare?.();
    const start = performance.now();
    fn();
    if (i) samples.push(performance.now() - start);
  }
  samples.sort((a, b) => a - b);
  return ((samples[9]+samples[10])/2).toFixed(3);
}
for (const team of [false, true]) {
  const make = () => (team ? new TeamBattle(c) : new CompetitiveBattle(duel));
  const b = make();
  const action = battlePlays(b.inspect('human').board)[0];
  function commit(x: typeof b) {
    return x instanceof TeamBattle ? x.human(x.ticket(), action) : x.submit(x.command(action));
  }
  const preview = time(() =>
    b instanceof TeamBattle ? b.preview('human', action) : b.preview('human', action.hand, action.dieIds),
  );
  let sample: typeof b;
  const command = time(() => commit(sample), () => { sample = make(); });
  commit(b);
  const obs = () => (b instanceof TeamBattle ? b.request().observation : observeBattle(b));
  const o = obs(),
    cfg = controllers.opponent;
  const snapshot = b.serialize();
  console.log(team ? 'three' : 'two', {
    init: time(make),
    command,
    preview,
    observation: time(obs),
    plan: time(() => planNpc(o, cfg)),
    save: time(() => JSON.stringify(b.serialize())),
    restore: time(() => (team ? TeamBattle.restore(snapshot) : CompetitiveBattle.restore(snapshot))),
    bytes: Buffer.byteLength(JSON.stringify(snapshot)),
    state: serialize(b).length,
    events: serialize(b.events).length,
  });
}
const b = newDiagnostic('Police');
for (let i = 0; b.active && i < 15; i++) {
  const id = b.active;
  if (id === 'human') b.human(b.ticket(), battlePlays(b.inspect(id).board)[0]);
  else b.step();
  console.log(id, b.events.at(-1)?.action?.type, b.inspect(id).board.score);
}
