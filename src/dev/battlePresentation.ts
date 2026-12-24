import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { CompetitiveBattle, BattleAction } from '../game/battle';
import type { GameEvent } from '../game/types';
import type { MemberId as ParticipantId } from '../game/participantScope';
import type { Mode, Speed } from './NpcControls';
import { isRoundOpeningRoll } from '../game/openingThrow';

export const lines = {
  Hunter: 'Let’s see how quick you are.',
  Police: 'Let’s make this quick.',
  Enforcer: 'Let’s settle this.',
  Wanderer: 'I’ve been practicing.',
};
export const expressions = ['neutral', 'engaged', 'confident', 'stressed', 'relieved'] as const;
export type Expression = (typeof expressions)[number];
export function expression(lead: bigint, zone: bigint, stand: boolean, substantial = 60): Expression {
  if (stand) return 'stressed';
  if (-lead * 100n >= zone * BigInt(substantial)) return 'confident';
  return -lead * 10n > zone ? 'engaged' : 'neutral';
}
export function anticipation(mode: Mode, action: BattleAction, speed: Speed) {
  const rhythm = { Hunter: 0.9, Police: 1, Wanderer: 1.08, Enforcer: 1.1, Manual: 1 }[mode];
  const attack = action.type === 'PLAY';
  const beat = attack
    ? mode === 'Enforcer' && action.hand === 'fiveKind'
      ? 940
      : 810
    : action.type === 'MANUAL_REROLL'
      ? 310
      : 280;
  return speed === 'Instant' ? 0 : Math.round(beat * rhythm * (speed === 'Accelerated' ? 0.42 : 1));
}
type Stage =
  | 'interject'
  | 'joined'
  | 'toAlly'
  | 'ally'
  | 'dialogue'
  | 'reveal'
  | 'opponent'
  | 'hold'
  | 'slide'
  | 'human'
  | 'banner'
  | 'exhausted'
  | 'live';
export function bannerDuration(call: Call, speed: Speed) {
  const normal = call.counter
    ? 2000
    : call.recurring && !call.stand && !call.adrenaline
      ? (call.side === 'human' ? 600 : 750)
    : call.side === 'human'
      ? call.stand
        ? 1750
        : 1250
      : call.stand
        ? 2000
        : 1500;
  return speed === 'Instant' ? 0 : speed === 'Accelerated' ? normal * 0.4 : normal;
}

export type Call = {
  side: ParticipantId;
  stand: boolean;
  adrenaline?: boolean;
  counter?: boolean;
  recurring?: boolean;
  preview?: boolean;
};
export const params = new URLSearchParams(import.meta.env?.DEV ? globalThis.location?.search : '');
export const cinematic = !import.meta.env?.DEV || !globalThis.location?.search || params.has('intro') || params.has('banner');
export const reduced = () => params.has('reduced') || matchMedia('(prefers-reduced-motion: reduce)').matches;
const hold = Math.max(0, Math.min(4000, Number(params.get('hold') ?? 750) || 0));

