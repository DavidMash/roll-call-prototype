import { currentQuest } from '../game/quests';
import { collectorReply } from '../game/collector';
import { IconCheck } from '@tabler/icons-react';
import { Badge, Button, Group, Modal, Paper, SimpleGrid, Stack, Text, Title } from '@mantine/core';
import { specialOfferName, specialOfferRarity } from '../game/specialOffers';
import { diceRarityClassName, diceRarityLabel } from '../game/rarity';
import { RarityBadge } from './RarityBadge';
import type { Action, Board, GameState } from '../game/types';
import { RunActionPortal } from './RunActionRow';
import { RewardSkipConfirmation } from './RewardSkipConfirmation';
import { useEffect, useRef, useState } from 'react';
import { RichDescription } from './RichDescription';
import { specialOfferCopy } from '../game/effectDescriptions';
import { HANDS } from '../game/hands';
import { useCurrencyPlaybackActive } from './CurrencyTransfers';
import { ITEMS, fullActiveInventoryReason, itemAcquisitionPossible, itemSellValue, itemSellingEnabled } from '../game/items';
import { itemRewardScope, remainingItemSelections, rewardSelectionInstruction } from '../game/itemRewards';
import { ItemDescription } from './ItemDescription';
import { CurrencyAmount } from './CurrencyAmount';
import { ItemSaleOptions } from './ItemSaleOptions';
import { ItemSaleReview } from './ItemSaleReview';
import { ItemIcon } from './ItemIcon';

