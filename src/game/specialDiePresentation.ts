import type { RulesRevision } from './rulesRevision';
import { activeFace, lowestAvailableRank } from './dice';
import { dieEffectDescription, fusionEffectSummary } from './diceEconomy';
import { dieSellBreakdown } from './forge';
import { SPECIAL_DICE, effectOf, effectRuntime, invocationCapacity } from './specialDice';
import type { CollectibleDie, DieEffectInstance, DieEffectRoundRuntime, DieRoundRuntime, SpecialDieType } from './types';
import { CONFIG } from './config';
import {
  DIE_FINISH_PRIORITY, dieFinishCssBackground, enrichFinishColor, resolveDieFinish,
} from './dieFinish';

export const NORMAL_DIE_COLOR = '#adb5bd';
const NORMAL_DIE_PRESENTATION = {
  accent: NORMAL_DIE_COLOR,
  tint: 'rgba(173, 181, 189, .035)',
  background: '#F8EDD5',
  pipColor: '#000000',
  foilStrength: 0,
  gradientMode: 0,
  activeEffectColor: false,
} as const;

export const saturationFactor = (level: number): number => Math.min(1, .8 + .03 * (Math.max(1, level) - 1));

function adjustedColor(hex: string, level: number): string {
  const raw = hex.replace('#', '');
  const r = parseInt(raw.slice(0, 2), 16) / 255;
  const g = parseInt(raw.slice(2, 4), 16) / 255;
  const b = parseInt(raw.slice(4, 6), 16) / 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  let h = 0;
  const l = (max + min) / 2;
  const delta = max - min;
  let s = delta === 0 ? 0 : delta / (1 - Math.abs(2 * l - 1));
  if (delta) {
    if (max === r) h = 60 * (((g - b) / delta) % 6);
    else if (max === g) h = 60 * ((b - r) / delta + 2);
    else h = 60 * ((r - g) / delta + 4);
  }
  if (h < 0) h += 360;
  s *= saturationFactor(level);
  return `hsl(${h.toFixed(1)} ${Math.round(s * 100)}% ${Math.round(l * 100)}%)`;
}

export const effectColor = (effect: DieEffectInstance): string => {
  const definition = DIE_FINISH_PRIORITY.find(candidate => candidate.type === effect.type);
  return definition ? enrichFinishColor(definition.hex, effect.level).hex
    : adjustedColor(SPECIAL_DICE[effect.type].color, effect.level);
};

const clampUnit = (value: number): number => Math.max(0, Math.min(1, value));

export function effectColorAvailability(effect: DieEffectInstance, dieRuntime?: DieRoundRuntime): number {
  if (!dieRuntime) return 1;
  const runtime = effectRuntime(dieRuntime, effect);
  if (!runtime) return 1;
  if (effect.type === 'clockwork') {
    const capacity = 3 * effect.level;
    return clampUnit((capacity - runtime.clockworkRolls) / capacity);
  }
  const capacity = invocationCapacity(effect);
  return capacity > 0 ? clampUnit(runtime.invocationsRemaining / capacity) : 1;
}

export function availableEffectColor(effect: DieEffectInstance, dieRuntime?: DieRoundRuntime): string {
  const availability = effectColorAvailability(effect, dieRuntime);
  if (availability <= 0) return NORMAL_DIE_COLOR;
  const color = effectColor(effect);
  if (availability >= 1) return color;
  return `color-mix(in srgb, ${color} ${Number((availability * 100).toFixed(4))}%, ${NORMAL_DIE_COLOR})`;
}

export interface DieVisualPresentation {
  accent: string;
  tint: string;
  background: string;
  pipColor: string;
  foilStrength: number;
  gradientMode: number;
  activeEffectColor: boolean;
}

export function dieVisualPresentation(die: Pick<CollectibleDie, 'effects'>,
  _dieRuntime?: DieRoundRuntime): DieVisualPresentation {
  if (!die.effects.length) return NORMAL_DIE_PRESENTATION;
  const finish = resolveDieFinish(die);
  return {
    accent: finish.dieColor.hex,
    tint: `color-mix(in srgb, ${finish.dieColor.hex} 18%, transparent)`,
    background: dieFinishCssBackground(finish),
    pipColor: finish.pipColor.hex,
    foilStrength: finish.foilStrength,
    gradientMode: finish.gradientMode,
    activeEffectColor: true,
  };
}

export interface DieStatusRow { label: string; value: string }
export interface EffectDetails {
  description: string;
  status: DieStatusRow[];
}

const usesRemaining = (effect: DieEffectInstance, runtime: DieEffectRoundRuntime | undefined): string =>
  `${runtime?.invocationsRemaining ?? invocationCapacity(effect)} / ${invocationCapacity(effect)}`;

