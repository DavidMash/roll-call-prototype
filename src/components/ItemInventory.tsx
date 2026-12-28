import { Alert, Badge, Button, Group, Modal, Paper, Progress, ScrollArea, SimpleGrid, Stack, Text, UnstyledButton } from '@mantine/core';
import { IconBackpack, IconCampfire } from '@tabler/icons-react';
import { memo, useEffect, useMemo, useRef, useState } from 'react';
import { FLAMES, flameInstances } from '../game/flames';
import { handStats, HANDS } from '../game/hands';
import { collectibleDieById, ownedDice } from '../game/inventory';
import {
  clonePlacement, itemActivationAvailability, itemActivationError, ITEMS, itemSaleError, itemSellingEnabled, itemSellValue,
} from '../game/items';
import { diceRarityClassName, diceRarityLabel } from '../game/rarity';
import { effectMaximumLevel, SPECIAL_DICE } from '../game/specialDice';
import type { Action, Board, GameState, ItemInstance, ItemTarget } from '../game/types';
import { CollectibleDieVisual } from './CollectibleDieVisual';
import { CurrencyAmount } from './CurrencyAmount';
import { DieEffectsLabel } from './DieTypeLabel';
import { ItemDescription } from './ItemDescription';
import { ItemSaleReview } from './ItemSaleReview';
import { ItemIcon } from './ItemIcon';
import { RarityBadge } from './RarityBadge';

function sameTarget(left: ItemTarget | null, right: ItemTarget): boolean {
  if (!left || left.kind !== right.kind) return false;
  if (left.kind === 'hand' && right.kind === 'hand') return left.hand === right.hand;
  if (left.kind === 'die' && right.kind === 'die') return left.dieId === right.dieId;
  return left.kind === 'ember' && right.kind === 'ember' && left.flameInstanceId === right.flameInstanceId;
}

export function activeItemStatus(board: Board, item: ItemInstance): string | null {
  if (item.state !== 'active' || !item.active) return null;
  switch (item.active.kind) {
    case 'littleInferno': return `${HANDS[item.active.hand].name} has ×${item.active.factor} XMULT for this Round attempt.`;
    case 'lifeInsurance': return `Active policy · ${Math.min(100, board.roundPlayCount * 10)} Gold if you Bust now.`;
    case 'playbook': return 'Armed · your next manually played Hand gains 3 levels before scoring.';
    case 'taxEvasion': return `Double Interest and cap · ${item.active.roundsRemaining} Round payout${item.active.roundsRemaining === 1 ? '' : 's'} remaining.`;
    case 'hotIron': return board.participant ? 'Next Hand · +25 Temper for taking the lead.' : 'Next Hand · +25 Temper if it wins the Round.';
    case 'discountCard': return 'Active for this Camp visit · Dice purchases cost 50% less.';
    case 'andresHammer': return "Ready · the next successful Forge costs no Temper.";
    case 'infernoLure': return `Active for this Round's Inferno evaluation · perceived power ×${item.active.factor}.`;
    case 'hexerLure': return `Active for this Round · advances the Hexer's calculation by ${item.active.simulatedRounds} Rounds after a win.`;
  }
}

