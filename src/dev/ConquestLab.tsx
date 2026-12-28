import { useEffect, useState, useMemo, useRef, useLayoutEffect, type CSSProperties } from 'react';
import { WorldMap } from '../components/WorldMap';
import { RoadArt } from './RoadArt';
import { Crown } from './Guardian';
import { AchievementBadgeIcon } from '../components/AchievementBadge';
import { compactScore, formatExactScore } from '../game/copy';
import { KINGDOM_IDS } from '../game/kingdoms';
import { outskirts } from '../game/worldMap';
import { HANDS } from '../game/hands';
import { devicePreferences, parseGameSpeed } from '../uiSettings';
import { beats, fixture, pacing, presets, progress, publicBadges, type Scene } from './conquest';
import './battleFinish.css';
import './conquest.css';

const variants = ['A', 'B', 'C'];
const sequence = ['first', 'light', 'middle', 'ignition', 'infernal'];
const end = beats.Ready;
function Landscape({ s, resolved, still }: { s: Scene; resolved: boolean; still: boolean }) {
  const trail = resolved ? s.final : { ...s.initial, final: true };
  return (
    <WorldMap
      {...s.view}
      id={s.id}
      chapter={s.chapter}
      treasury={s.bank.name}
      treasuryColor={s.bank.primary}
      step={6}
      trail={trail}
      damage={s.bands}
      instant={still}
      roadLayer={<RoadArt view={s.view} step={6} t={1} damage={s.bands} trail={trail} flag logs pulse={0} />}
    />
  );
}

function Celebration({
  s,
  t,
  variant,
  flag,
  dim,
  local,
  still,
  paused,
  onContinue,
  skip,
}: {
  s: Scene;
  t: number;
  variant: string;
  flag: string;
  dim: number;
  local: boolean;
  still: boolean;
  paused: boolean;
  onContinue: () => void;
  skip: () => void;
}) {
  const done = t >= end,
    resolved = t >= 1700;
  const map = useMemo(() => <Landscape s={s} resolved={resolved} still={still} />, [s, resolved, still]);
  const plane = useRef<HTMLDivElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const [detail, inspect] = useState('');

  useLayoutEffect(() => {
    const node = plane.current;
    if (!node) return;
    for (const a of node.getAnimations({ subtree: true })) {
      if (still || paused) {
        a.pause();
        a.currentTime = still ? 620 : t;
      } else if (a.playState === 'paused') a.play();
    }
  }, [paused, still, resolved, s, paused ? t : 0]);
  useEffect(() => {
    if (!done) dialog.current?.close();
  }, [done]);
  const fade = progress(t, 3830, 510),
    raise = progress(t, 2010, 780);
  const style = {
    '--ignite': s.initial.castle === 0 ? progress(t, 1700, 440) : 1,
    '--accent': s.g.primary,
    '--dim': (fade * dim) / 100,
    '--map': progress(t, 1010, 510),
    '--hoist': still ? 1 : raise,
    '--cloth': still ? 1 : progress(t, 2340, 510),
    '--flag': progress(t, 2010, still ? 650 : 300),
    '--flare': flag === 'B' ? progress(t, 2240, 500) * (1 - progress(t, 2740, 770)) : 0,
    '--trace': flag === 'C' ? progress(t, 1770, 580) * (1 - progress(t, 2380, 650)) : 0,
    '--title': progress(t, 3960, 380),
    '--realm': progress(t, variant === 'A' ? 3960 : 4270, 360),
    '--facts': progress(t, variant === 'A' ? 4220 : 4570, 400),
    '--badges': progress(t, variant === 'A' ? 4430 : 4850, 430),
    '--reaction': '1150ms',
    '--first': 1,
    '--last': 0.82,
    '--look': '0px',
    '--time': -t + 'ms',
  } as CSSProperties;
  function show(text: string) {
    inspect(text);
    dialog.current?.showModal();
  }
  function number(n: bigint, label: string, suffix = '') {
    return (
      <button
        className="cq-number"
        aria-label={label + ' ' + formatExactScore(n) + suffix}
        onClick={() => show(label + ' · ' + formatExactScore(n) + suffix)}
      >
        {compactScore(n)}
        {suffix}
      </button>
    );
  }
  const small = s.badges.length <= 3;
  return (
    <section
      className={'cq-scene cq-' + variant}
      style={style}
      data-still={still}
      data-local={local}
      data-ready={done}
      data-flag={flag}
      data-final={resolved}
      aria-label={s.g.name + ' conquest'}
    >
      <div className="cq-plane" ref={plane}>
        {map}
      </div>
      {t < 1150 && (
        <div className="cq-king" style={{ opacity: still ? 1 - progress(t, 710, 440) : 1 }}>
          <div className="finish-eyes">
            <Crown g={s.g} />
          </div>
        </div>
      )}
      <div className="cq-shade" />
      <div className="cq-copy" inert={!done}>
        <header>
          <h1>KINGDOM CONQUERED</h1>
          <h2>{s.g.name}</h2>
          <div>CHAPTER {s.chapter} COMPLETE</div>
        </header>
        <div className="cq-facts">
          <div>
            <span>Greatest Hand</span>
            <strong>
              {s.hand} <i>for</i> {number(s.score, 'Greatest Hand')}
            </strong>
          </div>
          <div>
            <span>Gold Earned</span>
            <strong>{number(s.gold, 'Gold Earned', 'G')}</strong>
          </div>
          {!!s.badges.length && (
            <div className="cq-badges">
              <span>Badges Obtained</span>
              <div className="cq-awards">
                {s.badges.slice(0, small ? 3 : 5).map((b) => (
                  <button
                    key={b.key}
                    aria-label={b.name}
                    title={b.name}
                    className={'achievement-badge accent-' + b.accent}
                    onClick={() => show(b.name + ' · ' + b.goal)}
                  >
                    <span className="achievement-badge-icon">
                      <AchievementBadgeIcon badge={b} size={21} />
                    </span>
                    {small && b.name}
                  </button>
                ))}
                {s.badges.length > 5 && (
                  <button onClick={() => show('Badges Obtained')} aria-label="View all obtained badges">
                    +{s.badges.length - 5}
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
      <button
        className="cq-action"
        onKeyDown={(e) => {
          if (e.repeat) e.preventDefault();
        }}
        onClick={() => (done ? onContinue() : skip())}
      >
        {done ? 'CONTINUE' : 'SKIP'}
      </button>
      <dialog ref={dialog} aria-label="Chapter detail">
        <div>{detail}</div>
        {detail === 'Badges Obtained' &&
          s.badges.map((b) => (
            <p key={b.key}>
              <AchievementBadgeIcon badge={b} />
              {b.name}
            </p>
          ))}
        <button onClick={() => dialog.current?.close()}>CLOSE</button>
      </dialog>
    </section>
  );
}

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
  const modes = compare ? variants : [variants.find((v) => v === get('layout')) ?? 'B'];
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
            {field('layout', get('layout', 'B'), variants)}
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
