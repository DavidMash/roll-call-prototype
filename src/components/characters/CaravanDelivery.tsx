import {contractGold} from '../../game/assignment';
import {questComplete} from '../../game/quests';
import { caravanPayment } from '../../game/cargoEconomy';
import { useState } from 'react';
import { Button, Group, Modal, Stack, Text } from '@mantine/core';
import { availableCargoSlots } from '../../game/caravan';
import { cargoInventory } from '../../game/cargo';
import { quoteDieDisposal } from '../../game/dieManagement';
import { validateAction } from '../../game/engine';
import { type Quest, type QuestAction } from '../../game/quests';
import type { Action, GameState, CollectibleDie } from '../../game/types';
import { DieEffectsLabel } from '../DieTypeLabel';
import { CollectibleDetails } from '../FaceDetailsModal';
import { DieValuationBreakdown, DisposalLabel } from '../DieManagementPresentation';
import { CollectibleDieVisual } from '../CollectibleDieVisual';
import { CargoManifest } from './CargoManifest';

export function ShipmentManifest({ q, state }: { q: Quest; state: GameState }) {
  const active = q.stage === 'active' || q.stage === 'failed';
  const cargo = cargoInventory(state.diceInventory, undefined, state.rulesRevision ?? 1);
  const estimate = q.arrival?contractGold(q,cargo.levels,questComplete(q)):caravanPayment(cargo.totalLevels, !q.failure && q.terms.requirements.every(r => (q.progress[r.id] ?? 0) >= r.required), state.rulesRevision ?? 1);
  const rows = (['live', 'heavy', 'fragile'] as const).map(id => ({
    kind: ({live:'Live',heavy:'Heavy',fragile:'Fragile'} as const)[id],
    count: q.terms.requirements.find(r => r.id === id)?.required ?? 0,
    current: q.stage === 'offer' ? undefined : cargo.levels[id],
  })).filter(row => row.count || row.current);
  return <><CargoManifest shipment={rows}/>
    {active && <p>{q.failure ? 'Return remaining Cargo for partial payment.' : q.arrival?'Extra Cargo earns no additional Gold.':'Extra Cargo earns more Gold.'} Current handover value: <b>{estimate} Gold</b>.</p>}</>;
}

function cargoSlot(s: GameState, id: number) {
  const roster = s.diceInventory.roster.indexOf(id);
  return roster >= 0 ? {area:'roster' as const,index:roster} : {area:'storage' as const,index:s.diceInventory.storage.indexOf(id)};
}

