import { eventForDieSurface, sameParticipant, type ParticipantScope } from '../game/participantScope';
import { Die } from './Die';
import { useCallback, useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import type { Die as PhysicalDie, DieRoundState, GameEvent, Rank } from '../game/types';
import type { DiceDisplay } from '../uiSettings';
import { isRoundOpeningRoll, type OpeningThrowPhase, type OpeningThrowPresentation } from '../game/openingThrow';

interface OpeningSequence {
  key: string;
  dieIds: number[];
  started: boolean;
  finished: boolean;
  readyTimeout: number;
  timers: number[];
  frames: number[];
  ended: Set<number>;
}

interface Props {
  participant?: ParticipantScope;
  mintId?: number;
  dice: PhysicalDie[];
  animated?: boolean;
  rosterSlotById?: Record<number, number>;
  display: DiceDisplay;
  selected?: number[];
  event: GameEvent | null;
  disabled: boolean;
  eligibleIds?: number[];
  restrictToEligible?: boolean;
  ineligibleReasons?: Record<number, string>;
  unavailableReasons?: Record<number, string>;
  actionableIneligibleIds?: number[];
  lockedIds?: number[];
  lockedReasons?: Record<number, string>;
  wardenLockedIds?: number[];
  wardenSelectableIds?: number[];
  wardenChoiceMode?: boolean;
  onClick: (dieId: number) => void;
  onDetails: (dieId: number) => void;
  detailsDisabled?: boolean;
  fetchTarget?: { dieId: number; physicalFace: Rank } | null;
  hotPotatoDieId?: number | null;
  onDropOffer?: (offerId: number, dieId: number) => void;
  directActionRows?: number;
  renderDirectActions?: (die: PhysicalDie) => ReactNode;
  roundState?: DieRoundState;
  openingThrow?: OpeningThrowPresentation | null;
  openingThrowPending?: boolean;
  beginOpeningThrow?: (key: string) => boolean;
  completeOpeningThrow?: (key: string) => void;
  cancelOpeningThrow?: (key: string) => void;
}
export function DiceRow({ mintId, dice, animated = false, rosterSlotById = {}, display, selected = [], participant, event: offeredEvent, disabled, eligibleIds, restrictToEligible = false,
  ineligibleReasons = {}, unavailableReasons = {}, actionableIneligibleIds = [], lockedIds = [], lockedReasons = {}, detailsDisabled = false,
  wardenLockedIds = [], wardenSelectableIds = [], wardenChoiceMode = false,
  onClick, onDetails, onDropOffer, fetchTarget, hotPotatoDieId, directActionRows = 0, renderDirectActions, roundState,
  openingThrow: offeredThrow = null, openingThrowPending = false, beginOpeningThrow = () => false, completeOpeningThrow = () => undefined,
  cancelOpeningThrow = () => undefined }: Props) {
  const event = eventForDieSurface(offeredEvent, participant) ?? null;
  const openingThrow = sameParticipant(offeredThrow?.participant, participant) ? offeredThrow : null;
  const rowRef = useRef<HTMLDivElement>(null);
  const sequenceRef = useRef<OpeningSequence | null>(null);
  const readyByKey = useRef(new Map<string, Set<number>>());
  const handlers = useRef({ beginOpeningThrow, completeOpeningThrow, cancelOpeningThrow });
  handlers.current = { beginOpeningThrow, completeOpeningThrow, cancelOpeningThrow };
  const [flightPhases, setFlightPhases] = useState<Record<number, OpeningThrowPhase>>({});

  const clearSequenceWork = useCallback((sequence: OpeningSequence) => {
    window.clearTimeout(sequence.readyTimeout);
    for (const timer of sequence.timers) window.clearTimeout(timer);
    for (const frame of sequence.frames) window.cancelAnimationFrame(frame);
    sequence.timers = [];
    sequence.frames = [];
  }, []);

  const finishSequence = useCallback((sequence: OpeningSequence, completed: boolean) => {
    if (sequence.finished) return;
    sequence.finished = true;
    clearSequenceWork(sequence);
    if (completed) handlers.current.completeOpeningThrow(sequence.key);
    else handlers.current.cancelOpeningThrow(sequence.key);
  }, [clearSequenceWork]);

  const tryStartSequence = useCallback((key: string) => {
    const sequence = sequenceRef.current;
    if (!sequence || sequence.key !== key || sequence.started || sequence.finished) return;
    const ready = readyByKey.current.get(key) ?? new Set<number>();
    if (!sequence.dieIds.every(dieId => ready.has(dieId))) return;
    sequence.started = true;
    window.clearTimeout(sequence.readyTimeout);
    if (!handlers.current.beginOpeningThrow(key)) {
      finishSequence(sequence, false);
      return;
    }
    const viewportWidth = document.documentElement.clientWidth;
    // Rive keeps the die hidden until initialRoll changes to true, so the React
    // arc only needs a short local toss into the slot rather than a traversal
    // from the viewport edge.
    const rise = Math.min(64, Math.max(36, window.innerHeight * .055));
    for (const [index, dieId] of sequence.dieIds.entries()) {
      const slot = rowRef.current?.querySelector<HTMLElement>(`[data-die-id="${dieId}"]`);
      const bounds = slot?.querySelector<HTMLElement>('.die')?.getBoundingClientRect()
        ?? slot?.getBoundingClientRect();
      const travel = Math.min(180, Math.max((bounds?.width ?? 64) * 1.25, viewportWidth * .08));
      slot?.style.setProperty('--opening-throw-x', `${travel}px`);
      slot?.style.setProperty('--opening-throw-rise', `${rise}px`);
      slot?.style.setProperty('--opening-throw-duration', `${openingThrow?.durationMs ?? 600}ms`);
      const launch = window.setTimeout(() => {
        if (sequenceRef.current !== sequence || sequence.finished) return;
        setFlightPhases(current => ({ ...current, [dieId]: 'launch' }));
        const firstFrame = window.requestAnimationFrame(() => {
          const secondFrame = window.requestAnimationFrame(() => {
            if (sequenceRef.current === sequence && !sequence.finished)
              setFlightPhases(current => ({ ...current, [dieId]: 'flying' }));
          });
          sequence.frames.push(secondFrame);
        });
        sequence.frames.push(firstFrame);
      }, index * (openingThrow?.staggerMs ?? 60));
      sequence.timers.push(launch);
    }
    const lastDelay = Math.max(0, sequence.dieIds.length - 1) * (openingThrow?.staggerMs ?? 60);
    sequence.timers.push(window.setTimeout(() => finishSequence(sequence, true),
      lastDelay + (openingThrow?.durationMs ?? 600) + 100));
  }, [finishSequence, openingThrow?.durationMs, openingThrow?.staggerMs]);

  const reportRiveReady = useCallback((key: string, dieId: number) => {
    const ready = readyByKey.current.get(key) ?? new Set<number>();
    ready.add(dieId);
    readyByKey.current.set(key, ready);
    tryStartSequence(key);
  }, [tryStartSequence]);

  const reportFlightEnded = useCallback((key: string, dieId: number) => {
    const sequence = sequenceRef.current;
    if (!sequence || sequence.key !== key || !sequence.started || sequence.finished) return;
    sequence.ended.add(dieId);
    if (sequence.dieIds.every(id => sequence.ended.has(id))) finishSequence(sequence, true);
  }, [finishSequence]);

  useEffect(() => {
    if (!openingThrow) {
      sequenceRef.current = null;
      setFlightPhases({});
      return;
    }
    const visibleIds = openingThrow.dieIds.filter(dieId => dice.some(die => die.id === dieId));
    const sequence: OpeningSequence = { key: openingThrow.key, dieIds: visibleIds, started: false,
      finished: false, readyTimeout: 0, timers: [], frames: [], ended: new Set<number>() };
    sequenceRef.current = sequence;
    setFlightPhases({});
    sequence.readyTimeout = window.setTimeout(() => finishSequence(sequence, false), openingThrow.readyTimeoutMs);
    tryStartSequence(openingThrow.key);
    return () => {
      if (!sequence.finished) finishSequence(sequence, false);
      clearSequenceWork(sequence);
      if (sequenceRef.current === sequence) sequenceRef.current = null;
      readyByKey.current.delete(sequence.key);
    };
  }, [openingThrow?.key]);

  return <div ref={rowRef} className="dice-row" data-dice-count={dice.length}
    data-opening-throw={openingThrow?.key}
    style={{ '--dice-columns': dice.length, '--die-action-rows': directActionRows } as CSSProperties}>{dice.map(die => {
    const involved = event?.dieIds?.includes(die.id) ?? false;
    const resolving = involved && (event?.type === 'DIE_PIPS_RESOLVED'
      || event?.type === 'HAND_XMULT_CHANGED' || event?.type === 'SPECIAL_DIE_EFFECT');
    const resolvedPips = event?.type === 'DIE_PIPS_RESOLVED' && event.resolvedDiePips?.dieId === die.id
      ? event.resolvedDiePips : undefined;
    const openingResult = isRoundOpeningRoll(event)
      ? event.rollResults?.find(result => result.dieId === die.id) : undefined;
    const openingPhase = openingThrow?.dieIds.includes(die.id) && openingResult
      ? flightPhases[die.id] ?? 'queued' : undefined;
    const hiddenUntilOpening = openingThrowPending && (!openingPhase || openingPhase === 'queued');
    return <Die mint={die.id === mintId} key={die.id} participant={participant} die={die} animated={animated} rosterSlot={rosterSlotById[die.id]} display={display}
      event={event}
      roundRuntime={roundState?.[die.id]}
      fetchTarget={fetchTarget}
      pipsPop={resolvedPips && resolvedPips.totalPips > 0 ? { eventId: event!.id, amount: resolvedPips.totalPips } : undefined}
      hotPotato={hotPotatoDieId === die.id}
      selected={selected.includes(die.id)} highlighted={involved && event?.type !== 'DIE_ROLLED'}
      rolling={involved && event?.type === 'DICE_REROLL_STARTED' && !isRoundOpeningRoll(event)
        && !event.rollResults?.find(result => result.dieId === die.id)?.intercepted}
      resolving={resolving}
      ability={involved ? event?.dieType : undefined} flameAbility={involved ? event?.flame : undefined}
      disabled={disabled || (wardenChoiceMode && !wardenLockedIds.includes(die.id))} eligible={eligibleIds?.includes(die.id)}
      wardenLocked={wardenLockedIds.includes(die.id)} wardenSelectable={wardenSelectableIds.includes(die.id)}
      lockedReason={lockedIds.includes(die.id) ? lockedReasons[die.id] ?? 'This die is required.' : undefined}
      ineligibleReason={unavailableReasons[die.id]
        ?? (restrictToEligible && !eligibleIds?.includes(die.id) ? ineligibleReasons[die.id] ?? 'This face is not eligible.' : undefined)}
      allowIneligibleClick={actionableIneligibleIds.includes(die.id)} onClick={() => onClick(die.id)}
      directActions={renderDirectActions?.(die)}
      openingThrow={openingPhase && openingResult ? { participant, key: openingThrow!.key,
        targetFace: openingResult.resultFace, phase: openingPhase } : undefined}
      hiddenUntilOpening={hiddenUntilOpening}
      onOpeningThrowReady={reportRiveReady}
      onOpeningThrowEnded={reportFlightEnded}
      detailsDisabled={detailsDisabled} onDetails={() => onDetails(die.id)}
      onDropOffer={onDropOffer ? offerId => onDropOffer(offerId, die.id) : undefined} />;
  })}</div>;
}
