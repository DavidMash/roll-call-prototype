import { Button, Group, Paper } from '@mantine/core';
import type { CSSProperties } from 'react';
import { validateAction } from '../game/engine';
import { flameByType, greaseTheEngineChargeGain, hasOwnedChargeFlame } from '../game/flames';
import { activeEncounterDice } from '../game/bosses';
import { normalizeBoardSelection, toggleBoardDie } from '../game/selection';
import { isBrittleBroken } from '../game/specialDice';
import type { Selection } from '../game/selection';
import type { Action, Board, GameEvent } from '../game/types';
import type { DiceDisplay } from '../uiSettings';
import { DiceRow } from './DiceRow';
import type { FaceDetailsTarget } from './FaceDetailsModal';
import type { FlameDetailsTarget } from './FlameDetailsModal';
import { formatPlayerNumber } from '../game/copy';
import { DisabledActionReason } from './DisabledActionReason';
import { DieDirectActions, directActionCount } from './DieDirectActions';
import type { OpeningThrowPresentation } from '../game/openingThrow';

export function DiceDock({ board, event, busy, actionsEnabled, cinematic, display, selection, setSelection,
  selectedFlameOffer: _selectedFlameOffer, submit, openFaceDetails, openFlameDetails: _openFlameDetails, animated = false,
  openingThrow = null, openingThrowPending = false, beginOpeningThrow, completeOpeningThrow, cancelOpeningThrow }: {
  board: Board;
  event: GameEvent | null;
  busy: boolean;
  actionsEnabled: boolean;
  cinematic: boolean;
  display: DiceDisplay;
  animated?: boolean;
  openingThrow?: OpeningThrowPresentation | null;
  openingThrowPending?: boolean;
  beginOpeningThrow?: (key: string) => boolean;
  completeOpeningThrow?: (key: string) => void;
  cancelOpeningThrow?: (key: string) => void;
  selection: Selection;
  setSelection: (selection: Selection) => void;
  selectedOffer?: number | null;
  setSelectedOffer?: (id: number | null) => void;
  selectedFlameOffer: number | null;
  submit: (action: Action) => void;
  openFaceDetails: (target: FaceDetailsTarget) => void;
  openFlameDetails: (target: FlameDetailsTarget) => void;
}) {
  const wardenBoss = board.phase === 'round' && !board.bossSilenced && board.boss?.type === 'warden' ? board.boss : null;
  const rosterProjection = board.dice.filter(die => die.owner === 'player');
  const rosterSlotById = Object.fromEntries(rosterProjection.map((die, slot) => [die.id, slot]));
  const wardenDice = wardenBoss ? rosterProjection : null;
  const activeDice = board.phase === 'round' ? activeEncounterDice(board) : [];
  const activeDieIds = new Set(activeDice.map(die => die.id));
  const brokenDieIds = new Set(rosterProjection.filter(die => isBrittleBroken(die, board.dieRoundState[die.id]))
    .map(die => die.id));
  // Keep broken Brittle dice in their physical slots so Rive can present the
  // authored broken pose, while retaining Boss-specific omissions such as the
  // Magician's missing die. Resolver availability remains authoritative below.
  const dice = board.bustPresentationDice ? board.dice
    : board.phase === 'round' ? wardenDice ?? board.dice.filter(die => activeDieIds.has(die.id) || brokenDieIds.has(die.id))
      : board.dice.filter(die => die.owner === 'player');
  const unavailableReasons = Object.fromEntries(dice.flatMap(die => die.owner === 'player'
    && isBrittleBroken(die, board.dieRoundState[die.id])
    ? [[die.id, 'Brittle is broken until the Round ends.'] as const] : []));
  const wardenLockedIds = wardenBoss && wardenDice ? wardenDice.filter(die => !wardenBoss.activeDieIds.includes(die.id)).map(die => die.id) : [];
  const awaitingWardenChoice = !!wardenBoss && wardenBoss.startingDieId === null;
  const selectedWardenDieId = awaitingWardenChoice && selection.dieIds.length === 1 && wardenLockedIds.includes(selection.dieIds[0])
    ? selection.dieIds[0] : null;
  const effectiveSelection = board.phase === 'round' && !awaitingWardenChoice
    ? normalizeBoardSelection(board, selection) : { dieIds: [], hand: null } satisfies Selection;
  const chargeAction: Action = { type: 'TOGGLE_CHARGE', hand: effectiveSelection.hand, dieIds: effectiveSelection.dieIds };
  const canToggleCharge = validateAction(board, chargeAction) === null;
  const chargeAtMax = board.maxCharge > 1 && board.chargeXMult >= board.maxCharge - 1e-9;
  const chargeFill = board.maxCharge > 1 ? Math.max(0, Math.min(1, (board.chargeXMult - 1) / (board.maxCharge - 1))) : 0;
  const chargeFraction = `×${formatPlayerNumber(board.chargeXMult)} / ×${formatPlayerNumber(board.maxCharge)}`;
  const grease = flameByType(board, 'greaseTheEngine');
  const greaseAction: Action = { type: 'ACTIVATE_GREASE_THE_ENGINE' };
  const greaseReason = grease ? validateAction(board, greaseAction) : null;
  const greaseCost = 1;
  const greaseFactor = grease ? greaseTheEngineChargeGain(
    grease.investedGold, board.interactiveFlames.greaseTheEngineGoldSpentThisRound) : 1;
  const directActionRows = board.phase === 'round' ? Math.max(0, ...dice.map(die => die.owner === 'player' ? directActionCount(die) : 0)) : 0;

  function changeRoundSelection(next: Selection) {
    setSelection(next);
  }
  function clickDie(dieId: number) {
    const die = board.dice.find(item => item.id === dieId);
    if (!die || !actionsEnabled) return;
    if (board.phase === 'round') {
      if (awaitingWardenChoice) setSelection({ dieIds: selectedWardenDieId === dieId ? [] : [dieId], hand: null });
      else changeRoundSelection(toggleBoardDie(board, effectiveSelection, dieId));
      return;
    }
    if (board.phase === 'shop') {
      openFaceDetails({ dieId, face: die.value });
      return;
    }
  }
  function openDetails(dieId: number) {
    const die = board.dice.find(item => item.id === dieId);
    if (die) openFaceDetails({ dieId, face: die.value });
  }

  return <>
    <Paper component="section" p="xs" className={`dice-dock gameplay-dock${cinematic ? ' cinematic' : ''}`} data-tutorial="dice-dock"
      data-testid="dice-dock" data-phase={board.phase} data-cinematic={cinematic || undefined}
      aria-label="Persistent Dice Dock">
      {board.phase === 'round' && hasOwnedChargeFlame(board) && <Group
        className={`charge-controls charge-dock-controls${chargeAtMax ? ' is-max' : ''}${board.chargeArmed ? ' is-armed' : ''}`}
        gap="xs" justify="space-between" wrap="nowrap" data-testid="charge-dock-controls">
        <div className="charge-meter" data-testid="charge-status" role="meter" aria-label="Charge"
          aria-valuemin={0} aria-valuemax={100} aria-valuenow={chargeFill * 100}
          aria-valuetext={`${chargeFraction}${board.chargeArmed ? ', armed' : chargeAtMax ? ', full' : ''}`}
          style={{ '--charge-fill': `${chargeFill * 100}%`, '--charge-intensity': chargeFill,
            '--charge-period': `${2.8 - 1.6 * chargeFill}s` } as CSSProperties}>
          <span className="charge-meter-fill" aria-hidden="true" />
          <span className="charge-meter-value">{chargeFraction}</span>
        </div>
        <Group gap={4} wrap="nowrap">
          {grease && <div className="compact-action-with-reason">
            <Button className="grease-action" size="compact-xs" color="orange" variant="light"
              disabled={busy || !actionsEnabled || greaseReason !== null}
              title={greaseReason ?? `Pay ${greaseCost} Gold to multiply Charge by ×${formatPlayerNumber(greaseFactor)}`}
              aria-label={`Grease the Engine, ${greaseCost} Gold${greaseReason ? `. Unavailable: ${greaseReason}` : ''}`}
              data-testid="grease-the-engine-action" onClick={() => submit(greaseAction)}>
              GREASE {greaseCost}G
            </Button>
            {greaseReason && <DisabledActionReason action="Grease the Engine" reason={greaseReason}
              testId="grease-unavailable-reason" />}
          </div>}
          <Button className={`charge-action${chargeAtMax ? ' is-max' : ''}`} size="compact-xs"
            color={board.chargeArmed ? 'orange' : 'yellow'} variant={board.chargeArmed || chargeAtMax ? 'filled' : 'light'}
            disabled={busy || !actionsEnabled || !canToggleCharge} onClick={() => submit(chargeAction)}>
            {board.chargeArmed ? 'DISARM' : 'ARM CHARGE'}
          </Button>
        </Group>
      </Group>}
      <DiceRow dice={dice} animated={animated} display={display} event={event} disabled={busy || !actionsEnabled}
        openingThrow={openingThrow} openingThrowPending={openingThrowPending} beginOpeningThrow={beginOpeningThrow}
        completeOpeningThrow={completeOpeningThrow} cancelOpeningThrow={cancelOpeningThrow}
        roundState={board.dieRoundState}
        rosterSlotById={rosterSlotById}
        unavailableReasons={unavailableReasons}
        fetchTarget={board.fetchTarget}
        hotPotatoDieId={board.interactiveFlames.hotPotatoDieId}
        detailsDisabled={cinematic} selected={selectedWardenDieId === null ? effectiveSelection.dieIds : [selectedWardenDieId]}
        eligibleIds={undefined}
        wardenLockedIds={wardenLockedIds} wardenSelectableIds={awaitingWardenChoice ? wardenLockedIds : []}
        wardenChoiceMode={awaitingWardenChoice}
        directActionRows={directActionRows}
        renderDirectActions={die => die.owner === 'player' ? <DieDirectActions board={board} die={die}
          busy={busy} actionsEnabled={actionsEnabled} submit={submit} /> : null}
        onClick={clickDie} onDetails={openDetails} />
    </Paper>
  </>;
}