export function CargoDecision({ state, q, submit, busy, act }: {
  state: GameState; q: Quest; submit: (a: Action) => void; busy: boolean; act: (type: QuestAction['type']) => void;
}) {
  const [inspect,setInspect] = useState<CollectibleDie>();
  const [selling,setSelling] = useState<CollectibleDie>();
  const d = q.cartel ?? q.delivery!;
  const room = !!d.room;
  const quote = q.delivery?.quote;
  const free = availableCargoSlots(state.diceInventory);
  const need = d.shipment.length;
  const sellAction = (id: number): Extract<Action,{type:'SELL_DIE'}> => ({type:'SELL_DIE',expectedDieId:id,slot:cargoSlot(state,id),questId:q.id,epoch:d.epoch});
  const owned = [...state.diceInventory.roster,...state.diceInventory.storage].flatMap(id => id === null ? [] : [state.diceInventory.instances[id]]);
  const listed = room ? owned : (quote?.dice ?? []).map(die => state.diceInventory.instances[die.id]);
  // Keeping one equipped Die, sell the most valuable Dice first to maximize affordable removals.
  const canMakeRoom = !room || free >= need || state.diceInventory.roster.some(keep => keep !== null && (() => {
    const prices = owned.filter(die => die.id !== keep).map(die => quoteDieDisposal(die,state.gold,state.rulesRevision ?? 1).value).sort((a,b) => b-a);
    return prices.length >= need-free && prices.slice(0,need-free).reduce((gold,price) => gold+price,state.gold) >= 0;
  })());
  const button = (label: string, type: QuestAction['type'], primary = false, disabled = false) =>
    <Button color={primary ? 'yellow' : undefined} c={primary ? 'dark.9' : undefined} variant={primary ? 'filled' : 'default'} disabled={busy || disabled} onClick={() => act(type)}>{label}</Button>;
  const cancel = button(room ? 'Back to offer' : 'Cancel','CANCEL_QUEST_DECISION');
  return <div className="quest-contract caravan-decision">
    <h2>{room ? q.cartel ? 'Make room for Contraband' : 'Make room for Cargo' : q.delivery?.decision === 'keep' ? 'Keep the Cargo?' : q.delivery?.decision === 'handover' ? 'Confirm handover' : 'Delivery'}</h2>
    {room ? <><p>{q.cartel?'The Cartel':'The Caravan'} needs {need} available Dice slots. Confirmed sales are permanent.</p><p>Available space: <b>{free} / {need}</b> · {state.gold} Gold</p>
      {!canMakeRoom && <p role="alert">Your collection cannot free enough slots at current removal prices. Return to the offer to decline.</p>}</>
      : q.delivery?.decision === 'keep' ? <p>You will keep all Cargo Dice, forfeit your payment and Item rewards, and significantly damage your relationship with The Caravan.</p>
      : <>
        <dl className="quest-requirements">
          <div><dt>Required Cargo</dt><dd>{q.terms.requirements.map(r => r.required + ' ' + r.label).join(' · ')}</dd></div>
          <div><dt>Returning Cargo</dt><dd>{quote?.physicalDice} {quote?.physicalDice === 1 ? 'Die' : 'Dice'} · {quote?.totalLevels} {quote?.totalLevels === 1 ? 'level' : 'levels'}</dd></div>
          <div><dt>{q.failure ? 'Partial payment' : 'Gold payment'}</dt><dd>{q.settlementGold} Gold</dd></div>
          <div><dt>Item rewards</dt><dd>{q.failure ? 'Forfeited' : 'Choose ' + q.allowance + ' of 3 Items'}</dd></div>
        </dl>
        {q.failure && <p role="alert" className="quest-risk">{q.failure} Incomplete delivery costs trust.</p>}
        {quote && quote.totalLevels > q.terms.requirements.reduce((n,r) => n+r.required,0) &&
          <p role="alert">{q.arrival?'Extra Cargo leaves your inventory without extra payment.':'Extra Cargo is included in the payment and will also leave your inventory.'}</p>}
        {quote?.dice.some(die => die.cursed) && <p role="alert">A crate carries a Curse. Returning it removes the entire Die.</p>}
        {quote?.dice.some(die => die.effects.some(e => !['liveCargo','heavyCargo','fragileCargo'].includes(e.type))) &&
          <p role="alert" className="quest-risk">You give up entire Cargo Dice, including their other effects.</p>}
        {q.delivery?.decision === 'handover' && <p role="alert">Permanently return every Die shown, including stored copies, Forged effects and Curses.</p>}
        </>}
    {q.delivery?.decision !== 'keep' && <ul className="caravan-dice">{listed.map(die => {
      const slot = cargoSlot(state,die.id);
      const sale = quoteDieDisposal(die,state.gold,state.rulesRevision ?? 1);
      const error = room && validateAction(state,sellAction(die.id));
      return <li key={die.id}><button type="button" onClick={() => setInspect(die)} aria-label={'Inspect ' + slot.area + ' Die ' + (slot.index+1)}>
        {!room && <CollectibleDieVisual die={die} variant="compact" animated presentationId={'return-'+die.id}/>}
        <small>{slot.area} {slot.index + 1}{!room && q.delivery?.issued && !q.delivery.issued.includes(die.id) ? ' · Additional Die' : ''}</small>{die.effects.length ? <DieEffectsLabel effects={die.effects}/> : "Normal Die"}</button>
        {room && <div><Button variant="light" disabled={busy || !!error} onClick={() => setSelling(die)}><DisposalLabel quote={sale}/></Button>
          {error && <small>{error}</small>}</div>}</li>;
    })}</ul>}
    <Group mt="sm" justify="center">{room ? <>{cancel}{button('Accept shipment','ACCEPT_QUEST',true,free<need)}</>
      : q.delivery?.decision ? <>{cancel}{q.delivery?.decision === 'keep' ? button('Keep Cargo','REFUSE_QUEST',true) : button('Confirm handover','SETTLE_QUEST',true)}</>
      : quote?.physicalDice ? <>{button('Keep Cargo','REVIEW_REFUSAL')}{button('Hand over all Cargo','REVIEW_HANDOVER',true)}</>
      : button('Finish delivery','SETTLE_QUEST',true)}</Group>
    {inspect && <CollectibleDetails board={state} die={inspect} displayedFace={inspect.value} animatedDice liveRuntime={false} onClose={() => setInspect(undefined)}/>}
    {selling && <Modal opened centered onClose={() => setSelling(undefined)} title="Confirm Die removal"><Stack>
      {selling.effects.length ? <DieEffectsLabel effects={selling.effects}/> : "Normal Die"}<DieValuationBreakdown revision={state.rulesRevision ?? 1} die={selling}/><Text>This sale is permanent.</Text>
      <Group justify="end"><Button variant="default" onClick={() => setSelling(undefined)}>Cancel</Button><Button color="yellow" c="dark.9" disabled={busy}
        onClick={() => { submit(sellAction(selling.id)); setSelling(undefined); }}><DisposalLabel quote={quoteDieDisposal(selling,state.gold,state.rulesRevision ?? 1)}/></Button></Group>
    </Stack></Modal>}
  </div>;
}
