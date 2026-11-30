import { createContext, useContext, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import {
  Alignment, Fit, Layout, useRive, useRiveFile, useViewModel, useViewModelInstance,
  type RiveFile, type ViewModelInstance,
} from '@rive-app/react-canvas';
import diceRiveUrl from './assets/roll_call_dice.riv?url';
import { activeFace } from './game/dice';
import { resolveDieFinish, type DieFinishColor } from './game/dieFinish';
import { effectOf, effectRuntime, invocationCapacity } from './game/specialDice';
import type {
  CollectibleDie, DieRoundRuntime, GameEvent, SpecialDieType,
} from './game/types';

export const RIVE_DIE_ARTBOARD = 'Die';
export const RIVE_DIE_STATE_MACHINE = 'State Machine 1';
export const RIVE_DIE_VIEW_MODEL = 'DieVM';

const RIVE_NUMBER_PROPERTIES = [
  'initialFace', 'targetFace', 'rollId', 'size',
  'gradientColorCount', 'gradientMode', 'foilStrength',
  'basicLevel', 'bonusLevel', 'workoutLevel', 'workoutBonusAmount', 'vintageLevel',
  'goldenUsesRemaining', 'weightedLevel', 'clockworkUsesRemaining', 'hitchhikerUsesRemaining',
  'magneticUsesRemaining', 'jackpotLevel', 'chameleonUsesRemaining', 'chameleonTargetPips', 'flywheelUsesRemaining',
  'teamPlayerLevel', 'loneWolfLevel', 'curtainCallLevel', 'tankLevel', 'tankBonusAmount',
  'mirrorUsesRemaining', 'missingLinkUsesRemaining', 'jumpingBeanUsesRemaining', 'furnaceLevel',
  'furnaceFuel', 'sustainableUsesRemaining', 'doubleTimeUsesRemaining', 'magicUsesRemaining',
  'conjoinedUsesRemaining',
] as const;

const RIVE_COLOR_PROPERTIES = [
  'dieColor', 'pipColor', 'gradientColor2', 'gradientColor3', 'gradientColor4',
] as const;

const RIVE_BOOLEAN_PROPERTIES = [
  'selected', 'cursedActive', 'infectedActive', 'snakeEyesActive', 'lockedActive', 'fetchActive',
  'hotPotatoActive', 'mirrorActive', 'missingLinkActive', 'conjoinedActive', 'magneticActive',
] as const;

const RIVE_TRIGGER_PROPERTIES = [
  'triggerScoreAnimation', 'triggerBonus', 'triggerWorkout', 'triggerVintage', 'triggerGolden',
  'triggerWeighted', 'triggerClockwork', 'triggerHitchhiker', 'triggerMagnetic',
  'triggerMagneticSubject', 'triggerJackpot', 'triggerChameleon', 'triggerFlyWheel',
  'triggerTeamPlayer', 'triggerLoneWolf', 'triggerCurtainCall', 'triggerTank',
  'triggerMissingLink', 'triggerDoubleTime', 'triggerJumpingBean', 'triggerFurnace',
  'triggerSustainable', 'triggerMagic', 'triggerConjoined', 'triggerLightningStrike',
  'triggerThirdRail', 'triggerFetch',
] as const;

type RivePropertyType = 'number' | 'boolean' | 'trigger' | 'color';
type RiveBindingValue = number | boolean | DieFinishColor;

export const RIVE_DIE_EXPECTED_CONTRACT: Readonly<Record<string, RivePropertyType>> = {
  ...Object.fromEntries(RIVE_NUMBER_PROPERTIES.map(name => [name, 'number' as const])),
  ...Object.fromEntries(RIVE_COLOR_PROPERTIES.map(name => [name, 'color' as const])),
  ...Object.fromEntries(RIVE_BOOLEAN_PROPERTIES.map(name => [name, 'boolean' as const])),
  ...Object.fromEntries(RIVE_TRIGGER_PROPERTIES.map(name => [name, 'trigger' as const])),
};

export function inspectRiveDiceContract(riveFile: RiveFile) {
  const viewModel = riveFile.viewModelByName(RIVE_DIE_VIEW_MODEL);
  const properties = Object.fromEntries((viewModel?.properties ?? []).map(property => [property.name, property.type]));
  const missing = Object.keys(RIVE_DIE_EXPECTED_CONTRACT).filter(name => properties[name] === undefined);
  const mismatched = Object.entries(RIVE_DIE_EXPECTED_CONTRACT).flatMap(([name, expected]) =>
    properties[name] !== undefined && properties[name] !== expected
      ? [{ name, expected, actual: properties[name] }] : []);
  const unused = Object.keys(properties).filter(name => RIVE_DIE_EXPECTED_CONTRACT[name] === undefined);
  return { viewModelName: viewModel?.name ?? null, properties, missing, mismatched, unused };
}

export type RiveActivePose = 'magnetic' | 'missingLink' | 'conjoined' | 'mirror';

interface RiveDiceContextValue {
  riveFile: RiveFile | null;
  status: 'idle' | 'loading' | 'failed' | 'success';
  activePoses: Record<number, RiveActivePose[]>;
  expandedTray: boolean;
}

const RiveDiceContext = createContext<RiveDiceContextValue | null>(null);

export function useSharedRiveDiceFile() {
  return useRiveFile({ src: diceRiveUrl });
}

export function RiveDiceProvider({ riveFile, status, activePoses = {}, expandedTray = false, children }: {
  riveFile: RiveFile | null;
  status: RiveDiceContextValue['status'];
  activePoses?: Record<number, RiveActivePose[]>;
  expandedTray?: boolean;
  children: ReactNode;
}) {
  const value = useMemo(() => ({ riveFile, status, activePoses, expandedTray }),
    [riveFile, status, activePoses, expandedTray]);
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

export function riveDieBindings({ die, runtime, selected, locked, fetchActive, hotPotatoActive, poses, preview }: {
  die: CollectibleDie;
  runtime?: DieRoundRuntime;
  selected: boolean;
  locked: boolean;
  fetchActive: boolean;
  hotPotatoActive: boolean;
  poses: readonly RiveActivePose[];
  preview: boolean;
}): Record<string, RiveBindingValue> {
  const pose = new Set(poses);
  const finish = resolveDieFinish(die);
  const workout = effectRuntime(runtime, effectOf(die, 'workout'));
  const tank = effectRuntime(runtime, effectOf(die, 'tank'));
  const furnace = effectRuntime(runtime, effectOf(die, 'furnace'));
  const mutation = activeFace(die).bossMutation;
  return {
    initialFace: activeFace(die).rank,
    targetFace: activeFace(die).rank,
    size: 100,
    dieColor: finish.dieColor,
    pipColor: finish.pipColor,
    gradientColor2: finish.gradientColor2,
    gradientColor3: finish.gradientColor3,
    gradientColor4: finish.gradientColor4,
    gradientColorCount: finish.gradientColorCount,
    gradientMode: finish.gradientMode,
    foilStrength: finish.foilStrength,
    selected,
    cursedActive: false,
    infectedActive: mutation?.kind === 'infected',
    snakeEyesActive: mutation?.kind === 'snakeEyes',
    lockedActive: locked,
    fetchActive,
    hotPotatoActive,
    mirrorActive: (preview && !!effectOf(die, 'mirror')) || pose.has('mirror'),
    missingLinkActive: (preview && !!effectOf(die, 'missingLink')) || pose.has('missingLink'),
    conjoinedActive: (preview && !!effectOf(die, 'conjoined')) || pose.has('conjoined'),
    magneticActive: (preview && !!effectOf(die, 'magnetic')) || pose.has('magnetic'),
    basicLevel: effectLevel(die, 'basic'),
    bonusLevel: effectLevel(die, 'bonus'),
    workoutLevel: effectLevel(die, 'workout'),
    workoutBonusAmount: workout?.temporaryPips ?? 0,
    vintageLevel: effectLevel(die, 'vintage'),
    goldenUsesRemaining: remainingUses(die, runtime, 'golden'),
    weightedLevel: effectLevel(die, 'weighted'),
    clockworkUsesRemaining: remainingUses(die, runtime, 'clockwork'),
    hitchhikerUsesRemaining: remainingUses(die, runtime, 'hitchhiker'),
    magneticUsesRemaining: remainingUses(die, runtime, 'magnetic'),
    jackpotLevel: effectLevel(die, 'jackpot'),
    chameleonUsesRemaining: remainingUses(die, runtime, 'chameleon'),
    chameleonTargetPips: 0,
    flywheelUsesRemaining: remainingUses(die, runtime, 'flywheel'),
    teamPlayerLevel: effectLevel(die, 'teamPlayer'),
    loneWolfLevel: effectLevel(die, 'loneWolf'),
    curtainCallLevel: effectLevel(die, 'freePlay'),
    tankLevel: effectLevel(die, 'tank'),
    tankBonusAmount: tank?.temporaryPips ?? 0,
    mirrorUsesRemaining: remainingUses(die, runtime, 'mirror'),
    missingLinkUsesRemaining: remainingUses(die, runtime, 'missingLink'),
    jumpingBeanUsesRemaining: remainingUses(die, runtime, 'jumpingBean'),
    furnaceLevel: effectLevel(die, 'furnace'),
    furnaceFuel: furnace?.furnacePips ?? 0,
    sustainableUsesRemaining: remainingUses(die, runtime, 'sustainable'),
    doubleTimeUsesRemaining: remainingUses(die, runtime, 'doubleTime'),
    magicUsesRemaining: remainingUses(die, runtime, 'magic'),
    conjoinedUsesRemaining: remainingUses(die, runtime, 'conjoined'),
  };
}

function cuesForEvent(dieId: number, event: GameEvent | null | undefined): string[] {
  if (!event) return [];
  const cues = new Set<string>();
  if (event.type === 'DICE_REROLL_STARTED') {
    const own = event.rollResults?.find(result => result.dieId === dieId);
    const anchored = event.rollResults?.some(result => result.attracted && result.controllerDieId === dieId);
    if (anchored) cues.add('triggerMagnetic');
    if (own?.attracted) cues.add('triggerMagneticSubject');
    if (own?.controller === 'magicDie') cues.add('triggerMagic');
    if (own?.controller === 'clockworkDie') cues.add('triggerClockwork');
    if (own?.weighted) cues.add('triggerWeighted');
  }
  if (event.type === 'SPECIAL_DIE_EFFECT' && event.dieIds?.includes(dieId) && event.dieType && event.dieType !== 'normal') {
    // These roll controllers cue on the simultaneous roll beat from resolved controller provenance.
    if (!['magnetic', 'magic', 'clockwork', 'weighted', 'tank', 'chameleon'].includes(event.dieType)) {
      const trigger = EFFECT_TRIGGER[event.dieType];
      if (trigger) cues.add(trigger);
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

function setBinding(instance: ViewModelInstance, name: string, value: RiveBindingValue): boolean {
  if (typeof value === 'boolean') {
    const property = instance.boolean(name);
    if (!property) return false;
    property.value = value;
    return true;
  }
  if (typeof value === 'object') {
    const property = instance.color(name);
    if (!property) return false;
    property.rgba(value.red, value.green, value.blue, value.alpha);
    return true;
  }
  const property = instance.number(name);
  if (!property) return false;
  property.value = value;
  return true;
}

interface RiveDieVisualProps {
  die: CollectibleDie;
  runtime?: DieRoundRuntime;
  event?: GameEvent | null;
  selected?: boolean;
  locked?: boolean;
  fetchActive?: boolean;
  hotPotatoActive?: boolean;
  poses?: readonly RiveActivePose[];
  preview?: boolean;
  label: string;
}

export function RiveDieVisual(props: RiveDieVisualProps) {
  const shared = useRiveDiceContext();
  if (!shared?.riveFile || shared.status !== 'success') return <span className="rive-die-visual" role="img" aria-label={props.label}
    data-testid={`rive-die-${props.die.id}`} data-rive-file-status={shared?.status ?? 'idle'} data-rive-instance="loading" />;
  return <LoadedRiveDieVisual {...props} riveFile={shared.riveFile} status={shared.status}
    expandedTray={shared.expandedTray && !props.preview} />;
}

function LoadedRiveDieVisual({ die, runtime, event = null, selected = false, locked = false, fetchActive = false,
  hotPotatoActive = false, poses = [], preview = false, label, riveFile, status, expandedTray }: RiveDieVisualProps & {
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
    autoplay: true,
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
  const instance = useViewModelInstance(viewModel, { useNew: true, rive: riveState.rive });
  const bindings = useMemo(() => {
    const values = riveDieBindings({ die, runtime, selected, locked, fetchActive, hotPotatoActive, poses, preview });
    const rollResult = event?.type === 'DICE_REROLL_STARTED'
      ? event.rollResults?.find(result => result.dieId === die.id) : undefined;
    if (rollResult) values.targetFace = rollResult.resultFace;
    if (event?.type === 'DIE_FLIPPED' && event.dieIds?.includes(die.id) && event.resultFace !== undefined) {
      values.chameleonTargetPips = event.resultFace;
    }
    return values;
  }, [die, runtime, event, selected, locked, fetchActive, hotPotatoActive, poses, preview]);
  const bindingSignature = JSON.stringify(bindings);
  const cues = cuesForEvent(die.id, event);
  const beatKey = event ? `${event.id}:${event.type}` : 'idle';
  const applied = useRef<Record<string, RiveBindingValue>>({});
  const pending = useRef<Record<string, RiveBindingValue>>({});
  const previousBeat = useRef<string | null>(null);
  const lastTriggeredBeat = useRef<string | null>(null);
  const rollId = useRef(0);
  const [appliedSignature, setAppliedSignature] = useState('{}');
  const [readyInstance, setReadyInstance] = useState<ViewModelInstance | null>(null);
  const [traySurfaceReady, setTraySurfaceReady] = useState(!expandedTray);
  const initializedInstance = useRef<ViewModelInstance | null>(null);
  const instanceProperties = Object.fromEntries((instance?.properties ?? []).map(property => [property.name, property.type]));
  const instanceContractReady = !!instance && Object.entries(RIVE_DIE_EXPECTED_CONTRACT)
    .every(([name, type]) => instanceProperties[name] === type);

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
      const artboardRenderSize = Math.min(184, Math.max(88, dieBounds.width * 2));
      visual.dataset.riveArtboardSize = artboardRenderSize.toFixed(2);
      const dieCenterX = dieBounds.left + dieBounds.width / 2 - trayBounds.left;
      const dpr = window.devicePixelRatio || 1;
      // Resize first: the runtime's resize operation deliberately resets layout
      // bounds to the complete drawing buffer. The smaller frame below is then
      // applied in backing-buffer pixels to preserve the former artboard scale.
      rive.resizeDrawingSurfaceToCanvas(dpr);
      const frameSize = artboardRenderSize * dpr;
      const frameCenterX = dieCenterX * dpr;
      const frameCenterY = surfaceHeight / 2 * dpr;
      rive.layout = new Layout({
        fit: Fit.Contain,
        alignment: Alignment.Center,
        minX: frameCenterX - frameSize / 2,
        minY: frameCenterY - frameSize / 2,
        maxX: frameCenterX + frameSize / 2,
        maxY: frameCenterY + frameSize / 2,
      });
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
    window.addEventListener('resize', scheduleSurfaceUpdate);
    scheduleSurfaceUpdate();
    return () => {
      window.cancelAnimationFrame(animationFrame);
      resizeObserver.disconnect();
      window.removeEventListener('resize', scheduleSurfaceUpdate);
    };
  }, [expandedTray, riveState.container, riveState.rive]);

  useLayoutEffect(() => {
    if (!instance) return;
    if (initializedInstance.current !== instance) {
      initializedInstance.current = instance;
      applied.current = {};
      pending.current = {};
      previousBeat.current = null;
      lastTriggeredBeat.current = null;
      rollId.current = 0;
    }
    const newBeat = previousBeat.current !== beatKey;
    if (newBeat) {
      for (const [name, value] of Object.entries(pending.current)) {
        setBinding(instance, name, value);
        applied.current[name] = value;
      }
      pending.current = {};
      previousBeat.current = beatKey;
    }
    const delayed = delayedFieldsForEvent(die.id, event);
    for (const [name, value] of Object.entries(bindings)) {
      if (newBeat && delayed.has(name) && Object.hasOwn(applied.current, name) && applied.current[name] !== value) {
        pending.current[name] = value;
        continue;
      }
      if (applied.current[name] === value) continue;
      setBinding(instance, name, value);
      applied.current[name] = value;
    }
    if (newBeat && event?.type === 'DICE_REROLL_STARTED' && event.dieIds?.includes(die.id)) {
      rollId.current++;
      setBinding(instance, 'rollId', rollId.current);
      applied.current.rollId = rollId.current;
    }
    if (lastTriggeredBeat.current !== beatKey) {
      for (const cue of cues) instance.trigger(cue)?.trigger();
      lastTriggeredBeat.current = beatKey;
    }
    if (readyInstance !== instance) {
      setBinding(instance, 'rollId', rollId.current);
      applied.current.rollId = rollId.current;
      setReadyInstance(instance);
    }
    setAppliedSignature(JSON.stringify(applied.current));
  }, [instance, readyInstance, beatKey, bindingSignature, event, die.id, cues.join('|')]);

  return <span className="rive-die-visual" role="img" aria-label={label}
    data-testid={`rive-die-${die.id}`}
    data-rive-file-status={status}
    data-rive-instance={instance ? 'ready' : 'loading'}
    data-rive-view-model={instance?.viewModelName}
    data-rive-contract={instanceContractReady ? 'ready' : 'missing'}
    data-rive-property-types={JSON.stringify(instanceProperties)}
    data-rive-initialized={readyInstance === instance && instance !== null}
    data-rive-expanded-tray={expandedTray || undefined}
    data-rive-surface-ready={traySurfaceReady || undefined}
    data-rive-values={bindingSignature}
    data-rive-applied-values={appliedSignature}
    data-rive-beat={beatKey}
    data-rive-cues={cues.join(',')}>
    <riveState.RiveComponent aria-hidden="true" />
  </span>;
}
