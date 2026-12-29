import {campGround} from './clearing'
import { useId } from 'react';
import { Eyes } from './Artwork';
import { roles, ease } from './discovery';

export function Awakening({ index: i, still }: { index: number; still: boolean }) {
  const id = useId().replace(/:/g, '');
  const color = roles[i][0];
  return (
    <g pointerEvents="none">
      <defs>
        <radialGradient id={id}>
          <stop stopColor={color} stopOpacity=".7" />
          <stop offset=".45" stopColor={color} stopOpacity=".22" />
          <stop offset="1" stopColor={color} stopOpacity="0" />
        </radialGradient>
      </defs>
      <g data-halo="">
        <circle r={i === 2 ? 132 : 79} fill={'url(#' + id + ')'} />
      </g>
      {!still && (
        <g data-burst="">
          {Array.from({ length: [10, 19, 52, 23][i] }, (_, j) => (
            <rect
              key={j}
              width={2 + (j % 4)}
              height={i === 3 ? 9 : 2 + (j % 4)}
              fill={i === 2 ? ['#ff1639', '#ff8124', '#ffe983'][j % 3] : j % 4 ? color : '#fff3b1'}
            />
          ))}
        </g>
      )}
      <g data-rise="">
        <g data-lids="">
          <Eyes index={i} alt={i === 1} />
        </g>
      </g>
    </g>
  );
}
function place(node: SVGElement, x: number, y: number, r = 0, s = 1, sy = s) {
  node.setAttribute(
    'transform',
    'translate(' + x + ' ' + y + ') rotate(' + r + ') scale(' + s + ' ' + sy + ')',
  );
}
export function director(stage: HTMLElement, i: number, still: boolean, react: boolean) {
  const svg = stage.querySelector('svg')!;
  const find = (q: string) => stage.querySelector<SVGElement>(q)!;
  const camp = find('[data-camp]'),
    fire = find('[data-flame]'),
    book = find('[data-object=book]'),
    hammer = find('[data-object=hammer]'),
    sack = find('[data-object=sack]');
  const halo = find('[data-halo]'),
    rise = find('[data-rise]'),
    lids = find('[data-lids]');
  const particles = stage.querySelectorAll<SVGElement>('[data-burst] rect');
  const pupils = Array.from(stage.querySelectorAll<SVGElement>('[data-eye] ellipse'), (node) => ({
    node,
    id: Number(node.closest('[data-eye]')!.getAttribute('data-eye')),
    mirror: node.parentElement?.getAttribute('transform')?.includes('scale(-1') ? -1 : 1,
  }));
  const name = find('h1'),
    copy = find('[data-service]');
  const inferno = i === 2;
  const firelit=stage.querySelectorAll<SVGElement>('[data-layer=hearth],[data-layer=surroundings]');
  const prop = [book, sack, fire, hammer][i];
  return (t: number) => {
    const { width: w, height: h } = svg.viewBox.baseVal;
    const s = Math.min(1, h / 465),
      ground = h * campGround(w/h);
    const at = (a: number, b: number) => ease(t, a, b);
    const pulse = (a: number, b: number, c: number, d: number) => at(a, b) - at(c, d);
    const lift = pulse(0.238, 0.405, 0.535, 0.64);
    const bounce = pulse(0.64, 0.665, 0.665, 0.7);
    const fade = at(0.635, 0.79);
    const ember = inferno ? pulse(0.19, 0.375, 0.47, 0.55) : 0;
    camp.style.opacity = String(1-fade);
    if(inferno)firelit.forEach(el=>el.style.opacity=String(1-ember*.9));
    const glow = pulse(inferno ? 0.365 : 0.12, 0.46, 0.52, 0.685);
    const color = roles[i][0];
    prop.style.filter = glow ? 'drop-shadow(0 0 ' + glow * 6 + 'px ' + color + ')' : '';
    let x = [-52, -6, 0, 90][i],
      y = [-48, -112, -12, 2][i];
    if (!still) {
      if (i === 0) {
        const jitter = Math.sin(t * 208) * pulse(0.14, 0.22, 0.23, 0.32);
        place(book, -66 + 15 * lift + jitter, 5 - 96 * lift - 6 * bounce, 17 - 20 * lift + jitter);
        y -= 96 * lift;
      } else if (i === 1) {
        const kick = pulse(0.12, 0.15, 0.15, 0.19) + 1.7 * pulse(0.205, 0.235, 0.235, 0.28);
        const shake = Math.sin(185 * t * t) * pulse(0.305, 0.41, 0.475, 0.525);
        const roll = kick * 3 + shake * 4 - 4 * lift;
        place(
          sack,
          shake * 3 + 39 * lift,
          -78 * lift - 4 * kick - 9 * bounce,
          roll,
          1 + bounce * 0.04,
          1 - bounce * 0.06,
        );
        place(book, -66 - 9 * lift, 5 - 3 * kick, 17 - 23 * lift - 2 * kick + 4 * bounce);
        place(hammer, 66 + 6 * lift, 7, -22 + 17 * lift + 3 * kick - 4 * bounce);
        x += roll * 1.8 + 39 * lift;
        y -= 78 * lift;
      } else if (inferno) {
        const flare = pulse(0.465, 0.531, 0.54, 0.68);
        place(fire, 0, 0, 0, 1 - 0.86 * ember + 0.27 * flare, 1 - 0.91 * ember + 1.02 * flare);
        fire.style.opacity = String(1 - 0.78 * ember);
        y -= 24 * flare;
      } else {
        const strike = pulse(0.416, 0.49, 0.54, 0.681);
        const up = pulse(0.212, 0.378, 0.422, 0.49);
        const recoil = pulse(0.49, 0.523, 0.523, 0.567);
        place(
          hammer,
          66 + 24 * strike - 20 * up,
          7 - 144 * up - 17 * recoil,
          -22 + 114 * up + 21 * strike + 6 * recoil + 3 * pulse(0.135, 0.17, 0.17, 0.22),
        );
        x -= 44 * up;
        y -= 144 * up;
      }
    }
    const ox = w * (inferno ? 0.65 : 0.35) + x * s,
      oy = ground + y * s;
    place(halo, ox, oy, 0, s);
    halo.style.opacity = String(glow * (inferno ? 1 : 0.64));
    if (react && !still)
      for (const { node, id, mirror } of pupils) {
        const look = pulse(0.155 + id * 0.039, 0.235 + id * 0.039, 0.59, 0.69);
        const dir = id === 1 || (id === 2 && i === 3) ? -1 : 1;
        place(node, mirror * dir * look * (id === 2 ? 12 : 5), look * (id === 2 ? 5 : 1.6));
      }
    const burst = at(0.48, 0.687);
    particles.forEach((node, j) => {
      node.style.opacity = String(pulse(0.477, 0.5, 0.536 + (j % 5) * 0.015, 0.68));
      if (!burst || burst === 1) return;
      const u = 1 - (1 - burst) ** 2;
      const angle = j * 2.39996;
      const dx = Math.sin(angle) * (i === 3 ? 94 : 64) * u;
      const dy = -(22 + ((j * 37) % 83)) * (inferno ? 2 : 1) * u + burst * burst * (inferno ? 40 : 64);
      place(
        node,
        w * (inferno ? 0.65 : 0.35) + s * ([-51, 29, 0, 90][i] + dx),
        ground + s * ([-147, -199, -10, 2][i] + dy),
        i === 3 ? dx : 0,
        s,
      );
    });
    const open = at(0.49, 0.58),
      drift = at(0.575, 0.82);
    const destY = h * (h > w ? 0.325 : 0.267);
    const sourceX = w * (inferno ? 0.65 : 0.35) + [-51, 29, 0, 89][i] * s;
    const sourceY = ground + [-148, -203, -92, -12][i] * s - 64 * s * at(0.485, 0.632);
    const size = (inferno ? 2.05 : 1.66) * s;
    const z = still ? 1 : drift;
    place(
      rise,
      sourceX + (w / 2 - sourceX) * z,
      sourceY + (destY - sourceY) * z,
      0,
      0.76 * s + (size - 0.76 * s) * z,
    );
    rise.style.opacity = String(open);
    place(lids, 0, 0, 0, 1, still ? 1 : Math.max(0.02, open));
    name.style.opacity = String(at(0.778, 0.88));
    copy.style.opacity = String(at(0.865, 0.99));
  };
}
