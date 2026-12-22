import { useState } from 'react';
import { WorldMap } from '../components/WorldMap';
import { geography, outskirts, validRoute, terrainFits, type Outskirts } from '../game/worldMap';
import { KINGDOM_IDS, guardian, type KingdomId } from '../game/kingdoms';
import { TREASURIES, treasuryForChapter } from '../game/treasuries';
const query = new URLSearchParams(location.search);
function param(key: string, max: number, initial: number) {
  const n = Number(query.get(key) ?? initial);
  return Number.isInteger(n) && n >= 1 && n <= max ? n : initial;
}
export default function WorldMapLab() {
  const [seed, setSeed] = useState(query.get('seed') || 'road-1');
  const [id, setId] = useState<KingdomId>(KINGDOM_IDS.find((x) => x === query.get('kingdom')) ?? 'clockwork');
  const [chapter, setChapter] = useState(param('chapter', 10000, 2));
  const [step, setStep] = useState(param('round', 6, 4) - 1);
  const [biome, setBiome] = useState(outskirts.find((o) => o === query.get('edge')));
  const [fire, setFire] = useState(query.get('damage') ?? 'mix');
  const [grid, setGrid] = useState(false),
    [future, setFuture] = useState(false),
    [take, replay] = useState(0);
  const map = geography(seed, chapter, id, biome);
  const valid = validRoute(map.path) && map.scenery.every((l) => terrainFits(map.path, l.at));
  const damage = Array.from({ length: 6 }, (_, i) =>
    chapter === 1 ? 0 : ['0', '1', '2', '3'].includes(fire) ? Number(fire) : i % 4,
  );
  return (
    <main
      style={{
        maxHeight: '100dvh',
        overflowY: 'auto',
        maxWidth: 1000,
        margin: 'auto',
        padding: 12,
        display: 'flex',
        gap: 14,
        flexWrap: 'wrap',
        alignItems: 'center',
        fontFamily: 'monospace',
      }}
    >
      <section style={{ flex: '2 1 410px', maxWidth: 'min(100%, 680px)', minWidth: 0, textAlign: 'center' }}>
        <h2 style={{ fontSize: 17, color: guardian(id).primary }}>{guardian(id).name}</h2>
        <WorldMap
          key={[seed, id, chapter, step, take].join('/')}
          map={map}
          id={id}
          chapter={chapter}
          step={step}
          grid={grid}
          future={future}
          damage={damage}
          treasury={TREASURIES[treasuryForChapter(seed, chapter)].name}
        />
        <p>
          CHAPTER {chapter} · ROUND {step + 1} · {map.edge}
        </p>
      </section>
      <section style={{ flex: '1 1 250px', display: 'grid', gap: 10, minWidth: 0 }}>
        <strong>MAP LAB · DEVELOPMENT</strong>
        <select aria-label="Kingdom" value={id} onChange={(e) => setId(e.target.value as KingdomId)}>
          {KINGDOM_IDS.map((k) => (
            <option value={k} key={k}>
              {guardian(k).name}
            </option>
          ))}
        </select>
        <select
          aria-label="Outskirts"
          value={biome ?? ''}
          onChange={(e) => setBiome((e.target.value as Outskirts) || undefined)}
        >
          <option value="">Seeded outskirts</option>
          {outskirts.map((x) => (
            <option key={x}>{x}</option>
          ))}
        </select>
        <input aria-label="Seed" value={seed} onChange={(e) => setSeed(e.target.value)} />
        <button onClick={() => setSeed(seed.replace(/(-\d+)?$/, (s) => '-' + (Number(s.slice(1) || 0) + 1)))}>
          Another seed
        </button>
        <label>
          Chapter{' '}
          <input
            type="number"
            min="1"
            max="10000"
            value={chapter}
            onChange={(e) => setChapter(Math.max(1, Math.min(10000, Math.floor(+e.target.value))))}
          />
        </label>
        <label>
          Round {step + 1}{' '}
          <input type="range" min="0" max="5" value={step} onChange={(e) => setStep(+e.target.value)} />
        </label>
        <button onClick={() => setStep((step + 1) % 6)}>Next destination</button>
        <button onClick={() => replay(take + 1)}>Replay travel</button>
        <label>
          Damage{' '}
          <select disabled={chapter === 1} value={fire} onChange={(e) => setFire(e.target.value)}>
            {['None', 'Low', 'Moderate', 'High', 'Mixed'].map((v, i) => (
              <option key={v} value={i === 4 ? 'mix' : i}>
                {v}
              </option>
            ))}
          </select>
        </label>
        <label>
          <input type="checkbox" checked={grid} onChange={() => setGrid(!grid)} /> Show grid
        </label>
        <label>
          <input type="checkbox" checked={future} onChange={() => setFuture(!future)} /> Reveal future paths
        </label>
        <output>
          {valid ? 'Clearance passed' : 'Invalid'} · {map.scenery.length} features
          <br />
          {map.path.map((p) => '(' + p + ')').join(' ')}
        </output>
      </section>
    </main>
  );
}
