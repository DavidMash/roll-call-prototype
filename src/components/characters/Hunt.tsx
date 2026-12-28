import { Button, Group, Modal, Stack, Text } from '@mantine/core';
import { useState } from 'react';
import { ROUNDS_PER_CHAPTER } from '../../game/chapters';
import { HANDS } from '../../game/hands';
import { heldPelts, hunterReward } from '../../game/hunter';
import { ITEMS, itemSellValue } from '../../game/items';
import type { Quest } from '../../game/quests';
import type { Action, GameState } from '../../game/types';
import { CurrencyAmount } from '../CurrencyAmount';
import { ItemSaleOptions } from '../ItemSaleOptions';
import { ItemSaleReview } from '../ItemSaleReview';

export function HuntDetails({ q, round, state }: { q: Quest; round: number; state?: GameState }) {
  const hunt = q.hunt!;
  const n = hunt.delivered ?? (state ? heldPelts(state) : 0);
  if(q.arrival){
    const minimum=q.terms.requirements[0].required;
    return <section className="quest-contract hunter-contract">
      {q.stage!=='offer'&&<h2>{q.terms.objective}</h2>}
      {q.stage!=='settlement'&&<p>Play the Hand marked PREY to capture one Pelt per Round. Each takes one Item slot.</p>}
      <p>20 Gold per Pelt · Choose 1 Item for {minimum} or more.</p>
      {q.stage!=='offer'&&<p>{n===0?'No Pelts held. No payment.':(n===1?'Deliver 1 Pelt':'Deliver all '+n+' Pelts')+' for '+(20*n)+' Gold'}{n>=minimum?' and 1 Item':''}.</p>}
    </section>
  }
  const tier = hunterReward(n, hunt.favored);
  const prey = state?.prey;
  const active = q.stage === 'active';
  const firstOpportunity = state?.phase === 'round' || state?.bust ? round : round + 1;
  const remaining = Array.from({length:ROUNDS_PER_CHAPTER}, (_, i) => (q.chapter - 1) * ROUNDS_PER_CHAPTER + 1 + i)
    .filter(r => r >= firstOpportunity && !hunt.captures[r]).length;
  return <section className="quest-contract hunter-contract">
    {q.stage!=='offer' && <h2>{q.stage === 'settlement' ? 'Deliver your Pelts' : 'Hunt for Pelts'}</h2>}
    {q.stage === 'settlement' ? <p>The Hunter will collect all your held Pelts.</p> :
      <p>Play the Hand marked PREY to capture it. The tracks move when Dice roll.
        Collect up to one Pelt per Round. Each takes one Item slot. Bring back more Pelts for a larger reward.</p>}
    {active && <p><strong>{remaining} capture {remaining === 1 ? 'opportunity' : 'opportunities'} remaining</strong>
      {state?.phase === 'round' && <><br/>Current PREY · {prey?.captured ? 'Captured' : prey?.hand ? HANDS[prey.hand].name : 'No eligible Hand'}</>}</p>}
    {q.stage !== 'offer' && <p><strong>{n} {n === 1 ? 'Pelt' : 'Pelts'} · {tier.gold} Gold</strong>
      {' · '}{tier.selections ? 'Choose ' + tier.selections + ' of 3 Items' : 'No Item reward'}</p>}
    <details open={active}><summary>{q.stage === 'offer' ? 'View rewards' : 'Reward progression'}</summary>
      <table><thead><tr><th>Pelts</th><th>Gold</th><th>Item selections</th></tr></thead><tbody>
        {Array.from({length: 7}, (_, count) => { const reward = hunterReward(count, hunt.favored);
          return <tr key={count} aria-current={count === n && q.stage !== 'offer' ? 'step' : undefined}><th>{count}</th><td>{reward.gold}G</td><td>{reward.selections}</td></tr>;
        })}
      </tbody></table>
    </details>
  </section>;
}

export function PeltDecision({state, quest, submit}: {state: GameState; quest: Quest; submit: (action: Action) => void}) {
  const [selected, setSelected] = useState<number | null>(null);
  const outgoing = state.itemInventory.slots.find(item => item?.id === selected);
  const round = quest.hunt!.pendingRound!;
  const decide = (decision: 'replace' | 'sell' | 'leave') =>
    submit({type:'RESOLVE_PELT', questId:quest.id, round, decision, ...(decision === 'replace' && outgoing && {replacedItemId:outgoing.id})});
  return <Modal opened centered size="lg" title="Captured PREY · Make room for Pelt" withCloseButton={false}
    closeOnClickOutside={false} closeOnEscape={false} onClose={() => {}} data-testid="pelt-decision">
    <Stack gap="sm"><Text>{state.itemInventory.slots.every(item => item?.state === 'active') ? 'Every slot holds an active Item. Sell or leave the incoming Pelt.' :
      'Your inventory is full. Sell a held Item to keep this Pelt, sell the incoming Pelt, or leave it.'}</Text>
      <ItemSaleOptions board={state} selling busy={false} replacementItemId={selected} setReplacementItemId={setSelected}/>
      {outgoing && <Stack className="item-sale-confirmation"><ItemSaleReview state={state} item={outgoing} incomingPelt/>
        <Group><Button variant="default" onClick={() => setSelected(null)}>Cancel</Button><Button color="red" onClick={() => decide('replace')}>
          Sell for <CurrencyAmount currency="gold" value={itemSellValue(ITEMS[outgoing.type])}/> &amp; Take</Button></Group></Stack>}
      <Group><Button variant="light" data-incoming-pelt-sale onClick={() => decide('sell')}>Sell incoming Pelt · {itemSellValue(ITEMS.pelt)}G</Button>
        <Button variant="default" onClick={() => decide('leave')}>Leave Pelt</Button></Group>
    </Stack>
  </Modal>;
}
