import { describe, expect, it } from 'vitest';
import type { ViewModelInstance } from '@rive-app/react-canvas';
import {
  applyOpeningRiveCommand, initializeAndBindRiveDieInstance, RIVE_DIE_EXPECTED_CONTRACT, riveAttachmentPresenceMask,
  RIVE_PROPERTY_ALIASES, riveCuesForEvent, riveDieBindings,
  triggerRiveCue, writeRiveBinding,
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
  it('accepts fractional values after a normal float32 WebAssembly round-trip', () => {
    let stored = 0;
    const property = { get value() { return stored; }, set value(value: number) { stored = Math.fround(value); } };
    const instance = { number: () => property } as unknown as ViewModelInstance;
    const requested = 0.30 + 0.60 * (1 - Math.exp(-0.24 * 2));
    expect(writeRiveBinding(instance, 'foilStrength', requested)).toMatchObject({
      success: true, attemptedValue: requested, acceptedValue: Math.fround(requested),
    });
  });

  it('binds permanent Cargo levels, preview sentinels and explicit zero independently on reused Dice', () => {
    const die = createCollectibleDie(7, 'liveCargo', 2);
    die.effects.push(createDieEffect(7,'heavyCargo',3),createDieEffect(7,'fragileCargo'),createDieEffect(7,'golden'));
    const runtime = initialDieRoundRuntime(die);
    runtime.effects['7:liveCargo'].invocationsRemaining = 0;
    runtime.effects['7:heavyCargo'].invocationsRemaining = 0;
    expect(riveDieBindings({...presentation,die,runtime})).toMatchObject({liveCargoLevel:2,heavyCargoLevel:3,
      fragileCargoLevel:1,liveCargoUsesRemaining:0,heavyCargoRerollsRemaining:0});
    expect(riveDieBindings({...presentation,die,preview:true})).toMatchObject({liveCargoUsesRemaining:-1,heavyCargoRerollsRemaining:-1});
    expect(riveDieBindings({...presentation,die:createCollectibleDie(8)})).toMatchObject({liveCargoLevel:0,
      heavyCargoLevel:0,fragileCargoLevel:0});
    for (const key of ['triggerLiveCargo','triggerHeavyCargo','triggerFragileCargo','triggerFragileCargoBreak'])
      expect(RIVE_DIE_EXPECTED_CONTRACT[key]).toBe('trigger');
  });

  it('requires the authored opening-roll toggle', () => {
    expect(RIVE_DIE_EXPECTED_CONTRACT.initialRoll).toBe('boolean');
    expect(RIVE_DIE_EXPECTED_CONTRACT.previewMode).toBe('boolean');
    expect(RIVE_DIE_EXPECTED_CONTRACT.showNumbers).toBe('boolean');
    expect(RIVE_DIE_EXPECTED_CONTRACT.attachmentPresenceMask).toBe('number');
    expect(RIVE_DIE_EXPECTED_CONTRACT.tankDeployed).toBe('boolean');
    expect(RIVE_DIE_EXPECTED_CONTRACT.triggerTankBudge).toBe('trigger');
    expect(RIVE_DIE_EXPECTED_CONTRACT.jealousLevel).toBe('number');
    expect(RIVE_DIE_EXPECTED_CONTRACT.brittleBroken).toBe('boolean');
    expect(RIVE_DIE_EXPECTED_CONTRACT.triggerPandora).toBe('trigger');
    expect(RIVE_PROPERTY_ALIASES).toMatchObject({
      pandoraLevel: 'pandorasLevel', triggerPandora: 'triggerPandoras',
    });
    expect(RIVE_DIE_EXPECTED_CONTRACT.triggerInitialRoll).toBeUndefined();
  });

  it('binds every Cursed level without clamping and clears absent values', () => {
    const die = createCollectibleDie(41);
    die.effects = [
      createDieEffect(die.id, 'jealous', 12), createDieEffect(die.id, 'brittle', 9),
      createDieEffect(die.id, 'greedy', 15), createDieEffect(die.id, 'hollow', 11),
      createDieEffect(die.id, 'pandora', 3), createDieEffect(die.id, 'diminished', 5),
    ];
    const runtime = initialDieRoundRuntime(die);
    effectRuntime(runtime, effectOf(die, 'brittle'))!.brittleBroken = true;
    expect(riveDieBindings({ die, ...presentation, runtime })).toMatchObject({
      jealousLevel: 12, brittleLevel: 9, brittleBroken: true,
      greedyLevel: 15, hollowLevel: 11, pandoraLevel: 3, diminishedLevel: 5,
    });
    expect(riveDieBindings({ die: createCollectibleDie(42), ...presentation })).toMatchObject({
      jealousLevel: 0, brittleLevel: 0, brittleBroken: false,
      greedyLevel: 0, hollowLevel: 0, pandoraLevel: 0, diminishedLevel: 0,
    });
  });

  it('uses only authoritative Cursed activation provenance for transient cues', () => {
    const special = (dieType: 'jealous' | 'greedy' | 'hollow' | 'pandora' | 'diminished', effectCause: string) => ({
      type: 'SPECIAL_DIE_EFFECT', dieIds: [7], dieType, effectCause,
    }) as never;
    expect(riveCuesForEvent(7, special('jealous', 'score_retrigger'))).toEqual(['triggerJealous']);
    expect(riveCuesForEvent(7, special('greedy', 'play'))).toEqual(['triggerGreedy']);
    expect(riveCuesForEvent(7, special('hollow', 'score'))).toEqual(['triggerHollow']);
    expect(riveCuesForEvent(7, special('pandora', 'post_roll'))).toEqual(['triggerPandora']);
    expect(riveCuesForEvent(7, special('diminished', 'post_roll'))).toEqual(['triggerDiminished']);
    expect(riveCuesForEvent(7, special('pandora', 'score'))).toEqual([]);
    expect(riveCuesForEvent(7, special('greedy', 'score_retrigger'))).toEqual([]);
    expect(riveCuesForEvent(8, special('jealous', 'score_retrigger'))).toEqual([]);
    expect(riveCuesForEvent(7, null)).toEqual([]);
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
      initialFace: 1, targetFace: 1, previewMode: false, initialRoll: true, showNumbers: false,
      gradientColorCount: 1, gradientMode: 0, foilStrength: 0,
    });
    expect(Object.keys(bindings).indexOf('targetFace'))
      .toBeLessThan(Object.keys(bindings).indexOf('initialRoll'));
    expect(Object.keys(bindings).indexOf('previewMode'))
      .toBeLessThan(Object.keys(bindings).indexOf('initialRoll'));
    expect(riveDieBindings({ die: createCollectibleDie(2), ...presentation, preview: true }).previewMode).toBe(true);
    expect(riveDieBindings({ die: createCollectibleDie(3), ...presentation, previewMode: true }).previewMode).toBe(true);
  });

  it('caches only successful detached-instance writes', () => {
    const instance = {
      number: (name: string) => name === 'targetFace' ? null : ({ value: 0 }),
      boolean: () => ({ value: false }),
      color: () => null,
    } as unknown as ViewModelInstance;
    const writes: Array<{ name: string; success: boolean }> = [];
    const applied = initializeAndBindRiveDieInstance({ setViewModelInstance: () => undefined, bind: () => undefined },
      instance, { initialFace: 2, targetFace: 5, initialRoll: false }, 0,
      result => writes.push({ name: result.name, success: result.success }));
    expect(applied).toMatchObject({ initialFace: 2, initialRoll: false, rollId: 0 });
    expect(applied).not.toHaveProperty('targetFace');
    expect(writes).toContainEqual({ name: 'targetFace', success: false });
  });

  it('holds initialRoll false on target failure and publishes one opener after a successful retry', () => {
    const values = new Map<string, number | boolean>([['targetFace', 2], ['initialRoll', false]]);
    const writes: string[] = [];
    let failTargetWrites = 1;
    const instance = {
      number: (name: string) => {
        if (name === 'targetFace' && failTargetWrites-- > 0) return null;
        return {
          get value() { return Number(values.get(name) ?? 0); },
          set value(value: number) { values.set(name, value); writes.push(`${name}:${value}`); },
        };
      },
      boolean: (name: string) => ({
        get value() { return Boolean(values.get(name)); },
        set value(value: boolean) { values.set(name, value); writes.push(`${name}:${value}`); },
      }),
      color: () => null,
    } as unknown as ViewModelInstance;
    const applied = { targetFace: 2, initialRoll: false };

    const failed = applyOpeningRiveCommand(instance, 5, applied);
    expect(failed.published).toBe(false);
    expect(failed.targetWrite).toMatchObject({ success: false, failure: 'missing' });
    expect(values.get('initialRoll')).toBe(false);
    expect(writes).not.toContain('initialRoll:true');

    const retried = applyOpeningRiveCommand(instance, 5, applied);
    expect(retried.published).toBe(true);
    expect(values.get('targetFace')).toBe(5);
    expect(values.get('initialRoll')).toBe(true);
    expect(writes).toEqual(['targetFace:5', 'initialRoll:true']);
  });

  it('publishes an opening edge when the resolved face repeats the displayed face', () => {
    const values = new Map<string, number | boolean>([['targetFace', 4], ['initialRoll', false]]);
    const transitions: boolean[] = [];
    const instance = {
      number: (name: string) => ({
        get value() { return Number(values.get(name) ?? 0); },
        set value(value: number) { values.set(name, value); },
      }),
      boolean: (name: string) => ({
        get value() { return Boolean(values.get(name)); },
        set value(value: boolean) { values.set(name, value); transitions.push(value); },
      }),
      color: () => null,
    } as unknown as ViewModelInstance;
    const applied = { targetFace: 4, initialRoll: false };
    expect(applyOpeningRiveCommand(instance, 4, applied).published).toBe(true);
    expect(transitions).toEqual([true]);
    expect(values.get('targetFace')).toBe(4);
  });

  it('writes and fires the shipped Pandora aliases through the singular app contract', () => {
    const values = new Map<string, number>();
    const fired: string[] = [];
    const instance = {
      number: (name: string) => name === 'pandoraLevel' ? null : ({
        get value() { return values.get(name) ?? 0; },
        set value(value: number) { values.set(name, value); },
      }),
      boolean: () => null,
      color: () => null,
      trigger: (name: string) => name === 'triggerPandoras' ? { trigger: () => fired.push(name) } : null,
    } as unknown as ViewModelInstance;
    initializeAndBindRiveDieInstance({ setViewModelInstance: () => undefined, bind: () => undefined },
      instance, { pandoraLevel: 3 }, 0);
    expect(values.get('pandorasLevel')).toBe(3);
    expect(triggerRiveCue(instance, 'triggerPandora')).toBe(true);
    expect(fired).toEqual(['triggerPandoras']);
  });

  it('allows presentation surfaces to enlarge only the authored Rive die', () => {
    const die = createCollectibleDie(1);
    expect(riveDieBindings({ die, ...presentation }).size).toBe(100);
    expect(riveDieBindings({ die, ...presentation, riveSize: 150 }).size).toBe(150);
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
      initialFace: 7, targetFace: 7,
      attachmentPresenceMask: 0, basicLevel: 0, chameleonUsesRemaining: 0, magneticUsesRemaining: 0,
      jealousLevel: 0, brittleLevel: 0, brittleBroken: false,
    });
  });
});
