import { Button } from '@mantine/core';
import { useLayoutEffect, useRef, useState } from 'react';
import { activeEncounterDice } from '../game/bosses';
import { validateAction } from '../game/engine';
import { flameByType } from '../game/flames';
import type { Action, Board, MagicRerollChoice } from '../game/types';
import { heavyRestraints } from '../game/cargo';
import { LightningStrikeModal } from './LightningStrikeModal';
import { resolveManualRerollCost } from '../game/manualRerolls';
import { distinctDieOutcomes } from '../game/dice';
import type { DiceDisplay } from '../uiSettings';
import { eligibleMagicDice, MagicRerollModal, type MagicSelectionMap } from './MagicRerollModal';
interface PendingReroll {
  dieIds: number[];
  stage: 'magic' | 'lightning';
  magicSelections: MagicSelectionMap;
  magicChoices: MagicRerollChoice[];
}


export function RerollControl({ board, dieIds: selected, diceDisplay, animatedDice, submit, disabled, battle, onOpenChange }: {
  board: Board; dieIds: number[]; diceDisplay: DiceDisplay; animatedDice: boolean;
  submit: (action: Action) => void; disabled: boolean; onOpenChange?: (value: boolean) => void;
  battle?: { reason: string | null; maxRerolls: number; canPredict: (a: Extract<Action, {type:'ACTIVATE_LIGHTNING_STRIKE'}>) => boolean };
}) {
  const encounterDice = activeEncounterDice(board);
  const rerollButtonRef = useRef<HTMLButtonElement>(null);
  const [pendingReroll, setPendingReroll] = useState<PendingReroll | null>(null);

  useLayoutEffect(() => {
    onOpenChange?.(!!pendingReroll);
    return () => onOpenChange?.(false);
  }, [!!pendingReroll, onOpenChange]);
  const manualAction: Action = { type: 'MANUAL_REROLL', dieIds: selected };
  const reason = battle ? battle.reason : validateAction(board, manualAction);
  const lightning = flameByType(board, 'lightningStrike');
  const lightningPredictions = selected.flatMap(dieId => {
    const die = encounterDice.find(candidate => candidate.id === dieId);
    const outcome = die ? distinctDieOutcomes(die)[0] : undefined;
    return outcome ? [{ dieId, outcome }] : [];
  });
  const heldCargo = encounterDice.flatMap(die => {
    if (die.owner !== 'player' || !selected.includes(die.id)) return [];
    const remaining = heavyRestraints(board, die);
    return remaining ? [{ id: die.id, remaining }] : [];
  });
  const lightningAction: Action = { type: 'ACTIVATE_LIGHTNING_STRIKE', predictions: lightningPredictions };
  const lightningEligible = !!lightning && heldCargo.length < selected.length && lightningPredictions.length === selected.length
    && (battle ? battle.canPredict(lightningAction) : validateAction(board, lightningAction) === null);
  const selectedMagicDice = eligibleMagicDice(board, selected);
  const selectedRerollDice = selected.length;
  const rerollCost = resolveManualRerollCost(board, selected);
  const carePackageRerolls = board.specialOfferEffects.carePackageRerolls;
  const rerollMainText = rerollCost.fullyCoveredByFlywheel ? 'FLYWHEEL' : selectedRerollDice === 0 ? 'REROLL'
    : `REROLL ${selectedRerollDice} ${selectedRerollDice === 1 ? 'DIE' : 'DICE'}`;
  const rerollResourceText = `${board.manualRerollsRemaining} REROLL${board.manualRerollsRemaining === 1 ? '' : 'S'} LEFT${carePackageRerolls
    ? `, PLUS ${carePackageRerolls} CARE PACKAGE REROLL${carePackageRerolls === 1 ? '' : 'S'}` : ''}`;
  const rerollVisualResourceText = `${board.manualRerollsRemaining} LEFT${carePackageRerolls ? ` + ${carePackageRerolls}` : ''}`;
  const normalRerollFill = Math.max(0, Math.min(1,
    board.manualRerollsRemaining / Math.max(1, battle?.maxRerolls ?? board.infernoRewards.upgrades.manualRerolls)));
  function submitReroll() {
    const dieIds = [...selected];
    if (selectedMagicDice.length) {
      setPendingReroll({ dieIds, stage: 'magic', magicChoices: [],
        magicSelections: Object.fromEntries(selectedMagicDice.map(die => [die.id, null])) });
    } else if (lightningEligible) {
      setPendingReroll({ dieIds, stage: 'lightning', magicChoices: [], magicSelections: {} });
    } else submit(manualAction);
  }
  function continueMagicReroll(magicChoices: MagicRerollChoice[]) {
    if (!pendingReroll) return;
    if (lightningEligible) setPendingReroll({ ...pendingReroll, stage: 'lightning', magicChoices });
    else {
      submit({ type: 'MANUAL_REROLL', dieIds: pendingReroll.dieIds,
        ...(magicChoices.length ? { magicChoices } : {}) });
      setPendingReroll(null);
    }
  }
  function cancelPendingReroll() {
    setPendingReroll(null);
    requestAnimationFrame(() => rerollButtonRef.current?.focus());
  }
  return <>
              <Button ref={rerollButtonRef} className="reroll-action" size="sm" variant="default" disabled={disabled || !!reason} title={reason ?? undefined} data-tutorial="reroll-button"
                aria-label={`${rerollMainText}${selectedRerollDice > 0 ? ` · COST ${rerollCost.resourceCost}` : ''} · ${battle ? '1 AP · ' : ''}${rerollResourceText}${selectedMagicDice.length ? ' · Opens Magic choices' : ''}${lightningEligible ? ' · Opens Lightning Strike prediction' : ''}`} data-testid="manual-reroll"
                data-normal-fill-percent={Math.round(normalRerollFill * 100)} onClick={submitReroll}>
                <span className="reroll-resource-fill" style={{ transform: `scaleX(${normalRerollFill})` }} aria-hidden="true" />
                <span className="reroll-action-copy">
                  <span className="reroll-action-main">{rerollMainText}</span>
                  <span className="reroll-action-resource">
                    {selectedRerollDice > 0 && <span>{rerollCost.fullyCoveredByFlywheel && `${selectedRerollDice} ${selectedRerollDice === 1 ? 'DIE' : 'DICE'} · `}COST {rerollCost.resourceCost}</span>}
                    <span>{battle && '1 AP · '}{rerollVisualResourceText}{lightningEligible ? ' · STRIKE' : ''}</span>
                  </span>
                </span>
              </Button>
    <MagicRerollModal board={board} dieIds={pendingReroll?.dieIds ?? []} display={diceDisplay}
      opened={pendingReroll?.stage === 'magic'} selections={pendingReroll?.magicSelections ?? {}}
      animatedDice={animatedDice}
      onSelectionsChange={magicSelections => setPendingReroll(current => current ? { ...current, magicSelections } : current)}
      onClose={cancelPendingReroll} onContinue={continueMagicReroll} continuesToLightning={lightningEligible} />
    <LightningStrikeModal board={board} dieIds={pendingReroll?.dieIds ?? []} display={diceDisplay}
      opened={pendingReroll?.stage === 'lightning'} magicChoices={pendingReroll?.magicChoices ?? []}
      animatedDice={animatedDice}
      onBack={pendingReroll && Object.keys(pendingReroll.magicSelections).length
        ? () => setPendingReroll(current => current ? { ...current, stage: 'magic' } : current) : undefined}
      onClose={cancelPendingReroll} submit={action => { setPendingReroll(null); submit(action); }} />
  </>;
}
