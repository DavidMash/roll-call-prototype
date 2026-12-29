import { radiance } from '../game/overkill';
import { traceBeat } from '../scoreTrace';
import { goalPercent as percent, goalProjection } from '../game/scoreProjection';
import { Modal, Progress } from '@mantine/core';
import { createContext, useContext, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { compactProgress, formatExactScore, formatScoreProgress } from '../game/copy';
import { scoreTint } from '../game/scorePresentation';
import type { PlaybackSpeed } from '../game/playback';
import type { Board, GameEvent } from '../game/types';
import { ScoreContributionFlight } from './ScoreContributionFlight';

interface OutcomePulse { outcome: 'win' | 'bust'; duration: number; intensity: number; sparks: boolean }
const DisplayScore = createContext<{ value: bigint; light?: number; still: boolean; pulse?: OutcomePulse } | null>(null);
// The HUD can outlive the scoring queue while points are still travelling.
export const ScoreInTransit = createContext(false);
const Reliable = createContext<((value: boolean) => void) | null>(null);
const Projection = createContext<((value: bigint | null) => void) | null>(null);
const Endpoint = createContext<bigint | null>(null);

// RoundScreen owns the validated equation. Publish its endpoint to the sibling HUD,
// holding it only for a PLAY submitted from this selection.
export function useGoalProjection(score: bigint, amount: bigint | undefined, busy: boolean, reliable: boolean) {
  const certify = useContext(Reliable);
  useLayoutEffect(() => {
    certify?.(reliable && !busy);
    return () => certify?.(false);
  }, [certify, reliable, busy]);
  const publish = useContext(Projection);
  const playing = useRef(false);
  const endpoint = amount && amount > 0n ? score + amount : null;
  useLayoutEffect(() => {
    if (!busy) playing.current = false;
    if (!playing.current) publish?.(busy ? null : endpoint);
  }, [busy, endpoint, publish]);
  useLayoutEffect(() => () => publish?.(null), [publish]);
  return () => { playing.current = true; };
}

export function RoundScoreFraction({ score, target }: { score: bigint; target: bigint }) {
  const displayed=useContext(DisplayScore)?.value ?? score;
  const projected=useContext(Endpoint);
  const [open,setOpen]=useState(false);
  const full=formatScoreProgress(displayed,target);
  const short=compactProgress(displayed,target);
  if(short===full && (projected??0n)<1000000n)return <>{full}</>;
  return <><button type="button" className="exact-progress" title={full} aria-label={'Inspect Score and Goal '+full}
    onClick={()=>setOpen(true)}>{short}</button>
    <Modal opened={open} onClose={()=>setOpen(false)} title="Score and Goal" centered>
      <div style={{overflowWrap:'anywhere'}}>
        <p>Score · {formatExactScore(displayed)}</p><p>Goal · {formatExactScore(target)}</p>
        {displayed<target&&<p>Remaining · {formatExactScore(target-displayed)}</p>}
        {projected!==null&&<p>Projected · {formatExactScore(projected)}</p>}
      </div>
    </Modal></>;
}

export function RoundGoalBar({ score, target }: { score: bigint; target: bigint }) {
  const presentation = useContext(DisplayScore);
  const displayed = presentation?.value ?? score;
  const pulse = presentation?.pulse;
  const filled = percent(displayed, target);
  const projected = goalProjection(displayed, target, useContext(Endpoint));
  const light = projected?.reaches ? presentation?.light : undefined;
  return <Progress.Root data-radiant={light !== undefined || undefined} data-still={presentation?.still}
    style={{ '--light': light } as CSSProperties} data-testid="round-goal-progress" size={4} radius={0} transitionDuration={0}
    role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={filled}
    title={projected ? 'Projected total · ' + formatExactScore(projected.endpoint) + ' points from the current selection. Extra plays excluded.' : undefined}
    aria-description={projected ? 'Selected Hand projects ' + formatExactScore(projected.endpoint) + ' total points before any extra plays.' : undefined}
    aria-label="Round Goal progress" aria-valuetext={`${formatExactScore(displayed)} of ${formatExactScore(target)} points toward the Goal`}>
    <Progress.Section data-score-bar-fill withAria={false} value={filled} />
    {projected && <span aria-hidden="true" className="goal-projection" data-reaches={projected.reaches}
      data-endpoint={String(projected.endpoint)} style={{ left: projected.from + '%', right: (100 - projected.to) + '%' }} />}
    {light !== undefined && !presentation?.still && Array.from({ length: Math.floor(light * 7) }, (_, i) =>
      <i aria-hidden="true" className="anticipation-spark" key={i} style={{left: (11 + i * 37) % 98 + '%', animationDelay: -i * .39 + 's'}} />)}
    {pulse && <div aria-hidden="true" className="round-outcome-pulse" data-outcome={pulse.outcome}
      style={{ '--light': pulse.intensity, '--pulse-ms': `${pulse.duration}ms`, '--glow-size': `${6 + pulse.intensity * 18}px` } as CSSProperties}>
      {pulse.sparks && Array.from({ length: 4 + Math.round(12 * pulse.intensity) }, (_, i) =>
        <i key={i} style={{ left: `${(i * 37 + 17) % 100}%`, '--rise': `${8 + 18 * pulse.intensity}px` } as CSSProperties} />)}
    </div>}
  </Progress.Root>;
}

interface Point { x: number; y: number }
export interface Burst { id: number; from: Point; to: Point; color: string; barColor: string; duration: number }

function anchor(selector: string, horizontal = .5): Point | null {
  const rect = document.querySelector(selector)?.getBoundingClientRect();
  return rect && rect.width > 0 ? { x: rect.left + rect.width * horizontal, y: rect.top + rect.height / 2 } : null;
}

export function RoundScoreTransfer({ board, event, speed, animatedDice, reducedMotion, skipping, finishOutcome, children }: {
  board: Board; event: GameEvent | null; speed: PlaybackSpeed; reducedMotion: boolean; skipping: boolean;
  animatedDice: boolean; finishOutcome: (id: number) => void; children: ReactNode;
}) {
  const [reliable, certify] = useState(false);
  const [endpoint, publish] = useState<bigint | null>(null);
  const inFlight = useRef<bigint | null>(null);
  const direct = reducedMotion || skipping || speed === 'instant';
  const duration = speed === 'accelerated' ? 252 : 600;
  const scoreAward = event?.scoreAward;
  const goal = scoreAward ? (direct ? scoreAward.after : scoreAward.before) : board.score;
  const [displayed, setDisplayed] = useState(goal);
  const shown = useRef(displayed);
  const pending = useRef<{ id: number; from: Point | null; color: string } | null>(null);
  const [burst, setBurst] = useState<Burst | null>(null);
  const frame = useRef(0);
  const flying = useRef(false);
  const scene = `${board.round}:${board.roundAttemptNumber}:${board.phase}`;
  const previousScene = useRef(scene);
  const lastGoal = useRef(goal);
  useLayoutEffect(() => {
    // A quick action can start while the previous hand's points are still in flight.
    const snap = direct || scene !== previousScene.current;
    previousScene.current = scene;
    const award = pending.current;
    const launching = award !== null && event?.id !== award.id;
    if (launching || snap) pending.current = null;
    if (event?.scoreAward && !direct && !pending.current) {
      pending.current = { id: event.id, from: anchor('.score-formula'), color: scoreTint(event.handScore?.currentXMult ?? 1) };
    }
    const changed = lastGoal.current !== goal;
    lastGoal.current = goal;
    if (!changed && !snap && !launching) return;
    cancelAnimationFrame(frame.current);
    if (snap || (!launching && !flying.current)) {
      shown.current = goal;
      setDisplayed(goal);
      setBurst(null);
      flying.current = false;
      return;
    }
    const to = anchor('[data-testid="round-goal-progress"]', percent(goal, board.target) / 100);
    if (launching && award.from && to) {
      const fill = document.querySelector('[data-score-bar-fill]');
      if (fill) setBurst({ ...award, from: award.from, to, duration, barColor: getComputedStyle(fill).backgroundColor });
    }
    traceBeat('transfer-start',event);
    const from = shown.current;
    const start = performance.now();
    flying.current = true;
    function tick(now: number) {
      const t = Math.min(1, Math.max(0, (now - start) / duration));
      const progress = BigInt(Math.floor(t * 10000));
      shown.current = from + (goal - from) * progress / 10000n;
      setDisplayed(shown.current);
      if (t < 1) frame.current = requestAnimationFrame(tick);
      else { traceBeat('transfer-complete',event); flying.current = false; setBurst(null); }
    }
    frame.current = requestAnimationFrame(tick);
  }, [event, goal, direct, reducedMotion, skipping, speed, scene, duration, board.target]);
  useEffect(() => () => cancelAnimationFrame(frame.current), []);

  useLayoutEffect(() => {
    if (endpoint !== null || !burst) inFlight.current = endpoint;
  }, [endpoint, burst]);
  const outcome = event?.outcomeCue && displayed === board.score && !burst ? event.outcomeCue : undefined;
  const id = event?.id;
  const pulseMs = reducedMotion ? 140 : speed === 'accelerated' ? 147 : 350;
  useEffect(() => {
    if (!outcome || id === undefined || speed === 'instant') return;
    traceBeat('outcome-scheduled',event);
    const timer = window.setTimeout(() => { traceBeat('outcome-complete',event); finishOutcome(id); }, pulseMs);
    return () => window.clearTimeout(timer);
  }, [outcome, id, speed, pulseMs, finishOutcome]);
  const intensity = outcome === 'win' ? radiance(board.score, board.target, board.roundPlayCount === 1) : 0;
  const pulse = outcome ? { outcome, duration: pulseMs, intensity, sparks: outcome === 'win' && !direct && intensity > .15 } : undefined;
  const light = reliable && endpoint !== null && !event && !pulse && !burst
    ? radiance(endpoint, board.target, board.roundPlayCount === 0) : undefined;
  return <ScoreInTransit.Provider value={!direct && (!!burst || displayed !== goal)}><Reliable.Provider value={certify}><DisplayScore.Provider value={{ value: displayed, pulse, light, still: direct }}>
    <Projection.Provider value={publish}><Endpoint.Provider value={endpoint ?? (burst ? inFlight.current : null)}>{children}</Endpoint.Provider></Projection.Provider>
    {!direct && event && <ScoreContributionFlight event={event} animatedDice={animatedDice} />}
    {burst && <ScoreBurst burst={burst} />}
  </DisplayScore.Provider></Reliable.Provider></ScoreInTransit.Provider>;
}

export function ScoreBurst({ burst }: { burst: Burst }) {
  return <div key={burst.id} className="score-flight" aria-hidden="true" style={{
      left: burst.from.x, top: burst.from.y, color: burst.color, '--flight-ms': `${burst.duration}ms`,
      '--bar-color': burst.barColor,
      '--dx': `${burst.to.x - burst.from.x}px`, '--dy': `${burst.to.y - burst.from.y}px`,
    } as CSSProperties}>{Array.from({ length: 12 }, (_, i) => <i key={i} style={{
      '--scatter-x': `${Math.cos(i * 2.4) * (26 + i * 2)}px`, '--scatter-y': `${Math.sin(i * 2.4) * 30}px`,
    } as CSSProperties} />)}</div>;
}
