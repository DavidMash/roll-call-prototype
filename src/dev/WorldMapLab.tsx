import { useState, useLayoutEffect, useRef } from 'react';
import { landscape } from '../components/mapLandscape';
import { WorldMap } from '../components/WorldMap';
import { geography, outskirts, validRoute } from '../game/worldMap';
import { KINGDOM_IDS, guardian } from '../game/kingdoms';
import { TREASURIES, TREASURY_IDS, treasuryForChapter } from '../game/treasuries';
import { compose, presets, type Density } from './mapStudies';
import './mapStudies.css';

const lights = { off: 0, reduced: 0.6, historical: 1, approved: 1.2, increased: 1.5 };
const variants = Object.keys(presets) as Density[];
function bounded(value: string | null, min: number, max: number, defaultValue: number) {
  const n = Number(value ?? defaultValue);
  return Number.isInteger(n) && n >= min && n <= max ? n : defaultValue;
}

import RoadLab from './RoadLab';
export default function WorldMapLab() {
  return new URLSearchParams(location.search).has('road') ? <RoadLab /> : <HistoryLab />;
}
function HistoryLab() {
  const [q, set] = useState(() => new URLSearchParams(location.search));
  const [take, replay] = useState(0);
  const root = useRef<HTMLElement>(null);
  function update(changes: Record<string, string | number>) {
    const next = new URLSearchParams(q);
    for (const [k, v] of Object.entries(changes))
      if (v === '') next.delete(k);
      else next.set(k, String(v));
    history.replaceState(history.state, '', '?' + next);
    set(next);
  }
  const seed = q.get('seed') || 'roll-1ulvv9w-1gxjgop';
  const id = KINGDOM_IDS.find((k) => k === q.get('kingdom')) ?? 'militant';
  const chapter = bounded(q.get('chapter'), 1, 10000, 2);
  const step = bounded(q.get('round'), 1, 6, 4) - 1;
  const biome = outskirts.find((x) => x === q.get('edge'));
  const treasury = TREASURY_IDS.find((k) => k === q.get('treasury'));
  const bank = TREASURIES[treasury ?? treasuryForChapter(seed, chapter)];
  const light =
    (Object.keys(lights) as (keyof typeof lights)[]).find((k) => q.get('light') === k) ??
    (q.has('density') || q.has('compare') ? 'historical' : 'approved');
  const fire = q.get('damage') ?? 'mix';
  const density = variants.find((x) => q.get('density') === x) ?? 'B';
  const scale = bounded(q.get('scale'), 80, 200, presets[density][1]);
  const progress = bounded(q.get('progress'), 0, 100, -1);
  const flag = (k: string) => q.get(k) === '1';
  const compare = flag('compare'),
    clean = flag('clean');
  const classic = compare || q.get('style') === 'classic' || (!q.has('style') && q.has('density'));
  const base = geography(seed, chapter, id, biome);
  const views = (compare ? variants : [density]).map((v) => ({
    v,
    ...(classic ? compose(base, v, compare ? presets[v][1] : scale) : landscape(base, id, scale)),
  }));
  const valid = validRoute(base.path) && views.every((v) => v.clear);
  const damage = base.path.map((_, i) => (chapter === 1 ? 0 : bounded(fire, 0, 3, i % 4)));
  const intensity = lights[light];
  useLayoutEffect(() => {
    root.current?.querySelectorAll<HTMLElement>('.atlas').forEach((el) => {
      for (const anim of el.getAnimations({ subtree: true })) {
        if (anim instanceof CSSAnimation && anim.animationName !== 'mapFlicker' && progress >= 0) {
          anim.pause();
          anim.currentTime = 14 * progress;
        }
      }
    });
  });
  useLayoutEffect(() => {
    if (clean) root.current?.focus();
  }, [clean]);
  function toggle(key: string, label: string) {
    return (
      <label>
        <input type="checkbox" checked={flag(key)} onChange={() => update({ [key]: flag(key) ? '' : 1 })} />{' '}
        {label}
      </label>
    );
  }
  function travel(round: number) {
    update({ round, progress: '' });
    replay((t) => t + 1);
  }
  return (
    <main
      ref={root}
      className={'map-study' + (compare ? ' compare' : '') + (clean ? ' clean' : '')}
      data-valid={valid}
      data-route={JSON.stringify(base.path)}
      data-edge={base.edge}
      data-bank={bank.name}
      onKeyDown={(e) => {
        if (e.key === 'Escape') update({ clean: '' });
      }}
      tabIndex={-1}
    >
      <div className="maps">
        {views.map(({ v, map, scales }) => (
          <section key={v}>
            {!clean && (
              <strong style={{ color: guardian(id).primary }}>
                {compare ? v + ' · ' : ''}
                {guardian(id).name}
              </strong>
            )}
            <WorldMap
              key={[seed, id, chapter, step, take].join('/')}
              map={map}
              scales={scales}
              treasuryColor={bank.primary}
              intensity={intensity}
              classic={classic}
              id={id}
              chapter={chapter}
              step={step}
              grid={flag('grid')}
              future={flag('future')}
              damage={damage}
              treasury={bank.name}
            />
            {!clean && (
              <small>
                CH {chapter} · R{step + 1} · {map.edge} · {map.scenery.length} groups
              </small>
            )}
          </section>
        ))}
      </div>
      <aside hidden={clean}>
        <a href={'?' + q + '&road=1'}>Departure preview</a>
        <strong>MAP LAB · DEVELOPMENT</strong>
        <label>
          Seed <input value={q.get('seed') ?? seed} onChange={(e) => update({ seed: e.target.value })} />
        </label>
        <button
          onClick={() =>
            update({ seed: seed.replace(/(-\d+)?$/, (s) => '-' + (Number(s.slice(1) || 0) + 1)) })
          }
        >
          Another seed
        </button>
        <label>
          Chapter{' '}
          <input
            type="number"
            min={1}
            max={10000}
            value={q.get('chapter') ?? chapter}
            onChange={(e) => update({ chapter: e.target.value })}
          />
        </label>
        <label>
          Kingdom{' '}
          <select value={id} onChange={(e) => update({ kingdom: e.target.value })}>
            {KINGDOM_IDS.map((k) => (
              <option key={k} value={k}>
                {guardian(k).name}
              </option>
            ))}
          </select>
        </label>
        <label>
          Treasury{' '}
          <select value={treasury ?? ''} onChange={(e) => update({ treasury: e.target.value })}>
            <option value="">Seeded · {bank.name}</option>
            {TREASURY_IDS.map((k) => (
              <option key={k} value={k}>
                {TREASURIES[k].name}
              </option>
            ))}
          </select>
        </label>
        <label>
          Outskirts{' '}
          <select value={biome ?? ''} onChange={(e) => update({ edge: e.target.value })}>
            <option value="">Seeded outskirts</option>
            {outskirts.map((x) => (
              <option key={x}>{x}</option>
            ))}
          </select>
        </label>
        <label>
          Round {step + 1}
          <input type="range" min={1} max={6} value={step + 1} onChange={(e) => travel(+e.target.value)} />
        </label>
        <button onClick={() => travel(((step + 1) % 6) + 1)}>Next destination</button>
        <button onClick={() => travel(step + 1)}>Replay travel</button>
        <label>
          Travel + arrival {progress < 0 ? 'Auto' : progress + '%'}
          <input
            type="range"
            min={0}
            max={100}
            value={progress < 0 ? 100 : progress}
            onChange={(e) => update({ progress: e.target.value })}
          />
        </label>
        <label>
          Lighting{' '}
          <select value={light} onChange={(e) => update({ light: e.target.value })}>
            {Object.keys(lights).map((k) => (
              <option key={k}>{k}</option>
            ))}
          </select>
        </label>
        <label>
          Composition{' '}
          <select
            disabled={compare}
            value={classic ? 'classic' : 'grouped'}
            onChange={(e) => update({ style: e.target.value, density: '', scale: '', light: '' })}
          >
            <option value="grouped">Campaign · grouped</option>
            <option value="classic">6F.1 · original</option>
          </select>
        </label>
        <label>
          Density{' '}
          <select
            disabled={compare || !classic}
            value={density}
            onChange={(e) => update({ density: e.target.value, scale: '' })}
          >
            {variants.map((k) => (
              <option key={k} value={k}>
                {k} · {presets[k][0]} / {presets[k][1]}%
              </option>
            ))}
          </select>
        </label>
        <label>
          Scale {compare ? 'presets' : scale + '%'}
          <input
            disabled={compare}
            type="range"
            min={80}
            max={200}
            value={scale}
            onChange={(e) => update({ scale: e.target.value })}
          />
        </label>
        <label>
          Damage{' '}
          <select disabled={chapter === 1} value={fire} onChange={(e) => update({ damage: e.target.value })}>
            {['None', 'Low', 'Moderate', 'Severe', 'Mixed'].map((x, i) => (
              <option key={x} value={i === 4 ? 'mix' : i}>
                {x}
              </option>
            ))}
          </select>
        </label>
        {toggle('grid', 'Show grid')}
        {toggle('future', 'Reveal future paths')}
        {toggle('compare', 'Compare A / B / C')}
        <button
          onClick={() => {
            update({ clean: 1 });
            root.current?.focus();
          }}
        >
          Clean view · Esc to return
        </button>
        <output>
          {valid ? 'Clearance passed' : 'Invalid'} · {base.path.map((p) => '(' + p + ')').join(' ')}
        </output>
      </aside>
    </main>
  );
}
