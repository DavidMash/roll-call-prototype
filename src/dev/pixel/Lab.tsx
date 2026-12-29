import {Proof} from './Proof';
import { createContext, useContext, useState, useMemo, useLayoutEffect, useRef, memo } from 'react';
import { pitch, grids, useGrid, type Grid } from '../../components/pixel/Grid';
import { layout, projected, type Density } from '../../components/pixel/land';
import { departure, roadside } from '../departure';
import { RoadArt, signs } from '../RoadArt';
import { WorldMap } from '../../components/WorldMap';
import { KINGDOM_IDS, guardian, kingdomForChapter } from '../../game/kingdoms';
import { TREASURIES, treasuryForChapter } from '../../game/treasuries';
import { outskirts } from '../../game/worldMap';
import { hues, inkStyle, palette, ramp } from '../../components/infernoPalette';
import { Opening, Clearing } from '../../components/pixel/Opening';

import { names, clearing } from '../camp/clearing';
import { Cinema } from '../camp/Cinema';
import { visitors } from '../camp/visitor';
import { VisitorPreview } from '../camp/VisitorPreview';
import { Eyes } from '../camp/Artwork';
import { EncounterIntro } from '../../components/characters/EncounterIntro';
import { CharacterStage } from '../../components/characters/CharacterStage';
import { CharacterEyes } from '../../components/characters/CharacterEyes';
import { characters, roster, type Pose } from '../../components/characters/portraits';
import { Crown } from '../Guardian';
import { MerchantEyes } from '../../components/merchant/MerchantEyes';
import { InfernoEyes } from '../../components/EncounterEyes';
import '../camp/camp.css';
import '../road.css';
import '../../components/prologue.css';
import '../../components/livingMark.css';
import './pixel.css';
import './hard.css';
import { Loupe } from './Loupe';
import { finish, Reference, useSprites } from './Hard';
import { LandingMark } from '../../components/LandingScreen';

const scales = Object.keys(grids) as Grid[];
const casts = [...KINGDOM_IDS, ...roster, 'merchant', ...names, 'Gaze'];
function label(actor: string) {
  const id = roster.find((x) => x === actor);
  const k = KINGDOM_IDS.find((x) => x === actor);
  return id ? characters[id][0] : k ? guardian(k).king : actor === 'Gaze' ? 'Inferno encounter' : actor;
}
const modes = [
  'opening',
  'map',
  'camp',
  'eyes',
  'intro',
  'dialogue',
  'discovery',
  'visitor',
  'settlement',
  'sheet',
  'reference',
  'home',
];
const sets: Record<string, readonly string[]> = {
  scene: modes,
  compare: ['single', 'grids', 'density', 'opening', 'lighting', 'methods'],
  method: ['A', 'B', 'C', 'D', 'Hybrid'],
  align: ['auto', 'fractional', 'integer'],
  backdrop: ['black', 'white', 'magenta', 'transparent'],
  lighting: ['on', 'off'],
  glow: ['on', 'off'],
  isolate: [
    'scene',
    'book',
    'sack',
    'hammer',
    'logs',
    'title',
    'moon',
    'watchers',
    'houses',
    'pine',
    'pines',
    'peaks',
    'castle',
    'pennant',
  ],
  zoom: ['1', '4', '8'],
  lines: ['off', 'on'],
  grid: scales,
  front: ['match', ...scales],
  eyes: ['match', ...scales],
  density: ['A', 'B', 'C'],
  light: ['smooth', 'stepped'],
  opening: ['A', 'B', 'C'],
  kingdom: ['seed', ...KINGDOM_IDS],
  edge: ['seed', ...outskirts],
  leg: ['all', '1', '2', '3', '4', '5', '6', 'conquest'],
  marker: ['none', ...Object.keys(signs)],
  hue: hues,
  heat: ['0', '1', '2', '3'],
  gear: ['on', 'off'],
  letters: ['tall', 'classic'],
  outlines: ['refined', 'baseline'],
  moon: ['1', '2', '3', '4', '5', '6'],
  state: ['0', '1', '2', '3', '4'],
  actor: casts,
  pose: ['idle', 'entrance', 'speaking', 'pleased', 'determined', 'displeased', 'exit'],
  discovery: names,
  visitor: visitors,
  speed: ['standard', 'accelerated', 'instant'],
  motion: ['full', 'reduced'],
};
const defaults: Record<string, string> = {
  seed: 'coal-8',
  grid: 'medium',
  eyes: 'fine',
  density: 'B',
  opening: 'C',
  state: '4',
  actor: 'pilgrim',
  chapter: '3',
  damage: '122330',
  stagger: '100',
  flight: '600',
  top: '34',
  pace: '100',
  leg: '5',
  motion: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'reduced' : 'full',
};
type Settings = Record<string, string>;
const parse = () =>
  Object.fromEntries(
    Object.entries({
      ...Object.fromEntries(Object.entries(sets).map(([k, v]) => [k, v[0]])),
      ...defaults,
      ...Object.fromEntries(new URLSearchParams(location.search)),
    }).map(([k, v]) => [k, sets[k] && !sets[k].includes(v) ? defaults[k] || sets[k][0] : v]),
  );
