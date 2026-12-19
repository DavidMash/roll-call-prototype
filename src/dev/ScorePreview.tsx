import { useState } from 'react';
import DiceAnimationTester from '../DiceAnimationTester';
import { createDiceTesterRound, type DiceTesterDie } from '../game/diceAnimationTester';
import { canonicalPlayPreview } from '../game/playPreview';
import { emptySelection, selectBoardHand } from '../game/selection';

function makeFixture(scene: string) {
  const seed = 'projection-5b5b1';
  const loadout: DiceTesterDie[] = Array.from({ length: 5 }, (_, editorId) => ({ editorId, effects: [] }));
  if (scene === 'forged') {
    loadout[0].effects = [
      { type: 'doubleTime', level: 2 },
      { type: 'basic', level: 4 },
    ];
    loadout[1].effects = [{ type: 'kingpin', level: 2 }];
    loadout[2].effects = [
      { type: 'clockwork', level: 1 },
      { type: 'magic', level: 2 },
    ];
  }
  if (scene === 'uncertain') for (const die of loadout) die.effects = [{ type: 'jumpingBean', level: 1 }];
  const round = createDiceTesterRound(loadout, seed);
  // Start after the opening roll. Keep the subsequent resolution queue intact.
  round.events = [];
  const board = round.state;
  if (scene === 'huge') board.infernoMultiplier = 10n ** 405n;
  const selection = selectBoardHand(board, emptySelection(), 'chance');
  const amount = canonicalPlayPreview(board, 'chance', selection.dieIds).score;
  board.score = amount * 2n;
  board.target =
    scene === 'exact'
      ? board.score + amount
      : scene === 'over'
        ? board.score + 1n
        : scene === 'tiny'
          ? amount * 5000n
          : amount * 5n;
  board.stats.rounds[0].target = board.target;
  board.stats.rounds[0].finalScore = board.score;
  return { round, selection, seed, loadout };
}
export default function ScorePreview() {
  const [fixture] = useState(() => makeFixture(location.search.slice(1)));
  return <DiceAnimationTester fixture={fixture} startingDice={() => fixture.loadout} />;
}
