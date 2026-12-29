import { useLayoutEffect, useState } from 'react';
import { finish } from './Hard';
import { grids, useGrid, type Grid } from '../../components/pixel/Grid';
// Sibling of the isolated review app. Portalled portraits share this document.
// No filter is applied to a board, label, Rive surface or action.
export function ReviewEyes() {
  const [[w, h, dpr], set] = useState([innerWidth, innerHeight, devicePixelRatio]);
  useLayoutEffect(() => {
    const change = () => set([innerWidth, innerHeight, devicePixelRatio]);
    window.addEventListener('resize', change);
    return () => window.removeEventListener('resize', change);
  }, []);
  const q = new URLSearchParams(location.search).get('pixelArt');
  const grid = (Object.keys(grids) as Grid[]).find((k) => k === q) ?? 'fine';
  const method = new URLSearchParams(location.search).get('method') || 'A';
  const { defs, style } = useGrid(w, h, dpr, 'original', 'original', grid, {
    integer: method !== 'A',
    finish: (k) => finish(method, k),
  });
  return (
    <>
      {defs}
      {grid !== 'original' && (
        <style>
          {'body :is(.character-art,.royal-crown,.inferno-open,.inferno-fire img){filter:' +
            style['--px-face' as keyof typeof style] +
            '}'}
        </style>
      )}
    </>
  );
}
