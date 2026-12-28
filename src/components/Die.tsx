import { sameParticipant, type ParticipantScope } from '../game/participantScope';
import { useRulesRevision } from './RulesRevisionContext';
import { Paper, Text } from '@mantine/core';
import type { ReactNode } from 'react';
import { activeFace, scoringPips } from '../game/dice';
import type { Die as PhysicalDie, DieRoundRuntime, DieType, Flame, GameEvent, Rank } from '../game/types';
import type { DiceDisplay } from '../uiSettings';
import { PipFace } from './PipFace';
import { formatPlayerNumber } from '../game/copy';
import { DieEffectsLabel, diePresentationStyle } from './DieTypeLabel';
import { SPECIAL_DICE } from '../game/specialDice';
import { dieVisualPresentation } from '../game/specialDiePresentation';
import { RiveDieVisual, useRiveDiceContext, type RiveDieSurface } from '../RiveDice';
import type { DieOpeningThrowPresentation } from '../game/openingThrow';
import { recordRiveOpeningLanding } from '../riveFaceDiagnostics';

interface Props {
  participant?: ParticipantScope;
  mint?: boolean;
  die: PhysicalDie;
  animated?: boolean;
  rosterSlot?: number;
  display: DiceDisplay;
  selected: boolean;
  highlighted: boolean;
  rolling: boolean;
  resolving?: boolean;
  ability?: DieType;
  flameAbility?: Flame;
  disabled: boolean;
  detailsDisabled?: boolean;
  wardenLocked?: boolean;
  wardenSelectable?: boolean;
  eligible?: boolean;
  ineligibleReason?: string;
  lockedReason?: string;
  allowIneligibleClick?: boolean;
  onClick: () => void;
  onDetails: () => void;
  onDropOffer?: (offerId: number) => void;
  fetchTarget?: { dieId: number; physicalFace: Rank } | null;
  hotPotato?: boolean;
  pipsPop?: { eventId: number; amount: number };
  directActions?: ReactNode;
  roundRuntime?: DieRoundRuntime;
  event?: GameEvent | null;
  riveSurface?: RiveDieSurface;
  presentationId?: string;
  openingThrow?: DieOpeningThrowPresentation;
  hiddenUntilOpening?: boolean;
  onOpeningThrowReady?: (key: string, dieId: number) => void;
  onOpeningThrowEnded?: (key: string, dieId: number) => void;
}

