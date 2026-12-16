import { IconPaw } from '@tabler/icons-react';
import { useLayoutEffect, useRef, useState, type RefObject } from 'react';
import { HANDS } from '../game/hands';
import type { Prey } from '../game/hunter';

export function PreyTracker({prey, card}: {prey: Prey; card: RefObject<HTMLDivElement | null>}) {
  const previous = useRef<{el: HTMLElement; captured: boolean} | null>(null);
  const flight = useRef<HTMLSpanElement>(null);
  const [outside, setOutside] = useState('');
  const [caught, setCaught] = useState(false);
  useLayoutEffect(() => {
    const row = card.current?.querySelector<HTMLElement>('[data-prey]');
    const marker = row?.querySelector<HTMLElement>('.prey-paw');
    if (!marker || !row) { previous.current = null; setOutside(''); return; }
    const prior = previous.current;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let animation: Animation | undefined;
    let timer: number | undefined;
    if (prey.captured && prior && !prior.captured) {
      setCaught(true);
      timer = window.setTimeout(() => setCaught(false), 1400);
    } else setCaught(false);
    if (prior && !reduce) {
      if (prior.el !== row) {
        const a = prior.el.getBoundingClientRect(), b = marker.getBoundingClientRect();
        const ghost = flight.current!;
        ghost.style.left = b.left + 'px'; ghost.style.top = b.top + 'px';
        animation = ghost.animate([{opacity:.85, transform:`translate(${a.left - b.left}px,${a.top - b.top}px)`},
          {opacity:0, transform:'translate(0,0)'}], {duration:180});
      } else if (prey.captured && !prior.captured) animation = marker.animate([{transform:'scale(1.6)',color:'#ffcd70'}, {transform:'scale(1)'}],240);
    }
    previous.current = {el:row, captured:prey.captured};
    const observer = new IntersectionObserver(([entry]) => {
      setOutside(entry.isIntersecting ? '' : entry.boundingClientRect.top < (entry.rootBounds?.top ?? 0) ? '↑' : '↓');
    });
    observer.observe(row);
    return () => { observer.disconnect(); animation?.cancel(); window.clearTimeout(timer); };
  }, [card, prey.hand, prey.captured]);
  return <><span className="prey-flight" ref={flight} aria-hidden="true"><IconPaw size={12}/></span>
    <div className="prey-feedback"><span role="status">{caught && 'PREY captured · Pelt earned'}</span>
    {outside && prey.hand && <button type="button" className="prey-locator" onClick={() => previous.current?.el.scrollIntoView({block:'nearest'})}>
      {outside} {prey.captured ? 'Captured' : 'PREY'} · {HANDS[prey.hand].name}</button>}</div></>;
}
