import { useLayoutEffect, useRef, useState } from 'react';
import { drawFire } from '../dev/camp/hearth';
import { hearth, inkStyle, resolve, shift } from './infernoPalette';
import type { PlaybackSpeed } from '../game/playback';
import { guardIntroSkip } from './characters/EncounterIntro';

// Only a live accepted resolution supplies "from". Restoring a snapshot has no live event.
export function DealLight({
  level,
  from,
  still,
  speed,
}: {
  level: number;
  from?: number;
  still: boolean;
  speed: PlaybackSpeed;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [skip, settle] = useState(false);
  const start = useRef<number | null>(null);
  const [origin] = useState(from);
  const moving = origin !== undefined && !skip && speed !== 'instant';
  useLayoutEffect(() => {
    const el = canvas.current!,
      ctx = el.getContext('2d')!,
      surface = el.parentElement!;
    if (!ctx) return;
    const before = resolve(String(origin ?? level)),
      after = resolve(String(level));
    let id = 0,
      last = -Infinity;
    function frame(now: number) {
      start.current ??= now;
      if (now - last >= 31) {
        last = now;
        const x = moving ? Math.min(1, (now - start.current) / (speed === 'accelerated' ? 840 : 2000)) : 1;
        const { colors } = shift(before, after, 0, x, 'C', still);
        for (const [k, v] of Object.entries(inkStyle(colors))) surface.style.setProperty(k, String(v));
        drawFire(ctx, still || speed === 'instant' ? 1 : now / 1000, hearth(0, colors));
        if (moving && x >= 1) {
          settle(true);
          return;
        }
      }
      if (moving || (!still && speed !== 'instant')) id = requestAnimationFrame(frame);
    }
    function sync() {
      cancelAnimationFrame(id);
      if (!document.hidden) frame(performance.now());
    }
    sync();
    document.addEventListener('visibilitychange', sync);
    return () => {
      cancelAnimationFrame(id);
      document.removeEventListener('visibilitychange', sync);
    };
  }, [level, origin, moving, speed, still]);
  return (
    <>
      <canvas aria-hidden ref={canvas} width={320} height={480} className="deal-fire" />
      {moving && (
        <button
          type="button"
          className="deal-skip"
          onClick={(e) => {
            guardIntroSkip(e.detail ? { x: e.clientX, y: e.clientY } : 'key');
            settle(true);
          }}
        >
          Skip
        </button>
      )}
    </>
  );
}
