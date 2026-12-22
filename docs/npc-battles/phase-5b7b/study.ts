// Bundle with esbuild from the checkout as documented in README.md.
import { authoredBattle, configuredBattle, equipHuman, humanBuilds } from '../../../src/dev/battleFixtures';
import { CompetitiveBattle } from '../../../src/game/battle';
import { observeBattle } from '../../../src/game/npcObservation';
import { planNpc } from '../../../src/game/npcController';

for (const profile of ['Wanderer', 'Police', 'Hunter', 'Enforcer'] as const) {
  for (const level of [1, 10]) {
    for (const build of humanBuilds) {
      const seed = '5b7b-' + profile + '-' + level;
      const f = authoredBattle(profile, level, seed);
      equipHuman(f, build);
      if (build === 'rogue') f.upgrades = { quicken: 3, flurry: true };
      f.first = level === 1 ? 'human' : 'opponent';
      f.zone = level === 1 ? '100' : '5000';
      const b = new CompetitiveBattle(configuredBattle(f));
      // This bound ends the probe only. It cannot settle the battle.
      while (!b.result && b.sequence < 96) {
        const config = b.active === 'human'
          ? { profile: 'Hunter' as const, tier: 2 as const }
          : { profile, tier: f.combat!.tier, combat: f.combat };
        const choice = planNpc(observeBattle(b), config);
        const { error } = b.submit(b.command(choice.action));
        if (error) throw Error([seed, build, error].join(' '));
      }
      console.log(JSON.stringify({ seed, build, actions: b.sequence, turn: b.turn,
        result: b.result?.reason ?? 'unresolved', outcome: b.result?.outcome }));
    }
  }
}