// One cursor over immutable opening events. Never submit, seek or repeat an engine action here.
export function usePresentation(
  b: Pick<CompetitiveBattle, 'sequence' | 'recurringTurn' | 'lastStand' | 'result' | 'required'> & { active: ParticipantId },
  opening: readonly GameEvent[],
  enabled: boolean,
  speed: Speed,
  resolving: boolean,
  allied = false,
  identity: object = b,
  introduced = false,
  finished: ParticipantId[] = [],
) {
  const instant = speed === 'Instant';
  const [hidden, hide] = useState(document.hidden);
  useEffect(() => {
    const update = () => hide(document.hidden);
    document.addEventListener('visibilitychange', update);
    return () => document.removeEventListener('visibilitychange', update);
  }, []);
  const [paused, pause] = useState(enabled && !instant && !!opening.length && params.has('freeze'));
  const [stage, set] = useState<Stage>(() => {
    if (!enabled || instant || !opening.length) return 'live';
    if (introduced) return 'opponent';
    if (params.has('banner')) return 'banner';
    switch (params.get('intro')) {
      case 'human':
        return 'slide';
      case 'opponent':
      case 'rolls':
        return 'reveal';
      default:
        return 'dialogue';
    }
  });
  const [call, announce] = useState<Call>(() => ({
    side: params.has('banner') ? (params.get('banner') === 'human' ? 'human' : 'opponent') : b.active,
    stand: params.has('stand') || !!b.lastStand,
    recurring: b.recurringTurn,
    preview: params.has('banner'),
  }));
  const [index, seek] = useState(0);
  const [shifted, shift] = useState(false);
  const [reacted, react] = useState(false);
  const previous = useRef({ battle: identity, side: b.active, stand: !!b.lastStand });
  const seen = useRef(finished);
  const [exhausted, setExhausted] = useState<ParticipantId[]>([]);
  const exhaustionMs = b.result ? 1400 : 1050;
  const first = useRef(true);
  const landed = useRef<GameEvent | null>(null);
  const side = stage === 'ally' || stage === 'human' || stage === 'opponent' ? stage : null;
  const events = side ? opening.filter((e) => e.participant?.participantId === side) : [];
  const event = events[index];
  const preparing = !!side && !reduced() && events.findIndex(isRoundOpeningRoll) > index;
  const rate = speed === 'Accelerated' ? 0.42 : 1;
  const busy = stage !== 'live';
  const stop = hidden || paused;
  const advance = () => {
    if (stage === 'dialogue') set(allied ? 'interject' : 'reveal');
    else if (stage === 'interject') set('joined');
    else if (stage === 'joined') set('reveal');
    else if (stage === 'toAlly') set('ally');
    else if (stage === 'ally' && !event) set('banner');
    else if (stage === 'reveal') set('opponent');
    else if (event) seek(index + 1);
    else if (stage === 'opponent') set('hold');
    else if (stage === 'hold') {
      seek(0);
      set(params.get('intro') === 'opponent' ? 'live' : 'slide');
    } else if (stage === 'slide') set('human');
    else if (stage === 'human' && allied) {
      seek(0);
      set('toAlly');
    } else if (stage === 'human') set(params.get('intro') === 'human' ? 'live' : 'banner');
    else if (stage === 'banner' || stage === 'exhausted') set('live');
  };
  useLayoutEffect(() => {
    if (!enabled) return;
    if (previous.current.battle !== identity) {
      seen.current = finished;
      previous.current = { battle: identity, side: b.active, stand: !!b.lastStand };
      set('live');
      pause(false);
      return;
    }
    if (instant && busy) {
      pause(false);
      set('live');
      return;
    }
    if (resolving || busy) return;
    // Only show transitions after the action and its decision/playback have settled.
    const newlyFinished = finished.filter(id => !seen.current.includes(id));
    seen.current = finished;
    if (!instant && newlyFinished.length && (!b.result || ['comparison', 'exhaustion'].includes(b.result.reason))) {
      setExhausted(newlyFinished);
      set('exhausted');
      return;
    }
    if (!instant && !b.result && previous.current.side !== b.active) {
      announce({
        side: b.active,
        recurring: b.recurringTurn,
        stand: !!b.lastStand && (!allied || b.required > 0n),
        adrenaline: !!b.lastStand,
        counter:
          previous.current.stand &&
          !!b.lastStand &&
          (previous.current.side === 'opponent') !== (b.active === 'opponent'),
      });
      set('banner');
    }
    previous.current.side = b.active;
    previous.current.stand = !!b.lastStand;
  }, [identity, b.sequence, resolving, busy, enabled, instant]);
  useLayoutEffect(() => {
    if (stage === 'live') {
      shift(false);
      react(false);
      first.current = false;
    }
    if (stage === 'banner' && (params.has('immediate') || reduced())) react(true);
    if (stage === 'banner' && (reduced() || call.preview)) shift(true);
    if (side && !event) advance();
  }, [stage, index]);
  useEffect(() => {
    if (!busy || stop || instant || stage === 'dialogue') return;
    if (event && event === landed.current) {
      advance();
      return;
    }
    const timers: number[] = [];
    const after = (ms: number, fn: () => void) => timers.push(window.setTimeout(fn, ms * rate));
    if (stage === 'exhausted') after(exhaustionMs, advance);
    else if (stage === 'joined') after(1250, advance);
    else if (stage === 'toAlly') after(reduced() ? 0 : 360, advance);
    else if (stage === 'banner') {
      after(100, () => shift(true));
      after(call.recurring && !call.stand && !call.adrenaline ? 125 : 235, () => react(true));
      after(bannerDuration(call, speed) / rate, advance);
    } else if (event) {
      // DiceRow normally advances this via its last flight. Keep a failsafe for lost canvases.
      after(isRoundOpeningRoll(event) && !reduced() ? 4000 / rate : reduced() ? 0 : 60, advance);
    } else if (stage === 'reveal') after(reduced() ? 0 : 190, advance);
    else if (stage === 'hold') after(reduced() ? 140 : hold, advance);
    else if (stage === 'slide') after(reduced() ? 0 : 360, advance);
    return () => timers.forEach(clearTimeout);
  }, [stage, index, stop, speed]);
  const target =
    stage === 'exhausted' ? exhausted[0] : stage === 'banner'
      ? shifted
        ? call.side
        : null
      : stage === 'toAlly' || stage === 'ally'
        ? ('ally' as const)
        : stage === 'slide' || stage === 'human'
          ? 'human'
          : busy
            ? 'opponent'
            : null;
  return {
    stage,
    preparing,
    exhausted,
    bannerMs: stage === 'exhausted' ? exhaustionMs * rate : bannerDuration(call, speed),
    call,
    event,
    reacted,
    rate,
    busy,
    target,
    paused,
    pause,
    hidden,
    advance: () => {
      if (stage === 'banner' && call.stand && !reacted) {
        react(true);
        shift(true);
        return;
      }
      advance();
    },
    skip: () => {
      pause(false);
      set('live');
    },
    complete: (e: GameEvent | null) => {
      if (e && e === event) {
        landed.current = e;
        if (!stop) advance();
      }
    },
    opening: busy && first.current,
  };
}
export type Presentation = ReturnType<typeof usePresentation>;
