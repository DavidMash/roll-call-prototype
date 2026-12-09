import { Button, Group, Paper, Text } from '@mantine/core';
import { FLAMES } from '../game/flames';
import { HANDS } from '../game/hands';
import type { GameEvent } from '../game/types';
import { formatExactScore, formatPlayerNumber } from '../game/copy';
import type { ExactScore } from '../game/scoreMath';
import { scoreAnnouncement, scorePresentation, scoreTint, type ScoreMetric } from '../game/scorePresentation';
import { useLayoutEffect, useRef, type CSSProperties, type ReactNode } from 'react';
import { DieTypeIcon, DieTypeLabel } from './DieTypeLabel';
import { isSpecialDieType, SPECIAL_DICE } from '../game/specialDice';
import { CurrencyAmount } from './CurrencyAmount';
import { ItemIcon } from './ItemIcon';
import { ITEMS } from '../game/items';

function ScoreBox({ label, value, color, active, tutorial }: {
  label: 'INFERNO' | 'PIPS' | 'MULT' | 'XMULT';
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
    <Text component="span" className="score-box-label">{label}</Text>
    <Text component="strong" className={`score-box-value${lengthClass}`}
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
  const formula = useRef<HTMLDivElement>(null);
  const merging = score?.finalScore != null;
  useLayoutEffect(() => {
    const row = formula.current;
    if (!merging || !row) return;
    for (const tile of row.querySelectorAll<HTMLElement>('.score-box')) {
      const travel = row.clientWidth / 2 - tile.offsetLeft - tile.offsetWidth / 2;
      tile.style.setProperty('--merge-x', `${travel}px`);
      tile.style.setProperty('--pull-x', `${-Math.sign(travel) * 8}px`);
    }
  }, [merging, event?.id]);
  const scoreDieType = isSpecialDieType(event?.dieType) ? event.dieType
    : event?.type === 'DIE_PIPS_RESOLVED' && event.resolvedDiePips?.role === 'hitchhiker' ? 'hitchhiker' : null;
  let heading: ReactNode = idleText ?? '';
  if (event?.type === 'HAND_SCORE_FINALIZED' || event?.type === 'STANDALONE_SCORE_CALCULATED') heading = `+${typeof event.amount === 'bigint' ? formatExactScore(event.amount) : formatPlayerNumber(event.amount ?? 0)}`;
  else if (event?.type === 'JUMPING_BEAN_FREE_PLAY' && event.hand) {
    const freePlayDie = event.dieType === 'freePlay' ? 'freePlay' : 'jumpingBean';
    heading = <><DieTypeIcon type={freePlayDie} /> {SPECIAL_DICE[freePlayDie].name.toUpperCase()} · FREE {HANDS[event.hand].name.toUpperCase()}</>;
  }
  else if (event?.type === 'SCORE_ADDED' && event.source === 'cherryBomb') {
    const scoreAmount = typeof event.amount === 'bigint' ? event.amount : BigInt(event.amount ?? 0);
    heading = <><ItemIcon type="cherryBomb" /> CHERRY BOMB · +{formatExactScore(scoreAmount)} SCORE</>;
  }
  else if (event?.type === 'SCORE_ADDED') {
    const scoreAmount = typeof event.amount === 'bigint' ? event.amount : BigInt(event.amount ?? 0);
    heading = scoreAmount < 0n ? `−${formatExactScore(-scoreAmount)}` : `+${formatExactScore(scoreAmount)}`;
  }
  else if (event?.type === 'ABILITY_EVALUATED' && event.flame === 'lightningStrike'
    && event.flameDiagnostics?.successfulPredictions !== undefined) {
    const diagnostics = event.flameDiagnostics;
    heading = `LIGHTNING STRIKE · ${formatPlayerNumber(diagnostics.successfulPredictions ?? 0)}/${formatPlayerNumber(diagnostics.predictionCount ?? 0)} CORRECT · CHARGE ×${formatPlayerNumber(diagnostics.chargeBefore ?? 1)} → ×${formatPlayerNumber(diagnostics.chargeAfter ?? diagnostics.chargeBefore ?? 1)}`;
  }
  else if (event?.flame) heading = FLAMES[event.flame].name.toUpperCase();
  else if (isSpecialDieType(event?.dieType)) heading = <DieTypeLabel type={event.dieType} />;
  else if (event?.type === 'TRAINING_PURCHASED' && event.hand) heading = `${HANDS[event.hand].name} · Lv. ${formatPlayerNumber(event.board.handLevels[event.hand])}`;
  else if (event?.type === 'GOLD_ADDED') heading = <CurrencyAmount currency="gold" value={typeof event.amount === 'number' ? event.amount : 0} sign="+" />;
  else if (event?.type === 'TEMPER_CHANGED') heading = <CurrencyAmount currency="temper" value={Math.abs(typeof event.amount === 'number' ? event.amount : 0)} sign={typeof event.amount === 'number' && event.amount < 0 ? '−' : '+'} />;
  else if (event?.type === 'SCORECARD_REFRESHED') heading = <>BOARD REFRESH · <CurrencyAmount currency="temper" value={2} sign="+" /></>;
  else if (event?.itemType && ['ITEM_ACQUIRED', 'ITEM_REPLACED', 'ITEM_ACTIVATED', 'ITEM_RESOLVED', 'ITEM_EXPIRED'].includes(event.type))
    heading = <><ItemIcon type={event.itemType} /> {ITEMS[event.itemType].name.toUpperCase()} · {event.type === 'ITEM_ACQUIRED' ? 'ACQUIRED' : event.type === 'ITEM_REPLACED' ? 'REPLACED' : event.type === 'ITEM_ACTIVATED' ? 'ACTIVATED' : event.type === 'ITEM_RESOLVED' ? 'RESOLVED' : 'EXPIRED'}</>;
  else if (event?.type === 'ITEM_CAPACITY_INCREASED') heading = 'BIGGER BACKPACK · CAPACITY INCREASED';
  else if (event?.type === 'MANUAL_REROLL_STARTED') heading = 'Reroll';
  else if (event?.type === 'DEAD_BOARD') heading = 'Use a Reroll';
  else if (event?.type === 'DEAD_BOARD_RESCUED') heading = 'Dead board rescued';
  else if (event?.type === 'ROUND_CLEARED') heading = 'ROUND CLEARED';
  else if (event?.type === 'DICE_REROLL_STARTED') heading = 'Rolling dice';
  else if (event) heading = '';

  return <Paper className={`resolution ${busy ? 'active' : ''}${score ? ' is-score-resolution' : ''}`} p="xs">
    <Group justify={scoreText ? 'space-between' : 'flex-end'} className="resolution-meta is-round-score">
      {scoreText && <Text className="round-score-readout" data-testid="round-score-progress" data-tutorial="goal">{scoreText}</Text>}
      {busy && <Button size="compact-xs" variant="subtle" color="gray" onClick={onSkip}>Skip playback</Button>}
    </Group>
    {score ? <div className="score-resolution-stage" data-testid="hand-accumulator"
      style={{ '--award-color': scoreTint(score.xMult) } as CSSProperties}>
      <div ref={formula} className={`score-formula${merging ? ' is-merging' : ''}${score.showXMult ? ' has-xmult' : ''}${score.showInferno && score.inferno > 1n ? ' has-inferno' : ''}`} aria-hidden="true">
        <ScoreBox label="PIPS" value={score.pips} color="pips" active={score.activeMetric} tutorial="score-pips" />
        <span className="score-operator">×</span>
        <ScoreBox label="MULT" value={score.showHandMult ? score.mult : '—'} color="mult" active={score.activeMetric} tutorial="score-mult" />
        {score.showXMult && <>
          <span className="score-operator score-xmult-entry">×</span>
          <ScoreBox label="XMULT" value={score.xMult} color="xmult" active={score.activeMetric} tutorial="score-xmult" />
        </>}
        {score.showInferno && score.inferno > 1n && <>
          <span className="score-operator">×</span>
          <ScoreBox label="INFERNO" value={score.inferno} color="inferno" active={score.activeMetric} tutorial="score-inferno" />
        </>}
        {score.finalScore !== null && <div className={`score-award${formatExactScore(score.finalScore).length > 16 ? ' long-score' : ''}`} data-testid="hand-final-score">
          <span>FINAL SCORE</span><strong>+{formatExactScore(score.finalScore)}</strong>
        </div>}
      </div>
      {score.bossFactor !== 1 && <div className="score-boss-stage" data-testid="hand-boss-factor">
        <span>×</span><small>{score.bossLabel}</small><strong>{formatPlayerNumber(score.bossFactor)}</strong>
      </div>}
      {event?.handOpening && <Text className="score-hand-name">{HANDS[event.handOpening].name} · Lv. {event.handScore?.handLevel}</Text>}
      {score.callout && !merging && !event?.goldenAward && <Text key={event?.id} className="score-effect-callout score-tick" fw={800}>
        {scoreDieType && <DieTypeIcon type={scoreDieType} />} {score.callout}
      </Text>}
      <span className="visually-hidden" role={score.finalScore !== null ? 'status' : undefined}
        aria-live={score.finalScore !== null ? 'polite' : 'off'} aria-atomic="true">{scoreAnnouncement(score)}</span>
    </div> : heading && <Text key={event?.id ?? 'ready'} className="score-tick" fw={700} aria-live="polite">{heading}</Text>}
  </Paper>;
}
