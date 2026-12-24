import { Badge, Button, Card, Group, Paper, Progress, Text } from '@mantine/core';
import { useState } from 'react';
import { calculateMaxChargeForInstances, flameInstances, flameStokeLimits, FLAMES, FLAME_SLOT_COUNT, isChargeFlame } from '../game/flames';
import type { Action, Board, FlameInstance } from '../game/types';
import type { FlameDetailsTarget } from './FlameDetailsModal';
import { currencySpendTarget, usePendingSpendPresentation } from './CurrencyTransfers';
import { CurrencyAmount } from './CurrencyAmount';
import { flameBenefit, triggerFor } from './flameCopy';
import './flameInvestment.css';

type Props = {
  board: Board; busy: boolean; submit: (action:Action)=>void;
  openFlameDetails?: (target:FlameDetailsTarget)=>void;
};
export function FlameInvestment(props: Props) {
  const {board} = props;
  const owned = flameInstances(board);
  const visit = board.infernoVisit;
  const eligible = visit ? owned.filter(f=>f.instanceId===visit.flameInstanceId) : owned;
  return <Paper p="xs" className="shop-section fire-keeping-section" data-testid="fire-keeping-shop">
    <Group justify="space-between" className="section-heading">
      <Text fw={700}>{visit ? 'Stoke your new Flame' : 'Flames'}</Text>
      <Badge color="orange" variant="light">{owned.length} / {FLAME_SLOT_COUNT} FLAMES</Badge>
    </Group>
    <div className="fire-keeping-grid" data-testid="global-flame-slots">
      {eligible.map(flame=><InvestmentCard key={flame.instanceId} {...props} flame={flame}/>)}
    </div>
  </Paper>;
}

function InvestmentCard({board,busy,submit,openFlameDetails,flame}:Props & {flame:FlameInstance}) {
  const {type,instanceId,investedGold:current} = flame;
  const {name} = FLAMES[type];
  const {maximumAmount, remainingCapacity} = flameStokeLimits(board,instanceId);
  const [selected,setSelected] = useState(1);
  const amount = Math.min(selected,maximumAmount);
  const pending = usePendingSpendPresentation();
  const target = currencySpendTarget.flame(instanceId);
  const preview = pending?.targetId===target ? pending.total : amount;
  const after = current + preview;
  const chargeCap = (gold:number) => Number(calculateMaxChargeForInstances(flameInstances(board).map(f=>
    f.instanceId===instanceId ? {...f,investedGold:gold} : f)).toFixed(6));
  function invest(spend:number) {
    if (!busy && spend > 0 && spend <= maximumAmount)
      submit({type:'STOKE_FLAME',flameInstanceId:instanceId,amount:spend});
  }
  return <Card withBorder p="sm" className={'fire-keeping-card '+flame.stage} data-testid={'fire-keeping-flame-'+instanceId}>
    <Group gap={6} justify="space-between">
      <Text fw={850}>{name}</Text>
      {openFlameDetails && <Button className="fire-keeping-info" size="compact-xs" variant="subtle" disabled={busy}
        aria-label={'Info about '+name} onClick={()=>openFlameDetails({flameInstanceId:instanceId,kind:'info'})}>INFO</Button>}
      <Badge color={current===100?'red':'orange'}>{flame.stage.toUpperCase()}</Badge>
    </Group>
    <Text size="sm" my={6}>{triggerFor(type, board.rulesRevision)}</Text>
    <div aria-live="polite" aria-atomic="true">
      <div data-currency-spend-target={target} className="stoke-compare" data-testid={'flame-effect-'+instanceId}>
        <div>Invested · {current}G / 100G<strong>{flameBenefit(type,current, board.rulesRevision)}</strong></div>
        {amount>0 && <div>After +{preview}G · {after}G<strong>{flameBenefit(type,after, board.rulesRevision)}</strong></div>}
      {after<100 && <div>Bonfire · 100G<strong>{flameBenefit(type,100, board.rulesRevision)}</strong></div>}
      </div>
      {isChargeFlame(type) && <Text size="sm">Max Charge · ×{chargeCap(current)}{amount>0 && ' → ×'+chargeCap(after)} · Arm before Playing.</Text>}
      <Progress.Root size="sm" my={7}>
        <Progress.Section color="orange" value={current} aria-label={name+' investment: '+current+' of 100 Gold'}/>
        <Progress.Section color="yellow" value={preview} aria-label={'Additional Gold: '+preview}/>
      </Progress.Root>
      {current===100 ? <Text fw={900} className="bonfire-complete" c="orange">BONFIRE COMPLETE</Text> :
        <Text size="sm" c="orange">Complete this Bonfire: +10T{after<100 && ' · '+(100-after)+'G to go'}</Text>}
      {current<100 && <Text fw={700} size="sm">Wallet · {board.gold}G{amount>0 ? ' → '+(board.gold-preview)+'G' : ' · No Gold to invest'}</Text>}
    </div>
    {current<100 && <div className="fire-keeping-stoke" data-tutorial="stoke">
      <div className="fire-keeping-stoke-buttons">
        {[1,Math.min(5,remainingCapacity)].map((spend,i)=><Button key={i} color="orange" variant="light"
          data-testid={'stoke-flame-'+instanceId+(i===0?'-1':'-right')} disabled={busy||spend>maximumAmount}
          aria-label={'Stoke '+name+' for '+spend+' Gold.'} onClick={()=>invest(spend)}>
          Stoke{'\u00a0'}<CurrencyAmount currency="gold" value={spend} accessible={false}/>
        </Button>)}
      </div>
      {amount>0 && <input type="range" aria-label="Gold to invest" min={1} max={maximumAmount} value={amount}
        disabled={busy} onChange={e=>setSelected(Number(e.target.value))}/>}
      <Button color="orange" disabled={busy||!amount} onClick={()=>invest(amount)}>Stoke Flame · {amount}G</Button>
    </div>}
  </Card>;
}
