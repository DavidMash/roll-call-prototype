import type { BustSummary } from './types';
import type { LastPlayDanger } from './bosses';
import { Decimal, scoreFromString, type ExactScore } from './scoreMath';

export function recoveryCopy(bust: BustSummary) {
  const lost = Math.max(0, bust.livesBefore - bust.livesAfter);
  if (lost === 0) return { title: 'RETREAT', result: `Hearts kept · ${bust.livesAfter} remaining` };
  return { title: 'BUST', result: `${lost} Heart${lost === 1 ? '' : 's'} lost · ${bust.livesAfter} remaining` };
}

export function displayScreenName(screen: string): string {
  if (screen === 'shop' || screen === 'shop:shop') return 'Camp';
  if (screen.startsWith('shop:')) return 'Camp · ' + screen.slice(5);
  return screen;
}

export const EMPTY_TEXT = {
  none: 'None',
  value: '—',
  flameSlot: 'Empty Flame Slot',
  score: 'No Score',
} as const;

const PLAYER_NUMBER_FORMAT = new Intl.NumberFormat('en-US', {
  maximumFractionDigits: 3,
  useGrouping: true,
});

/** Formats a bounded ordinary number for player-facing copy. */
export const formatPlayerNumber = (value: number) => PLAYER_NUMBER_FORMAT.format(Object.is(value, -0) ? 0 : value);
/** Formats an exact score without any conversion through Number. */
export const formatExactScore = (value: ExactScore | string) => PLAYER_NUMBER_FORMAT.format(
  typeof value === 'bigint' ? value : scoreFromString(value),
);
export function formatExactDecimal(value: string): string {
  const rounded = new Decimal(value).toDecimalPlaces(3, Decimal.ROUND_HALF_UP).toFixed();
  const [integer, fraction] = rounded.split('.');
  const grouped = formatExactScore(integer);
  return fraction ? `${grouped}.${fraction}` : grouped;
}
export const formatPercentage = (chance: number) => `${formatPlayerNumber(chance * 100)}%`;
export const formatScore = formatExactScore;
// Truncate magnitudes so a value just short of a threshold never promotes to it.
const superscripts = '⁰¹²³⁴⁵⁶⁷⁸⁹';
export function compactScore(value: bigint): string {
  const magnitude=value<0n?-value:value;
  if (magnitude<1_000_000n) return formatExactScore(value);
  const digits=magnitude.toString();
  const exponent=digits.length-1;
  const places=exponent>=15?1:exponent%3+1;
  const fraction=digits.slice(places,3).replace(/0+$/, '');
  const suffix=exponent>=15?' × 10'+String(exponent).replace(/\d/g,d=>superscripts[+d])
    : ['M','B','T'][Math.floor(exponent/3)-2];
  return (value<0n?'−':'')+digits.slice(0,places)+(fraction?'.'+fraction:'')+suffix;
}
export function compactProgress(score:bigint,goal:bigint){
  const a=compactScore(score), b=compactScore(goal);
  if(a===b && score!==goal)return score<goal ? compactScore(goal-score)+' short' : compactScore(score-goal)+' over';
  return a+' / '+b;
}
export function formatOpponentStat(value:number|bigint) {
  if(typeof value==='bigint')return compactScore(value);
  return Number.isFinite(value)&&Math.abs(value)>=1e6 ? compactScore(BigInt(Math.trunc(value))) : formatPlayerNumber(value);
}
export const formatScoreProgress = (score: ExactScore, goal: ExactScore) => `${formatScore(score)} / ${formatScore(goal)}`;
export const formatScoreEquation = (pips: number | string, mult: number, xMult: number, total: ExactScore, inferno: ExactScore = 1n) => {
  const factors = [`${typeof pips === "string" ? formatExactDecimal(pips) : formatPlayerNumber(pips)} PIPS`, `${formatPlayerNumber(mult)} MULT`];
  if (xMult !== 1) factors.push(`${formatPlayerNumber(xMult)} XMULT`);
  if (inferno > 1n) factors.push(`${formatExactScore(inferno)} INFERNO`);
  return `${factors.join(' × ')} = ${formatScore(total)}`;
};

export function playActionLabel(danger: LastPlayDanger, guaranteedWin: boolean): 'PLAY' | 'LAST PLAY?' | 'LAST PLAY.' {
  if (guaranteedWin || danger === 'none') return 'PLAY';
  return danger === 'definite' ? 'LAST PLAY.' : 'LAST PLAY?';
}
