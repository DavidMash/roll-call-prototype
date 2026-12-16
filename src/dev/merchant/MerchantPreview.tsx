import { Badge, Button, Group, Modal, Stack, Text } from '@mantine/core';
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { CharacterEyes } from '../../components/characters/CharacterEyes';
import { characters } from '../../components/characters/portraits';
import { ItemDescription } from '../../components/ItemDescription';
import { ItemIcon } from '../../components/ItemIcon';
import { CurrencyAmount } from '../../components/CurrencyAmount';
import { RarityBadge } from '../../components/RarityBadge';
import { ItemSaleReview } from '../../components/ItemSaleReview';
import { ITEMS, itemUseInstruction } from '../../game/items';
import type { ItemType } from '../../game/types';
import { concepts, MerchantEyes, poses, type Concept, type MerchantPose } from './MerchantEyes';
import {
  blocked,
  fixtures,
  greetings,
  price,
  proceeds,
  refreshPrice,
  regularPrice,
  startVisit,
  transact,
  type Fixture,
  type Offer,
  type Transaction,
} from './stock';
import './merchant.css';

const variants = Object.keys(concepts) as Concept[];
const params = new URLSearchParams(location.search);
const chosen = variants.find((id) => id === params.get('concept')) ?? 'cheerful';
const preset = (Object.keys(fixtures) as Fixture[]).find((id) => id === params.get('fixture')) ?? 'standard';
const gold = (value: number) => <CurrencyAmount currency="gold" value={value} />;

function Comparison() {
  return (
    <main className="merchant-compare">
      <a href="/character-gallery">← Encounter gallery</a>
      <h1>Merchant portrait studies</h1>
      <div className="study-grid">
        {variants.map((id) => (
          <a href={'?concept=' + id} key={id}>
            <MerchantEyes concept={id} />
            <h2>{concepts[id]}</h2>
          </a>
        ))}
        {(['hexer', 'caravan', 'collector', 'broker'] as const).map((id) => (
          <a key={id} href={'/character-gallery#' + id}>
            <CharacterEyes character={id} />
            <h2>{characters[id][0]}</h2>
          </a>
        ))}
      </div>
    </main>
  );
}
type Dialog =
  | { kind: 'inventory' }
  | { kind: 'details'; type: ItemType }
  | { kind: 'replace'; offer: Offer; outgoing?: number }
  | { kind: 'sell'; id: number };
