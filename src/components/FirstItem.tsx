import { ScoreInTransit } from './RoundScoreTransfer';
import { useContext, useLayoutEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import type { ItemInstance } from '../game/types';
import { ItemIcon } from './ItemIcon';
import { ITEMS } from '../game/items';

export interface FirstReceipt {
  reveal?: boolean;
  run: string;
  item: ItemInstance;
  origin: { x: number; y: number } | null;
}

// The transaction is already complete. Never submit from an animation callback.
export function FirstItem(props: FlightProps & {busy: boolean}) {
  const moving = useContext(ScoreInTransit);
  const pending = props.receipt.item.type === 'pelt' && (props.busy || moving);
  useLayoutEffect(() => {
    if (!pending || props.still) return;
    const slots = document.querySelectorAll<HTMLElement>(`[data-pocket="${props.receipt.item.id}"]`);
    slots.forEach(slot => slot.dataset.receiving = 'true');
    return () => slots.forEach(slot => { delete slot.dataset.receiving; });
  }, [pending, props.receipt, props.still]);
  return pending ? null : <ItemFlight {...props} />;
}

interface FlightProps {
  receipt: FirstReceipt;
  still: boolean;
  fast: boolean;
  finish: () => void;
}

function ItemFlight({
  receipt,
  still,
  fast,
  finish,
}: FlightProps) {
  const ref = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    const slot = [...document.querySelectorAll<HTMLElement>(`[data-pocket="${receipt.item.id}"]`)].find(
      (node) => node.getBoundingClientRect().width > 0,
    );
    const ghost = ref.current;
    if (!slot || !ghost || !slot.animate || document.hidden) {
      finish();
      return;
    }
    const duration = fast ? 210 : 470;
    const tracks: Animation[] = [];
    const area = slot.closest('.header-item-inventory')!;
    if (receipt.reveal !== false) tracks.push(area.animate([{ opacity: 0.3 }, { opacity: 1 }], { duration: duration * 0.45 }));
    if (!still) {
      const box = slot.getBoundingClientRect();
      const x = box.x + box.width / 2,
        y = box.y + box.height / 2;
      const start = receipt.origin ?? { x: innerWidth / 2, y: innerHeight * 0.56 };
      const at = (a: number, b: number, scale: number) =>
        `translate(${a - 12}px,${b - 12}px) scale(${scale})`;
      slot.dataset.receiving = 'true';
      const flight = ghost.animate(
        [
          { transform: at(start.x, start.y, 1), opacity: 0 },
          { opacity: 1, offset: 0.12 },
          { transform: at(x, y, 0.68), opacity: 1 },
        ],
        { duration, easing: 'cubic-bezier(.333,.08,.667,.41333)' },
      );
      flight.onfinish = () => {
        delete slot.dataset.receiving;
      };
      tracks.push(flight);
    }
    const glow = slot.animate([{ backgroundColor: '#ffdb8955' }, { backgroundColor: 'transparent' }], {
      duration: fast ? 100 : 190,
      delay: still ? 0 : duration,
    });
    glow.onfinish = finish;
    tracks.push(glow);
    window.addEventListener('resize', finish);
    document.addEventListener('visibilitychange', finish);
    return () => {
      window.removeEventListener('resize', finish);
      document.removeEventListener('visibilitychange', finish);
      delete slot.dataset.receiving;
      for (const track of tracks) {
        track.onfinish = null;
        track.cancel();
      }
    };
  }, [receipt, still, fast, finish]);
  return createPortal(
    <>
      <span role="status" className="sr-only">
        {ITEMS[receipt.item.type].name} added to Item storage.
      </span>
      <span
        ref={ref}
        aria-hidden="true"
        data-testid="first-item-flight"
        className="first-item-flight"
        style={{ opacity: 0 }}
      >
        {!still && <ItemIcon type={receipt.item.type} size={24} />}
      </span>
    </>,
    document.body,
  );
}
