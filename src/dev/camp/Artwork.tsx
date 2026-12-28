import { useId } from 'react';
import gaze from '../../assets/encounters/inferno-gaze.webp';
import { mapArt, grouped, broken, row } from '../../components/WorldMap';
import type { Side } from './clearing';

export function Border({
  side,
  mirror,
  density,
  uniform,
  ember,
}: {
  side: Side;
  mirror: boolean;
  density: number;
  uniform: boolean;
  ember: boolean;
}) {
  const { kind: k, level } = side;
  const inert = ['rock', 'peaks', 'water', 'pond'].includes(k);
  const color = inert
    ? '#6895ae'
    : side.district
      ? '#9286bb'
      : /pine|grass|reed|garden/.test(k)
        ? '#408b82'
        : '#7a899f';
  const path =
    (level === 3 && broken[k]) ||
    (uniform && k === 'houses' && side.district ? row : grouped[k] || mapArt[k]);
  const tall = /pine|watch|clock|mill|dead/.test(k);
  return (
    <g fill="none" stroke={color} strokeLinejoin="round" strokeLinecap="round">
      {Array.from({ length: density }, (_, i) => (
        <g
          key={i}
          transform={
            'translate(' +
            i * (mirror ? -1 : 1) * 46 +
            ' ' +
            i * 17 +
            ') scale(' +
            (i ? 1.05 : tall ? 2.54 : 2.25) +
            ')'
          }
        >
          <path
            d={path}
            opacity={(i ? 0.36 : 0.68) - level * 0.085}
            pathLength={100}
            strokeDasharray={level === 2 ? '42 5 53' : level === 3 && !broken[k] ? '22 8 32 6 32' : undefined}
            strokeWidth={i ? 1.24 : 0.84}
          />
        </g>
      ))}
      {!inert && (level || ember) ? (
        <path
          stroke="none"
          fill="#fa692f"
          d={
            'M-6 19h3v3h-3z' +
            (level ? 'M3 11h3v3h-3zM12 16h2v2h-2z' : '') +
            (level === 3 ? 'M-12 4h4v4h-4zM8 -5h2v2h-2z' : '')
          }
        />
      ) : null}
    </g>
  );
}

export function Gear() {
  return (
    <g strokeWidth="2.35" strokeLinejoin="round" strokeLinecap="round" fill="#090604">
      <g data-object="sack" style={{ transformOrigin: '0 0' }} stroke="#c4925f">
        <path d="M-18-104Q-33-119-28-127Q-16-123-11-129Q-5-135 1-125L15-128Q18-119 5-105L6-98C20-88 34-83 41-62S61-18 45-8Q30 4-17 0C-40 1-56-5-53-24Q-55-38-44-59Q-42-77-19-98Z" />
        <path
          fill="none"
          d="M-18-99Q-5-96 7-100M-18-104Q-5-101 6-105M-15-119L-10-105M-11-96Q-16-80-25-77M-3-96Q10-90 14-79M-43-14Q-33-9-22-12M32-32Q29-19 18-14"
        />
        <path
          stroke="#ffbd68"
          fill="none"
          d="M7-98C20-88 34-83 41-62S61-18 45-8M8-100q16-8 13 1q-3 6-13 0q12 7 13 20"
        />
      </g>
      <g data-object="book" transform="translate(-66 5) rotate(17)" stroke="#879fa6">
        <path d="M-21-5V-62Q-21-66-16-66H20V-9H-16Q-24-8-18-1H20V-8M-13-66V-10" />
        <path stroke="#c8b79b" strokeWidth="1.6" d="M-15-5H17M-10-58H14M-9-16H14M-20-53H-14M-20-20H-14" />
      </g>
      <g data-object="hammer" transform="translate(66 7) rotate(-22)" stroke="#c69056">
        <path d="M-5-14L-6-80Q-1-84 6-80L5-14Z" />
        <path d="M5-76V-20" stroke="#ffbc69" />
        <path
          stroke="#a2a9ae"
          fill="#100c09"
          d="M-25-22H-16L-12-19H12L16-22H25V-2H16L12-5H-12L-16-2H-25ZM-16-22V-2M16-22V-2"
        />
        <path stroke="#ffd495" d="M17-22H25V-2H17" />
      </g>
    </g>
  );
}

export function Logs() {
  return (
    <g data-object="logs" fill="#170a04" stroke="#b3693c" strokeWidth="2.2">
      {[-1, 1].map((d) => (
        <g key={d} transform={'scale(' + d + ' 1) rotate(-15)'}>
          <path d="M-41-9H39Q48-4 39 5H-41Z" />
          <ellipse cx="-41" cy="-2" rx="6" ry="7" />
          <path d="M-28-4H-6M9 0H28" stroke="#844125" />
          <path d="M-34-9H35" stroke="#ff9939" />
        </g>
      ))}
    </g>
  );
}

export function Eyes({ index, alt }: { index: number; alt: boolean }) {
  const tint = useId().replace(/:/g, '');
  if (index === 2)
    return (
      <g filter={'url(#' + tint + ')'} transform="translate(-56 -21) scale(.128)">
        <defs>
          <filter id={tint} colorInterpolationFilters="sRGB">
            <feColorMatrix values="1.35 0 0 0 0   0 .39 0 0 0   .17 0 .4 0 0   0 0 0 1 0" />
          </filter>
        </defs>
        <image href={gaze} width="878" height="330" />
        <ellipse cx="247" cy="255" rx="13" ry="38" fill="#241415" />
        <ellipse cx="647" cy="180" rx="13" ry="43" fill="#241415" />
      </g>
    );
  const ink = ['#54e8ff', '#ffdb47', '', '#ff852d'][index];
  return (
    <g fill={ink}>
      {[-1, 1].map((d) => (
        <g key={d} transform={'scale(' + d + ' 1)'}>
          {index === 0 ? (
            <>
              <path d="M9-3Q26-11 48-5Q38 12 14 6Z" />
              {alt && <circle cx="28" r="21" fill="none" stroke={ink} strokeWidth="2" />}
            </>
          ) : index === 1 ? (
            <path d={d === 1 ? 'M9 0Q22-12 48-11Q41 8 14 6Z' : 'M10 1Q27-6 47-4Q35 11 16 6Z'} />
          ) : (
            <path d={alt ? 'M9 2L47-10L43 5L13 9Z' : 'M9-2L46-10V3L39 8H13Z'} />
          )}
          <ellipse cx="24" cy="0" rx="4" ry="8" fill="black" />
          {index === 1 && alt && d === 1 && (
            <path d="M8-7Q23-25 48-18" fill="none" stroke={ink} strokeWidth="3" />
          )}
        </g>
      ))}
    </g>
  );
}
