import type {GameEvent} from './game/types';

type Stamp = {generation:number; action:number; hand:number; frame:number; source?:string};
type Entry = Partial<Stamp> & {ms:number; stage:string; event?:number; type?:string; node?:number; hits?:number};
declare global {interface Window {rollCallScoreTrace?:Entry[]}}

const enabled = import.meta.env.DEV && typeof window!=='undefined'
  && new URLSearchParams(location.search).get('scoreTrace')==='1';
const stamps = new WeakMap<GameEvent,Stamp>();
const nodes = new WeakMap<Element,number>();
let generation=0, nextNode=0;
const entries:Entry[]=[];
if(enabled) window.rollCallScoreTrace=entries;

// Metadata is deliberately separate from serialized commands and projected events.
export function tracePackage(raw:GameEvent[], presented:GameEvent[], action:number, animated:boolean) {
  if(!enabled) return;
  try {
    generation++;
    const hands=new Map<number,{hand:number;source?:string}>();
    let hand=0, source:string|undefined;
    for(const event of raw){
      if(event.type==='HAND_STARTED'){hand++;source=event.playSource}
      hands.set(event.id,{hand,source});
    }
    presented.forEach((event,frame)=>{
      // Rive expands an event into id * 100 + component ordinal.
      const id=animated ? Math.floor(event.id/100) : event.id;
      const info=hands.get(id)??hands.get(-id-1);
      stamps.set(event,{generation,action,frame,hand:info?.hand??0,source:info?.source});
    });
    traceBeat('publish',presented[0]);
  } catch { /* Diagnostics are optional. */ }
}

export function traceBeat(stage:string,event?:GameEvent|null,element?:Element|null) {
  if(!enabled) return;
  try {
    if(element&&!nodes.has(element))nodes.set(element,++nextNode);
    entries.push({ms:Math.round(performance.now()),stage,event:event?.id,type:event?.type,
      ...event && stamps.get(event),node:element?nodes.get(element):undefined,
      hits:event?.resolvedDiePips?.occurrenceIds.length});
    if(entries.length>256)entries.splice(0,entries.length-256);
  } catch { /* Even frozen developer buffers must not interfere with gameplay. */ }
}
