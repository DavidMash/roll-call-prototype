import { useId, useLayoutEffect, useRef, useState } from 'react';
import { Gear, Logs, Border, Eyes } from './Artwork';
import { drawFire } from './hearth';
import { campGround, names, sizes, type Fire } from './clearing';

import { Framing, type Edge, type Surround } from './Framing';
export type Props = {
  ceiling?: { current: number };
  children?: React.ReactNode;
  variant: keyof typeof sizes;
  sides: Edge[];
  uniform: boolean;
  surround: Surround;
  guides: boolean;
  moon: number;
  light: number;
  visible: boolean[];
  alt: boolean;
  eyes: number;
  scale: number;
  density: number;
  fire: Fire;
  zoom: number;
  blink: boolean;
  paused: boolean;
  frame: number;
};
export function Scene(p: Props) {
  const root = useRef<SVGSVGElement>(null),
    canvas = useRef<HTMLCanvasElement>(null),
    clock = useRef(p.frame);
  const [ratio, set] = useState(1);
  const id = useId().replace(/:/g, '');
  useLayoutEffect(() => {
    const observer = new ResizeObserver(([{ contentRect: r }]) => {
      if (r.height && r.width) set(r.width / r.height);
    });
    observer.observe(root.current!);
    return () => observer.disconnect();
  }, []);
  useLayoutEffect(() => {
    clock.current = p.frame;
  }, [p.frame]);
  useLayoutEffect(() => {
    const el = root.current!,
      ctx = canvas.current!.getContext('2d')!;
    const reflections = el.querySelectorAll<SVGGElement>('[data-reflection]');
    const glow = el.querySelector<SVGElement>('[data-light]')!,
      eyes = el.querySelectorAll<SVGGElement>('[data-eye]');
    let raf = 0,
      last = 0,
      active = true;
    function paint() {
      const t = clock.current;
      drawFire(ctx, t, p.fire, p.ceiling?.current);
      glow.style.opacity = String(
        Math.min(
          1,
          0.73 *
            p.fire.glow *
            sizes[p.variant] *
            (1 + p.fire.flicker * (Math.sin(t * 7) + Math.sin(t * 11) * 0.6)),
        ),
      );
      reflections.forEach(
        (node) => (node.style.opacity = String(Math.min(1, Number(glow.style.opacity) * 1.16))),
      );
      eyes.forEach((node) => {
        const i = Number(node.dataset.eye);
        const phase = (t + [2, 1, 9.4, 0.5][i]) % [5.9, 7.3, 10.8, 6.5][i];
        const lid =
          p.blink && phase < 0.16 + 0.02 * i ? Math.max(0.04, Math.abs(phase / (0.08 + 0.01 * i) - 1)) : 1;
        if (lid !== 1) node.setAttribute('transform', 'scale(1 ' + lid + ')');
        else if (node.hasAttribute('transform')) node.removeAttribute('transform');
      });
    }
    function tick(now: number) {
      if (!last || now - last >= 31) {
        if (last) clock.current += Math.min(100, now - last) / 1000;
        last = now;
        paint();
      }
      raf = requestAnimationFrame(tick);
    }
    function sync() {
      cancelAnimationFrame(raf);
      last = 0;
      if (active && !document.hidden && !p.paused) raf = requestAnimationFrame(tick);
    }
    let disposed = false;
    const io = new IntersectionObserver(([e]) => {
      if (!disposed) {
        active = e.isIntersecting;
        sync();
      }
    });
    io.observe(el);
    document.addEventListener('visibilitychange', sync);
    paint();
    if(p.paused && p.ceiling)queueMicrotask(()=>{if(!disposed)paint()});
    sync();
    return () => {
      disposed = true;
      active = false;
      cancelAnimationFrame(raf);
      io.disconnect();
      document.removeEventListener('visibilitychange', sync);
    };
  }, [p]);
  const w = Math.min(960, Math.max(560, ratio * 525)),
    h = w / ratio,
    mid = w / 2;
  const spread = Math.min(1, h / 465),
    s = sizes[p.variant] * spread;
  const ground = h * campGround(ratio),
    fy = ground + 15 * s,
    fx = 0.65 * w;
  const r = (p.moon === 6 ? 24 : 20) * spread;
  const terminator = [0, 0.85, 0.51, 0, -0.5, -0.86, -1][p.moon];
  const original = p.surround.frame === 'Original';
  const approach = p.surround.frame === 'F3' ? 0.024 : p.surround.frame === 'F1' ? -0.018 : 0;
  const low = (n: number, f: number) => ground - Math.max(n * spread, h * f);
  const positions = original
    ? [
        [0.206 * w, 0.344 * h, 0.56],
        [0.837 * w, 0.376 * h, 0.55],
        [0.48 * w, 0.297 * h, 0.81],
        [0.342 * w, 0.398 * h, 0.52],
      ]
    : [
        [w * (0.247 + approach), low(113 + 40 * Math.max(0, Math.min(1, (760 - w) / 160)), 0.151), 0.56],
        [w * (0.769 - approach), low(137, 0.178), 0.55],
        // Keep the highest watcher below the moon and stars on short landscape screens.
        [w * 0.499, Math.max(h * 0.275, low(226, 0.265)), 0.81],
        [w * 0.39, low(174, 0.185), 0.52],
      ];
  const stars = !original
    ? [
        [0.14, 0.118],
        [0.25, 0.065],
        [0.31, 0.181],
        [0.39, 0.113],
        [0.57, 0.046],
        [0.659, 0.154],
        [0.741, 0.089],
        [0.864, 0.146],
        [0.196, 0.211],
      ]
    : [
        [0.09, 0.15],
        [0.126, 0.28],
        [0.25, 0.095],
        [0.32, 0.24],
        [0.41, 0.12],
        [0.61, 0.218],
        [0.67, 0.1],
        [0.73, 0.23],
        [0.92, 0.13],
        [0.915, 0.307],
        [0.065, 0.44],
        [0.447, 0.469],
        [0.95, 0.29],
      ];
  return (
    <svg
      ref={root}
      className="clearing"
      role="img"
      aria-label="Moonlit clearing with a traveling sack and campfire"
      viewBox={'0 0 ' + w + ' ' + h}
      data-frame={p.surround.frame}
      data-variant={p.variant}
    >
      <defs>
        <radialGradient id={id + 'warm'}>
          <stop stopColor="#ff7c18" stopOpacity=".8" />
          <stop offset=".3" stopColor="#ed5606" stopOpacity=".35" />
          <stop offset=".67" stopColor="#ae3600" stopOpacity=".13" />
          <stop offset="1" stopColor="#ad3000" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={id + 'cool'}>
          <stop stopColor="#95caff" stopOpacity=".26" />
          <stop offset="1" stopColor="#407eda" stopOpacity="0" />
        </radialGradient>
      </defs>
      <g data-camp="">
        <g data-layer="night">
          {stars.map(([x, y], i) => (
            <rect
              key={i}
              x={x * w}
              y={y * h}
              width={i % 3 ? 2 : 3}
              height={i % 3 ? 2 : 3}
              fill="#bbdcff"
              opacity={0.38 + (i % 4) * 0.14}
            />
          ))}
          <g
            transform={'translate(' + mid + ' ' + h * 0.166 + ')'}
            opacity={Math.min(1, p.light * (p.moon === 6 ? 1 : 0.87))}
          >
            <circle r={r * 5} fill={'url(#' + id + 'cool)'} opacity={p.light * 0.72} />
            <path
              d={
                'M0 ' +
                -r +
                'A' +
                r +
                ' ' +
                r +
                ' 0 0 1 0 ' +
                r +
                'A' +
                Math.abs(terminator * r) +
                ' ' +
                r +
                ' 0 0 ' +
                (terminator < 0 ? 1 : 0) +
                ' 0 ' +
                -r
              }
              fill="#e3f2ff"
              style={{ filter: 'drop-shadow(0 0 4px #82baff)' }}
            />
          </g>
          {original &&
            p.sides.map((side, i) => (
              <g
                key={i}
                transform={
                  'translate(' +
                  (i ? w - 68 * s : 68 * s) +
                  ' ' +
                  (ground -
                    (w < 740 ? Math.max(126, Math.min(h * 0.182, 174)) * s : h * (i ? 0.106 : 0.132))) +
                  ') scale(' +
                  s +
                  ')'
                }
              >
                <Border
                  side={{ ...side, kind: side.kind === 'cactus' ? 'grass' : side.kind }}
                  uniform={p.uniform}
                  density={p.density}
                  mirror={!!i}
                />
              </g>
            ))}
        </g>
        {!original && <Framing config={p.surround} w={w} h={h} ground={ground} sides={p.sides} id={id} />}
        <g data-layer="hearth">
          <g data-light="">
            <circle cx={fx} cy={fy - 32 * s} r={p.fire.radius * s} fill={'url(#' + id + 'warm)'} />
            <ellipse
              cx={fx - 31 * s}
              cy={fy + 5 * s}
              rx={228 * s}
              ry={40 * s}
              fill={'url(#' + id + 'warm)'}
            />
          </g>
          <g
            stroke="#9e6034"
            strokeWidth="2"
            opacity=".6"
            fill="none"
            transform={'translate(' + mid + ' ' + ground + ') scale(' + s + ')'}
          >
            <path d="M-210 13h38m16 9h36m-57 10h13M-30 16h33m10 17h39m61 5h30m15-13h42M74 49h12" />
          </g>
          <g
            transform={'translate(' + w * 0.35 + ' ' + ground + ') scale(' + s + ')'}
            style={{ filter: 'drop-shadow(0 0 3px #c379374f)' }}
          >
            <Gear />
          </g>
          <g transform={'translate(' + fx + ' ' + fy + ') scale(' + s * p.zoom + ')'}>
            <Logs />
            <g data-flame="">
              <foreignObject x="-80" y="-236" width="160" height="240">
                <canvas ref={canvas} width="320" height="480" style={{ width: 160, height: 240 }} />
              </foreignObject>
            </g>
          </g>
        </g>
        <g data-layer="watchers">
          {positions.map(
            ([x, y, z], i) =>
              p.visible[i] && (
                <g
                  key={i}
                  opacity={Math.min(1, p.eyes * 0.74 * sizes[p.variant])}
                  transform={
                    'translate(' +
                    x +
                    ' ' +
                    y +
                    ') scale(' +
                    z * Math.min(p.scale, original ? 1.5 : w / 455) * spread +
                    ')'
                  }
                >
                  <g data-eye={i} aria-label={names[i]}>
                    {p.guides && (
                      <rect
                        x="-57"
                        y="-25"
                        width="114"
                        height="50"
                        stroke="white"
                        strokeDasharray="5 3"
                        fill="none"
                      />
                    )}
                    <Eyes index={i} alt={original ? p.alt : i === 1} />
                  </g>
                </g>
              ),
          )}
        </g>
      </g>
      {p.children}
    </svg>
  );
}
