import { useLayoutEffect, useRef } from 'react';
import { Modal } from '@mantine/core';
import { POT_RULES, POT_DETAILS, TREASURIES, type TreasuryState } from '../game/treasuries';
import { bankGold, potLimit } from '../game/treasuryPot';
import { rightHand } from '../game/hands';
import type { GameEvent, HandId } from '../game/types';
import './treasuryPot.css';

function Coins({ amount, limit }: {amount:number;limit:number}) {
  const count = limit ? Math.ceil(15*amount/limit) : 0;
  return <svg className="pot-art" viewBox="0 0 64 56" fill="#170f04" stroke="currentColor"
    strokeWidth="2" strokeLinejoin="round" aria-hidden="true">
    <path d="M15 23C0 16 0 39 13 37M49 23C64 16 64 39 51 37"/>
    <path d="M15 20Q0 46 24 52H40Q64 46 49 20Z"/>
    <path d="M16 29Q13 38 20 43" fill="none" strokeLinecap="round"/>
    {Array.from({length:count},(_,i)=>{
      const row=Math.floor(i/3);
      return <g key={i} transform={`translate(${32+[0,-10,10][i%3]} ${46-row*8-(i%3===0?4:0)})`}>
        <rect x="-5" y="-4" width="10" height="6" rx="2" fill="#ab6200" strokeWidth="1"/>
        <ellipse cy="-4" rx="5" ry="2" fill="#ffdc53" stroke="#fff1a5" strokeWidth="1"/>
      </g>;
    })}
    <rect x="10" y="16" width="44" height="5" rx="2.5" fill="#78420c"/>
    {count===15 && <path d="M14 4v8M10 8h8M50 2v10M45 7h10" stroke="#fff2a0"/>}
  </svg>;
}

function useFlight(event:GameEvent|null, motion:boolean) {
  const ref=useRef<HTMLButtonElement>(null);
  useLayoutEffect(()=>{
    const root=ref.current;
    if(!root || !motion || !event?.potDelta) return;
    const speed=root.closest<HTMLElement>('[data-playback-speed]')?.dataset.playbackSpeed;
    if(speed==='instant'||window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const duration=speed==='accelerated'?130:320;
    const loss=event.potDelta<0;
    const art=root.querySelector('.pot-art')!;
    const pot=art.getBoundingClientRect();
    const sources=event.dieIds?.length ? event.dieIds.map(id=>'[data-testid="dice-dock"] [data-die-id="'+id+'"]')
      : [event.hand?'[data-testid="scorecard-row-'+event.hand+'"]':'.live-score-panel .resolution'];
    const pulse=art.animate([{filter:'none'}, {filter:'drop-shadow(0 0 7px '+(loss?'#ff5533':'#ffe16a')+')',offset:loss ? .15 : .8},{}],duration);
    const penalty=loss?document.querySelector(event.board.treasury?.id==='vault'
      ? '[data-testid="manual-reroll"]' : sources[0])?.getBoundingClientRect():null;
    const origins=sources.map(selector=>document.querySelector(selector)?.getBoundingClientRect())
      .filter(rect=>rect && rect.width && rect.bottom>0 && rect.top<innerHeight);
    const coins=Array.from({length:Math.min(14,Math.max(6,2*event.potDelta))},(_,i)=>{
      const from=loss?pot:origins[i%origins.length] ?? pot;
      const coin=document.createElement('i');
      coin.className='pot-flight';
      document.body.append(coin);
      const angle=i*2.4;
      const x=from.left+from.width/2, y=from.top+from.height/2;
      const dx=loss?(penalty?.width ? penalty.left+penalty.width/2-x : Math.cos(angle)*62):pot.left+pot.width/2-x;
      const dy=loss?(penalty?.width ? penalty.top+penalty.height/2-y : Math.sin(angle)*43):pot.top+pot.height/2-y;
      coin.style.left=x+'px'; coin.style.top=y+'px';
      coin.animate([{transform:'scale(.6)'},{transform:`translate(${dx*.31+Math.cos(angle)*8}px,${dy*.31-6}px)`,offset:.5},
        {transform:`translate(${dx}px,${dy}px) scale(.7)`,opacity:loss?0:1}],
        {duration:duration*(.76+i*.016),easing:'linear',fill:'forwards'}).onfinish=()=>coin.remove();
      return coin;
    });
    return ()=>{pulse.cancel();coins.forEach(c=>c.remove());};
  },[event,motion]);
  return ref;
}

export function TreasuryPot({t,event,preview,goal,pending,motion,busy,open,setOpen}:{pending:boolean;open:boolean;setOpen:(v:boolean)=>void;t:TreasuryState;event:GameEvent|null;
  preview:{hand:HandId;score:bigint;diePips:{dieId:number}[]}|null;goal:bigint;motion:boolean;busy:boolean}) {
  const ref=useFlight(event,motion);

  if(t.id==='foundry')return null;
  const limit=potLimit(t);
  const amount=event?.treasuryCredit?0:t.bonus;
  const right=preview && rightHand(preview.hand);
  const note=t.settledPreviously?'Collected' : event?.treasuryCredit?'Paid' : event?.potDelta?
    (event.potDelta>0?'+':'')+event.potDelta+' Gold' :
    t.id==='bank' ? t.bankPackage ? pending?'Pending':'Used'
    : preview && right?'Est. +'+bankGold(preview.score,goal)+' Gold':'First Right'
    : amount>0 && (t.id==='vault'||t.id==='tax' && right)?'−5 Gold'
    : preview && amount<limit && t.id==='mine' ? 'Est. +'+Math.min(limit-amount,new Set(preview.diePips.map(d=>d.dieId)).size)+' Gold'
    : preview && amount<limit && t.id==='mint' && preview.diePips.some(d=>d.dieId===t.targetId) ? 'Est. +5 Gold'
    : t.id==='archive' ? t.rewarded.length+'/'+t.eligible.length+' played' : amount===limit?'Full':'On clear';
  return <>
    <button className="gold-pot" type="button" data-testid="gold-pot" data-full={amount===limit && amount>0}
      ref={ref} disabled={busy} onClick={()=>setOpen(true)}>
      <Coins amount={amount} limit={limit}/>
      <span><strong style={{color:TREASURIES[t.id].secondary}}>{TREASURIES[t.id].name}</strong>{POT_RULES[t.id]}</span>
      <span aria-live="polite"><b>{amount}/{limit} Gold</b>{note}</span>
    </button>
    <Modal opened={open} onClose={()=>setOpen(false)} title={TREASURIES[t.id].name} centered>
      {POT_DETAILS[t.id]} Clear to collect the pot. Bust loses it. {t.id==='bank'?'Estimates can change with scoring effects and wagers.':''}
    </Modal>
  </>;
}
