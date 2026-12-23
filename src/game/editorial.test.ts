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

import { dieSummary, forgedSummary } from './effectDescriptions';
import { SPECIAL_DICE } from './specialDice';
import { HANDS, handRequirement } from './hands';
import { ITEMS, itemEffect } from './items';
import { FLAMES, thirdRailChargeGain } from './flames';
import { flameBenefit, triggers } from '../components/flameCopy';
import type {Board, DieEffectInstance} from './types';

it('covers every equipment family and supported Hand',()=>{
  const board={rulesRevision:22} as Board;
  for(const {type} of Object.values(ITEMS)) expect(itemEffect(type,board)).toBeTruthy();
  for(const id of Object.keys(HANDS) as (keyof typeof HANDS)[]) expect(handRequirement(id)).not.toMatch(/undefined/);
  for(const id of Object.keys(SPECIAL_DICE) as (keyof typeof SPECIAL_DICE)[]) {
    for(const level of [1,3,5]) expect(dieSummary(id,level,22)).toMatch(/\w/);
  }
  expect(dieSummary('tank',3,22)).toContain('+60 PIPS');
  expect(dieSummary('liveCargo',2,22)).toContain('6 Hands');
  expect(dieSummary('fragileCargo',2,22)).toMatch(/10%.*permanently.*Left Hand/);
  expect(dieSummary('golden',2,22)).toContain('6 per Round');
  expect(forgedSummary([{type:'bonus',level:1},{type:'basic',level:2}] as DieEffectInstance[])).toBe('Face PIPS ×2, then +4 PIPS.');
  expect(itemEffect('taxEvasion',board)).toContain('25 percentage points');
  for(const id of Object.keys(FLAMES) as (keyof typeof FLAMES)[]){
    expect(triggers[id]).toBeTruthy();
    for(const gold of [1,50,100]) expect(flameBenefit(id,gold)).not.toMatch(/NaN|undefined|Infinity/);
  }
  expect(flameBenefit('thirdRail',100)).toBe('×'+thirdRailChargeGain(100)+' Charge');
});
