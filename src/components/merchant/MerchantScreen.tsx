import { Badge, Button, Group, Modal, Stack, Text } from '@mantine/core';
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { ItemDescription } from '../../components/ItemDescription';
import { ItemIcon } from '../../components/ItemIcon';
import { CurrencyAmount } from '../../components/CurrencyAmount';
import { RarityBadge } from '../../components/RarityBadge';
import { ItemSaleReview } from '../../components/ItemSaleReview';
import { ITEMS, itemUseInstruction, itemSellValue } from '../../game/items';
import type { ItemType } from '../../game/types';
import { MerchantEyes, type MerchantPose } from './MerchantEyes';
import {
  merchantError,
  merchantPrice as price,
  merchantRefreshPrice,
  merchantRegularPrices,
  type MerchantOffer as Offer,
  type MerchantDecision,
} from '../../game/merchant';
import { hunterSaleWarning } from '../../game/hunter';
import type { Action, GameState } from '../../game/types';
import './merchant.css';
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
  arriving = false,
  onDepart,
}: {
  state: GameState;
  busy: boolean;
  submit: (action: Action) => void;
  arriving?: boolean;
  onDepart?: (purchased: boolean) => void;
}) {
  const visit = state.merchant!;
  const slots = state.itemInventory.slots;
  const refreshPrice = merchantRefreshPrice(visit);
  const proceeds = (item: { type: ItemType }) => itemSellValue(ITEMS[item.type]);
  const regularPrice = (offer: Offer) => merchantRegularPrices[ITEMS[offer.type].rarity];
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
  const [pose, setPose] = useState<MerchantPose>(arriving ? 'entrance' : 'idle');
  const [beat, setBeat] = useState(0);
  const [line, setLine] = useState(0);
  const [reaction, setReaction] = useState('');
  const wallet = useRef<HTMLElement>(null);
  const flightId = useRef(0);
  const [flight, setFlight] = useState<{ id: number; style: CSSProperties } | null>(null);
  function animateGold(element: HTMLElement, gain: boolean) {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches || !wallet.current) return;
    const origin = (gain ? element : wallet.current).getBoundingClientRect();
    const target = (gain ? wallet.current : element).getBoundingClientRect();
    const style = {
      '--currency-from-x': origin.x + origin.width / 2 + 'px',
      '--currency-from-y': origin.y + origin.height / 2 + 'px',
      '--currency-to-x': target.x + target.width / 2 + 'px',
      '--currency-to-y': target.y + target.height / 2 + 'px',
      '--particle-scale': 1,
      '--currency-duration': '480ms',
    } as CSSProperties;
    setFlight({ id: ++flightId.current, style });
  }
  const intro =
    visit.benefits >= 2
      ? ['I had a feeling you’d appreciate this one.', 'I put it aside especially for you.']
      : visit.benefits >= 1
        ? ['Fancy seeing you here!', 'Go on! Your first refresh is on the house!']
        : visit.chapter === 1
          ? [
              'Ah! A new customer!',
              'A traveler such as yourself should never venture forth unprepared.',
              'Fortunately, I have everything you’ll need!',
            ]
          : [
              visit.chapter >= 5 ? 'You’re becoming quite a regular!' : 'Fancy seeing you here!',
              'I’ve just received a fresh shipment.',
            ];
  useEffect(() => {
    const resting =
      pose === 'purchase' || pose === 'high-value'
        ? 'pleased'
        : ['entrance', 'speaking', 'refresh', 'departure'].includes(pose)
          ? 'idle'
          : undefined;
    if (!resting) return;
    const timer = window.setTimeout(() => setPose(resting), pose === 'entrance' ? 1050 : 850);
    return () => window.clearTimeout(timer);
  }, [pose, beat]);
  function perform(next: MerchantPose) {
    setPose(next);
    setBeat((n) => n + 1);
  }
  function commit(
    action:
      | { type: 'buy'; offerId: number; outgoing?: number }
      | { type: 'refresh'; generation: number }
      | { type: 'leave' }
      | { type: 'sell'; id: number },
    element?: HTMLElement,
  ) {
    if (busy) return;
    let delta = 0;
    if (action.type === 'leave') onDepart?.(visit.purchases > 0);
    if (action.type === 'sell') {
      const held = slots.find((copy) => copy?.id === action.id);
      if (!held || held.state !== 'held') return;
      delta = proceeds(held);
      submit({ type: 'SELL_ITEM', itemId: action.id, expectedActionId: state.nextActionId });
    } else {
      const decision: MerchantDecision =
        action.type === 'buy'
          ? { kind: 'buy', offerId: action.offerId, outgoing: action.outgoing }
          : { kind: action.type };
      if (merchantError(state, decision)) return;
      if (decision.kind === 'refresh') delta = -merchantRefreshPrice(visit);
      if (decision.kind === 'buy') {
        const outgoing = slots.find((copy) => copy?.id === decision.outgoing);
        delta =
          (outgoing ? proceeds(outgoing) : 0) - price(visit.offers.find((o) => o.id === decision.offerId)!);
      }
      submit({
        type: 'MERCHANT',
        decision,
        chapter: visit.chapter,
        generation: visit.generation,
        expectedActionId: state.nextActionId,
      });
    }
    if (element && delta !== 0) animateGold(element, delta > 0);
    if (action.type === 'buy') {
      const expensive = regularPrice(visit.offers.find((o) => o.id === action.offerId)!) >= 60;
      setReaction(
        expensive
          ? 'Worth every last coin!'
          : visit.purchases
            ? 'Now that’s a customer!'
            : 'Excellent taste!',
      );
      perform(expensive ? 'high-value' : 'purchase');
    } else if (action.type === 'refresh') {
      setReaction('I’ve just received a fresh shipment.');
      perform('refresh');
    } else if (action.type === 'leave') {
      setReaction(visit.purchases ? 'Until we meet again!' : 'Just browsing, were we?');
      perform(visit.purchases ? 'exit' : 'departure');
    }
    setDialog(action.type === 'sell' ? { kind: 'inventory' } : null);
  }
  function buy(offer: Offer, element: HTMLElement) {
    if (blocked(offer)) return;
    if (slots.includes(null)) commit({ type: 'buy', offerId: offer.id }, element);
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
        <div className="merchant-speaker">
          <MerchantEyes key={beat} pose={pose} />
          <h1>THE MERCHANT</h1>
          <p className="merchant-line" aria-live="polite">
            “{reaction || intro[line]}”
          </p>
          {!reaction && line < intro.length - 1 && (
            <button
              className="line-next"
              aria-label="Next line"
              onClick={() => {
                setLine(line + 1);
                perform('speaking');
              }}
            >
              ›
            </button>
          )}
        </div>
        <>
          <div className="merchant-wallet">
            <div>
              <span>GOLD</span>
              <strong ref={wallet} aria-live="polite" key={state.gold} data-testid="merchant-gold">
                {gold(state.gold)}
              </strong>
            </div>
            <Button variant="subtle" color="gray" onClick={() => setDialog({ kind: 'inventory' })}>
              Inventory · {slots.filter(Boolean).length}/{slots.length}
            </Button>
          </div>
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
                    <ItemDescription board={state} type={offer.type} />
                  </div>
                  <button
                    className="merch-info"
                    aria-label={'Inspect ' + def.name}
                    onClick={() => setDialog({ kind: 'details', type: offer.type })}
                  >
                    Details
                  </button>
                  <small className="merch-window">{itemUseInstruction(offer.type)}</small>
                  <Button
                    className="merch-buy"
                    color="yellow"
                    disabled={!!reason}
                    title={reason || undefined}
                    aria-label={
                      offer.sold ? def.name + ' sold' : 'Buy ' + def.name + ' for ' + price(offer) + ' Gold'
                    }
                    onClick={(e) => buy(offer, e.currentTarget)}
                  >
                    {offer.sold ? (
                      'SOLD'
                    ) : (
                      <>
                        Buy · {offer.discount && <del>{regularPrice(offer)}G</del>} {gold(price(offer))}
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
              <p className="visit-status">Insufficient Gold for the remaining stock.</p>
            )
          )}
          {visit.offers.some((o) => o.discount && !o.sold) && (
            <small>Refreshing replaces the Merchant’s Special.</small>
          )}
          <div className="merchant-checkout">
            <Button
              variant="light"
              color="yellow"
              disabled={busy || state.gold < refreshPrice}
              onClick={(e) => commit({ type: 'refresh', generation: visit.generation }, e.currentTarget)}
            >
              Refresh · {refreshPrice ? gold(refreshPrice) : 'Free'}
            </Button>
            <Button variant="default" disabled={busy} onClick={() => commit({ type: 'leave' })}>
              CONTINUE TO CAMP →
            </Button>
          </div>
        </>
      </section>
      {flight && (
        <div className="currency-transfer-layer" aria-hidden="true">
          <span
            key={flight.id}
            className="currency-particle currency-particle-gold"
            style={flight.style}
            onAnimationEnd={() => setFlight(null)}
          />
        </div>
      )}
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
            <ItemDescription board={state} type={detail.type} />
            <Text size="sm">
              {itemUseInstruction(detail.type)} · {detailOffer && gold(price(detailOffer))}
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
                    <small>{itemUseInstruction(c.type)}</small>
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
                onClick={(e) => commit({ type: 'sell', id: selling.id }, e.currentTarget)}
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
                onClick={(e) =>
                  commit({ type: 'buy', offerId: dialog.offer.id, outgoing: outgoing?.id }, e.currentTarget)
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
