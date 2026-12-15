import { Badge, Button, Group, Modal, Paper, SimpleGrid, Stack, Text, Title } from '@mantine/core';
import { specialOfferName, specialOfferRarity } from '../game/specialOffers';
import { diceRarityClassName, diceRarityLabel } from '../game/rarity';
import { RarityBadge } from './RarityBadge';
import type { Action, Board } from '../game/types';
import { RunActionPortal } from './RunActionRow';
import { RewardSkipConfirmation } from './RewardSkipConfirmation';
import { useEffect, useRef, useState } from 'react';
import { RichDescription } from './RichDescription';
import { specialOfferCopy } from '../game/effectDescriptions';
import { HANDS } from '../game/hands';
import { useCurrencyPlaybackActive } from './CurrencyTransfers';
import { ITEMS, itemUseWindow, itemAcquisitionPossible } from '../game/items';
import { ItemDescription } from './ItemDescription';
import { ItemIcon } from './ItemIcon';

export function SpecialOfferScreen({ board, busy, submit }: {
  board: Board;
  busy: boolean;
  submit: (action: Action) => void;
}) {
  const selection = board.specialOffer!;
  const currencyPlaybackActive = useCurrencyPlaybackActive();
  const resumedLegacyClaim = useRef(false);
  const [replacementItemId, setReplacementItemId] = useState<number | null>(null);
  const pendingItemOffer = selection.offers.find(offer => offer.id === selection.pendingItemOfferId
    && offer.type === 'item');
  useEffect(() => { setReplacementItemId(null); }, [selection.pendingItemOfferId]);
  useEffect(() => {
    if (!busy && !currencyPlaybackActive && selection.acquired && !resumedLegacyClaim.current) {
      resumedLegacyClaim.current = true;
      submit({ type: 'CONTINUE_SPECIAL_OFFER' });
    }
  }, [busy, currencyPlaybackActive, selection.acquired, submit]);
  const canTake = itemAcquisitionPossible(board);
  return <Stack gap="md" className="special-offer-screen">
    <Modal opened={!!pendingItemOffer} onClose={() => submit({ type: 'CANCEL_ITEM_REPLACEMENT' })}
      title="Replace a held item" centered size="lg" data-testid="item-replacement-modal">
      {pendingItemOffer?.type === 'item' && <Stack gap="md">
        <Paper withBorder p="md" className={diceRarityClassName(specialOfferRarity(pendingItemOffer))}>
          <Text size="xs" fw={850} tt="uppercase" c="teal">New item</Text>
          <Title order={3}><ItemIcon type={pendingItemOffer.itemType} size={23} className="item-offer-inline-icon" /> {specialOfferName(pendingItemOffer)}</Title>
          <RarityBadge rarity={specialOfferRarity(pendingItemOffer)} compact />
          <Text size="sm">Use during {itemUseWindow(pendingItemOffer.itemType)}</Text>
          <ItemDescription type={pendingItemOffer.itemType} board={board} />
        </Paper>
        <Text fw={700}>Choose one held item to permanently replace. Active items cannot be replaced, and no compensation is awarded.</Text>
        <SimpleGrid cols={{ base: 1, sm: 3 }} spacing="sm">
          {board.itemInventory.slots.map((item, index) => item && <Paper key={item.id} withBorder p="sm"
            className={`${diceRarityClassName(ITEMS[item.type].rarity)} ${replacementItemId === item.id ? 'selected' : ''}`}>
            <Stack gap="xs"><Text fw={800}><ItemIcon type={item.type} size={18} className="item-offer-inline-icon" /> {index + 1}. {ITEMS[item.type].name}</Text>
              <Text size="xs" c="dimmed">{item.state === 'active' ? 'ACTIVE · protected from replacement' : 'Held · will be permanently lost'}</Text>
              <Button size="xs" variant={replacementItemId === item.id ? 'filled' : 'light'}
                disabled={busy || item.state === 'active'} onClick={() => setReplacementItemId(item.id)}>
                {item.state === 'active' ? 'ACTIVE' : replacementItemId === item.id ? 'SELECTED' : 'SELECT TO REPLACE'}
              </Button></Stack>
          </Paper>)}</SimpleGrid>
        <Group justify="space-between"><Button variant="default" disabled={busy}
          onClick={() => submit({ type: 'CANCEL_ITEM_REPLACEMENT' })}>CANCEL</Button>
          <Button color="red" disabled={busy || replacementItemId === null}
            onClick={() => replacementItemId !== null && submit({ type: 'CONFIRM_ITEM_REPLACEMENT',
              offerId: pendingItemOffer.id, replacedItemId: replacementItemId })}>CONFIRM REPLACEMENT</Button></Group>
      </Stack>}
    </Modal>
    <Paper p="lg" className="special-offer-heading">
      <Group justify="space-between" align="flex-start">
        <div><Text size="xs" fw={850} tt="uppercase" lts=".14em" c="teal">Mini-Boss Reward</Text>
          <Title order={2}>SPECIAL OFFER</Title></div>
        <Badge color="teal" variant="light">CHOOSE 1</Badge>
      </Group>
    </Paper>
    {!canTake && selection.offers.some(offer => offer.type === 'item') && <Text>Every inventory slot holds an active Item. Skip to continue.</Text>}
    <SimpleGrid cols={{ base: 1, sm: Math.max(1, Math.min(3, selection.offers.length)) }} spacing="md" data-tutorial="special-offers">
      {selection.offers.map(offer => {
        const chosen = selection.chosen?.id === offer.id;
        const rarity = specialOfferRarity(offer);
        return <Paper key={offer.id} withBorder p="lg" className={`special-offer-card ${diceRarityClassName(rarity)} ${chosen ? 'selected' : ''}`}
          aria-label={`${specialOfferName(offer)}, ${diceRarityLabel(rarity)} Special Offer`}>
          <Stack gap="sm" h="100%">
            <Title order={3}>{offer.type === 'item' && <><ItemIcon type={offer.itemType} size={23} className="item-offer-inline-icon" /> </>}{specialOfferName(offer)}</Title>
            <RarityBadge rarity={rarity} compact />
            {offer.type === 'item' && <Text size="sm">Use during {itemUseWindow(offer.itemType)}</Text>}
            <div style={{ flex: 1 }}>{offer.type === 'item' ? <ItemDescription type={offer.itemType} board={board} />
              : <RichDescription copy={specialOfferCopy(offer,
                offer.type === 'focus' && offer.hand ? HANDS[offer.hand].name : undefined, board.rulesRevision ?? 1)} />}</div>
            <Button color="teal" disabled={busy || selection.acquired || (offer.type === 'item' && !canTake)} onClick={() => submit({ type: 'CHOOSE_SPECIAL_OFFER', offerId: offer.id })}>
              {chosen ? 'CHOSEN' : offer.type === 'item' ? 'TAKE' : 'CHOOSE'}
            </Button>
          </Stack>
        </Paper>;
      })}
    </SimpleGrid>
    {!selection.acquired && <RunActionPortal><div className="run-action-primary">
      <RewardSkipConfirmation disabled={busy} onConfirm={() => submit({ type: 'SKIP_SPECIAL_OFFER' })} />
    </div></RunActionPortal>}
  </Stack>;
}
