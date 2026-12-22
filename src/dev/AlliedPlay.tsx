import { useEffect, useRef, useState } from 'react';
import { TeamBattle } from '../game/teamBattle';
import { CompetitiveBattle, type BattleAction } from '../game/battle';
import { battlePlays } from '../game/battleAvailability';
import { observeBattle } from '../game/npcObservation';
import { HANDS } from '../game/hands';
import type { ControllerConfig } from '../game/npcController';
import { ITEMS } from '../game/items';
import { activeFace } from '../game/dice';

export function AlliedPlay({
  battle: b,
  controller,
  commit,
  busy = false,
}: {
  battle: TeamBattle | CompetitiveBattle;
  controller?: ControllerConfig;
  commit: () => void;
  busy?: boolean;
}) {
  const [paused, pause] = useState(false),
    [single, step] = useState(false),
    [delay, speed] = useState(500),
    [error, fail] = useState('');
  const planner = useRef<Worker | null>(null);
  const team = b instanceof TeamBattle ? b : null;
  const actor = b.result ? undefined : b.active;
  const seq = b.sequence;
  useEffect(() => {
    const worker = new Worker(new URL('./npc.worker.ts', import.meta.url), { type: 'module' });
    planner.current = worker;
    return () => worker.terminate();
  }, []);
  useEffect(() => {
    if (!actor || actor === 'human' || busy || error || (paused && !single)) return;
    const worker = planner.current!;
    const request =
      b instanceof TeamBattle
        ? b.request()
        : {
            request: JSON.stringify([b.scope('opponent'), b.turn, seq]),
            observation: observeBattle(b),
            config: controller,
          };
    let live = true;
    worker.onmessage = ({ data }) => {
      if (!live || data.request !== request.request || seq !== b.sequence) return;
      try {
        if (data.error) throw Error(data.error);
        if (b instanceof TeamBattle) b.accept(data);
        else {
          const r = b.submit(b.command(data.decision.action));
          if (r.error) throw Error(r.error);
        }
        step(false);
        commit();
      } catch (e) {
        fail(String(e));
      }
    };
    worker.onerror = (e) => fail(e.message);
    const timer = setTimeout(() => worker.postMessage(request), single ? 0 : delay);
    return () => {
      live = false;
      clearTimeout(timer);
      worker.onmessage = null;
      worker.onerror = null;
    };
  }, [b, seq, actor, paused, single, delay, busy, error]);
  const board = b.inspect('human').board;
  const ticket = team?.active && team.ticket();
  const send = (action: BattleAction) => {
    if (busy || seq !== b.sequence || actor !== 'human') return;
    try {
      if (b instanceof TeamBattle) b.human(ticket!, action);
      else {
        const r = b.submit(b.command(action));
        if (r.error) throw Error(r.error);
      }
      fail('');
      commit();
    } catch (e) {
      fail(String(e));
    }
  };
  const status = b.status('human');
  const actions: BattleAction[] = [];
  if (actor === 'human') {
    if (status.wager)
      actions.push(
        { type: 'ACCEPT_DOUBLE_OR_NOTHING' },
        { type: 'DECLINE_DOUBLE_OR_NOTHING', reason: 'ignored' },
      );
    else if (status.stage === 'decision') {
      const q = b.inspect('human').quests?.contracts.at(-1);
      if (q?.hunt?.pendingRound !== undefined)
        for (const decision of ['sell', 'leave'] as const)
          actions.push({ type: 'RESOLVE_PELT', decision, questId: q.id, round: q.hunt.pendingRound });
    } else if (status.stage === 'recovery') actions.push(...status.recoveries, { type: 'DECLINE_RECOVERY' });
    else {
      actions.push(...battlePlays(board));
      const options: Exclude<BattleAction, { type: 'DECLINE_RECOVERY' }>[] = [
        { type: 'TOGGLE_ALL_IN' },
        { type: 'TOGGLE_CHARGE' },
        { type: 'ACTIVATE_BURN_IT_DOWN' },
      ];
      for (const d of board.dice)
        options.push(
          { type: 'MANUAL_REROLL', dieIds: [d.id] },
          { type: 'DEPLOY_TANK', dieId: d.id },
          { type: 'INVOKE_CHAMELEON', dieId: d.id },
        );
      for (const item of board.itemInventory.slots)
        if (item) options.push({ type: 'ACTIVATE_ITEM', itemId: item.id });
      actions.push(
        ...options.filter((a) => !(b instanceof TeamBattle ? b.humanActionError(a) : b.error(b.command(a)))),
      );
    }
  }
  const diff = team ? team.position('home').lead : (b as CompetitiveBattle).difference;
  const result = b.result;
  const last = b.lastCommand;
  return (
    <section
      style={{
        background: '#162333',
        color: '#f4f1e8',
        padding: 16,
        overflowWrap: 'anywhere',
        borderRadius: 10,
      }}
    >
      <h2>
        {result ? result.outcome.toUpperCase() + ' · ' + result.reason : actor + ' turn'} · {diff.toString()}{' '}
        differential
      </h2>
      <p>
        Turn {b.turn} · {seq} commands · End Zone{' '}
        {(team?.zone ?? (b as CompetitiveBattle).endZone).toString()}
      </p>
      {!result && b.lastStand && (
        <strong>
          LAST STAND · {b.required ? b.required.toString() + ' more to survive' : 'Recovered'} · Adrenaline{' '}
          {team?.entitled.join(', ')}
        </strong>
      )}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBlock: 12 }}>
        {(team ? (['human', 'ally', 'opponent'] as const) : (['human', 'opponent'] as const)).map((id) => {
          const s = team
            ? team.inspect(id).board
            : (b as CompetitiveBattle).inspect(id === 'human' ? 'human' : 'opponent').board;
          const ap = team ? team.ap(id) : actor === id ? (b as CompetitiveBattle).ap : null;
          return (
            <article
              key={id}
              style={{
                flex: '1 1 190px',
                minWidth: 0,
                padding: 10,
                background: '#263851',
                borderTop: '3px solid ' + (actor === id ? '#ffde70' : '#607084'),
              }}
            >
              <strong>
                {id} {id !== 'human' && (team?.configuration.controllers[id].profile ?? controller?.profile)}
              </strong>
              <p>
                {s.score.toString()} points · {ap?.remaining ?? '–'} AP
              </p>
              <div>
                {s.dice.map((d) => (
                  <span key={d.id}>
                    {' '}
                    #{d.id} [{activeFace(d).rank}]{' '}
                  </span>
                ))}
              </div>
              {team?.status(id).stage === 'finished' ? 'Exhausted' : s.manualRerollsRemaining + ' rerolls'}
            </article>
          );
        })}
      </div>
      <p>
        {last?.participantId} · {last?.action?.type ?? 'Opening rolls'}{' '}
        {last?.action?.type === 'PLAY' && HANDS[last.action.hand].name}
      </p>
      <button
        onClick={() => {
          pause(!paused);
          step(false);
        }}
      >
        {paused ? 'Resume' : 'Pause'}
      </button>
      <button disabled={!paused || !actor || actor === 'human' || busy} onClick={() => step(true)}>
        Step
      </button>
      <select aria-label="Playback speed" value={delay} onChange={(e) => speed(Number(e.target.value))}>
        <option value={500}>Standard</option>
        <option value={100}>Fast</option>
        <option value={0}>Instant</option>
      </select>
      {error && <p role="alert">{error}</p>}
      {b.wagerDecision?.danger && (
        <p>
          Accepting this wager will leave you facing Knockout.{' '}
          {b.wagerDecision.blocked ? 'No recovery opportunity remains.' : 'Recovery is still possible.'}
        </p>
      )}
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          gap: 6,
          marginTop: 12,
          maxHeight: 320,
          overflowY: 'auto',
        }}
      >
        {actions.map((a, i) => (
          <button
            style={{ maxWidth: '100%', overflowWrap: 'anywhere', padding: 8 }}
            key={seq + '-' + i}
            disabled={busy || (a.type === 'ACCEPT_DOUBLE_OR_NOTHING' && b.wagerDecision?.blocked)}
            onClick={() => send(a)}
          >
            {a.type === 'PLAY'
              ? 'Play ' +
                HANDS[a.hand].name +
                ' · ' +
                a.dieIds.join(',') +
                ' · ' +
                (b instanceof TeamBattle
                  ? b.preview('human', a)
                  : b.preview('human', a.hand, a.dieIds, a.qualificationClaims)
                ).score.toString()
              : a.type === 'ACTIVATE_ITEM'
                ? 'Use ' + ITEMS[board.itemInventory.slots.find((x) => x?.id === a.itemId)!.type].name
                : a.type === 'MANUAL_REROLL'
                  ? 'Reroll ' + a.dieIds.join(',')
                  : a.type === 'RESOLVE_PELT'
                    ? a.decision
                    : a.type + ('dieId' in a ? ' ' + a.dieId : '')}
          </button>
        ))}
      </div>
    </section>
  );
}
