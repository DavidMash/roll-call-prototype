import { useState, useRef, useReducer } from 'react';
import { AlliedStage } from '../AlliedStage';
import { KINGDOMS } from '../../game/kingdoms';
import { decimalPips, finalizeScore } from '../../game/scoring';
import { exactRatioNumber } from '../../game/scoreMath';
import { builds, coefficients, pilot, setup, type Options, type Match } from './model';

const q = new URLSearchParams(location.search);
const models = ['Current', 'A', 'B', 'C', 'Final'];
function options() {
  const o = Object.fromEntries([...q].filter(([, v]) => v)) as unknown as Options;
  for (const k of ['stage', 'level', 'rate', 'leg'] as const) if (o[k]) o[k] = Number(o[k]);
  return {
    ...o,
    chapter: Number(o.chapter || 5),
    model: o.model || 'B',
    role: o.role || 'Guardian',
    kingdom: o.kingdom || 'clockwork',
    seed: o.seed || 'ember-5-0',
    build: o.build || 'established',
  };
}
function Controls({ o }: { o: Options }) {
  const field = (name: string, label: string, choices?: readonly string[], min?: number, max?: number) => {
    const value = String(o[name as keyof Options] ?? '');
    return (
      <label>
        {label}
        {choices ? (
          <select name={name} defaultValue={value}>
            {choices.map((v) => (
              <option key={v} value={v}>
                {v || 'Auto'}
              </option>
            ))}
          </select>
        ) : (
          <input
            type={min ? 'number' : 'text'}
            min={min}
            max={max}
            name={name}
            defaultValue={value}
            placeholder="Auto"
          />
        )}
      </label>
    );
  };
  return (
    <form className="powerControls">
      <button type="button" onClick={()=>document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()}>Fullscreen</button>
      <style>{`
 .powerControls{max-width:890px;margin:auto;color:#eee;background:#10151e;padding:18px;display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,185px),1fr));gap:14px;font:16px/1.5 monospace}
 .powerControls :is(input:not([type=checkbox]),select,button){background:#080a10;color:#7fe2dd;border:1px solid #426671;width:100%;padding:8px;font:inherit}
 .powerControls section{grid-column:1/-1;color:#ffd380}
 .powerControls a{color:#80dfff;padding:6px}
 `}</style>
      <section>
        ROLL CALL / POWER LAB · Controlled equipment and human Inferno
        <br />
        Same seed{' '}
        {models.map((model) => (
          <a key={model} href={'?' + new URLSearchParams({ ...Object.fromEntries(q), play: '1', model })}>
            {model}
          </a>
        ))}
      </section>
      {field('model', 'Profile', models)}
      {field('chapter', 'Chapter', undefined, 1, 250)}
      {field('kingdom', 'Kingdom', Object.keys(KINGDOMS))}
      {field('role', 'Opponent', Object.keys(coefficients))}
      {field('build', 'Human', builds)}
      {field('seed', 'Seed')}
      {field('first', 'First', ['', 'human', 'opponent'])}
      {field('ally', 'Assist', ['', 'Wanderer', 'Hunter'])}
      {field('curse', 'Hexer rejection', ['greedy', 'hollow', 'brittle', 'jealous', 'pandora', 'diminished'])}
      {field('leg', 'Police leg', ['', '2', '4', '5', '6'])}
      <section>
        Optional overrides · Opponent POWER takes precedence over coefficient. Current and Chapter 1 retain
        native equipment.
      </section>
      {field('rate', 'Coefficient %', undefined, 1, 500)}
      {field('manual', 'Exact POWER')}
      {field('stage', 'B/C gear tier', undefined, 1, 5)}
      {field('level', 'Flat Training', undefined, 1, 40)}
      {['fast', 'instant', 'reduced', 'auto', 'clean', 'failed', 'pair'].map((k, i) => (
        <label key={k}>
          <input type="checkbox" defaultChecked={q.has(k)} name={k} />{' '}
          {['Accelerated', 'Instant', 'Reduced motion', 'Auto human', 'Clean', 'Failed escape', 'NPC Missing Pair (test)'][i]}
        </label>
      ))}
      <button name="play" value="1">
        Start battle
      </button>
    </form>
  );
}
function Review({ m, o }: { m: Match; o: Options }) {
  const { battle: b, config: c } = m;
  const dialog = useRef<HTMLDialogElement>(null);
  const [, draw] = useReducer((x) => x + 1, 0);
  const [reason, setReason] = useState('');
  const zone = c.endZone!;
  const gear = c.opponent;
  return (
    <div data-power-turn={b.turn} data-outcome={b.result?.outcome} data-step={b.sequence}>
      <AlliedStage
        battle={b}
        guardian={m.guardian}
        fresh
        controller={m.controller}
        restart={() => location.reload()}
        commit={() => draw()}
        reviewPilot={q.has('auto') ? () => pilot(b) : undefined}
        onDecision={setReason}
      />
      {!q.has('clean') && (
        <>
          <button
            style={{
              position: 'fixed',
              left: '26%',
              top: 1,
              fontSize:12,
              zIndex: 300,
              background: '#122338',
              color: '#afe',
            }}
            onClick={() => dialog.current?.showModal()}
          >
            LAB
          </button>
          <dialog
            ref={dialog}
            style={{
              background: '#10151e',
              color: 'white',
              maxWidth: '98vw',
              maxHeight: '90dvh',
              overflow: 'auto',
              overflowWrap: 'anywhere',
            }}
          >
            <button onClick={() => dialog.current?.close()}>Back</button>{' '}
            <button onClick={() => location.reload()}>Restart</button>
            <p>
              {o.model} · {o.pair || o.manual || o.rate || o.stage || o.level ? 'Overrides requested' : 'Defaults'} ·{' '}
              {c.first} first · AP {JSON.stringify(c.baseAP)} · End Zone {String(zone)} · POWER ×
              {gear.npcPower?.exact ?? '1'} · Your Inferno ×
              {String(b.inspect('human').board.infernoMultiplier)}
            </p>
            {gear.inventory.roster.map(
              (id, i) =>
                id != null && (
                  <span key={id}>
                    D{i + 1}{' '}
                    {gear.inventory.instances[id].effects.map((e) => e.type + ' ' + e.level).join('+')} ·{' '}
                  </span>
                ),
            )}
            <p>{JSON.stringify(gear.levels)}</p>
            <p>{reason}</p>
            {b.events
              .flatMap((r) => r.events)
              .filter((e) => e.type === 'HAND_SCORE_FINALIZED')
              .slice(-6)
              .map((e, i) => {
                const h = e.handScore!,
                  pre = finalizeScore(
                    h.exactHalfPips ? decimalPips(h.exactHalfPips) : h.currentPips,
                    h.currentMultiplier,
                    h.currentXMult * h.bossFactor,
                    h.infernoMultiplier,
                  );
                return (
                  <div key={i}>
                    {e.participant?.participantId} {h.hand} · {pre.rawScore} × {h.npcPower?.exact ?? '1'} → {String(h.finalScore)} ·{' '}
                    {(exactRatioNumber(h.finalScore!, zone) * 100).toFixed(1)}% of zone
                  </div>
                );
              })}
            <Controls o={o} />
          </dialog>
        </>
      )}
    </div>
  );
}
export default function Lab() {
  const [o] = useState(options);
  const [result] = useState(() => {
    try {
      return q.has('play') ? setup(o) : null;
    } catch (e) {
      return String(e);
    }
  });
  return result && typeof result !== 'string' ? (
    <Review m={result} o={o} />
  ) : (
    <main style={{ height: '100dvh', overflow: 'auto', color: 'white', background: '#070910' }}>
      {result}
      <Controls o={o} />
    </main>
  );
}
