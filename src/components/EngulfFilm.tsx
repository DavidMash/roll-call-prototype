import { useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import { Button } from '@mantine/core';
import { IconDice5, IconFlame } from '@tabler/icons-react';
import { compactScore, formatExactScore } from '../game/copy';
import type { Board } from '../game/types';
import type { PlaybackSpeed } from '../game/playback';
import { FLAMES } from '../game/flames';
import { InfernoEyes } from './EncounterEyes';
import { guardIntroSkip } from './characters/EncounterIntro';
import { DealLight } from './DealLight';
import { fireIdentity, ramp } from './infernoPalette';
import { useVisibleTime } from './useVisibleTime';
import './engulfFilm.css';

type Deal=NonNullable<Board['infernoEvaluation']>;
const short=(n:bigint)=>n<1000000000n?formatExactScore(n):compactScore(n);
export function EngulfFilm({deal,dieName,busy,live,speed,still,advance}:{
  deal:Deal;busy:boolean;dieName?:string;live:boolean;speed:PlaybackSpeed;still:boolean;advance:()=>void;
}){
  const modal=useRef<HTMLDialogElement>(null);
  const [finished,finish]=useState(!live||speed==='instant');
  const settled=finished||speed==='instant';
  const [inspect,toggle]=useState(false);
  const {infernoMultiplierBefore:before,infernoMultiplierAfter:after}=deal;
  const exact=inspect?formatExactScore:short;
  const [rate]=useState(speed==='accelerated'?.42:1);
  const progress=useRef(settled?1:0);
  const [burning,ignite]=useState(settled);
  useLayoutEffect(()=>{
    const el=modal.current!;
    el.showModal();
    return ()=>el.close();
  },[]);
  useLayoutEffect(()=>{
    if(settled){
      modal.current!.style.opacity="1";
      finish(true);
      progress.current=1;
      if(!busy) modal.current!.querySelector<HTMLButtonElement>('footer button')?.focus();
    }
  },[settled,busy]);
  useVisibleTime(!settled,elapsed=>{
    const t=elapsed/rate, el=modal.current!;
    el.style.opacity=String(.1+.9*ramp(t,0,180));
    const set=(key:string,value:number)=>el.style.setProperty('--'+key,String(value));
    const dissolve=ramp(t,1420,2270);
    set('appearance',ramp(t,120,510));
    set('gaze',ramp(t,670,1250));
    set('narrow',still?1:1-.31*(ramp(t,2150,2450)-ramp(t,2570,3110)));
    set('consume',dissolve);
    set('tremor',still?0:Math.sin(t/40)*1.7*dissolve);
    set('words',ramp(t,3320,3650));
    set('power',ramp(t,3760,4130));
    set('ember',ramp(t,2450,2740));
    progress.current=ramp(t,2600,4600);
    if(t>=2450 && !burning) ignite(true);
    if(t>=4800) finish(true);
  });
  const names=deal.flamesSnuffed.map(a=>FLAMES[a.flame].name+' · '+(a.kind==='bonfire'?'Bonfire':'Ember'));
  if(deal.requestedDieId!==null) names.push(dieName ? dieName+' Die' : 'Requested Die');
  return <dialog ref={modal} className="engulf-film" data-testid="engulfment-success"
    {...fireIdentity(deal.infernoLevelAfter)} data-settled={settled} aria-label="Engulfment"
    onKeyDown={e=>{if(e.repeat&&['Enter',' '].includes(e.key))e.preventDefault();}}
    onCancel={e=>{e.preventDefault();finish(true)}}>
    <main>
      <div className="consume-scene" aria-hidden>
        <div className="consume-eyes"><InfernoEyes pose="watching"/></div>
        {!settled && <div className="consume-offering">
          {names.map((_,i)=><span key={i}>{i===deal.flamesSnuffed.length?<IconDice5/>:<IconFlame/>}
            {!still&&Array.from({length:16},(_,j)=><i key={j} style={{
              '--x':((j*43)%81-40)+'%', '--y':(j*29%68-34)+'%', '--lag':(j%5)*.08
            } as CSSProperties}/>)}</span>)}
        </div>}
        {(burning||settled)&&<div className="consume-fire"><DealLight level={deal.infernoLevelAfter}
          from={deal.infernoLevelBefore} progress={progress} speed={speed} still={still}/></div>}
      </div>
      <div className="consume-copy">
        {!settled&&<div className="consume-label">{names.join('  /  ')}</div>}
        <div className="consume-result" aria-hidden={!settled}>
          <h1>THE INFERNO GROWS</h1>
          <div className="consume-values">
            <div>Permanent multiplier</div>
            <div className="consume-before">×{exact(before)} →</div>
            <strong className="engulfment-new-multiplier">×{exact(after)}</strong>
            {settled&&after>=1000000000n&&<button onClick={()=>toggle(!inspect)}>{inspect?'Compact values':'Exact values'}</button>}
            <p>Given · {names.join('  /  ')}</p>
          </div>
        </div>
      </div>
    </main>
    {settled?<footer><Button disabled={busy} onClick={advance}>CONTINUE</Button></footer>:
      <button className="deal-skip" onClick={e=>{guardIntroSkip(e.detail?{x:e.clientX,y:e.clientY}:'key');finish(true)}}>Skip</button>}
  </dialog>
}
