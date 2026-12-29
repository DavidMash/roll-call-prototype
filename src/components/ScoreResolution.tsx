import {traceBeat} from '../scoreTrace';
import { Button, Group, Paper, Text } from '@mantine/core';
import type { GameEvent } from '../game/types';
import { compactScore, formatExactScore, formatPlayerNumber } from '../game/copy';
import type { ExactScore } from '../game/scoreMath';
import { scoreAnnouncement, scorePresentation, scoreTint, type ScoreMetric } from '../game/scorePresentation';
import { useLayoutEffect, useRef, type CSSProperties, type ReactNode } from 'react';

function ScoreBox({ label, value, color, active, tutorial, tint }: {
  tint?: string;
  label: 'POWER' | 'INFERNO' | 'PIPS' | 'MULT' | 'XMULT';
  value: number | ExactScore | string;
  color: 'inferno' | 'pips' | 'mult' | 'xmult';
  active: ScoreMetric;
  tutorial: string;
}) {
  const formatted = typeof value === 'bigint' ? formatExactScore(value)
    : typeof value === 'string' ? value : formatPlayerNumber(value);
  const lengthClass = formatted.length > 16 ? ' is-very-long' : formatted.length > 10 ? ' is-long' : '';
  return <div className={`score-box score-box-${color}${active === color ? ' is-changing' : ''}`}
    data-tutorial={tutorial} data-testid={`score-box-${color}`}>
    <Text component="span" style={{color:tint}} className="score-box-label">{label}</Text>
    <Text component="strong" style={{color:tint}} className={`score-box-value${lengthClass}`}
      data-testid={color === 'inferno' ? 'hand-inferno' : color === 'mult' ? 'hand-multiplier' : color === 'xmult' ? 'hand-xmult' : 'hand-pips'}>
      {formatted}
    </Text>
  </div>;
}

export function ScoreResolution({ event, busy, onSkip, idleText, scoreText }: {
  event: GameEvent | null;
  busy: boolean;
  onSkip: () => void;
  idleText?: string;
  scoreText?: ReactNode;
}) {
  const score = scorePresentation(event);
  const power = import.meta.env.DEV ? event?.handScore?.reviewPower : undefined;
  const fourth = score?.showInferno && (power || score.inferno > 1n);
  const display = power && (power.numerator < 1_000_000n * power.denominator ? power.exact :
    compactScore(power.numerator / power.denominator));
  const formula = useRef<HTMLDivElement>(null);
  const merging = score?.finalScore != null;
  useLayoutEffect(() => {
    if (!import.meta.env.DEV || !window.rollCallScoreTrace) return;
    const row = formula.current;
    if (!row) return;
    traceBeat('mount',event,row);
    return () => traceBeat('unmount',event,row);
  }, [!!score]);
  useLayoutEffect(() => {
    if (!import.meta.env.DEV || !window.rollCallScoreTrace) return;
    const row = formula.current;
    if (!row) return;
    traceBeat(merging?'merge':'tiles',event,row);
    const end=(e:AnimationEvent)=>{
      if(e.animationName==='score-tile-merge' && (e.target as Element).matches('.score-box-pips'))
        traceBeat('merged',event,row);
    };
    row.addEventListener('animationend',end);
    return ()=>row.removeEventListener('animationend',end);
  },[event,merging]);
  useLayoutEffect(() => {
    const row = formula.current;
    if (!merging || !row) return;
    for (const tile of row.querySelectorAll<HTMLElement>('.score-box')) {
      const travel = row.clientWidth / 2 - tile.offsetLeft - tile.offsetWidth / 2;
      tile.style.setProperty('--merge-x', `${travel}px`);
      tile.style.setProperty('--pull-x', `${-Math.sign(travel) * 8}px`);
    }
  }, [merging, event?.id]);
  return <Paper className={`resolution ${busy ? 'active' : ''}${score ? ' is-score-resolution' : ''}`} p="xs">
    <Group justify={scoreText ? 'space-between' : 'flex-end'} className="resolution-meta is-round-score">
      {scoreText && <Text className="round-score-readout" data-testid="round-score-progress" data-tutorial="goal">{scoreText}</Text>}
      {busy && <Button size="compact-xs" variant="subtle" color="gray" className="playback-skip" aria-label="Skip playback" onClick={onSkip}>Skip</Button>}
    </Group>
    {event?.treasuryCredit ? <Text fw={800} className="selection-summary" role="status">{event.message}</Text>
      : score ? <div className="score-resolution-stage" data-testid="hand-accumulator"
      style={{ '--award-color': scoreTint(score.xMult) } as CSSProperties}>
      <div ref={formula} className={`score-formula${merging ? ' is-merging' : ''}${score.showXMult ? ' has-xmult' : ''}${fourth ? ' has-inferno' : ''}`} aria-hidden="true">
        <ScoreBox label="PIPS" value={score.exactPips ?? score.pips} color="pips" active={score.activeMetric} tutorial="score-pips" />
        <span className="score-operator">×</span>
        <ScoreBox label="MULT" value={score.showHandMult ? score.mult : '—'} color="mult" active={score.activeMetric} tutorial="score-mult" />
        {score.showXMult && <>
          <span className="score-operator score-xmult-entry">×</span>
          <ScoreBox label="XMULT" value={score.xMult} color="xmult" active={score.activeMetric} tutorial="score-xmult" />
        </>}
        {fourth && <>
          <span className="score-operator">×</span>
          <ScoreBox label={power ? 'POWER' : 'INFERNO'} tint={power?.color} value={display ?? score.inferno} color="inferno" active={score.activeMetric} tutorial="score-inferno" />
        </>}
        {score.finalScore !== null && <div className={`score-award${formatExactScore(score.finalScore).length > 16 ? ' long-score' : ''}`} data-testid="hand-final-score">
          <span>FINAL SCORE</span><strong title={formatExactScore(score.finalScore)}>+{compactScore(score.finalScore)}</strong>
        </div>}
      </div>
      {score.bossFactor !== 1 && <div className="score-boss-stage" data-testid="hand-boss-factor">
        <span>×</span><small>{score.bossLabel}</small><strong>{formatPlayerNumber(score.bossFactor)}</strong>
      </div>}
      <span className="visually-hidden" role={score.finalScore !== null ? 'status' : undefined}
        aria-live={score.finalScore !== null ? 'polite' : 'off'} aria-atomic="true">{scoreAnnouncement(score)}{power && fourth && " POWER ×" + power.exact}</span>
    </div> : null}
    {!event && !busy && idleText && <Text className="selection-summary" fw={700} aria-live="polite">{idleText}</Text>}
    <span className="visually-hidden" role="status">{!score && busy && !event?.treasuryCredit ? event?.message : ''}</span>
  </Paper>;
}
