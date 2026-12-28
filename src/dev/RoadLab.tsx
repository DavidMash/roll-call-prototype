import { useEffect, useRef, useState, createContext, useContext, useMemo } from 'react';
import { fireTrail, type Model } from '../components/fireTrail';
import { Prologue } from '../components/Prologue';
import { WorldMap } from '../components/WorldMap';
import { landscape } from '../components/mapLandscape';
import { geography, outskirts } from '../game/worldMap';
import { guardian, KINGDOM_IDS } from '../game/kingdoms';
import { TREASURIES, treasuryForChapter } from '../game/treasuries';
import { departure, validDeparture, roadside } from './departure';
import { RoadArt, signs, type Sign } from './RoadArt';
import RoadStop from './RoadStop';
import { frame } from './roadTime';
import './road.css';

const q = new URLSearchParams(location.search);
const on = (k: string) => q.get(k) === '1';
const num = (k: string, v: number, a: number, b: number) =>
  Math.min(b, Math.max(a, Math.trunc(Number(q.get(k) ?? v) || 0)));
const presets: Record<string, string> = {
  'Leave No Trace': '000000',
  'A Single Spark': '100000',
  'Early Wildfire': '300000',
  'Late Eruption': '000030',
  'Growing Power': '122330',
  'Scorched Earth': '303030',
  'Infernal Kingdom': '333333',
  'Guardian Ignition': '000003',
  'Historical R5': '333333',
};
const preset = q.get('preset') || '';
const model = (['A', 'B', 'C', 'Historical'].find((v) => v === q.get('model')) || 'B') as
  | Model
  | 'Historical';
const historic = preset === 'Historical R5';
const seed = historic ? 'roll-1ch0wml-yoi6c9' : q.get('seed') || 'lantern-8',
  chapter = historic ? num('chapter', 5, 2, 16) : num('chapter', 3, 1, 10000),
  first = num('round', 1, 1, 6);
const r5 = [
  'militant',
  'draconian',
  'clockwork',
  'vassalized',
  'feudal',
  'hypnotized',
  'corrupted',
  'militant',
  'vassalized',
  'hypnotized',
  'corrupted',
  'feudal',
  'draconian',
  'clockwork',
  'hypnotized',
  'draconian',
] as const;
const id = historic ? r5[chapter - 1] : (KINGDOM_IDS.find((k) => k === q.get('kingdom')) ?? 'militant');
const edge = historic ? undefined : outskirts.find((k) => k === q.get('edge'));
const bank = TREASURIES[treasuryForChapter(seed, chapter, 25)];
const scale = num('scale', 135, 80, 200),
  hold = num('hold', 460, 350, 600),
  pos = num('at', 50, 25, 75) / 100;
const speed = q.get('speed') || 'standard',
  instant = speed === 'instant',
  motion = on('reduced') || matchMedia('(prefers-reduced-motion:reduce)').matches;
