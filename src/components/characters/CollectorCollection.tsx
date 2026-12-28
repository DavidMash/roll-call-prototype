import { Button, Group } from '@mantine/core';
import { useState, type ReactNode } from 'react';
import { RiveDiceProvider, useRiveDiceContext, useSharedRiveDiceFile } from '../../RiveDice';
import { collectedLevels, collectorPayment, collectionQuote, selectedSpecimens, specimens } from '../../game/collector';
import { createCollectibleDie } from '../../game/dice';
import { questCommand, type Quest, type QuestAction } from '../../game/quests';
import { SPECIAL_DICE } from '../../game/specialDice';
import type { Action, CollectibleDie, GameState } from '../../game/types';
import { CollectibleDieVisual } from '../CollectibleDieVisual';
import { CollectibleDetails } from '../FaceDetailsModal';
import { DieEffectsLabel } from '../DieTypeLabel';

function PreviewAsset({children}: {children: ReactNode}) {
  const asset = useSharedRiveDiceFile();
  return <RiveDiceProvider riveFile={asset.riveFile} status={asset.status}>{children}</RiveDiceProvider>;
}
function Preview({children}: {children: ReactNode}) {
  const shared = useRiveDiceContext();
  return shared?.riveFile ? children : <PreviewAsset>{children}</PreviewAsset>;
}

export function CollectionManifest({state,q}: {state:GameState; q:Quest}) {
  const type = q.collection!.type;
  const [sample] = useState(() => createCollectibleDie(-1,type));
  const [inspected,setInspected] = useState<CollectibleDie>();
  const held = collectedLevels(state,type), required = q.terms.requirements[0].required;
  return <Preview><button type="button" className="collector-sample" onClick={() => setInspected(sample)}
    aria-label={'Inspect requested ' + SPECIAL_DICE[type].name + ' Die'}>
    <CollectibleDieVisual die={sample} animated presentationId="collector-request"/>
    <span><b>{SPECIAL_DICE[type].name} Die</b><br/>Currently owned: {held}/{required}</span>
  </button>
    {q.stage === 'active' && <><p>{held >= required ? (q.arrival?'Ready for the final Camp.':'Ready to deliver at Chapter’s end.') : 'Still collecting.'} Current collection value: {q.arrival?(held>=required?q.terms.expectedGold:held*q.collection!.unitPrice!):collectorPayment(type,held)} Gold.</p>
      <Group gap={4}>{specimens(state,type).map(d => <Button key={d.id} variant="subtle" size="compact-sm"
        onClick={() => setInspected(state.diceInventory.instances[d.id])}>Inspect {d.slot} {d.index+1}</Button>)}</Group></>}
    {inspected && <CollectibleDetails board={state} die={inspected} displayedFace={inspected.value} animatedDice liveRuntime={false} onClose={() => setInspected(undefined)}/>}
  </Preview>;
}

export function CollectionSelection({state,q,busy,submit,act}: {state:GameState; q:Quest; busy:boolean;
  submit:(a:Action)=>void; act:(type:QuestAction['type'])=>void}) {
  const review = q.collection!.review!;
  const [inspected,setInspected] = useState<CollectibleDie>();
  const quote = collectionQuote(q);
  const selected = selectedSpecimens(q);
  const keeping = review.decision === 'keep';
  const required = q.terms.requirements[0].required;
  return <Preview><div className="quest-contract collector-selection">
    <h2>{keeping ? 'Keep your collection?' : review.decision ? 'Confirm handover' : 'Collection request'}</h2>
    <p>{q.terms.objective}</p>
    {!review.decision && review.dice.length > 0 && (['roster','storage'] as const).map(area => <section key={area}>
      <h3>{area === 'roster' ? 'Roster' : 'Storage'}</h3><div className="collector-slots">{state.diceInventory[area].map((id,index) => {
        const die = id === null ? undefined : state.diceInventory.instances[id];
        const specimen = review.dice.find(d => d.id === id);
        const qualifies = !!specimen;
        const checked = id !== null && review.selected.includes(id);
        const label = area + ' ' + (index+1);
        return <div key={index} className={'collection-slot die-selection-target '+(checked ? 'selected is-die-selected' : '')} data-qualifies={qualifies}>
          <button type="button" className="collection-slot-main" aria-label={'Select '+label} aria-pressed={checked}
            aria-describedby={specimen ? 'specimen-levels-'+area+index : undefined}
            disabled={busy || !qualifies} onClick={() => submit({...questCommand(q,'SELECT_SPECIMEN'),dieId:die!.id})}>
            {die ? <><CollectibleDieVisual animated selected={checked} die={die} variant="compact" presentationId={'collector-'+area+index}/>
              {die.effects.length ? <DieEffectsLabel effects={die.effects} compact/> : 'Normal'}</> : 'Empty'}
          </button>{specimen && <small id={'specimen-levels-'+area+index} className="specimen-levels">+{specimen.level} {SPECIAL_DICE[q.collection!.type].name}</small>}
          {die && <button type="button" className="collector-info" aria-label={'Inspect '+label} onClick={() => setInspected(die)}>Info</button>}
        </div>;
      })}</div></section>)}
    {review.decision === 'handover' && <ul className="specimen-review">{selected.map(d => <li key={d.id}>
      <button type="button" onClick={() => setInspected(state.diceInventory.instances[d.id])}>
        {d.slot === 'roster' ? 'Roster' : 'Storage'} {d.index+1} · <DieEffectsLabel effects={state.diceInventory.instances[d.id].effects}/></button>
    </li>)}</ul>}
    {keeping ? <p>You will keep all your Dice and forgo payment and Items.</p> :
      <>{q.arrival&&review.dice.some(d=>review.selected.includes(d.id)&&d.effects.length>1)&&<p role="alert">The entire Forged Die goes to the Collector. Extra effects earn no Gold.</p>}<p aria-live="polite">Selected: <b>{quote.levels}/{required}</b> · Payment: <b>{quote.gold} Gold</b></p>
        <p>{quote.complete ? 'Complete collection · Choose '+q.allowance+' of 3 Items' :
          quote.levels ? 'Partial collection · Gold only' : 'No specimens selected'}</p>
        {selected.some(d => d.effects.length > 1) && <p role="alert" className="quest-risk">You give up these Dice and their other effects.</p>}</>}
    <Group justify="center" mt="xs">
      {review.decision ? <><Button variant="default" disabled={busy} onClick={() => act('CANCEL_QUEST_DECISION')}>Cancel</Button>
        <Button disabled={busy} color="yellow" c="dark.9" onClick={() => act(keeping ? 'REFUSE_QUEST':'SETTLE_QUEST')}>{keeping ? 'Confirm keeping Dice':'Confirm handover'}</Button></> :
        review.dice.length ? <><Button variant="default" disabled={busy} onClick={() => act('REVIEW_REFUSAL')}>Keep All Dice</Button>
          <Button color="yellow" c="dark.9" disabled={busy || !selected.length} onClick={() => act('REVIEW_HANDOVER')}>Hand Over Selected</Button></> :
          <Button disabled={busy} onClick={() => act('SETTLE_QUEST')}>Finish visit</Button>}
    </Group>
    {inspected && <CollectibleDetails board={state} die={inspected} displayedFace={inspected.value} animatedDice liveRuntime={false} onClose={() => setInspected(undefined)}/>}
  </div></Preview>;
}
