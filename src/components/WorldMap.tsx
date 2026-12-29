import {useHybrid} from './pixel/ink';
import {landmark} from './pixel/sprites';
import { useId } from 'react';
import { Blaze, Firelight } from './TrailArt';
import type { Trail } from './fireTrail';
import { type CSSProperties } from 'react';
import { guardian, type KingdomId } from '../game/kingdoms';
import { distance, type Feature, type Point, type geography } from '../game/worldMap';
import { scars, campfires } from './mapLandscape';
import './worldMap.css';

const hut = 'M-10 9V-3L0-12L10-3V9ZM-3 9V1H3V9M-13 0L0-12L13 0';
const flag = 'M0 12V-17L14-13L0-8M-6 12H6';
const tower = 'M-9 14V-6H9V14ZM-12-6L0-16L12-6ZM-3 14V6H3V14';
const tree = 'M0 16V-16M-8-4L0-13L8-4M-11 4L0-6L11 4M-13 11L0 1L13 11';
const wall = 'M-21 10V-9H-15V-3H-9V-9H-3V-3H3V-9H9V-3H15V-9H21V10Z';
const art: Record<Feature, string> = {
  pine: tree,
  pines: tree + 'M-18 11V-6M-24 5L-18-4L-13 3M18 11V-4M13 4L18-3L24 5',
  peaks: 'M-24 12L-6-17L12 12M5 1L12-10L25 12M-13-6L-7-2L-3-7L2-4',
  grass: 'M-12 4L-16-1M-9 4L-8-4M-5 4L-2 0M8-5L6-9M12-5L15-10',
  rock: 'M-16 7Q-23-1-11-4Q1-5 2 5L-2 7ZM6 5Q9-5 17 0L19 5Z',
  water: 'M-22 11L-9 1L6 1L20-14M-19 17L-6 7H10L24-7M-3 12H7M-15-5H-9',
  reeds: 'M-18 8H14M-9 13H21M-9 4V-11M-5 4L0-5M-13 4L-16-3',
  field: 'M-17-10H17V10H-17ZM-17 1L-7-10M-16 10L3-10M-6 10L13-10M4 10L17-4M14 10L17 7',
  mill: 'M-8 16L-4-3H4L8 16ZM0-4L-16-15L-13-18ZM0-4L12-19L15-16ZM0-4L17 7L14 10ZM0-4L-10 11L-14 8Z',
  barn: hut + 'M-9 9L-9-2H9V9M-9-2L9 9M9-2L-9 9',
  houses: 'M-21 9V-3L-12-11L-3-3V9ZM-14 9V1H-10V9M3 9V-3L12-11L21-3V9ZM10 9V1H14V9',
  prison: 'M-17 10V-9H17V10ZM-12-9V10M-6-9V10M0-9V10M6-9V10M12-9V10M-20-13H20',
  watch: tower + 'M-6-2H6M-13 14H13',
  wall,
  flag,
  gate: wall + 'M-5 10V2Q0-6 5 2V10',
  clock: 'M-10 18V-10L0-20L10-10V18ZM0-10A8 8 0 1 1-.1-10M0-7V-2L4 0M-4 18V10H4V18',
  gear: 'M-12 0A12 12 0 1 1-12 .1M-5 0A5 5 0 1 1-5 .1M0-12V-18M0 12V18M12 0H18M-12 0H-18M8 8L13 13M-8 8L-13 13M-8-8L-13-13M8-8L13-13',
  garden: 'M-17-12H17V12H-17ZM0-12V12M-17 0H17M-12-6H-5M5-6H12M-12 6H-5M5 6H12',
  dead: 'M0 14L-2 2L2-16M-2 2L-12-5L-11-13M0-3L10-7L14-14M-12-5L-17-6',
  ruin: 'M-14 10V-5L0-14L3-10M5-1L8 2L13-5V10ZM-7 10V0H-3',
  pond: 'M-20 3L-11-9L-4-5L10-12L19-4L11 8L-4 11ZM-11 1H0M3-3H9M0 5H6',
  barracks: 'M-20 10V-5L-14-11H15L21-5V10ZM-20-5H21M-14 0V6M-7 0V6M0 0V6M7 0V6M14 0V6',
  formation: 'M-16 12V-11L-8-7L-16-4M-4 12V-11L4-7L-4-4M8 12V-11L16-7L8-4M-20 12H14',
};
// Related silhouettes share a single local coordinate system and pen.
const cottage = 'M-6 7V-2L0-8L6-2V7ZM0 7V2';
const grouped: Partial<Record<Feature, string>> = {
  wall: 'M-20 10V-14H-17V-10H-13V-14H-9V10ZM-9-4H-5V1H1V-4H7V1H13V-4H20V10H-9M-17-5V0',
  gate: wall + 'M-1 10V6Q4-2 9 6V10',
  watch: tower + 'M-17 10V-2H-14V2H-9M9 2H14V-2H17V10H9M-17 10H-9',
  flag: 'M-7 11V-18L10-13L-7-8M-13 11H-1M2 12V4L9-2L16 4V12ZM9 12V8',
  mill: 'M-12 12L-9-3H-5L-2 12ZM-7-3L-17-12M-7-3L3-14M-7-3L3 6M-7-3L-17 7M3 12H17V0H6M7 12L17 2M13 12L17 8',
  barn: hut + 'M-9 9V-2H9V9M-9-2L9 9M9-2L-9 9M-17 9H-13M-17 4H-13M13 9H17M13 4H17',
  barracks: art.barracks + 'M-13-11V-19L-4-16L-13-14',
  houses: art.houses + 'M-3-6V-11L0-14L3-11V-6',
  prison: art.prison + 'M-20 13H20M-20-13V13M20-13V13',
  water: art.water + 'M-14-8V-15M-14-10L-19-14M-10-7V-11',
};
const row = cottage + 'M-21 7V-2L-15-8L-9-2V7ZM-15 7V2M9 7V-2L15-8L21-2V7ZM15 7V2';
const broken: Partial<Record<Feature, string>> = {
  pine: 'M0 16V-12M-8 0L0-7M0 3L10 11M-10 11L0 3',
  pines: 'M0 16V-9M0 1L10 11M-10 11L0 1M-18 11V0M18 11V-4M13 4L18-3',
  houses: 'M-21 9V-3L-15-9M-8-6L-3-3V9H-21M-14 9V1H-10V9M3 9V-3L12-11L21-3V2M21 9H3M10 9V1H14V9',
  wall: 'M-20 10V-14H-17V-10H-13L-9-5V10ZM-9-4H-5L-2 5M6 3L13 1V-4H20V10H-9',
  mill: 'M-12 12L-9-3H-5L-2 12ZM-7-3L-17-12M-7-3L-5-6M-7-3L3 6M-7-3L-17 7M3 12H17V4M7 12L12 7',
  field: 'M-17-10H-6M4-10H17V10H-17V-3M-16 10L-9 3M-6 10L1 3M7-3L13-10M4 10L17-4',
};
export function Fire({ index = 0 }: { index?: number }) {
  return (
    <g className="ember" style={{ animationDelay: -0.32 * index + 's' }}>
      <path d="M0 0Q-10-2-5-13L-3-9L1-21Q14-3 0 0Z" fill="#ff6726" />
      <path d="M0-1Q-4-3 1-11Q6-3 0-1" fill="#ffec78" />
    </g>
  );
}

