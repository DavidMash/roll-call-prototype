import {presenterLine} from '../../game/assignmentLines';
import { linkTerms } from '../../game/linkedCopy';
import { text } from '../../game/richText';
import { RichDescription } from '../RichDescription';
import { EncounterDetails } from '../EncounterDetails';
import type { GameState, Action } from '../../game/types';
import { availableCargoSlots } from '../../game/caravan';
import { EncounterIntro } from './EncounterIntro';
import { ContrabandShipment, Handover, Risk } from './Cartel';
import { HuntDetails } from './Hunt';
import { CollectionManifest, CollectionSelection } from './CollectorCollection';
import { CargoDecision, ShipmentManifest } from './CaravanDelivery';
import { Button, FocusTrap, Group, Modal, ScrollArea, Stack, Text } from '@mantine/core';

import { IconClipboardList } from '@tabler/icons-react';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { chapterRoundForRound, ROUNDS_PER_CHAPTER } from '../../game/chapters';
import { characters } from '../../game/characters';
import { graduated } from '../../game/teaching';
import { mandatoryQuest, questCommand, questName, type Quest, type QuestAction } from '../../game/quests';
import { CharacterEyes } from './CharacterEyes';

import { CharacterStage } from './CharacterStage';
import './questEncounter.css';

function ContractDetails({ q, round, content, state }: { state?: GameState; q: Quest; round: number; content?: ReactNode }) {
  if(q.lesson){
    const r=q.terms.requirements[0];
    return <div className="quest-contract">
      {q.stage!=='offer' && <h2>A HELPING HAND</h2>}
      <p>Play {r.label} {r.required===1?'once':r.required+' times'} {q.arrival?'by the final Camp':'before the Final Trial'}.</p>
      {q.stage!=='offer'&&<p>{r.label} · {q.progress[r.id]} / {r.required}</p>}
      {q.stage==='settlement'?q.failure?<p>{q.failure}</p>:q.arrival?<p>Lesson complete. Choose 1 Item.</p>:<p>You won together! Collect your Quest reward.</p>:<>
      <RichDescription copy={linkTerms([text('Complete the lesson and the Wanderer joins you in the Final Trial.')],['finalTrial'])}/>
      <p className="quest-risk"><b>Losing together costs two Hearts in total.</b></p>
      <p>{q.arrival?'Finish teaching for':'Win together for'} {q.allowance} Item {q.allowance===1?'selection':'selections'}.</p></>}
    </div>;
  }
  if(q.curse && q.stage==='settlement' && (state?.rulesRevision ?? 1) >= 29)return <div className="quest-contract">
    <h2>{q.failure?'Curse removed':'Curse retained'}</h2>
    <p>{q.failure?'No payment or Item.':'The curse stays on your Die. You can remove it at Camp.'}</p>
    {!q.failure && <p>{q.settlementGold} Gold · Choose 1 Item</p>}
  </div>;
  if (q.hunt) return <HuntDetails q={q} round={round} state={state}/>;
  const objective = q.arrival && (q.delivery || q.cartel)
    ? q.terms.objective.replace(' Dice to the final Camp.', ' levels to the final Camp.')
    : q.terms.objective;
  const offered = q.stage === 'offer';
  const remaining = Math.max(0, q.chapter * ROUNDS_PER_CHAPTER - round);
  const paymentLabel = q.settlementGold !== undefined ? 'Settlement payment' : q.failure ? 'Original payment offer' : 'Expected payment';
  return <div className="quest-contract">
    {(!offered || q.cartel) && <h2>{q.delivery ? 'Deliver the Cargo' : objective}</h2>}
    {q.cartel && state && <><Risk state={state}/>{offered && <p>Level I · Storage first.{!q.arrival&&' Declining costs trust.'}{availableCargoSlots(state.diceInventory)<q.cartel.shipment.length?' Make room before accepting.':''}</p>}</>}
    <p>{q.stage === 'settlement' || q.stage === 'rewards' ? 'Chapter ' + q.chapter + ' settlement'
      : q.arrival?(q.delivery?objective:'Due at the final Camp'): 'Due at the end of Chapter ' + q.chapter + (offered ? '' : ' · Round ' + chapterRoundForRound(round) + ' of ' + ROUNDS_PER_CHAPTER + ' · ' + remaining + (remaining === 1 ? ' Round left' : ' Rounds left') + ' after this one')}</p>
    {content ?? <dl className="quest-requirements">{q.terms.requirements.map(r => <div key={r.id}>
      <dt>{r.label}</dt><dd>{offered ? r.required : (q.progress[r.id] ?? 0) + ' / ' + r.required}</dd></div>)}</dl>}
    {(q.terms.highRisk || q.terms.failOnBust) && <p className="quest-risk">{q.terms.highRisk && <b>High Risk</b>}
      {(q.terms.failOnBust ?? q.terms.highRisk) && (q.terms.highRisk ? ' · Busting will fail this Quest.' : 'Busting will fail this Quest.')}</p>}
    {q.terms.failureConditions.map(line => <p key={line}>{line}</p>)}
    {q.failure && <p className="quest-risk" role="status">Objective failed · {q.failure}</p>}
    <dl className="quest-requirements">
      {(q.terms.expectedGold > 0 || q.settlementGold !== undefined) && <div><dt>{paymentLabel}</dt>
        <dd>{q.settlementGold ?? q.terms.expectedGold} Gold</dd></div>}
      <div><dt>Item reward</dt><dd>{q.failure ? 'Forfeited' : 'Choose ' + q.allowance + ' of 3 Items'}</dd></div>
    </dl>
  </div>;
}