export const HeaderInventory = memo(function HeaderInventory({ board, open }: { board: Board; open: (itemId: number | null) => void }) {
  const held = board.itemInventory.slots.filter(item => item?.state === 'held').length;
  const active = board.itemInventory.slots.filter(item => item?.state === 'active').length;
  const occupiedItems = board.itemInventory.slots.filter((item): item is ItemInstance => item !== null);
  const inventory=useRef<HTMLDivElement>(null);
  const [room,setRoom]=useState(3);
  useEffect(()=>{
    const area=inventory.current?.parentElement;
    if(!area || typeof ResizeObserver==='undefined')return;
    // The grid allocates the wallet and menu first. Measure the remaining track,
    // never the intrinsic width of the indicators we are changing.
    const observer=new ResizeObserver(([entry])=>{
      const width=entry.contentRect.width;
      if(width>0)setRoom(Math.max(1,Math.min(5,Math.floor((width-6)/22))));
    });
    observer.observe(area);
    return ()=>observer.disconnect();
  },[]);
  const visible=Math.min(room,board.itemInventory.capacity);
  const hasMobileOverflow = occupiedItems.length > visible;
  const count=visible-Number(hasMobileOverflow);
  const mobileSlots: Array<ItemInstance | null> = occupiedItems.slice(0,count);
  while (mobileSlots.length<count) mobileSlots.push(null);
  return <div ref={inventory} className="header-item-inventory" data-testid="header-item-inventory"
    aria-label={`${held + active} of ${board.itemInventory.capacity} Item slots occupied · ${active} active`}>
    <div className="header-item-slots">
      {board.itemInventory.slots.map((item, index) => {
        const definition = item ? ITEMS[item.type] : null;
        const state = item?.state ?? 'empty';
        const label = item
          ? `Item slot ${index + 1}: ${definition!.name}, ${diceRarityLabel(definition!.rarity)}, ${state}`
          : `Item slot ${index + 1}: empty`;
        return <UnstyledButton key={index} className={`header-item-slot state-${state}${definition ? ` ${diceRarityClassName(definition.rarity)}` : ''}`}
          data-testid={`item-slot-${index + 1}`} data-item-state={state} data-pocket={item?.id}
          data-active-little-inferno={item?.active?.kind === 'littleInferno' ? item.active.hand : undefined}
          aria-label={`${label}. Open item inventory`}
          onClick={() => open(item?.id ?? null)}>
          {item && <ItemIcon type={item.type} size={18} />}
          {item?.state === 'active' && <span className="active-item-dot" aria-hidden="true" />}
        </UnstyledButton>;
      })}
    </div>
    <UnstyledButton className={`header-item-mobile${active ? ' has-active' : ''}`}
      data-testid="item-inventory-mobile"
      aria-label={`Open item inventory. ${held + active} of ${board.itemInventory.capacity} slots occupied · ${active} active`}
      onClick={() => open(null)}>
      {mobileSlots.map((item, index) => {
        const definition = item ? ITEMS[item.type] : null;
        const state = item?.state ?? 'empty';
        return <span key={index} data-pocket={item?.id} className={`mobile-item-indicator state-${state}${definition ? ` ${diceRarityClassName(definition.rarity)}` : ''}`}
          aria-hidden="true">
          {item && <ItemIcon type={item.type} size={14} />}
        </span>;
      })}
      {hasMobileOverflow && <span className="mobile-item-indicator overflow" aria-hidden="true">+</span>}
    </UnstyledButton>
  </div>;
}, (previous, next) => {
  if (previous.board.itemInventory.capacity !== next.board.itemInventory.capacity) return false;
  return previous.board.itemInventory.slots.every((item, index) => {
    const candidate = next.board.itemInventory.slots[index];
    return item?.id === candidate?.id && item?.type === candidate?.type && item?.state === candidate?.state;
  });
});

