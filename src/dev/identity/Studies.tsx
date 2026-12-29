import { memo, useMemo, useRef, useLayoutEffect, type ComponentProps } from 'react';
import { LandingScreen } from '../../components/LandingScreen';
import {Mark, OpeningMark} from '../../components/OpeningMark';
import { WorldMap } from '../../components/WorldMap';
import { fireTrail } from '../../components/fireTrail';
import { InfernoEyes, HexerEyes } from '../../components/EncounterEyes';
import { RoadArt } from '../RoadArt';
import { Scene } from '../camp/Scene';
import { clearing } from '../camp/clearing';
import { Celebration } from '../Celebration';
import type { Scene as Location } from '../conquest';
import { hearth, ramp } from './palette';

const noop = () => {};
type Landing = ComponentProps<typeof LandingScreen>;
const Home = memo(function Home({ start }: { start: () => void }) {
  return (
    <div className="id-home">
      <LandingScreen
        records={{ highestScore: null, furthestRoundReached: null } as Landing['records']}
        daily={{
          phase: 'signed-out',
          message: null,
          status: null,
          conflict: null,
          refresh: async () => {},
          chooseLocal: async () => false,
          chooseCloud: async () => false,
        }}
        accountId={null}
        admin={false}
        resumableRun={null}
        freePlayChoice={false}
        scenarioChoice={false}
        onDaily={noop}
        onContinue={noop}
        onNewRun={start}
        onScenarios={noop}
        onDiceAnimationTester={noop}
        onOpenPlayer={noop}
      />
    </div>
  );
});

const MapView = memo(function MapView({
  s,
  t,
  still,
  step,
}: {
  s: Location;
  t: number;
  still: boolean;
  step: number;
}) {
  const trail = fireTrail(s.view.map, s.bands, step);
  return (
    <div className="id-map">
      <WorldMap
        {...s.view}
        id={s.id}
        chapter={s.chapter}
        treasury={s.bank.name}
        treasuryColor={s.bank.primary}
        step={step}
        trail={trail}
        damage={s.bands}
        instant={still}
        roadLayer={<RoadArt view={s.view} step={step} t={t} damage={s.bands} trail={trail} logs pulse={0} />}
      />
    </div>
  );
});
function Opening({
  ms,
  duration,
  s,
  still,
  start,
}: {
  ms: number;
  duration: number;
  s: Location;
  still: boolean;
  start: () => void;
}) {
  const x = ms / duration;
  return (
    <>
      {x < 0.18 && (
        <div className="id-layer" inert style={{ opacity: 1 - ramp(x, 0, 0.16) }}>
          <Home start={start} />
        </div>
      )}
      <OpeningMark x={x} still={still}/>
      {x >= 1 && (
        <div className="id-layer" style={{ opacity: ramp(ms - duration, 0, 440) }}>
          <MapView
            s={s}
            t={still ? Number(ms >= duration + 1680) : ramp(ms - duration, 650, 1680)}
            still={still}
            step={1}
          />
        </div>
      )}
    </>
  );
}
const Victory = memo(function Victory({
  s,
  ms,
  still,
  paused,
}: {
  s: Location;
  ms: number;
  still: boolean;
  paused: boolean;
}) {
  return (
    <div className="cq-stage">
      <Celebration
        s={s}
        t={ms}
        variant="C"
        flag="B"
        dim={60}
        local
        still={still}
        paused={paused}
        skip={noop}
        onContinue={noop}
      />
    </div>
  );
});
type Props = {
  view: string;
  s: Location;
  ms: number;
  duration: number;
  still: boolean;
  paused: boolean;
  start: () => void;
  level: number;
  colors: string[];
  scale: number;
  watchers: number;
  moon: number;
};
// Keep Scene's own bounded paint loop and visibility observer across palette ticks.
const StableScene = memo(Scene);
function Clearing({ s, ms, paused, still, level, colors, scale, moon, view, watchers }: Props) {
  const next = hearth(level, colors, scale);
  const fire = useRef(next);
  useLayoutEffect(() => {
    Object.assign(fire.current, next);
  }, [next]);
  const frame = paused || still ? ms : 0;
  const props = useMemo<ComponentProps<typeof Scene>>(
    () => ({
      variant: 'B',
      sides: clearing(s.view.map, 3),
      uniform: s.id === 'hypnotized',
      guides: false,
      surround: { frame: 'F2', reach: 1, ambient: 1.15, fuller: true, shade: 1, warmth: 1, ink: s.g.primary },
      moon,
      light: 1,
      visible: [0, 1, 2, 3].map((i) => view === 'camp' && i < watchers),
      alt: false,
      eyes: 1,
      scale: 1,
      density: 1,
      fire: paused || still ? next : fire.current,
      zoom: 1,
      blink: !still,
      paused: paused || still,
      frame: frame / 1000,
    }),
    [s, paused, still, frame, watchers, moon, view],
  );
  return <StableScene {...props} />;
}
export function Study({
  view,
  s,
  ms,
  duration,
  still,
  paused,
  start,
  level,
  colors,
  scale,
  watchers,
  moon,
}: Props) {
  switch (view) {
    case 'original':
    case 'home':
      return <Home start={start} />;
    case 'logo':
    case 'title':
      return <Mark />;
    case 'opening':
      return <Opening {...{ ms, duration, s, still, start }} />;
    case 'travel':
    case 'map':
      return (
        <MapView
          s={s}
          step={view === 'map' ? 6 : 1}
          still={still}
          t={view === 'map' ? 1 : still ? Number(ms >= 1680) : ramp(ms, 650, 1680)}
        />
      );
    case 'castle':
    case 'conquest':
      return (
        <Victory s={s} ms={Math.min(ms, view === 'castle' ? 3600 : 5350)} still={still} paused={paused} />
      );
    default:
      return (
        <>
          <Clearing
            {...{ view, s, ms, duration, still, paused, start, level, colors, scale, watchers, moon }}
          />
          {view === 'inferno' && (
            <div className="id-eyes">
              <InfernoEyes pose="watching" />
            </div>
          )}
          {view === 'hexer' && (
            <div className="id-eyes">
              <HexerEyes />
            </div>
          )}
        </>
      );
  }
}
