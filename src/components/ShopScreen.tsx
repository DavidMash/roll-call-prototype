import { openingCopies } from '../game/contraband';
import { EncounterRule } from './EncounterRule';
import type { RulesRevision } from '../game/rulesRevision';
import { collectionContraband,contrabandLevels } from '../game/contraband';
import { saleFailsDelivery } from '../game/cargo';
import type { Quest } from '../game/quests';
import { useRulesRevision } from './RulesRevisionContext';
import { effectiveForgePrice } from '../game/items';
import { ActionIcon, Badge, Button, Card, Group, Modal, Paper, Progress, ScrollArea, Stack, Tabs, Text, UnstyledButton } from '@mantine/core';
import { useEffect, useRef, useState } from 'react';
import { encounterInfo } from '../game/bosses';
import { awaitsChapterInferno, chapterLabel, chapterRoundForRound } from '../game/chapters';
import { offerRerollCost } from '../game/config';
import { formatExactScore, formatPlayerNumber } from '../game/copy';
import { startingTargetForScenario, targetForRound } from '../game/goals';
import { createCollectibleDie } from '../game/dice';
import { quoteDieDisposal } from '../game/dieManagement';
import { firstPurchaseSlot, slotValue } from '../game/diceEconomy';
import { availableShopStages, validateAction } from '../game/engine';
import { chameleonTieDetail, CURSED_ROSTER_RESTRICTION_SENTENCE } from '../game/effectDescriptions';
import { flameEffectText, flameInstances, flameStokeLimits, FLAMES, FLAME_SLOT_COUNT } from '../game/flames';
import { dieForgeRating, dieSellBreakdown, forgeCompatibilityError, formatForgeValue, hollowDiscountLabel, previewForge } from '../game/forge';
import { isCollectibleCursed, SPECIAL_DICE } from '../game/specialDice';
import { dicePurchaseIsFree } from '../game/specialOffers';
import type { Action, Board, CollectibleDie, DiceInventory, DiceSlotRef, GameEvent } from '../game/types';
import { recoveryCopy } from '../game/copy';
import { EncounterBonus } from './EncounterBonus';
import { CollectibleDieVisual } from './CollectibleDieVisual';
import { DieEffectsLabel, DieTypeLabel, diePresentationStyle } from './DieTypeLabel';
import type { FlameDetailsTarget } from './FlameDetailsModal';
import { RarityBadge } from './RarityBadge';
import { RichDescription } from './RichDescription';
import { RunActionLayout, RunActionPortal } from './RunActionRow';
import { TrainingScorecard } from './TrainingScorecard';
import { CurrencyAmount } from './CurrencyAmount';
import { CurrencySpendButton, currencySpendTarget, revealCurrencySpendTarget, usePendingSpendPresentation } from './CurrencyTransfers';
import { CursedEffectsSummary, CursedRosterLock, DieRankPool, DieValuationBreakdown, DisposalLabel } from './DieManagementPresentation';

const hearts = (lives: number, maximum: number) => Array.from({ length: maximum }, (_, index) => index < lives ? '♥' : '♡').join(' ');
const slotKey = (slot: DiceSlotRef) => `${slot.area}:${slot.index}`;
const slotName = (slot: DiceSlotRef) => `${slot.area === 'roster' ? 'Roster' : 'Storage'} ${slot.index + 1}`;
// At larger authored sizes, long attachments can leave the 200px Rive artboard.
// CSS expands the transparent drawing surface so this safe size keeps the same apparent face scale.
const ATTACHMENT_SAFE_PREVIEW_RIVE_SIZE = 100;

function CollectionDieCard({ die, slot, selected, dragging, dropTarget, invalidDropTarget, dropAllowed, staged, arriving, rolling, busy,
  allowDispose, spendableGold, revision, finalRosterDie, animatedDice, onSelect, onDetails, onDispose,
  placementActive, onDragStart, onDragEnd, onDragEnter, onDrop }: {
  die: CollectibleDie | null; slot: DiceSlotRef; selected: boolean; dragging: boolean; dropTarget: boolean;
  invalidDropTarget: boolean; dropAllowed: boolean; staged: boolean; arriving: boolean; rolling: boolean; busy: boolean;
  allowDispose: boolean; spendableGold: number; revision: RulesRevision; finalRosterDie: boolean; animatedDice: boolean;
  placementActive: boolean;
  onSelect: () => void; onDetails: () => void; onDispose: () => void;
  onDragStart: (event: React.DragEvent) => void; onDragEnd: () => void; onDragEnter: () => void; onDrop: (event: React.DragEvent) => void;
}) {
  const disposal = die ? quoteDieDisposal(die, spendableGold, revision) : null;
  const disposalUnavailable = finalRosterDie || !!disposal?.shortage;
  const slotCode = `${slot.area === 'roster' ? 'D' : 'S'}${slot.index + 1}`;
  const identity = die?.effects.map(effect => `${SPECIAL_DICE[effect.type].name} ${effect.level}`).join(', ') || 'Normal';
  return <Card withBorder p="xs"
    className={`collection-slot die-selection-target ${slot.area}${selected ? ' selected is-die-selected' : ''}${dragging ? ' is-die-dragging' : ''}${dropTarget ? ' valid-drop-target' : ''}${invalidDropTarget ? ' invalid-drop-target' : ''}${staged ? ' forge-staged' : ''}${arriving ? ' arriving' : ''} ${die ? 'occupied' : 'empty'}`}
    style={die ? diePresentationStyle(die) : undefined} data-testid={`collection-slot-${slot.area}-${slot.index}`}
    data-die-id={die?.id ?? undefined} data-effect-count={die?.effects.length ?? undefined}
    data-slot-area={slot.area} data-slot-index={slot.index}
    data-selected={selected || undefined} data-dragging={dragging || undefined} data-drop-target={dropTarget || undefined}
    draggable={!!die && !busy && !staged} onDragStart={onDragStart} onDragEnd={onDragEnd} onDragEnter={onDragEnter}
    onDragOver={event => { if (!busy && dropAllowed) { event.preventDefault(); event.dataTransfer.dropEffect = 'move'; } }} onDrop={onDrop}>
    <button type="button" className="collection-slot-main" disabled={busy || (staged && !placementActive)} onClick={onSelect}
      aria-label={die ? `${slotName(slot)}, ${identity}` : `${slotName(slot)}, empty`}>
      {die ? <><CollectibleDieVisual die={die} slotLabel={slot.area === 'storage' ? slotCode : undefined} variant={slot.area === 'storage' ? 'compact' : 'card'}
        rolling={rolling} animated={animatedDice} selected={selected} preview
        presentationId={`collection-${slot.area}-${slot.index}-${die.id}`} />
        <CursedRosterLock die={die} compact />
        {!!die.effects.length && <Text className="collection-die-name" fw={850}><DieEffectsLabel effects={die.effects} compact /></Text>}
        <Text size="xs" className="collection-die-meta">{disposal!.actionLabel === 'SELL' ? 'Sell' : 'Remove'}{' '}
          {disposal!.kind === 'remove-free' ? 'free' : <CurrencyAmount currency="gold" value={Math.abs(disposal!.value)} />}</Text>
        {disposal!.shortage > 0 && <Text size="xs" className="collection-disposal-shortage" role="status">Need <CurrencyAmount currency="gold" value={disposal!.shortage} /> more</Text>}</>
        : <><span className="empty-collection-die" aria-hidden="true">+</span>
          {slot.area === 'storage' && <Text size="xs" c="dimmed" fw={700}>{slotCode}</Text>}</>}
    </button>
    {staged && <Text className="forge-staged-label" size="xs" fw={900}>STAGED</Text>}
    {die && <Group gap={2} justify="center" className="collection-slot-actions"><Button size="compact-xs" variant="subtle" onClick={onDetails} disabled={busy}>INFO</Button>
      {allowDispose && disposal && <Button size="compact-xs" variant="subtle" color={disposal.kind === 'sell' ? 'yellow' : 'red'}
        onClick={onDispose} disabled={busy || disposalUnavailable}
        title={finalRosterDie ? 'The final equipped die cannot be removed.' : disposal.shortage > 0
          ? `You need ${disposal.shortage} more Gold to remove this die.` : undefined}
        aria-label={`${disposal.actionLabel}${disposal.kind === 'sell' ? ` for ${disposal.proceeds} Gold` : disposal.kind === 'remove-paid' ? ` for ${disposal.cost} Gold` : ''}${disposalUnavailable ? ', unavailable' : ''}`}>
        {disposal.actionLabel}</Button>}</Group>}
  </Card>;
}

