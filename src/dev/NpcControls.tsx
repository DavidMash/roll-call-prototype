import { useEffect, useMemo, useRef, useState } from 'react';
import type { CompetitiveBattle, BattleCommand } from '../game/battle';
import { HANDS, handOptions } from '../game/hands';
import { observeBattle } from '../game/npcObservation';
import { profiles, type NpcDecision, type Profile, type Tier } from '../game/npcController';
import { stringifyExactJson } from '../game/scoreMath';

export type Mode = Profile | 'Manual';
export type Speed = 'Standard' | 'Accelerated' | 'Instant';
export const npcNames = Object.keys(profiles) as Profile[];
export function initialMode(): Mode {
  const p = new URLSearchParams(location.search).get('npc') as Profile;
  return Object.hasOwn(profiles, p) ? p : 'Manual';
}
export function initialTier(mode: Mode): Tier {
  const t = Number(new URLSearchParams(location.search).get('tier'));
  return t === 1 || t === 2 || t === 3 ? t : mode === 'Manual' ? 1 : profiles[mode].tier;
}
type RecordEntry = { id: string; reason: string; json: string; sequence: number };
import { anticipation } from './battlePresentation';
interface Props {
  choreography?: boolean;
  battle: CompetitiveBattle;
  combat?: import('../game/combatProfiles').CombatSettings;
  mode: Mode;
  tier: Tier;
  speed: Speed;
  locked: boolean;
  change: (m: Mode, t: Tier) => void;
  setSpeed: (s: Speed) => void;
  submit: (cmd: BattleCommand) => string | null;
  highlight: (
    ids: number[],
    play?: Extract<BattleCommand['action'], { type: 'PLAY' }>,
    label?: string,
  ) => void;
}
export function NpcControls({
  choreography,
  battle,
  combat,
  mode,
  tier,
  speed,
  locked,
  change,
  setSpeed,
  submit,
  highlight,
}: Props) {
  const key =
    'roll-call.dev.npc.' + (location.pathname.includes('battle-preview') ? 'preview:' : '') + location.search;
  const [paused, pause] = useState(() => sessionStorage.getItem(key + '.paused') === 'yes');
  const [step, setStep] = useState(false),
    [fault, setFault] = useState('');
  const [intention, showIntention] = useState('');
  const [history, record] = useState<RecordEntry[]>(() => {
    try {
      return (JSON.parse(sessionStorage.getItem(key) ?? '[]') as RecordEntry[]).filter(
        (r) => r.sequence <= battle.sequence,
      );
    } catch {
      return [];
    }
  });
  const endpoint = useRef({ submit, highlight });
  endpoint.current = { submit, highlight };
  const worker = useRef<Worker | null>(null),
    consecutive = useRef(0),
    seen = useRef(new Set<string>());
  const seq = battle.sequence,
    turn = battle.turn;
  const active = mode !== 'Manual' && battle.active === 'opponent' && !battle.result;
  const renewable = useMemo(() => {
    const { hands, inventory } = battle.configuration.opponent;
    if (hands.length === 1 && hands[0] === 'chance') return 'Chance is the entire scorecard.';
    const dice = inventory.roster.flatMap((id) => (id === null ? [] : [inventory.instances[id]]));
    if (
      dice.length &&
      dice.every(
        (d) => d.effects.every((e) => e.type === 'basic') && d.faces.every((f) => f.rank === d.faces[0].rank),
      ) &&
      handOptions(dice, [], [], undefined, hands).length === hands.length
    )
      return 'Every Hand qualifies on these fixed Basic Dice.';
    return '';
  }, [battle]);
  useEffect(
    () => () => {
      worker.current?.terminate();
      worker.current = null;
    },
    [],
  );
  useEffect(() => {
    if (!active) {
      consecutive.current = 0;
      seen.current.clear();
      return;
    }
    if (locked || (paused && !step) || fault) return;
    if ((consecutive.current >= 64 || renewable) && !step) {
      pause(true);
      setFault(
        renewable
          ? renewable + ' Unlimited refreshes are possible. Single-step this fixture.'
          : '64 consecutive commands reached. Inspect or single-step to continue.',
      );
      return;
    }
    const o = observeBattle(battle);
    const fingerprint = stringifyExactJson([
      o.visible.score,
      o.visible.gold,
      o.visible.dice,
      o.visible.dieRoundState,
      o.visible.consumed,
      o.visible.manualRerollsRemaining,
      o.status.stage,
      o.ap,
      o.required,
      o.peerScore,
    ]);
    if (seen.current.has(fingerprint) && !step) {
      pause(true);
      setFault('Repeated board state. Inspect before continuing.');
      return;
    }
    worker.current ??= new Worker(new URL('./npc.worker.ts', import.meta.url), { type: 'module' });
    const w = worker.current;
    let answered = false,
      canceled = false,
      revealTimer = 0,
      timer = 0;
    const fail = (msg: string) => {
      setFault(msg);
      pause(true);
      setStep(false);
    };
    const onError = (e: ErrorEvent) => fail(e.message);
    const onMessage = (
      e: MessageEvent<{ error?: string; decision: NpcDecision; ms: number; request: string }>,
    ) => {
      if (canceled || e.data.request !== request) return;
      answered = true;
      if (e.data.error) {
        fail(e.data.error);
        return;
      }
      const d = e.data.decision;
      const ids = 'dieIds' in d.action ? d.action.dieIds : 'dieId' in d.action ? [d.action.dieId] : [];
      const reveal = () =>
        endpoint.current.highlight(
          ids ?? [],
          d.action.type === 'PLAY' ? d.action : undefined,
          d.action.type === 'MANUAL_REROLL'
            ? 'REROLLING'
            : d.action.type.replace(/^ACTIVATE_/, '').replaceAll('_', ' '),
        );
      if (choreography && speed !== 'Instant') {
        if (d.action.type === 'PLAY') {
          endpoint.current.highlight(ids ?? [], undefined, 'SELECTING DICE');
          revealTimer = window.setTimeout(reveal, speed === 'Standard' ? 205 : 85);
        } else reveal();
      } else
        endpoint.current.highlight(
          ids ?? [],
          d.action.type === 'PLAY' && speed !== 'Instant' ? d.action : undefined,
        );
      showIntention(
        d.action.type === 'PLAY'
          ? 'Playing ' + HANDS[d.action.hand].name
          : d.action.type === 'MANUAL_REROLL'
            ? 'Rerolling ' + d.action.dieIds.map((id) => 'Die ' + (id + 1)).join(', ')
            : d.reason,
      );
      timer = window.setTimeout(
        () => {
          if (canceled || battle.sequence !== seq || battle.turn !== turn) return;
          const error = endpoint.current.submit({
            ...battle.scope('opponent'),
            turn,
            sequence: seq,
            action: d.action,
          });
          if (error) {
            fail(error);
            return;
          }
          // Record the acting side's unexpired budget, not the new actor's refill.
          const apAfter = battle.turn === turn && !battle.result ? battle.ap.remaining : 0;
          consecutive.current++;
          seen.current.add(fingerprint);
          record((old) => {
            const list = [
              {
                id: d.id,
                reason: d.reason,
                json: stringifyExactJson({ ...d, apAfter, latencyMs: Math.round(e.data.ms * 10) / 10 }, 2),
                sequence: seq + 1,
              },
              ...old,
            ].slice(0, 12);
            sessionStorage.setItem(key, JSON.stringify(list));
            return list;
          });
          setStep(false);
          endpoint.current.highlight([]);
        },
        choreography
          ? anticipation(mode, d.action, speed)
          : speed === 'Instant'
            ? 0
            : speed === 'Accelerated'
              ? 55
              : 240,
      );
    };
    const request = JSON.stringify([battle.scope('opponent').encounterId, mode, tier, seq, turn, combat]);
    w.addEventListener('message', onMessage);
    w.addEventListener('error', onError);
    w.postMessage({
      request,
      observation: o,
      config: { profile: mode, tier, combat: combat?.character === mode ? combat : undefined },
    });
    return () => {
      canceled = true;
      showIntention('');
      clearTimeout(timer);
      clearTimeout(revealTimer);
      w.removeEventListener('message', onMessage);
      w.removeEventListener('error', onError);
      if (!answered && worker.current === w) {
        w.terminate();
        worker.current = null;
      }
      endpoint.current.highlight([]);
    };
  }, [active, battle, combat, mode, tier, speed, locked, paused, step, seq, turn, fault, key, renewable]);
  return (
    <section aria-label="Opponent controls" className="npc-controls">
      <label>
        Opponent controller
        <select
          value={mode}
          onChange={(e) => {
            const m = e.target.value as Mode;
            change(m, m === 'Manual' ? 1 : profiles[m].tier);
            setFault('');
          }}
        >
          {(location.pathname.includes('battle-preview') ? npcNames : ['Manual', ...npcNames]).map((n) => (
            <option key={n}>{n}</option>
          ))}
        </select>
      </label>
      {mode !== 'Manual' && (
        <>
          <label>
            Intelligence
            <select value={tier} onChange={(e) => change(mode, Number(e.target.value) as Tier)}>
              {['Inexperienced', 'Competent', 'Skilled'].map((n, i) => (
                <option key={n} value={i + 1}>
                  {n}
                </option>
              ))}
            </select>
          </label>
          <label>
            NPC playback
            <select value={speed} onChange={(e) => setSpeed(e.target.value as Speed)}>
              {['Standard', 'Accelerated', 'Instant'].map((n) => (
                <option key={n}>{n}</option>
              ))}
            </select>
          </label>
          <button
            onClick={() => {
              pause(!paused);
              setFault('');
              setStep(false);
              seen.current.clear();
              consecutive.current = 0;
              sessionStorage.setItem(key + '.paused', paused ? 'no' : 'yes');
            }}
          >
            {paused ? 'Resume NPC' : 'Pause NPC'}
          </button>
          <button
            disabled={!active || locked || !paused}
            onClick={() => {
              setFault('');
              setStep(true);
            }}
          >
            Step NPC
          </button>
        </>
      )}
      {intention && <p aria-live="polite">{intention}</p>}
      {fault && <p role="status">{fault}</p>}
      <details>
        <summary>Decision inspector ({history.length})</summary>
        {history.map((r) => (
          <details key={r.sequence}>
            <summary>
              #{r.sequence} · {r.reason}
            </summary>
            <pre>{r.json}</pre>
          </details>
        ))}
      </details>
    </section>
  );
}
