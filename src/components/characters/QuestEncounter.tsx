import type { GameState, Action } from '../../game/types';
import { availableCargoSlots, caravanLine } from '../../game/caravan';
import { collectionReaction, collectionQuote, collectorReply } from '../../game/collector';
import { Handover, Risk } from './Cartel';
import { HuntDetails } from './Hunt';
import { CollectionManifest, CollectionSelection } from './CollectorCollection';
import { CargoDecision, ShipmentManifest } from './CaravanDelivery';
import { Button, FocusTrap, Group, Modal, ScrollArea, Stack, Text } from '@mantine/core';
import { useReducedMotion } from '@mantine/hooks';
import { IconClipboardList } from '@tabler/icons-react';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { chapterRoundForRound, ROUNDS_PER_CHAPTER } from '../../game/chapters';
import { characters } from '../../game/characters';
import { graduated } from '../../game/teaching';
import { mandatoryQuest, questCommand, questName, type Quest, type QuestAction } from '../../game/quests';
import { CharacterEyes } from './CharacterEyes';
import type { Pose } from './portraits';
import { CharacterStage } from './CharacterStage';
import './questEncounter.css';

function ContractDetails({ q, round, content, state }: { state?: GameState; q: Quest; round: number; content?: ReactNode }) {
  if(q.lesson){
    const r=q.terms.requirements[0];
    return <div className="quest-contract">
      <h2>A HELPING HAND</h2>
      <p>Play {r.label} {r.required===1?'once':r.required+' times'} before the Final Trial.</p>
      {q.stage!=='offer'&&<p>{r.label} · {q.progress[r.id]} / {r.required}</p>}
      {q.stage==='settlement'?<p>{q.failure??'You won together! Collect your Quest reward.'}</p>:<>
      <p>Teach me this Hand and I’ll join you in the Final Trial.</p>
      <p className="quest-risk"><b>Losing together costs two Hearts in total.</b></p>
      <p>Win together for {q.allowance} Item {q.allowance===1?'selection':'selections'}.</p></>}
    </div>;
  }
  if (q.hunt) return <HuntDetails q={q} round={round} state={state}/>;
  const offered = q.stage === 'offer';
  const remaining = Math.max(0, q.chapter * ROUNDS_PER_CHAPTER - round);
  const paymentLabel = q.settlementGold !== undefined ? 'Settlement payment' : q.failure ? 'Original payment offer' : 'Expected payment';
  return <div className="quest-contract">
    <h2>{q.terms.objective}</h2>
    {q.cartel && state && <><Risk state={state}/>{offered && <p>Level I · Storage first. Declining costs trust.{availableCargoSlots(state.diceInventory)<q.cartel.shipment.length?' Make room before accepting.':''}</p>}</>}
    <p>{q.stage === 'settlement' || q.stage === 'rewards' ? 'Chapter ' + q.chapter + ' settlement'
      : 'Due at the end of Chapter ' + q.chapter + (offered ? '' : ' · Round ' + chapterRoundForRound(round) + ' of ' + ROUNDS_PER_CHAPTER + ' · ' + remaining + (remaining === 1 ? ' Round left' : ' Rounds left') + ' after this one')}</p>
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
        <Text fw={700}>{quest.stage === 'failed' ? 'Awaiting Chapter-end settlement' : 'Active Quest'}</Text>
        <ContractDetails q={quest} state={state} round={round} content={quest.collection && state ? <CollectionManifest state={state} q={quest}/> : quest.delivery && state ? <ShipmentManifest q={quest} state={state}/> : content}/>
        <Button variant="default" onClick={() => toggle(false)}>Close</Button></Stack>
    </Modal></div>;
}

