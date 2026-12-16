import { createCollectibleDie } from './dice';
import { newRun } from './engine';
import { activateHexer, HEXER_CURSES, processHexerRound } from './hexer';
import { syncActiveDiceProjection } from './inventory';
import { createDieEffect, resetDieRoundState } from './specialDice';
import type { GameState, HexerCurseType, RandomSource } from './types';

export type HexerFixture = 'inactive' | 'activated' | 'cooldown-six' | 'cooldown-one' | 'eligible'
  | 'forced-success' | 'forced-miss' | 'manifest-open-roster' | 'manifest-displacement'
  | 'affliction' | 'first-dialogue' | 'later-dialogue' | 'pending-refresh';

const fixed = (value: number): RandomSource => ({ next: () => value });

function fillStorage(state: GameState): void {
  state.diceInventory.storage.forEach((id, slot) => {
    if (id !== null) return;
    const die = createCollectibleDie(state.diceInventory.nextDieId++);
    state.diceInventory.instances[die.id] = die;
    state.diceInventory.storage[slot] = die.id;
  });
}

/** Curated development/test states; production never reads this module. */
export function hexerFixture(kind: HexerFixture, curse: HexerCurseType = 'jealous'): GameState {
  const state = newRun(`phase-3-${kind}`, fixed(.41), { rulesRevision: 10 }).state;
  if (kind === 'inactive') return state;
  activateHexer(state, fixed(.41));
  state.hexer.curseBag = [curse, ...HEXER_CURSES.filter(item => item !== curse)];
  if (kind === 'activated' || kind === 'cooldown-six') return state;
  state.round++;
  state.hexer.lastProcessedRoundKey = null;
  state.hexer.cooldownRemaining = kind === 'cooldown-one' ? 1 : 0;
  if (kind === 'forced-success') state.hexer.accumulatedBaseChanceBps = 10_000;
  if (kind === 'forced-miss') { state.hexer.accumulatedBaseChanceBps = 0; state.roundPlayCount = 5; }
  if (kind === 'manifest-open-roster') {
    const id = state.diceInventory.roster.at(-1)!;
    state.diceInventory.roster[state.diceInventory.roster.length - 1] = null;
    state.diceInventory.storage[0] = id;
  } else if (['affliction', 'forced-success'].includes(kind)) fillStorage(state);
  if (kind === 'later-dialogue') state.hexer.encounterCount = 7;
  if (kind === 'pending-refresh') state.hexer.encounterCount = 2;
  if (kind === 'affliction') {
    const target = state.diceInventory.instances[state.diceInventory.roster[0]!];
    target.effects.push(createDieEffect(target.id, curse));
  }
  syncActiveDiceProjection(state);
  state.dieRoundState = resetDieRoundState(state.dice.filter(die => die.owner === 'player'));
  if (kind === 'first-dialogue' || kind === 'later-dialogue' || kind === 'pending-refresh') {
    state.roundPlayCount = 0;
    processHexerRound(state, fixed(0), false);
    state.phase = 'hexer';
    if (kind === 'pending-refresh' && state.hexer.pendingEncounter)
      state.hexer.pendingEncounter.presentationPending = false;
  }
  return state;
}

export function hexerCooldownFixture(remaining: number): GameState {
  if (!Number.isInteger(remaining) || remaining < 0 || remaining > 6)
    throw new Error('Hexer cooldown fixture must be between 0 and 6.');
  const state = hexerFixture('eligible');
  state.hexer.cooldownRemaining = remaining;
  return state;
}
