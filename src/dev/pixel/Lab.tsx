import { createContext, useContext, useState, useMemo, useLayoutEffect, useRef, memo } from 'react';
import { grids, useGrid, type Grid } from './Grid';
import { layout, projected, type Density } from './land';
import { departure, roadside } from '../departure';
import { RoadArt, signs } from '../RoadArt';
import { WorldMap } from '../../components/WorldMap';
import { KINGDOM_IDS, guardian, kingdomForChapter } from '../../game/kingdoms';
import { TREASURIES, treasuryForChapter } from '../../game/treasuries';
import { outskirts } from '../../game/worldMap';
import { hues, hearth, inkStyle, palette, ramp } from '../../components/infernoPalette';
import { OpeningMark } from '../../components/OpeningMark';
import { LandingMark } from '../../components/LandingScreen';
import { Scene } from '../camp/Scene';
import { names, clearing, campGround } from '../camp/clearing';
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
];
const sets: Record<string, readonly string[]> = {
  scene: modes,
  compare: ['single', 'grids', 'density', 'opening', 'lighting'],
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
    <Scene
      variant="B"
      sides={sides}
      uniform={a.id === 'hypnotized'}
      guides={false}
      surround={{
        frame: 'F2',
        reach: 1,
        ambient: 1.15,
        fuller: true,
        shade: 1,
        warmth: 1,
        ink: guardian(a.id).primary,
        far: sides.some((x) => x.district)
          ? a.source.map.scenery.find(
              (l, i) =>
                l.district &&
                !sides.some((x) => x.index === i) &&
                ['watch', 'gate', 'clock', 'mill', 'houses', 'flag'].includes(l.kind),
            )?.kind
          : undefined,
      }}
      moon={opening ? 1 : +p.moon}
      light={1}
      visible={names.map((_, i) => !opening && i < +p.state)}
      alt={false}
      eyes={1}
      scale={1}
      density={1}
      fire={hearth(heat, palette(opening ? 'orange' : hues.find((h) => h === p.hue)!, heat))}
      zoom={1}
      blink={!still}
      paused={paused || still}
      frame={start / 1000}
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
function Opening({ p, time, width, height }: { p: Settings; time: number; width: number; height: number }) {
  const title = useRef<HTMLDivElement>(null);
  const still = p.motion === 'reduced';
  useLayoutEffect(() => {
    const el = title.current;
    if (!el || p.opening !== 'C') return;
    const aspect = width / height;
    const core =
      campGround(aspect) * height -
      ((32 * width) / Math.min(960, Math.max(560, aspect * 525))) *
        Math.min(1, Math.min(960, Math.max(560, aspect * 525)) / aspect / 465);
    const letters = el.querySelectorAll<HTMLElement>('.landing-inferno span');
    const centers = Array.from(letters, (l) => [
      l.offsetLeft + l.offsetWidth / 2 + el.offsetLeft,
      l.offsetTop + l.offsetHeight / 2 + el.offsetTop - el.offsetHeight / 2,
    ]);
    letters.forEach((l, i) => {
      const u = Math.max(0, Math.min(1, (time - 900 - i * +p.stagger) / +p.flight));
      const d = (1 - u) ** 2;
      l.style.opacity = String(still ? ramp(time, 900, 1800) : Math.min(1, u * 6));
      l.style.transformOrigin = 'center';
      l.style.transform = still
        ? 'none'
        : 'translate(' +
          d * (width * 0.65 - centers[i][0]) +
          'px,' +
          d * (core - centers[i][1]) +
          'px) scale(' +
          (1 - 0.84 * d) +
          ')';
    });
  }, [time, width, height, p, still]);
  if (p.opening === 'A')
    return (
      <div className="first-title" data-logo="B" data-quiet={still}>
        <OpeningMark x={time / 3500} still={still} />
      </div>
    );
  return (
    <div
      className="px-title"
      ref={title}
      style={
        {
          top: +p.top + (width > height ? 4 : 0) + '%',
          '--ivory': ramp(time, 600, 1200),
          '--ignite': p.opening === 'B' ? ramp(time, 900, 1800) : 1,
        } as React.CSSProperties
      }
      data-logo="B"
      data-quiet={still}
    >
      <h1>
        <LandingMark />
      </h1>
    </div>
  );
}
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
      const r = el.getBoundingClientRect();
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
  );
  const opening = p.scene === 'opening',
    map = p.scene === 'map' || (opening && time >= 3500);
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
      data-light={p.light}
      data-gear={p.gear}
      data-grid={p.grid}
      data-hue={hue}
      data-stop={paused || p.motion === 'reduced'}
      style={{ ...style, ...inkStyle(palette(hue, opening ? 0 : +p.heat)) }}
    >
      {defs}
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
          {opening && <Opening p={p} time={time} width={width} height={height} />}
        </div>
      )}
    </div>
  );
});
export default function Lab() {
  const [p, set] = useState<Settings>(read),
    [take, restart] = useState(0);
  const [time, seek] = useState(() => (p.speed === 'instant' ? 9000 : +(p.ms ?? p.from ?? 0)));
  const paused = p.ms !== undefined,
    start = +(p.ms ?? p.from ?? 0);
  const end = p.scene === 'opening' ? 5100 : p.scene === 'map' && p.leg === 'all' ? 9000 : 6000;
  const variants = useMemo(() => {
    const key = (
      { grids: 'grid', density: 'density', lighting: 'light', opening: 'opening' } as Record<string, string>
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
              <select
                aria-label={k}
                value={p[k]}
                onChange={(e) => apply({ [k]: e.target.value, ms: '', from: '' })}
              >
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
          <a href="?scene=eyes&large=1&compare=grids&eyes=match">Enlarge eyes</a>
          <a
            href={
              '/camp-review?reset&powerBattle=5-draconian-ally&pilot&pixelArt=' +
              (p.eyes === 'match' ? p.grid : p.eyes)
            }
          >
            Battle portrait
          </a>
          <a
            href={
              '/camp-review?reset&identity=meter&level=3&pixelArt=' + (p.eyes === 'match' ? p.grid : p.eyes)
            }
          >
            Engulfment
          </a>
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
