import {useEffect,useState,useMemo,useRef} from 'react'
import {Celebration} from './Celebration'
import { KINGDOM_IDS } from '../game/kingdoms';
import { outskirts } from '../game/worldMap';
import { HANDS } from '../game/hands';
import { devicePreferences, parseGameSpeed } from '../uiSettings';
import { beats, fixture, pacing, presets, publicBadges } from './conquest';
import './battleFinish.css';
import './conquest.css';

const variants = ['A', 'B', 'C'];
const sequence = ['first', 'light', 'middle', 'ignition', 'infernal'];
const end = beats.Ready;
export default function ConquestLab() {
  const [q, set] = useState(() => new URLSearchParams(location.search));
  const get = (k: string, d = '') => q.get(k) ?? d;
  const s = useMemo(() => fixture(q), [q]);
  const speed = parseGameSpeed(get('speed')) ?? devicePreferences().speed;
  const still = get('still', matchMedia('(prefers-reduced-motion: reduce)').matches ? '1' : '0') === '1';
  const pace = Object.keys(pacing).find((k) => k === get('pace')) as keyof typeof pacing | undefined;
  const rate = pacing[pace ?? 'Standard'] * (speed === 'accelerated' ? 0.42 : 1);
  const [t, seek] = useState(() =>
    speed === 'instant' ? end : Math.max(0, Math.min(end, Number(get('at')) || 0)),
  );
  const [paused, pause] = useState(q.has('at'));
  const [hidden, hide] = useState(document.hidden);
  const [complete, finish] = useState(false);
  const guard = useRef(0);
  const running = !paused && !hidden && !complete && t < end;
  useEffect(() => {
    const f = () => hide(document.hidden);
    document.addEventListener('visibilitychange', f);
    return () => document.removeEventListener('visibilitychange', f);
  }, []);
  useEffect(() => {
    if (!running) return;
    if (speed === 'instant') {
      seek(end);
      return;
    }
    let id = 0,
      prev = performance.now();
    const tick = (now: number) => {
      const delta = Math.max(0, now - prev);
      prev = now;
      seek((v) => Math.min(end, v + delta / rate));
      id = requestAnimationFrame(tick);
    };
    id = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(id);
  }, [running, rate, speed, s]);
  function update(next: URLSearchParams, reset = true) {
    history.replaceState(null, '', '?' + next);
    set(next);
    finish(false);
    if (reset) {
      seek(next.get('speed') === 'instant' ? end : 0);
      pause(false);
    }
  }
  function restart() {
    guard.current = 0;
    const next = new URLSearchParams(q);
    next.delete('at');
    update(next);
  }
  function advance() {
    if (performance.now() < guard.current) return;
    guard.current = performance.now() + 400;
    const index = sequence.indexOf(s.key);
    if (q.has('sequence') && index >= 0 && index < sequence.length - 1) {
      const next = new URLSearchParams(q);
      next.set('preset', sequence[index + 1]);
      next.delete('at');
      update(next);
    } else finish(true);
  }
  function skip() {
    if (performance.now() < guard.current) return;
    guard.current = performance.now() + 440;
    seek(end);
    pause(false);
  }
  function jump(n: number) {
    const next = new URLSearchParams(q);
    next.set('at', String(n));
    history.replaceState(null, '', '?' + next);
    pause(true);
    seek(n);
    finish(false);
  }
  const clean = q.has('clean'),
    compare = q.has('compare');
  const modes = compare ? variants : [variants.find((v) => v === get('layout')) ?? 'C'];
  const field = (name: string, value: string | number, options?: readonly string[]) => (
    <label>
      {name}
      {options ? (
        <select name={name} defaultValue={value}>
          {options.map((v) => (
            <option key={v} value={v}>
              {v || 'Auto'}
            </option>
          ))}
        </select>
      ) : (
        <input name={name} defaultValue={value} />
      )}
    </label>
  );
  const href = (params: Record<string, string>) => {
    const n = new URLSearchParams(location.search);
    for (const [k, v] of Object.entries(params)) n.set(k, v);
    return '?' + n;
  };
  return (
    <main className={'cq-lab' + (clean ? ' clean' : '')}>
      <div
        className={'cq-stage' + (compare ? ' compare' : '')}
        data-preview={clean || compare ? '' : get('preview')}
        data-ms={Math.round(t)}
      >
        {complete ? (
          <button onClick={restart}>Review complete · Replay</button>
        ) : (
          modes.map((variant) => (
            <Celebration
              key={variant}
              s={s}
              t={t}
              variant={variant}
              flag={get('flag', 'B')}
              dim={Math.min(95, Math.max(0, Number(get('dim', '60')) || 0))}
              local={get('shade', 'local') === 'local'}
              still={still || speed === 'instant'}
              paused={paused || hidden}
              onContinue={advance}
              skip={skip}
            />
          ))
        )}
      </div>
      {!clean && (
        <aside>
          <b>CONQUEST / VISUAL LAB</b>
          <p>
            {s.historical ? 'R5 projection · fixture highlights' : 'Illustrative results only'} ·{' '}
            {s.final.affected}/{s.final.eligible} groups · castle {s.final.castle}
          </p>
          <button onClick={restart}>Restart</button>
          <button
            onClick={() => {
              if (t === end) restart();
              else pause(!paused);
            }}
          >
            {paused ? 'Resume' : t === end ? 'Replay' : 'Pause'}
          </button>
          <a href={href({ clean: '1' })}>Clean</a>
          <button onClick={() => document.querySelector('.cq-stage')?.requestFullscreen()}>Fullscreen</button>
          <a
            href={
              compare
                ? '?' + new URLSearchParams([...q].filter(([k]) => k !== 'compare'))
                : href({ compare: '1' })
            }
          >
            {compare ? 'Single' : 'Compare'}
          </a>
          <a href="?sequence&clean&preset=first">Sequence</a>
          <input
            aria-label="Timeline"
            type="range"
            min="0"
            max={end}
            value={Math.round(t)}
            onChange={(e) => jump(+e.target.value)}
          />
          {Object.entries(beats).map(([k, n]) => (
            <button key={k} onClick={() => jump(n)}>
              {k}
            </button>
          ))}
          <form
            key={q.toString()}
            onSubmit={(e) => {
              e.preventDefault();
              const n = new URLSearchParams();
              new FormData(e.currentTarget).forEach((v, k) => n.set(k, String(v)));
              if (compare) n.set('compare', '1');
              update(n);
            }}
          >
            <label>
              preset
              <select
                value={s.key}
                onChange={(e) => {
                  const n = new URLSearchParams({ preset: e.target.value });
                  for (const k of [
                    'compare',
                    'speed',
                    'pace',
                    'layout',
                    'flag',
                    'shade',
                    'dim',
                    'still',
                    'preview',
                  ])
                    if (q.has(k)) n.set(k, get(k));
                  update(n);
                }}
              >
                {Object.keys(presets).map((v) => (
                  <option key={v}>{v}</option>
                ))}
              </select>
            </label>
            <input type="hidden" name="preset" value={s.key} />
            {field('seed', s.seed)}
            {field('chapter', s.chapter)}
            {field('kingdom', s.id, KINGDOM_IDS)}
            {field('edge', s.view.map.edge, ['', ...outskirts])}
            {field('bands', s.bands.slice(1).join(''))}
            {field('guardian', get('guardian'), ['', '0', '1', '2', '3'])}
            {field('castle', get('castle', s.key === 'intact' ? '0' : ''), ['', '0', '1', '2', '3'])}
            {field('flag', get('flag', 'B'), variants)}
            {field('layout', get('layout', 'C'), variants)}
            {field('shade', get('shade', 'local'), ['local', 'uniform'])}
            {field('dim', get('dim', '60'))}
            {field('pace', pace ?? 'Standard', Object.keys(pacing))}
            {field('speed', speed, ['sequenced', 'accelerated', 'instant'])}
            {field('still', +still, ['0', '1'])}
            {field(
              'hand',
              Object.keys(HANDS).find((k) => HANDS[k as keyof typeof HANDS].name === s.hand) ??
                'largeStraight',
              Object.keys(HANDS),
            )}
            {field('score', String(s.score))}
            {field('gold', String(s.gold))}
            {field('count', s.badges.length)}
            {field('preview', get('preview'), ['', 'Portrait', 'Landscape'])}
            <label>
              badges
              <select
                multiple
                defaultValue={get('badges').split(',')}
                onChange={(e) => {
                  e.target.form!.querySelector<HTMLInputElement>('[name=badges]')!.value = [
                    ...e.target.selectedOptions,
                  ]
                    .map((o) => o.value)
                    .join(',');
                }}
              >
                {publicBadges.map((b) => (
                  <option key={b.key} value={b.key}>
                    {b.name}
                  </option>
                ))}
              </select>
            </label>
            <input type="hidden" name="badges" defaultValue={get('badges')} />
            <button>Apply & replay</button>
          </form>
        </aside>
      )}
    </main>
  );
}
