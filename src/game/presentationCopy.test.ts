import { expect, it } from 'vitest';
import { newRun } from './engine';
import { grantItem, itemActivationError, itemUseInstruction } from './items';
import { ensembles } from '../components/characters/portraits';

it('shows the settlement barrier of the actual Pelt ruleset',()=>{
  for(const rulesRevision of [23,27,28,29,30] as const){
    const run=newRun('pelt-copy',undefined,{rulesRevision}).state;
    const item=grantItem(run,'pelt');
    const deadline=rulesRevision<28?'Chapter’s end':'final Camp before the Guardian';
    expect(itemUseInstruction('pelt', rulesRevision)).toContain(deadline);
    expect(itemActivationError(run,item.id)).toContain(deadline);
  }
});
it('uses one Wanderer without flattening the traveling groups',()=>{
  expect(ensembles.pilgrim).toHaveLength(1);
  expect(ensembles.caravan).toHaveLength(5);
  expect(ensembles.cartel).toHaveLength(3);
});
