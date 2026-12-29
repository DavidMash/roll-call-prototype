import { stamp, atlas } from './sprites';

// Span silhouettes hide the gear behind each moving prop. Dimensions are local
// two-unit cells, relative to the original animation pivots.
function silhouette(rows: number[][]) {
  return stamp(
    rows.flatMap(([top, bottom, left, right]) =>
      Array.from({ length: bottom - top + 1 }, (_, i) => [left, top + i, right, top + i]),
    ),
  );
}
const bag = silhouette([
  [-64, -60, -13, 6],
  [-59, -56, -11, 4],
  [-55, -49, -9, 3],
  [-48, -46, -10, 6],
  [-45, -42, -13, 10],
  [-41, -37, -16, 15],
  [-36, -32, -19, 18],
  [-31, -26, -21, 20],
  [-25, -20, -23, 22],
  [-19, -8, -25, 24],
  [-7, -5, -23, 22],
  [-4, -3, -20, 19],
  [-2, -1, -16, 14],
]);
const seam = stamp([
  [-9, -52, -14, -60, -14, -64, -8, -63, -4, -66, 0, -63, 7, -64, 6, -60, 3, -53],
  [-8, -61, -5, -54],
  [-9, -49, -14, -44, -19, -37, -22, -28, -26, -17, -26, -9, -24, -5, -18, -2, -9, 0, 10, 0, 19, -2, 23, -4],
  [-6, -48, -8, -43, -13, -39],
  [-21, -8, -16, -6, -11, -6],
  [-2, -48, 4, -44, 7, -40],
]);
const rim = stamp([
  [-9, -52, -5, -51, 3, -52],
  [-9, -49, -3, -48, 4, -50, 8, -53, 11, -52, 10, -49, 5, -49, 10, -44, 11, -39],
  [4, -48, 14, -42, 19, -36, 22, -28, 25, -18, 25, -9, 22, -4],
  [17, -16, 15, -10, 10, -7],
]);
const pages = stamp([
  [-8, -3, 8, -3],
  [-5, -29, 7, -29],
  [-5, -8, 7, -8],
  [-10, -26, -7, -26],
  [-10, -11, -7, -11],
]);
const handle = stamp([[-2, -9, -2, -39, 0, -41, 2, -40, 2, -9]]);
const bark = stamp([
  [-19, -3, 18, 6, 21, 6, 22, 4, 22, 1, 19, -1, -18, -10, -21, -9, -23, -6, -22, -4, -19, -3],
  [-19, -3, -16, -5, -16, -8, -18, -10],
  [-13, -6, -5, -4],
  [10, 1, 17, 3],
]);
const wood = stamp(Array.from({ length: 6 }, (_, i) => [-19, i - 9, 20, i]));
export function NativeGear() {
  return (
    <g stroke="none" fill="#090604" shapeRendering="crispEdges">
      <g data-object="sack" style={{ transformOrigin: '0 0' }}>
        <path d={bag} />
        <path fill="#c4925f" d={seam} />
        <path fill="#ffbd68" d={rim} />
      </g>
      <g data-object="book" transform="translate(-66 5) rotate(17)">
        <path d="M-20 -64H20V0H-20Z" />
        <path d={atlas.book} fill="#879fa6" />
        <path d={pages} fill="#c8b79b" />
      </g>
      <g data-object="hammer" transform="translate(66 7) rotate(-22)">
        <path d="M-4 -80H4V-12H-4Z" fill="#291609" />
        <path d={handle} fill="#c69056" />
        <path d="M-24 -22H26V-2H-24Z" fill="#100c09" />
        <path d={atlas.hammer} fill="#a2a9ae" />
        <path d="M4 -76H6V-22H4Z M16 -22H26V-2H16V-4H24V-20H16Z" fill="#ffd495" />
      </g>
    </g>
  );
}
export function NativeLogs() {
  return (
    <g data-object="logs" stroke="none" shapeRendering="crispEdges">
      {[1, -1].map((x) => (
        <g key={x} transform={'translate(0 4) scale(' + x + ' 1)'}>
          <path fill="#170a04" d={wood} />
          <path fill="#b3693c" d={bark} />
          <path fill="#ffb45c" d="M-42 -14H-36V-10H-42Z M-30 -18H-16V-16H-30Z" />
        </g>
      ))}
    </g>
  );
}