function TargetPreview({ state, item, target }: { state: GameState; item: ItemInstance; target: ItemTarget }) {
  if (item.type === 'littleInferno' && target.kind === 'hand') {
    const stats = handStats(target.hand, state.handLevels[target.hand]);
    return <Paper withBorder p="sm" className="item-target-preview" data-testid="item-target-preview">
      <Text fw={850}>{HANDS[target.hand].name}</Text>
      <Text size="sm">Level {stats.level} · ×{stats.handMultiplier} MULT</Text>
      <Text size="sm" c="orange" fw={800}>Result: independent ×5 XMULT for the remainder of this Round attempt.</Text>
    </Paper>;
  }
  if ((item.type === 'growthHormone' || item.type === 'cloneMachine') && target.kind === 'die') {
    const die = collectibleDieById(state, target.dieId);
    if (!die) return null;
    if (item.type === 'growthHormone') return <Paper withBorder p="sm" className="item-target-preview" data-testid="item-target-preview">
      <Text fw={850}>Permanent Effect upgrade</Text>
      {die.effects.map(effect => {
        const maximum = effectMaximumLevel(effect.type);
        const next = maximum === null ? effect.level + 1 : Math.min(maximum, effect.level + 1);
        return <Text key={effect.id} size="sm">{SPECIAL_DICE[effect.type].name}: Level {effect.level} → {next}
          {next === effect.level ? ' · already at cap' : ''}</Text>;
      })}
    </Paper>;
    const placement = clonePlacement(state, die);
    return <Paper withBorder p="sm" className="item-target-preview" data-testid="item-target-preview">
      <Text fw={850}>Permanent duplicate</Text>
      <Text size="sm">Copies faces, Effects, levels, finish, investments, and Cursed status into a new stable Die.</Text>
      <Text size="sm" c="teal" fw={800}>Placement: {placement ? `${placement.area === 'storage' ? 'Storage' : 'Roster'} slot ${placement.index + 1}` : 'No legal slot'}</Text>
    </Paper>;
  }
  if (item.type === 'firewood' && target.kind === 'ember') {
    const flame = flameInstances(state).find(candidate => candidate.instanceId === target.flameInstanceId);
    if (!flame) return null;
    const after = Math.min(100, flame.investedGold + 30);
    return <Paper withBorder p="sm" className="item-target-preview" data-testid="item-target-preview">
      <Text fw={850}>{FLAMES[flame.type].name}</Text>
      <Text size="sm">Investment · {flame.investedGold} → {after} of 100</Text>
      <Progress value={after} color="orange" mt={5} aria-label={`${FLAMES[flame.type].name} · ${after} of 100 invested after use`} />
      {after >= 100 && <Text size="sm" c="orange" fw={800} mt={5}>Becomes a Bonfire · <CurrencyAmount currency="temper" value={10} sign="+" /></Text>}
    </Paper>;
  }
  return null;
}

