import {expect,it} from 'vitest';
import {flurryRange, maximumFlurryScore, qualifiesForFlurry} from './battleUpgrades';
import {GLOSSARY} from './glossary';
import {plainDescription,specialDieVerboseDescription} from './effectDescriptions';

it.each([1n,10n,11n,100n,101n,10n**100n])('reports the exact Flurry interval for %s', zone=>{
  const max = maximumFlurryScore(zone);
  expect(qualifiesForFlurry(max,zone)).toBe(max>0n);
  expect(qualifiesForFlurry(max+1n,zone)).toBe(false);
  expect(flurryRange(zone)).toContain(max ? max.toLocaleString('en-US') : 'No positive');
});
it('distinguishes team deadlines, reroll AP and wildcard qualification',()=>{
  expect(plainDescription(GLOSSARY.leftHand.definition)).toContain('Chance');
  expect(plainDescription(GLOSSARY.lastStand.definition)).toContain('team');
  expect(plainDescription(specialDieVerboseDescription('flywheel',2,22))).toContain('1 AP');
  expect(plainDescription(specialDieVerboseDescription('missingLink',1,22))).toContain('XL');
});
