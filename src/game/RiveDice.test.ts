import { describe, expect, it } from 'vitest';
import type { ViewModelInstance } from '@rive-app/react-canvas';
import {
  initializeAndBindRiveDieInstance, RIVE_DIE_EXPECTED_CONTRACT, riveAttachmentPresenceMask,
  riveCuesForEvent, riveDieBindings,
} from '../RiveDice';
import { createCollectibleDie } from './dice';
import { createDieEffect, effectOf, effectRuntime, initialDieRoundRuntime } from './specialDice';
import type { EncounterDie } from './types';

const encounterDie = (): EncounterDie => ({ id: -1, owner: 'boss', encounterId: 'test:encounter', value: 1,
  faces: [1, 2, 3, 4, 5, 6, 7].map(rank => ({ rank: rank as EncounterDie['faces'][number]['rank'] })) });

const presentation = {
  runtime: undefined,
  selected: false,
  locked: false,
  fetchActive: false,
  hotPotatoActive: false,
  poses: [],
  preview: false,
} as const;

describe('Rive die bindings', () => {
  it('requires the authored opening-roll toggle', () => {
    expect(RIVE_DIE_EXPECTED_CONTRACT.initialRoll).toBe('boolean');
    expect(RIVE_DIE_EXPECTED_CONTRACT.showNumbers).toBe('boolean');
    expect(RIVE_DIE_EXPECTED_CONTRACT.attachmentPresenceMask).toBe('number');
    expect(RIVE_DIE_EXPECTED_CONTRACT.tankDeployed).toBe('boolean');
    expect(RIVE_DIE_EXPECTED_CONTRACT.triggerTankBudge).toBe('trigger');
    expect(RIVE_DIE_EXPECTED_CONTRACT.triggerInitialRoll).toBeUndefined();
  });

  it('binds authoritative Tank deployment and cues only a blocked ordinary Roll', () => {
    const die = createCollectibleDie(4);
    die.effects = [createDieEffect(die.id, 'tank', 6)];
    const runtime = initialDieRoundRuntime(die);
    expect(riveDieBindings({ die, ...presentation, runtime })).toMatchObject({ tankLevel: 6, tankDeployed: false });
    effectRuntime(runtime, effectOf(die, 'tank'))!.tankDeployed = true;
    expect(riveDieBindings({ die, ...presentation, runtime })).toMatchObject({ tankLevel: 6, tankDeployed: true });
    const blocked = { type: 'DICE_REROLL_STARTED', dieIds: [4], rollResults: [{ dieId: 4, resultFace: 1,
      controller: 'tank', weighted: false, attracted: false, intercepted: true }] } as never;
    expect(riveCuesForEvent(4, blocked)).toEqual(['triggerTankBudge']);
    const allowed = { type: 'DICE_REROLL_STARTED', dieIds: [4], rollResults: [{ dieId: 4, resultFace: 2,
      controller: 'clockworkDie', weighted: false, attracted: false }] } as never;
    expect(riveCuesForEvent(4, allowed)).toEqual(['triggerClockwork']);
  });

  it('retains an existing roll-controller cue on the opening launch beat', () => {
    const event = {
      type: 'DICE_REROLL_STARTED', rollReason: 'initial_round', dieIds: [4],
      rollResults: [{ dieId: 4, resultFace: 3, controller: 'clockworkDie', weighted: false, attracted: false }],
    } as never;
    expect(riveCuesForEvent(4, event, { key: 'opening', targetFace: 3, phase: 'launch' }))
      .toEqual(['triggerClockwork']);
    expect(riveCuesForEvent(4, event, { key: 'opening', targetFace: 3, phase: 'flying' })).toEqual([]);
  });

  it('populates a fresh instance before attaching and binding it', () => {
    const values = new Map<string, number | boolean>();
    const order: string[] = [];
    const instance = {
      number: (name: string) => ({
        get value() { return Number(values.get(name) ?? 0); },
        set value(value: number) { values.set(name, value); order.push(`set:${name}:${value}`); },
      }),
      boolean: (name: string) => ({
        get value() { return Boolean(values.get(name)); },
        set value(value: boolean) { values.set(name, value); order.push(`set:${name}:${value}`); },
      }),
    } as unknown as ViewModelInstance;
    const host = {
      setViewModelInstance: (attached: ViewModelInstance | null) => {
        expect(attached).toBe(instance);
        expect(Object.fromEntries(values)).toEqual({
          basicLevel: 0, hitchhikerUsesRemaining: 0, conjoinedActive: false, rollId: 0,
        });
        order.push('attach');
      },
      bind: () => order.push('bind'),
    };

    expect(initializeAndBindRiveDieInstance(host, instance, {
      basicLevel: 0, hitchhikerUsesRemaining: 0, conjoinedActive: false,
    }, 0)).toEqual({ basicLevel: 0, hitchhikerUsesRemaining: 0, conjoinedActive: false, rollId: 0 });
    expect(order).toEqual([
      'set:basicLevel:0', 'set:hitchhikerUsesRemaining:0', 'set:conjoinedActive:false',
      'set:rollId:0', 'attach', 'bind',
    ]);
  });

  it('keeps collectible dice on the normal finish/effect path', () => {
    const bindings = riveDieBindings({ die: createCollectibleDie(1), ...presentation });
    expect(bindings).toMatchObject({
      initialFace: 1, targetFace: 1, initialRoll: true, showNumbers: false, cursedActive: false,
      gradientColorCount: 1, gradientMode: 0, foilStrength: 0,
    });
    expect(Object.keys(bindings).indexOf('targetFace'))
      .toBeLessThan(Object.keys(bindings).indexOf('initialRoll'));
  });

  it('allows presentation surfaces to enlarge only the authored Rive die', () => {
    const die = createCollectibleDie(1);
    expect(riveDieBindings({ die, ...presentation }).size).toBe(100);
    expect(riveDieBindings({ die, ...presentation, riveSize: 200 }).size).toBe(200);
  });

  it('derives attachment presence from permanent forged effects even after Uses are spent', () => {
    const die = createCollectibleDie(9);
    die.effects = (['magnetic', 'clockwork', 'flywheel', 'hitchhiker', 'conjoined'] as const)
      .map(type => createDieEffect(die.id, type, 1));
    const runtime = initialDieRoundRuntime(die);
    for (const effect of die.effects) {
      const effectState = effectRuntime(runtime, effect)!;
      effectState.invocationsRemaining = 0;
      effectState.clockworkRolls = 3;
    }

    expect(riveAttachmentPresenceMask(die)).toBe(31);
    expect(riveDieBindings({ die, ...presentation, runtime })).toMatchObject({
      attachmentPresenceMask: 31,
      magneticUsesRemaining: 0,
      clockworkUsesRemaining: 0,
      flywheelUsesRemaining: 0,
      hitchhikerUsesRemaining: 0,
      conjoinedUsesRemaining: 0,
    });
    expect(riveDieBindings({ die, ...presentation, preview: true }).attachmentPresenceMask).toBe(31);
    expect(riveDieBindings({ die: createCollectibleDie(10), ...presentation }).attachmentPresenceMask).toBe(0);
    expect(riveAttachmentPresenceMask(encounterDie())).toBe(0);
  });

  it('projects the requested Rive face style without changing the die face', () => {
    expect(riveDieBindings({ die: createCollectibleDie(1), ...presentation, showNumbers: true }))
      .toMatchObject({ initialFace: 1, targetFace: 1, showNumbers: true });
  });

  it('binds the cursed seventh face without collectible effects', () => {
    const die = encounterDie();
    die.value = 7;
    expect(riveDieBindings({ die, ...presentation })).toMatchObject({
      initialFace: 7, targetFace: 7, cursedActive: true,
      attachmentPresenceMask: 0, basicLevel: 0, chameleonUsesRemaining: 0, magneticUsesRemaining: 0,
    });
  });
});
