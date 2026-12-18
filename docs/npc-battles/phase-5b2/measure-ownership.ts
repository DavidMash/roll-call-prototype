import {performance} from 'node:perf_hooks';
import {participantFixture, participantLoadout} from '../../../src/dev/participantFixture';

for (const complex of [false,true]) {
  const size=complex ? 7 : 5;
  const loadout=participantLoadout(Array.from({length:size},(_,i)=>!complex ? [] :
    i<2 ? [['bootleg',2]] : [['kingpin',1],['doubleTime',1]]));
  const timings={open:[] as number[],preview:[] as number[],submit:[] as number[]};
  let eventCount=0;
  for (let sample=0;sample<24;sample++) {
    const start=performance.now();
    const fixture=participantFixture(loadout,loadout);
    const ready=performance.now();
    const ids=Array.from({length:size},(_,id)=>id);
    const actor=fixture.scope('opponent');
    fixture.encounter.preview(actor,'chance',ids.map(dieId=>({...actor,dieId})));
    const previewed=performance.now();
    const result=fixture.act('opponent',{type:'PLAY',hand:'chance',dieIds:ids});
    if (result.error) throw Error(result.error);
    eventCount=result.events.length;
    const finished=performance.now();
    if(sample<3) continue;
    timings.open.push(ready-start);
    timings.preview.push(previewed-ready);
    timings.submit.push(finished-previewed);
  }
  console.log({size,eventCount,...Object.fromEntries(Object.entries(timings).map(([k,v])=>
    [k,+v.sort((a,b)=>a-b)[10].toFixed(3)]))});
}
