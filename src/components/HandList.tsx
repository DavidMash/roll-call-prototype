import { formatOpponentStat } from '../game/copy';
import { RESERVE, STEP } from '../game/treasuries';
import { IconCrown, IconPaw } from '@tabler/icons-react';
import { PreyTracker } from './PreyTracker';
import { highestHandTieRule, lowestHandTieRule } from '../game/effectDescriptions';
import { Badge, Button, Text, Tooltip } from '@mantine/core';
import { useMemo, useRef } from 'react';
import { encounterHandIds, handIsStructurallyImpossible, handStats, HANDS, relativeHandStrengthTiers, leftHand } from '../game/hands';
import { doubleOrNothingEligibleHands, flameByType } from '../game/flames';
import type { Selection } from '../game/selection';
import type { Board, HandId } from '../game/types';
import { EMPTY_TEXT, formatExactScore, formatPlayerNumber, formatScoreEquation } from '../game/copy';
import type { ExactScore } from '../game/scoreMath';
import { activeEncounterDice, unavailableEncounterHands } from '../game/bosses';
import { scorecardHandAnnotations } from '../game/scorecardAnnotations';
import {
  deriveScorecardAvailability, ScorecardAvailabilityPlaybackGate, type ScorecardAvailability,
} from '../game/scorecardAvailability';

const MOBILE_HAND_NAMES: Partial<Record<HandId, string>> = {
  twoPair: 'Two Pair',
  threeKind: '3 of a Kind',
  smallStraight: 'Sm Straight',
  fullHouse: 'Full House',
  fourKind: '4 of a Kind',
  largeStraight: 'Lg Straight',
  fiveKind: '5 of a Kind',
};

export interface HandSubmitPreview {
  exactPips?: string;
  pips: number;
  multiplier: number;
  hasXMult: boolean;
  effectiveXMult: number;
  infernoMultiplier: ExactScore;
  score: ExactScore;
}

function SendIcon() {
  return <svg className="quick-submit-icon" viewBox="0 0 24 24" aria-hidden="true">
    <path d="M3.4 3.2 21 12 3.4 20.8l2.1-7.1 8.2-1.7-8.2-1.7-2.1-7.1Z" />
  </svg>;
}

