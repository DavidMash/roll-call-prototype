import { useLayoutEffect, useRef } from 'react';
import { playbackTickMs } from '../game/playback';
import { rivePlaybackDelay } from '../game/riveDicePresentation';
import type { GameEvent } from '../game/types';

function contribution(event: GameEvent) {
  if (event.type === 'DIE_PIPS_RESOLVED' && event.resolvedDiePips && event.resolvedDiePips.totalPips > 0) {
    return { metric: 'pips', amount: event.resolvedDiePips.totalPips, source: `[data-die-id="${event.resolvedDiePips.dieId}"] .die-pips-pop` } as const;
  }
  if (event.type === 'HAND_MULTIPLIER_CHANGED' && event.hand) {
    return { metric: 'mult', amount: event.multiplier ?? 0, source: `[data-testid="scorecard-row-${event.hand}"]` } as const;
  }
  const factor = event.xMultFactor;
  if (event.type === 'HAND_XMULT_CHANGED' && factor && factor.value !== 1) {
    let source: string;
    if (factor.flameInstanceId != null) source = `[data-testid="active-flame-${factor.flameInstanceId}"]`;
    else if (factor.source === 'charge') source = '[data-testid="charge-status"]';
    else if (factor.source === 'littleInferno') source = `[data-active-little-inferno="${event.hand}"], [data-testid="item-inventory-mobile"]`;
    else return null;
    return { metric: 'xmult', amount: factor.value, source } as const;
  }
  if (event.type === 'HAND_INFERNO_APPLIED' && event.handScore && !event.handScore.reviewPower) {
    return { metric: 'inferno', amount: event.handScore.infernoMultiplier, source: '[data-testid="inferno-badge"]' } as const;
  }
  return null;
}

// Pack the sparks onto one small texture so the whole clump moves in a single animation.
// At 4,096 sparks across an 80px clump, individual sparks are about a pixel wide.
const MAX_PARTICLES = 4096;
export function paintCluster(canvas: HTMLCanvasElement, count: number, size: number, color: string, fiery: boolean) {
  const frames = fiery ? 4 : 1;
  const pixels = Math.ceil(size * Math.min(2, window.devicePixelRatio || 1));
  canvas.width = pixels * frames;
  canvas.height = pixels;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.scale(pixels / size, pixels / size);
  const spacing = size / (2 * (Math.sqrt(count) + (fiery ? 1.35 : .8)));
  const radius = count === 1 ? size * .42 : spacing * .78;
  // The golden angle distributes even a partial ring without leaving an empty sector.
  const goldenAngle = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < count; i++) {
    const distance = count === 1 ? 0 : spacing * Math.sqrt(i + .5);
    const x = size / 2 + Math.cos(i * goldenAngle) * distance;
    const y = size / 2 + Math.sin(i * goldenAngle) * distance;
    for (let frame = 0; frame < frames; frame++) {
      const cx = x + frame * size;
      const hot = (i * 7 + frame * 5) % 13 < 3;
      ctx.fillStyle = fiery ? (hot ? '#ffe8a0' : i % 3 ? color : '#ffb13d') : color;
      ctx.beginPath();
      if (fiery) {
        ctx.moveTo(cx - radius, y);
        ctx.quadraticCurveTo(cx - radius * .9, y - radius, cx + radius * .45, y - radius * (hot ? 1.75 : 1.25));
        ctx.quadraticCurveTo(cx + radius * 1.4, y + radius, cx, y + radius);
        ctx.quadraticCurveTo(cx - radius, y + radius, cx - radius, y);
      } else ctx.arc(cx, y, radius, 0, 2 * Math.PI);
      ctx.fill();
      ctx.fillStyle = '#ffffffaa';
      ctx.beginPath();
      ctx.arc(cx - radius * .22, y - radius * .25, radius * .32, 0, 2 * Math.PI);
      ctx.fill();
    }
  }
}

export function ScoreContributionFlight({ event, animatedDice, scope, rate = 1 }: { event: GameEvent; animatedDice: boolean; scope?: string; rate?: number }) {
  const cluster = useRef<HTMLSpanElement>(null);
  const texture = useRef<HTMLCanvasElement>(null);
  const cue = contribution(event);
  const sourceSelector = cue?.source;
  const metric = cue?.metric;
  const count = Math.min(MAX_PARTICLES, Math.ceil(Number(cue?.amount ?? 0)));
  const size = Math.min(80, Math.ceil(10 * Math.sqrt(count) + 3));
  const duration = rate * (animatedDice ? rivePlaybackDelay(event, 'sequenced', false) : playbackTickMs(event, 'sequenced'));
  useLayoutEffect(() => {
    const blob = cluster.current;
    if (!sourceSelector || !blob || !texture.current) return;
    const board = scope ? document.querySelector(scope) : document;
    if (!board) return;
    const origin = metric === 'pips' || metric === 'mult' ? board : document;
    const source = Array.from(origin.querySelectorAll<HTMLElement>(sourceSelector)).find(el => el.getClientRects().length);
    const target = board.querySelector<HTMLElement>(`.score-box-${metric}`);
    if (!source || !target) return;
    // Both boards stay mounted. Keep the resolving row clear of the overlaid equation,
    // including when a Free Play changes the Hand on a short scorecard.
    if (scope && metric === 'mult') {
      const panel = source.closest('.scorecard-panel');
      const equation = board.querySelector('.resolution');
      if (panel && equation) {
        const row = source.getBoundingClientRect();
        const top = equation.getBoundingClientRect().bottom;
        const bottom = panel.getBoundingClientRect().bottom;
        panel.scrollTop += Math.min(0, row.top - top) || Math.max(0, row.bottom - bottom);
      }
    }
    const from = source.getBoundingClientRect();
    const to = target.getBoundingClientRect();
    if (!from.width || !to.width) return;

    const tile = getComputedStyle(target);
    const color = metric === 'xmult' ? tile.getPropertyValue('--award-color').trim() : tile.color;
    paintCluster(texture.current, count, blob.offsetWidth, color, metric === 'inferno');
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
      : metric === 'mult' ? source.animate([
        { offset: 0 }, { backgroundColor: '#b53e47', boxShadow: `inset 3px 0 #ffc4c4, inset 0 0 18px ${color}`, offset: .52 },
        { offset: .85 },
      ], duration)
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
  }, [scope, event.id, sourceSelector, metric, duration, count, size]);
  return count > 0 ? <span ref={cluster} className="score-contribution-flight" data-metric={metric} data-particles={count}
    aria-hidden="true" style={{ width: `calc(${size}px * var(--particle-scale))`, aspectRatio: 1 }}><canvas ref={texture} /></span> : null;
}
