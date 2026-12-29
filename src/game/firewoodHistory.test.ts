import {it,expect} from 'vitest';
import {dispatch,newRun} from './engine';
import {grantItem} from './items';
import {placeFlameInstance,recalculateMaxCharge} from './flames';
import {firewoodHistory} from './firewoodHistory';
import {summarizeRunHistoryV2} from './runHistoryV2Summary';
import {renderGroupedRunHistoryV2} from './runHistoryV2Renderer';

it.each([5,80])('projects one Firewood transaction from %i without editing evidence',before=>{
  const state=newRun('firewood',undefined,{rulesRevision:23}).state;
  const f=placeFlameInstance(state,'ultimate',before);
  recalculateMaxCharge(state);
  state.itemDiscovery.chapterOneCompleted=true;
  const item=grantItem(state,'firewood');
  const r=dispatch(state,{type:'ACTIVATE_ITEM',itemId:item.id,target:{kind:'ember',flameInstanceId:f.instanceId}});
  const events=r.ledgerChunk.events;
  const raw=structuredClone(events);
  const view=firewoodHistory(events);
  const credit=Math.min(30,100-before);
  expect(view.credit).toBe(credit);
  expect(events.length-view.events.length).toBe(before===80?2:1);
  expect(summarizeRunHistoryV2(events).experienced.flameLifecycle).toMatchObject({stokedGold:credit,bonfires:Number(before===80)});
  expect(renderGroupedRunHistoryV2(events).match(/FLAME · stoked/g)).toHaveLength(1);
  expect(r.state.temper).toBe(before===80?10:0);
  expect(events).toEqual(raw);
  const stokes=events.filter(e=>e.kind==='flame_changed'&&e.change.type==='stoked');
  expect(firewoodHistory(stokes).events).toHaveLength(2);
  for(const field of ['actionId','timelineId','attempt','seq'] as const){
    const changed=structuredClone(events);
    changed[events.indexOf(stokes[1])][field]++;
    expect(firewoodHistory(changed).events).toHaveLength(events.length);
  }
  const changed=structuredClone(events);
  const other=changed[events.indexOf(stokes[1])];
  if(other.kind==='flame_changed'&&other.change.type==='stoked')other.change.instanceId++;
  expect(firewoodHistory(changed).events).toHaveLength(events.length);
});