function VisitScreen({ concept, fixture, restart }: { concept: Concept; fixture: Fixture; restart: () => void }) {
  const [v, setVisit] = useState(() => startVisit(fixture));
  const [dialog, setDialog] = useState<Dialog | null>(null);
  const [pose, setPose] = useState<MerchantPose>('entrance');
  const [beat, setBeat] = useState(0);
  const [line, setLine] = useState(0);
  const [reaction, setReaction] = useState('');
  const [still, setStill] = useState(false);
  const wallet = useRef<HTMLElement>(null);
  const flightId = useRef(0);
  const [flight, setFlight] = useState<{ id: number; style: CSSProperties } | null>(null);
  function animateGold(element: HTMLElement, gain: boolean) {
    if (still || matchMedia('(prefers-reduced-motion: reduce)').matches || !wallet.current) return;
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
    fixture === 'returning'
      ? greetings.returning
      : fixture === 'familiar'
        ? greetings.familiar
        : fixture === 'special' || fixture === 'legendary'
          ? [...greetings.favored, ...greetings.specialty]
          : greetings.first;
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
  function commit(action: Transaction, element?: HTMLElement) {
    const next = transact(v, action);
    if (next === v) return;
    if (element && v.gold !== next.gold) animateGold(element, next.gold > v.gold);
    setVisit(next);
    if (action.type === 'buy') {
      const expensive = regularPrice(v.offers.find((o) => o.id === action.offerId)!) >= 60;
      setReaction(
        expensive ? 'Worth every last coin!' : v.purchases ? 'Now that’s a customer!' : 'Excellent taste!',
      );
      perform(expensive ? 'high-value' : 'purchase');
    } else if (action.type === 'refresh') {
      setReaction('I’ve just received a fresh shipment.');
      perform('refresh');
    } else if (action.type === 'leave') {
      setReaction(v.purchases ? 'Until we meet again!' : 'Just browsing, were we?');
      perform(v.purchases ? 'exit' : 'departure');
    }
    setDialog(action.type === 'sell' ? { kind: 'inventory' } : null);
  }
  function buy(offer: Offer, element: HTMLElement) {
    if (blocked(v, offer)) return;
    if (v.slots.includes(null)) commit({ type: 'buy', offerId: offer.id }, element);
    else setDialog({ kind: 'replace', offer });
  }
  const outgoing = dialog?.kind === 'replace' ? v.slots.find((c) => c?.id === dialog.outgoing) : undefined;
  const selling = dialog?.kind === 'sell' ? v.slots.find((c) => c?.id === dialog.id) : undefined;
  const detail = dialog?.kind === 'details' ? ITEMS[dialog.type] : null;
  const title = detail
    ? detail.name
    : dialog?.kind === 'replace'
      ? 'Make room for ' + ITEMS[dialog.offer.type].name
      : selling
        ? 'Sell ' + ITEMS[selling.type].name
        : 'Item inventory';
  return (
    <main className="merchant-page" data-still={still}>
      <section className="merchant-encounter" aria-label="Merchant encounter">
        <div className="merchant-speaker">
          <MerchantEyes key={beat} concept={concept} pose={pose} />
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
        {v.left ? (
          <div className="merchant-end">
            <h2>Visit complete</h2>
            <Button color="yellow" onClick={restart}>
              Restart preview
            </Button>
          </div>
        ) : (
          <>
            <div className="merchant-wallet">
              <div>
                <span>GOLD</span>
                <strong ref={wallet} aria-live="polite" key={v.gold} data-testid="merchant-gold">
                  {gold(v.gold)}
                </strong>
              </div>
              <Button variant="subtle" color="gray" onClick={() => setDialog({ kind: 'inventory' })}>
                Inventory · {v.slots.filter(Boolean).length}/{v.slots.length}
              </Button>
            </div>
            <div className="merchant-shelf">
              {v.offers.map((offer) => {
                const def = ITEMS[offer.type],
                  reason = blocked(v, offer);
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
                      <ItemDescription type={offer.type} />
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
            {v.slots.every((c) => c?.active) ? (
              <p className="visit-status">Every slot holds an active Item. You can continue to Camp.</p>
            ) : (
              v.offers.filter((o) => !o.sold).length > 0 &&
              v.offers.filter((o) => !o.sold).every((o) => blocked(v, o)) && (
                <p className="visit-status">Insufficient Gold for the remaining stock.</p>
              )
            )}
            <div className="merchant-checkout">
              <Button
                variant="light"
                color="yellow"
                disabled={v.gold < refreshPrice(v)}
                onClick={(e) => commit({ type: 'refresh', generation: v.refreshes }, e.currentTarget)}
              >
                Refresh · {refreshPrice(v) ? gold(refreshPrice(v)) : 'Free'}
              </Button>
              <Button variant="default" onClick={() => commit({ type: 'leave' })}>
                CONTINUE TO CAMP →
              </Button>
            </div>
          </>
        )}
      </section>
      {flight && !still && (
        <div className="currency-transfer-layer" aria-hidden="true">
          <span
            key={flight.id}
            className="currency-particle currency-particle-gold"
            style={flight.style}
            onAnimationEnd={() => setFlight(null)}
          />
        </div>
      )}
      <details className="merchant-tools">
        <summary>Development controls</summary>
        <div>
          <label>
            Concept{' '}
            <select
              value={concept}
              onChange={(e) => location.assign('?concept=' + e.target.value + '&fixture=' + fixture)}
            >
              {variants.map((id) => (
                <option key={id} value={id}>
                  {concepts[id]}
                </option>
              ))}
            </select>
          </label>
          <label>
            Fixture{' '}
            <select
              value={fixture}
              onChange={(e) => location.assign('?concept=' + concept + '&fixture=' + e.target.value)}
            >
              {Object.entries(fixtures).map(([id, label]) => (
                <option key={id} value={id}>
                  {label}
                </option>
              ))}
            </select>
          </label>
          <label>
            <input type="checkbox" checked={still} onChange={(e) => setStill(e.target.checked)} /> Reduced motion
          </label>
          <button
            onClick={() => {
              setReaction('');
              setLine((line + 1) % intro.length);
              perform('speaking');
            }}
          >
            Cycle dialogue
          </button>
          {poses.map((p) => (
            <button key={p} onClick={() => perform(p)}>
              {p}
            </button>
          ))}
          <button onClick={restart}>Restart visit</button>
          <a href="?view=compare">Compare portraits</a>
          <a href="/character-gallery">Character gallery</a>
        </div>
      </details>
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
            <ItemDescription type={detail.type} />
            <Text size="sm">{itemUseInstruction(detail.type)}</Text>
          </Stack>
        )}
        {dialog?.kind === 'inventory' && (
          <Stack>
            {v.slots.map((c, i) =>
              c ? (
                <div className="merchant-slot" key={c.id}>
                  <ItemIcon type={c.type} />
                  <div>
                    <strong>{ITEMS[c.type].name}</strong>
                    <ItemDescription type={c.type} />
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
          <ItemSaleReview item={{ id: selling.id, type: selling.type, state: 'held', active: null }}>
            <Group>
              <Button variant="default" onClick={() => setDialog({ kind: 'inventory' })}>
                Cancel
              </Button>
              <Button
                className="merchant-confirm"
                color="yellow"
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
            {v.slots.map(
              (c) =>
                c && (
                  <Button
                    key={c.id}
                    disabled={c.active}
                    aria-pressed={c.id === outgoing?.id}
                    color="yellow"
                    variant={c.id === outgoing?.id ? 'filled' : 'light'}
                    onClick={() => setDialog({ ...dialog, outgoing: c.id })}
                  >
                    {ITEMS[c.type].name} · {c.active ? 'Active' : '+' + proceeds(c) + 'G'}
                  </Button>
                ),
            )}
            {outgoing && (
              <Text aria-live="polite">
                Sell {ITEMS[outgoing.type].name} · +{proceeds(outgoing)}G<br />
                Net cost · {gold(price(dialog.offer) - proceeds(outgoing))}
              </Text>
            )}
            <Group grow>
              <Button variant="default" onClick={() => setDialog(null)}>
                Cancel
              </Button>
              <Button
                className="merchant-confirm"
                color="yellow"
                disabled={!outgoing || v.gold + proceeds(outgoing) < price(dialog.offer)}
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
    </main>
  );
}
export default function MerchantPreview() {
  const [epoch, setEpoch] = useState(0);
  if (params.get('view') === 'compare') return <Comparison />;
  return <VisitScreen key={epoch} fixture={preset} concept={chosen} restart={() => setEpoch((e) => e + 1)} />;
}
