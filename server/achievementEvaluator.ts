import { BADGE_CATALOG, LAUNCH_SCENARIO_IDS, visibleBadgeDefinitions } from '../src/achievements/catalog.ts';

export interface AchievementProgress {
  score: string;
  highestChapterCleared: number;
  highestHandLevel: number;
  maxSimultaneousBonfires: number;
  highestInferno: number;
  completedScenarioIds: readonly string[];
  forgedEffectCount: number;
  cursedBossClear: boolean;
  dailyWins: number;
}

export const EMPTY_ACHIEVEMENT_PROGRESS: AchievementProgress = {
  score: '0', highestChapterCleared: 0, highestHandLevel: 0, maxSimultaneousBonfires: 0,
  highestInferno: 0, completedScenarioIds: [], forgedEffectCount: 0, cursedBossClear: false, dailyWins: 0,
};

export function eligibleGameplayBadgeKeys(progress: AchievementProgress): string[] {
  const launchCompleted = new Set(progress.completedScenarioIds.filter(id =>
    (LAUNCH_SCENARIO_IDS as readonly string[]).includes(id))).size;
  const values: Record<string, bigint> = {
    score: /^\d+$/.test(progress.score) ? BigInt(progress.score) : 0n,
    chapter: BigInt(progress.highestChapterCleared), hand: BigInt(progress.highestHandLevel),
    bonfires: BigInt(progress.maxSimultaneousBonfires), inferno: BigInt(progress.highestInferno),
    scenarios: BigInt(launchCompleted), forgedEffects: BigInt(progress.forgedEffectCount),
    cursedBossClear: progress.cursedBossClear ? 1n : 0n, dailyWins: BigInt(progress.dailyWins),
    dailyPercentile: 0n,
  };
  return BADGE_CATALOG.filter(badge => badge.metric !== 'dailyPercentile' && values[badge.metric] >= badge.target)
    .map(badge => badge.key);
}

export function achievementRows(progress: AchievementProgress, earnedAt: ReadonlyMap<string, number>) {
  const earned = new Set(earnedAt.keys());
  const launchCompleted = new Set(progress.completedScenarioIds.filter(id =>
    (LAUNCH_SCENARIO_IDS as readonly string[]).includes(id))).size;
  const current: Record<string, string> = {
    score: progress.score, chapter: String(progress.highestChapterCleared), hand: String(progress.highestHandLevel),
    bonfires: String(progress.maxSimultaneousBonfires), inferno: String(progress.highestInferno),
    scenarios: String(launchCompleted), forgedEffects: String(progress.forgedEffectCount),
    cursedBossClear: progress.cursedBossClear ? '1' : '0', dailyWins: String(progress.dailyWins),
    dailyPercentile: '0',
  };
  return visibleBadgeDefinitions(earned).map(badge => ({ ...badge, target: badge.target.toString(), progress: current[badge.metric],
    earnedAt: earnedAt.get(badge.key) ?? null }));
}

export interface RankedProgress { userId: string; score: string; furthestRound: number; acceptedAt: number }
export interface RankedFinish extends RankedProgress { rank: number }
export function rankDailyProgress(entries: readonly RankedProgress[]): RankedFinish[] {
  const compareScore = (left: string, right: string) => left.length === right.length
    ? left.localeCompare(right) : left.length - right.length;
  const sorted = [...entries].sort((left, right) => compareScore(right.score, left.score)
    || right.furthestRound - left.furthestRound || left.acceptedAt - right.acceptedAt
    || left.userId.localeCompare(right.userId));
  let rank = 0;
  return sorted.map((entry, index) => {
    const prior = sorted[index - 1];
    if (!prior || prior.score !== entry.score || prior.furthestRound !== entry.furthestRound) rank = index + 1;
    return { ...entry, rank };
  });
}

export function dailyPercentileBadgeKeys(finish: RankedFinish, standings: readonly RankedFinish[]): string[] {
  return BADGE_CATALOG.filter(badge => badge.metric === 'dailyPercentile'
    && standings.length >= (badge.minimumBoardSize ?? Infinity)).filter(badge => {
      const boundaryPosition = Math.floor(standings.length * Number(badge.target) / 100);
      if (boundaryPosition < 1) return false;
      const boundary = standings[boundaryPosition - 1];
      return finish.rank <= boundary.rank;
    }).map(badge => badge.key);
}
