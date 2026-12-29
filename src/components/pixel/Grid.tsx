import { useLayoutEffect, useState, useId, useMemo, type CSSProperties } from 'react';
export const grids = { original: 0, fine: 1.5, medium: 2, coarse: 3 };
export type Grid = keyof typeof grids;
export function pitch(grid: Grid, width: number, dpr: number) {
  const ideal = grids[grid] * Math.min(2.5, Math.max(1, width / 390));
  return !ideal ? 0 : Math.max(1, Math.round(ideal * dpr * 2) / 2) / dpr;
}
// Periodic offsets bring every sample in a cell back to its center.
// A tiny immutable texture, never a copy of the artwork.
function offsets(step: number) {
  const n = step * 8;
  const c = document.createElement('canvas');
  c.width = c.height = n;
  const g = c.getContext('2d');
  if (!g) return '';
  const data = g.createImageData(n, n);
  const channel = (x: number) =>
    128 + Math.round(((Math.floor((Math.floor(x / step) + 0.5) * step) - x) * 254) / (2 * step));
  for (let i = 0; i < n * n; i++)
    data.data.set([channel(i % n), channel(Math.floor(i / n)), 128, 255], 4 * i);
  g.putImageData(data, 0, 0);
  return c.toDataURL();
}
export function useGrid(
  width: number,
  height: number,
  dpr: number,
  env: Grid,
  front: Grid,
  eyes: Grid,
  options?: { integer: boolean; finish: (layer: string) => React.ReactNode },
) {
  const uid = useId().replace(/[^a-z0-9]/gi, '');
  // A wide, short panel still has phone-sized lettering and equipment.
  const span = Math.min(width, height);
  const spacing = (grid: Grid) => {
    const value = pitch(grid, span, dpr);
    return options?.integer ? Math.round(value * dpr) / dpr : value;
  };
  const texture = useMemo(() => {
    const cache = new Map<number, string>();
    for (const layer of [env, front, eyes]) {
      const size = Math.round(spacing(layer) * dpr * 2) / 2;
      if (size && !cache.has(size)) {
        try {
          cache.set(size, offsets(size));
        } catch {
          cache.set(size, '');
        } // A restricted canvas must leave the vector original visible.
      }
    }
    return cache;
  }, [span, dpr, env, front, eyes, options?.integer]);
  const unit = Math.min(960, Math.max(560, (width / height) * 525)) / width;
  const css: Record<string, string> = {};
  const defs = Object.entries({
    land: spacing(env) * unit,
    gear: spacing(front) * unit,
    watch: spacing(eyes) * unit,
    face: spacing(eyes),
    title: spacing(front),
    map: (spacing(env) * 560) / Math.min(width, height),
    road: (spacing(front) * 560) / Math.min(width, height),
  }).map(([k, p]) => {
    const id = 'grid' + uid + k;
    const scale =
      k === 'map' || k === 'road' ? 560 / Math.min(width, height) : k === 'face' || k === 'title' ? 1 : unit;
    const url = texture.get(Math.round((p / scale) * dpr * 2) / 2);
    css['--px-' + k] = p ? 'url(#' + id + ')' : 'none';
    if (!p || !url) {
      css['--px-' + k] = 'none';
      return null;
    }
    return (
      <filter key={id} id={id} colorInterpolationFilters="sRGB" x="-10%" y="-10%" width="120%" height="120%">
        <feImage href={url} x="0" y="0" width={8 * p} height={8 * p} preserveAspectRatio="none" />
        <feTile result="offsets" />
        <feDisplacementMap
          in="SourceGraphic"
          in2="offsets"
          scale={p * 2}
          xChannelSelector="R"
          yChannelSelector="G"
        />
        {options?.finish(k)}
      </filter>
    );
  });
  css['--px-bands'] = 'url(#bands' + uid + ')';
  return {
    style: css as CSSProperties,
    defs: (
      <svg aria-hidden width="0" height="0" style={{ position: 'absolute' }}>
        <defs>
          <filter id={'bands' + uid} colorInterpolationFilters="sRGB">
            <feComponentTransfer>
              <feFuncA type="discrete" tableValues="0 .075 .15 .23 .31 .4 .49 .57 .66 .74 .82 .9 1" />
            </feComponentTransfer>
          </filter>
          {defs}
        </defs>
      </svg>
    ),
  };
}

export function useViewport() {
  const size = () => [innerWidth, innerHeight, devicePixelRatio];
  const [viewport, set] = useState(size);
  useLayoutEffect(() => {
    const resize = () => set(size());
    window.addEventListener('resize', resize);
    return () => window.removeEventListener('resize', resize);
  }, []);
  return viewport;
}