export function QuestEncounter({ quest: q, round, state, submit, content, busy = false }: {
  quest: Quest; round: number; state: GameState; submit: (action: Action) => void; content?: ReactNode; busy?: boolean;
}) {
  const [reaction, setReaction] = useState<string>();
  const [line, setLine] = useState(0);
  const [pose, setPose] = useState<Pose>(q.stage === 'offer' ? 'idle' : 'entrance');
  const encounter = useRef<HTMLElement>(null);
  const pending = useRef(false);
  const timers = useRef<number[]>([]);
  const reduced = useReducedMotion();
  const [name,,,opening] = characters[q.character];
  const dialogue = q.stage === 'settlement' ? q.terms.settlementDialogue ?? ['Our agreement comes due.'] : q.terms.dialogue ?? opening;
  useEffect(() => {
    const idle = window.setTimeout(() => setPose(p => p === 'entrance' ? 'idle' : p), reduced ? 0 : 1700);
    return () => { window.clearTimeout(idle); timers.current.forEach(window.clearTimeout); };
  }, [reduced]);
  useEffect(() => {
    if (q.stage === 'offer') encounter.current?.focus({preventScroll: true});
  }, [q.stage]);
  useEffect(() => {
    if (pose !== 'speaking') return;
    const timer = window.setTimeout(() => setPose('idle'), reduced ? 0 : 800);
    return () => window.clearTimeout(timer);
  }, [pose, line, reduced]);

  const shipment=q.cartel??q.delivery;
  function act(type: QuestAction['type']) {
    if (busy || pending.current) return;
    const action = questCommand(q,type);
    if (type === 'REVIEW_HANDOVER' || type === 'REVIEW_REFUSAL' || type === 'CANCEL_QUEST_DECISION' ||
      (type === 'ACCEPT_QUEST' && shipment && availableCargoSlots(state.diceInventory) < shipment.shipment.length)) {
      if (q.stage === 'settlement') setLine(dialogue.length - 1);
      submit(action); return;
    }
    if (type === 'SHOW_QUEST_OFFER') { setPose('idle'); submit(action); return; }
    if (q.delivery && (type === 'ACCEPT_QUEST' || type === 'DECLINE_QUEST')) setReaction(caravanLine(type === 'ACCEPT_QUEST' ? 'accept' : 'decline',q.delivery.dialogueIndex));
    if (q.collection && (type === 'ACCEPT_QUEST' || type === 'DECLINE_QUEST')) {
      setReaction(collectorReply(q,type === 'ACCEPT_QUEST' ? 'accept' : 'decline'));
    }
    if (q.collection && type === 'SETTLE_QUEST') {
      const quote = collectionQuote(q);
      setReaction(collectorReply(q,quote.complete ? 'complete' : quote.levels ? 'partial' : 'empty'));
    }
    if (q.hunt && type === 'ACCEPT_QUEST') setReaction('Watch the tracks. I’ll meet you at Chapter’s end.');
    if (q.hunt && type === 'DECLINE_QUEST') setReaction('Another time. Step quietly.');
    pending.current = true;
    setPose(type === 'DECLINE_QUEST' || type === 'REFUSE_QUEST' || (type === 'SETTLE_QUEST' && q.failure) ? 'displeased' : 'pleased');
    timers.current.push(window.setTimeout(() => setPose('exit'), reduced ? 0 : 350));
    timers.current.push(window.setTimeout(() => { pending.current = false; setPose('idle'); submit(action); }, reduced ? 0 : 1250));
  }
  if(q.lesson?.pending){
    const final=graduated(state);
    const lines=final?["I think that's the last one.","When we met, I barely knew what to do with these things.","You've taught me everything I know.","If you ever find yourself in trouble... I'll be there."]:["Oh! I see it now.","Let me try…","When we reach the castle, you can count on me."];
    return <FocusTrap active><section className="quest-encounter" role="dialog" aria-label="Lesson complete" aria-modal="true">
      <CharacterStage id="pilgrim" pose="pleased" line={lines[line]}>
        <div className="quest-contract"><h2>{q.terms.requirements[0].label.toUpperCase()} LEARNED</h2>
        {final&&<p>THE WANDERER HAS LEARNED EVERY HAND</p>}
        <p>THE WANDERER WILL JOIN YOU IN THE FINAL TRIAL</p></div>
        <Button disabled={busy} onClick={()=>line+1<lines.length?setLine(line+1):submit(questCommand(q,'ACK_LESSON'))}>{line+1<lines.length?'Next line':'Continue'}</Button>
      </CharacterStage>
    </section></FocusTrap>
  }
  const more = line + 1 < dialogue.length;
  const narrative = q.stage === 'encounter' || (q.stage === 'settlement' && more && !q.delivery?.decision && !q.collection?.review?.decision);
  return <FocusTrap active><section ref={encounter} tabIndex={-1} className="quest-encounter" role="dialog" aria-modal="true" aria-label={name + ' Quest'}>
    <CharacterStage id={q.character} pose={pose} line={reaction ?? (q.collection?.review?.decision ? collectionReaction(q) : q.delivery?.decision === 'keep' ? caravanLine('keep', q.delivery.dialogueIndex) : q.stage === 'offer' ? dialogue[dialogue.length - 1] : dialogue[Math.min(line, dialogue.length - 1)])}>
      {narrative ? <Group justify="center">
        <Button disabled={busy} onClick={() => { if (more) { setLine(line + 1); setPose('speaking'); } else act('SHOW_QUEST_OFFER'); }}>
          {more ? 'Next line' : 'View offer'}</Button>
        {more && <Button disabled={busy} variant="default" onClick={() => q.stage === 'settlement' ? setLine(dialogue.length - 1) : act('SHOW_QUEST_OFFER')}>Skip dialogue</Button>}
      </Group> : q.cartel && q.stage==='settlement' ? <Handover state={state} q={q} submit={submit} act={act} busy={busy||pending.current}/> : q.collection && q.stage === 'settlement' ?
        <CollectionSelection state={state} q={q} submit={submit} busy={busy || pending.current} act={act}/> : shipment && (shipment.room || q.stage === 'settlement') ?
        <CargoDecision state={state} q={q} submit={submit} busy={busy || pending.current} act={act}/> :
        <><ContractDetails q={q} state={state} round={round} content={q.collection ? <CollectionManifest state={state} q={q}/> : q.delivery ? <ShipmentManifest state={state} q={q}/> : content}/>
        <Group justify="center" mt="sm">
          {(!((q.hunt||q.lesson) && q.stage === 'settlement') && (q.stage === 'settlement' || !mandatoryQuest(q))) && <Button variant="default" disabled={busy || pending.current}
            onClick={() => act(q.stage === 'settlement' ? 'REFUSE_QUEST' : 'DECLINE_QUEST')}>{q.stage === 'settlement' ? 'Refuse settlement' : 'Decline'}</Button>}
          <Button color="yellow" c="dark.9" disabled={busy || pending.current} onClick={() => act(q.stage === 'settlement' ? 'SETTLE_QUEST' : 'ACCEPT_QUEST')}>
            {q.stage === 'settlement' ? 'Settle Quest' : q.cartel && availableCargoSlots(state.diceInventory)<q.cartel.shipment.length?'Make room':'Accept Quest'}</Button>
        </Group></>}
    </CharacterStage>
  </section></FocusTrap>;
}