function read() {
  const p: Settings = parse();
  if (!new URLSearchParams(location.search).has('eyes') && (p.compare === 'grids' || p.grid === 'original'))
    p.eyes = 'match';
  const bounds: Record<string, [number, number]> = {
    top: [28, 40],
    pace: [75, 150],
    flight: [450, 850],
    stagger: [60, 140],
    chapter: [1, 100],
    ms: [0, 9000],
    from: [0, 9000],
  };
  for (const [k, [min, max]] of Object.entries(bounds))
    if (k in p) p[k] = String(Math.max(min, Math.min(max, Number(p[k]) || +defaults[k] || 0)));
  return p;
}
function art(p: Settings) {
  const opening = p.scene === 'opening',
    ch = opening ? 1 : Math.min(100, Math.max(1, Math.trunc(+p.chapter) || 1));
  const id = KINGDOM_IDS.find((x) => x === p.kingdom) ?? kingdomForChapter(p.seed, ch);
  const source = departure(
    p.seed,
    ch,
    id,
    outskirts.find((x) => x === p.edge),
  );
  const selection = layout(source, p.density as Density);
  const bands = [0, ...Array.from({ length: 6 }, (_, i) => (ch === 1 ? 0 : Math.min(3, +p.damage[i] || 0)))];
  return { ch, id, source, selection, bands, bank: TREASURIES[treasuryForChapter(p.seed, ch, 34)] };
}
type Art = ReturnType<typeof art>;
const Progress = createContext(0);
function Traveler(props: Omit<React.ComponentProps<typeof RoadArt>, 't'>) {
  return <RoadArt {...props} t={useContext(Progress)} />;
}
function Route({ p, a, time }: { p: Settings; a: Art; time: number }) {
  const opening = p.scene === 'opening',
    all = p.leg === 'all' && !opening;
  const final = !opening && p.leg === 'conquest',
    step = opening ? 1 : all ? Math.min(6, 1 + Math.floor(time / 1500)) : final ? 6 : +p.leg;
  const sign = opening
    ? undefined
    : (Object.keys(signs) as (keyof typeof signs)[]).find((k) => k === p.marker);
  const { selection, source, ch, id, bands, bank } = a;
  const { view } = selection;
  const trail = useMemo(() => projected(source, selection, bands, step, final), [a, step, final]);
  const t = sign
    ? roadside(source, step).t
    : final || p.motion === 'reduced'
      ? 1
      : ramp(time - (all ? (step - 1) * 1500 : 0), 150, 1350);
  const atlas = useMemo(
    () => (
      <WorldMap
        {...view}
        id={id}
        chapter={ch}
        step={step}
        damage={bands}
        treasury={bank.name}
        treasuryColor={bank.primary}
        trail={trail}
        instant={p.motion === 'reduced'}
        roadLayer={
          <Traveler view={view} damage={bands} trail={trail} step={step} pulse={0.6} sign={sign} flag logs />
        }
      />
    ),
    [a, p, trail, step, sign],
  );
  return (
    <div
      className="px-map"
      data-refined={p.outlines === 'refined' && p.density === 'B'}
      data-density={p.density}
      data-count={view.map.scenery.length}
      data-fire={trail.affected}
    >
      <Progress.Provider value={t}>{atlas}</Progress.Provider>
    </div>
  );
}
const Gaze = ({ actor, pose }: { actor: string; pose: Pose }) => {
  const k = KINGDOM_IDS.find((k) => k === actor),
    id = roster.find((r) => r === actor);
  if (k) return <Crown g={guardian(k)} />;
  if (id) return <CharacterEyes character={id} pose={pose} />;
  if (actor === 'merchant') return <MerchantEyes />;
  if (actor === 'Gaze') return <InfernoEyes pose="watching" />;
  return (
    <svg viewBox="-100 -36 200 72" className="px-watcher">
      <Eyes index={names.indexOf(actor)} alt={actor === 'Dealer'} />
    </svg>
  );
};
const Still = memo(function Still({
  p,
  a,
  paused,
  start,
}: {
  p: Settings;
  a: Art;
  paused: boolean;
  start: number;
}) {
  const pose = p.pose as Pose;
  if (p.scene === 'reference') return <Reference />;
  if (p.scene === 'home')
    return (
      <div className="px-title px-home" data-logo="B">
        <h1>
          <LandingMark />
        </h1>
      </div>
    );
  if (p.scene === 'sheet')
    return (
      <div className="px-sheet">
        {casts.map((actor) => (
          <figure key={actor}>
            <Gaze actor={actor} pose={pose} />
            <figcaption>{label(actor)}</figcaption>
          </figure>
        ))}
      </div>
    );
  if (p.scene === 'eyes')
    return (
      <div className="px-solo" style={{ width: p.large ? '98%' : 'min(84%, 320px)' }}>
        <Gaze actor={p.actor} pose={pose} />
      </div>
    );
  if (p.scene === 'dialogue' || p.scene === 'intro') {
    const id = roster.find((r) => r === p.actor) ?? 'pilgrim';
    if (p.scene === 'intro')
      return (
        <EncounterIntro
          name={characters[id][0]}
          artwork={<Gaze actor={id} pose={pose} />}
          accent={characters[id][2]}
          line={characters[id][3][0]}
          instant={paused || p.speed === 'instant'}
          accelerated={p.speed === 'accelerated'}
          done={() => {}}
        />
      );
    return (
      <CharacterStage id={id} pose={pose} line={characters[id][3][0]}>
        {null}
      </CharacterStage>
    );
  }
  const opening = p.scene === 'opening',
    heat = opening ? 0 : +p.heat,
    still = p.motion === 'reduced';
  const sides = clearing(a.source.map, opening ? 1 : Math.max(1, +p.leg || 6));
  const speed = p.speed === 'accelerated' ? 'accelerated' : p.speed === 'instant' ? 'instant' : 'sequenced';
  const scene = (
    <Clearing
      map={a.source.map}
      id={a.id}
      sides={sides}
      moon={opening ? 1 : +p.moon}
      count={opening ? 0 : +p.state}
      heat={heat}
      hue={opening ? 'orange' : hues.find((h) => h === p.hue)!}
      still={still}
      paused={paused}
      frame={start / 1000}
      far
    />
  );
  if (p.scene === 'discovery')
    return (
      <Cinema
        film={p.discovery as 'Trainer' | 'Dealer' | 'Inferno' | 'Smith'}
        speed={speed}
        still={still}
        paused={paused}
        seek={start}
        reaction
        previous={names.indexOf(p.discovery)}
        onComplete={() => {}}
      >
        {scene}
      </Cinema>
    );
  if (p.scene === 'visitor' || p.scene === 'settlement')
    return (
      <VisitorPreview
        stepIndex={0}
        visitor={visitors.find((x) => x === p.visitor)!}
        sample="full"
        details={p.scene === 'settlement'}
        side="Left"
        duration={3500}
        paused={paused}
        guides={false}
        seek={start}
        speed={speed}
        still={still}
      >
        {scene}
      </VisitorPreview>
    );
  return scene;
});
const Field = memo(function Field({
  p,
  time,
  start,
  paused,
}: {
  p: Settings;
  time: number;
  start: number;
  paused: boolean;
}) {
  const container = useRef<HTMLDivElement>(null);
  const [[width, height, dpr], resize] = useState([390, 844, devicePixelRatio]);
  useLayoutEffect(() => {
    const el = container.current!;
    const size = () => {
      const r = { width: el.clientWidth, height: el.clientHeight };
      if (r.width && r.height) resize([r.width, r.height, devicePixelRatio]);
    };
    const ro = new ResizeObserver(size);
    ro.observe(el);
    window.addEventListener('resize', size);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', size);
    };
  }, []);
  const a = useMemo(() => art(p), [p]);
  const base = p.grid as Grid;
  const { defs, style } = useGrid(
    p.scene === 'sheet' ? Math.min(390, width) : width,
    height,
    dpr,
    base,
    p.front === 'match' ? base : (p.front as Grid),
    p.eyes === 'match' ? base : (p.eyes as Grid),
    {
      integer: p.align === 'integer' || (p.align === 'auto' && p.method !== 'A'),
      finish: (k) => finish(p.method, k),
    },
  );
  const opening = p.scene === 'opening',
    map = p.scene === 'map' || (opening && time >= 3500);
  const nominal = pitch(base, Math.min(width, height), dpr) || 1;
  const step = p.align === 'fractional' ? nominal : Math.round(nominal * dpr) / dpr;
  const materials = useSprites(
    container,
    p.method,
    p.scene,
    map ? (p.leg === 'all' ? Math.floor(time / 1500) : 1) : -1,
    step,
  );
  const hue = opening ? 'orange' : hues.find((h) => h === p.hue)!;
  useLayoutEffect(() => {
    if (!paused && p.motion !== 'reduced') return;
    const el = container.current!;
    for (const anim of el.getAnimations({ subtree: true }))
      if (anim instanceof CSSAnimation) {
        anim.pause();
        anim.currentTime = paused ? start : 1800;
      }
  }, [paused, start, p]);
  return (
    <div
      ref={container}
      className="px-field"
      data-method={p.method}
      data-hard={p.method !== 'A'}
      data-coverage={p.method !== 'A' && p.method !== 'B'}
      data-backdrop={p.backdrop}
      data-glow={p.glow}
      data-illumination={p.lighting}
      data-isolate={p.isolate}
      data-lines={p.lines}
      data-zoom={p.zoom}
      data-light={p.light}
      data-gear={p.gear}
      data-grid={p.grid}
      data-hue={hue}
      data-stop={paused || p.motion === 'reduced'}
      style={{
        ...style,
        transform: p.zoom === '1' ? undefined : 'scale(' + p.zoom + ')',
        transformOrigin: 'top left',
        backgroundSize: step + 'px ' + step + 'px',
        ...inkStyle(palette(hue, opening ? 0 : +p.heat)),
      }}
    >
      {defs}
      {materials}
      {map ? (
        <Route p={p} a={a} time={time - (opening ? 3500 : 0)} />
      ) : (
        <div
          className="night-stage px-stage"
          style={{
            opacity: opening
              ? (1 - ramp(time, 3200, 3500)) * (p.opening === 'A' ? 1 : ramp(time, 0, 600))
              : 1,
          }}
        >
          {(!opening || p.opening !== 'A') && <Still p={p} a={a} paused={paused} start={start} />}
          {opening && (
            <Opening
              p={{
                motion: p.motion,
                opening: p.opening,
                top: p.top,
                stagger: p.stagger,
                flight: p.flight,
                letters: p.letters,
              }}
              time={time}
              width={width}
              height={height}
            />
          )}
        </div>
      )}
    </div>
  );
});
export default function Lab(){
 return new URLSearchParams(location.search).has('proof') ? <Proof/> : <Inspector/>
}
function Inspector() {
  const [p, set] = useState<Settings>(read),
    [take, restart] = useState(0);
  const [time, seek] = useState(() => (p.speed === 'instant' ? 9000 : +(p.ms ?? p.from ?? 0)));
  const paused = p.ms !== undefined,
    start = +(p.ms ?? p.from ?? 0);
  const end = p.scene === 'opening' ? 5100 : p.scene === 'map' && p.leg === 'all' ? 9000 : 6000;
  const variants = useMemo(() => {
    const key = (
      {
        methods: 'method',
        grids: 'grid',
        density: 'density',
        lighting: 'light',
        opening: 'opening',
      } as Record<string, string>
    )[p.compare];
    return key ? sets[key].map((v) => ({ ...p, [key]: v, label: v })) : [p];
  }, [p]);
  function apply(changes: Settings) {
    const q = new URLSearchParams(location.search);
    for (const [k, v] of Object.entries(changes))
      if (v === '') q.delete(k);
      else q.set(k, v);
    history.replaceState(null, '', '?' + q);
    const next = read();
    seek(next.speed === 'instant' ? 9000 : +(next.ms ?? next.from ?? 0));
    set(next);
    restart((n) => n + 1);
  }
  useLayoutEffect(() => {
    const skip = p.speed === 'instant';
    seek(skip ? end : start);
    if (paused || skip) return;
    let last = 0,
      now = start,
      id = 0;
    function step(stamp: number) {
      if (last && !document.hidden)
        now += (Math.min(stamp - last, 100) * (p.speed === 'accelerated' ? 2 : 1) * 100) / (+p.pace || 100);
      last = stamp;
      seek(Math.min(end, now));
      if (now < end) id = requestAnimationFrame(step);
    }
    id = requestAnimationFrame(step);
    return () => cancelAnimationFrame(id);
  }, [p, take]);
  useLayoutEffect(() => {
    if (!p.clean) return;
    const exit = (event: KeyboardEvent) => {
      if (event.key === 'Escape') apply({ clean: '' });
    };
    window.addEventListener('keydown', exit);
    return () => window.removeEventListener('keydown', exit);
  }, [p.clean]);
  const toggle = () => apply(paused ? { from: p.ms, ms: '' } : { ms: String(Math.round(time)), from: '' });
  const reset = () => apply({ from: '', ms: '' });
  return (
    <main className={'px-lab ' + (p.clean ? 'clean' : '')}>
      {!p.clean && (
        <aside>
          <b>ROLL CALL / PIXEL STUDY</b>
          <div className="px-row">
            <button onClick={toggle}>{paused ? 'Resume' : 'Pause'}</button>
            <button onClick={reset}>Restart</button>
            <button onClick={() => apply({ clean: '1' })}>Clean</button>
            <button onClick={() => apply({ phone: p.phone ? '' : '1' })}>390</button>
          </div>
          <label>
            Time {Math.round(time)}
            <input
              type="range"
              min="0"
              max={end}
              step="10"
              value={time}
              onChange={(e) => apply({ ms: e.target.value })}
            />
          </label>
          {Object.entries(sets).map(([k, opts]) => (
            <label key={k}>
              {k}
              <select aria-label={k} value={p[k]} onChange={(e) => apply({ [k]: e.target.value })}>
                {opts.map((x) => (
                  <option key={x} value={x}>
                    {k === 'actor' ? label(x) : x}
                  </option>
                ))}
              </select>
            </label>
          ))}
          {['seed', 'chapter', 'damage', 'stagger', 'flight', 'top', 'pace'].map((k) => (
            <label key={k}>
              {k}
              <input
                key={p[k]}
                defaultValue={p[k]}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') e.currentTarget.blur();
                }}
                onBlur={(e) => {
                  if (e.target.value !== p[k]) apply({ [k]: e.target.value });
                }}
              />
            </label>
          ))}
          <a href="?compare=methods&phone=1&ms=2450">Compare five renderers</a>
          <a href="?scene=reference&compare=methods&phone=1&ms=0&glow=off">Coverage target</a>
          <a href="?scene=eyes&large=1&compare=grids&eyes=match">Enlarge eyes</a>
          <a
            href={
              '/camp-review?reset&powerBattle=5-draconian-ally&pilot&pixelArt=' +
              (p.eyes === 'match' ? p.grid : p.eyes) +
              '&method=' +
              p.method
            }
          >
            Battle portrait
          </a>
          <a
            href={
              '/camp-review?reset&identity=meter&level=3&pixelArt=' +
              (p.eyes === 'match' ? p.grid : p.eyes) +
              '&method=' +
              p.method
            }
          >
            Engulfment
          </a>
          <Loupe />
          <button onClick={() => document.documentElement.requestFullscreen()}>Fullscreen</button>
        </aside>
      )}
      <div className="px-panels" data-phone={!!p.phone}>
        {variants.map((v, i) => (
          <article key={i}>
            {variants.length > 1 && !p.clean && <b>{v.label}</b>}
            <Field
              key={take}
              p={v}
              time={p.scene === 'opening' || p.scene === 'map' ? time : 0}
              paused={paused}
              start={start}
            />
          </article>
        ))}
      </div>
      {p.scene === 'opening' && time < 3500 && !p.capture && (
        <button className="px-skip" onClick={() => apply({ from: '3500', ms: '' })}>
          Skip
        </button>
      )}
    </main>
  );
}
