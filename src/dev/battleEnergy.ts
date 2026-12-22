import { useLayoutEffect, useState } from 'react';
import { paintCluster } from '../components/ScoreContributionFlight';
import type { PreviewProps } from './BattlePreview';

export const AP_FLIGHT_MS = 210;

type Source = { id: string; left: number; capacity: number };
const colors: Record<string, string> = { recurring: '#65efa1', adrenaline: '#ff7078', bonus: '#ffe061' };

// Viewport coordinates keep the spark outside the sliding board and announcement masks.
function fly(
  from: Element | null,
  to: Element | null,
  source: string,
  kind: string,
  side: string,
  duration: number,
  delay = 0,
) {
  if (!from || !to) return;
  const a = from.getBoundingClientRect(),
    b = to.getBoundingClientRect();
  if (!a.width || !b.width) return;
  const x = a.left + a.width / 2,
    y = a.top + a.height / 2;
  const dx = b.left + b.width / 2 - x,
    dy = b.top + b.height / 2 - y;
  const color = colors[source];
  const spark = document.createElement('canvas');
  paintCluster(spark, 1, 12, color, false);
  spark.className = 'ap-flight';
  spark.setAttribute('aria-hidden', 'true');
  Object.assign(spark.dataset, { source, kind, side });
  Object.assign(spark.style, {
    position: 'fixed',
    pointerEvents: 'none',
    zIndex: '1000',
    width: '12px',
    height: '12px',
    left: x - 6 + 'px',
    top: y - 6 + 'px',
    filter: 'drop-shadow(0 0 5px ' + color + ')',
  });
  document.body.append(spark);
  const flight = spark.animate(
    [
      { opacity: 0, transform: 'scale(.4)' },
      { opacity: 1, offset: 0.12 },
      { transform: 'translate(' + dx / 2 + 'px,' + (dy / 2 - 17) + 'px)', offset: 0.42 },
      { opacity: 1, transform: 'translate(' + dx + 'px,' + dy + 'px)', offset: 0.8 },
      { opacity: 0, transform: 'translate(' + dx + 'px,' + dy + 'px) scale(.25)' },
    ],
    { duration, delay, fill: 'both' },
  );
  const flash = to.animate(
    [
      { boxShadow: 'none' },
      { boxShadow: '0 0 10px ' + color + ', inset 0 0 12px ' + color },
      { boxShadow: 'none' },
    ],
    { delay: delay + duration * 0.72, duration: duration * 0.28 },
  );
  flight.onfinish = () => spark.remove();
  return () => {
    flight.cancel();
    flash.cancel();
    spark.remove();
  };
}

export function useEnergy(p: PreviewProps, actor: string, sources: Source[], reduced: boolean) {
  const { scene, payment, launching, frame } = p;
  const root = '.duel-board.' + actor + ':not(.away) ';
  const next = sources
    .slice()
    .reverse()
    .find((s) => s.left > 0);
  const spent = payment ? next?.id : undefined;
  const [credited, credit] = useState<typeof payment>();
  const [charged, charge] = useState<typeof scene.call>();
  const charging =
    !reduced &&
    !p.instant &&
    scene.stage === 'banner' &&
    (scene.call.stand || scene.call.adrenaline) &&
    !scene.call.preview &&
    scene.call.side === actor &&
    sources[1].capacity > 0 &&
    charged !== scene.call;
  const rate = scene.rate;
  useLayoutEffect(() => {
    if (!launching || !payment || !spent || reduced || p.instant) return;
    const board = document.querySelector(root.trim());
    const diamonds = board?.querySelectorAll('.ap-slots i[data-source="' + spent + '"]');
    const from = diamonds?.[(next?.left ?? 1) - 1] ?? board?.querySelector('.ap-number i');
    const action = payment.action;
    let target: Element | null | undefined;
    if (action.type === 'ACTIVATE_ITEM') {
      const slots = p.boards.human.board.itemInventory.slots;
      const index = slots.findIndex((i) => i?.id === action.itemId);
      const mobile = slots.slice(0, index).filter(Boolean).length;
      const slot = document.querySelector('[data-testid="item-slot-' + (index + 1) + '"]');
      const icons = document.querySelectorAll('.header-item-mobile .mobile-item-indicator');
      target = slot?.getBoundingClientRect().width ? slot : icons[Math.min(mobile, icons.length - 1)];
    } else {
      const hand = action.type === 'PLAY';
      target = board?.querySelector(
        actor === 'human'
          ? hand
            ? '.play-action'
            : '.reroll-action'
          : hand
            ? '.duel-foot > strong'
            : '.duel-foot .sky',
      );
    }
    return fly(from ?? null, target ?? null, spent, action.type, actor, AP_FLIGHT_MS * rate);
  }, [launching, payment, spent, root, rate, reduced, p.instant]);

  // Only the first manual award can return AP. Keep the credit through chained Free Plays.
  const award = frame?.scoreAward;
  useLayoutEffect(() => {
    if (!payment?.flurry || !award || frame?.playSource !== 'manual' || credited === payment || reduced)
      return;
    const board = document.querySelector(root.trim());
    const cancel = fly(
      board?.querySelector('.score-formula') ?? null,
      board?.querySelector('.duel-ap') ?? null,
      'bonus',
      'flurry',
      actor,
      AP_FLIGHT_MS * rate,
    );
    const timer = setTimeout(() => credit(payment), AP_FLIGHT_MS * rate);
    return () => {
      clearTimeout(timer);
      cancel?.();
    };
  }, [payment, award, frame?.playSource, credited, root, rate, reduced]);

  const count = sources[1].capacity;
  useLayoutEffect(() => {
    if (!charging || !scene.reacted) return;
    // Let the coordinated board slide finish before sampling its diamonds.
    const stop: (() => void)[] = [];
    const start = setTimeout(() => {
      const origin = document.querySelector('.turn-band span');
      const slots = document.querySelectorAll(root + '.ap-slots i[data-source="adrenaline"]');
      const counter = document.querySelector(root + '.ap-number i');
      const n = Math.min(count, 12);
      for (let i = 0; i < n; i++) {
        const cancel = fly(
          origin,
          slots[i] ?? counter,
          'adrenaline',
          'grant',
          actor,
          240 * rate,
          (i * 140 * rate) / Math.max(1, n - 1),
        );
        if (cancel) stop.push(cancel);
      }
    }, 300 * rate);
    const end = setTimeout(
      () => {
        charge(scene.call);
        document
          .querySelector(root + '.ap-number i')
          ?.animate([{ filter: 'brightness(2.5)' }, { filter: 'brightness(1)' }], 180 * rate);
      },
      (count === 1 ? 540 : 680) * rate,
    );
    return () => {
      clearTimeout(start);
      clearTimeout(end);
      stop.forEach((fn) => fn());
    };
  }, [charging, scene.reacted, scene.call, root, rate, count]);
  return { spent, bonus: !!payment && credited === payment, charging };
}
