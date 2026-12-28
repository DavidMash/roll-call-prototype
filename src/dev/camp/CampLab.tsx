import { useEffect, useMemo, useState } from 'react';
import { useReducedMotion } from '@mantine/hooks';
import { geography, outskirts, type Feature } from '../../game/worldMap';
import { guardian, KINGDOM_IDS } from '../../game/kingdoms';
import { TREASURIES, treasuryForChapter } from '../../game/treasuries';
import { landscape } from '../../components/mapLandscape';
import { WorldMap, mapArt } from '../../components/WorldMap';
import { roundFire } from './hearth';
import { clearing, fireDefaults, names } from './clearing';
import { Scene } from './Scene';
import { Eyes } from './Artwork';
import { treatments, type Motif } from './Framing';
import { VisitorPreview } from './VisitorPreview';
import { visitors, chooseSide, timings, cues, dialogue } from './visitor';
import { characters } from '../../game/characters';
import { Cinema } from './Cinema';
import { films, beats, shot } from './discovery';
import { devicePreferences, parseGameSpeed, PLAYBACK_SPEED_OPTIONS } from '../../uiSettings';
import './camp.css';

const presets: Record<string, string> = {
  'First night': 'chapter=1&round=2&state=0',
  Trainer: 'chapter=1&round=2&state=1',
  Dealer: 'chapter=1&round=4&state=2',
  'Before Inferno': 'round=1&state=2',
  'After Inferno': 'round=1&state=3',
  Smith: 'round=4&state=4',
  'All four': 'state=4',
  'Guardian eve': 'round=6',
  'Map scars only': 'view=Map&chapter=3&scar=1&round=2&edge=Woodland&seed=ember-5&kingdom=clockwork',
  Desert: 'left=cactus&right=rock',
  Woodland: 'left=pines&right=pine',
  Village: 'left=houses&right=watch',
  Mixed: 'left=pines&right=houses',
  ...Object.fromEntries(KINGDOM_IDS.map((k) => [k, 'kingdom=' + k + '&round=6&chapter=3&view=Map'])),
};
const rounds = [1, 2, 3, 4, 5, 6],
  features: Motif[] = [...(Object.keys(mapArt) as Feature[]), 'cactus'];