function EffectDetails({ die, inventory }: { die: CollectibleDie; inventory: DiceInventory }) {
  const revision = useRulesRevision();
  const bootleg = die.effects.some(effect => effect.type === 'bootleg');
  const copy = bootleg ? openingCopies(inventory).get(die.id) : undefined;
  return <Stack gap="sm">{bootleg && <Text size="sm">{copy
    ? `Next Round · Die #${copy.sourceId}: ${copy.effects.map(effect => SPECIAL_DICE[effect.type].name + ' +' + effect.level).join(', ')}`
    : 'No eligible effects to the right.'}</Text>}{die.effects.map(effect => <Paper key={effect.id} withBorder p="sm" className="forge-effect-summary">
    <Group justify="space-between"><Text fw={900}><DieTypeLabel type={effect.type} level={effect.level} /></Text>
      <RarityBadge rarity={SPECIAL_DICE[effect.type].rarity} compact /></Group>
    <RichDescription copy={SPECIAL_DICE[effect.type].verboseDescription(effect.level, revision)} />
    {effect.type === 'chameleon' && <RichDescription copy={chameleonTieDetail} size="xs" />}
    {effect.type === 'vintage' && <><Text size="xs">Appreciation: <CurrencyAmount currency="gold" value={effect.persistent.vintageAppreciation + (die.copiedVintageAppreciation ?? 0)} sign="+" /></Text>
      {(effect.persistent.greedyVintageInvestment + (die.copiedVintageInvestment ?? 0)) > 0 && <Text size="xs">Greedy-funded value: <CurrencyAmount currency="gold" value={effect.persistent.greedyVintageInvestment + (die.copiedVintageInvestment ?? 0)} sign="+" /></Text>}</>}
  </Paper>)}{isCollectibleCursed(die) && <Text fw={700}>{CURSED_ROSTER_RESTRICTION_SENTENCE}</Text>}</Stack>;
}