const style = {
  chapter,
  id,
  treasury: bank.name,
  treasuryColor: bank.primary,
  intensity: 1.2,
  grid: on('grid'),
};
const previous = new URLSearchParams(q);
previous.delete('road');
const Clock = createContext({ t: 0, pulse: 0, sign: undefined as Sign | undefined });
function Moving(props: Omit<Parameters<typeof RoadArt>[0], 't' | 'pulse' | 'sign'>) {
  return <RoadArt {...props} {...useContext(Clock)} />;
}
export default function RoadLab() {
  const [step, set] = useState(first),
    [take, replay] = useState(0);
  const [intro, show] = useState(q.get('intro'));
  if (intro)
    return (
      <Prologue
        chapter={intro === 'chapter' ? Math.max(2, Number(q.get('chapter')) || 2) : 1}
        id={id}
        still={motion}
        speed={instant ? 'instant' : speed === 'accelerated' ? 'accelerated' : 'sequenced'}
        treatment={intro}
        done={() => show(null)}
      />
    );
  return (
    <Journey
      key={step + '-' + take}
      show={show}
      step={step}
      next={() => set(step + 1)}
      restart={() => {
        set(first);
        replay(take + 1);
      }}
    />
  );
}
function Journey({
  step,
  next,
  restart,
  show,
}: {
  show: (value: string) => void;
  step: number;
  next: () => void;
  restart: () => void;
}) {
  const view = useMemo(() => departure(seed, chapter, id, edge, scale, !on('original')), []);
  const spot = roadside(view, step, pos);
  const event =
    q.get('event') === 'mixed' ? ['quest', '', 'merchant', 'police', '', ''][step - 1] : q.get('event');
  const sign = Object.keys(signs).find((k) => k === event) as Sign | undefined;
  const start = num('progress', on('final') && step === 6 && !on('all') ? 100 : 0, 0, 100) / 100;
  const [paused, pause] = useState(q.has('progress') && !instant);
  const [resolved, resolve] = useState(start > spot.t);
  const pending = !!sign && !resolved;
  const end = pending ? spot.t * 1200 + hold : 1200;
  const [ms, move] = useState(instant ? end : start === spot.t && pending ? end - hold / 2 : start * 1200);
  const { t, pulse, waiting, decision } = frame(ms, pending || resolved ? spot.t : 0, hold, pending, motion);
  const onward = on('all') && step < 6;
  const advance = useRef(next);
  const guard = useRef(0);
  useEffect(() => {
    if (paused || decision || (!pending && !onward && ms >= end)) return;
    let last = 0,
      token = 0,
      time = ms;
    const tick = (now: number) => {
      if (jump.current) {
        time = end;
        jump.current = false;
      }
      if (last && !document.hidden) time += (now - last) * (speed === 'accelerated' ? 2 : 1);
      last = now;
      move(Math.min(time, end));
      if (!pending && onward && time >= end + (instant ? 0 : 400)) advance.current();
      else if (time < end || (!pending && onward)) token = requestAnimationFrame(tick);
    };
    const reset = () => {
      last = 0;
    };
    document.addEventListener('visibilitychange', reset);
    token = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(token);
      document.removeEventListener('visibilitychange', reset);
    };
  }, [paused, decision, pending, onward, end, ms >= end]);
  const final = on('final') && step === 6 && t === 1;
  const input = historic
    ? ['', '', '111111', '212122', '232223'][chapter] || '333333'
    : q.get('bands') || presets[preset] || String(num('damage', 0, 0, 3)).repeat(6);
  const damage = view.map.path.map((_, i) => (i && chapter > 1 ? Math.min(3, Number(input[i - 1]) || 0) : 0));
  const burnt = useMemo(
    () => fireTrail(view.map, damage, step, model === 'Historical' ? 'B' : model, final),
    [view, step, final],
  );
  const maps = useMemo(() => {
    const choices = on('models')
      ? (['A', 'B', 'C'] as const)
      : on('contrast')
        ? (['peace', 'infernal'] as const)
        : [model];

    return (
      <div className="road-maps">
        {on('compare') && (
          <WorldMap
            {...style}
            {...landscape(geography(seed, chapter, id, edge), id, scale)}
            step={step - 1}
            damage={damage.slice(1)}
            instant
          />
        )}
        {choices.map((choice) => {
          const bands =
            choice === 'peace'
              ? damage.map(() => 0)
              : choice === 'infernal'
                ? damage.map((_, i) => (i && chapter > 1 ? 3 : 0))
                : damage;
          const trail =
            choice === 'Historical'
              ? undefined
              : fireTrail(
                  view.map,
                  bands,
                  step,
                  choice === 'peace' || choice === 'infernal' ? 'B' : choice,
                  final,
                );
          if (trail && on('noSpread')) {
            trail.marks.fill(0);
            trail.affected = 0;
            trail.warmth.fill(false);
            trail.castle = final ? bands[6] : 0;
          }
          if (trail && q.get('castle')) trail.castle = num('castle', 0, 0, 3);
          return (
            <WorldMap
              key={choice}
              {...style}
              {...view}
              step={step}
              baseline={on('baseline')}
              trail={trail}
              damage={bands}
              instant={motion || instant || paused}
              roadLayer={
                <Moving
                  view={view}
                  step={step}
                  damage={bands}
                  trail={trail}
                  flag={on('flag')}
                  highlight={!on('noFocus')}
                  logs={!on('noLogs')}
                />
              }
            />
          );
        })}
      </div>
    );
  }, [view, step, paused, final]);
  const jump = useRef(false);
  function skip() {
    jump.current = !pending;
    pause(false);
    guard.current = performance.now() + 360;
    move(end);
  }
  function field(name: string, value: string | number, options?: readonly string[]) {
    return (
      <label>
        {name}{' '}
        {options ? (
          <select name={name} defaultValue={value}>
            {options.map((k) => (
              <option key={k} value={k}>
                {k || 'automatic'}
              </option>
            ))}
          </select>
        ) : (
          <input name={name} size={name === 'seed' ? 18 : 5} defaultValue={value} />
        )}
      </label>
    );
  }
  return (
    <main
      className="road-review"
      onClickCapture={(e) => {
        if (decision && performance.now() < guard.current) {
          e.preventDefault();
          e.stopPropagation();
        }
      }}
      onKeyDownCapture={(e) => {
        if (e.repeat && ['Enter', ' '].includes(e.key)) e.preventDefault();
      }}
    >
      {decision ? (
        <section className="road-stop">
          <RoadStop
            instant={instant}
            event={sign!}
            finish={() => {
              guard.current = 0;
              resolve(true);
              move(instant ? 1200 : spot.t * 1200);
            }}
          />
        </section>
      ) : (
        <section className="road-stage">
          <header>
            CHAPTER {chapter} · <strong style={{ color: guardian(id).primary }}>{id.toUpperCase()}</strong> ·
            ROUND {step}
          </header>
          <Clock.Provider value={{ t, pulse, sign: waiting ? sign : undefined }}>{maps}</Clock.Provider>
          <span className="visually-hidden" role="status">
            {waiting ? 'Roadside encounter' : t === 1 ? 'Arrived' : 'Traveling'}
          </span>
          <footer>
            {t < 1 ? (
              <button onClick={skip}>Skip</button>
            ) : (
              <strong>{step === 3 ? bank.name : step === 6 ? guardian(id).name : 'Round ' + step}</strong>
            )}
          </footer>
        </section>
      )}
      {!on('clean') && (
        <aside>
          {['A', 'B', 'C', 'chapter'].map((k) => (
            <button key={k} onClick={() => show(k)}>
              {k === 'chapter' ? 'Chapter' : 'Title ' + k}
            </button>
          ))}
          <button onClick={restart}>Replay</button>{' '}
          {!decision && (
            <>
              <button onClick={() => pause(!paused)}>{paused ? 'Resume' : 'Pause'}</button>
              <input
                aria-label="Travel"
                type="range"
                value={Math.round(t * 100)}
                onChange={(e) => {
                  const v = +e.target.value / 100;
                  pause(true);
                  resolve(v > spot.t);
                  move(v === spot.t && sign ? v * 1200 + hold / 2 : v * 1200);
                }}
              />
            </>
          )}
          <p>
            {validDeparture(view.map.path) ? 'Valid' : 'Invalid'} · {view.map.edge} ·{' '}
            {view.map.scenery.length} groups · stop {Math.round(100 * spot.t)}% · {spot.space.toFixed(1)} / 22
            units free · {view.map.path.join(' → ')}
          </p>
          <p>
            Fuel {burnt.affected}/{burnt.eligible} · Castle {burnt.castle} · Merged {String(burnt.merged)} ·
            Stages {burnt.marks.join('')} · {damage.slice(1).join('')} · {on('models') ? 'A / B / C' : model}
          </p>
          <form>
            <small>
              Set round for fire age. Bands override presets, one digit per Round including Trial (0–3).
              Historical R5 fixes seed, Kingdom and bands.
            </small>
            <input name="road" type="hidden" value="1" />
            {field('model', model, ['Historical', 'A', 'B', 'C'])}
            {field('preset', preset, ['', ...Object.keys(presets)])}
            {field('bands', q.get('bands') || '')}
            {field('castle', q.get('castle') || '', ['', '0', '1', '2', '3'])}
            {field('seed', seed)}
            {field('chapter', chapter)}
            {field('kingdom', id, KINGDOM_IDS)}
            {field('edge', edge ?? '', ['', ...outskirts])}
            {field('round', first, ['1', '2', '3', '4', '5', '6'])}
            {field('event', q.get('event') || 'none', ['none', ...Object.keys(signs), 'mixed'])}
            {field('at', pos * 100)}
            {field('hold', hold)}
            {field('speed', speed, ['standard', 'accelerated', 'instant'])}
            {field('scale', scale)}
            {field('damage', num('damage', 0, 0, 3), ['0', '1', '2', '3'])}
            {[
              'final',
              'flag',
              'baseline',
              'models',
              'contrast',
              'noFocus',
              'noLogs',
              'noSpread',
              'grid',
              'compare',
              'all',
              'reduced',
              'clean',
            ].map((k) => (
              <label key={k}>
                <input type="checkbox" name={k} value="1" defaultChecked={on(k)} />
                {k}
              </label>
            ))}
            <button>Apply</button>
            <a href={'?' + previous}>Historical inspector</a>
          </form>
        </aside>
      )}
    </main>
  );
}