export function effectDetails(die: CollectibleDie, effect: DieEffectInstance,
  dieRuntime: DieRoundRuntime | undefined, revision: RulesRevision = 2): EffectDetails {
  const level = effect.level;
  const runtime = effectRuntime(dieRuntime, effect);
  const status: DieStatusRow[] = [];
  switch (effect.type) {
    case 'basic': status.push({ label: 'Raw face Pips', value: `×${level}` }); break;
    case 'bonus': status.push({ label: 'Current bonus', value: `+${CONFIG.bonusPips * level} Pips` }); break;
    case 'workout': status.push({ label: 'Current bonus this Round', value: `+${runtime?.temporaryPips ?? 0} Pips` },
      { label: 'Gains per Score', value: `+${CONFIG.workoutPipsPerScore * level} Pips` }); break;
    case 'blackMarket': status.push({ label: 'Appreciation', value: `${die.blackMarketAppreciation ?? 0} Gold · current cap ${100 * level} Gold` },
      { label: 'Current die value', value: `${dieSellBreakdown(die, revision).total} Gold` }); break;
    case 'vintage': {
      const sale = dieSellBreakdown(die, revision);
      status.push({ label: 'Current die value', value: `${sale.total} Gold` },
        { label: 'Appreciation', value: `+${effect.persistent.vintageAppreciation + (die.copiedVintageAppreciation ?? 0)} Gold` },
        { label: 'Greedy-funded value', value: `+${effect.persistent.greedyVintageInvestment + (die.copiedVintageInvestment ?? 0)} Gold` }); break;
    }
    case 'golden': status.push({ label: 'Gold earned this Round', value: `${runtime?.goldenGoldEarned ?? 0} / ${3 * level}` }); break;
    case 'hitchhiker': case 'mirror': case 'missingLink': case 'chameleon':
    case 'flywheel': case 'conjoined': case 'sustainable':
      status.push({ label: 'Uses Remaining', value: usesRemaining(effect, runtime) }); break;
    case 'jumpingBean': status.push({ label: 'Automatic lowest rank', value: String(lowestAvailableRank(die)) },
      { label: 'Uses Remaining', value: String(runtime?.invocationsRemaining ?? invocationCapacity(effect)) }); break;
    case 'clockwork': {
      const capacity = 3 * level, used = runtime?.clockworkRolls ?? 0;
      status.push({ label: 'Controlled Rolls remaining', value: `${Math.max(0, capacity - used)} / ${capacity}` });
      if (used < capacity) {
        const current = activeFace(die).rank;
        const curseDefinedPool = !!effectOf(die, 'pandora') || !!effectOf(die, 'diminished');
        const next = curseDefinedPool ? die.faces[die.value >= die.faces.length ? 0 : die.value].rank
          : current === 6 ? 1 : current + 1;
        status.push({ label: 'Next face', value: String(next) });
      }
      break;
    }
    case 'magnetic': status.push({ label: 'Matching Face', value: String(activeFace(die).rank) },
      { label: 'Uses Remaining', value: usesRemaining(effect, runtime) }); break;
    case 'jackpot': status.push({ label: 'Clear or battle lead reward', value: `+${3 * level} Gold` }); break;
    case 'teamPlayer': status.push({ label: 'Other played dice', value: `×${level + 1} Pips` }); break;
    case 'loneWolf': status.push({ label: 'Scores when played alone', value: `×${level + 1}` }); break;
    case 'tank': status.push({ label: 'Deployment', value: runtime?.tankDeployed ? 'Deployed' : 'Undeployed' },
      { label: 'Scoring bonus', value: `+${CONFIG.tankScoringPips * level} Pips` },
      { label: 'Current face', value: String(activeFace(die).rank) }); break;
    case 'freePlay': status.push({ label: 'Manual Reroll Free Play', value: `×${level} die Pips` }); break;
    case 'doubleTime': status.push({ label: revision >= 2 ? 'Scores per occurrence' : 'Additional Score chance', value: fusionEffectSummary('doubleTime', level, level, revision).before }); break;
    case 'magic': status.push({ label: 'Uses Remaining', value: usesRemaining(effect, runtime) },
      { label: 'Activation', value: 'Manual Reroll' }); break;
    case 'furnace': {
      const goldFed = runtime?.furnaceGoldFed ?? 0;
      status.push({ label: 'Gold fed this Round', value: `${goldFed} / ${CONFIG.furnaceMaxGoldPerRound}` },
        { label: 'Furnace reserve', value: `+${runtime?.furnacePips ?? 0} Pips` });
      break;
    }
    case 'liveCargo': status.push({ label: 'Automatic rolls remaining', value: String(runtime?.invocationsRemaining ?? 3 * level) }); break;
    case 'heavyCargo': status.push({ label: 'Restraints remaining', value: String(runtime?.invocationsRemaining ?? level) }); break;
    case 'fragileCargo': status.push({ label: 'Left Hand break chance', value: `${Math.min(100, 5 * level)}%` }); break;
    case 'jealous': status.push({ label: 'Scores per participation', value: `×${level + 1}` }); break;
    case 'brittle': status.push({ label: 'Availability', value: runtime?.brittleBroken ? 'Broken' : 'Ready' },
      { label: 'Bonus Pips multiplier', value: `×${level + 1}` }); break;
    case 'greedy': status.push({ label: 'Gold consumed per Hand', value: `Up to ${level}` }); break;
    case 'hollow': status.push({ label: 'Natural Pips', value: '0' },
      { label: 'Forge divisor', value: level < 53 ? `÷${2 ** level}` : `÷2^${level}` }); break;
  }
  return { description: dieEffectDescription(effect.type, level, revision), status };
}

export const effectDefinition = (type: SpecialDieType) => SPECIAL_DICE[type];