function TargetSelection({ state, board, item, busy, committing, selected, setSelected, onBack, onConfirm, battleError }: {
  battleError?: (itemId: number, target?: ItemTarget) => string | null;
  state: GameState;
  board: Board;
  item: ItemInstance;
  busy: boolean;
  committing: boolean;
  selected: ItemTarget | null;
  setSelected: (target: ItemTarget) => void;
  onBack: () => void;
  onConfirm: () => void;
}) {
  const definition = ITEMS[item.type];
  const targetHeading = definition.target === 'hand' ? 'Choose a Hand' : definition.target === 'die' ? 'Choose a Die' : 'Choose an Ember';
  const candidates = definition.target === 'hand'
    ? itemActivationAvailability(state, item.id).targets
    : definition.target === 'die'
      ? ownedDice(state).map(die => ({ kind: 'die', dieId: die.id }) as ItemTarget)
      : flameInstances(state).map(flame => ({ kind: 'ember', flameInstanceId: flame.instanceId }) as ItemTarget);
  return <Stack gap="md" data-testid={`item-target-selection-${item.type}`}>
    <Group gap="sm" wrap="nowrap"><span className={`item-modal-icon ${diceRarityClassName(definition.rarity)}`}><ItemIcon type={item.type} size={28} /></span>
      <div><Text fw={900}>{definition.name}</Text><ItemDescription type={item.type} board={board} /></div></Group>
    <div><Text fw={850}>{targetHeading}</Text><Text size="sm" c="dimmed">Review the result, then confirm. Nothing is consumed until confirmation succeeds.</Text></div>
    {candidates.length === 0 && <Text role="status" c="orange">{itemActivationAvailability(state, item.id).error}</Text>}
    <SimpleGrid cols={{ base: 1, sm: definition.target === 'hand' ? 2 : 3 }} spacing="sm" className="item-target-grid">
      {candidates.map(target => {
        const error = itemActivationError(state, item.id, target) ?? battleError?.(item.id,target);
        const chosen = sameTarget(selected, target);
        if (target.kind === 'hand') {
          const stats = handStats(target.hand, board.handLevels[target.hand]);
          return <UnstyledButton key={target.hand} className={`item-target-card hand-target${chosen ? ' selected' : ''}`}
            aria-pressed={chosen} disabled={!!error || busy} data-testid={`item-target-hand-${target.hand}`}
            onClick={() => setSelected(target)}>
            <strong>{HANDS[target.hand].name}</strong><span>Lv. {stats.level} · ×{stats.handMultiplier} MULT</span><small>Apply ×5 XMULT</small>
          </UnstyledButton>;
        }
        if (target.kind === 'die') {
          const die = collectibleDieById(state, target.dieId)!;
          const roster = state.diceInventory.roster.indexOf(die.id);
          const storage = state.diceInventory.storage.indexOf(die.id);
          const label = roster >= 0 ? `Roster ${roster + 1}` : `Storage ${storage + 1}`;
          return <UnstyledButton key={die.id} className={`item-target-card die-target${chosen ? ' selected' : ''}`}
            aria-label={`${label}, ${die.effects.length ? die.effects.map(effect => SPECIAL_DICE[effect.type].name).join(' plus ') : 'Normal'} Die${error ? `, unavailable: ${error}` : ''}`}
            aria-pressed={chosen} disabled={!!error || busy} data-testid={`item-target-die-${die.id}`}
            onClick={() => setSelected(target)}>
            <CollectibleDieVisual die={die} variant="compact" presentationId={`item-target-${item.id}-${die.id}`} />
            <span><strong>{label}</strong><small>{die.effects.length ? <DieEffectsLabel effects={die.effects} compact /> : 'Normal Die'}</small>
              {error && <em>{error}</em>}</span>
          </UnstyledButton>;
        }
        const flame = flameInstances(state).find(candidate => candidate.instanceId === target.flameInstanceId)!;
        return <UnstyledButton key={flame.instanceId} className={`item-target-card flame-target${chosen ? ' selected' : ''}`}
          aria-label={`${FLAMES[flame.type].name}, ${flame.stage}, ${flame.investedGold} of 100 invested${error ? `, unavailable: ${error}` : ''}`}
          aria-pressed={chosen} disabled={!!error || busy} data-testid={`item-target-ember-${flame.instanceId}`}
          onClick={() => setSelected(target)}>
          <IconCampfire aria-hidden="true" /><span><strong>{FLAMES[flame.type].name}</strong><small>{flame.stage === 'ember' ? `${flame.investedGold}/100 invested` : 'Bonfire complete'}</small>
            <Progress value={flame.investedGold} color="orange" size="sm" />{error && <em>{error}</em>}</span>
        </UnstyledButton>;
      })}
    </SimpleGrid>
    {selected && <TargetPreview state={state} item={item} target={selected} />}
    <Group justify="space-between"><Button variant="default" disabled={committing} onClick={onBack}>BACK TO ITEMS</Button>
      <Button disabled={!selected || busy || committing} loading={committing} onClick={onConfirm}
        aria-label={`Confirm ${definition.name} target`}>CONFIRM USE</Button></Group>
  </Stack>;
}

