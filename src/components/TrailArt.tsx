import { useHybrid } from './pixel/ink';
import { atlas } from './pixel/sprites';
import { useId } from 'react';
import type { Trail } from './fireTrail';
import './trail.css';

// All emissions are fixed geometry. No per-landmark clocks or particle queues.
export function Firelight({ trail }: { trail: Trail }) {
  const heat = Math.min(1, trail.affected / 16);
  return (
    <g stroke="none" opacity={heat}>
      {trail.affected > 3 &&
        Array.from({ length: 24 }, (_, i) => (
          <rect
            key={i}
            x={24 + ((i * 163) % 515)}
            y={38 + ((i * 83) % 489)}
            width="2.5"
            height="2.5"
            className="cinder"
            style={{ animationDelay: -i * 0.32 + 's' }}
            fill={i % 2 ? '#ff8743' : '#ff421b'}
          />
        ))}
    </g>
  );
}
export function Blaze({ heat, index = 0 }: { heat: number; index?: number }) {
  const id = useId();
  return (
    <g stroke="none" data-blaze={heat}>
      <defs>
        <radialGradient id={id}>
          <stop stopColor="#ff6417" stopOpacity=".55" />
          <stop offset=".44" stopColor="#f71e0b" stopOpacity=".2" />
          <stop offset="1" stopColor="#d80616" stopOpacity="0" />
        </radialGradient>
      </defs>
      <ellipse rx={23 + heat * 16} ry={25 + heat * 19} cy="-10" fill={'url(#' + id + ')'} />
      <g transform={'scale(' + [0, 0.53, 0.9, 1.24][heat] + ')'}>
        <g className="fire-tip" style={{ animationDelay: -index * 0.27 + 's' }}>
          <path
            fill={heat === 3 ? '#f42c19' : '#ff5f18'}
            d="M-10 0L-14-15L-7-9L-6-25L-2-20L3-36L8-13L13-20L11-4L6 1Z"
          />
          <path fill="#ff9d19" d="M-8 0L-9-12L-4-8L2-24L6-10L9-12L7 0Z" />
          <path fill="#fff097" d="M-4 0L0-12L4 0Z" />
        </g>
        {Array.from({ length: heat + 1 }, (_, j) => (
          <rect
            key={j}
            className="cinder"
            x={-10 + ((j * 17 + index * 9) % 21)}
            y={-21 - j * 5}
            width={3}
            height={3}
            fill={j % 2 ? '#ff5223' : '#ffd36b'}
            style={{ animationDelay: -j * 0.63 - index * 0.29 + 's' }}
          />
        ))}
        {heat > 1 && (
          <path
            d="M-6-39h7v7h-7zM3-51h5v5H3z"
            fill="#90716a"
            opacity=".45"
            className="wisp"
            style={{ animationDelay: -index * 0.44 + 's' }}
          />
        )}
      </g>
    </g>
  );
}
export function Site({
  power,
  current,
  t,
  highlight = true,
  logs = true,
}: {
  power: number;
  current: boolean;
  t: number;
  highlight?: boolean;
  logs?: boolean;
}) {
  const native = useHybrid();
  const alive = current ? Math.max(0, 1 - t * 3.6) : 0;
  return (
    <g data-site={power} data-current={current || undefined} stroke="none">
      {current && highlight && (
        <path
          d="M-24-8v-9h8M16-17h8v9M24 9v10h-8M-16 19h-8V9"
          fill="none"
          stroke="#fff7d1"
          strokeWidth="2.4"
        />
      )}
      {(logs || power || alive > 0) && (
        <g
          data-crossed={native || undefined}
          data-ash={(!power && !alive) || undefined}
          opacity={power || current ? 1 : 0.82}
        >
          {native ? (
            <g shapeRendering="crispEdges">
              <path fill="#867972" d={atlas.ash} />
              <path fill={power || alive ? '#ffb45c' : '#ceb6a4'} d={atlas.logs} />
            </g>
          ) : (
            <>
              <path
                fill="#867972"
                d="M-21 12h5v3h-5zM12 14h7v3h-7zM-5 14h8v3h-8zM-14-5h4v3h-4zM11-3h3v3h-3z"
              />
              <path
                d="M-15-1L15 13M15-1L-15 13"
                stroke={power || alive ? '#ffb45c' : '#ae9586'}
                strokeWidth="6"
                strokeLinecap="round"
              />
            </>
          )}
          <path d="M-15-1L15 13M15-1L-15 13" stroke="#352720" strokeWidth="2.5" />
        </g>
      )}
      {power || alive > 0 ? (
        <g transform={'translate(0 5) scale(1 ' + (power ? 1 : alive) + ')'} opacity={power ? 1 : alive}>
          <Blaze heat={current && alive > 0.5 ? 2 : power || 2} />
        </g>
      ) : null}
      {current && !power && t < 0.52 && (
        <path
          d="M-4 0h7v7h-7zM5-7h5v5H5zM-6-15h4v4h-4z"
          fill="#b9b6b1"
          transform={'translate(' + t * 20 + ' ' + (-7 - 60 * t) + ')'}
          opacity={0.67 * Math.sin((t / 0.52) * Math.PI)}
        />
      )}
    </g>
  );
}
export function CastleFire({ heat, flag }: { heat: number; flag: boolean }) {
  const native = useHybrid();
  return (
    <g data-castle={heat}>
      {heat > 0 && (
        <g transform="translate(-15 -9)">
          <Blaze heat={heat} />
        </g>
      )}
      {heat > 1 && (
        <g transform="translate(15 -9) scale(.78)">
          <Blaze heat={heat} index={3} />
        </g>
      )}
      {heat === 3 && (
        <g transform="translate(0 13) scale(.55)">
          <Blaze heat={2} />
        </g>
      )}
      {flag && (
        <g data-pennant="" stroke="none" fill="#ffe99a">
          <path d="M0-8V-57" stroke="#fff3bf" strokeWidth="2.6" />
          <g className="hoist">
            <path
              className="pennant"
              d={native ? atlas.pennant : 'M1-57L26-50L1-42Z'}
              stroke={native ? 'none' : '#fff9e0'}
              shapeRendering={native ? 'crispEdges' : undefined}
            />
          </g>
        </g>
      )}
    </g>
  );
}
