import { describe, expect, it } from 'vitest';
import { createCollectibleDie } from './dice';
import {
  DIE_FINISH_MODE, DIE_FINISH_PRIORITY, DIE_FINISH_TUNING, enrichFinishColor,
  NORMAL_DIE_FINISH_HEX, RAINBOW_FINISH_HEXES, resolveDieFinish,
} from './dieFinish';
import { mergedEffects } from './forge';
import { createDieEffect, initialDieRoundRuntime, SPECIAL_DIE_TYPES } from './specialDice';
import { dieVisualPresentation } from './specialDiePresentation';
import type { CollectibleDie, SpecialDieType } from './types';

function dieWithTypes(types: readonly SpecialDieType[], levels: readonly number[] = []): CollectibleDie {
  const die = createCollectibleDie(40);
  die.effects = types.map((type, index) => createDieEffect(die.id, type, levels[index] ?? 1));
  return die;
}

describe('permanent die finish resolver', () => {
  it('covers every stable effect type and keeps Normal solid cream with black pips', () => {
    expect(new Set(DIE_FINISH_PRIORITY.map(definition => definition.type))).toEqual(new Set(SPECIAL_DIE_TYPES));
    expect(resolveDieFinish(createCollectibleDie(1))).toMatchObject({
      dieColor: { hex: NORMAL_DIE_FINISH_HEX },
      pipColor: { hex: '#000000' },
      gradientColorCount: 1,
      gradientMode: DIE_FINISH_MODE.solid,
      foilStrength: 0,
      distinctEffectCount: 0,
    });
  });

  it.each([
    ['liveCargo','#C0793B','#371D15'],['heavyCargo','#4C647C','#FFF8DE'],['fragileCargo','#DEB173','#462618'],
  ] as const)('uses the authored %s body and pip colors', (type, body, pips) => {
    expect(resolveDieFinish(createCollectibleDie(0,type))).toMatchObject({dieColor:{hex:body},pipColor:{hex:pips}});
  });

  it('uses the exact level-one signature as a non-foil solid', () => {
    expect(resolveDieFinish(createCollectibleDie(2, 'chameleon'))).toMatchObject({
      dieColor: { hex: '#A6C85E' },
      gradientColorCount: 1,
      gradientMode: DIE_FINISH_MODE.solid,
      foilStrength: 0,
      distinctEffectCount: 1,
    });
  });

  it('collapses a same-type fusion to one enriched solid stop', () => {
    const low = createCollectibleDie(2, 'magnetic', 1);
    const high = createCollectibleDie(7, 'magnetic', 3);
    const result = { ...low, effects: mergedEffects(low, high) };
    const finish = resolveDieFinish(result);
    expect(result.effects).toHaveLength(1);
    expect(result.effects[0].level).toBe(4);
    expect(finish).toMatchObject({
      gradientColorCount: 1,
      gradientMode: DIE_FINISH_MODE.solid,
      foilStrength: 0,
      distinctEffectCount: 1,
    });
    expect(finish.dieColor.hex).toBe(enrichFinishColor('#7AC6D8', 4).hex);
    expect(finish.dieColor.hex).not.toBe('#7AC6D8');
  });

  it('uses priority order for two through four custom stops regardless of Forge order', () => {
    const first = dieWithTypes(['bonus', 'vintage', 'tank', 'magic']);
    const reversed = { ...first, effects: [...first.effects].reverse() };
    for (let count = 2; count <= 4; count++) {
      const subset = { ...first, effects: first.effects.slice(0, count) };
      expect(resolveDieFinish(subset).gradientColorCount).toBe(count);
      expect(resolveDieFinish(subset).gradientMode).toBe(DIE_FINISH_MODE.horizontal);
    }
    expect(resolveDieFinish(first)).toEqual(resolveDieFinish(reversed));
    expect(resolveDieFinish(first).stops.map(color => color.hex)).toEqual([
      '#C99561', '#C19BE8', '#DF7C78', '#8DB5F0',
    ]);

    const a = dieWithTypes(['bonus']);
    a.id = 11;
    const b = dieWithTypes(['vintage']);
    b.id = 12;
    const ab = { ...a, effects: mergedEffects(a, b) };
    const ba = { ...a, effects: mergedEffects(b, a) };
    expect(resolveDieFinish(ab)).toEqual(resolveDieFinish(ba));
  });

  it('switches at exactly five distinct effects to the authored rainbow preset', () => {
    const types: SpecialDieType[] = ['vintage', 'chameleon', 'conjoined', 'doubleTime', 'teamPlayer'];
    const four = resolveDieFinish(dieWithTypes(types.slice(0, 4)));
    const five = resolveDieFinish(dieWithTypes(types));
    expect(four.gradientMode).toBe(DIE_FINISH_MODE.horizontal);
    expect(four.gradientColorCount).toBe(4);
    expect(five.gradientMode).toBe(DIE_FINISH_MODE.rainbow);
    expect(five.gradientColorCount).toBe(4);
    expect(five.stops.map(color => color.hex)).toEqual([...RAINBOW_FINISH_HEXES]);
  });

  it('enriches each component by its own level and raises mixed foil with diminishing returns', () => {
    const levelOne = resolveDieFinish(dieWithTypes(['furnace', 'bonus'], [1, 1]));
    const leveled = resolveDieFinish(dieWithTypes(['furnace', 'bonus'], [5, 3]));
    expect(levelOne.stops.map(color => color.hex)).toEqual(['#ED9561', '#8DB5F0']);
    expect(levelOne.foilStrength).toBe(DIE_FINISH_TUNING.baseFoilStrength);
    expect(leveled.stops[0].hex).toBe(enrichFinishColor('#ED9561', 5).hex);
    expect(leveled.stops[1].hex).toBe(enrichFinishColor('#8DB5F0', 3).hex);
    expect(leveled.foilStrength).toBeCloseTo(0.30 + 0.60 * (1 - Math.exp(-0.24 * 6)), 10);
    expect(leveled.foilStrength).toBeGreaterThan(levelOne.foilStrength);
    expect(leveled.foilStrength).toBeLessThanOrEqual(0.9);
  });

  it('does not let spent round uses change static or Rive finish inputs', () => {
    const die = dieWithTypes(['magic', 'magnetic'], [3, 2]);
    const runtime = initialDieRoundRuntime(die);
    const before = resolveDieFinish(die);
    const presentationBefore = dieVisualPresentation(die, runtime);
    for (const effect of die.effects) runtime.effects[effect.id].invocationsRemaining = 0;
    expect(resolveDieFinish(die)).toEqual(before);
    expect(dieVisualPresentation(die, runtime)).toEqual(presentationBefore);
  });
});
