import { eventForDieSurface, sameParticipant, type ParticipantScope } from './game/participantScope';
import { effectiveEffects } from './game/specialDice';
import { createContext, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import {
  Alignment, Fit, Layout, useRive, useRiveFile, useViewModel, useViewModelInstance,
  type RiveFile, type ViewModelInstance,
} from '@rive-app/react-canvas';
import diceRiveUrl from './assets/roll_call_dice.riv?url';
import { activeFace } from './game/dice';
import { resolveDieFinish, type DieFinishColor } from './game/dieFinish';
import { effectOf, effectRuntime, runtimeFor, invocationCapacity } from './game/specialDice';
import type {
  CollectibleDie, Die, DieRoundRuntime, GameEvent, Rank, SpecialDieType,
} from './game/types';
import type { RiveActivePose } from './game/riveDicePresentation';
import { isRoundOpeningRoll, type DieOpeningThrowPresentation } from './game/openingThrow';
import {
  appendRiveFaceDiagnostic, registerAcceptedOpeningCommand, riveInstanceDiagnosticId,
} from './riveFaceDiagnostics';

export const RIVE_DIE_ARTBOARD = 'Die';
export const RIVE_DIE_STATE_MACHINE = 'State Machine 1';
export const RIVE_DIE_VIEW_MODEL = 'DieVM';

const RIVE_NUMBER_PROPERTIES = [
  'initialFace', 'targetFace', 'rollId', 'size',
  'attachmentPresenceMask',
  'gradientColorCount', 'gradientMode', 'foilStrength',
  'basicLevel', 'bonusLevel', 'workoutLevel', 'workoutBonusAmount', 'vintageLevel',
  'goldenUsesRemaining', 'weightedLevel', 'clockworkUsesRemaining', 'hitchhikerUsesRemaining',
  'magneticUsesRemaining', 'jackpotLevel', 'chameleonUsesRemaining', 'chameleonTargetPips', 'flywheelUsesRemaining',
  'teamPlayerLevel', 'loneWolfLevel', 'curtainCallLevel', 'tankLevel',
  'mirrorUsesRemaining', 'missingLinkUsesRemaining', 'jumpingBeanUsesRemaining', 'furnaceLevel',
  'furnaceFuel', 'sustainableUsesRemaining', 'doubleTimeUsesRemaining', 'magicUsesRemaining',
  'conjoinedUsesRemaining',
  'liveCargoLevel', 'liveCargoUsesRemaining', 'heavyCargoLevel', 'heavyCargoRerollsRemaining', 'fragileCargoLevel',
  'blackMarketLevel', 'bootlegLevel', 'kingpinLevel',
  'jealousLevel', 'brittleLevel', 'greedyLevel', 'hollowLevel', 'pandoraLevel', 'diminishedLevel',
] as const;

const RIVE_COLOR_PROPERTIES = [
  'dieColor', 'pipColor', 'gradientColor2', 'gradientColor3', 'gradientColor4',
] as const;

const RIVE_BOOLEAN_PROPERTIES = [
  'initialRoll', 'previewMode', 'showNumbers', 'selected', 'infectedActive', 'snakeEyesActive', 'lockedActive', 'fetchActive',
  'hotPotatoActive', 'mirrorActive', 'missingLinkActive', 'conjoinedActive', 'magneticActive',
  'showBootlegArrows', 'tankDeployed', 'brittleBroken',
] as const;

const RIVE_TRIGGER_PROPERTIES = [
  'triggerScoreAnimation', 'triggerBonus', 'triggerWorkout', 'triggerVintage', 'triggerGolden',
  'triggerWeighted', 'triggerClockwork', 'triggerHitchhiker', 'triggerMagnetic',
  'triggerMagneticSubject', 'triggerJackpot', 'triggerChameleon', 'triggerFlyWheel',
  'triggerTeamPlayer', 'triggerLoneWolf', 'triggerCurtainCall', 'triggerTank',
  'triggerTankBudge',
  'triggerMissingLink', 'triggerDoubleTime', 'triggerJumpingBean', 'triggerFurnace',
  'triggerSustainable', 'triggerMagic', 'triggerConjoined', 'triggerLightningStrike',
  'triggerThirdRail', 'triggerFetch',
  'triggerBlackMarket', 'triggerBootleg', 'triggerKingpin',
  'triggerLiveCargo', 'triggerHeavyCargo', 'triggerFragileCargo', 'triggerFragileCargoBreak',
  'triggerJealous', 'triggerGreedy', 'triggerHollow', 'triggerPandora', 'triggerDiminished',
] as const;

type RivePropertyType = 'number' | 'boolean' | 'trigger' | 'color';
type RiveBindingValue = number | boolean | DieFinishColor;

interface RiveViewModelHost {
  setViewModelInstance(instance: ViewModelInstance | null): void;
  bind(): void;
}

const OPENING_BINDING_RETRY_LIMIT = 4;

interface ActiveOpeningRiveCommand {
  instance: ViewModelInstance;
  instanceId: string;
  key: string;
  targetFace: number;
  attempts: number;
  published: boolean;
  retryFrame: number;
}

export const RIVE_DIE_EXPECTED_CONTRACT: Readonly<Record<string, RivePropertyType>> = {
  ...Object.fromEntries(RIVE_NUMBER_PROPERTIES.map(name => [name, 'number' as const])),
  ...Object.fromEntries(RIVE_COLOR_PROPERTIES.map(name => [name, 'color' as const])),
  ...Object.fromEntries(RIVE_BOOLEAN_PROPERTIES.map(name => [name, 'boolean' as const])),
  ...Object.fromEntries(RIVE_TRIGGER_PROPERTIES.map(name => [name, 'trigger' as const])),
};

// The deployed Tank export currently contains this authoring typo. Keep the
// semantic app contract/cue as `triggerTankBudge`, but accept and invoke the
// shipped property until the editor binding is renamed and re-exported.
export const RIVE_PROPERTY_ALIASES: Readonly<Record<string, string>> = {
  triggerTankBudge: 'triggerTankBudget',
  // The bundled Curses export pluralizes Pandora's two properties. Keep the
  // gameplay/presentation API on the registered singular `pandora` type key.
  pandoraLevel: 'pandorasLevel',
  triggerPandora: 'triggerPandoras',
};

function contractPropertyType(properties: Readonly<Record<string, string>>, name: string): string | undefined {
  return properties[name] ?? properties[RIVE_PROPERTY_ALIASES[name]];
}

function riveDieContractReady(properties: Readonly<Record<string, string>>): boolean {
  return Object.entries(RIVE_DIE_EXPECTED_CONTRACT)
    .every(([name, type]) => contractPropertyType(properties, name) === type);
}

export function inspectRiveDiceContract(riveFile: RiveFile) {
  const viewModel = riveFile.viewModelByName(RIVE_DIE_VIEW_MODEL);
  const properties = Object.fromEntries((viewModel?.properties ?? []).map(property => [property.name, property.type]));
  const missing = Object.keys(RIVE_DIE_EXPECTED_CONTRACT).filter(name => contractPropertyType(properties, name) === undefined);
  const mismatched = Object.entries(RIVE_DIE_EXPECTED_CONTRACT).flatMap(([name, expected]) =>
    contractPropertyType(properties, name) !== undefined && contractPropertyType(properties, name) !== expected
      ? [{ name, expected, actual: contractPropertyType(properties, name)! }] : []);
  const aliasNames = new Set(Object.values(RIVE_PROPERTY_ALIASES));
  const unused = Object.keys(properties).filter(name => RIVE_DIE_EXPECTED_CONTRACT[name] === undefined && !aliasNames.has(name));
  return { viewModelName: viewModel?.name ?? null, properties, missing, mismatched, unused };
}

interface RiveDiceContextValue {
  participant?: ParticipantScope;
  riveFile: RiveFile | null;
  status: 'idle' | 'loading' | 'failed' | 'success';
  activePoses: Record<number, RiveActivePose[]>;
  expandedTray: boolean;
  showNumbers: boolean;
}

const RiveDiceContext = createContext<RiveDiceContextValue | null>(null);

export function useSharedRiveDiceFile() {
  return useRiveFile({ src: diceRiveUrl });
}

export function RiveDiceProvider({ participant, riveFile, status, activePoses = {}, expandedTray = false, showNumbers = false, children }: {
  riveFile: RiveFile | null;
  status: RiveDiceContextValue['status'];
  participant?: ParticipantScope;
  activePoses?: Record<number, RiveActivePose[]>;
  expandedTray?: boolean;
  showNumbers?: boolean;
  children: ReactNode;
}) {
  const value = useMemo(() => ({ participant, riveFile, status, activePoses, expandedTray, showNumbers }),
    [participant, riveFile, status, activePoses, expandedTray, showNumbers]);
  return <RiveDiceContext.Provider value={value}>{children}</RiveDiceContext.Provider>;
}

export function useRiveDiceContext() {
  return useContext(RiveDiceContext);
}

const EFFECT_TRIGGER: Partial<Record<SpecialDieType, string>> = {
  bonus: 'triggerBonus',
  workout: 'triggerWorkout',
  vintage: 'triggerVintage',
  golden: 'triggerGolden',
  weighted: 'triggerWeighted',
  clockwork: 'triggerClockwork',
  hitchhiker: 'triggerHitchhiker',
  magnetic: 'triggerMagnetic',
  jackpot: 'triggerJackpot',
  chameleon: 'triggerChameleon',
  flywheel: 'triggerFlyWheel',
  teamPlayer: 'triggerTeamPlayer',
  loneWolf: 'triggerLoneWolf',
  freePlay: 'triggerCurtainCall',
  tank: 'triggerTank',
  missingLink: 'triggerMissingLink',
  doubleTime: 'triggerDoubleTime',
  jumpingBean: 'triggerJumpingBean',
  furnace: 'triggerFurnace',
  sustainable: 'triggerSustainable',
  magic: 'triggerMagic',
  conjoined: 'triggerConjoined',
  jealous: 'triggerJealous',
  greedy: 'triggerGreedy',
  hollow: 'triggerHollow',
  pandora: 'triggerPandora',
  diminished: 'triggerDiminished',
  blackMarket: 'triggerBlackMarket', bootleg: 'triggerBootleg', kingpin: 'triggerKingpin',
  liveCargo: 'triggerLiveCargo', heavyCargo: 'triggerHeavyCargo', fragileCargo: 'triggerFragileCargo',
};

const EFFECT_DELAYED_FIELDS: Partial<Record<SpecialDieType, string[]>> = {
  workout: ['workoutBonusAmount'],
  vintage: ['vintageLevel'],
  golden: ['goldenUsesRemaining'],
  clockwork: ['clockworkUsesRemaining'],
  hitchhiker: ['hitchhikerUsesRemaining'],
  magnetic: ['magneticUsesRemaining'],
  chameleon: ['chameleonUsesRemaining'],
  flywheel: ['flywheelUsesRemaining'],
  mirror: ['mirrorUsesRemaining'],
  missingLink: ['missingLinkUsesRemaining'],
  jumpingBean: ['jumpingBeanUsesRemaining'],
  furnace: ['furnaceFuel'],
  sustainable: ['sustainableUsesRemaining'],
  doubleTime: ['doubleTimeUsesRemaining'],
  magic: ['magicUsesRemaining'],
  conjoined: ['conjoinedUsesRemaining'],
};

function remainingUses(die: CollectibleDie, runtime: DieRoundRuntime | undefined, type: SpecialDieType): number {
  const effect = effectOf(die, type);
  if (!effect) return 0;
  if (type === 'clockwork') return Math.max(0, effect.level * 3 - (effectRuntime(runtime, effect)?.clockworkRolls ?? 0));
  const capacity = invocationCapacity(effect);
  if (capacity > 0) return effectRuntime(runtime, effect)?.invocationsRemaining ?? capacity;
  return effect.level;
}

function effectLevel(die: CollectibleDie, type: SpecialDieType): number {
  return effectOf(die, type)?.level ?? 0;
}

const RIVE_ATTACHMENT_PRESENCE_FLAGS: Partial<Record<SpecialDieType, number>> = {
  // Rive owns attachment slots, orientation, and retraction. In the authored
  // layout Magnetic is fixed to outer-top and Conjoined to outer-bottom.
  magnetic: 1,
  clockwork: 2,
  flywheel: 4,
  hitchhiker: 8,
  conjoined: 16,
};

const CURSED_TRIGGER_CAUSE: Partial<Record<SpecialDieType, string>> = {
  jealous: 'score_retrigger',
  greedy: 'play',
  hollow: 'score',
  pandora: 'post_roll',
  diminished: 'post_roll',
};

/** Effective attachment types, including the opening copy. Spent Uses do not change placement. */
export function riveAttachmentPresenceMask(die: Die): number {
  if (die.owner !== 'player') return 0;
  return effectiveEffects(die).reduce((mask, effect) => mask | (RIVE_ATTACHMENT_PRESENCE_FLAGS[effect.type] ?? 0), 0);
}

export function riveDieBindings({ die, runtime, selected, locked, fetchActive, hotPotatoActive, poses, preview,
  previewMode = preview, showNumbers = false, riveSize = 100 }: {
  die: Die;
  runtime?: DieRoundRuntime;
  selected: boolean;
  locked: boolean;
  fetchActive: boolean;
  hotPotatoActive: boolean;
  poses: readonly RiveActivePose[];
  preview: boolean;
  previewMode?: boolean;
  showNumbers?: boolean;
  riveSize?: number;
}): Record<string, RiveBindingValue> {
  const pose = new Set(poses);
  const collectible = die.owner === 'player' ? die : null;
  const finish = resolveDieFinish(collectible ?? { effects: [] });
  const workout = collectible ? effectRuntime(runtime, effectOf(collectible, 'workout')) : undefined;
  const tank = collectible ? effectRuntime(runtime, effectOf(collectible, 'tank')) : undefined;
  const tankEffect = collectible ? effectOf(collectible, 'tank') : undefined;
  const furnace = collectible ? effectRuntime(runtime, effectOf(collectible, 'furnace')) : undefined;
  const brittle = collectible ? effectRuntime(runtime, effectOf(collectible, 'brittle')) : undefined;
  const mutation = activeFace(die).bossMutation;
  return {
    initialFace: activeFace(die).rank,
    targetFace: activeFace(die).rank,
    previewMode,
    initialRoll: true,
    showNumbers,
    size: riveSize,
    attachmentPresenceMask: riveAttachmentPresenceMask(die),
    dieColor: finish.dieColor,
    pipColor: finish.pipColor,
    gradientColor2: finish.gradientColor2,
    gradientColor3: finish.gradientColor3,
    gradientColor4: finish.gradientColor4,
    gradientColorCount: finish.gradientColorCount,
    gradientMode: finish.gradientMode,
    foilStrength: finish.foilStrength,
    selected,
    infectedActive: mutation?.kind === 'infected',
    snakeEyesActive: mutation?.kind === 'snakeEyes',
    lockedActive: locked,
    fetchActive,
    hotPotatoActive,
    mirrorActive: (preview && !!collectible && !!effectOf(collectible, 'mirror')) || pose.has('mirror'),
    missingLinkActive: (preview && !!collectible && !!effectOf(collectible, 'missingLink')) || pose.has('missingLink'),
    conjoinedActive: (preview && !!collectible && !!effectOf(collectible, 'conjoined')) || pose.has('conjoined'),
    magneticActive: (preview && !!collectible && !!effectOf(collectible, 'magnetic')) || pose.has('magnetic'),
    tankDeployed: preview ? !!tankEffect : tank?.tankDeployed === true,
    basicLevel: collectible ? effectLevel(collectible, 'basic') : 0,
    bonusLevel: collectible ? effectLevel(collectible, 'bonus') : 0,
    workoutLevel: collectible ? effectLevel(collectible, 'workout') : 0,
    workoutBonusAmount: workout?.temporaryPips ?? 0,
    vintageLevel: collectible ? effectLevel(collectible, 'vintage') : 0,
    goldenUsesRemaining: collectible ? remainingUses(collectible, runtime, 'golden') : 0,
    weightedLevel: collectible ? effectLevel(collectible, 'weighted') : 0,
    clockworkUsesRemaining: collectible ? remainingUses(collectible, runtime, 'clockwork') : 0,
    hitchhikerUsesRemaining: collectible ? remainingUses(collectible, runtime, 'hitchhiker') : 0,
    magneticUsesRemaining: collectible ? remainingUses(collectible, runtime, 'magnetic') : 0,
    jackpotLevel: collectible ? effectLevel(collectible, 'jackpot') : 0,
    chameleonUsesRemaining: collectible ? remainingUses(collectible, runtime, 'chameleon') : 0,
    chameleonTargetPips: 0,
    flywheelUsesRemaining: collectible ? remainingUses(collectible, runtime, 'flywheel') : 0,
    teamPlayerLevel: collectible ? effectLevel(collectible, 'teamPlayer') : 0,
    loneWolfLevel: collectible ? effectLevel(collectible, 'loneWolf') : 0,
    curtainCallLevel: collectible ? effectLevel(collectible, 'freePlay') : 0,
    tankLevel: collectible ? effectLevel(collectible, 'tank') : 0,
    mirrorUsesRemaining: collectible ? remainingUses(collectible, runtime, 'mirror') : 0,
    missingLinkUsesRemaining: collectible ? remainingUses(collectible, runtime, 'missingLink') : 0,
    jumpingBeanUsesRemaining: collectible ? remainingUses(collectible, runtime, 'jumpingBean') : 0,
    furnaceLevel: collectible ? effectLevel(collectible, 'furnace') : 0,
    furnaceFuel: furnace?.furnacePips ?? 0,
    sustainableUsesRemaining: collectible ? remainingUses(collectible, runtime, 'sustainable') : 0,
    doubleTimeUsesRemaining: collectible ? remainingUses(collectible, runtime, 'doubleTime') : 0,
    magicUsesRemaining: collectible ? remainingUses(collectible, runtime, 'magic') : 0,
    conjoinedUsesRemaining: collectible ? remainingUses(collectible, runtime, 'conjoined') : 0,
    jealousLevel: collectible ? effectLevel(collectible, 'jealous') : 0,
    brittleLevel: collectible ? effectLevel(collectible, 'brittle') : 0,
    brittleBroken: brittle?.brittleBroken === true,
    greedyLevel: collectible ? effectLevel(collectible, 'greedy') : 0,
    hollowLevel: collectible ? effectLevel(collectible, 'hollow') : 0,
    pandoraLevel: collectible ? effectLevel(collectible, 'pandora') : 0,
    blackMarketLevel: collectible ? effectLevel(collectible, 'blackMarket') : 0,
    bootlegLevel: collectible ? effectLevel(collectible, 'bootleg') : 0,
    kingpinLevel: collectible ? effectLevel(collectible, 'kingpin') : 0,
    showBootlegArrows: preview && !collectible?.bootlegCopy,
    liveCargoLevel: collectible ? effectLevel(collectible, 'liveCargo') : 0,
    heavyCargoLevel: collectible ? effectLevel(collectible, 'heavyCargo') : 0,
    fragileCargoLevel: collectible ? effectLevel(collectible, 'fragileCargo') : 0,
    liveCargoUsesRemaining: collectible ? runtimeFor(collectible, runtime, 'liveCargo')?.invocationsRemaining ?? -1 : -1,
    heavyCargoRerollsRemaining: collectible ? runtimeFor(collectible, runtime, 'heavyCargo')?.invocationsRemaining ?? -1 : -1,
    diminishedLevel: collectible ? effectLevel(collectible, 'diminished') : 0,
  };
}

export function riveCuesForEvent(dieId: number, event: GameEvent | null | undefined,
  openingThrow?: DieOpeningThrowPresentation): string[] {
  if (!event) return [];
  const cues = new Set<string>();
  if (isRoundOpeningRoll(event)) {
    if (openingThrow?.phase !== 'launch') return [];
  }
  if (event.type === 'DICE_REROLL_STARTED') {
    const own = event.rollResults?.find(result => result.dieId === dieId);
    const anchored = event.rollResults?.some(result => result.attracted && result.controllerDieId === dieId);
    if (anchored) cues.add('triggerMagnetic');
    if (own?.attracted) cues.add('triggerMagneticSubject');
    if (own?.controller === 'magicDie') cues.add('triggerMagic');
    if (own?.controller === 'clockworkDie') cues.add('triggerClockwork');
    if (own?.controller === 'tank' && own.intercepted) cues.add('triggerTankBudge');
    if (own?.weighted) cues.add('triggerWeighted');
  }
  if (event.type === 'SPECIAL_DIE_EFFECT' && event.dieIds?.includes(dieId) && event.dieType && event.dieType !== 'normal') {
    // These roll controllers cue on the simultaneous roll beat from resolved controller provenance.
    const dieTypes = event.riveCueTypes?.length ? event.riveCueTypes : [event.dieType];
    for (const dieType of dieTypes) {
      if (['magnetic', 'magic', 'clockwork', 'weighted', 'tank', 'chameleon'].includes(dieType)) continue;
      const trigger = dieType === 'fragileCargo' && event.effectCause === 'cargo_break'
        ? 'triggerFragileCargoBreak' : EFFECT_TRIGGER[dieType];
      const requiredCause = CURSED_TRIGGER_CAUSE[dieType];
      if (dieType !== 'kingpin' && trigger && (requiredCause === undefined || requiredCause === event.effectCause)) cues.add(trigger);
    }
  }
  if (event.type === 'DIE_FLIPPED' && event.dieIds?.includes(dieId)) cues.add('triggerChameleon');
  if (event.type === 'DIE_PIPS_RESOLVED' && event.resolvedDiePips) {
    for (const component of event.resolvedDiePips.components) {
      if (component.kind === 'base' && event.resolvedDiePips.dieId === dieId) {
        cues.add('triggerScoreAnimation');
        if (component.occurrenceId.includes(':conjoined')) cues.add('triggerConjoined');
        if (component.occurrenceId.includes(':lone-wolf')) cues.add('triggerLoneWolf');
      }
      if (component.kind === 'special' && event.resolvedDiePips.dieId === dieId && component.effectType) {
        const trigger = EFFECT_TRIGGER[component.effectType];
        if (trigger) cues.add(trigger);
      }
      if (component.kind === 'teamPlayer' && component.sourceDieIds?.includes(dieId)) cues.add('triggerTeamPlayer');
    }
  }
  if (event.type === 'FLAME_TRIGGERED' && event.dieIds?.includes(dieId)) {
    if (event.flame === 'lightningStrike') cues.add('triggerLightningStrike');
    if (event.flame === 'thirdRail') cues.add('triggerThirdRail');
  }
  if (event.type === 'HAND_XMULT_CHANGED' && event.flame === 'fetch' && event.dieIds?.includes(dieId)) cues.add('triggerFetch');
  return [...cues];
}

function delayedFieldsForEvent(dieId: number, event: GameEvent | null | undefined): Set<string> {
  if (!event) return new Set();
  if (event.type === 'FETCH_TARGET_CHANGED' && event.dieIds?.includes(dieId)) return new Set(['fetchActive']);
  if (event.type === 'DIE_FLIPPED' && event.dieIds?.includes(dieId)) return new Set(['chameleonUsesRemaining']);
  if (event.type !== 'SPECIAL_DIE_EFFECT' || !event.dieIds?.includes(dieId) || !event.dieType || event.dieType === 'normal') return new Set();
  if (['magnetic', 'magic', 'clockwork', 'weighted'].includes(event.dieType)) return new Set();
  return new Set(EFFECT_DELAYED_FIELDS[event.dieType] ?? []);
}

export interface RiveBindingWriteResult {
  name: string;
  attemptedValue: RiveBindingValue;
  success: boolean;
  acceptedValue?: RiveBindingValue;
  failure?: 'missing' | 'rejected' | 'exception';
}

export function readRiveBinding(instance: ViewModelInstance, name: string): number | boolean | undefined {
  const alias = RIVE_PROPERTY_ALIASES[name];
  if (RIVE_DIE_EXPECTED_CONTRACT[name] === 'boolean') {
    const property = instance.boolean(name) ?? (alias ? instance.boolean(alias) : undefined);
    return property?.value;
  }
  const property = instance.number(name) ?? (alias ? instance.number(alias) : undefined);
  return property?.value;
}

export function writeRiveBinding(instance: ViewModelInstance, name: string,
  value: RiveBindingValue): RiveBindingWriteResult {
  const alias = RIVE_PROPERTY_ALIASES[name];
  try {
    if (typeof value === 'boolean') {
      const property = instance.boolean(name) ?? (alias ? instance.boolean(alias) : undefined);
      if (!property) return { name, attemptedValue: value, success: false, failure: 'missing' };
      property.value = value;
      const acceptedValue = property.value;
      return acceptedValue === value
        ? { name, attemptedValue: value, success: true, acceptedValue }
        : { name, attemptedValue: value, success: false, acceptedValue, failure: 'rejected' };
    }
    if (typeof value === 'object') {
      const property = instance.color(name) ?? (alias ? instance.color(alias) : undefined);
      if (!property) return { name, attemptedValue: value, success: false, failure: 'missing' };
      property.rgba(value.red, value.green, value.blue, value.alpha);
      return { name, attemptedValue: value, success: true, acceptedValue: value };
    }
    const property = instance.number(name) ?? (alias ? instance.number(alias) : undefined);
    if (!property) return { name, attemptedValue: value, success: false, failure: 'missing' };
    property.value = value;
    const acceptedValue = property.value;
    // Rive number properties round through WebAssembly float storage. Treat a
    // finite float32 round-trip as accepted instead of rejecting valid
    // fractional presentation values such as forged-die foil strength.
    const accepted = Number.isFinite(acceptedValue) && Number.isFinite(value)
      && Math.abs(acceptedValue - value) <= Math.max(1e-6, Math.abs(value) * 1e-6);
    return accepted
      ? { name, attemptedValue: value, success: true, acceptedValue }
      : { name, attemptedValue: value, success: false, acceptedValue, failure: 'rejected' };
  } catch {
    return { name, attemptedValue: value, success: false, failure: 'exception' };
  }
}

export function initializeAndBindRiveDieInstance(rive: RiveViewModelHost, instance: ViewModelInstance,
  bindings: Record<string, RiveBindingValue>, rollId: number,
  onWrite?: (result: RiveBindingWriteResult) => void): Record<string, RiveBindingValue> {
  const initialized: Record<string, RiveBindingValue> = {};
  for (const [name, value] of Object.entries(bindings)) {
    const result = writeRiveBinding(instance, name, value);
    onWrite?.(result);
    if (result.success) initialized[name] = value;
  }
  const rollResult = writeRiveBinding(instance, 'rollId', rollId);
  onWrite?.(rollResult);
  if (rollResult.success) initialized.rollId = rollId;
  rive.setViewModelInstance(instance);
  rive.bind();
  return initialized;
}

export interface OpeningRiveCommandResult {
  published: boolean;
  targetWrite: RiveBindingWriteResult;
  initialRollWrite?: RiveBindingWriteResult;
}

/** The opening toggle is published only after Luau accepts its resolved target. */
export function applyOpeningRiveCommand(instance: ViewModelInstance, targetFace: number,
  applied: Record<string, RiveBindingValue>,
  onWrite?: (result: RiveBindingWriteResult) => void): OpeningRiveCommandResult {
  const targetWrite = writeRiveBinding(instance, 'targetFace', targetFace);
  onWrite?.(targetWrite);
  if (targetWrite.success) applied.targetFace = targetFace;
  if (!targetWrite.success) {
    if (applied.initialRoll !== false) {
      const held = writeRiveBinding(instance, 'initialRoll', false);
      onWrite?.(held);
      if (held.success) applied.initialRoll = false;
    }
    return { published: false, targetWrite };
  }
  const initialRollWrite = writeRiveBinding(instance, 'initialRoll', true);
  onWrite?.(initialRollWrite);
  if (initialRollWrite.success) applied.initialRoll = true;
  return { published: initialRollWrite.success, targetWrite, initialRollWrite };
}

export function triggerRiveCue(instance: Pick<ViewModelInstance, 'trigger'>, cue: string): boolean {
  const alias = RIVE_PROPERTY_ALIASES[cue];
  const trigger = instance.trigger(cue) ?? (alias ? instance.trigger(alias) : undefined);
  if (!trigger) return false;
  trigger.trigger();
  return true;
}

export type RiveDieSurface = 'tray' | 'contained';

interface RiveDieVisualProps {
  participant?: ParticipantScope;
  die: Die;
  runtime?: DieRoundRuntime;
  event?: GameEvent | null;
  selected?: boolean;
  locked?: boolean;
  fetchActive?: boolean;
  hotPotatoActive?: boolean;
  poses?: readonly RiveActivePose[];
  preview?: boolean;
  previewMode?: boolean;
  surface?: RiveDieSurface;
  presentationId?: string;
  openingThrow?: DieOpeningThrowPresentation;
  initialRoll?: boolean;
  showNumbers?: boolean;
  riveSize?: number;
  onOpeningThrowReady?: (key: string, dieId: number) => void;
  label: string;
}

export function RiveDieVisual(props: RiveDieVisualProps) {
  const shared = useRiveDiceContext();
  const [generation, reseed] = useState(0);
  const owner = props.participant;
  const scope = JSON.stringify([owner?.encounterId, owner?.attempt, owner?.participantId, props.die.id, generation]);
  if (!shared?.riveFile || shared.status !== 'success') return <span className="rive-die-visual" role="img" aria-label={props.label}
    data-testid={`rive-die-${props.presentationId ?? props.die.id}`} data-rive-file-status={shared?.status ?? 'idle'} data-rive-instance="loading" />;
  const expandedTray = props.surface === 'tray'
    || (props.surface === undefined && shared.expandedTray && !props.preview);
  return <LoadedRiveDieVisual key={scope} {...props} repair={() => reseed(n => n === generation ? n + 1 : n)}
    settledSeed={generation > 0} event={eventForDieSurface(props.event, props.participant)}
    openingThrow={sameParticipant(props.openingThrow?.participant, props.participant) ? props.openingThrow : undefined}
    showNumbers={props.showNumbers ?? shared.showNumbers}
    riveFile={shared.riveFile} status={shared.status}
    expandedTray={expandedTray} />;
}

function LoadedRiveDieVisual({ repair, settledSeed, die, runtime, event = null, selected = false, locked = false, fetchActive = false,
  hotPotatoActive = false, poses = [], preview = false, previewMode, surface, presentationId, openingThrow, initialRoll = true,
  showNumbers = false, riveSize = 100, onOpeningThrowReady, label, riveFile, status, expandedTray }: RiveDieVisualProps & {
  repair: () => void;
  settledSeed: boolean;
  riveFile: RiveFile;
  status: RiveDiceContextValue['status'];
  expandedTray: boolean;
}) {
  const initialLayout = useMemo(() => expandedTray ? new Layout({
    fit: Fit.Contain,
    alignment: Alignment.Center,
  }) : undefined, [expandedTray]);
  const riveState = useRive({
    riveFile,
    artboard: RIVE_DIE_ARTBOARD,
    stateMachine: RIVE_DIE_STATE_MACHINE,
    // The state machine must not advance until this die's fresh View Model
    // instance has its initial face, finish, and effect values.
    autoplay: false,
    autoBind: false,
    layout: initialLayout,
  }, {
    shouldUseIntersectionObserver: true,
    // The tester owns both the tray-sized drawing buffer and the smaller
    // per-die camera below. Letting the React wrapper auto-resize as well can
    // reset Layout bounds and recenter a changed die in the complete tray.
    shouldResizeCanvasToContainer: !expandedTray,
    useDevicePixelRatio: !expandedTray,
  });
  const viewModel = useViewModel(riveState.rive, { name: RIVE_DIE_VIEW_MODEL });
  // Do not pass `rive` to this hook. The hook's automatic binding attaches the
  // fresh instance before React has populated it, which lets authored or blank
  // View Model defaults reach the state machine for a frame. We initialize the
  // detached instance below, then attach and bind it explicitly.
  const instance = useViewModelInstance(viewModel, { useNew: true });
  const currentEngineFace = activeFace(die).rank;
  // The asset stores the displayed face privately. A target write is not a
  // landing command. Track only seeds and delivered edges for this instance.
  const commandedFace = useRef<number | null>(null);
  const ownRollResult = event?.type === 'DICE_REROLL_STARTED'
    ? event.rollResults?.find(result => result.dieId === die.id) : undefined;
  const initialFaceSeed = useRef<{ instance: ViewModelInstance; face: number } | null>(null);
  const openingCommand = useRef<ActiveOpeningRiveCommand | null>(null);
  const openingTargetLatch = useRef<{ instance: ViewModelInstance; key: string; targetFace: number } | null>(null);
  const [openingRetryTick, setOpeningRetryTick] = useState(0);
  if (instance && initialFaceSeed.current?.instance !== instance) {
    // A die mounting mid-roll initializes directly on the face it would have landed on.
    const face = ownRollResult && !isRoundOpeningRoll(event) ? ownRollResult.resultFace : currentEngineFace;
    initialFaceSeed.current = { instance, face };
  }
  const seededInitialFace = instance && initialFaceSeed.current?.instance === instance
    ? initialFaceSeed.current.face : currentEngineFace;
  const bindings = useMemo(() => {
    // A contained die is a settled presentation rather than a gameplay
    // playback surface. Tell the authored state machine to seed its current
    // face/event baselines instead of interpreting the freshly bound values as
    // an opening or ordinary Roll. Callers can override this explicitly for a
    // future contained surface that needs live playback.
    const settledPreview = previewMode ?? (preview || surface === 'contained');
    const values = riveDieBindings({ die, runtime, selected, locked, fetchActive, hotPotatoActive, poses, preview,
      previewMode: settledPreview || (settledSeed && !event && !openingThrow), showNumbers, riveSize });
    // This is a one-time seed for Luau's private displayed-face state. All
    // later face changes use targetFace.
    values.initialFace = seededInitialFace;
    values.initialRoll = initialRoll;
    if (ownRollResult && !isRoundOpeningRoll(event)) values.targetFace = ownRollResult.resultFace;
    if (openingThrow && openingThrow.phase !== 'queued') values.targetFace = openingThrow.targetFace;
    const latchedOpening = openingTargetLatch.current;
    const laterFaceCommand = (event?.type === 'DICE_REROLL_STARTED' && !isRoundOpeningRoll(event))
      || event?.type === 'DIE_FLIPPED';
    if (!openingThrow && latchedOpening?.instance === instance && currentEngineFace !== latchedOpening.targetFace
      && !laterFaceCommand) {
      values.targetFace = latchedOpening.targetFace;
    }
    if (event?.type === 'DIE_FLIPPED' && event.dieIds?.includes(die.id) && event.resultFace !== undefined) {
      values.chameleonTargetPips = event.resultFace;
    }
    // The resolver has already committed Brittle by the preceding diagnostic
    // activation event. Hold the presented die intact until BRITTLE_BROKEN,
    // which is the authoritative visual transition beat after all occurrences.
    if (event?.type === 'SPECIAL_DIE_EFFECT' && event.dieType === 'brittle'
      && event.effectCause === 'break' && event.dieIds?.includes(die.id)) values.brittleBroken = false;
    return values;
  }, [die, runtime, event, selected, locked, fetchActive, hotPotatoActive, poses, preview, previewMode, surface,
    openingThrow, initialRoll, showNumbers, riveSize, seededInitialFace, instance, currentEngineFace, ownRollResult]);
  const bindingSignature = JSON.stringify(bindings);
  const cues = riveCuesForEvent(die.id, event, openingThrow);
  const beatKey = event ? `${event.id}:${event.type}${isRoundOpeningRoll(event)
    ? `:${openingThrow?.phase ?? 'settled'}` : ''}` : 'idle';
  const applied = useRef<Record<string, RiveBindingValue>>({});
  const pending = useRef<Record<string, RiveBindingValue>>({});
  const previousBeat = useRef<string | null>(null);
  const lastTriggeredBeat = useRef<string | null>(null);
  const rollId = useRef(0);
  const [appliedSignature, setAppliedSignature] = useState('{}');
  const [readyInstance, setReadyInstance] = useState<ViewModelInstance | null>(null);
  const [startedInstance, setStartedInstance] = useState<ViewModelInstance | null>(null);
  const [traySurfaceReady, setTraySurfaceReady] = useState(!expandedTray);
  const initializedInstance = useRef<ViewModelInstance | null>(null);
  const boundInstance = useRef<ViewModelInstance | null>(null);
  const boundRive = useRef<typeof riveState.rive>(null);
  const startedRive = useRef<typeof riveState.rive>(null);
  const reportedOpeningReady = useRef<string | null>(null);
  const instanceProperties = Object.fromEntries((instance?.properties ?? []).map(property => [property.name, property.type]));
  const instanceContractReady = !!instance && riveDieContractReady(instanceProperties);

  const diagnosticWrite = (result: RiveBindingWriteResult, commandKey?: string, engineResolvedFace?: Rank) => {
    if (!instance || !['initialFace', 'targetFace', 'initialRoll', 'rollId'].includes(result.name)) return;
    const attemptedValue = typeof result.attemptedValue === 'number' || typeof result.attemptedValue === 'boolean'
      ? result.attemptedValue : undefined;
    const acceptedValue = typeof result.acceptedValue === 'number' || typeof result.acceptedValue === 'boolean'
      ? result.acceptedValue : undefined;
    appendRiveFaceDiagnostic({
      kind: 'binding_write',
      dieId: die.id,
      instanceId: riveInstanceDiagnosticId(instance),
      presentationId,
      commandKey,
      eventId: event?.id,
      eventType: event?.type,
      engineResolvedFace,
      binding: result.name,
      attemptedValue,
      writeSucceeded: result.success,
      acceptedValue,
      failure: result.failure,
    });
  };

  useLayoutEffect(() => {
    if (!expandedTray) {
      setTraySurfaceReady(true);
      return;
    }
    const riveContainer = riveState.container;
    const rive = riveState.rive;
    const visual = riveContainer?.closest<HTMLElement>('.rive-die-visual');
    const dieButton = visual?.closest<HTMLElement>('.die');
    const diceRow = visual?.closest<HTMLElement>('.dice-row');
    const diceTray = visual?.closest<HTMLElement>('.dice-dock');
    if (!riveContainer || !visual || !rive || !dieButton || !diceRow || !diceTray) return;

    let animationFrame = 0;
    let previousGeometry = '';
    let trayLayout: Layout | undefined;
    const updateSurface = () => {
      const trayBounds = diceTray.getBoundingClientRect();
      const dieBounds = dieButton.getBoundingClientRect();
      if (trayBounds.width <= 0 || dieBounds.width <= 0) return;

      // Every die receives a transparent surface covering the complete row. Its
      // camera is offset so the authored die remains centered on its React hit
      // target while attachments and particles can paint across neighboring slots.
      const surfaceHeight = Math.min(288, Math.max(220, window.innerWidth * 0.20));
      const surfaceLeft = trayBounds.left - dieBounds.left;
      visual.style.setProperty('--rive-tray-width', `${trayBounds.width}px`);
      visual.style.setProperty('--rive-tray-height', `${surfaceHeight}px`);
      visual.style.setProperty('--rive-tray-left', `${surfaceLeft}px`);
      visual.style.setProperty('--rive-tray-top', `${(dieBounds.height - surfaceHeight) / 2}px`);

      // Render scale is independent of the transparent drawing surface. A 90px
      // desktop hit target gets a ~180px artboard frame, making the authored face
      // fill the former slot card while the larger surface retains effect room.
      // Seven-die and narrow layouts continue to scale with their hit targets.
      const mobileTray = window.innerWidth <= 800;
      const minimumArtboardSize = mobileTray ? 60 : 88;
      const artboardRenderSize = Math.min(184,
        Math.max(minimumArtboardSize, dieBounds.width * (mobileTray ? 1.65 : 2)));
      visual.dataset.riveArtboardSize = artboardRenderSize.toFixed(2);
      const dieCenterX = dieBounds.left + dieBounds.width / 2 - trayBounds.left;
      const dpr = window.devicePixelRatio || 1;
      // resizeDrawingSurfaceToCanvas draws synchronously with a full-tray
      // camera. On a sleeping board that can be the last frame drawn. Size
      // the backing buffer directly and draw only after setting the die camera.
      const canvas = riveContainer.querySelector('canvas');
      if (!canvas) return;
      const bounds = canvas.getBoundingClientRect();
      const width = Math.floor(bounds.width * dpr), height = Math.floor(bounds.height * dpr);
      if (!width || !height) return;
      const geometry = [width, height, dpr, dieCenterX, artboardRenderSize].join('/');
      if (geometry === previousGeometry && canvas.width === width && canvas.height === height
        && rive.layout === trayLayout) return;
      previousGeometry = geometry;
      if (canvas.width !== width) canvas.width = width;
      if (canvas.height !== height) canvas.height = height;
      rive.devicePixelRatioUsed = dpr;
      const frameSize = artboardRenderSize * dpr;
      const frameCenterX = dieCenterX * dpr;
      const frameCenterY = surfaceHeight / 2 * dpr;
      trayLayout = new Layout({
        fit: Fit.Contain,
        alignment: Alignment.Center,
        minX: frameCenterX - frameSize / 2,
        minY: frameCenterY - frameSize / 2,
        maxX: frameCenterX + frameSize / 2,
        maxY: frameCenterY + frameSize / 2,
      });
      rive.layout = trayLayout;
      rive.drawFrame();
      setTraySurfaceReady(true);
    };
    const scheduleSurfaceUpdate = () => {
      window.cancelAnimationFrame(animationFrame);
      animationFrame = window.requestAnimationFrame(updateSurface);
    };
    const resizeObserver = new ResizeObserver(scheduleSurfaceUpdate);
    resizeObserver.observe(diceRow);
    resizeObserver.observe(diceTray);
    resizeObserver.observe(dieButton);
    resizeObserver.observe(visual);
    // Rive can restore full-canvas bounds when a hidden tray reappears,
    // even if the CSS size and buffer dimensions have not changed.
    const bufferObserver = new MutationObserver(() => {
      if (rive.layout !== trayLayout) scheduleSurfaceUpdate();
    });
    const surface = riveContainer.querySelector('canvas');
    if (surface) bufferObserver.observe(surface, { attributeFilter: ['width', 'height'] });
    window.addEventListener('resize', scheduleSurfaceUpdate);
    scheduleSurfaceUpdate();
    return () => {
      window.cancelAnimationFrame(animationFrame);
      resizeObserver.disconnect();
      bufferObserver.disconnect();
      window.removeEventListener('resize', scheduleSurfaceUpdate);
    };
  }, [expandedTray, riveState.container, riveState.rive]);

  useLayoutEffect(() => {
    if (!instance) return;
    if (initializedInstance.current !== instance) {
      if (openingCommand.current?.retryFrame) window.cancelAnimationFrame(openingCommand.current.retryFrame);
      initializedInstance.current = instance;
      commandedFace.current = seededInitialFace;
      applied.current = {};
      pending.current = {};
      previousBeat.current = null;
      lastTriggeredBeat.current = null;
      rollId.current = 0;
      openingCommand.current = null;
      openingTargetLatch.current = null;
      appendRiveFaceDiagnostic({
        kind: 'instance_seeded',
        dieId: die.id,
        instanceId: riveInstanceDiagnosticId(instance),
        presentationId,
        engineResolvedFace: currentEngineFace,
        initialFace: seededInitialFace as Rank,
      });
    }
    const needsInitialBind = boundInstance.current !== instance || boundRive.current !== riveState.rive;
    const newBeat = previousBeat.current !== beatKey;
    if (newBeat) {
      const remainingPending: Record<string, RiveBindingValue> = {};
      for (const [name, value] of Object.entries(pending.current)) {
        const result = writeRiveBinding(instance, name, value);
        diagnosticWrite(result);
        if (result.success) applied.current[name] = value;
        else remainingPending[name] = value;
      }
      pending.current = remainingPending;
      previousBeat.current = beatKey;
      const resolvedFace = event?.type === 'DICE_REROLL_STARTED'
        ? event.rollResults?.find(result => result.dieId === die.id)?.resultFace
        : event?.type === 'DIE_FLIPPED' && event.dieIds?.includes(die.id) ? event.resultFace : undefined;
      if (resolvedFace !== undefined && (!isRoundOpeningRoll(event) || openingThrow?.phase === 'launch')) {
        appendRiveFaceDiagnostic({
          kind: 'face_event',
          dieId: die.id,
          instanceId: riveInstanceDiagnosticId(instance),
          presentationId,
          commandKey: isRoundOpeningRoll(event) ? openingThrow?.key : undefined,
          eventId: event?.id,
          eventType: event?.type,
          engineResolvedFace: resolvedFace,
        });
      }
    }
    // Trigger the authored destruction on the bound packaging before writing the post-break finish.
    const breaking = lastTriggeredBeat.current !== beatKey && cues.includes('triggerFragileCargoBreak');
    if (breaking && !needsInitialBind) triggerRiveCue(instance, 'triggerFragileCargoBreak');
    const delayed = delayedFieldsForEvent(die.id, event);
    if (!needsInitialBind) {
      for (const [name, value] of Object.entries(bindings)) {
        // initialFace is immutable after the detached initialization. During
        // an opener, targetFace and initialRoll form one guarded command.
        if (name === 'initialFace' && Object.hasOwn(applied.current, 'initialFace')) continue;
        if (openingThrow?.phase !== undefined && openingThrow.phase !== 'queued'
          && (name === 'targetFace' || name === 'initialRoll')) continue;
        if (newBeat && delayed.has(name) && Object.hasOwn(applied.current, name) && applied.current[name] !== value) {
          pending.current[name] = value;
          continue;
        }
        if (applied.current[name] === value) continue;
        const result = writeRiveBinding(instance, name, value);
        diagnosticWrite(result, openingThrow?.key,
          openingThrow?.phase !== 'queued' ? openingThrow?.targetFace : undefined);
        if (result.success) applied.current[name] = value;
      }
    }
    if (newBeat && event?.type === 'DICE_REROLL_STARTED' && !isRoundOpeningRoll(event)
      && event.dieIds?.includes(die.id) && !ownRollResult?.intercepted) {
      const targetAccepted = ownRollResult === undefined || applied.current.targetFace === ownRollResult.resultFace;
      if (!needsInitialBind && targetAccepted) {
        const nextRollId = rollId.current + 1;
        const result = writeRiveBinding(instance, 'rollId', nextRollId);
        diagnosticWrite(result, undefined, ownRollResult?.resultFace);
        if (result.success) {
          commandedFace.current = ownRollResult?.resultFace ?? currentEngineFace;
          rollId.current = nextRollId;
          applied.current.rollId = nextRollId;
        }
      }
    }
    // The instance is still detached while every initial binding above is
    // written. Attach and bind only after it contains the complete first-frame
    // state so converters and scripts initialize from the intended values.
    if (needsInitialBind && riveState.rive) {
      applied.current = initializeAndBindRiveDieInstance(riveState.rive, instance, bindings, rollId.current,
        result => diagnosticWrite(result, openingThrow?.key,
          openingThrow?.phase !== 'queued' ? openingThrow?.targetFace : undefined));
      pending.current = {};
      boundInstance.current = instance;
      boundRive.current = riveState.rive;
    }
    if (openingThrow?.phase === 'queued') {
      const stale = openingCommand.current;
      if (stale && (stale.instance !== instance || stale.key !== openingThrow.key)) {
        if (stale.retryFrame) window.cancelAnimationFrame(stale.retryFrame);
        openingCommand.current = null;
      }
    } else if (openingThrow) {
      let command = openingCommand.current;
      if (!command || command.instance !== instance || command.key !== openingThrow.key
        || command.targetFace !== openingThrow.targetFace) {
        if (command?.retryFrame) window.cancelAnimationFrame(command.retryFrame);
        command = {
          instance,
          instanceId: riveInstanceDiagnosticId(instance),
          key: openingThrow.key,
          targetFace: openingThrow.targetFace,
          attempts: 0,
          published: false,
          retryFrame: 0,
        };
        openingCommand.current = command;
      }
      if (!command.published && command.attempts < OPENING_BINDING_RETRY_LIMIT) {
        command.attempts++;
        command.retryFrame = 0;
        const commandForAttempt = command;
        const result = applyOpeningRiveCommand(instance, command.targetFace, applied.current,
          write => diagnosticWrite(write, commandForAttempt.key, commandForAttempt.targetFace as Rank));
        appendRiveFaceDiagnostic({
          kind: 'opening_command',
          dieId: die.id,
          instanceId: command.instanceId,
          presentationId,
          commandKey: command.key,
          eventId: event?.id,
          eventType: event?.type,
          engineResolvedFace: command.targetFace as Rank,
          writeSucceeded: result.targetWrite.success,
          targetAccepted: typeof result.targetWrite.acceptedValue === 'number'
            ? result.targetWrite.acceptedValue as Rank : undefined,
          initialRollPublished: result.published,
          failure: result.targetWrite.failure ?? result.initialRollWrite?.failure,
        });
        if (result.published) {
          command.published = true;
          commandedFace.current = command.targetFace;
          openingTargetLatch.current = { instance, key: command.key, targetFace: command.targetFace };
          registerAcceptedOpeningCommand({
            dieId: die.id,
            instanceId: command.instanceId,
            presentationId,
            commandKey: command.key,
            engineResolvedFace: command.targetFace as Rank,
            targetAccepted: command.targetFace as Rank,
            initialRollPublished: true,
            readTarget: () => {
              if (openingCommand.current !== commandForAttempt || initializedInstance.current !== instance)
                return undefined;
              const value = readRiveBinding(instance, 'targetFace');
              return typeof value === 'number' ? value : undefined;
            },
          });
        } else if (command.attempts < OPENING_BINDING_RETRY_LIMIT) {
          command.retryFrame = window.requestAnimationFrame(() => {
            if (openingCommand.current === commandForAttempt && initializedInstance.current === instance
              && !commandForAttempt.published) setOpeningRetryTick(tick => tick + 1);
          });
        }
      }
    }
    if (!openingThrow && openingTargetLatch.current?.instance === instance
      && (currentEngineFace === openingTargetLatch.current.targetFace
        || (event?.type === 'DICE_REROLL_STARTED' && !isRoundOpeningRoll(event))
        || event?.type === 'DIE_FLIPPED')) {
      openingTargetLatch.current = null;
    }
    if (lastTriggeredBeat.current !== beatKey) {
      for (const cue of cues) {
        if (cue === 'triggerFragileCargoBreak' || (needsInitialBind && cue.includes('Cargo'))) continue;
        triggerRiveCue(instance, cue);
      }
      lastTriggeredBeat.current = beatKey;
    }
    if (event?.type === 'DIE_FLIPPED' && event.dieIds?.includes(die.id) && event.resultFace !== undefined)
      commandedFace.current = event.resultFace;
    if (!event && !openingThrow && initialRoll && !preview && !previewMode && !needsInitialBind &&
        commandedFace.current !== currentEngineFace) {
      // Cancellation/Instant may bypass every roll frame. Seed only the
      // affected surface, without publishing a decorative roll or a timer.
      repair();
      return;
    }
    if (startedRive.current !== riveState.rive && riveState.rive) {
      const result = writeRiveBinding(instance, 'rollId', rollId.current);
      diagnosticWrite(result);
      if (result.success) applied.current.rollId = rollId.current;
      startedRive.current = riveState.rive;
      riveState.rive.play(RIVE_DIE_STATE_MACHINE);
    }
    if (boundInstance.current === instance && boundRive.current === riveState.rive
      && startedRive.current === riveState.rive) setStartedInstance(instance);
    setAppliedSignature(JSON.stringify(applied.current));
  }, [instance, riveState.rive, beatKey, bindingSignature, event, die.id, currentEngineFace, openingThrow?.phase, cues.join('|'), openingRetryTick]);

  useEffect(() => () => {
    if (openingCommand.current?.retryFrame) window.cancelAnimationFrame(openingCommand.current.retryFrame);
  }, []);

  useLayoutEffect(() => {
    if (!instance || startedInstance !== instance) return;
    // Keep the canvas hidden until the first authored frame has advanced with
    // the initialized instance. This also avoids a flash of the export defaults.
    const frame = window.requestAnimationFrame(() => setReadyInstance(instance));
    return () => window.cancelAnimationFrame(frame);
  }, [instance, startedInstance]);

  useEffect(() => {
    if (!openingThrow || !instance || readyInstance !== instance || !traySurfaceReady || !instanceContractReady
      || openingThrow.phase !== 'queued'
      || applied.current.initialFace !== seededInitialFace
      || applied.current.previewMode !== false || applied.current.initialRoll !== false) return;
    const readyKey = `${openingThrow.key}:${riveInstanceDiagnosticId(instance)}`;
    if (reportedOpeningReady.current === readyKey) return;
    reportedOpeningReady.current = readyKey;
    onOpeningThrowReady?.(openingThrow.key, die.id);
  }, [appliedSignature, die.id, instance, instanceContractReady, onOpeningThrowReady, openingThrow, readyInstance,
    seededInitialFace, traySurfaceReady]);

  return <span className="rive-die-visual" role="img" aria-label={label}
    data-testid={`rive-die-${presentationId ?? die.id}`}
    data-rive-presentation-id={presentationId}
    data-rive-surface={surface ?? (expandedTray ? 'tray' : 'contained')}
    data-rive-file-status={status}
    data-rive-instance={instance ? 'ready' : 'loading'}
    data-rive-instance-id={instance ? riveInstanceDiagnosticId(instance) : undefined}
    data-rive-view-model={instance?.viewModelName}
    data-rive-contract={instanceContractReady ? 'ready' : 'missing'}
    data-rive-property-types={JSON.stringify(instanceProperties)}
    data-rive-initialized={readyInstance === instance && instance !== null}
    data-rive-expanded-tray={expandedTray || undefined}
    data-rive-surface-ready={traySurfaceReady || undefined}
    data-rive-values={bindingSignature}
    data-rive-applied-values={appliedSignature}
    data-rive-beat={beatKey}
    data-rive-opening-phase={openingThrow?.phase}
    data-rive-cues={cues.join(',')}>
    <riveState.RiveComponent aria-hidden="true" />
  </span>;
}
