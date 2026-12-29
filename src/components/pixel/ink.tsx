import { createContext, useContext } from 'react';
import { stamp } from './sprites';
export const Hybrid = createContext(false);
export const useHybrid = () => useContext(Hybrid);
// Bit rows, seven columns. Native words inherit the living mark's color and motion.
const face: Record<string, number[]> = {
  R: [126, 127, 99, 99, 127, 126, 108, 102, 103, 99],
  O: [62, 127, 99, 99, 99, 99, 99, 99, 127, 62],
  L: [96, 96, 96, 96, 96, 96, 96, 96, 127, 127],
  C: [62, 127, 99, 96, 96, 96, 96, 99, 127, 62],
  A: [28, 62, 54, 99, 99, 127, 127, 99, 99, 99],
  I: [127, 127, 12, 12, 12, 12, 12, 12, 127, 127],
  N: [99, 115, 115, 123, 107, 111, 103, 103, 99, 99],
  F: [127, 127, 96, 96, 124, 124, 96, 96, 96, 96],
  E: [127, 127, 96, 96, 124, 124, 96, 96, 127, 127],
};
function word(text: string) {
  return stamp(
    [...text].flatMap((letter, i) =>
      face[letter].flatMap((row, y) =>
        Array.from({ length: 7 }, (_, x) => x)
          .filter((x) => row & (64 >> x))
          .map((x) => [i * 9 + x, y, i * 9 + x, y]),
      ),
    ),
    1,
  );
}
export const words = Object.fromEntries(['ROLL', 'CALL', ...Object.keys(face)].map((x) => [x, word(x)]));
export function finish(layer: string, preserve = true) {
  // SourceGraphic is an isolated material. Leave environmental fades and road dashes alone.
  if (layer === 'land' || layer === 'road') return null;
  const thin = preserve && ['gear', 'watch', 'map', 'face'].includes(layer);
  return (
    <feComponentTransfer>
      <feFuncA type="discrete" tableValues={thin ? '0 1 1' : '0 1'} />
    </feComponentTransfer>
  );
}
