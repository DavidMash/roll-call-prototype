import { useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import { createPortal } from 'react-dom';
import { formatPlayerNumber } from '../game/copy';
import type { Board, GameEvent } from '../game/types';

export function ChargeMeter({ board, event, duration }: { board: Board; event: GameEvent | null; duration: number }) {
  const meter = useRef<HTMLDivElement>(null);
  const bolt = useRef<SVGPathElement>(null);
  // The activation is the first playback frame carrying this gain. CHARGE_CHANGED repeats the same board.
  const lastGain = event?.type === 'FLAME_TRIGGERED' && (event.flameDiagnostics?.chargeGained ?? 0) > 0 && duration > 0
    ? event.board.chargeEvents.at(-1) : null;
  const gain = lastGain && lastGain.sourceFlame === event?.flame && lastGain.after > lastGain.before
    ? lastGain : null;
  const id = gain && event ? event.id : null;
  const [frame, setFrame] = useState<{ id: number; value: number } | null>(null);
  const value = gain ? (frame && frame.id === id ? frame.value : gain.before) : board.chargeXMult;
  const fill = board.maxCharge > 1 ? Math.max(0, Math.min(1, (value - 1) / (board.maxCharge - 1))) : 0;
  const fraction = `×${formatPlayerNumber(value)} / ×${formatPlayerNumber(board.maxCharge)}`;
  const atMax = board.maxCharge > 1 && value >= board.maxCharge - 1e-9;

  useLayoutEffect(() => {
    if (!gain || id === null || !meter.current) return;
    const eventId = id;
    const { before, after } = gain;
    const source = document.querySelector<HTMLElement>(`[data-testid="active-flame-${gain.sourceInstanceId}"]`);
    const target = meter.current;
    const path = bolt.current;
    function positionBolt() {
      if (!source || !path) return;
      const from = source.getBoundingClientRect();
      const to = target.getBoundingClientRect();
      if (!from.width || !to.width) { path.removeAttribute('d'); return; }
      const x = from.left + from.width / 2;
      const y = from.top + from.height / 2;
      const dx = to.left + to.width / 2 - x;
      const dy = to.top + to.height / 2 - y;
      const length = Math.max(1, Math.hypot(dx, dy));
      const bend = Math.min(length * .09, parseFloat(getComputedStyle(path).strokeWidth) * 4);
      const points = [[.24, .35], [.34, -1], [.46, .8], [.59, -.65], [.72, .95], [.83, -.45], [1, 0]];
      path.setAttribute('d', `M ${x} ${y} ` + points.map(([t, offset]) =>
        `L ${x + dx * t - dy / length * bend * offset} ${y + dy * t + dx / length * bend * offset}`).join(' '));
    }
    positionBolt();
    window.addEventListener('resize', positionBolt);
    window.addEventListener('scroll', positionBolt, true);
    const start = performance.now();
    let request: number;
    function tick(now: number) {
      // The bolt reaches the meter at 40% of the beat. Fill and count together on impact.
      const t = Math.max(0, Math.min(1, ((now - start) / duration - .4) / .5));
      if (t > 0) setFrame({ id: eventId, value: t === 1 ? after : before + (after - before) * t });
      if (t < 1) request = requestAnimationFrame(tick);
    }
    request = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(request);
      window.removeEventListener('resize', positionBolt);
      window.removeEventListener('scroll', positionBolt, true);
    };
  }, [gain, id, duration]);

  return <div ref={meter} className="charge-meter" data-testid="charge-status" role="meter" aria-label="Charge"
    data-gaining={gain ? true : undefined} aria-valuemin={0} aria-valuemax={100} aria-valuenow={fill * 100}
    aria-valuetext={`${fraction}${board.chargeArmed ? ', armed' : atMax ? ', full' : ''}`}
    style={{ '--charge-fill': `${fill * 100}%`, '--charge-intensity': fill, '--charge-period': `${2.8 - 1.6 * fill}s`,
      '--zap-duration': `${duration}ms` } as CSSProperties}>
    <span className="charge-meter-fill" aria-hidden="true" />
    <span className="charge-meter-value">{fraction}</span>
    {gain && <span key={id} className="charge-impact" aria-hidden="true" />}
    {gain && typeof document !== 'undefined' && createPortal(<svg className="charge-zap" aria-hidden="true"
      style={{ '--zap-duration': `${duration}ms` } as CSSProperties}>
      <path ref={bolt} pathLength="1" />
    </svg>, document.body, `bolt-${id}`)}
  </div>;
}
