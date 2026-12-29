import {useHybrid} from '../components/pixel/ink';
import {atlas} from '../components/pixel/sprites';
import '../components/roadArt.css';
import { CastleFire, Site } from '../components/TrailArt';
import type { Trail } from '../components/fireTrail';
import { useId } from 'react';
import { Fire, icons } from '../components/WorldMap';
import { campfires } from '../components/mapLandscape';
import { distance, type Point } from '../game/worldMap';
import { point, type departure } from './departure';
const loc = ([x, y]: Point) => 'translate(' + (72 + x * 52) + ' ' + (488 - y * 52) + ')';
function Origin() {
  const id = useId();
  return (
    <g data-origin="" stroke="none">
      <defs>
        <radialGradient id={id}>
          <stop stopColor="#ff8f22" stopOpacity=".48" />
          <stop offset="1" stopColor="#ff690a" stopOpacity="0" />
        </radialGradient>
      </defs>
      <circle r="39" fill={'url(#' + id + ')'} />
      <path d="M-17 7L15 18M-15 18L17 7" stroke="#301807" strokeWidth="7" strokeLinecap="round" />
      <path d="M-17 7L15 18M-15 18L17 7" stroke="#ffad61" strokeWidth="3.6" strokeLinecap="round" />
      <g className="ember">
        <path fill="#ff6624" d="M-10 9L-14-5L-7 0L-3-21L4-9L10-14L13 1L8 9Z" />
        <path fill="#ffdf55" d="M-6 9L-6-2L-2 1L1-10L7 3L5 9Z" />
      </g>
      {[-11, 3, 11].map((x, i) => (
        <rect
          key={x}
          x={x}
          y={-16 - i * 3}
          width="3"
          height="3"
          fill="#ffc46b"
          className="road-spark"
          style={{ animationDelay: -i * 0.39 + 's' }}
        />
      ))}
    </g>
  );
}
export const signs = {
  quest: ['??', '#fff5db'],
  merchant: ['$!', '#ffd452'],
  police: ['!!', '#ff625e'],
  failed: ['!!', '#ff625e'],
} as const;
export type Sign = keyof typeof signs;
export function RoadArt({
  view,
  step,
  t,
  damage,
  sign,
  pulse,
  trail,
  flag,
  highlight,
  logs,
}: {
  view: ReturnType<typeof departure>;
  step: number;
  t: number;
  damage: number[];
  sign?: Sign;
  pulse: number;
  trail?: Trail;
  flag?: boolean;
  highlight?: boolean;
  logs?: boolean;
}) {
  const native=useHybrid();
  const { map } = view;
  const { path } = map;
  const at = point(path[step - 1], path[step], t);
  return (
    <g data-travel={t} data-round={step}>
      {path.slice(1, step + 1).map((b, i) => {
        const a = path[i],
          len = distance(a, b) * 52,
          n = Math.max(3, Math.round((len - 54) / 16)),
          gap = (len - 54) / n;
        return (
          <g
            key={i}
            data-segment={i}
            transform={loc(a) + ' rotate(' + (Math.atan2(a[1] - b[1], b[0] - a[0]) * 180) / Math.PI + ')'}
            opacity={i === step - 1 ? 1 : 0.55}
            fill="currentColor"
            stroke="none"
          >
            {Array.from({ length: n }, (_, j) => {
              const x = 28 + j * gap;
              return (
                <rect
                  key={j}
                  x={x}
                  y="-2"
                  width={Math.max(0, Math.min(gap * 0.62, (i === step - 1 ? t : 1) * len - x))}
                  height="4"
                />
              );
            })}
          </g>
        );
      })}
      {path.map((p, i) => {
        const active = !trail?.final && i === step && t === 1,
          done = i < step,
          special = i === 3 || i === 6;
        return (
          <g
            data-location={i}
            data-active={active}
            key={i}
            transform={loc(p)}
            color={special && i === 3 ? '#ffe181' : active ? 'white' : done ? '#aabcc6' : 'var(--ink)'}
          >
            {!trail &&
              done &&
              i > 0 &&
              damage[i] > 0 &&
              campfires(map, i, damage[i]).map(([x, y], j) => (
                <g key={j} transform={'translate(' + x + ' ' + (y + 8) + ') scale(.85)'}>
                  <Fire index={j} />
                </g>
              ))}
            {trail && i === 6 && <CastleFire heat={trail.castle} flag={!!flag && trail.final} />}
            {trail && done ? (
              <g data-origin={i === 0 ? '' : undefined}>
                <Site
                  power={trail.sites[i]}
                  current={i === step - 1 && !trail.final}
                  t={t}
                  highlight={highlight}
                  logs={logs}
                />
              </g>
            ) : i === 0 ? (
              <Origin />
            ) : native && i===6 ? (
              <path className="road-glow" d={atlas.castle} stroke="none" fill={trail?.castle?'#fff4b7':'currentColor'} shapeRendering="crispEdges"/>
            ) : special ? (
              <path
                d={
                  i === 3
                    ? icons.treasury
                    : flag && trail?.final
                      ? icons.castle.split('M0 0V')[0]
                      : icons.castle
                }
                className="road-glow"
                stroke="currentColor"
                style={i === 6 && trail?.castle ? { stroke: '#fff4b7' } : undefined}
                strokeWidth="2.8"
              />
            ) : (
              <>
                <circle
                  r="21"
                  fill="#060a0c"
                  stroke="currentColor"
                  strokeDasharray={done ? '6 4' : undefined}
                  strokeWidth="2.6"
                />
                <text
                  y="9"
                  textAnchor="middle"
                  fontSize="26"
                  fontWeight="bold"
                  fill="currentColor"
                  stroke="none"
                >
                  {i}
                </text>
              </>
            )}
            {active && (
              <g className="road-glow">
                <circle r="30" />
                <path d="M-36 0H-26M26 0H36M0-36V-26M0 26V36" />
              </g>
            )}
          </g>
        );
      })}
      {sign ? (
        <g transform={loc(at)} data-sign={sign} color={signs[sign][1]} stroke="none">
          <circle r="21" fill="#06090b" />
          <circle r={17 + 4 * pulse} opacity={pulse * 0.6} fill="none" stroke="currentColor" />
          <text
            className="road-glow"
            textAnchor="middle"
            y="9"
            fontSize={24}
            letterSpacing={0.5}
            fontWeight="900"
            fill="currentColor"
          >
            {signs[sign][0]}
          </text>
        </g>
      ) : (
        t > 0.02 &&
        t < 0.98 && (
          <path transform={loc(at)} d="M0-7L7 0L0 7L-7 0Z" fill="white" stroke="none" className="road-glow" />
        )
      )}
    </g>
  );
}