function ScorecardSection({ signature, title, hands, board, selection, availability, resolvingHand, activeDiceCount, currentlyUnavailable,
  inspectOnly, busy, canSubmit, submitPreview, onSelect, onSubmit, onAcceptDoubleOrNothing }: {
  signature?: HandScorecardProps['signature'];
  inspectOnly?: boolean; title: string; hands: HandId[]; board: Board; selection: Selection; busy: boolean; canSubmit: boolean; submitPreview: HandSubmitPreview | null;
  availability: ScorecardAvailability;
  resolvingHand?: HandId;
  activeDiceCount: number; currentlyUnavailable: ReadonlySet<HandId>;
  onSelect: (hand: HandId) => void; onSubmit: () => void; onAcceptDoubleOrNothing: () => void;
}) {
  const sectionId = board.participant ? 'scorecard-' + board.participant.participantId + '-' + title.toLowerCase() : 'scorecard-' + title.toLowerCase();
  const annotations = scorecardHandAnnotations(board);
  const doubleOrNothing = flameByType(board, 'doubleOrNothing');
  const doubleOrNothingTargets = new Set(doubleOrNothing && doubleOrNothing.investedGold > 0
    && board.scoreWagers.doubleOrNothing === null ? doubleOrNothingEligibleHands(board) : []);
  const strengthTiers = relativeHandStrengthTiers(board.handLevels, hands);
  const pendulumRequested = !board.bossSilenced && board.boss?.type === 'pendulum'
    && board.boss.requestedSection === title.toLowerCase();
  return <section className={`scorecard-section${pendulumRequested ? ' pendulum-requested' : ''}`}
    data-pendulum-requested={pendulumRequested || undefined} aria-labelledby={sectionId}>
    <Text id={sectionId} className="scorecard-section-title" size="xs" fw={700} tt="uppercase">{title}</Text>
    <div className="scorecard-rows">
      {hands.map(hand => {
        const definition = HANDS[hand];
        const stats = handStats(hand, board.handLevels[hand]);
        const used = board.consumed.includes(hand);
        const cooldown = !board.bossSilenced && board.boss?.type === 'marathon' ? board.boss.cooldowns[hand] ?? 0 : 0;
        const neglected = !board.bossSilenced && board.boss?.type === 'neglected' && !board.boss.restored
          && board.boss.neglectedHands.includes(hand);
        const impossible = handIsStructurallyImpossible(hand, activeDiceCount);
        const playable = !resolvingHand && availability.playableHands.has(hand) && !currentlyUnavailable.has(hand);
        const selected = resolvingHand ? hand === resolvingHand : selection.hand === hand;
        const handAnnotations = annotations[hand] ?? [];
        const targeted = handAnnotations.some(annotation => annotation.kind === 'target');
        const inlineAnnotations = handAnnotations.filter(annotation =>
          annotation.kind === 'target' || annotation.kind === 'casual' || annotation.kind === 'next'
          || annotation.kind === 'setup' || annotation.kind === 'payoff' || annotation.kind === 'item');
        const isUltimate = handAnnotations.some(annotation => annotation.kind === 'ultimate');
        const isDoubleOrNothingTarget = doubleOrNothingTargets.has(hand);
        const isBenchWarmer = handAnnotations.some(annotation => annotation.kind === 'benchWarmer');
        const magicianCalled = !board.bossSilenced && board.boss?.type === 'magician' && board.boss.calledHands.includes(hand);
        const magicianCompleted = magicianCalled && board.boss?.type === 'magician' && board.boss.completedHands.includes(hand);
        const t = board.treasury;
        let marker = '';
        if (t && !impossible && !t.settledPreviously && !t.rewarded.includes(hand)) {
          if (t.id === 'foundry') marker = '+1T';
          if (t.id === 'archive' && t.eligible.includes(hand) && t.bonus < RESERVE) marker = '+' + STEP + 'G';
        }
        const score = board.scoreByHand[hand];
        const state = hand === resolvingHand ? 'resolving' : impossible ? 'impossible' : used ? 'consumed' : selected ? 'selected' : playable ? 'playable' : 'unavailable';
        const strengthTier = strengthTiers[hand] ?? 'normal';
        const opponent = board.participant?.participantId === 'opponent';
        const lesson = !board.participant && 'quests' in board ? (board as import('../game/types').GameState).quests?.contracts.at(-1) : undefined;
        const reminder = lesson?.arrival && lesson.stage==='active' && lesson.lesson?.hand===hand && !lesson.lesson.assistance ? lesson.progress[hand]+'/'+lesson.terms.requirements[0].required : '';
        const crown = opponent && signature?.hand === hand ? signature : undefined;
        const scoreLabel = score === undefined ? EMPTY_TEXT.score : `${formatExactScore(score)} points`;
        const showQuickPlay = selected && canSubmit;
        const wagerOffer = board.scoreWagers.pendingDoubleOrNothing?.hand === hand
          ? board.scoreWagers.pendingDoubleOrNothing : null;
        return <div key={hand} className={`scorecard-row-shell ${showQuickPlay ? 'has-quick-play' : ''}${wagerOffer ? ' has-double-wager' : ''}`} data-tutorial={`hand-${hand}`} data-prey={board.prey?.hand === hand ? board.prey.captured ? 'captured' : 'available' : undefined}>
        <Button variant={selected ? 'light' : 'subtle'} color={selected ? 'teal' : 'gray'}
          className={`scorecard-row ${state} ${resolvingHand ? '' : `strength-${strengthTier}`} ${targeted ? 'targeted' : ''} ${!board.bossSilenced && board.boss?.type === 'caller' && board.boss.calledHand === hand ? 'caller-called' : ''} ${!board.bossSilenced && board.boss?.type === 'fly' && board.boss.flyHand === hand ? 'fly-row' : ''}`} data-testid={`scorecard-row-${hand}`} data-archive={t?.pot && !!marker || undefined} data-state={state} data-strength-tier={strengthTier}
          disabled={busy || (!inspectOnly && (impossible || !playable))} onClick={() => onSelect(hand)} aria-pressed={selected}
          aria-keyshortcuts={selected && canSubmit ? 'Enter' : undefined}
          aria-label={`${definition.name}${reminder?" · Lesson "+reminder:""}${crown ? ' · ' + crown.label : ''}${marker ? ' · Treasury ' + marker : ''}${board.prey?.hand === hand ? board.prey.captured ? ' · PREY captured' : ' · PREY' : ''} · Lv. ${formatPlayerNumber(stats.level)} · ×${formatPlayerNumber(stats.handMultiplier)} Mult${handAnnotations.map(annotation => ` · ${annotation.source} ${annotation.label}`).join('')}${magicianCalled ? ` · Magician call ${magicianCompleted ? 'completed' : 'pending'}` : ''} · ${scoreLabel}${impossible ? ' · Impossible' : ''}${used ? ' · Used' : ''}${neglected ? ' · Neglected' : ''}`}>
          <span className="scorecard-row-copy">
            <span className="scorecard-hand-name" title={definition.name}>
              <span className="scorecard-name-line">
                {reminder && <small title="Wanderer lesson" style={{color:"#ffd582",marginRight:"0.35em",fontSize:"0.72em"}}> {reminder}</small>}
                {crown && <IconCrown className="signature-crown" aria-hidden="true" color={crown.color} size="1em" />}
                {board.prey?.hand === hand && <span className="prey-paw" title={board.prey.captured ? 'PREY captured' : 'PREY'}>
                  <IconPaw size={12}/><span className="wide-label">{board.prey.captured ? 'CAUGHT' : 'PREY'}</span></span>}
                {inlineAnnotations.map(annotation => <span className="target-marker"
                  key={`${annotation.kind}:${annotation.source}`} title={`${annotation.source}: ${annotation.label}`}>
                  <span className="wide-label">{annotation.label} </span><span className="compact-label">{annotation.label.slice(0, 1)} </span>
                </span>)}
                {!board.bossSilenced && board.boss?.type === 'fly' && board.boss.flyHand === hand && <span className="fly-marker" title="The Fly is here"><span className="wide-label">● FLY </span><span className="compact-label">● </span></span>}
                <span className="hand-name-full">{definition.name}</span><span className="hand-name-compact">{MOBILE_HAND_NAMES[hand] ?? definition.name}</span>
              </span>
              <span className="hand-level" data-testid={`scorecard-stats-${hand}`}>
                <span className="hand-level-value">Lv. {formatPlayerNumber(stats.level)}</span>
                <span className="hand-stat hand-mult-stat"><strong title={opponent ? formatPlayerNumber(stats.handMultiplier) : undefined}>×{formatOpponentStat(stats.handMultiplier)}</strong><small>MULT</small></span>
                {marker && <span className="treasury-hand-mark" title={'Treasury bonus ' + marker}>{marker}</span>}
              </span>
            </span>
            {(isUltimate || isDoubleOrNothingTarget || isBenchWarmer || magicianCalled) && <span className="scorecard-marker-badges">
              {isUltimate && <Tooltip label={`Your highest-level Hand. ${highestHandTieRule}`} multiline maw={300} withArrow>
                <Badge className="ultimate-badge" size="xs" color="grape" variant="light" data-testid={`ultimate-badge-${hand}`}><span className="wide-label">ULTIMATE</span><span className="compact-label">U</span></Badge>
              </Tooltip>}
              {isDoubleOrNothingTarget && <Tooltip label={`One of your three highest-level Possible Hands. ${highestHandTieRule}`} multiline maw={300} withArrow>
                <Badge className="double-or-nothing-target-badge" size="xs" color="orange" variant="light"
                  data-testid={`double-or-nothing-target-${hand}`}><span className="wide-label">DOUBLE</span><span className="compact-label">D/N</span></Badge>
              </Tooltip>}
              {isBenchWarmer && <Tooltip label={(board.rulesRevision ?? 1) >= 2 ? `Your lowest-level Hand. ${lowestHandTieRule}` : "Your lowest-level hand."} multiline maw={300} withArrow>
                <Badge className="bench-warmer-badge" size="xs" color="orange" variant="light" data-testid={`bench-warmer-badge-${hand}`}><span className="wide-label">BENCH WARMER</span><span className="compact-label">B</span></Badge>
              </Tooltip>}
              {magicianCalled && <Badge className="magician-call-badge" size="xs" color={magicianCompleted ? 'teal' : 'grape'} variant="light"
                data-testid={`magician-call-${hand}`} data-state={magicianCompleted ? 'completed' : 'called'}
                title={magicianCompleted ? 'Magician call completed' : 'Magician called hand'}>
                <span className="wide-label">{magicianCompleted ? '✓ CALLED' : 'CALLED'}</span>
                <span className="compact-label">{magicianCompleted ? '✓' : 'CALL'}</span>
              </Badge>}
            </span>}
          </span>
          <span className="scorecard-row-result">
            <span data-testid={`scorecard-score-${hand}`}>{score === undefined ? '—' : formatOpponentStat(score)}</span>
            {cooldown > 0 ? <Badge className="scorecard-state-badge" size="xs" color="orange" variant="light" title={`Cooldown ${cooldown}`}><span className="wide-label">COOLDOWN </span><span className="compact-label">CD </span>{cooldown}</Badge>
              : impossible ? <span className="hand-impossible">Needs {definition.size} Dice</span>
              : neglected ? <Badge size="xs" color="gray" variant="light">NEGLECTED</Badge>
              : used && <Badge size="xs" color="gray" variant="light">USED</Badge>}
          </span>
        </Button>
        {showQuickPlay && submitPreview && <Button className="scorecard-quick-play" size="compact-xs"
          aria-label={`Play ${definition.name} for ${formatExactScore(submitPreview.score)} points`} onClick={onSubmit}>
          <span className="quick-score-expression">
            {formatScoreEquation(submitPreview.exactPips ?? submitPreview.pips, submitPreview.multiplier, submitPreview.effectiveXMult,
              submitPreview.score, submitPreview.infernoMultiplier)}
          </span>
          <SendIcon />
        </Button>}
        {wagerOffer && !board.participant && <Tooltip label={`Give up ${formatExactScore(wagerOffer.packageScore)} Score and reopen ${definition.name} for ×${formatPlayerNumber(wagerOffer.factor)} XMult.`}
          multiline maw={320} withArrow>
          <Button className="double-or-nothing-wager" size="compact-xs" color="orange" disabled={busy}
            aria-label={`Accept Double or Nothing for ${definition.name}: give up ${formatExactScore(wagerOffer.packageScore)} Score and replay it for ×${formatPlayerNumber(wagerOffer.factor)} XMult`}
            data-testid={`accept-double-or-nothing-${hand}`} onClick={onAcceptDoubleOrNothing}>
            <span className="wide-label">WAGER ×{formatPlayerNumber(wagerOffer.factor)}</span>
            <span className="compact-label">×{formatPlayerNumber(wagerOffer.factor)}</span>
          </Button>
        </Tooltip>}
        </div>;
      })}
    </div>
  </section>;
}

