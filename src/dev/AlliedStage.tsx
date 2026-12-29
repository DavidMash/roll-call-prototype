import {pilot} from './powerLab/pilot';
import { battlePlays } from '../game/battleAvailability';
import { directActions } from '../components/DieDirectActions';
import { useEffect, useMemo, useRef, useState } from 'react';
import { BattlePreview, type PreviewProps } from './BattlePreview';
import { anticipation, usePresentation, reduced } from './battlePresentation';
import { battleFrames, beatMs } from './battleScoring';
import { AP_FLIGHT_MS } from './battleEnergy';
import { impactMs, zoneImpact } from './battleClimax';
import { TeamBattle } from '../game/teamBattle';
import { actionCost, type CompetitiveBattle, type BattleAction } from '../game/battle';
import { observeBattle } from '../game/npcObservation';
import type { ControllerConfig, NpcDecision } from '../game/npcController';
import { useSharedRiveDiceFile } from '../RiveDice';
import { ITEMS } from '../game/items';
import { HANDS, FINAL_RIGHT_HAND_ORDER } from '../game/hands';
import { observationDue } from '../game/encounterDialogue';
import type { GameEvent } from '../game/types';
import './battleLab.css';

type Props = Pick<PreviewProps, 'receipt' | 'continueRun' | 'restart'> & {
  battle: TeamBattle | CompetitiveBattle;
  reviewPilot?: () => BattleAction;
  onDecision?: (reason: string) => void;
  fresh: boolean;
  legacyKing?:boolean;
  introduced?:boolean;
  guardian?:import('./Guardian').Guardian;
  instant?:boolean;
  busy?: boolean;
  controller?: ControllerConfig;
  commit: (owner: TeamBattle | CompetitiveBattle) => void;
  error?: string;
};
type Response = { request: string; decision: NpcDecision; error?: string };
const options = new URLSearchParams(import.meta.env.DEV ? location.search : '');
import { useCampaignMenu } from '../components/TopHud';
export function AlliedStage(p: Props) {
  const campaign = useCampaignMenu();
  // Retain one coordinator across IndexedDB commits. The parent reloads its parked run after each write.
  const b = p.battle;
  const [c] = useState(() => b.configuration);
  const [team] = useState(() => (b instanceof TeamBattle ? b.configuration : null));
  const ally = team?.controllers.ally.profile;
  const mode = team?.controllers.opponent.profile ?? p.controller?.profile ?? 'Police';
  const education = team?.provenance?.education;
  const graduate = education && FINAL_RIGHT_HAND_ORDER.every((h) => education[h]);
  const teaching = team?.assistanceSource === 'quest' || (!!team && !team.assistanceSource && !!p.continueRun);
  const joining =
    ally === 'Hunter'
      ? 'I’ll take the next shot.'
      : ally === 'Wanderer'
        ? graduate
          ? 'I promised I’d be here.'
          : teaching
            ? 'You showed me how. Now let me help.'
            : observationDue(c.seed, 'allied/join', 1)
              ? 'They’re not alone.'
              : 'I’m coming with you.'
        : 'We stand together.';
  const [localSpeed, changeSpeed] = useState<PreviewProps['speed']>(() =>
    p.instant || options.has('instant') ? 'Instant' : options.has('fast') ? 'Accelerated' : 'Standard',
  );
  const speed = campaign ? campaign.speed === 'instant' ? 'Instant' :
    campaign.speed === 'accelerated' ? 'Accelerated' : 'Standard' : localSpeed;
  const [numbers, setNumbers] = useState<PreviewProps['numbers']>('pips');
  const [viewLock, setViewLock] = useState(false);
  const [notice, report] = useState('');
  const [intent, show] = useState<Response>();
  const [reaction, say] = useState<string>();
  const said = useRef(new Set<string>());
  const [playback, play] = useState<{
    frames: GameEvent[];
    launching: boolean;
    action?: BattleAction;
    before?: PreviewProps['boards'];
    flurry?: boolean;
  }>({ frames: [], launching: false });
  const seq = b.sequence;
  const actor = b.active ?? 'human';
  const zone = b instanceof TeamBattle ? b.zone : b.endZone;
  const instant = speed === 'Instant';
  const { frames, launching, action, before, flurry } = playback;
  const locked = !!frames.length || launching || !!(p.busy && b.result);
  const [opening] = useState(() => (p.fresh && !seq && !b.result ? b.events.flatMap((r) => r.events) : []));
  const scene = usePresentation(
    { active: actor, recurringTurn: b.recurringTurn, sequence: seq, result: b.result ?? null, lastStand: b.lastStand, required: b.required },
    opening,
    true,
    speed,
    locked,
    !!team,
    b,
    !!p.guardian || !!p.introduced,
    [...(['human','opponent'] as const).filter(id => b.status(id).stage === 'finished'),
      ...(b instanceof TeamBattle && b.status('ally').stage === 'finished' ? ['ally' as const] : [])],
  );
  const file = useSharedRiveDiceFile();
  const boards = useMemo(
    () => ({
      human: b.inspect('human'),
      opponent: b.inspect('opponent'),
      ally: b instanceof TeamBattle ? b.inspect('ally') : undefined,
    }),
    [b, seq],
  );
  const frame = launching ? undefined : frames[0];
  const advance = () =>
    play((old) => old !== playback ? old : (old.launching ? { ...old, launching: false } : { ...old, frames: old.frames.slice(1) }));
  useEffect(() => {
    if ((!frames.length && !launching) || scene.hidden || scene.paused) return;
    const side = frame?.participant?.participantId;
    const h = boards.human.board.score,
      a = boards.ally?.board.score ?? 0n,
      o = boards.opponent.board.score;
    const peer = side === 'opponent' ? h + a : o - (side === 'ally' ? h : a);
    const duration = launching
      ? AP_FLIGHT_MS * scene.rate
      : beatMs(frames[0], scene.rate) +
        (!reduced() && zoneImpact(frame, peer, zone) ? impactMs * scene.rate : 0);
    const timer = setTimeout(advance, instant ? 0 : duration);
    return () => clearTimeout(timer);
  }, [playback, scene.hidden, scene.paused, scene.rate]);
  const waiting = p.busy || scene.busy || scene.hidden || scene.paused || locked || b.result || p.error;
  function accept(a: BattleAction, response?: Response) {
    if (waiting || seq !== b.sequence || (!response && actor !== 'human')) return;
    try {
      const danger = b.required;
      const earned = b instanceof TeamBattle ? b.ap('human').earned : b.ap.earned;
      const raw =
        b instanceof TeamBattle
          ? response
            ? b.accept(response)
            : b.human(b.ticket(), a)
          : (() => {
              const r = b.submit(b.command(a));
              if (r.error) throw Error(r.error);
              return r.events;
            })();
      const refund = actor === 'human' && (b instanceof TeamBattle ? b.ap('human') : b.ap).earned > earned;
      show(undefined);
      report(refund ? 'Flurry · +1 AP' : '');
      let line: string | undefined;
      if (ally === 'Wanderer') {
        if (b.active === 'ally' && b.status('human').stage === 'finished') line = 'Leave this one to me.';
        if (actor === 'ally' && danger > 0n && b.required === 0n) line = 'We’re still in this!';
        else if (actor === 'ally' && a.type === 'PLAY' && education?.[a.hand])
          line = 'Just like you showed me!';
      }
      if (line && said.current.has(line)) line = undefined;
      if (line) said.current.add(line);
      say(line);
      play({
        frames: instant ? [] : battleFrames(raw, a),
        launching: !instant && !reduced() && actionCost(a) > 0,
        action: a,
        before: boards,
        flurry: refund,
      });
      if (response) p.onDecision?.(response.decision.reason);
      p.commit(b);
    } catch (e) {
      report(String(e));
    }
  }
  const worker = useRef<Worker | null>(null);
  useEffect(() => {
    const w = (worker.current = new Worker(new URL('./npc.worker.ts', import.meta.url), { type: 'module' }));
    return () => w.terminate();
  }, []);
  useEffect(() => {
    if (waiting || viewLock || actor === 'human' || intent) return;
    const w = worker.current!;
    const request =
      b instanceof TeamBattle
        ? b.request()
        : {
            request: JSON.stringify([b.scope('opponent'), seq, b.turn]),
            observation: observeBattle(b),
            config: p.controller,
          };
    w.onmessage = ({ data }: MessageEvent<Response>) => {
      if (data.request === request.request && seq === b.sequence)
        data.error ? report(data.error) : show(data);
    };
    w.onerror = (e) => report(e.message);
    w.postMessage(request);
    return () => {
      w.onmessage = null;
      w.onerror = null;
    };
  }, [seq, actor, !!waiting, viewLock, intent]);
  const planned = intent?.decision.action;
  useEffect(() => {
    if (!planned || !intent || waiting || viewLock) return;
    const timer = setTimeout(
      () => accept(planned, intent),
      anticipation(actor === 'ally' ? ally! : mode, planned, speed),
    );
    return () => clearTimeout(timer);
  }, [intent, !!waiting, viewLock, speed]);
  const human = boards.human.board;
  // Isolated recording driver. Submit ordinary human commands through the same commit barrier.
  useEffect(()=>{
    if (!import.meta.env.DEV || (!p.reviewPilot && (location.pathname!=='/camp-review' || !new URLSearchParams(location.search).has('pilot'))) ||
        waiting || viewLock || actor!=='human') return;
    const timer=setTimeout(()=>{
      if (p.reviewPilot) return accept(p.reviewPilot());
      if (new URLSearchParams(location.search).has('powerBattle')) return accept(pilot(b));
      if (human.boss?.type === 'warden' && human.boss.startingDieId === null) {
        accept({ type: 'UNLOCK_WARDEN_DIE', dieId: human.boss.encounterDieIds[0] });
        return;
      }
      const play=battlePlays(human).sort((a,c)=>Number(c.hand==='chance')-Number(a.hand==='chance'))[0];
      accept(b.status('human').stage==='recovery'?{type:'DECLINE_RECOVERY'}:play??{type:'MANUAL_REROLL',dieIds:[human.dice[0].id]});
    },instant?80:550);
    return ()=>clearTimeout(timer);
  },[seq,!!waiting,viewLock,actor,instant]);
  const abilities: BattleAction[] = [...b.status('human').recoveries];
  if (b.status('human').stage === 'recovery') abilities.push({ type: 'DECLINE_RECOVERY' });
  else {
    for (const item of human.itemInventory.slots)
      if (item?.state === 'held') {
        const target = ITEMS[item.type].target;
        if (target === 'hand')
          for (const hand of human.participant!.availableHands)
            abilities.push({ type: 'ACTIVATE_ITEM', itemId: item.id, target: { kind: 'hand', hand } });
        else if (target === 'ember') {
          for (const f of human.flameSlots)
            if (f)
              abilities.push({
                type: 'ACTIVATE_ITEM',
                itemId: item.id,
                target: { kind: 'ember', flameInstanceId: f.instanceId },
              });
        } else abilities.push({ type: 'ACTIVATE_ITEM', itemId: item.id });
      }
    for (const d of human.dice) if (d.owner === 'player')
      for (const action of Object.values(directActions(d))) if (action) abilities.push(action);
    const q = boards.human.quests?.contracts.at(-1);
    if (q?.hunt?.pendingRound !== undefined)
      for (const decision of ['sell', 'leave'] as const)
        abilities.push({ type: 'RESOLVE_PELT', decision, questId: q.id, round: q.hunt.pendingRound });
  }
  const buttons =
    actor === 'human' &&
    !locked &&
    abilities.map((a, i) => {
      if (
        a.type !== 'DECLINE_RECOVERY' &&
        (b instanceof TeamBattle ? b.humanActionError(a) : b.error(b.command(a)))
      )
        return null;
      return (
        <button key={i} onClick={() => accept(a)}>
          {a.type === 'ACTIVATE_ITEM'
            ? ITEMS[human.itemInventory.slots.find((it) => it?.id === a.itemId)!.type].name +
              (a.target?.kind === 'hand'
                ? ' · ' + HANDS[a.target.hand].name
                : a.target?.kind === 'ember'
                  ? ' · ' + a.target.flameInstanceId
                  : '')
            : a.type === 'RESOLVE_PELT'
              ? a.decision + ' Pelt'
              : a.type.replaceAll('_', ' ') + ('dieId' in a ? ' · D' + (human.dice.findIndex(d => d.id === a.dieId) + 1) : '')}
        </button>
      );
    });
  return (
    <BattlePreview
      {...{
        ally,
        joining,
        reaction,
        scene,
        speed,
        changeSpeed,
        mode,
        instant,
        numbers: campaign?.diceDisplay ?? numbers,
        setNumbers: campaign?.setDiceDisplay ?? setNumbers,
        file,
        setViewLock,
        launching,
        locked,
        frame,
      }}
      king={p.guardian??p.legacyKing}
      futureTribute={launching?0n:frames.slice(1).reduce((n,e)=>n+(e.tributeTransfer??0n),0n)}
      restoredSession={!p.fresh}
      saving={p.busy}
      teaching={teaching}
      settings={{
        combat: team?.controllers.opponent.combat,
        seed: c.seed,
        baseAP: { human: 1, opponent: 1, ...c.baseAP },
        human: c.human,
        upgrades: c.human.upgrades ?? { quicken: 0, flurry: false },
      }}
      battle={b}
      boards={launching && before ? before : boards}
      notice={p.error || notice}
      payment={locked && action ? { action, flurry: !!flurry } : undefined}
      playingHand={action?.type === 'PLAY'}
      npcDice={
        planned && 'dieIds' in planned
          ? (planned.dieIds ?? [])
          : planned && 'dieId' in planned && planned.dieId !== undefined
            ? [planned.dieId]
            : []
      }
      npcPlay={planned?.type === 'PLAY' ? planned : undefined}
      send={accept}
      finishOpening={() => {}}
      tools={null}
      footer={null}
      abilities={buttons}
      restart={p.restart}
      receipt={p.receipt}
      continueRun={p.continueRun}
      skip={() => play(old => old === playback ? { frames: [], launching: false } : old)}
      stepFrame={advance}
      select={() => {}}
    />
  );
}
