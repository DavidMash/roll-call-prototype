import { useState, useEffect, useRef } from 'react';
import { TeamBattle } from '../game/teamBattle';
import { membership } from '../game/participantScope';
import { battlePlays } from '../game/battleAvailability';
import { effectiveEffects } from '../game/specialDice';
import { newDiagnostic, scenarios } from './teamFixtures';

import { AlliedStage } from './AlliedStage';
import { AlliedPlay } from './AlliedPlay';
import { matches, scheduledConfig, type Match } from './teamFixtures';
import { InterventionReview, interventionCases } from './InterventionReview';
export default function TeamLab() {
  const demo = interventionCases.find(id => id === new URLSearchParams(location.search).get('intervention'));
  if (demo) return <InterventionReview name={demo} />;
  const name = new URLSearchParams(location.search).get('match');
  const match = matches.find((m) => m === name);
  return match ? <MatchLab name={match} /> : <Diagnostic />;
}
function MatchLab({ name }: { name: Match }) {
  const cinema = !new URLSearchParams(location.search).has('technical');
  const storage = (cinema ? 'team-stage/' : 'team-play/') + name;
  const [battle, setBattle] = useState(() => {
    const saved = sessionStorage.getItem(storage);
    return saved ? TeamBattle.restore(JSON.parse(saved)) : new TeamBattle(scheduledConfig(name));
  });
  const [, update] = useState(0);
  const [fresh] = useState(() => !sessionStorage.getItem(storage));
  useEffect(() => {
    if (cinema) sessionStorage.setItem(storage, JSON.stringify(battle.serialize()));
  }, [battle]);
  if (cinema)
    return (
      <AlliedStage
        battle={battle}
        fresh={fresh}
        commit={() => sessionStorage.setItem(storage, JSON.stringify(battle.serialize()))}
        restart={() => {
          sessionStorage.removeItem(storage);
          location.reload();
        }}
      />
    );
  return (
    <main style={{ padding: 16, maxWidth: 1050, margin: 'auto', background: '#101823', color: 'white' }}>
      <h1>Allied battles · {name}</h1>
      <nav style={{ display: 'flex', gap: 12, flexWrap: 'wrap', paddingBottom: 14 }}>
        {matches.map((m) => (
          <a style={{ color: '#ffda78' }} key={m} href={'?match=' + encodeURIComponent(m)}>
            {m}
          </a>
        ))}
      </nav>
      <AlliedPlay
        battle={battle}
        commit={() => {
          sessionStorage.setItem(storage, JSON.stringify(battle.serialize()));
          update((n) => n + 1);
        }}
      />
      <button
        onClick={() => {
          sessionStorage.removeItem(storage);
          setBattle(new TeamBattle(scheduledConfig(name)));
        }}
      >
        Reset battle
      </button>
    </main>
  );
}
function Diagnostic() {
  const scenario = scenarios.find((s) => s === new URLSearchParams(location.search).get('case')) ?? 'Police';
  const storage = 'team-lab/' + scenario;
  const [battle, setBattle] = useState(() => {
    const saved = sessionStorage.getItem(storage);
    return saved ? TeamBattle.restore(JSON.parse(saved)) : newDiagnostic(scenario);
  });
  const [sequence, setSequence] = useState(battle.sequence);
  const [error, setError] = useState('');
  const actor = battle.active;
  function save() {
    sessionStorage.setItem(storage, JSON.stringify(battle.serialize()));
    setSequence(battle.sequence);
  }
  const ticket = actor && battle.ticket();
  const human = battle.inspect('human').board;
  const c = battle.configuration;
  const position = battle.position('home');
  const next = actor === 'human' ? battlePlays(human)[0] : undefined;
  const offer = human.scoreWagers.pendingDoubleOrNothing;
  const arm = scenario === 'All In' && !sequence;
  const planner = useRef<Worker | null>(null);
  useEffect(() => {
    const worker = new Worker(new URL('./npc.worker.ts', import.meta.url), { type: 'module' });
    planner.current = worker;
    return () => worker.terminate();
  }, [battle]);
  useEffect(() => {
    if (!actor || actor === 'human') return;
    const worker = planner.current!;
    const request = battle.request();
    let live = true;
    worker.onmessage = ({ data }) => {
      if (!live || data.request !== request.request) return;
      try {
        if (data.error) throw Error(data.error);
        battle.accept(data);
        save();
      } catch (e) {
        setError(String(e));
      }
    };
    worker.onerror = (e) => setError(e.message);
    worker.postMessage(request);
    return () => {
      live = false;
      worker.onmessage = null;
      worker.onerror = null;
    };
  }, [battle, sequence, actor]);
  return (
    <main
      style={{
        padding: '1rem',
        maxWidth: 1100,
        margin: 'auto',
        overflowWrap: 'anywhere',
        color: '#f4edd9',
        background: '#151a23',
        minHeight: '100dvh',
      }}
    >
      <h1>Team ownership lab</h1>
      <a href="?match=Wanderer">Play allied battles</a>
      <nav style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
        {scenarios.map((s) => (
          <a key={s} style={{ color: '#ffda78' }} href={'?case=' + encodeURIComponent(s)}>
            {s}
          </a>
        ))}
      </nav>
      <h2>
        {scenario} · {position.score.toString()} vs {position.opposing.toString()}
      </h2>
      <p>
        Difference {position.lead.toString()} · {sequence} commands · {actor ?? 'Script complete'}
      </p>
      {error && <p role="alert">{error}</p>}
      {actor === 'human' && ticket && (
        <button
          onClick={() => {
            try {
              battle.human(
                ticket,
                offer ? { type: 'ACCEPT_DOUBLE_OR_NOTHING' } : arm ? { type: 'TOGGLE_ALL_IN' } : next!,
              );
              save();
            } catch (e) {
              setError(String(e));
            }
          }}
        >
          {offer ? 'Accept wager' : arm ? 'Arm All In' : 'Play ' + next?.hand}
        </button>
      )}
      <button
        onClick={() => {
          sessionStorage.removeItem(storage);
          setError('');
          setBattle(newDiagnostic(scenario));
          setSequence(0);
        }}
      >
        Reset
      </button>
      <section
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit,minmax(min(100%,260px),1fr))',
          gap: 12,
          marginTop: 16,
        }}
      >
        {(['human', 'ally', 'opponent'] as const).map((id) => {
          const { board, inventory } = battle.inspect(id);
          const combat = id === 'human' ? undefined : c.controllers[id].combat;
          return (
            <article
              key={id}
              style={{
                padding: 14,
                background: '#242e3d',
                borderTop: '3px solid ' + (membership[id].team === 'home' ? '#6bd6ae' : '#ff967e'),
              }}
            >
              <small>
                {membership[id].team.toUpperCase()} / {id}
              </small>
              <h2>{combat ? combat.character + ' · ' + combat.level : 'Player'}</h2>
              <strong>{board.score.toString()} points</strong>
              <p>
                {battle.ap(id).remaining} AP · {board.gold} Gold · {board.temper} Temper ·{' '}
                {board.manualRerollsRemaining} rerolls
              </p>
              {board.dice.map((d) => (
                <p key={d.id}>
                  Die {d.id} ·{' '}
                  {effectiveEffects(inventory.instances[d.id])
                    .map((e) => e.type + ' ' + e.level)
                    .join(', ') || 'Basic'}
                </p>
              ))}
              <details>
                <summary>Hands and counters</summary>
                {board.participant!.availableHands.map((h) => (
                  <div key={h}>
                    {h} {board.handLevels[h]} {board.consumed.includes(h) && 'spent'}
                  </div>
                ))}
                {JSON.stringify(board.dieRoundState, (_, v) => (typeof v === 'bigint' ? String(v) : v))}
              </details>
              <p>{battle.status(id).reason}</p>
            </article>
          );
        })}
      </section>
      <h3>Accepted actions</h3>
      {battle.events.map((r) => (
        <div key={r.sequence}>
          {r.sequence} · {r.participantId} · {r.action?.type ?? 'OPEN'} · {r.events.length} events
        </div>
      ))}
    </main>
  );
}
