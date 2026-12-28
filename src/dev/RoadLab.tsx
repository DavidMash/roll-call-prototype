import { useEffect, useRef, useState, createContext, useContext, useMemo } from 'react';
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
const seed = q.get('seed') || 'lantern-8',
  chapter = num('chapter', 3, 1, 10000),
  first = num('round', 1, 1, 6);
const id = KINGDOM_IDS.find((k) => k === q.get('kingdom')) ?? 'militant';
const edge = outskirts.find((k) => k === q.get('edge'));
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
  const start = num('progress', 0, 0, 100) / 100;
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
  const maps = useMemo(() => {
    const damage = view.map.path.map((_, i) => (i && chapter > 1 ? num('damage', 0, 0, 3) : 0));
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
        <WorldMap
          {...style}
          {...view}
          step={step}
          damage={damage}
          instant={motion || instant || paused}
          roadLayer={<Moving view={view} step={step} damage={damage} />}
        />
      </div>
    );
  }, [view, step, paused]);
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
          <form>
            <input name="road" type="hidden" value="1" />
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
            {['grid', 'compare', 'all', 'reduced', 'clean'].map((k) => (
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