export default function CampLab() {
  const [q, set] = useState(() => new URLSearchParams(location.search));
  const reduced = useReducedMotion();
  const get = (key: string) => q.get(key) ?? '';
  function choice<T extends string>(k: string, list: readonly T[], fallback: T) {
    return list.find((x) => x === get(k)) ?? fallback;
  }
  function num(k: string, fallback: number, min: number, max: number) {
    const n = Number(get(k) || fallback);
    return Number.isFinite(n) ? Math.min(max, Math.max(min, Math.round(n))) : fallback;
  }
  function update(changes: Record<string, string | number> | string) {
    const next = typeof changes === 'string' ? new URLSearchParams(changes) : new URLSearchParams(q);
    if (typeof changes !== 'string')
      for (const [k, v] of Object.entries(changes))
        if (v === '') next.delete(k);
        else next.set(k, String(v));
    if (typeof changes !== 'string' && get('visitor') === 'Sequence' && view === 'Visitors') {
      const current = document.querySelector<HTMLElement>('.visitor-film')?.dataset.id;
      if (changes.at === '' || changes.visitor || changes.view) next.delete('step');
      else if (current && (changes.at !== undefined || changes.details))
        next.set('step', String(visitors.findIndex((x) => x === current)));
    }
    if (typeof changes !== 'string' && !('details' in changes) && !('clean' in changes))
      next.delete('details');
    if (typeof changes === 'string' || Object.keys(changes).some((k) => !['pause', 'clean'].includes(k)))
      finish('');
    history.replaceState(null, '', location.pathname + '?' + next);
    set(next);
  }
  const clean = get('clean') === '1';
  useEffect(() => {
    function esc(e: KeyboardEvent) {
      if (e.key === 'Escape' && get('details') === '1') {
        update({ details: '', at: duration, pause: 1 });
        return;
      }
      if (movie && clean && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey) {
        if (e.key === 'p') update({ pause: get('pause') === '1' ? '' : 1 });
        if (e.key === 'r') {
          replay((n) => n + 1);
          update({ at: '', pause: '', details: '' });
        }
      }
      if (e.key === 'Escape' && clean) update({ clean: '' });
      if (clean && e.key === 'ArrowUp') update({ frame: treatments[(treatments.indexOf(framing) + 1) % 4] });
      if (clean && e.key === 'ArrowRight')
        update({ edge: outskirts[(outskirts.indexOf(map.edge) + 1) % outskirts.length] });
    }
    window.addEventListener('keydown', esc);
    return () => window.removeEventListener('keydown', esc);
  }, [q]);
  const seed = get('seed') || 'roll-1ulvv9w-1gxjgop',
    chapter = num('chapter', 2, 1, 10000),
    round = num('round', 4, 1, 6),
    source = num('source', round - 1, 0, 6);
  const id = choice('kingdom', KINGDOM_IDS, 'militant'),
    edge = outskirts.find((x) => x === get('edge'));
  const { map, scales } = useMemo(
    () => landscape(geography(seed, chapter, id, edge), id),
    [seed, chapter, id, edge],
  );
  const bank = TREASURIES[treasuryForChapter(seed, chapter, 24)];
  const scar = chapter > 1 && source > 0 && source < 6 && get('scar') === '1';
  const damage = rounds.map((i) => (scar && i === source ? 3 : 0));
  const local = clearing(map, source);
  const sides = local.map((side, i) => {
    const kind = features.find((f) => f === get(i ? 'right' : 'left'));
    return kind ? { ...side, district: false, kind } : side;
  });
  const framing = choice('frame', treatments, q.has('variant') ? 'Original' : 'F2');
  const landmark = map.scenery.find(
    (item, i) =>
      item.district &&
      !local.some((x) => x.index === i) &&
      ['watch', 'gate', 'clock', 'mill', 'houses', 'flag'].includes(item.kind),
  );
  const view = choice('view', ['Scene', 'Cinema', 'Visitors', 'Compare', 'Map', 'Eyes'] as const, 'Scene');
  const still = !!num('reduced', Number(reduced), 0, 1);
  const visiting = view === 'Visitors';
  const movie = view === 'Cinema' || visiting;
  const visitor = choice('visitor', [...visitors, 'Sequence'] as const, 'caravan');
  const side = choice('side', ['Auto', 'Left', 'Right'] as const, 'Auto');
  const direction =
    side === 'Auto'
      ? chooseSide([seed, chapter, source, id, map.edge].join('/'), sides[0].kind, sides[1].kind)
      : side;
  const pace = choice('pace', ['Quick', 'Standard', 'Atmospheric'] as const, 'Standard');
  const sample = choice('sample', ['full', 'partial', 'fail'] as const, 'full');
  const [arrived, setArrived] = useState('');
  const film = choice('film', films, 'Trainer');
  const speed = parseGameSpeed(get('speed')) ?? devicePreferences().speed;
  const [restart, replay] = useState(0);
  const [result, finish] = useState('');
  const duration = visiting ? Math.ceil((timings[pace] * dialogue) / 3500) : shot(film, 0).duration;
  const seek = !visiting && film === 'Sequence' ? 0 : num('at', 0, 0, duration);
  const key = new URLSearchParams(q);
  key.delete('pause');
  key.delete('clean');
  key.set('effective', String(still));
  const identity = restart + '?' + key;
  const prior = num('prior', shot(film, 0).previous, 0, 4);
  const variant = choice('variant', ['A', 'B', 'C'] as const, 'B');
  const state = num('state', 4, 0, 4);
  const percent = (key: string) => num(key, key === 'ambient' ? 115 : 100, 0, 200) / 100;
  const visible = names.map((n, i) => !!num(n, Number(i < state), 0, 1));
  const heat = view === 'Cinema' && film === 'Inferno' ? 0 : num('heat', 0, 0, 3);
  const fire = heat
    ? roundFire(heat)
    : {
        ...fireDefaults,
        particles: num('particles', 118, 20, 230),
        glow: percent('glow'),
        smoke: percent('smoke'),
        sparks: percent('sparks'),
      };

  function select(k: string, label: string, options: readonly (string | number)[], value: string | number) {
    return (
      <label>
        {label}
        <select
          aria-label={label}
          value={value}
          onChange={(e) =>
            update({
              [k]: e.target.value,
              ...(k === 'visitor' || k === 'view' ? { at: '', pause: '' } : {}),
              ...(k === 'state' ? Object.fromEntries(names.map((n) => [n, ''])) : {}),
            })
          }
        >
          {options.map((x) => (
            <option key={x} value={x}>
              {x === ''
                ? 'Auto'
                : k === 'visitor' && x !== 'Sequence'
                  ? characters[x as (typeof visitors)[number]][0]
                  : x}
            </option>
          ))}
        </select>
      </label>
    );
  }
  function toggle(k: string, label: string, checked = get(k) === '1') {
    return (
      <label>
        <input type="checkbox" checked={checked} onChange={() => update({ [k]: Number(!checked) })} />
        {label}
      </label>
    );
  }
  return (
    <main className={'night-lab' + (clean ? ' clean' : '')}>
      <section
        className={'night-stage ' + view}
        onDoubleClick={() => !movie && update({ clean: clean ? '' : 1 })}
      >
        {view === 'Map' && (
          <div className="origin" title="White marker indicates the Camp source">
            <WorldMap
              map={map}
              chapter={chapter}
              id={id}
              step={scar ? source : Math.max(0, source - 1)}
              damage={damage}
              scales={scales}
              instant
              treasury={bank.name}
              treasuryColor={bank.primary}
            />
            <svg className="survey" viewBox="0 0 560 560">
              {local.map(({ at }, i) => (
                <circle
                  key={i}
                  cx={72 + 52 * at[0]}
                  cy={488 - 52 * at[1]}
                  r="30"
                  fill="none"
                  stroke="#ffda81"
                  strokeDasharray="4 5"
                  strokeWidth="1.8"
                />
              ))}
            </svg>
          </div>
        )}
        {view === 'Eyes' ? (
          <svg viewBox="0 0 600 440">
            {names.map((n, i) => (
              <g key={n} transform={'translate(0 ' + (65 + 105 * i) + ')'}>
                {[125, 355, 530].map((x, j) => (
                  <g
                    key={x}
                    opacity={j === 2 ? 0.72 : 1}
                    transform={'translate(' + x + ' 0) scale(' + (j === 2 ? 0.58 : 1.65) + ')'}
                  >
                    <Eyes index={i} alt={j === 1} />
                  </g>
                ))}
              </g>
            ))}
          </svg>
        ) : (
          (view === 'Compare' ? treatments.slice(1) : [framing]).map((v) => {
            const scene = (
              <Scene
                key={view + v}
                variant={v === 'Original' ? variant : 'B'}
                sides={sides}
                uniform={id === 'hypnotized'}
                guides={!clean && get('guides') === '1'}
                surround={{
                  frame: v,
                  reach: Math.max(0.7, Math.min(1.25, percent('reach'))),
                  ambient: percent('ambient'),
                  fuller: get('pine') !== '0',
                  shade: percent('shade'),
                  warmth: percent('warmth'),
                  ink: guardian(id).primary,
                  far: num('far', v === 'F2' && sides.some((side) => side.district) ? 1 : 0, 0, 1)
                    ? landmark?.kind
                    : undefined,
                }}
                moon={num('moon', round, 1, 6)}
                light={percent('moonlight')}
                visible={visible}
                alt={get('alt') === '1'}
                eyes={percent('brightness')}
                scale={Math.min(1.5, Math.max(0.5, percent('scale')))}
                density={num('density', 1, 0, 2)}
                fire={fire}
                zoom={Math.min(1.4, Math.max(0.5, percent('fire')))}
                blink={!still && get('fixed') !== '1'}
                paused={still || get('pause') === '1'}
                frame={num('ms', 1250, 0, 60000) / 1000}
              />
            );
            if (!movie) return scene;
            if (visiting)
              return (
                <VisitorPreview
                  stepIndex={num('step', 0, 0, 5)}
                  key={identity}
                  visitor={visitor}
                  sample={sample}
                  details={get('details') === '1'}
                  side={direction}
                  duration={timings[pace]}
                  paused={get('pause') === '1'}
                  guides={!clean && get('guides') === '1'}
                  seek={seek}
                  speed={speed}
                  still={still}
                  onDialogue={() => setArrived(identity)}
                >
                  {scene}
                </VisitorPreview>
              );
            if (result.startsWith(identity + '|'))
              return (
                <button key="end" onClick={() => replay(restart + 1)}>
                  Preview complete · {result.split('|').pop()} · Replay
                </button>
              );
            return (
              <Cinema
                key={identity}
                film={film}
                speed={speed}
                still={still}
                paused={get('pause') === '1'}
                seek={seek}
                reaction={get('react') !== '0'}
                previous={prior}
                onComplete={(dest) => finish(identity + '|' + dest)}
              >
                {scene}
              </Cinema>
            );
          })
        )}
      </section>
      {!clean && (
        <aside>
          <header>
            Camp <span> / Night studies</span>
          </header>
          {select('heat', 'Round fire', [0, 1, 2, 3], heat)}
          <nav>
            <button onClick={() => update({ clean: 1 })}>Fullscreen</button>
            <button onClick={() => update({ pause: get('pause') === '1' ? '' : 1 })}>
              {get('pause') === '1' ? 'Resume' : 'Pause'}
            </button>
            <button onClick={() => update('')}>Reset</button>
          </nav>
          <label>
            Preset
            <select value="" onChange={(e) => update(presets[e.target.value])}>
              <option disabled value="">
                Choose…
              </option>
              {Object.keys(presets).map((k) => (
                <option key={k}>{k}</option>
              ))}
            </select>
          </label>
          {select('view', 'View', ['Scene', 'Cinema', 'Visitors', 'Compare', 'Map', 'Eyes'], view)}
          {movie && (
            <>
              {visiting ? (
                <>
                  {select('visitor', 'Visitor', [...visitors, 'Sequence'], visitor)}
                  {select('side', 'Entrance', ['Auto', 'Left', 'Right'], side)}
                  {select('pace', 'Pacing', Object.keys(timings), pace)}
                  {select('sample', 'Settlement', ['full', 'partial', 'fail'], sample)}
                  {get('details') === '1' && (
                    <button onClick={() => update({ details: '', at: duration, pause: 1 })}>
                      Back to dialogue · Esc
                    </button>
                  )}
                  <output>
                    From {direction} · {timings[pace]} ms to name
                  </output>
                  <nav>
                    <button
                      onClick={() =>
                        update({
                          view: 'Cinema',
                          film: 'Visit',
                          prior: state,
                          at: '',
                          pause: '',
                          details: '',
                        })
                      }
                    >
                      Ordinary visit
                    </button>
                    <button
                      disabled={arrived !== identity || visitor === 'Sequence'}
                      onClick={() => update({ details: 1 })}
                    >
                      Read-only settlement
                    </button>
                  </nav>
                </>
              ) : (
                select('film', 'Discovery', films, film)
              )}
              <label>
                Playback
                <select value={speed} onChange={(e) => update({ speed: e.target.value })}>
                  {PLAYBACK_SPEED_OPTIONS.map((x) => (
                    <option key={x.value} value={x.value}>
                      {x.label}
                    </option>
                  ))}
                </select>
              </label>
              {!visiting &&
                film !== 'Sequence' &&
                select('prior', 'Prior watchers', ['', 0, 1, 2, 3, 4], get('prior'))}
              {!visiting && toggle('react', 'Eye reactions', get('react') !== '0')}
              {toggle('reduced', 'Reduced motion', still)}
              <nav>
                <button
                  onClick={() => {
                    replay(restart + 1);
                    update({ at: '', pause: '', details: '' });
                  }}
                >
                  Restart
                </button>
              </nav>
              {(visiting || film !== 'Sequence') && (
                <>
                  <label>
                    Standard ms
                    <input
                      type="range"
                      min="0"
                      max={duration}
                      id="camp-seek"
                      defaultValue={seek}
                      onChange={(e) => update({ at: e.target.value, pause: 1 })}
                    />
                  </label>
                  <nav>
                    {Object.entries(
                      visiting
                        ? Object.fromEntries(Object.entries(cues).map(([k, t]) => [k, t / dialogue]))
                        : beats,
                    ).map(([label, t]) => (
                      <button key={label} onClick={() => update({ at: Math.round(t * duration), pause: 1 })}>
                        {label}
                      </button>
                    ))}
                  </nav>
                </>
              )}
            </>
          )}
          <nav>
            {[100, 115, 120].map((n) => (
              <button key={n} onClick={() => update({ ambient: n })}>
                {n}%
              </button>
            ))}
          </nav>
          {toggle('pine', 'Pine offshoots', get('pine') !== '0')}
          {select('frame', 'Framing', treatments, framing)}
          <output>
            {view === 'Compare'
              ? 'Left to right · F1 / F2 / F3'
              : 'Original · map symbols / F1 · restrained / F2 · immersive / F3 · enclosed'}
          </output>
          {toggle('guides', visiting ? 'Path and bounds' : 'Eye bounds')}
          {select('far', 'Distance', ['', 0, 1], get('far'))}
          {['reach', 'ambient', 'shade', 'warmth'].map((k, i) => (
            <label key={k}>
              {['Scale', 'Brightness', 'Darkness', 'Firelight'][i]} · {Math.round(100 * percent(k))}
              <input
                type="range"
                min={i ? 0 : 70}
                max={i ? 200 : 125}
                value={100 * percent(k)}
                onChange={(e) => update({ [k]: e.target.value })}
              />
            </label>
          ))}
          <h3>Geography</h3>
          <output>
            {map.edge} · {source ? 'R' + source : 'Arrival'} ({map.path[Math.max(0, source - 1)].join(', ')})
            <br />
            {local.map((x, i) => (
              <span key={i}>
                {i ? 'Right' : 'Left'} · {x.kind} at {x.range.toFixed(2)} grid units{' '}
                {get(i ? 'right' : 'left') ? '(overridden)' : ''}
                <br />
              </span>
            ))}
            {scar ? 'Departure ring = source. Map-only damage.' : 'White marker = source.'} Dotted rings =
            nearest landmark and nearby counterpoint. Cactus is a manual study only.
          </output>
          <label>
            Seed
            <input value={seed} onChange={(e) => update({ seed: e.target.value })} />
          </label>
          {select('kingdom', 'Kingdom', KINGDOM_IDS, id)}
          <label>
            Chapter
            <input
              type="number"
              min="1"
              max="10000"
              value={chapter}
              onChange={(e) => update({ chapter: e.target.value })}
            />
          </label>
          {select('round', 'Upcoming Round', rounds, round)}
          {select('source', 'Source · 0 arrival', ['', 0, ...rounds], get('source'))}
          {select('edge', 'Outskirts', ['', ...outskirts], get('edge'))}
          {['left', 'right'].map((k) => (
            <div key={k}>{select(k, k, ['', ...features], get(k))}</div>
          ))}
          {view === 'Map' &&
            chapter > 1 &&
            source > 0 &&
            source < 6 &&
            toggle('scar', 'Map only · severe damage')}
          {framing === 'Original' && select('density', 'Scenery layers', [0, 1, 2], num('density', 1, 0, 2))}
          {select('moon', 'Moon', ['', ...rounds], get('moon'))}
          {(!movie || visiting) && (
            <>
              <h3>Watchers</h3>
              {select('state', 'Discovery', [0, 1, 2, 3, 4], state)}
              <nav>
                {names.map((n, i) => (
                  <div key={n}>{toggle(n, n, visible[i])}</div>
                ))}
              </nav>
              {framing === 'Original' && toggle('alt', 'Alternative eyes')}
              {toggle('fixed', 'Disable blinks')}
            </>
          )}
          <h3>Atmosphere</h3>
          {['brightness', 'scale', 'moonlight', 'fire', 'particles', 'glow', 'smoke', 'sparks'].map(
            (k, i) => {
              const min = [0, 50, 0, 50, 20, 0, 0, 0][i],
                max = [200, 150, 200, 140, 230, 200, 200, 200][i],
                value = num(k, k === 'particles' ? 118 : 100, min, max);
              return (
                <label key={k}>
                  {
                    [
                      'Eye light',
                      'Eye size',
                      'Moon light',
                      'Fire size',
                      'Particles',
                      'Glow',
                      'Smoke',
                      'Sparks',
                    ][i]
                  }{' '}
                  · {value}
                  <input
                    type="range"
                    min={min}
                    max={max}
                    value={value}
                    onChange={(e) => update({ [k]: e.target.value })}
                  />
                </label>
              );
            },
          )}
          {!movie && toggle('reduced', 'Reduced motion', still)}
          <label>
            {movie ? 'Timeline ms' : 'Capture ms'}
            <input
              type="number"
              disabled={view === 'Cinema' && film === 'Sequence'}
              value={movie ? seek : num('ms', 1250, 0, 60000)}
              onChange={(e) => update({ [movie ? 'at' : 'ms']: e.target.value, pause: 1 })}
            />
          </label>
          <output>
            In fullscreen, ↑ cycles framing and → cycles outskirts. In still studies double-click to toggle
            fullscreen. Esc returns. In fullscreen Cinema use P to pause and R to restart. Copy the address to
            share.
          </output>
        </aside>
      )}
    </main>
  );
}