export interface HandScorecardProps {
  signature?: { hand: HandId; color: string; label: string };
  inspectOnly?: boolean;
  board: Board; selection: Selection; busy: boolean; canSubmit: boolean; submitPreview: HandSubmitPreview | null;
  onSelect: (hand: HandId) => void; onSubmit: () => void; onAcceptDoubleOrNothing: () => void;
  freezeAvailability?: boolean;
  hideAvailability?: boolean;
  resolvingHand?: HandId;
}

export function HandScorecardView({ signature, inspectOnly, board, selection, busy, canSubmit, submitPreview, onSelect, onSubmit,
  onAcceptDoubleOrNothing, availability, resolvingHand }: Omit<HandScorecardProps, 'freezeAvailability'> & {
    availability: ScorecardAvailability;
  }) {
  const card = useRef<HTMLDivElement>(null);
  const activeHands = encounterHandIds(board);
  const leftHands = activeHands.filter(leftHand);
  const rightHands = activeHands.filter(hand => !leftHand(hand));
  const activeDiceCount = activeEncounterDice(board).length;
  const currentlyUnavailable = new Set(unavailableEncounterHands(board));
  return <div ref={card} className="scorecard" data-resolving-hand={resolvingHand} data-tutorial="scorecard" data-tip-anchor="scorecard">
    {board.prey && <PreyTracker prey={board.prey} card={card}/>}
    <div className="scorecard-grid">
      <ScorecardSection title="Left" hands={leftHands} {...{ signature, inspectOnly, board, selection, availability, resolvingHand, activeDiceCount, currentlyUnavailable, busy, canSubmit, submitPreview, onSelect, onSubmit, onAcceptDoubleOrNothing }} />
      <ScorecardSection title="Right" hands={rightHands} {...{ signature, inspectOnly, board, selection, availability, resolvingHand, activeDiceCount, currentlyUnavailable, busy, canSubmit, submitPreview, onSelect, onSubmit, onAcceptDoubleOrNothing }} />
    </div>
    {!resolvingHand && selection.intent === 'manual' && selection.dieIds.length > 0 && !availability.hasExactHand && <Text size="xs" c="orange" className="scorecard-hint">
      Selected dice do not form one complete available hand.
    </Text>}
  </div>;
}

const HIDDEN_AVAILABILITY: ScorecardAvailability = { playableHands: new Set(), hasExactHand: true };

export function HandScorecard({ freezeAvailability = false, hideAvailability = false, ...props }: HandScorecardProps) {
  const gate = useRef(new ScorecardAvailabilityPlaybackGate());
  const interactiveBoard = freezeAvailability ? null : props.board;
  const selectionKey = `${props.selection.hand ?? ''}:${props.selection.intent ?? ''}:${props.selection.dieIds.join(',')}`;
  const availability = useMemo(() => gate.current.resolve(freezeAvailability,
    () => deriveScorecardAvailability(props.board, props.selection)),
  [freezeAvailability, interactiveBoard, selectionKey]);
  return <HandScorecardView {...props} availability={hideAvailability ? HIDDEN_AVAILABILITY : availability} />;
}
