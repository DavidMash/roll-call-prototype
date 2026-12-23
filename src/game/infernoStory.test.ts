import {expect,it} from 'vitest';
import {existsSync,writeFileSync} from 'node:fs';
import {openInfernoFixture} from '../dev/inferno/fixture';
import {archive,recordedBefore} from '../../tests/playtestReplay';
import {evaluateEngulfmentOffering,ownedEngulfmentAssets} from './engulfment';
import {infernoStory,recognized} from './infernoStory';
import {cloneGameState} from './ledger';
import {dispatch} from './engine';
import {loadPersistedRun,savePersistedRun} from './persistence';
import {flameOfferTrigger,plainDescription} from './effectDescriptions';
import {FLAME_IDS,FLAMES} from './flames';
import {flameBenefit,triggers} from '../components/flameCopy';

it('distinguishes possession from use without changing evaluation, offers or randomness',()=>{
  for(const [scene,stage] of Object.entries({first:'discovery',unused:'temptation',weak:'recognition',tier1:'recognition',return:'return'})){
    const state=openInfernoFixture(scene);
    const action={type:'ADVANCE_INFERNO_VISIT',stage:'intro',chapter:state.infernoVisit!.chapter,infernoActionId:state.nextActionId} as const;
    const control=dispatch(cloneGameState(state),action);
    const story=infernoStory(state);
    expect(story.stage,scene).toBe(stage);
    expect(infernoStory(state)).toEqual(story);
    const result=dispatch(state,action);
    expect(result.error).toBeUndefined();
    expect(result.state).toEqual(control.state);
    let saved='';
    const store={getItem:()=>saved,setItem:(_:string,s:string)=>{saved=s;}};
    expect(savePersistedRun(store,result.state)).toBe(true);
    const restored=loadPersistedRun(store,state.seed)!;
    if(scene==='weak'||scene==='tier1'){
      restored.infernoMeter.lastPresentedFlamePower=1;
      expect(recognized(restored)).toBe(true);
      expect(infernoStory(restored).stage).toBe('return');
    } else if(scene!=='return') expect(recognized(restored)).toBe(false);
  }
});
it.skipIf(!existsSync(archive))('keeps the recorded Box Set visit anonymous until Third Rail',()=>{
  expect(infernoStory(recordedBefore(119)).stage).toBe('discovery');
  const third=recordedBefore(294);
  expect(third.gold).toBe(95);
  expect(recognized(third)).toBe(false);
  expect(third.infernoMeter.lastPresentedFlamePower).toBe(1);
  expect(recordedBefore(295).gold).toBe(50);
  const terminal=recordedBefore(476);
  expect(terminal.round).toBe(17);
  expect(recognized(terminal)).toBe(false);
  const evidence=evaluateEngulfmentOffering(terminal,ownedEngulfmentAssets(terminal));
  expect(evidence.offeringMultiplier).toBeGreaterThan(1);
  if(process.env.FLAME_COPY_REVIEW) console.log('Partial Chapter 3 power',evidence.offeringMultiplier);
},30000);
it('previews every Flame at each investment without activating an Ember',()=>{
  expect(Object.keys(triggers).sort()).toEqual([...FLAME_IDS].sort());
  const rows=FLAME_IDS.map(id=>{
    expect(flameBenefit(id,0)).toBe('Inactive');
    for(let g=1;g<=100;g++) expect(flameBenefit(id,g),id).not.toMatch(/NaN|undefined|Infinity|Inactive/);
    return [FLAMES[id].name,plainDescription(flameOfferTrigger(id,22)),triggers[id],flameBenefit(id,100)];
  });
  expect(flameBenefit('thirdRail',45)).toBe('×1.1125 Charge');
  expect(flameBenefit('boxSet',5)).toBe('×1.55 XMULT');
  if(process.env.FLAME_COPY_REVIEW) writeFileSync('artifacts/phase-6d/copy.json',JSON.stringify(rows));
});