export function ShopScreen({ quest, guidance, board: resolvedBoard, inventory: resolvedInventory, event: resolvedEvent, busy, submit, openFlameDetails,
  animatedDice = false }: {
  quest?: Quest; board: Board; inventory: DiceInventory; event: GameEvent | null; busy: boolean; submit: (action: Action) => void;
  guidance?: React.ReactNode; animatedDice?: boolean; openFlameDetails: (target: FlameDetailsTarget) => void;
}) {
  const pendingSpend = usePendingSpendPresentation();
  const frozen = pendingSpend?.before.phase === 'shop' ? pendingSpend.before : null;
  const board: Board = frozen ?? resolvedBoard;
  const inventory = frozen?.diceInventory ?? resolvedInventory;
  const event = frozen ? null : resolvedEvent;
  const actionBusy = busy || pendingSpend !== null;
  const shop = board.shop!;
  const stage = shop.stage ?? 'shop';
  const returnedFromBust = board.bust;
  const nextChapter = !returnedFromBust && shop.kind === 'post_boss';
  const departure = awaitsChapterInferno(board) ? 'MEET THE INFERNO' : 'NEXT CHAPTER';
  const preparationRound = returnedFromBust ? board.round : board.round + 1;
  const upcomingBoss = board.bossSchedule[preparationRound];
  const upcoming = upcomingBoss && encounterInfo(board, preparationRound, upcomingBoss);
  const preparationName = upcoming?.name ?? chapterLabel(preparationRound);
  const retryRound = chapterRoundForRound(board.round);
  const [selectedSlot, setSelectedSlot] = useState<DiceSlotRef | null>(null);
  const [draggingSlot, setDraggingSlot] = useState<DiceSlotRef | null>(null);
  const [dragTargetSlot, setDragTargetSlot] = useState<DiceSlotRef | null>(null);
  const [saleSlot, setSaleSlot] = useState<DiceSlotRef | null>(null);
  const [collectionNotice, setCollectionNotice] = useState<string | null>(null);
  const [detailDie, setDetailDie] = useState<CollectibleDie | null>(null);
  const [arrivalId, setArrivalId] = useState<number | null>(null);
  const [startWarning, setStartWarning] = useState(false);
  const [resultPlacementArmed, setResultPlacementArmed] = useState(false);
  const [forgeDetailsOpen, setForgeDetailsOpen] = useState(false);
  const [bossDetailsOpen, setBossDetailsOpen] = useState(false);
  const [draggingResult, setDraggingResult] = useState(false);
  const forgePointerDrag = useRef<{ pointerId: number; startX: number; startY: number; moved: boolean } | null>(null);
  const suppressForgeClick = useRef(false);
  const exitLockStartedAt = useRef(Date.now());
  const knownDieIds = useRef(new Set(Object.keys(inventory.instances).map(Number)));
  const rosterCount = inventory.roster.filter(id => id !== null).length;
  const maxLives = board.infernoRewards.upgrades.maxLives;
  const freeOfferReroll = (shop.freeOfferRerollsUsed ?? 0) < board.infernoRewards.upgrades.freeShopRerolls;
  const rerollCost = freeOfferReroll ? 0 : offerRerollCost(shop.offerRerolls);
  const ownedFlames = flameInstances(board);
  const collectionFull = firstPurchaseSlot(inventory) === null;
  const stages = availableShopStages(board);
  const storedNavigationHistory = shop.navigationHistory?.length ? shop.navigationHistory : ['shop'];
  const navigationHistory = storedNavigationHistory.at(-1) === stage
    ? storedNavigationHistory : [...storedNavigationHistory, stage];

  useEffect(() => {
    if (shop.exitUnlocked !== false || busy) return;
    const remaining = Math.max(0, 1000 - (Date.now() - exitLockStartedAt.current));
    const timer = window.setTimeout(() => submit({ type: 'UNLOCK_SHOP_EXIT' }), remaining);
    return () => window.clearTimeout(timer);
  }, [busy, shop.exitUnlocked, submit]);
  useEffect(() => {
    if (stage !== 'shop') { setSelectedSlot(null); setSaleSlot(null); setDetailDie(null); }
    if (stage !== 'forge') { setResultPlacementArmed(false); setDraggingResult(false); setForgeDetailsOpen(false); }
  }, [stage]);
  useEffect(() => {
    const current = new Set(Object.keys(inventory.instances).map(Number));
    const added = [...current].find(id => !knownDieIds.current.has(id)) ?? null;
    knownDieIds.current = current;
    if (added === null) return;
    setArrivalId(added);
    const timer = window.setTimeout(() => setArrivalId(null), 900);
    return () => window.clearTimeout(timer);
  }, [inventory.instances]);

  const dieAt = (slot: DiceSlotRef) => { const id = slotValue(inventory, slot); return id == null ? null : inventory.instances[id] ?? null; };
  function moveAction(source: DiceSlotRef, destination: DiceSlotRef): Action | null {
    const sourceId = slotValue(inventory, source); const destinationId = slotValue(inventory, destination) ?? null;
    return sourceId == null ? null : { type: 'MOVE_DIE', source, destination,
      expectedSourceDieId: sourceId, expectedDestinationDieId: destinationId };
  }
  function moveReason(source: DiceSlotRef, destination: DiceSlotRef): string | null {
    if (slotKey(source) === slotKey(destination)) return null;
    const action = moveAction(source, destination);
    return action ? validateAction(board, action) : 'Choose a die to move.';
  }
  function submitMove(source: DiceSlotRef, destination: DiceSlotRef) {
    if (actionBusy) return;
    const action = moveAction(source, destination);
    if (!action) return;
    const reason = validateAction(board, action);
    if (reason) { setCollectionNotice(reason); return; }
    setCollectionNotice(null);
    submit(action); setSelectedSlot(null);
  }
  function chooseSlot(destination: DiceSlotRef) {
    if (actionBusy) return;
    if (stage === 'forge' && resultPlacementArmed) {
      if (forgeDestinationValid(destination)) {
        revealCurrencySpendTarget(currencySpendTarget.forge);
        submit({ type: 'CONFIRM_FORGE', destination });
        setResultPlacementArmed(false);
        setDragTargetSlot(null);
      }
      return;
    }
    if (!selectedSlot) { if (dieAt(destination)) { setSelectedSlot(destination); setCollectionNotice(null); } return; }
    if (slotKey(selectedSlot) === slotKey(destination)) { setSelectedSlot(null); return; }
    submitMove(selectedSlot, destination);
  }
  function beginDrag(event: React.DragEvent, slot: DiceSlotRef) {
    event.dataTransfer.setData('application/x-roll-call-die-slot', JSON.stringify(slot)); event.dataTransfer.effectAllowed = 'move';
    setSelectedSlot(slot); setDraggingSlot(slot); setCollectionNotice(null);
  }
  function finishDrag() { setDraggingSlot(null); setDragTargetSlot(null); }
  function drop(event: React.DragEvent, destination: DiceSlotRef) {
    event.preventDefault();
    if (event.dataTransfer.getData('application/x-roll-call-forge-result') === 'preview') {
      placeForgeResult(destination); return;
    }
    try { const source = JSON.parse(event.dataTransfer.getData('application/x-roll-call-die-slot')) as DiceSlotRef;
      if ((source.area === 'roster' || source.area === 'storage') && Number.isInteger(source.index)) submitMove(source, destination);
    } catch { /* Ignore foreign drag payloads. */ }
    finishDrag();
  }
  const progressionAction: Action = returnedFromBust ? { type: 'RETRY_ROUND' } : nextChapter ? { type: 'NEXT_CHAPTER' } : { type: 'NEXT_ROUND' };
  function requestProgression() { if (rosterCount < 5) setStartWarning(true); else submit(progressionAction); }
  const saleDie = saleSlot ? dieAt(saleSlot) : null;
  useEffect(() => {
    if (saleSlot && pendingSpend === null && !dieAt(saleSlot)) setSaleSlot(null);
  }, [inventory.instances, inventory.roster, inventory.storage, pendingSpend, saleSlot]);
  const stagedIds = new Set([shop.forgeSelection?.dieAId, shop.forgeSelection?.dieBId].filter((id): id is number => id !== null && id !== undefined));
  const slots = (area: 'roster' | 'storage', values: Array<number | null>) => values.map((_id, index) => {
    const slot = { area, index } satisfies DiceSlotRef;
    const die = dieAt(slot);
    const movementSource = draggingSlot ?? selectedSlot;
    const movementReason = movementSource && slotKey(movementSource) !== slotKey(slot) ? moveReason(movementSource, slot) : null;
    return <CollectionDieCard key={slotKey(slot)} die={die} slot={slot} busy={actionBusy} arriving={die?.id === arrivalId}
      animatedDice={animatedDice}
      rolling={!!dieAt(slot) && event?.type === 'DICE_REROLL_STARTED' && !!event.dieIds?.includes(dieAt(slot)!.id)}
      staged={die ? stagedIds.has(die.id) : false} allowDispose={stage === 'shop'} spendableGold={board.gold} revision={board.rulesRevision ?? 1}
      finalRosterDie={slot.area === 'roster' && rosterCount <= 1} placementActive={resultPlacementArmed}
      selected={selectedSlot !== null && slotKey(selectedSlot) === slotKey(slot)} onSelect={() => chooseSlot(slot)}
      dragging={draggingSlot !== null && slotKey(draggingSlot) === slotKey(slot)}
      dropTarget={(resultPlacementArmed && forgeDestinationValid(slot)) || (dragTargetSlot !== null && slotKey(dragTargetSlot) === slotKey(slot))}
      invalidDropTarget={!!movementSource && !!movementReason} dropAllowed={!movementReason}
      onDetails={() => setDetailDie(dieAt(slot))} onDispose={() => setSaleSlot(slot)} onDragStart={event => beginDrag(event, slot)} onDragEnd={finishDrag}
      onDragEnter={() => {
        if (draggingResult && forgeDestinationValid(slot)) setDragTargetSlot(slot);
        else if (draggingSlot && slotKey(draggingSlot) !== slotKey(slot) && !moveReason(draggingSlot, slot)) setDragTargetSlot(slot);
      }} onDrop={event => drop(event, slot)} />;
  });
  const selection = shop.forgeSelection ?? { dieAId: null, dieBId: null };
  const dieA = selection.dieAId == null ? null : inventory.instances[selection.dieAId] ?? null;
  const dieB = selection.dieBId == null ? null : inventory.instances[selection.dieBId] ?? null;
  const forgeError = dieA && dieB ? forgeCompatibilityError(dieA, dieB) : null;
  const forgePreview = dieA && dieB && !forgeError ? previewForge(dieA, dieB, board.rulesRevision ?? 1) : null;
  const { cost: forgeCost, hammerActive } = effectiveForgePrice(board, forgePreview?.cost ?? 0n);
  const forgeAffordable = !!forgePreview && forgeCost <= BigInt(board.temper);
  const forgeResult: CollectibleDie | null = forgePreview?.result ?? null;
  function forgeDestinationValid(slot: DiceSlotRef): boolean {
    if (!forgePreview || !forgeAffordable || actionBusy) return false;
    if (forgeResult && isCollectibleCursed(forgeResult) && slot.area !== 'roster') return false;
    const occupant = slotValue(inventory, slot);
    return occupant === null || occupant === dieA?.id || occupant === dieB?.id;
  }
  function placeForgeResult(destination: DiceSlotRef) {
    if (forgeDestinationValid(destination)) {
      revealCurrencySpendTarget(currencySpendTarget.forge);
      submit({ type: 'CONFIRM_FORGE', destination });
    }
    setResultPlacementArmed(false); setDraggingResult(false); finishDrag();
  }
  useEffect(() => { setResultPlacementArmed(false); setForgeDetailsOpen(false); }, [selection.dieAId, selection.dieBId]);
  function stageSelected(socket: 'A' | 'B') {
    if (actionBusy || !selectedSlot) return;
    const die = dieAt(selectedSlot);
    if (!die) return;
    submit({ type: 'SET_FORGE_INGREDIENT', socket, dieId: die.id });
    setSelectedSlot(null);
  }
  function dropOnForge(event: React.DragEvent, socket: 'A' | 'B') {
    event.preventDefault();
    if (actionBusy) { finishDrag(); return; }
    try {
      const source = JSON.parse(event.dataTransfer.getData('application/x-roll-call-die-slot')) as DiceSlotRef;
      const die = dieAt(source);
      if (die) {
        submit({ type: 'SET_FORGE_INGREDIENT', socket, dieId: die.id });
        setSelectedSlot(null);
      }
    } catch { /* Ignore foreign drag payloads. */ }
    finishDrag();
  }

  const forwardStage = stage === 'shop' ? (stages.includes('forge') ? 'forge' : 'train') : stage === 'forge' ? 'train'
    : stage === 'train' && stages.includes('flames') ? 'flames' : null;
  const forwardLabel = forwardStage === 'forge' ? 'CONTINUE TO FORGE →' : forwardStage === 'train' ? 'CONTINUE TO TRAINING →'
    : forwardStage === 'flames' ? 'CONTINUE TO FLAMES →' : null;

  return <Stack gap="xs" className="shop-screen">
    {returnedFromBust && <div className="shop-summary phase-sticky-header"><Paper px="sm" py={6} className="bust-shop-banner" data-testid="bust-shop-banner">
      <Group justify="space-between" gap="xs" wrap="wrap"><div><Text size="sm" fw={850} c="red">{chapterLabel(returnedFromBust.round)} {recoveryCopy(returnedFromBust).title}</Text><Text size="xs" c="dimmed">{recoveryCopy(returnedFromBust).result}</Text></div>
        <Text fw={800} c="red" aria-label={`${board.lives} of ${maxLives} lives`}>{hearts(board.lives, maxLives)}</Text></Group></Paper>
    </div>}
    <Paper p="xs" className="shop-stage-shell" data-testid="shop-stage-indicator"><Group className="shop-stage-row" justify="space-between" gap="xs" wrap="nowrap">
      <Tabs className="shop-stage-tabs" value={stage} onChange={value => { if (value && value !== stage) submit({ type: 'SET_SHOP_STAGE', stage: value as typeof stage }); }}>
        <Tabs.List>{stages.map(value => <Tabs.Tab key={value} value={value} disabled={busy} data-testid={`shop-stage-${value}`}>{value === 'shop' ? 'CAMP' : value.toUpperCase()}</Tabs.Tab>)}</Tabs.List>
      </Tabs>
      {upcomingBoss ? <UnstyledButton className="shop-encounter-button" data-testid="shop-encounter-badge"
        aria-label={`View ${preparationName} encounter details`} onClick={() => setBossDetailsOpen(true)}>
        <Badge className="shop-encounter-badge" variant="light">
          <span className="shop-encounter-full">PREPARE FOR: {preparationName}</span>
          <span className="shop-encounter-compact">NEXT: {preparationName}</span>
        </Badge>
      </UnstyledButton> : <Badge className="shop-encounter-badge" variant="light" data-testid="shop-encounter-badge"
        aria-label={`Preparing for ${preparationName}`}>
          <span className="shop-encounter-full">PREPARE FOR: {preparationName}</span>
          <span className="shop-encounter-compact">NEXT: {preparationName}</span>
        </Badge>}
    </Group></Paper>
    {guidance}

    {stage === 'shop' && <Paper p="xs" className="shop-section dice-shop-section" data-testid="dice-shop">
      <Group justify="space-between" className="section-heading"><Text fw={700} size="sm" tt="uppercase" lts=".08em">Dice</Text>
        <Button size="compact-xs" variant="default" disabled={actionBusy || board.gold < rerollCost}
          aria-label={freeOfferReroll ? 'Refresh Dice offers for free' : `Refresh Dice offers for ${rerollCost} Gold`}
          onClick={() => submit({ type: 'REROLL_OFFERS' })}><span className="button-currency-label">REFRESH OFFERS {freeOfferReroll ? 'FREE' : <CurrencyAmount currency="gold" value={rerollCost} accessible={false} />}</span></Button></Group>
      <div className="dice-offer-grid">{shop.offers.map(offer => {
        const offerDie = createCollectibleDie(-offer.id - 1, offer.dieType);
        offerDie.value = ((offer.id % 6) + 1) as 1 | 2 | 3 | 4 | 5 | 6;
        const effects = offerDie.effects; const free = dicePurchaseIsFree(shop);
        const affordable = free || board.gold >= offer.price; const available = !offer.purchased;
        return <Card key={offer.id} withBorder p="xs" className={`dice-offer ${offer.purchased ? 'purchased' : ''}`} style={diePresentationStyle({ effects })}
          data-die-type={offer.dieType} data-testid={`dice-offer-${offer.id}`}>
          <div className="dice-offer-header"><div className="dice-offer-identity">
            <Text className="dice-offer-name" fw={850}><DieTypeLabel type={offer.dieType} /></Text>
            <RarityBadge rarity={offer.rarity} compact />
          </div><ActionIcon className="dice-offer-info" variant="subtle" color="gray" size="sm"
            aria-label={`View ${SPECIAL_DICE[offer.dieType].name} details`} onClick={() => setDetailDie(offerDie)}>ⓘ</ActionIcon></div>
          <div className="dice-offer-die-stage"><CollectibleDieVisual die={offerDie} animated={animatedDice} preview variant="card"
            presentationId={`shop-offer-${offer.id}`} riveSize={ATTACHMENT_SAFE_PREVIEW_RIVE_SIZE} /></div>
          <CurrencySpendButton targetId={currencySpendTarget.buyDie(offer.id)} data-testid={`buy-die-${offer.id}`}
            className="dice-offer-buy" data-unaffordable={available && !affordable || undefined} size="compact-xs" fullWidth disabled={actionBusy || !available || !affordable || collectionFull}
            aria-label={offer.purchased ? 'Purchased' : collectionFull ? 'Collection full' : free ? 'Buy die for free'
              : `Buy die for ${offer.price} Gold${affordable ? '' : ', unavailable'}`}
            onClick={() => submit({ type: 'BUY_DIE', offerId: offer.id })}>{offer.purchased ? 'PURCHASED' : collectionFull ? 'COLLECTION FULL' : free ? 'FREE' : <span className="button-currency-label">BUY <CurrencyAmount currency="gold" value={offer.price} accessible={false} /></span>}</CurrencySpendButton>
        </Card>;
      })}</div>
      <Stack gap={5} mt="xs" className="dice-collection"><Group justify="space-between"><Text size="xs" fw={850} tt="uppercase">Storage</Text><Text size="xs" c="dimmed">{inventory.storage.filter(Boolean).length} / {inventory.storage.length}</Text></Group>
        {collectionNotice && <Text className="collection-move-notice" size="xs" c="orange" role="status">{collectionNotice}</Text>}
        <div className="collection-grid storage-grid" data-testid="storage-strip">{slots('storage', inventory.storage)}</div>
        <div className="roster-collection-dock" data-testid="shop-roster-dock"><Group justify="space-between" className="collection-heading"><Text size="xs" fw={850} tt="uppercase">Roster</Text><Text size="xs" c="dimmed">{rosterCount} / {inventory.roster.length} equipped</Text></Group>
          <div className="collection-grid roster-grid">{slots('roster', inventory.roster)}</div></div></Stack>
    </Paper>}

    {stage === 'forge' && <Paper p="sm" className="shop-section forge-shop-section" data-testid="forge-shop">
      <Group justify="space-between" className="section-heading"><div><Text fw={800}>FORGE</Text><Text size="xs" c="dimmed">Choose two dice to combine</Text></div>
        {forgePreview && <Button size="compact-xs" variant="subtle" onClick={() => setForgeDetailsOpen(true)}>RESULT DETAILS</Button>}</Group>
      {forgeError && <Text size="sm" c="red" role="alert">{forgeError}</Text>}
      <div className="forge-workspace" data-testid="forge-workspace"><div className="forge-equation"><Card role="button" tabIndex={0} withBorder p="xs" className="forge-socket" data-testid="forge-socket-a"
        onClick={() => stageSelected('A')} onKeyDown={event => { if (event.key === 'Enter' || event.key === ' ') stageSelected('A'); }}
        onDragOver={event => event.preventDefault()} onDrop={event => dropOnForge(event, 'A')}>
        {dieA ? <><CollectibleDieVisual die={dieA} animated={animatedDice} preview variant="forge"
          presentationId={`forge-socket-a-${dieA.id}`} riveSize={ATTACHMENT_SAFE_PREVIEW_RIVE_SIZE} />
          <CursedRosterLock die={dieA} compact />
          <Text size="xs" fw={850}>{dieA.effects.length ? <DieEffectsLabel effects={dieA.effects} compact /> : 'Normal'}</Text>
          <Button size="compact-xs" variant="subtle" disabled={actionBusy} onClick={event => { event.stopPropagation(); submit({ type: 'SET_FORGE_INGREDIENT', socket: 'A', dieId: null }); }}>REMOVE</Button></>
          : <Text size="xs" c="dimmed">Select or drag a die here</Text>}</Card>
        <Text fw={900} aria-hidden="true">+</Text>
        <Card role="button" tabIndex={0} withBorder p="xs" className="forge-socket" data-testid="forge-socket-b"
          onClick={() => stageSelected('B')} onKeyDown={event => { if (event.key === 'Enter' || event.key === ' ') stageSelected('B'); }}
          onDragOver={event => event.preventDefault()} onDrop={event => dropOnForge(event, 'B')}>
        {dieB ? <><CollectibleDieVisual die={dieB} animated={animatedDice} preview variant="forge"
          presentationId={`forge-socket-b-${dieB.id}`} riveSize={ATTACHMENT_SAFE_PREVIEW_RIVE_SIZE} />
          <CursedRosterLock die={dieB} compact />
          <Text size="xs" fw={850}>{dieB.effects.length ? <DieEffectsLabel effects={dieB.effects} compact /> : 'Normal'}</Text>
          <Button size="compact-xs" variant="subtle" disabled={actionBusy} onClick={event => { event.stopPropagation(); submit({ type: 'SET_FORGE_INGREDIENT', socket: 'B', dieId: null }); }}>REMOVE</Button></>
          : <Text size="xs" c="dimmed">Select or drag a die here</Text>}</Card>
        <Text fw={900} aria-hidden="true">→</Text>
        {forgeResult ? <Card component="div" role="button" tabIndex={forgeAffordable && !actionBusy ? 0 : -1} withBorder p="xs"
          className={`forge-result die-selection-target${resultPlacementArmed ? ' selected is-die-selected' : ''}`}
          style={diePresentationStyle(forgeResult)} data-testid="forge-result-preview" draggable={forgeAffordable && !actionBusy}
          aria-disabled={!forgeAffordable || actionBusy} aria-pressed={resultPlacementArmed} aria-label="Select forged result for placement"
          onClick={() => {
            if (suppressForgeClick.current) { suppressForgeClick.current = false; return; }
            if (forgeAffordable && !actionBusy) setResultPlacementArmed(value => !value);
          }}
          onKeyDown={event => {
            if ((event.key === 'Enter' || event.key === ' ') && forgeAffordable && !actionBusy) {
              event.preventDefault(); setResultPlacementArmed(value => !value);
            }
          }}
          onDragStart={event => { event.dataTransfer.setData('application/x-roll-call-forge-result', 'preview'); event.dataTransfer.effectAllowed = 'move'; setDraggingResult(true); }}
          onDragEnd={() => { setDraggingResult(false); finishDrag(); }}
          onPointerDown={event => {
            if (event.button !== 0 || !forgeAffordable || actionBusy) return;
            forgePointerDrag.current = { pointerId: event.pointerId, startX: event.clientX, startY: event.clientY, moved: false };
            event.currentTarget.setPointerCapture(event.pointerId);
          }}
          onPointerMove={event => {
            const drag = forgePointerDrag.current;
            if (!drag || drag.pointerId !== event.pointerId) return;
            if (Math.hypot(event.clientX - drag.startX, event.clientY - drag.startY) >= 6) {
              drag.moved = true; setDraggingResult(true);
            }
          }}
          onPointerUp={event => {
            const drag = forgePointerDrag.current;
            forgePointerDrag.current = null;
            if (!drag || drag.pointerId !== event.pointerId || !drag.moved) return;
            suppressForgeClick.current = true;
            window.setTimeout(() => { suppressForgeClick.current = false; }, 0);
            const target = document.elementFromPoint(event.clientX, event.clientY)?.closest<HTMLElement>('[data-slot-area][data-slot-index]');
            if (target) placeForgeResult({ area: target.dataset.slotArea as DiceSlotRef['area'], index: Number(target.dataset.slotIndex) });
            else { setDraggingResult(false); finishDrag(); }
          }}
          onPointerCancel={() => { forgePointerDrag.current = null; }}>
          <CollectibleDieVisual die={forgeResult} animated={animatedDice} preview variant="forge"
            selected={resultPlacementArmed} presentationId={`forge-result-${forgeResult.id}`}
            riveSize={ATTACHMENT_SAFE_PREVIEW_RIVE_SIZE} />
          <CursedRosterLock die={forgeResult} compact />
          {isCollectibleCursed(forgeResult) && <Text size="xs" fw={850} c="violet">Remains in Roster</Text>}
          <Text size="xs" fw={850}><DieEffectsLabel effects={forgeResult.effects} compact /></Text>
          <Text size="xs" c="dimmed">Rating {formatForgeValue(forgePreview!.rating)} · Value <CurrencyAmount currency="gold" value={forgePreview!.sellValue} /></Text>
        </Card> : <Card withBorder p="xs" className="forge-result empty" data-testid="forge-result-placeholder"><Text size="xs" c="dimmed">Result</Text></Card>}</div>
      {forgePreview && <div className="forge-commit" data-testid="forge-preview">
        {resultPlacementArmed && <Text size="xs" c="teal">Choose an empty or ingredient slot for the result.</Text>}
        <CurrencySpendButton targetId={currencySpendTarget.forge} data-testid="forge-confirm" fullWidth color="orange"
          disabled={actionBusy || !forgeAffordable} onClick={() => { setResultPlacementArmed(false); submit({ type: 'CONFIRM_FORGE' }); }}>
          <span aria-label={`Forge for ${forgeCost} Temper${forgeAffordable ? '' : ', unavailable'}`}>FORGE <CurrencyAmount currency="temper" value={forgeCost} accessible={false} /></span>
        </CurrencySpendButton></div>}</div>
      <Stack gap={5} mt="xs" className="dice-collection forge-collection"><Group justify="space-between"><Text size="xs" fw={850} tt="uppercase">Storage</Text><Text size="xs" c="dimmed">Select a die, then choose an ingredient slot.</Text></Group>
        {collectionNotice && <Text className="collection-move-notice" size="xs" c="orange" role="status">{collectionNotice}</Text>}
        <div className="collection-grid storage-grid" data-testid="forge-storage-grid">{slots('storage', inventory.storage)}</div>
        <div className="roster-collection-dock" data-testid="forge-roster-grid"><Group justify="space-between" className="collection-heading"><Text size="xs" fw={850} tt="uppercase">Roster</Text><Text size="xs" c="dimmed">Staged source slots are reserved.</Text></Group>
          <div className="collection-grid roster-grid">{slots('roster', inventory.roster)}</div></div></Stack>
    </Paper>}

    {stage === 'train' && <Paper p="xs" className="shop-section training-shop-section" data-testid="training-shop" data-tutorial="hand-training">
      <Group justify="space-between" className="section-heading"><div><Text fw={700} size="sm" tt="uppercase" lts=".08em">Train</Text><Text size="xs" c="dimmed">Training costs more as a hand rises above the rest of its section.</Text></div></Group>
      <TrainingScorecard handLevels={board.handLevels} unlockedHands={board.infernoRewards.unlockedHands}
        shop={shop} gold={board.gold} busy={actionBusy} onTrain={hand => submit({ type: 'TRAIN_HAND', hand })} />
    </Paper>}

    {stage === 'flames' && <Paper p="xs" className="shop-section fire-keeping-section" data-testid="fire-keeping-shop"><Group justify="space-between" className="section-heading"><div><Text fw={700} size="sm" tt="uppercase" lts=".08em">Flames</Text>
      <Text size="xs" c="dimmed">Feed Gold to your Flames to make them stronger. At 100 Gold, an Ember becomes a Bonfire.</Text></div><Badge color="orange" variant="light">{ownedFlames.length} / {FLAME_SLOT_COUNT} FLAMES</Badge></Group>
      <div className="fire-keeping-grid" data-testid="global-flame-slots">{ownedFlames.map(flame => {
        const definition = FLAMES[flame.type];
        const stoke = flameStokeLimits(board, flame.instanceId);
        const rightAmount = Math.min(5, stoke.remainingCapacity);
        return <Card key={`flame-${flame.instanceId}`} withBorder p="sm" className={`fire-keeping-card ${flame.stage}`} data-testid={`fire-keeping-flame-${flame.instanceId}`}>
          <Group justify="space-between" align="flex-start" wrap="nowrap"><Group gap={4} wrap="nowrap"><Text fw={850}>{definition.name}</Text>
            <Button className="fire-keeping-info" size="compact-xs" variant="subtle" disabled={busy}
              aria-label={`Info about ${definition.name}`}
              onClick={() => openFlameDetails({ flameInstanceId: flame.instanceId, kind: 'info' })}>INFO</Button></Group>
            <Badge color={flame.stage === 'bonfire' ? 'red' : 'orange'} variant="light">{flame.stage.toUpperCase()}</Badge></Group>
          <Text size="xs" c="dimmed" mt={4} data-testid={`flame-effect-${flame.instanceId}`}>{flameEffectText(flame.type, flame.investedGold, board)}</Text>
          <Group justify="space-between" mt="xs"><Text size="xs">Investment</Text><Text size="xs" fw={800}><CurrencyAmount currency="gold" value={flame.investedGold} /> / <CurrencyAmount currency="gold" value={100} /></Text></Group>
          <div className="fire-keeping-reward">{flame.stage === 'ember'
            && <Text size="xs" fw={850} c="orange">Complete this Bonfire: <CurrencyAmount currency="temper" value={10} sign="+" /></Text>}</div>
          <Progress value={flame.investedGold} color={flame.stage === 'bonfire' ? 'red' : 'orange'} size="sm" mt={4}
            aria-label={`${definition.name} investment: ${flame.investedGold} of 100 Gold`} />
          <div className="fire-keeping-stoke-slot">
            {flame.stage === 'bonfire' ? <Text className="bonfire-complete" fw={900} c="red">BONFIRE COMPLETE</Text>
              : <div className="fire-keeping-stoke" data-tutorial="stoke">
                <Text className="fire-keeping-stoke-label" size="xs" fw={900}>STOKE</Text>
                <div className="fire-keeping-stoke-buttons">
                  {[1, rightAmount].map((amount, index) => <Button key={index} color="orange" variant="light"
                    data-testid={index === 0 ? `stoke-flame-${flame.instanceId}-1` : `stoke-flame-${flame.instanceId}-right`}
                    disabled={actionBusy || board.gold < amount}
                    aria-label={`Stoke ${definition.name} for ${amount} Gold.`}
                    onClick={() => submit({ type: 'STOKE_FLAME', flameInstanceId: flame.instanceId, amount })}>
                    <CurrencyAmount currency="gold" value={amount} accessible={false} />
                  </Button>)}</div>
              </div>}
          </div>
        </Card>;
      })}</div>
    </Paper>}

    {nextChapter && departure === 'MEET THE INFERNO' && stage === availableShopStages(board).at(-1) &&
      <Text ta="center" size="xs" c="dimmed">Finish preparing here. Your next kingdom begins after the Inferno.</Text>}
    <RunActionPortal><RunActionLayout className="shop-action-dock"
      left={navigationHistory.length > 1 ? <Button size="sm" variant="default" disabled={busy} data-testid="shop-back"
        onClick={() => submit({ type: 'SHOP_BACK' })}>BACK</Button> : undefined}
      right={forwardStage && forwardLabel
      ? <Button size="sm" disabled={busy} data-testid="shop-stage-continue" onClick={() => submit({ type: 'SET_SHOP_STAGE', stage: forwardStage })}>{forwardLabel}</Button>
      : <Button size="sm" disabled={busy || shop.exitUnlocked === false || rosterCount === 0}
        aria-label={returnedFromBust ? `RETRY ROUND ${formatPlayerNumber(retryRound)}` : nextChapter ? departure : 'NEXT ROUND'}
        title={nextChapter && departure === 'MEET THE INFERNO' ? 'Finish preparing here. The next kingdom begins immediately after your meeting.' : undefined}
        data-testid="shop-progression-action"
        color={returnedFromBust ? 'red' : undefined} onClick={requestProgression}>
        {returnedFromBust ? `RETRY ROUND ${formatPlayerNumber(retryRound)}` : nextChapter ? departure : 'NEXT ROUND'} →</Button>} /></RunActionPortal>

    <Modal opened={bossDetailsOpen && !!upcomingBoss} onClose={() => setBossDetailsOpen(false)} centered
      title={upcoming ? `${upcoming.tier} · ${upcoming.name}` : 'ENCOUNTER DETAILS'}
      data-testid="shop-encounter-modal">
      {upcomingBoss && <Stack gap="sm">
        <Text size="xs" fw={900} tt="uppercase" c="dimmed">Incoming · {chapterLabel(preparationRound)}</Text>
        <Text>{upcoming && <EncounterRule encounter={upcoming}/>}</Text>
        {upcoming && <Text size="sm">{upcoming.kingdom && (board.rulesRevision ?? 1) >= 19 ? "End Zone" : "Goal"} · {formatExactScore(targetForRound(preparationRound, upcomingBoss,
          r => board.bossSchedule[r], startingTargetForScenario(board.scenario), board.rulesRevision))}</Text>}
        <Text size="sm" fw={850} c="orange"><EncounterBonus treasuryPaid={upcoming?.treasuryPaid} treasury={!!upcoming?.treasury} miniBoss={!!upcoming?.mini} /></Text>
        <Button variant="default" onClick={() => setBossDetailsOpen(false)}>CLOSE</Button>
      </Stack>}
    </Modal>

    <Modal opened={forgeDetailsOpen && !!forgePreview} onClose={() => setForgeDetailsOpen(false)} title="FORGE RESULT DETAILS" centered size="lg"
      scrollAreaComponent={ScrollArea.Autosize}>
      {forgePreview && <Stack gap="sm">
        <Group justify="space-between" align="flex-start" wrap="wrap" gap="xs"><Stack gap={2}>
          <Text size="xs" fw={900}>RESULT EFFECTS</Text>
          <Text size="sm"><DieEffectsLabel effects={forgePreview.effects} /></Text>
          <CursedEffectsSummary die={forgePreview.result} />
        </Stack>{isCollectibleCursed(forgePreview.result) && <Stack gap={2} align="flex-end"><CursedRosterLock die={forgePreview.result} />
          <Text size="xs" fw={850} c="violet">Remains in Roster</Text></Stack>}</Group>
        <DieRankPool die={forgePreview.result} />
        <DieValuationBreakdown revision={board.rulesRevision ?? 1} die={forgePreview.result} />
        {forgePreview.combinedHollowLevel > 0 && <Paper withBorder p="xs" className="hollow-forge-discount" data-testid="hollow-forge-discount">
          <Group justify="space-between"><Text size="xs">Original cost</Text><Text size="xs" td="line-through"><CurrencyAmount currency="temper" value={forgePreview.normalCost} /></Text></Group>
          <Group justify="space-between"><Text size="xs" fw={850}>Hollow {forgePreview.combinedHollowLevel} · {hollowDiscountLabel(forgePreview.combinedHollowLevel)} discount</Text>
            <Text size="xs" c="orange">{hammerActive ? "Minimum 1 Temper before Hammer" : "Minimum 1 Temper"}</Text></Group>
          <Group justify="space-between"><Text size="sm" fw={900}>Final cost</Text><Text size="sm" fw={950}><CurrencyAmount currency="temper" value={forgeCost} /></Text></Group>
        </Paper>}
        {hammerActive && <Text size="xs">Andre's Hammer covers this Forge.</Text>}
        {!forgeAffordable && <Text size="xs" c="red" role="status">You need <CurrencyAmount currency="temper" value={forgeCost - BigInt(board.temper)} /> more to Forge.</Text>}
        <Button variant="default" onClick={() => setForgeDetailsOpen(false)}>CLOSE</Button>
      </Stack>}
    </Modal>

    <Modal opened={saleSlot !== null} onClose={() => setSaleSlot(null)} scrollAreaComponent={ScrollArea.Autosize}
      title={saleDie && quoteDieDisposal(saleDie, board.gold, board.rulesRevision ?? 1).actionLabel === 'SELL' ? 'SELL DIE?' : 'REMOVE DIE?'} centered>
      {saleSlot && saleDie && (() => {
        const quote = quoteDieDisposal(saleDie, board.gold, board.rulesRevision ?? 1);
        const finalRosterDie = saleSlot.area === 'roster' && rosterCount <= 1;
        const unavailable = actionBusy || finalRosterDie || !quote.affordable;
        return <Stack>
          <Group justify="space-between"><Text fw={850}>{saleDie.effects.length ? <DieEffectsLabel effects={saleDie.effects} /> : 'Normal'}</Text>
            <CursedRosterLock die={saleDie} /></Group>
          <DieValuationBreakdown revision={board.rulesRevision ?? 1} die={saleDie} />
          {quest?.cartel && quest.terms.requirements.some(r=>{
            const t=r.id as keyof ReturnType<typeof contrabandLevels>;
            return contrabandLevels(saleDie)[t]>0 && collectionContraband(inventory).collection[t]-contrabandLevels(saleDie)[t]<r.required;
          }) && <Text c="red" role="alert">Selling leaves Special Delivery short. Missing goods may bring the Enforcer.</Text>}
          {saleFailsDelivery(inventory, saleDie.id, quest) && <Text c="red" fw={700} role="alert">
            Selling this Die will cause you to fail THE CARAVAN’s Quest. You will forfeit the Item reward.
            Remaining Cargo can still be returned for partial payment.
          </Text>}
          {quote.kind === 'sell' && <Text size="sm">You will receive <CurrencyAmount currency="gold" value={quote.proceeds} />.</Text>}
          {quote.kind === 'remove-free' && <Text size="sm">This die can be permanently removed for free.</Text>}
          {quote.kind === 'remove-paid' && <Paper withBorder p="sm" className="paid-removal-confirmation" data-testid="paid-removal-confirmation">
            <Text size="sm">Removing this die costs <CurrencyAmount currency="gold" value={quote.cost} />.</Text>
            <Group justify="space-between"><Text size="xs">Available Gold</Text><Text size="xs" fw={850}><CurrencyAmount currency="gold" value={board.gold} /></Text></Group>
            <Group justify="space-between"><Text size="xs">Gold after removal</Text><Text size="xs" fw={850}><CurrencyAmount currency="gold" value={Math.max(0, board.gold - quote.cost)} /></Text></Group>
            {!quote.affordable && <Text size="sm" c="red" role="status">You need {quote.shortage} more Gold to remove this die.</Text>}
          </Paper>}
          {quote.actionLabel === 'REMOVE' && <Text size="sm" fw={700} c="red">The die and all of its Effects will be permanently lost.</Text>}
          {finalRosterDie && <Text size="sm" c="red" role="status">The final equipped die cannot be removed.</Text>}
          <Group justify="flex-end"><Button variant="default" onClick={() => setSaleSlot(null)}>CANCEL</Button>
            <CurrencySpendButton targetId={currencySpendTarget.disposeDie} color={quote.kind === 'sell' ? 'yellow' : 'red'}
              data-testid="confirm-die-disposal" disabled={unavailable}
              aria-label={`${quote.actionLabel}${quote.kind === 'sell' ? ` for ${quote.proceeds} Gold` : quote.kind === 'remove-paid' ? ` for ${quote.cost} Gold` : ''}${unavailable ? ', unavailable' : ''}`}
              onClick={() => {
                if (quote.kind === 'remove-paid') revealCurrencySpendTarget(currencySpendTarget.disposeDie);
                submit({ type: 'SELL_DIE', slot: saleSlot, expectedDieId: saleDie.id });
                if (quote.kind !== 'remove-paid') setSaleSlot(null);
                setSelectedSlot(null);
              }}><DisposalLabel quote={quote} /></CurrencySpendButton></Group>
        </Stack>;
      })()}
    </Modal>

    <Modal opened={detailDie !== null} onClose={() => setDetailDie(null)} title="DIE DETAILS" centered size="lg"
      closeButtonProps={{ 'aria-label': 'Close die details' }} classNames={{ body: 'shop-die-details-body' }}>{detailDie && <Stack>
      <Group justify="space-between" align="center" wrap="nowrap" className="shop-die-details-identity">
        <CollectibleDieVisual die={detailDie} animated={animatedDice} preview variant="detail"
          presentationId={`shop-detail-${detailDie.id}`} />
        <Text fw={900} size="lg">{detailDie.effects.length ? <DieEffectsLabel effects={detailDie.effects} /> : 'Normal'}</Text>
        <Stack className="shop-die-valuation" gap={4} align="flex-end"><Text size="sm" c="dimmed">Current {dieSellBreakdown(detailDie, board.rulesRevision ?? 1).total > 0 ? 'sell' : 'removal'} value: <CurrencyAmount currency="gold" value={dieSellBreakdown(detailDie, board.rulesRevision ?? 1).total} /></Text>
          <CursedRosterLock die={detailDie} />
          {!!detailDie.effects.length && <Text size="sm" c="dimmed">Rating {formatForgeValue(dieForgeRating(detailDie))}</Text>}</Stack></Group><EffectDetails die={detailDie} inventory={inventory} />
      <DieRankPool die={detailDie} fetchTarget={board.fetchTarget} />
      <DieValuationBreakdown revision={board.rulesRevision ?? 1} die={detailDie} />
      {!detailDie.effects.length && <Text c="dimmed">Normal dice have no special effects.</Text>}<Button variant="default" onClick={() => setDetailDie(null)}>CLOSE</Button></Stack>}</Modal>

    <Modal opened={startWarning} onClose={() => setStartWarning(false)} title={`ONLY ${rosterCount} OF 5 DICE EQUIPPED`} centered><Text>Some hands may be impossible to Play with this Roster.</Text>
      <Group justify="flex-end" mt="lg"><Button variant="default" onClick={() => setStartWarning(false)}>GO BACK</Button><Button disabled={rosterCount === 0} onClick={() => { setStartWarning(false); submit(progressionAction); }}>START ROUND</Button></Group></Modal>
  </Stack>;
}
