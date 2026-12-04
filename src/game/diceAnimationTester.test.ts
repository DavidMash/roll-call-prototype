import { describe, expect, it } from 'vitest';
import { activeEncounterDice } from './bosses';
import { dispatch } from './engine';
import { effectOf, effectRuntime } from './specialDice';
import type { Board, CollectibleDie } from './types';
import {
  createDiceTesterRound, expandDiceTesterPlayback, magneticPreviewAnchorIds, type DiceTesterDie,
} from './diceAnimationTester';
import { projectRiveDicePlayback } from './riveDicePresentation';

function tankDeployed(event: { board: Board }, dieId: number) {
  const die = event.board.dice.find(candidate => candidate.owner === 'player' && candidate.id === dieId);
  const tank = die && die.owner === 'player' ? effectOf(die, 'tank') : undefined;
  return tank ? effectRuntime(event.board.dieRoundState[dieId], tank)?.tankDeployed : undefined;
}

describe('dice animation tester engine bridge', () => {
  it('constructs a seven-die roster with composable registered effects', () => {
    const loadout: DiceTesterDie[] = [
      { editorId: 1, effects: [] },
      { editorId: 2, effects: [{ type: 'clockwork', level: 2 }] },
      { editorId: 3, effects: [
        { type: 'chameleon', level: 3 },
        { type: 'furnace', level: 4 },
        { type: 'magnetic', level: 5 },
      ] },
      { editorId: 4, effects: [] },
      { editorId: 5, effects: [] },
      { editorId: 6, effects: [] },
      { editorId: 7, effects: [] },
    ];

    const result = createDiceTesterRound(loadout, 'seven-dice');
    const dice = activeEncounterDice(result.state).filter((die): die is CollectibleDie => die.owner === 'player');
    expect(dice).toHaveLength(7);
    expect(dice[2].effects.map(effect => [effect.type, effect.level])).toEqual([
      ['chameleon', 3], ['furnace', 4], ['magnetic', 5],
    ]);
  });

  it('previews and resolves Magnetic with the engine controller mapping', () => {
    const loadout: DiceTesterDie[] = [
      { editorId: 1, effects: [] },
      { editorId: 2, effects: [{ type: 'magnetic', level: 1 }] },
    ];
    const opening = createDiceTesterRound(loadout, 'magnetic-preview');
    const selection = { dieIds: [0], hand: null, intent: 'manual' as const };
    expect(magneticPreviewAnchorIds(opening.state, selection)).toEqual([1]);

    const reroll = dispatch(opening.state, { type: 'MANUAL_REROLL', dieIds: [0] });
    const roll = reroll.events.find(event => event.type === 'DICE_REROLL_STARTED');
    expect(roll?.rollResults).toEqual(expect.arrayContaining([
      expect.objectContaining({ dieId: 0, controller: 'magneticDie', controllerDieId: 1, attracted: true }),
    ]));
    const anchor = activeEncounterDice(reroll.state)
      .find((die): die is CollectibleDie => die.id === 1 && die.owner === 'player')!;
    const magnetic = effectOf(anchor, 'magnetic')!;
    expect(effectRuntime(reroll.state.dieRoundState[anchor.id], magnetic)?.invocationsRemaining).toBe(0);
  });

  it('presents a deployed Tank hold and fires its flat scoring contribution after base Pips', () => {
    const opening = createDiceTesterRound([
      { editorId: 1, effects: [] },
      { editorId: 2, effects: [{ type: 'tank', level: 1 }] },
    ], 'tank-playback');
    const deployed = dispatch(opening.state, { type: 'DEPLOY_TANK', dieId: 1 });
    expect(deployed.events.find(event => event.type === 'SPECIAL_DIE_EFFECT'
      && event.dieType === 'tank' && event.effectCause === 'deployment')).toBeDefined();
    const banked = dispatch(deployed.state, { type: 'MANUAL_REROLL', dieIds: [1] });
    const bankEvent = banked.events.find(event => event.type === 'SPECIAL_DIE_EFFECT'
      && event.dieType === 'tank' && event.effectCause === 'reroll_intercept');
    expect(bankEvent).toBeDefined();
    expect(tankDeployed(bankEvent!, 1)).toBe(true);
    expect(banked.events.find(event => event.type === 'DICE_REROLL_STARTED')?.rollResults?.[0])
      .toMatchObject({ controller: 'tank', intercepted: true });

    const scored = expandDiceTesterPlayback(dispatch(banked.state, {
      type: 'PLAY', hand: 'chance', dieIds: [0, 1],
    }));
    const scoreEventIndex = scored.events.findIndex(event => event.type === 'SPECIAL_DIE_EFFECT'
      && event.dieType === 'tank' && event.effectCause === 'score');
    const tankCueIndex = scored.events.findIndex(event => event.type === 'DIE_PIPS_RESOLVED'
      && event.resolvedDiePips?.dieId === 1
      && event.resolvedDiePips.components[0]?.effectType === 'tank');
    const normalPipsIndex = scored.events.findIndex(event => event.type === 'DIE_PIPS_RESOLVED'
      && event.resolvedDiePips?.dieId === 1
      && event.resolvedDiePips.components[0]?.kind === 'base');

    expect(scoreEventIndex).toBeGreaterThanOrEqual(0);
    expect(normalPipsIndex).toBeGreaterThan(scoreEventIndex);
    expect(tankCueIndex).toBeGreaterThan(normalPipsIndex);
    expect(scored.events[tankCueIndex].resolvedDiePips?.components[0]).toMatchObject({ effectType: 'tank', amount: 20 });
    expect(tankDeployed(scored.events[tankCueIndex], 1)).toBe(true);
  });

  it('uses the resolved DIE_FLIPPED event as the single Chameleon playback beat', () => {
    const opening = createDiceTesterRound([
      { editorId: 1, effects: [] },
      { editorId: 2, effects: [{ type: 'clockwork', level: 1 }] },
      { editorId: 3, effects: [
        { type: 'chameleon', level: 1 }, { type: 'furnace', level: 1 }, { type: 'magnetic', level: 2 },
      ] },
      { editorId: 4, effects: [{ type: 'bonus', level: 1 }] },
      { editorId: 5, effects: [{ type: 'magic', level: 1 }] },
    ], 'forged-chameleon-six-to-three-49');
    const initial = activeEncounterDice(opening.state)
      .filter((die): die is CollectibleDie => die.owner === 'player');
    expect(initial.map(die => die.value)).toEqual([2, 6, 3, 1, 3]);

    const canonical = dispatch(opening.state, { type: 'INVOKE_CHAMELEON', dieId: 2 });
    const canonicalTypes = canonical.events.map(event => event.type);
    const canonicalLedger = canonical.ledgerChunk;
    expect(canonical.events.some(event => event.type === 'SPECIAL_DIE_EFFECT'
      && event.dieType === 'chameleon')).toBe(true);
    const playback = expandDiceTesterPlayback(canonical);
    expect(playback.events.some(event => event.type === 'SPECIAL_DIE_EFFECT'
      && event.dieType === 'chameleon')).toBe(false);
    const flips = playback.events.filter(event => event.type === 'DIE_FLIPPED');
    expect(flips).toHaveLength(1);
    expect(flips[0]).toMatchObject({ dieIds: [2], previousFace: 3, resultFace: 1 });
    const changed = activeEncounterDice(playback.state)
      .find((die): die is CollectibleDie => die.owner === 'player' && die.id === 2)!;
    expect(changed.value).toBe(3);
    expect(changed.faces.map(face => face.rank)).toEqual([1, 2, 1, 4, 5, 6]);
    expect(canonical.events.map(event => event.type)).toEqual(canonicalTypes);
    expect(canonical.ledgerChunk).toBe(canonicalLedger);
    expect(projectRiveDicePlayback(canonical).ledgerChunk).toBe(canonicalLedger);
  });
});
