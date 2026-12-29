import {RunActionPortal} from '../RunActionRow';
import { EncounterIntro } from '../characters/EncounterIntro';
import { merchantGreeting } from '../../game/encounterDialogue';
import { MerchantEyes } from './MerchantEyes';
import { useCurrencyPlaybackActive } from '../CurrencyTransfers';
import { Badge, Button, Group, Modal, Stack, Text } from '@mantine/core';
import { useEffect, useRef, useState } from 'react';
import { ItemDescription } from '../../components/ItemDescription';
import { ItemIcon } from '../../components/ItemIcon';
import { CurrencyAmount } from '../../components/CurrencyAmount';
import { RarityBadge } from '../../components/RarityBadge';
import { ItemSaleReview } from '../../components/ItemSaleReview';
import { ITEMS, itemUseInstruction, itemSellValue } from '../../game/items';
import type { ItemType } from '../../game/types';
import {
  merchantError,
  merchantPrice,
  merchantRefreshPrice,
  regularPricesFor,
  type MerchantOffer as Offer,
  type MerchantDecision,
} from '../../game/merchant';
import { hunterSaleWarning } from '../../game/hunter';
import type { Action, GameState } from '../../game/types';
import './merchant.css';
export function MerchantIntro({state,done,instant,accelerated}:{instant?:boolean;accelerated?:boolean;state:GameState;done:()=>void}) {
  const greeting = merchantGreeting(state);
  return <EncounterIntro instant={instant} accelerated={accelerated} accent="#edd08e" name="The Merchant" artwork={<MerchantEyes pose="entrance"/>}
    line={state.merchant!.benefits ? greeting[1] : greeting[0]} done={done}/>;
}

const gold = (value: number) => <CurrencyAmount currency="gold" value={value} />;

type Dialog =
  | { kind: 'inventory' }
  | { kind: 'details'; type: ItemType }
  | { kind: 'replace'; offer: Offer; outgoing?: number }
  | { kind: 'sell'; id: number };
