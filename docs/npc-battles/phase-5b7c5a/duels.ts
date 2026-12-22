import { createHash } from 'node:crypto';
import { CompetitiveBattle } from '../../../src/game/battle';
import { authoredBattle, configuredBattle } from '../../../src/dev/battleFixtures';
import { observeBattle } from '../../../src/game/npcObservation';
import { planNpc } from '../../../src/game/npcController';
for (const profile of ['Police', 'Hunter', 'Wanderer', 'Enforcer'] as const) {
  const f = authoredBattle(profile, 5, 'team-baseline');
  const c = configuredBattle(f);
  const b = new CompetitiveBattle(c);
  for (let i = 0; !b.result && i < 60; i++) {
    const npc = b.active === 'opponent';
    const { action } = planNpc(
      observeBattle(b),
      npc ? { profile, tier: f.combat!.tier, combat: f.combat } : { profile: 'Police', tier: 1 },
    );
    const r = b.submit(b.command(action));
    if (r.error) throw Error(r.error);
  }
  const replay = CompetitiveBattle.restore(b.serialize());
  const digest = (x: CompetitiveBattle) =>
    createHash('sha256')
      .update(
        JSON.stringify(
          [x.serialize(), x.events, x.inspect('human'), x.inspect('opponent'), x.result],
          (_, v) => (typeof v === 'bigint' ? String(v) + 'n' : v),
        ),
      )
      .digest('hex');
  if (digest(b) !== digest(replay)) throw Error('Replay mismatch');
  console.log(profile, b.sequence, b.result?.reason, digest(b));
}
