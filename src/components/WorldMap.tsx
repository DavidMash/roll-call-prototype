import type { CSSProperties } from 'react';
import { guardian, type KingdomId } from '../game/kingdoms';
import { distance, type Feature, type Point, type geography } from '../game/worldMap';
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
const icons = {
  castle: 'M-20 15V-13H-14V-7H-8V0H8V-7H14V-13H20V15ZM-6 15V8Q0-2 6 8V15M0 0V-21L11-17L0-13',
  treasury: 'M-17 13H17M-14 8H14M-11 5V-5M0 5V-5M11 5V-5M-18-9L0-18L18-9Z',
};
const px = (x: number) => 72 + x * 52;
const loc = ([x, y]: Point) => `translate(${px(x)} ${px(8 - y)})`;
type Props = {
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
  chapter: number;
};
export function WorldMap({
  map,
  id,
  step,
  damage,
  grid,
  future,
  instant,
  merchant,
  visited,
  inspect,
  treasury,
  chapter,
}: Props) {
  const { path, scenery } = map;
  const g = guardian(id);
  const from = path[Math.max(0, step - 1)],
    to = path[step];
  return (
    <div
      className={'atlas' + (instant ? ' atlas-static' : '')}
      role="group"
      data-testid="run-map-track"
      data-chapter={chapter}
      data-slot-count="6"
      aria-label={g.name + ' route'}
      style={{ '--ink': g.primary, '--shade': g.secondary } as CSSProperties}
    >
      <svg viewBox="0 0 560 560" aria-hidden="true">
        <path className="atlas-corners" d="M12 44V12H44M516 12H548V44M548 516V548H516M44 548H12V516" />
        {grid && gridLines()}
        {scenery.map(({ at, kind, district }, i) => {
          const hit = path.findIndex(
            (p, j) => j < step && damage[j] >= 2 && distance(p, at) < (damage[j] === 3 ? 1.94 : 1.55),
          );
          return (
            <g
              key={i}
              transform={loc(at)}
              className={'terrain ' + (district ? 'capital' : '') + (hit >= 0 ? ' charred' : '')}
            >
              <path
                d={
                  hit < 0
                    ? art[kind]
                    : ['pines', 'pine', 'dead'].includes(kind)
                      ? 'M0 13V-5L3-8M0 3L-7-1'
                      : 'M-14-1V9H10V2M-7 9V3H-3'
                }
              />
              {hit >= 0 && <path stroke="#ff953e" d="M-15-4L-12-8M6-4L13-6M15 3H18" />}
            </g>
          );
        })}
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
              transform={loc(a) + ' rotate(' + (Math.atan2(a[1] - b[1], b[0] - a[0]) * 180) / Math.PI + ')'}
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
                {[-15, 2, 18, -3].slice(0, [0, 1, 2, 4][damage[i]]).map((x, k) => (
                  <g key={k} transform={`translate(${x} ${k === 3 ? -39 : -22})`}>
                    <g className="ember" style={{ animationDelay: -0.32 * k + 's' }}>
                      <path d="M0 0Q-10-2-5-13L-3-9L1-21Q14-3 0 0Z" fill="#ff6726" />
                      <path d="M0-1Q-4-3 1-11Q6-3 0-1" fill="#ffec78" />
                    </g>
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
              { '--dx': (from[0] - to[0]) * 52 + 'px', '--dy': (to[1] - from[1]) * 52 + 'px' } as CSSProperties
            }
          >
            <path d="M0-9L9 0L0 9L-9 0Z" />
          </g>
        </g>
      </svg>
      {path.map(([x, y], i) => {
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
          (i < step && damage[i] ? ', ' + ['', 'light', 'moderate', 'heavy'][damage[i]] + ' fire damage' : '') +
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
