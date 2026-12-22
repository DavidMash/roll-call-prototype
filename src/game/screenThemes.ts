import { TREASURIES, treasuryAt } from './treasuries';
import { trialAt } from './kingdoms';
import type { Board, BossType } from './types';

export type ScreenThemeId = 'round' | 'shop' | 'flame' | 'specialOffer' | BossType;
export interface ScreenTheme {
  id: ScreenThemeId;
  label: string;
  icon: string;
  accent: string;
  accentStrong: string;
  accentSoft: string;
  backgroundGlow: string;
  border: string;
  progress: string;
  nodeColor: string;
}

const theme = (id: ScreenThemeId, label: string, icon: string, accent: string, secondary: string): ScreenTheme => ({
  id, label, icon, accent, accentStrong: secondary,
  accentSoft: `color-mix(in srgb, ${accent} 16%, transparent)`,
  backgroundGlow: `color-mix(in srgb, ${accent} 13%, transparent)`,
  border: `color-mix(in srgb, ${accent} 36%, transparent)`,
  progress: accent,
  nodeColor: accent,
});

export const SCREEN_THEMES: Record<ScreenThemeId, ScreenTheme> = {
  round: theme('round', 'NORMAL ROUND', '◈', '#3B82F6', '#60A5FA'),
  shop: theme('shop', 'CAMP', '●', '#F59E0B', '#FBBF24'),
  flame: theme('flame', 'FLAME SELECTION', '🔥', '#EF4444', '#F97316'),
  specialOffer: theme('specialOffer', 'SPECIAL OFFER', '◆', '#2ED68F', '#5EEBAD'),
  archive: theme('archive', TREASURIES.archive.name, '◇', TREASURIES.archive.primary, TREASURIES.archive.secondary),
  foundry: theme('foundry', TREASURIES.foundry.name, '◇', TREASURIES.foundry.primary, TREASURIES.foundry.secondary),
  juggler: theme('juggler', 'THE JUGGLER', '◌', '#2ED68F', '#86EFAC'),
  capitalReturn: theme('capitalReturn', 'CAPITAL RETURN', '¢', '#D97706', '#FBBF24'),
  neglected: theme('neglected', 'THE NEGLECTED', '−', '#64748B', '#CBD5E1'),
  tightrope: theme('tightrope', 'THE TIGHTROPE', '─', '#EAB308', '#FEF08A'),
  crawler: theme('crawler', 'THE CRAWLER', '⌁', '#65A30D', '#BEF264'),
  magician: theme('magician', 'THE MAGICIAN', '✦', '#7C3AED', '#C4B5FD'),
  mugger: theme('mugger', 'THE MUGGER', '◇', '#BE123C', '#FDA4AF'),
  caller: theme('caller', 'THE CALLER', '◉', '#A855F7', '#D946EF'),
  warden: theme('warden', 'THE WARDEN', '🔒', '#06B6D4', '#14B8A6'),
  marathon: theme('marathon', 'THE MARATHON', '↻', '#F97316', '#FDBA74'),
  quickdraw: theme('quickdraw', 'QUICKDRAW', '✦', '#EAB308', '#FDE047'),
  pendulum: theme('pendulum', 'THE PENDULUM', '↔', '#38BDF8', '#F0ABFC'),
  fly: theme('fly', 'THE FLY', '●', '#92400E', '#D97706'),
  snakeEyes: theme('snakeEyes', 'SNAKE EYES', '⚁', '#16A34A', '#4ADE80'),
  infected: theme('infected', 'THE INFECTED', '✣', '#DC2626', '#FB7185'),
};

export function screenThemeId(board: Pick<Board, 'phase' | 'boss' | 'roundSummary' | 'shop'>): ScreenThemeId {
  if (board.phase === 'shop') {
    const intro = board.shop?.encounterIntro;
    return intro && !intro.acknowledged ? intro.boss : 'shop';
  }
  if (board.phase === 'flameSelection') return 'flame';
  if (board.phase === 'specialOffer') return 'specialOffer';
  if (board.phase === 'roundSummary' && board.roundSummary?.bossType) return board.roundSummary.bossType;
  if (board.phase === 'round' && board.boss) return board.boss.type;
  return 'round';
}
export function screenTheme(board: Pick<Board, 'phase' | 'boss' | 'roundSummary' | 'shop'> & Partial<Pick<Board, 'round' | 'chapterPlans' | 'rulesRevision'>>) {
  const id = screenThemeId(board);
  const base = SCREEN_THEMES[id];
  const intro = board.phase === 'shop' && board.shop?.encounterIntro;
  const round = intro && !intro.acknowledged ? intro.round : board.round;
  const kingdom = board.chapterPlans && round && trialAt({ chapterPlans: board.chapterPlans, rulesRevision:board.rulesRevision }, round);
  const tid = board.chapterPlans && round ? treasuryAt({ chapterPlans: board.chapterPlans }, round) : undefined;
  if (tid && TREASURIES[tid].mechanic === id) {
    const t = TREASURIES[tid]; return theme(id, t.name, base.icon, t.primary, t.secondary);
  }
  return kingdom && kingdom.mechanic === id ? theme(id, kingdom.trialName, base.icon, kingdom.primary, kingdom.secondary) : base;
}
