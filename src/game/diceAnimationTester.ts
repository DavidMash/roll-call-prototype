import { createCollectibleDie, reconcileDieRankPool } from './dice';
import { newRun } from './engine';
import { projectHandPlayback } from './handPlayback';
import type { PlaybackSpeed } from './playback';
import type { ScenarioDefinition } from './scenarios';
import { createDieEffect } from './specialDice';
import type { CollectibleDie, Resolution, SpecialDieType } from './types';

export { magneticPreviewAnchorIds, riveActivePoses } from './riveDicePresentation';

export interface DiceTesterEffect {
  type: SpecialDieType;
  level: number;
}

export interface DiceTesterDie {
  editorId: number;
  blackMarketAppreciation?: number;
  effects: DiceTesterEffect[];
}

export function createTesterCollectibleDie(definition: DiceTesterDie, dieId: number): CollectibleDie {
  const die = createCollectibleDie(dieId);
  if (definition.blackMarketAppreciation) die.blackMarketAppreciation = definition.blackMarketAppreciation;
  die.effects = definition.effects.map(effect => createDieEffect(dieId, effect.type, effect.level));
  reconcileDieRankPool(die);
  return die;
}

function testerScenario(loadout: readonly DiceTesterDie[]): ScenarioDefinition {
  const startingInfernoRewards = loadout.length >= 7
    ? ['expandedRoster', 'expandedRoster2'] as const
    : loadout.length === 6 ? ['expandedRoster'] as const : undefined;
  return {
    id: 'house-rules',
    version: 1,
    name: 'Dice Animation Tester',
    tagline: 'An isolated animation test round.',
    startingTarget: 1_000_000_000n,
    startingGold: 100,
    startingTemper: 0,
    startingLives: 3,
    roster: loadout.map((die, rosterSlot) => ({ rosterSlot,
      ...(die.blackMarketAppreciation && { blackMarketAppreciation: die.blackMarketAppreciation }),
      effects: die.effects.map(effect => ({ key: effect.type, level: effect.level })) })),
    flames: [],
    ...(startingInfernoRewards ? { startingInfernoRewards } : {}),
    handTraining: { all: 1 },
  };
}

/** The scenario bootstrap constructs the roster without entering the scenario persistence slot. */
export function createDiceTesterRound(loadout: readonly DiceTesterDie[], seed: string): Resolution {
  if (loadout.length < 1 || loadout.length > 7) throw new Error('The tester roster must contain one to seven dice.');
  return expandDiceTesterPlayback(newRun(seed, undefined, { scenario: testerScenario(loadout) }));
}

/** The tester omits navigation barriers after applying the shared Rive presentation projection. */
export function expandDiceTesterPlayback(resolution: Resolution, speed: PlaybackSpeed = 'sequenced'): Resolution {
  const projected = projectHandPlayback(resolution, true, speed);
  return { ...projected, events: projected.events.filter(event =>
    event.type !== 'CHAPTER_STARTED' && event.type !== 'MAP_TRANSITION') };
}
