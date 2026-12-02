import { createCollectibleDie, reconcileDieRankPool } from './dice';
import { newRun } from './engine';
import { rosterDice, syncActiveDiceProjection } from './inventory';
import { createDieEffect, effectOf, effectRuntime, resetDieRoundState } from './specialDice';
import type { GameState, SpecialDieType } from './types';

export type CursesPhase4Fixture = 'visual-roster' | 'scoring-playback' | 'roll-playback' | 'repair-playback';

function effects(state: GameState, dieId: number, values: Array<[SpecialDieType, number]>) {
  const die = state.diceInventory.instances[dieId];
  die.effects = values.map(([type, level]) => createDieEffect(die.id, type, level));
  reconcileDieRankPool(die);
  return die;
}

function ensureSevenDice(state: GameState): void {
  while (state.diceInventory.roster.filter(id => id !== null).length < 7) {
    let slot = state.diceInventory.roster.findIndex(id => id === null);
    if (slot < 0) {
      if (state.diceInventory.roster.length >= 7) break;
      slot = state.diceInventory.roster.length;
      state.diceInventory.roster.push(null);
    }
    const die = createCollectibleDie(state.diceInventory.nextDieId++);
    state.diceInventory.instances[die.id] = die;
    state.diceInventory.roster[slot] = die.id;
  }
}

/** Curated non-production states for Phase 4 canvas and playback QA. */
export function cursesPhase4Fixture(kind: CursesPhase4Fixture): GameState {
  const state = newRun(`phase-4-${kind}`).state;
  state.target = 1_000_000_000n;
  state.stats.rounds.at(-1)!.target = state.target;

  if (kind === 'visual-roster') {
    ensureSevenDice(state);
    const ids = state.diceInventory.roster.filter((id): id is number => id !== null);
    effects(state, ids[0], [['jealous', 1]]);
    effects(state, ids[1], [['brittle', 8]]);
    effects(state, ids[2], [['greedy', 6], ['furnace', 2], ['vintage', 3]]);
    effects(state, ids[3], [['hollow', 7], ['bonus', 2]]);
    effects(state, ids[4], [['pandora', 3], ['diminished', 5]]);
    effects(state, ids[5], [['jealous', 4], ['doubleTime', 2], ['workout', 3]]);
    effects(state, ids[6], [['jealous', 2], ['brittle', 3], ['greedy', 2], ['hollow', 2],
      ['pandora', 2], ['diminished', 2], ['magnetic', 1], ['conjoined', 1]]);
  } else if (kind === 'scoring-playback') {
    const die = effects(state, 0, [['jealous', 1], ['brittle', 2], ['greedy', 2], ['hollow', 1], ['bonus', 1]]);
    die.value = 1;
    state.gold = 10;
  } else if (kind === 'roll-playback') {
    const die = effects(state, 0, [['pandora', 3], ['diminished', 5]]);
    die.value = 1;
  } else {
    const first = effects(state, 0, [['brittle', 2]]);
    const second = effects(state, 1, [['brittle', 6], ['jealous', 1]]);
    state.target = 1n;
    state.stats.rounds.at(-1)!.target = state.target;
    first.value = 1;
    second.value = 1;
    rosterDice(state).slice(2).forEach((die, index) => { die.value = (index + 2) as 2 | 3 | 4; });
  }

  syncActiveDiceProjection(state);
  state.dieRoundState = resetDieRoundState(rosterDice(state));
  if (kind === 'visual-roster') {
    const broken = rosterDice(state)[1];
    effectRuntime(state.dieRoundState[broken.id], effectOf(broken, 'brittle'))!.brittleBroken = true;
  }
  return state;
}