export function Die({ mint, participant, die, animated = false, rosterSlot, display, selected, highlighted, rolling, resolving = false, ability, flameAbility, disabled,
  detailsDisabled = false, eligible, wardenLocked = false, wardenSelectable = false, ineligibleReason,
  lockedReason, allowIneligibleClick = false, onClick, onDetails, onDropOffer, fetchTarget, hotPotato = false, pipsPop,
  directActions, roundRuntime, event = null, riveSurface, presentationId, openingThrow, hiddenUntilOpening = false,
  onOpeningThrowReady, onOpeningThrowEnded }: Props) {
  const revision = useRulesRevision();
  const riveDice = useRiveDiceContext();
  const face = activeFace(die);
  const pips = scoringPips(face);
  const mutation = face.bossMutation;
  const interactionDisabled = hiddenUntilOpening || disabled || (wardenLocked && !wardenSelectable) || !!lockedReason
    || (!!ineligibleReason && !allowIneligibleClick);
  const playerLabel = `D${(rosterSlot ?? 0) + 1}`;
  const dieLabel = die.owner === 'boss' ? 'Cursed Die' : `Die ${(rosterSlot ?? 0) + 1}`;
  const temporaryState = mutation?.kind === 'snakeEyes' ? 'Snake-Eyed temporary face'
    : mutation?.kind === 'infected' ? 'infected face; die effects suppressed' : '';
  const isFetchTarget = fetchTarget?.dieId === die.id && fetchTarget.physicalFace === die.value;
  const collectible = die.owner === 'player' ? die : null;
  const specialName = collectible?.effects.map(effect => SPECIAL_DICE[effect.type].name).join(' + ') || null;
  const activeEffectColor = collectible ? dieVisualPresentation(collectible, roundRuntime).activeEffectColor : false;
  const effectSuppressed = mutation?.kind === 'infected' && !!collectible?.effects.length;
  const hasDetails = die.owner === 'boss' || !!collectible?.effects.length || die.faces.some(candidate => candidate.bossMutation) || fetchTarget?.dieId === die.id;
  const dieDetails = `${dieLabel}, face ${formatPlayerNumber(face.rank)}, ${formatPlayerNumber(pips)} Pips`
    + `${temporaryState ? `, ${temporaryState}` : ''}${isFetchTarget ? ', Fetch target' : ''}`;
  const accessibilityLabel = wardenLocked
    ? `${dieDetails}, locked${wardenSelectable ? ', selectable as the initial active die' : '; the next manual Hand Play releases one locked die'}`
    : `${dieDetails}${hotPotato ? ', Hot Potato' : ''}${lockedReason ? `, required: ${lockedReason}` : ineligibleReason ? `, unavailable: ${ineligibleReason}` : ''}`;
  const triggered = ability || flameAbility;
  const animatedReady = animated && !!riveDice?.riveFile;

  return <div className={`die-wrap die-slot${detailsDisabled ? ' details-disabled' : ''}${effectSuppressed ? ' effect-suppressed' : ''}${animatedReady && riveSurface === 'contained' ? ' rive-contained-die' : ''}`} data-mint={mint || undefined} data-die-id={die.id}
      data-mint-roll={event?.treasuryCredit && event.dieIds?.includes(die.id) ? event.board.treasury?.mintRoll?.face : undefined}
    data-opening-hidden={hiddenUntilOpening || undefined} aria-hidden={hiddenUntilOpening || undefined}
    data-tutorial={die.owner === 'player' ? `die-${(rosterSlot ?? 0) + 1}` : undefined}
    data-testid={die.owner === 'player' ? `flame-die-${die.id}` : 'cursed-die-slot'}>
    <div className="die-direct-action-slot">{directActions}</div>
    {event?.treasuryCredit && event.dieIds?.includes(die.id) &&
      <span key={event.id} role="status" className="resolution-pop golden-pop">Rolled {event.board.treasury?.mintRoll?.face} · +{String(event.amount)} Gold</span>}
    {event?.dieGoldAward && event.dieIds?.includes(die.id) && <span key={event.id} className="resolution-pop golden-pop">+{event.dieGoldAward.amount} Gold</span>}
    {pipsPop && pipsPop.amount > 0 && <span key={`${pipsPop.eventId}:${die.id}`} className="resolution-pop die-pips-pop"
      role="status" aria-live="polite">+{formatPlayerNumber(pipsPop.amount)} PIPS</span>}
    <Paper component="button" type="button" withBorder
      className={`die die-selection-target ${die.owner === 'boss' ? 'cursed-die' : ''}${specialName && activeEffectColor ? ' special-die' : ''} ${mutation?.kind === 'snakeEyes' ? 'snake-eyed-face' : ''} ${mutation?.kind === 'infected' ? 'infected-face' : ''}${selected ? ' selected is-die-selected' : ''} ${highlighted || (event?.treasuryCredit && event.dieIds?.includes(die.id)) ? 'scoring' : ''} ${rolling ? 'rolling' : ''} ${resolving ? 'resolving' : ''} ${triggered ? 'pulse' : ''} ${eligible ? 'eligible' : ''} ${ineligibleReason ? 'ineligible' : ''} ${lockedReason ? 'locked-selection' : ''} ${wardenLocked ? 'warden-locked' : ''}`}
      style={collectible ? diePresentationStyle(collectible, roundRuntime) : undefined} data-effect-count={collectible?.effects.length ?? undefined}
      data-effect-color-active={collectible?.effects.length ? activeEffectColor : undefined}
      disabled={interactionDisabled} aria-disabled={interactionDisabled} aria-pressed={selected}
      title={wardenLocked ? `${dieLabel} locked${wardenSelectable ? ' · choose as initial active die' : ' · next manual Hand Play releases one'}` : lockedReason ?? ineligibleReason}
      aria-label={mint ? accessibilityLabel + ' · Royal Mint target' : accessibilityLabel} data-resolving={resolving || undefined}
      onClick={() => { if (!interactionDisabled) onClick(); }}
      onDragOver={event => { if (!interactionDisabled && onDropOffer) { event.preventDefault(); event.dataTransfer.dropEffect = 'copy'; } }}
      onDrop={event => {
        event.preventDefault();
        if (interactionDisabled || !onDropOffer) return;
        const raw = event.dataTransfer.getData('application/x-roll-call-offer');
        if (raw !== '' && Number.isInteger(Number(raw))) onDropOffer(Number(raw));
      }}>
      <div className="die-flight-visual" data-opening-flight={openingThrow?.phase}
        data-opening-throw-key={openingThrow?.key}
        onAnimationEnd={animation => {
          if (animation.animationName === 'opening-die-flight' && openingThrow) {
            recordRiveOpeningLanding({ commandKey: openingThrow.key, dieId: die.id,
              engineResolvedFace: openingThrow.targetFace });
            onOpeningThrowEnded?.(openingThrow.key, die.id);
          }
        }}>
      <div className="die-flight-arc">
      <Text size="xs" c="dimmed" className="die-id">{die.owner === 'boss' ? 'CURSED' : playerLabel}</Text>
      {wardenLocked && <div className="die-lock-overlay" aria-hidden="true"><span>🔒</span><span>{wardenSelectable ? 'SELECT' : 'LOCKED'}</span></div>}
      {mutation?.kind === 'snakeEyes' && <span className="boss-face-badge" aria-hidden="true" title={revision >= 19 ? 'Transformed face · The Snake Eyes' : revision >= 12 ? 'Transformed face · The First Legion' : 'Snake Eyes'}>{revision >= 12 ? '1' : 'S'}</span>}
      {mutation?.kind === 'infected' && <span className="boss-face-badge infected" aria-hidden="true" title="Infected">!</span>}
      {isFetchTarget && <span className="fetch-face-badge" aria-hidden="true" title="Fetch target">FETCH</span>}
      {hotPotato && <span className="hot-potato-badge" aria-hidden="true" title="Hot Potato">HOT</span>}
      {animatedReady
        ? <RiveDieVisual participant={participant} die={die} runtime={roundRuntime} event={event} selected={selected}
          locked={wardenLocked || !!lockedReason} fetchActive={isFetchTarget} hotPotatoActive={hotPotato}
          poses={sameParticipant(riveDice!.participant, participant) ? riveDice!.activePoses[die.id] : undefined} surface={riveSurface} presentationId={presentationId}
          previewMode={riveSurface === 'contained'}
          openingThrow={openingThrow}
          initialRoll={!hiddenUntilOpening && openingThrow?.phase !== 'queued'}
          showNumbers={display === 'numerals'}
          onOpeningThrowReady={onOpeningThrowReady}
          label={`${dieLabel} showing ${face.rank}`} />
        : display === 'pips'
          ? <PipFace value={face.rank} label={`${dieLabel} showing ${face.rank}`} />
          : <Text component="span" className="die-number" role="img" aria-label={`${dieLabel} showing ${face.rank}`}>{face.rank}</Text>}
      </div>
      </div>
    </Paper>
    {hasDetails ? <button type="button" className={`die-face-details${specialName ? ' special' : ' normal'}`} disabled={detailsDisabled || hiddenUntilOpening}
      aria-label={`View details for ${die.owner === 'boss' ? 'Cursed Die' : specialName ?? playerLabel}`} onClick={onDetails}>
      {die.owner === 'boss' ? 'CURSED' : collectible && collectible.effects.length
        ? <DieEffectsLabel effects={collectible.effects} compact /> : <span className="normal-die-details-mark" aria-hidden="true">!</span>}
      {effectSuppressed && <span className="visually-hidden"> · special effect suppressed</span>}
    </button> : <span className="die-details-placeholder" aria-hidden="true" />}
  </div>;
}
