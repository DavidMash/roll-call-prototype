import type { CSSProperties } from 'react';
import { Button } from '@mantine/core';
import { CONFIG } from '../game/config';
import { activeFace } from '../game/dice';
import { validateAction } from '../game/engine';
import { effectOf, effectRuntime, invocationCapacity, SPECIAL_DICE } from '../game/specialDice';
import type { Action, Board, CollectibleDie } from '../game/types';
import { DieTypeIcon } from './DieTypeLabel';

function capacityStyle(type: 'chameleon' | 'furnace' | 'tank', remaining: number, capacity: number): CSSProperties {
  const progress = capacity > 0 ? Math.max(0, Math.min(1, remaining / capacity)) : 0;
  return {
    '--die-action-accent': SPECIAL_DICE[type].color,
    '--die-action-progress': progress,
  } as CSSProperties;
}

type DirectAction = Extract<Action, {type:'INVOKE_CHAMELEON'|'DEPLOY_TANK'|'FEED_FURNACE'}>;

export function directActions(die: CollectibleDie) {
  const dieId = die.id;
  return {
    chameleon: effectOf(die,'chameleon') && {type:'INVOKE_CHAMELEON', dieId},
    tank: effectOf(die,'tank') && {type:'DEPLOY_TANK', dieId},
    furnace: effectOf(die,'furnace') && {type:'FEED_FURNACE', dieId, amount:1},
  } satisfies Record<string, DirectAction | undefined>;
}

export function directActionCount(die: CollectibleDie): number {
  return Object.values(directActions(die)).filter(Boolean).length;
}

export function DieDirectActions({ board, die, busy, actionsEnabled, submit, check = action => validateAction(board, action) }: {
  board: Board;
  die: CollectibleDie;
  busy: boolean;
  actionsEnabled: boolean;
  submit: (action: DirectAction) => void;
  check?: (action: DirectAction) => string | null | undefined;
}) {
  if (board.phase !== 'round') return null;
  const unavailable = busy || !actionsEnabled ? 'Gameplay controls are temporarily unavailable.' : null;
  const chameleon = effectOf(die, 'chameleon');
  const chameleonRuntime = effectRuntime(board.dieRoundState[die.id], chameleon);
  const chameleonCapacity = chameleon ? invocationCapacity(chameleon) : 0;
  const chameleonRemaining = chameleonRuntime?.invocationsRemaining ?? chameleonCapacity;
  const actions = directActions(die);
  const chameleonReason = unavailable ?? (actions.chameleon ? check(actions.chameleon) ?? null : null);
  const furnace = effectOf(die, 'furnace');
  const furnaceRuntime = effectRuntime(board.dieRoundState[die.id], furnace);
  const furnaceFed = furnaceRuntime?.furnaceGoldFed ?? 0;
  const furnaceRemaining = Math.max(0, CONFIG.furnaceMaxGoldPerRound - furnaceFed);

  const furnaceReason = unavailable ?? (actions.furnace ? check(actions.furnace) ?? null : null);
  const tank = effectOf(die, 'tank');
  const tankRuntime = effectRuntime(board.dieRoundState[die.id], tank);
  const tankDeployed = tankRuntime?.tankDeployed === true;

  const tankReason = unavailable ?? (actions.tank ? check(actions.tank) ?? null : null);
  const tankBonus = tank ? CONFIG.tankScoringPips * tank.level : 0;

  if (!chameleon && !furnace && !tank) return null;
  return <div className="die-direct-actions" aria-label={`Direct actions for die ${board.dice.findIndex(d => d.id === die.id) + 1}`}>
    {chameleon && <Button size="compact-xs" variant="light" color="grape"
      className="die-direct-action chameleon-direct-action" disabled={chameleonReason !== null}
      title={`Change this face to the most common face among your other dice. ${chameleonRemaining} of ${chameleonCapacity} Uses remaining.${chameleonReason ? ` Unavailable: ${chameleonReason}` : ''}`}
      aria-label={`Use Chameleon. ${chameleonRemaining} of ${chameleonCapacity} Uses remaining${chameleonReason ? `. Unavailable: ${chameleonReason}` : ''}`}
      data-action-remaining={chameleonRemaining} data-action-capacity={chameleonCapacity}
      data-testid={`chameleon-action-${die.id}`}
      style={capacityStyle('chameleon', chameleonRemaining, chameleonCapacity)}
      onClick={event => { event.stopPropagation(); submit(actions.chameleon!); }}>
      <span>USE</span><DieTypeIcon type="chameleon" size={16} />
    </Button>}
    {furnace && <Button size="compact-xs" variant="light" color="yellow"
      className="die-direct-action furnace-direct-action" disabled={furnaceReason !== null}
      title={`Spend 1 Gold to add to this Furnace reserve. ${furnaceRemaining} of ${CONFIG.furnaceMaxGoldPerRound} feeds remaining; ${furnaceRuntime?.furnacePips ?? 0} Pips reserved.${furnaceReason ? ` Unavailable: ${furnaceReason}` : ''}`}
      aria-label={`Feed Furnace 1 Gold. ${furnaceRemaining} of ${CONFIG.furnaceMaxGoldPerRound} feeds remaining. Reserve ${furnaceRuntime?.furnacePips ?? 0} Pips${furnaceReason ? `. Unavailable: ${furnaceReason}` : ''}`}
      data-action-remaining={furnaceRemaining} data-action-capacity={CONFIG.furnaceMaxGoldPerRound}
      data-testid={`furnace-action-${die.id}`}
      style={capacityStyle('furnace', furnaceRemaining, CONFIG.furnaceMaxGoldPerRound)}
      onClick={event => { event.stopPropagation(); submit(actions.furnace!); }}>
      <span>FEED</span><DieTypeIcon type="furnace" size={16} />
    </Button>}
    {tank && <Button size="compact-xs" variant="light" color="red"
      className="die-direct-action tank-direct-action" disabled={tankReason !== null}
      title={tankDeployed
        ? `Tank is deployed on face ${activeFace(die).rank} and adds +${tankBonus} Pips when this die contributes to a scored Hand.`
        : `Deploy Tank on face ${activeFace(die).rank}. It will hold that face on ordinary Rolls and add +${tankBonus} Pips when it contributes to a scored Hand.${tankReason ? ` Unavailable: ${tankReason}` : ''}`}
      aria-label={tankDeployed
        ? `Tank deployed on face ${activeFace(die).rank}. Scoring bonus +${tankBonus} Pips`
        : `Deploy Tank on face ${activeFace(die).rank}. Scoring bonus +${tankBonus} Pips${tankReason ? `. Unavailable: ${tankReason}` : ''}`}
      data-tank-deployed={tankDeployed || undefined}
      data-testid={`tank-action-${die.id}`}
      style={capacityStyle('tank', tankDeployed ? 1 : 0, 1)}
      onClick={event => { event.stopPropagation(); submit(actions.tank!); }}>
      <span>{tankDeployed ? 'ACTIVE' : 'DEPLOY'}</span><DieTypeIcon type="tank" size={16} />
    </Button>}
  </div>;
}
