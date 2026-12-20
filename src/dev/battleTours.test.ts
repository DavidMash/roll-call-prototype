import { describe, it, expect } from 'vitest';
import { CompetitiveBattle } from '../game/battle';
import { authoredBattle, configuredBattle, playtestBuild, tours } from './battleFixtures';
import { targetForRound } from '../game/goals';

describe('battle review builds', () => {
  for (const tour of Object.keys(tours) as (keyof typeof tours)[]) {
    it(tour + ' preserves authored opponents and replays the opening', () => {
      for (const character of ['Hunter', 'Enforcer', 'Police', 'Wanderer'] as const) {
        const s = authoredBattle(character, 6, 'standard');
        const opponent = structuredClone(s.opponent);
        playtestBuild(s, tour);
        expect(s.opponent).toEqual(opponent);
        const config = configuredBattle(s);
        expect(config.endZone).toBe(targetForRound(6 * (tours[tour][1] - 1) + 1));
        const b = new CompetitiveBattle(config);
        expect(b.ap.remaining).toBe(1 + s.upgrades.quicken);
        expect(CompetitiveBattle.restore(b.serialize()).serialize()).toEqual(b.serialize());
        if (tour === 'late') {
          const board = b.inspect('human').board;
          expect(board.dice).toHaveLength(7);
          expect(board.flameSlots.filter(Boolean)).toHaveLength(5);
        }
      }
    });
  }
});