export function ItemInventory({ board, state, busy, submit, onOpenChange, battleError }: {
  battleError?: (itemId: number, target?: ItemTarget) => string | null;
  board: Board;
  state: GameState;
  busy: boolean;
  submit: (action: Action) => boolean;
  onOpenChange?: (opened: boolean) => void;
}) {
  const [opened, setOpened] = useState(false);
  const [focusedItemId, setFocusedItemId] = useState<number | null>(null);
  const [targetItemId, setTargetItemId] = useState<number | null>(null);
  const [selectedTarget, setSelectedTarget] = useState<ItemTarget | null>(null);
  const [sale, setSale] = useState<ItemInstance | null>(null);
  const [committing, setCommitting] = useState(false);
  const [activationFailure, setActivationFailure] = useState<string | null>(null);
  const [inspecting, setInspecting] = useState(false);
  const focusedCard = useRef<HTMLDivElement | null>(null);
  const displayItems = board.itemInventory.slots.filter((item): item is ItemInstance => item !== null);
  const targetItem = targetItemId === null ? null : displayItems.find(item => item.id === targetItemId) ?? null;

  function setModal(open: boolean, itemId: number | null = null) {
    setOpened(open);
    setFocusedItemId(open ? itemId : null);
    if (!open) {
      setSale(null);
      setTargetItemId(null);
      setSelectedTarget(null);
      setActivationFailure(null);
      setCommitting(false);
    }
    onOpenChange?.(open);
  }
  useEffect(() => {
    if (!opened || focusedItemId === null) return;
    const frame = window.requestAnimationFrame(() => focusedCard.current?.focus());
    return () => window.cancelAnimationFrame(frame);
  }, [focusedItemId, opened]);
  useEffect(() => () => onOpenChange?.(false), [onOpenChange]);
  useEffect(() => { setSale(null); }, [state.phase, state.round, state.roundAttemptNumber, state.shop?.visitId, state.historyV2TimelineId]);
  useEffect(() => {
    if (targetItemId !== null && !targetItem) {
      setTargetItemId(null);
      setSelectedTarget(null);
    }
  }, [targetItem, targetItemId]);

  const occupied = displayItems.length;
  const modalTitle = sale ? 'SELL ITEM' : targetItem ? `USE ${ITEMS[targetItem.type].name.toUpperCase()}` : 'ITEM INVENTORY';
  const inventoryKey = useMemo(() => board.itemInventory.slots.map(item => `${item?.id ?? 0}:${item?.state ?? 'empty'}`).join('|'), [board.itemInventory.slots]);

  function activate(item: ItemInstance, target?: ItemTarget) {
    if (busy || committing) return;
    setCommitting(true);
    setActivationFailure(null);
    const succeeded = submit({ type: 'ACTIVATE_ITEM', itemId: item.id, ...(target ? { target } : {}) });
    if (succeeded) setModal(false);
    else {
      setCommitting(false);
      setActivationFailure('The item could not be activated because the game state changed. Review its availability and try again.');
    }
  }

  return <>
    <HeaderInventory board={board} open={itemId => setModal(true, itemId)} />
    <Modal opened={opened} closeOnEscape={!inspecting} onClose={() => setModal(false)} title={modalTitle} centered size="xl"
      transitionProps={{ duration: 0 }} returnFocus trapFocus data-testid="item-inventory-modal"
      scrollAreaComponent={ScrollArea.Autosize} closeButtonProps={{ 'aria-label': 'Close item inventory' }}>
      {opened && (sale ? <Stack gap="md">
        <ItemSaleReview item={sale} state={state} />
        <Group justify="flex-end">
          <Button variant="default" onClick={() => setSale(null)}>Cancel</Button>
          <Button color="red" aria-label={`Sell for ${itemSellValue(ITEMS[sale.type])} Gold`} disabled={busy || committing || !!itemSaleError(state, sale.id)}
            onClick={() => {
              if (submit({ type: 'SELL_ITEM', itemId: sale.id, expectedActionId: state.nextActionId })) setModal(false);
              else { setSale(null); setActivationFailure('The inventory changed. Review the Item before selling.'); }
            }}><span className="button-currency-label">Sell for <CurrencyAmount currency="gold" value={itemSellValue(ITEMS[sale.type])} /></span></Button>
        </Group>
      </Stack> : targetItem ? <TargetSelection battleError={battleError} state={state} board={board} item={targetItem} busy={busy} committing={committing}
        selected={selectedTarget} setSelected={target => { setSelectedTarget(target); setActivationFailure(null); }}
        onBack={() => { setTargetItemId(null); setSelectedTarget(null); setActivationFailure(null); }}
        onConfirm={() => selectedTarget && activate(targetItem, selectedTarget)} />
        : <Stack gap="md" key={inventoryKey}>
          <Group justify="space-between"><Text size="sm" c="dimmed">{occupied} of {board.itemInventory.capacity} slots occupied</Text>
            <Badge variant="light" color="gray">Capacity {board.itemInventory.capacity}</Badge></Group>
          {displayItems.length === 0 && <Paper withBorder p="xl" ta="center" className="item-inventory-empty">
            <IconBackpack size={34} aria-hidden="true" /><Text fw={850}>Your item slots are empty.</Text>
            <Text size="sm" c="dimmed">{(board.rulesRevision ?? 1) >= 13 ? 'Items from Quests and other rewards will appear here.' : 'Items from Special Offers and Inferno rewards will appear here.'}</Text>
          </Paper>}
          <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="sm">
            {displayItems.map(item => {
              const definition = ITEMS[item.type];
              const activeStatus = activeItemStatus(board, item);
              const canonicalItem = state.itemInventory.slots.find(candidate => candidate?.id === item.id);
              const availability = item.state === 'active' ? null : busy
                ? { error: 'Wait for the current action and animation to finish.', targets: [] }
                : canonicalItem?.state === 'held' ? itemActivationAvailability(state, item.id)
                  : { error: 'This item changed while gameplay was resolving.', targets: [] };
              if (battleError && availability && !availability.error) {
                const errors = definition.target ? availability.targets.map(target => battleError(item.id, target))
                  : [battleError(item.id)];
                if (errors.length && errors.every(Boolean)) availability.error = errors[0];
              }
              return <Paper key={item.id} ref={item.id === focusedItemId ? focusedCard : undefined} tabIndex={-1}
                data-autofocus={item.id === focusedItemId || undefined}
                withBorder p="md" data-item-id={item.id} data-testid={`inventory-item-${item.type}`}
                className={`item-inventory-card ${diceRarityClassName(definition.rarity)} state-${item.state}`}>
                <Stack gap="sm" h="100%">
                  <Group justify="space-between" align="flex-start" wrap="nowrap">
                    <Group gap="sm" wrap="nowrap"><span className="item-modal-icon"><ItemIcon type={item.type} size={27} /></span>
                      <div><Text fw={900}>{definition.name}</Text>{item.type === 'pelt' ? <Badge color="yellow" size="xs">Quest Item</Badge> : <RarityBadge rarity={definition.rarity} compact />}</div></Group>
                    {item.state === 'active' && <Badge color="orange" variant="light">ACTIVE</Badge>}
                  </Group>
                  <ItemDescription type={item.type} board={board} onInspectChange={setInspecting} showPrerequisite={board.phase !== 'round'}
                    status={activeStatus || (availability?.error ? 'Unavailable: ' + availability.error
                      : battleError ? 'Available now · 1 AP' : 'Available now.')} />
                  <div className="item-availability" role="status">
                    {activeStatus ? <Text size="sm" c="orange" fw={750}>{activeStatus}{!battleError && itemSellingEnabled(state) && ' Active Items cannot be sold.'}</Text>
                      : availability?.error ? <Text size="sm" c="dimmed">Unavailable: {availability.error}</Text>
                        : <Text size="sm" c="teal" fw={750}>{battleError ? 'Available now · 1 AP' : 'Available now.'}</Text>}
                  </div>
                  {item.state === 'held' && <Group mt="auto" grow>
                    {!battleError && itemSellingEnabled(state) && <Button variant="light" color="red" disabled={busy || committing || !!itemSaleError(state, item.id)}
                      aria-label={`Sell ${definition.name} for ${itemSellValue(definition)} Gold`}
                      onClick={() => setSale(item)}>
                      <span className="button-currency-label">Sell · <CurrencyAmount currency="gold" value={itemSellValue(definition)} /></span>
                    </Button>}
                    <Button disabled={!!availability?.error || busy || committing}
                    aria-label={`Use ${definition.name}`} onClick={() => definition.target
                      ? (setTargetItemId(item.id), setFocusedItemId(null), setSelectedTarget(null), setActivationFailure(null))
                      : activate(item)}>
                    USE
                  </Button></Group>}
                </Stack>
              </Paper>;
            })}
          </SimpleGrid>
          {activationFailure && <Alert role="alert" color="red" variant="light">{activationFailure}</Alert>}
          <Group justify="flex-end"><Button variant="default" onClick={() => setModal(false)}>CLOSE</Button></Group>
        </Stack>)}
      {activationFailure && targetItem && <Alert role="alert" color="red" variant="light" mt="sm">{activationFailure}</Alert>}
    </Modal>
  </>;
}
