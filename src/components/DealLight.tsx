import { useLayoutEffect, useRef, type RefObject } from 'react';
import { drawFire } from '../dev/camp/hearth';
import { hearth, inkStyle, resolve, shift } from './infernoPalette';
import type { PlaybackSpeed } from '../game/playback';


// Only a live accepted resolution supplies "from". Restoring a snapshot has no live event.
export function DealLight({
  level,
  from, progress,
  still,
  speed,
}: {
  level: number;
  from?: number; progress?: RefObject<number>;
  still: boolean;
  speed: PlaybackSpeed;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const origin=from;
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

      if (now - last >= 31 || (still && progress?.current === 1)) {
        last = now;
        const x = progress?.current ?? 1;
        const { colors } = shift(before, after, 0, x, 'C', still);
        for (const [k, v] of Object.entries(inkStyle(colors))) surface.style.setProperty(k, String(v));
        drawFire(ctx, still || speed === 'instant' ? 1 : now / 1000, hearth(0, colors));
      }
      if ((progress && progress.current<1) || (!still && speed !== 'instant')) id = requestAnimationFrame(frame);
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
  }, [level, origin, progress, speed, still]);
  return <canvas aria-hidden ref={canvas} width={320} height={480} className="deal-fire" />;
}