export function QuestButton({ quest, round, state, content, onOpenChange, disabled, stageIndicator }: {
  quest: Quest; round: number; state?: GameState; content?: ReactNode; onOpenChange?: (open: boolean) => void; disabled?: boolean; stageIndicator?: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const toggle = (value: boolean) => { setOpen(value); onOpenChange?.(value); };
  return <div className="quest-shortcut"><Button size="compact-sm" variant="light" color="yellow" disabled={disabled}
    className={stageIndicator ? 'quest-stage-trigger' : undefined} aria-label="Quest" onClick={() => toggle(true)}>
      <span className="quest-trigger-copy"><span><IconClipboardList size={15}/> {quest.failure ? 'Quest failed' : quest.lesson?'Quest '+quest.progress[quest.lesson.hand]+'/'+quest.terms.requirements[0].required:'Quest'}</span>{stageIndicator}</span></Button>
    <Modal opened={open} onClose={() => { if (!document.querySelector('[data-testid="die-details-modal"], .definition-popup')) toggle(false); }} centered title={questName(quest)} size="md" scrollAreaComponent={ScrollArea.Autosize}>
      <Stack gap="xs"><CharacterEyes character={quest.character}/>
        <Text fw={700}>{quest.stage === 'failed' ? (quest.arrival?'Awaiting final Camp':'Awaiting Chapter-end settlement') : 'Active Quest'}</Text>
        <ContractDetails q={quest} state={state} round={round} content={quest.collection && state ? <CollectionManifest state={state} q={quest}/> : quest.delivery && state ? <ShipmentManifest q={quest} state={state}/> : content}/>
        <Button variant="default" onClick={() => toggle(false)}>Close</Button></Stack>
    </Modal></div>;
}

export function QuestEncounter({ line, quest: q, round, state, submit, content, instant, accelerated, busy = false }: {
  line?:string; accelerated?:boolean;
  quest: Quest; round: number; state: GameState; submit: (action: Action) => void; content?: ReactNode; instant?: boolean; busy?: boolean;
}) {
  const encounter = useRef<HTMLElement>(null);
  const [name,,accent,opening] = characters[q.character];
  const shipment = q.cartel ?? q.delivery;
  useEffect(() => {
    encounter.current?.focus({preventScroll: true});
  }, [q.stage, q.delivery?.decision, q.collection?.review?.decision]);
  function act(type: QuestAction['type']) {
    if (!busy) submit(questCommand(q,type));
  }
  if (q.stage === 'encounter') {
    if (busy) return null;
    const greeting = presenterLine(state,q,true) ?? (q.lesson ? 'Could you show me how to play ' + q.terms.requirements[0].label + '?'
      : q.terms.dialogue?.[0] ?? opening[0]);
    return <EncounterIntro name={name} accent={accent} instant={instant} accelerated={accelerated}
      line={greeting} artwork={<CharacterEyes character={q.character} pose="entrance"/>}
      done={() => act('SHOW_QUEST_OFFER')}/>;
  }
  if(q.stage==='offer' && !shipment?.room){
    return <EncounterDetails questOffer category={'Quest · '+name.toUpperCase()} color={accent}
      title={q.lesson?'A Helping Hand':q.cartel?'Special Delivery':q.delivery?'Deliver the Cargo':q.terms.objective}
      actions={<>
        {!mandatoryQuest(q) && <Button variant="default" disabled={busy} onClick={()=>act('DECLINE_QUEST')}>Decline</Button>}
        <Button color="yellow" c="dark.9" disabled={busy} onClick={()=>act('ACCEPT_QUEST')}>
          {q.cartel && availableCargoSlots(state.diceInventory)<q.cartel.shipment.length?'Make room':mandatoryQuest(q)?'Receive shipment':'Accept Quest'}</Button>
      </>}>
      <ContractDetails q={q} state={state} round={round} content={q.cartel?<ContrabandShipment state={state} q={q}/>:
        q.collection?<CollectionManifest state={state} q={q}/>:q.delivery?<ShipmentManifest state={state} q={q}/>:content}/>
    </EncounterDetails>;
  }
  if(q.lesson?.pending){
    const final=graduated(state);
    return <FocusTrap active><section className="quest-encounter" role="dialog" aria-label="Lesson complete" aria-modal="true">
      <CharacterStage id="pilgrim" pose="pleased" line={final ? 'You’ve taught me everything I know.' : 'I see it now. Count on me at the castle!'}>
        <div className="quest-contract"><h2>{q.terms.requirements[0].label.toUpperCase()} LEARNED</h2>
        {final&&<p>THE WANDERER HAS LEARNED EVERY HAND</p>}
        <p>THE WANDERER WILL JOIN YOU IN THE FINAL TRIAL</p></div>
        <Button disabled={busy} onClick={()=>act('ACK_LESSON')}>Continue</Button>
      </CharacterStage>
    </section></FocusTrap>
  }
  return <FocusTrap active><section ref={encounter} tabIndex={-1} className={line?"quest-encounter camp-settlement":"quest-encounter"} role="dialog" aria-modal="true" aria-label={name + ' Quest'}>
    <CharacterStage line={line} id={q.character} pose={q.lesson && line ? q.lesson.assistance === 'guaranteed' ? 'pleased' : 'displeased' : q.failure ? 'displeased' : 'idle'}>
      {q.cartel && q.stage==='settlement' ? <Handover state={state} q={q} submit={submit} act={act} busy={busy}/> : q.collection && q.stage === 'settlement' ?
        <CollectionSelection state={state} q={q} submit={submit} busy={busy} act={act}/> : shipment && (shipment.room || q.stage === 'settlement') ?
        <CargoDecision state={state} q={q} submit={submit} busy={busy} act={act}/> :
        <><ContractDetails q={q} state={state} round={round} content={q.cartel && q.stage==='offer' ? <ContrabandShipment state={state} q={q}/> : q.collection ? <CollectionManifest state={state} q={q}/> : q.delivery ? <ShipmentManifest state={state} q={q}/> : content}/>
        <Group justify="center" mt="sm">
          {(!((q.hunt||q.lesson||q.curse) && q.stage === 'settlement') && (q.stage === 'settlement' || !mandatoryQuest(q))) && <Button variant="default" disabled={busy}
            onClick={() => act(q.stage === 'settlement' ? 'REFUSE_QUEST' : 'DECLINE_QUEST')}>{q.stage === 'settlement' ? 'Refuse settlement' : 'Decline'}</Button>}
          <Button color="yellow" c="dark.9" disabled={busy} onClick={() => act(q.stage === 'settlement' ? 'SETTLE_QUEST' : 'ACCEPT_QUEST')}>
            {q.stage === 'settlement' ? 'Settle Quest' : q.cartel && availableCargoSlots(state.diceInventory)<q.cartel.shipment.length?'Make room':'Accept Quest'}</Button>
        </Group></>}
    </CharacterStage>
  </section></FocusTrap>;
}