export function ItemRewardScreen({ board, state, busy, submit }: {
  state?: GameState;
  board: Board;
  busy: boolean;
  submit: (action: Action) => void;
}) {
  const selection = board.specialOffer!;
  const q = state && currentQuest(state);
  const receipt = q?.stage === 'rewards' && q.settlement?.id === selection.reward?.settlementId ? q.settlement : undefined;
  const reward = selection.reward;
  const scope = reward ? { scope: itemRewardScope(selection) } : {};
  const partial = !!reward?.claimedOfferIds.length;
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
  const selling = itemSellingEnabled(board);
  const outgoing = board.itemInventory.slots.find(item => item?.id === replacementItemId);
  const salePrice = outgoing ? itemSellValue(ITEMS[outgoing.type]) : null;
  const incomingName = pendingItemOffer?.type === 'item' ? ITEMS[pendingItemOffer.itemType].name : '';
  const canTake = itemAcquisitionPossible(board);
  return <Stack gap="md" className="special-offer-screen">
    {receipt && q && ((state.rulesRevision ?? 1) >= 29 && q.arrival ? <section className="quest-receipt" role="status">
      <strong>{q.delivery?'Cargo Delivery':q.cartel?'Special Delivery':q.lesson?'A Helping Hand':q.hunt?'Hunt':q.collection?'Collection':'Quest'} complete</strong>
      <span>{q.lesson?'The Wanderer will join you in the Final Trial.':'+'+receipt.gold+' Gold'}{q.curse?' · Curse retained':''}</span>
      <span>Choose 1 Item</span>
    </section> : <section className="quest-receipt" role="status">
      <strong>{q.delivery ? 'Delivery complete' : 'Quest complete'}</strong>
      <span>{q.delivery ? q.delivery.quote!.physicalDice + (q.delivery.quote!.physicalDice === 1 ? ' Cargo Die delivered · ' : ' Cargo Dice delivered · ') : ''}+{receipt.gold} Gold</span>
      <q>{q.delivery?.quote?.dice.some(die => die.cursed) ? 'Even the Cursed crate made it. Thank you.' : q.delivery ? 'All accounted for. You have our thanks.' : q.collection ? collectorReply(q,'complete')
        : q.hunt ? q.terms.settlementDialogue?.[0] ?? 'A fine hunt.' : q.cartel ? 'Pleasure doing business.' : 'We did it!'}</q>
    </section>)}
    <Modal opened={!!pendingItemOffer} onClose={() => submit({ type: 'CANCEL_ITEM_REPLACEMENT', ...scope })}
      title={selling ? `Make room for ${incomingName}` : 'Replace a held item'} centered size="lg" data-testid="item-replacement-modal">
      {pendingItemOffer?.type === 'item' && <Stack gap="md">
        <Paper withBorder p="md" className={diceRarityClassName(specialOfferRarity(pendingItemOffer))}>
          <Text size="xs" fw={850} tt="uppercase" c="teal">New item</Text>
          <Title order={3}><ItemIcon type={pendingItemOffer.itemType} size={23} className="item-offer-inline-icon" /> {specialOfferName(pendingItemOffer)}</Title>
          <RarityBadge rarity={specialOfferRarity(pendingItemOffer)} compact />
          <ItemDescription type={pendingItemOffer.itemType} board={board} />
        </Paper>
        <Text fw={700}>{selling ? `Sell one held Item to make room for ${incomingName}.` : 'Permanently replace a held Item for no payment. Active Items cannot be replaced.'}</Text>
        <ItemSaleOptions {...{board,selling,busy,replacementItemId,setReplacementItemId}}/>
        <Stack gap="xs" className={selling ? 'item-sale-confirmation' : undefined}>
          {selling && outgoing && <ItemSaleReview item={outgoing} state={state} />}
          <Group justify="space-between">
            <Button variant="default" disabled={busy}
              onClick={() => submit({ type: 'CANCEL_ITEM_REPLACEMENT', ...scope })}>CANCEL</Button>
            <Button color="red" aria-label={selling && salePrice !== null ? `Sell for ${salePrice} Gold & Take` : undefined}
              disabled={busy || !outgoing} onClick={() => outgoing && submit({ type: 'CONFIRM_ITEM_REPLACEMENT',
                offerId: pendingItemOffer.id, replacedItemId: outgoing.id, ...scope })}>
              {!selling ? 'CONFIRM REPLACEMENT' : salePrice === null ? 'Sell & Take' :
                <span className="button-currency-label">Sell for <CurrencyAmount currency="gold" value={salePrice} /> &amp; Take</span>}
            </Button>
          </Group>
        </Stack>
      </Stack>}
    </Modal>
    {!(receipt && (state?.rulesRevision ?? 1) >= 29 && q?.arrival) && <Paper p="lg" className="special-offer-heading">
      <Group justify="space-between" align="flex-start">
        <div>{(!reward || reward.source === 'specialOffer') && <Text size="xs" fw={850} tt="uppercase" lts=".14em" c="teal">Mini-Boss Reward</Text>}
          <Title order={2}>{reward?.heading ?? 'SPECIAL OFFER'}</Title></div>
        <Badge color="teal" variant="light" aria-live="polite">{reward || selection.offers.every(offer => offer.type === 'item')
          ? receipt && !partial ? `Choose ${remainingItemSelections(selection)} of ${selection.offers.length} Items`
            : rewardSelectionInstruction(selection) : 'Choose 1'}</Badge>
      </Group>
    </Paper>}
    {!canTake && selection.offers.some(offer => offer.type === 'item') && <Text>{fullActiveInventoryReason(board)}</Text>}
    <SimpleGrid cols={{ base: 1, sm: Math.max(1, Math.min(3, selection.offers.length)) }} spacing="md" data-tutorial="special-offers">
      {selection.offers.map(offer => {
        const chosen = reward?.claimedOfferIds.includes(offer.id) || selection.chosen?.id === offer.id;
        const rarity = specialOfferRarity(offer);
        return <Paper key={offer.id} withBorder p="lg" className={`special-offer-card ${diceRarityClassName(rarity)} ${chosen ? 'selected reward-taken' : ''}`}
          aria-label={`${specialOfferName(offer)}, ${diceRarityLabel(rarity)} ${reward?.heading ?? 'Special Offer'}`}>
          <Stack gap="sm" h="100%">
            <Title order={3}>{offer.type === 'item' && <><ItemIcon type={offer.itemType} size={23} className="item-offer-inline-icon" /> </>}{specialOfferName(offer)}</Title>
            <RarityBadge rarity={rarity} compact />
            <div style={{ flex: 1 }}>{offer.type === 'item' ? <ItemDescription type={offer.itemType} board={board} />
              : <RichDescription copy={specialOfferCopy(offer,
                offer.type === 'focus' && offer.hand ? HANDS[offer.hand].name : undefined, board.rulesRevision ?? 1)} />}</div>
            <Button color="teal" leftSection={chosen && offer.type === 'item' ? <IconCheck aria-hidden size={16} /> : undefined}
              disabled={busy || chosen || selection.acquired || (offer.type === 'item' && !canTake)} onClick={() => submit({ type: 'CHOOSE_SPECIAL_OFFER', offerId: offer.id, ...scope })}>
              {offer.type === 'item' ? (chosen ? 'TAKEN' : 'TAKE') : (chosen ? 'CHOSEN' : 'CHOOSE')}
            </Button>
          </Stack>
        </Paper>;
      })}
    </SimpleGrid>
    {!selection.acquired && <RunActionPortal><div className="run-action-primary">
      <RewardSkipConfirmation key={reward ? `${selection.screenOrdinal}-${reward.step}` : undefined} partial={partial} disabled={busy || !!pendingItemOffer} onConfirm={() => submit({ type: 'SKIP_SPECIAL_OFFER', ...scope })} />
    </div></RunActionPortal>}
  </Stack>;
}
