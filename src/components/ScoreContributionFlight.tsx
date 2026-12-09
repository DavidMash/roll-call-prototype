import { useLayoutEffect, useRef } from 'react';
import { playbackTickMs } from '../game/playback';
import { rivePlaybackDelay } from '../game/riveDicePresentation';
import type { GameEvent } from '../game/types';

function contribution(event: GameEvent) {
  if (event.type === 'DIE_PIPS_RESOLVED' && event.resolvedDiePips && event.resolvedDiePips.totalPips > 0) {
    return { metric: 'pips', source: `[data-die-id="${event.resolvedDiePips.dieId}"] .die-pips-pop` } as const;
  }
  if (event.type === 'HAND_MULTIPLIER_CHANGED' && event.hand) {
    return { metric: 'mult', source: `[data-testid="scorecard-row-${event.hand}"]` } as const;
  }
  const factor = event.xMultFactor;
  if (event.type === 'HAND_XMULT_CHANGED' && factor?.flameInstanceId != null && factor.value !== 1) {
    return { metric: 'xmult', source: `[data-testid="active-flame-${factor.flameInstanceId}"]` } as const;
  }
  return null;
}

export function ScoreContributionFlight({ event, animatedDice }: { event: GameEvent; animatedDice: boolean }) {
  const dot = useRef<HTMLSpanElement>(null);
  const cue = contribution(event);
  const sourceSelector = cue?.source;
  const metric = cue?.metric;
  const duration = animatedDice ? rivePlaybackDelay(event, 'sequenced', false) : playbackTickMs(event, 'sequenced');
  useLayoutEffect(() => {
    const blob = dot.current;
    if (!sourceSelector || !blob) return;
    const source = document.querySelector<HTMLElement>(sourceSelector);
    const target = document.querySelector<HTMLElement>(`.score-box-${metric}`);
    if (!source || !target) return;
    const from = source.getBoundingClientRect();
    const to = target.getBoundingClientRect();
    if (!from.width || !to.width) return;

    const tile = getComputedStyle(target);
    const color = metric === 'xmult' ? tile.getPropertyValue('--award-color').trim() : tile.color;
    const x = from.left + from.width / 2;
    const y = from.top + from.height / 2;
    const dx = to.left + to.width / 2 - x;
    const dy = to.top + to.height / 2 - y;
    Object.assign(blob.style, { left: `${x}px`, top: `${y}px`, color });

    const sourceFlash = metric === 'pips'
      ? source.animate([
        { opacity: 1, scale: '1.08' }, { opacity: 1, scale: '1', offset: .43 },
        { opacity: 0, scale: '.25', offset: .56 }, { opacity: 0, scale: '.25' },
      ], { duration, fill: 'both' })
      : source.animate([
        { boxShadow: 'none' }, { boxShadow: `inset 0 0 24px 4px ${color}, 0 0 8px ${color}`, offset: .22 },
        { boxShadow: 'none', offset: .62 }, { boxShadow: 'none' },
      ], duration);
    const flight = blob.animate([
      { opacity: 0, transform: 'scale(.25)' }, { opacity: 0, transform: 'scale(.25)', offset: .43 },
      { opacity: 1, transform: 'scale(1.15)', offset: .56, easing: 'ease-in' },
      { opacity: 1, transform: `translate(${dx * .5}px, ${dy * .5 - 14}px) scale(.95)`, offset: .77 },
      { opacity: 1, transform: `translate(${dx}px, ${dy}px) scale(.7)`, offset: .92 },
      { opacity: 0, transform: `translate(${dx}px, ${dy}px) scale(.2)` },
    ], { duration, fill: 'both' });
    const landing = target.animate([
      { boxShadow: 'none' }, { boxShadow: 'none', offset: .84 },
      { boxShadow: `inset 0 0 14px ${color}, 0 0 8px ${color}`, offset: .93 }, { boxShadow: 'none' },
    ], duration);
    return () => { sourceFlash.cancel(); flight.cancel(); landing.cancel(); };
  }, [event.id, sourceSelector, metric, duration]);
  return cue ? <span ref={dot} className="score-contribution-flight" data-metric={metric} aria-hidden="true" /> : null;
}
