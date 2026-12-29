import { useEffect, useRef, type ReactNode } from 'react';
import { Button } from '@mantine/core';
import { EncounterRule } from './EncounterRule';
import type { encounterInfo } from '../game/bosses';
import type { Intervention } from '../game/intervention';
import { POT_DETAILS, POT_IDS, TREASURIES, TREASURY_GOLD, TREASURY_TEMPER } from '../game/treasuries';
import { formatExactScore } from '../game/copy';
import { RichDescription } from './RichDescription';
import { term } from '../game/richText';

export function EncounterDetails({category,title,color,children,actions,questOffer}:{
  questOffer?:boolean; category:string; title:string; color:string; children:ReactNode; actions:ReactNode;
}) {
  const heading=useRef<HTMLHeadingElement>(null);
  useEffect(()=>{heading.current?.focus({preventScroll:true});},[]);
  return <section className="encounter-details" data-quest-offer={questOffer} aria-label={category} data-testid="encounter-details">
    <strong style={{color}}>{category}</strong>
    <h1 data-autofocus ref={heading} tabIndex={-1}>{title}</h1>
    {children}
    <footer>{actions}</footer>
  </section>;
}

export function SpecialDetails({info,goal,revision,intervention,silenced,preview,proceed}:{
  info:ReturnType<typeof encounterInfo>; goal:bigint; revision:number; intervention?:Intervention;
  silenced?:boolean; preview?:boolean; proceed:()=>void;
}) {
  const trial=!!info.kingdom && revision>=19;
  const treasury=info.treasury;
  const deferred=treasury?.mechanic==='tightrope'||treasury?.mechanic==='capitalReturn'||revision<22;
  const pot = revision >= 24 && POT_IDS.find(id => TREASURIES[id].mechanic === treasury?.mechanic);
  const mint=!pot && treasury?.mechanic==='juggler';
  return <EncounterDetails category={trial?'Final Trial':'Treasury'} color={info.primary} title={info.name}
    actions={<Button c={preview?undefined:'dark.9'} color={preview?'gray':'yellow'} variant={preview?'default':'filled'} onClick={proceed}>
      {preview?'Close':trial?'Begin Battle':'Begin Round'}</Button>}>
    {mint ? <><p>{info.shortRule.split('. ')[0]}.</p><details><summary>Gold by face · up to 25 Gold</summary>
      {info.shortRule.slice(info.shortRule.indexOf('. ')+2)}</details></> : <EncounterRule encounter={info}/>}
    {!pot && silenced && <p>Silence suppresses the harmful rule.</p>}
    <div className="encounter-stakes">
      {trial && !preview && <><div>Opponent <b>{info.kingdom && 'king' in info.kingdom ? String(info.kingdom.king) : ''}</b></div>
        {intervention?.selected && <div>Ally <b>THE {intervention.selected.toUpperCase()}</b></div>}</>}
      <div><RichDescription copy={[term(trial?'endZone':'roundTarget',trial?'End Zone':'Goal')]}/><b>{formatExactScore(goal)}</b></div>
      {trial && revision>=23 && <p>Finish your team’s turn ahead by at least {formatExactScore(goal)} points to force an active opponent into Last Stand.</p>}
      {trial ? <p>Defeat costs {intervention?.source==='quest'?'2 Hearts in total':'1 Heart'} before protection.</p>
        : info.treasuryPaid ? <p>Treasury reward already collected.</p> : pot ? <>
          <p>{POT_DETAILS[pot]}</p>
          <p>Clear to collect the pot · up to {pot === 'archive' ? 20 : 25} Gold. Bust loses the pot.</p>
        </> : <>
          <p>On completion · +{TREASURY_GOLD} Gold · +{TREASURY_TEMPER} Temper</p>
          <p>{deferred?'Bonus paid on clear.':treasury?.mechanic==='quickdraw'?'Earn Gold once the first Right Hand’s Score is secure.':'Earn the bonus as you play.'}</p>
        </>}
    </div>
  </EncounterDetails>;
}