export const icons = {
  castle: 'M-20 15V-13H-14V-7H-8V0H8V-7H14V-13H20V15ZM-6 15V8Q0-2 6 8V15M0 0V-21L11-17L0-13',
  treasury: 'M-17 13H17M-14 8H14M-11 5V-5M0 5V-5M11 5V-5M-18-9L0-18L18-9Z',
};
export { art as mapArt, grouped, broken, row };
const px = (x: number) => 72 + x * 52;
const loc = ([x, y]: Point) => `translate(${px(x)} ${px(8 - y)})`;
type Props = {
  baseline?: boolean;
  trail?: Trail;
  roadLayer?: React.ReactNode;
  map: ReturnType<typeof geography>;
  id: KingdomId;
  step: number;
  damage: number[];
  grid?: boolean;
  future?: boolean;
  instant?: boolean;
  merchant?: number;
  visited?: boolean;
  inspect?: (what: 'trial' | 'treasury') => void;
  treasury: string;
  scales: number[];
  treasuryColor: string;
  intensity?: number;
  classic?: boolean;
  chapter: number;
};
export function WorldMap({
  map,
  roadLayer,
  baseline,
  trail,
  id,
  step,
  damage: evidence,
  scales,
  treasuryColor,
  intensity = 1.2,
  classic = false,
  grid,
  future,
  instant,
  merchant,
  visited,
  inspect,
  treasury,
  chapter,
}: Props) {
  const hybrid=useHybrid();
  const glow = useId();
  const { path, scenery } = map;
  const g = guardian(id);
  const damage = chapter === 1 ? [] : evidence;
  const hits = trail?.marks ?? scars(map, damage, step, chapter);
  const background = intensity
    ? `radial-gradient(circle at 24% 74%, color-mix(in srgb, ${treasuryColor} ${13 * intensity}%, transparent), transparent 43%), radial-gradient(circle at 78% 22%, color-mix(in srgb, ${g.primary} ${14 * intensity}%, transparent), transparent 42%), #090d10`
    : undefined;
  const from = path[Math.max(0, step - 1)],
    to = path[step];
  return (
    <div
      className={'atlas' + (trail && !baseline ? ' wildfire' : '') + (classic ? '' : ' landscape') + (instant ? ' atlas-static' : '')}
      role="group"
      data-testid="run-map-track"
      data-chapter={chapter}
      data-slot-count={path.length}
      aria-label={g.name + ' route'}
      style={{ background, '--ink': g.primary, '--shade': g.secondary } as CSSProperties}
    >
      <svg viewBox="0 0 560 560" aria-hidden="true">
        <path className="atlas-corners" d="M12 44V12H44M516 12H548V44M548 516V548H516M44 548H12V516" />
        {grid && gridLines()}
        {trail && <Firelight trail={trail} />}
        {trail && !baseline && trail.affected >= 3 && <g stroke="none" opacity={Math.min(.85,trail.affected/18)}>
          <defs><radialGradient id={glow}>
            <stop stopColor="#ff6624" stopOpacity=".34"/>
            <stop offset=".42" stopColor="#cd1020" stopOpacity=".24"/>
            <stop offset="1" stopColor="#740017" stopOpacity="0"/>
          </radialGradient></defs>
          {scenery.map(({at},i)=>trail.marks[i]>0 &&
            <ellipse key={i} transform={loc(at)} rx={87+i*37%45} ry={72+i*17%41}
              opacity={trail.marks[i]===4?.42:.91} fill={'url(#'+glow+')'}/>)}
        </g>}
        {scenery.map(({ at, kind, district }, i) => {
          const level = hits[i];
          const scale = scales[i];
          const shape = classic
            ? art[kind]
            : id === 'hypnotized' && kind === 'houses' && district
              ? row
              : (grouped[kind] ?? art[kind]);
          const snapped = level >= 3 && !(id === 'hypnotized' && kind === 'houses') && broken[kind];
          return (
            <g
              key={i}
              transform={loc(at)}
              data-reflected={trail?.warmth[i] || undefined}
              data-feature={kind}
              data-scar={level || undefined}
            >
              {hybrid ? <g className={'terrain '+(district?'capital ':'')+(level?'scorched':'')} transform={'scale('+scale+')'}>
                <path shapeRendering="crispEdges" stroke="none" fill="var(--terrain-ink)" d={landmark(kind,level)} />
              </g> : <path
                className={'terrain ' + (district ? 'capital ' : '') + (level ? 'scorched' : '')}
                transform={'scale(' + scale + ')'}
                style={{ strokeWidth: 1.7 / scale }}
                d={snapped || shape}
                pathLength={100}
                strokeDasharray={
                  level === 2 ? '42 4 54' : level >= 3 && !snapped ? '22 8 32 6 32' : undefined
                }
              />}
              {!hybrid && trail && !baseline && level === 4 && snapped &&
                <path d={shape} transform={'scale(' + scale + ')'} fill="none" stroke="#b89985"
                  opacity=".38" strokeWidth={1.45/scale} pathLength="100" strokeDasharray="8 13 6 19 12 17 8 17" />}
              {trail && level === 4 && <path d="M-12 9h4m7 1h3m7-4h3" stroke="#dc5925" />}
              {trail && level > 0 && level < 4 && (
                <g
                  transform={
                    'translate(0 ' +
                    (['wall', 'watch', 'prison', 'gate', 'barn', 'houses', 'barracks', 'mill'].includes(kind)
                      ? -3
                      : 10) +
                    ') scale(.72)'
                  }
                >
                  <Blaze heat={level} index={i} />
                </g>
              )}
              {!trail && level > 0 && (
                <g transform={'translate(0 8) scale(' + (level === 3 ? 0.85 : 0.58) + ')'}>
                  {level === 3 && <path stroke="#fc9342" d="M-17 4l3-3m17-14 3-4m6 17 5 3" />}
                  <Fire index={i % 4} />
                </g>
              )}
            </g>
          );
        })}

        {roadLayer ?? (
          <>
            {path.slice(1).map((b, i) => {
              if (i >= step && !future) return null;
              const a = path[i],
                len = distance(a, b) * 52,
                n = Math.max(3, Math.round((len - 54) / 16));
              return (
                <g
                  key={i}
                  data-segment={i}
                  className={i === step - 1 ? 'traveling' : i < step ? 'traveled' : 'forecast'}
                  transform={
                    loc(a) + ' rotate(' + (Math.atan2(a[1] - b[1], b[0] - a[0]) * 180) / Math.PI + ')'
                  }
                >
                  {Array.from({ length: n }, (_, k) => (
                    <rect
                      key={k}
                      x={28 + (k * (len - 54)) / n}
                      y="-2"
                      width={((len - 54) / n) * 0.62}
                      height="4"
                      style={{ animationDelay: 0.12 + (k / n) * 1.05 + 's' }}
                    />
                  ))}
                </g>
              );
            })}
            {path.map((p, i) => (
              <g key={i} transform={loc(p)}>
                {i === step - 1 && <circle className="departure" r="27" />}
                {i === step && (
                  <g className="arrival">
                    <circle r="30" />
                    <path d="M-36 0H-26M26 0H36M0-36V-26M0 26V36" />
                  </g>
                )}
                {i < step && damage[i] > 0 && (
                  <g data-damage={damage[i]}>
                    {campfires(map, i, damage[i]).map(([x, y], k) => (
                      <g key={k} transform={`translate(${x} ${y + 8}) scale(.85)`}>
                        <Fire index={k} />
                      </g>
                    ))}
                  </g>
                )}
              </g>
            ))}
            <g transform={loc(to)}>
              <g
                className="traveler"
                style={
                  {
                    '--dx': (from[0] - to[0]) * 52 + 'px',
                    '--dy': (to[1] - from[1]) * 52 + 'px',
                  } as CSSProperties
                }
              >
                <path d="M0-9L9 0L0 9L-9 0Z" />
              </g>
            </g>
          </>
        )}
      </svg>
      {!roadLayer &&
        path.map(([x, y], i) => {
          const special = i === 2 ? 'treasury' : i === 5 ? 'trial' : null;
          const name =
            i === 2
              ? treasury + ' Treasury'
              : i === 5
                ? g.king + ' · ' + g.trialName + ' · Flame reward'
                : 'Round ' + (i + 1);
          const status = i === step ? 'current destination' : i < step ? 'completed' : 'upcoming';
          const title =
            name +
            ', ' +
            status +
            (i < step && damage[i]
              ? ', ' + ['', 'light', 'moderate', 'heavy'][damage[i]] + ' fire damage'
              : '') +
            (merchant === i ? (visited ? ', Merchant visited' : ', upcoming Merchant') : '');
          const Tag = special && inspect ? 'button' : 'div';
          return (
            <Tag
              key={i}
              style={{ left: px(x) / 5.6 + '%', top: px(8 - y) / 5.6 + '%' }}
              className={'atlas-stop ' + (special ?? '')}
              data-state={status}
              data-testid={'chapter-map-node-' + i}
              role={Tag === 'div' ? 'img' : undefined}
              aria-current={step === i ? 'step' : undefined}
              aria-label={title}
              title={title}
              aria-haspopup={special && inspect ? 'dialog' : undefined}
              onClick={special && inspect ? () => inspect(special) : undefined}
            >
              {special ? (
                <svg viewBox="-25 -25 50 50">
                  <path d={icons[i === 2 ? 'treasury' : 'castle']} />
                </svg>
              ) : (
                i + 1
              )}
              {merchant === i && (
                <span data-testid="map-merchant" className="atlas-shop">
                  {visited ? '✓' : 'M'}
                </span>
              )}
            </Tag>
          );
        })}
    </div>
  );
}
function gridLines() {
  return Array.from({ length: 9 }, (_, i) => (
    <path key={i} stroke="#fff" opacity=".18" d={`M72 ${px(i)}h416M${px(i)} 72v416`} />
  ));
}
