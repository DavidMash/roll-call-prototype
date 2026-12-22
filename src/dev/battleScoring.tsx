import { useLayoutEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { scorePosition, type BattleAction } from '../game/battle';
import { projectHandEvents } from '../game/handPlayback';
import { SCORECARD_REFRESH_HOLD_MS, playbackBoard, isPresentationSilentEvent } from '../game/playback';
import { rivePlaybackDelay } from '../game/riveDicePresentation';
import { scoreTint } from '../game/scorePresentation';
import type { GameEvent } from '../game/types';
import { ScoreBurst, type Burst } from '../components/RoundScoreTransfer';
import { ScoreContributionFlight } from '../components/ScoreContributionFlight';

export function battleFrames(raw: readonly GameEvent[], action: BattleAction) {
  const events = projectHandEvents(raw, action.type === 'DECLINE_RECOVERY' ? null : action, true);
  return events
    .map((e, i) => ({ ...e, board: playbackBoard(events, i, e.board) }))
    .filter((e) => !isPresentationSilentEvent(e));
}
export function beatMs(e: GameEvent, rate: number) {
  if (e.type === 'SCORECARD_REFRESHED') return rate * SCORECARD_REFRESH_HOLD_MS.sequenced;
  const resource = e.dieGoldAward || e.type === 'TEMPER_CHANGED' || e.type === 'GOLD_SPENT';
  return rate * (rivePlaybackDelay(e, 'sequenced', false) + (e.scoreAward || e.wagerRemoval ? 600 : resource ? 700 : 0));
}
const scope = (side: string) => '.duel-board.' + side + ':not(.away)';

// Hold the equation first, then count the exact award across the shared particle flight.
export function useBattleTransfer(
  e: GameEvent | undefined,
  other: bigint,
  zone: bigint,
  rate: number,
  reduced: boolean,
) {
  const side = e?.participant?.participantId;
  const award = e?.scoreAward ?? e?.wagerRemoval;
  const [tick, show] = useState<{ event: GameEvent; value: bigint; tribute?:Burst; burst?: Burst }>();
  useLayoutEffect(() => {
    if (!e || !award || !side || reduced) return;
    let raf = 0;
    const duration = 600 * rate;
    const timer = setTimeout(
      () => {
        const rect = document.querySelector(scope(side) + ' .score-formula')?.getBoundingClientRect();
        const meter = document.querySelector('.pressure [role=meter]')?.getBoundingClientRect();
        const position =
          side !== 'opponent'
            ? scorePosition(award.after, other, zone)
            : scorePosition(other, award.after, zone);
        const burst =
          rect?.width && meter?.width && award.after > award.before
            ? {
                id: e.id,
                from: { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 },
                to: { x: meter.left + (meter.width * position) / 100, y: meter.top + meter.height / 2 },
                duration,
                color: scoreTint(e.handScore?.currentXMult ?? 1),
                barColor: side !== 'opponent' ? '#44cc82' : '#ed606c',
              }
            : undefined;
        const king=e.tributeTransfer && document.querySelector('.duel-names .opponent')?.getBoundingClientRect();
        const tribute=burst&&king?{...burst,to:{x:king.left+king.width/2,y:king.top+king.height/2},color:'#DBB15E',barColor:'#DBB15E'}:undefined;
        const start = performance.now();
        const advance = (now: number) => {
          const t = Math.max(0, Math.min(1, (now - start) / duration));
          show({
            event: e,
            value: award.before + ((award.after - award.before) * BigInt(Math.floor(t * 10000))) / 10000n,
            tribute:t<1?tribute:undefined,
            burst: t < 1 ? burst : undefined,
          });
          if (t < 1) raf = requestAnimationFrame(advance);
        };
        advance(start);
      },
      rivePlaybackDelay(e, 'sequenced', false) * rate,
    );
    return () => {
      clearTimeout(timer);
      cancelAnimationFrame(raf);
    };
  }, [e, other, zone, rate, reduced, award, side]);
  const current = tick?.event === e ? tick : undefined;
  return {
    pendingTribute:reduced||!award||current?.value===award.after?0n:e?.tributeTransfer??0n,
    landed: !!award && current?.value === award.after && !current.burst,
    score: reduced ? award?.after : (current?.value ?? award?.before),
    effects:
      e && side && !reduced
        ? createPortal(
            <>
              <ScoreContributionFlight scope={scope(side)} event={e} animatedDice rate={rate} />
              {current?.tribute && <><ScoreBurst burst={current.tribute}/><strong className="royal-tribute" style={{position:'fixed',zIndex:7000,left:current.tribute.to.x,top:current.tribute.to.y+16,color:'#DBB15E',background:'#111',pointerEvents:'none'}}>+{String(e.tributeTransfer)}</strong></>}
              {current?.burst && <ScoreBurst burst={current.burst} />}
            </>,
            document.body,
          )
        : null,
  };
}