export function MerchantScreen({
  state,
  busy,
  submit,
  campaign = false,
}: {
  state: GameState;
  busy: boolean;
  submit: (action: Action) => void;
  campaign?: boolean;
}) {
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => { heading.current?.focus(); }, []);
  const visit = state.merchant!;
  const slots = state.itemInventory.slots;
  const refreshPrice = merchantRefreshPrice(visit);
  const proceeds = (item: { type: ItemType }) => itemSellValue(ITEMS[item.type]);
  const price = (offer: Offer) => merchantPrice(offer, state.rulesRevision);
  const regularPrice = (offer: Offer) => regularPricesFor(state.rulesRevision)[ITEMS[offer.type].rarity];
  function blocked(offer: Offer) {
    if (busy || offer.sold) return 'Unavailable';
    const full = !slots.includes(null),
      held = slots.filter((item) => item?.state === 'held');
    if (full && !held.length) return 'Every slot holds an active Item.';
    return state.gold + (full ? Math.max(0, ...held.map((item) => proceeds(item!))) : 0) < price(offer)
      ? 'Insufficient Gold'
      : '';
  }
  const [dialog, setDialog] = useState<Dialog | null>(null);
  const transferring = useCurrencyPlaybackActive();
  function commit(
    action:
      | { type: 'buy'; offerId: number; outgoing?: number }
      | { type: 'refresh'; generation: number }
      | { type: 'leave' }
      | { type: 'sell'; id: number },
  ) {
    if (busy) return;
    if (action.type === 'sell') {
      const held = slots.find((copy) => copy?.id === action.id);
      if (!held || held.state !== 'held') return;
      submit({ type: 'SELL_ITEM', itemId: action.id, expectedActionId: state.nextActionId });
    } else {
      const decision: MerchantDecision =
        action.type === 'buy'
          ? { kind: 'buy', offerId: action.offerId, outgoing: action.outgoing }
          : { kind: action.type };
      if (merchantError(state, decision)) return;
      submit({
        type: 'MERCHANT',
        decision,
        chapter: visit.chapter,
        generation: visit.generation,
        expectedActionId: state.nextActionId,
      });
    }
    setDialog(action.type === 'sell' ? { kind: 'inventory' } : null);
  }
  function buy(offer: Offer) {
    if (blocked(offer)) return;
    if (slots.includes(null)) commit({ type: 'buy', offerId: offer.id });
    else setDialog({ kind: 'replace', offer });
  }
  const outgoing = dialog?.kind === 'replace' ? slots.find((c) => c?.id === dialog.outgoing) : undefined;
  const selling = dialog?.kind === 'sell' ? slots.find((c) => c?.id === dialog.id) : undefined;
  const detailOffer =
    dialog?.kind === 'details' ? visit.offers.find((o) => o.type === dialog.type) : undefined;
  const detail = dialog?.kind === 'details' ? ITEMS[dialog.type] : null;
  const title = detail
    ? detail.name
    : dialog?.kind === 'replace'
      ? 'Make room for ' + ITEMS[dialog.offer.type].name
      : selling
        ? 'Sell ' + ITEMS[selling.type].name
        : 'Item inventory';
  return (
    <section className="merchant-page live-merchant">
      <section className="merchant-encounter" aria-label="Merchant encounter">
        <>
          <h1 tabIndex={-1} ref={heading}>THE MERCHANT</h1>
          {!campaign && <div className="merchant-wallet">
            <strong data-testid="merchant-gold">{gold(state.gold)}</strong>
            <Button variant="subtle" onClick={() => setDialog({ kind: 'inventory' })}>Inventory · {slots.filter(Boolean).length}/{slots.length}</Button>
          </div>}
          <div className="merchant-shelf">
            {visit.offers.map((offer) => {
              const def = ITEMS[offer.type],
                reason = blocked(offer);
              return (
                <article
                  key={offer.id}
                  className={'merch-card ' + def.rarity}
                  data-sold={offer.sold}
                  data-special={offer.discount}
                  aria-label={def.name}
                >
                  <div className="merch-art">
                    <ItemIcon type={offer.type} size={42} />
                  </div>
                  <div className="merch-title">
                    <RarityBadge rarity={def.rarity} compact />
                    <h2>{def.name}</h2>
                    {offer.discount && <strong className="merch-special">Merchant’s Special</strong>}
                  </div>
                  <div className="merch-body">
                    <ItemDescription board={state} mode="short" type={offer.type} />
                  </div>
                  <button
                    className="merch-info"
                    aria-label={'Inspect ' + def.name}
                    onClick={() => setDialog({ kind: 'details', type: offer.type })}
                  >
                    Details
                  </button>
                  <Button
                    className="merch-buy"
                    color="yellow"
                    disabled={!!reason}
                    title={reason || undefined}
                    aria-label={
                      offer.sold ? def.name + ' sold' : 'Buy ' + def.name + ' for ' + price(offer) + ' Gold'
                    }
                    onClick={() => buy(offer)}
                  >
                    {offer.sold ? (
                      'SOLD'
                    ) : (
                      <>
                        Buy · {price(offer) < regularPrice(offer) && <del>{regularPrice(offer)}G</del>} {gold(price(offer))}
                      </>
                    )}
                  </Button>
                </article>
              );
            })}
          </div>
          {slots.every((c) => c?.active) ? (
            <p className="visit-status">Every slot holds an active Item. You can continue to Camp.</p>
          ) : (
            visit.offers.filter((o) => !o.sold).length > 0 &&
            visit.offers.filter((o) => !o.sold).every((o) => blocked(o)) && (
              <p className="visit-status">Not enough Gold for the remaining stock.</p>
            )
          )}
          {visit.offers.some((o) => o.discount && !o.sold) && (
            <small>Refreshing replaces the Merchant’s Special.</small>
          )}
          <RunActionPortal><div className="merchant-checkout">
            <Button
              variant="light"
              color="yellow"
              disabled={busy || state.gold < refreshPrice}
              onClick={() => commit({ type: 'refresh', generation: visit.generation })}
            >
              Refresh · {refreshPrice ? gold(refreshPrice) : 'Free'}
            </Button>
            <Button variant="default" disabled={busy || transferring} onClick={() => commit({ type: 'leave' })}>
              {state.shop?.road?'RESUME JOURNEY →':'CONTINUE TO CAMP →'}
            </Button>
          </div></RunActionPortal>
        </>
      </section>
      <Modal
        className="merchant-dialog"
        opened={!!dialog}
        onClose={() => setDialog(null)}
        title={title}
        centered
        size="sm"
      >
        {detail && (
          <Stack>
            <ItemIcon type={detail.type} size={44} />
            <RarityBadge rarity={detail.rarity} />
            <ItemDescription board={state} mode="full" type={detail.type} />
            <Text size="sm">
              {itemUseInstruction(detail.type,state.rulesRevision??1)} · {detailOffer && gold(price(detailOffer))}
            </Text>
          </Stack>
        )}
        {dialog?.kind === 'inventory' && (
          <Stack>
            {slots.map((c, i) =>
              c ? (
                <div className="merchant-slot" key={c.id}>
                  <ItemIcon type={c.type} />
                  <div>
                    <strong>{ITEMS[c.type].name}</strong>
                    <ItemDescription board={state} type={c.type} />

                  </div>
                  {c.active ? (
                    <Badge>Active</Badge>
                  ) : (
                    <Button
                      size="compact-sm"
                      variant="light"
                      onClick={() => setDialog({ kind: 'sell', id: c.id })}
                    >
                      Sell · {gold(proceeds(c))}
                    </Button>
                  )}
                </div>
              ) : (
                <Text c="dimmed" key={'empty' + i}>
                  Empty slot
                </Text>
              ),
            )}
          </Stack>
        )}
        {selling && (
          <ItemSaleReview state={state} item={selling}>
            <Group>
              <Button variant="default" onClick={() => setDialog({ kind: 'inventory' })}>
                Cancel
              </Button>
              <Button
                className="merchant-confirm"
                color="yellow"
                disabled={busy}
                onClick={() => commit({ type: 'sell', id: selling.id })}
              >
                Sell for {gold(proceeds(selling))}
              </Button>
            </Group>
          </ItemSaleReview>
        )}
        {dialog?.kind === 'replace' && (
          <Stack>
            <Text>Purchase price · {gold(price(dialog.offer))}</Text>
            {slots.map(
              (c) =>
                c && (
                  <Button
                    key={c.id}
                    disabled={c.state === 'active'}
                    aria-pressed={c.id === outgoing?.id}
                    color="yellow"
                    variant={c.id === outgoing?.id ? 'filled' : 'light'}
                    onClick={() => setDialog({ ...dialog, outgoing: c.id })}
                  >
                    {ITEMS[c.type].name} · {c.active ? 'Active' : '+' + proceeds(c) + 'G'}
                  </Button>
                ),
            )}
            {outgoing?.type === 'pelt' && <Text>{hunterSaleWarning(state)}</Text>}
            {outgoing && (
              <Text aria-live="polite">
                Sell {ITEMS[outgoing.type].name} · +{proceeds(outgoing)}G<br />
                {price(dialog.offer) >= proceeds(outgoing) ? 'Net cost' : 'Net credit'} ·{' '}
                {gold(Math.abs(price(dialog.offer) - proceeds(outgoing)))}
                <br />
                Balance after purchase · {gold(state.gold + proceeds(outgoing) - price(dialog.offer))}
              </Text>
            )}
            <Group grow>
              <Button variant="default" onClick={() => setDialog(null)}>
                Cancel
              </Button>
              <Button
                className="merchant-confirm"
                color="yellow"
                disabled={busy || !outgoing || state.gold + proceeds(outgoing) < price(dialog.offer)}
                onClick={() =>
                  commit({ type: 'buy', offerId: dialog.offer.id, outgoing: outgoing?.id })
                }
              >
                Sell &amp; Buy
              </Button>
            </Group>
          </Stack>
        )}
      </Modal>
    </section>
  );
}
