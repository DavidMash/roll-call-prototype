import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { kingdomForChapter, KINGDOM_IDS } from '../../game/kingdoms';
import { outskirts } from '../../game/worldMap';
import { fixture } from '../conquest';
import { Study } from './Studies';
import { hues, resolve, homeHue, roles, shift, type Hue } from './palette';
import './identity.css';

const views = [
  'home',
  'original',
  'logo',
  'title',
  'opening',
  'camp',
  'travel',
  'map',
  'castle',
  'conquest',
  'inferno',
  'hexer',
];
const choices: Record<string, readonly string[]> = {
  view: views,
  compare: ['single', 'six', 'logos', 'original'],
  color: ['count', ...hues],
  slot: [
    'guest',
    'authenticated',
    'restored',
    'offline-owned',
    'daily+free',
    'scenario+free',
    'conflict',
    'unreadable',
    'terminal',
    'daily',
    'scenario',
    'none',
  ],
  logo: ['B', 'A', 'C'],
  timing: ['Standard', 'Quick', 'Atmospheric'],
  animation: ['ambient', 'still', 'transform', 'cycle'],
  model: ['C', 'A', 'B'],
  target: ['next', ...hues],
  speed: ['Standard', 'Accelerated', 'Instant'],
  motion: ['system', 'full', 'reduced'],
  intensity: ['0', '1', '2', '3'],
  watchers: ['4', '0', '1', '2', '3'],
  moon: ['3', '1', '2', '4', '5', '6'],
  kingdom: ['clockwork', ...KINGDOM_IDS.filter((k) => k !== 'clockwork')],
  edge: ['auto', ...outskirts],
  castle: ['3', '0', '1', '2'],
};
const fields = { engulfments: '0', chapter: '8', seed: 'lantern-8', bands: '333333' };
const times: Record<string, number> = { Quick: 2500, Standard: 3500, Atmospheric: 4800 };
const read = () => new URLSearchParams(location.search);
export function Identity() {
  const [q, set] = useState(read),
    [generation, restart] = useState(0);
  function change(key: string, value: string) {
    const next = read();
    next.set(key, value);
    next.delete('ms');
    if (key === 'clean') {
      const current = read();
      if (current.has('ms')) next.set('ms', current.get('ms')!);
      if (current.has('pause')) next.set('pause', current.get('pause')!);
    }
    if (key === 'engulfments') next.delete('color');
    history.replaceState(null, '', '?' + next);
    set(next);
    restart((n) => n + 1);
  }
  const get = (k: string) =>
    choices[k]?.find((v) => v === q.get(k)) ??
    choices[k]?.[0] ??
    q.get(k) ??
    fields[k as keyof typeof fields];
  const clean = q.get('clean') === '1';
  return (
    <div className="id-lab" data-clean={clean}>
      <Player key={generation} get={get} clean={clean} q={q} start={() => change('view', 'opening')} />
      {!clean && (
        <aside>
          <h2>Inferno / Identity</h2>
          {Object.entries(choices).map(([k, values]) => (
            <label key={k}>
              {k}
              <select aria-label={k} value={get(k)} onChange={(e) => change(k, e.target.value)}>
                {values.map((v) => (
                  <option key={v}>{v}</option>
                ))}
              </select>
            </label>
          ))}
          {Object.keys(fields).map((k) => (
            <label key={k}>
              {k}
              <input
                defaultValue={get(k)}
                onBlur={(e) => {
                  if (get(k) !== e.target.value) change(k, e.target.value);
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') e.currentTarget.blur();
                }}
              />
            </label>
          ))}
          <button onClick={() => change('clean', '1')}>Clean view</button>
          <button onClick={() => document.documentElement.requestFullscreen()}>Fullscreen</button>
          <small>
            Esc restores controls. Space pauses. R restarts. Free Play previews an Orange opening. Other
            destinations are inert.
          </small>
        </aside>
      )}
    </div>
  );
}
function Player({
  get,
  q,
  clean,
  start,
}: {
  get: (k: string) => string;
  q: URLSearchParams;
  clean: boolean;
  start: () => void;
}) {
  const view = get('view'),
    opening = view === 'opening',
    speed = get('speed'),
    instant = speed === 'Instant',
    animated = get('animation'),
    cycle = animated === 'cycle' && !opening,
    transform = animated === 'transform' && !opening;
  const [system, setSystem] = useState(() => matchMedia('(prefers-reduced-motion: reduce)').matches);
  const reduced = get('motion') === 'reduced' || (get('motion') === 'system' && system);
  const still = reduced || instant || animated === 'still';
  const duration = times[get('timing')];
  const limit = opening
    ? duration + 1680
    : cycle
      ? 12000
      : transform
        ? 2000
        : view === 'conquest'
          ? 5350
          : view === 'castle'
            ? 3600
            : view === 'travel'
              ? 1680
              : 0;
  const end = limit || 5000;
  const [ms, time] = useState(instant ? limit : Math.min(end, Math.max(0, Number(q.get('ms')) || 0)));
  const [paused, pause] = useState(q.get('pause') === '1'),
    [run, reset] = useState(0);
  const root = useRef<HTMLDivElement>(null);
  const s = useMemo(() => {
    const p = new URLSearchParams(q);
    p.delete('count');
    p.delete('preset');
    p.delete('key');
    p.set('bands', get('bands'));
    p.set('castle', get('castle'));
    if (opening) {
      p.set('chapter', '1');
      p.set('seed', q.get('seed') || 'clock-22');
      p.set('kingdom', kingdomForChapter(p.get('seed')!, 1));
      p.set('castle', '0');
    }
    return fixture(p);
  }, [q]);
  function replay() {
    const p = read();
    p.delete('ms');
    p.delete('pause');
    history.replaceState(null, '', '?' + p);
    time(instant ? limit : 0);
    pause(false);
    reset((n) => n + 1);
  }
  useEffect(() => {
    const mq = matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setSystem(mq.matches);
    function key(e: KeyboardEvent) {
      if (e.repeat || (e.target instanceof HTMLElement && e.target.closest('select,input,button'))) return;
      if (e.code === 'Space') {
        e.preventDefault();
        pause((x) => !x);
      }
      if (e.code === 'KeyR') replay();
      if (clean && e.key === 'Escape') {
        const u = read();
        u.delete('clean');
        location.search = u.toString();
      }
    }
    mq.addEventListener('change', update);
    window.addEventListener('keydown', key);
    return () => {
      mq.removeEventListener('change', update);
      window.removeEventListener('keydown', key);
    };
  }, []);
  const running = !!limit && !paused && !instant && (cycle || ms < limit);
  useEffect(() => {
    if (!running) return;
    let last = 0,
      id = 0;
    function tick(now: number) {
      if (!last) last = now;
      const dt = now - last;
      if (dt >= 30) {
        last = now;
        time((t) => {
          const next = t + Math.min(100, dt) * (speed === 'Accelerated' ? 2.4 : 1);
          return cycle ? next % limit : Math.min(limit, next);
        });
      }
      id = requestAnimationFrame(tick);
    }
    function visibility() {
      cancelAnimationFrame(id);
      last = 0;
      if (!document.hidden) id = requestAnimationFrame(tick);
    }
    visibility();
    document.addEventListener('visibilitychange', visibility);
    return () => {
      cancelAnimationFrame(id);
      document.removeEventListener('visibilitychange', visibility);
    };
  }, [running, run]);
  useLayoutEffect(() => {
    if (!paused && !still) return;
    for (const anim of root.current!.getAnimations({ subtree: true })) {
      anim.currentTime = still ? 4000 : ms;
    }
  }, [paused, still, paused ? ms : 0, run]);
  const option = get('color'),
    count = get('engulfments'),
    base = opening
      ? 'orange'
      : option !== 'count'
        ? (option as Hue)
        : view === 'home'
          ? homeHue(get('slot'), count)
          : resolve(count);
  const compare = opening ? 'single' : get('compare');
  const panels =
    compare === 'six'
      ? hues
      : compare === 'logos'
        ? ['A', 'B', 'C']
        : compare === 'original'
          ? ['original', 'revised']
          : ['single'];
  const level = Number(get('intensity'));
  const marks = opening
    ? [0, 0.2, 0.44, 0.55, 0.75, 1].map((x) => Math.round(x * duration)).concat(duration + 650, end)
    : [0, 0.25, 0.45, 0.6, 0.8, 1].map((x) => Math.round(x * end));
  function seek(t: number) {
    pause(true);
    time(t);
    const p = read();
    p.set('ms', String(t));
    p.set('pause', '1');
    history.replaceState(null, '', '?' + p);
  }
  return (
    <section className="id-player">
      <div
        key={run}
        ref={root}
        className="id-grid"
        data-panels={panels.length}
        data-freeze={paused || still}
        data-still={still}
        data-paused={paused}
      >
        {panels.map((panel) => {
          const source = compare === 'six' ? (panel as Hue) : base;
          const h = hues[(hues.indexOf(source) + (cycle && !opening ? Math.floor(ms / 2000) : 0)) % 6];
          const to =
            cycle || get('target') === 'next' ? hues[(hues.indexOf(h) + 1) % 6] : (get('target') as Hue);
          const x = opening ? 0 : cycle ? Math.max(0, ((ms % 2000) - 740) / 1260) : transform ? ms / 2000 : 0;
          const original = panel === 'original' || view === 'original';
          const { colors, scale } = shift(
            original ? 'orange' : h,
            to,
            level,
            original ? 0 : x,
            get('model'),
            reduced,
          );
          const vars = Object.fromEntries(roles.map((role, i) => ['--id-' + role, colors[i]]));
          return (
            <div
              key={panel}
              className="id-frame"
              data-study={view}
              aria-label={panel === 'single' ? view : panel}
              role="group"
              data-hue={
                original || (h === 'orange' && !x) || (to === 'orange' && x === 1)
                  ? 'orange'
                  : h === 'orange'
                    ? 'mix'
                    : h
              }
              data-logo={original ? 'original' : compare === 'logos' ? panel : get('logo')}
              style={vars as CSSProperties}
            >
              <Study
                {...{
                  view,
                  s,
                  ms:
                    !opening && (transform || cycle) && ['castle', 'conquest', 'map'].includes(view)
                      ? 5350
                      : ms,
                  duration,
                  still,
                  paused,
                  start,
                  level,
                  colors,
                  scale,
                  watchers: Number(get('watchers')),
                  moon: Number(get('moon')),
                }}
              />
            </div>
          );
        })}
        {opening && ms < limit && (
          <button className="id-skip" onClick={() => time(limit)}>
            Skip
          </button>
        )}
      </div>
      {!clean && (
        <footer>
          <button onClick={replay}>Restart</button>
          <button
            onClick={() => {
              const p = read();
              p.set('pause', paused ? '0' : '1');
              p.set('ms', String(ms));
              history.replaceState(null, '', '?' + p);
              pause(!paused);
            }}
          >
            {paused ? 'Resume' : 'Pause'}
          </button>
          <output>
            {Math.round(ms)} ms · {base}
          </output>
          <input
            type="range"
            min={0}
            max={end}
            aria-label="Timeline"
            value={ms}
            onChange={(e) => seek(+e.target.value)}
          />
          {marks.map((t) => (
            <button key={t} onClick={() => seek(t)}>
              {t}
            </button>
          ))}
        </footer>
      )}
    </section>
  );
}
