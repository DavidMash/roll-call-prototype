import { describe, expect, it } from 'vitest';
import type { ViewModelInstance } from '@rive-app/react-canvas';
import { initializeAndBindRiveDieInstance, riveDieBindings } from '../RiveDice';
import { createCursedDie } from './bosses';
import { createCollectibleDie } from './dice';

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
    expect(riveDieBindings({ die: createCollectibleDie(1), ...presentation })).toMatchObject({
      initialFace: 1, targetFace: 1, cursedActive: false,
      gradientColorCount: 1, gradientMode: 0, foilStrength: 0,
    });
  });

  it('binds the cursed seventh face without collectible effects', () => {
    const die = createCursedDie();
    die.value = 7;
    expect(riveDieBindings({ die, ...presentation })).toMatchObject({
      initialFace: 7, targetFace: 7, cursedActive: true,
      basicLevel: 0, chameleonUsesRemaining: 0, magneticUsesRemaining: 0,
    });
  });
});
