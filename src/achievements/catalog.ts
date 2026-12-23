export const LAUNCH_SCENARIO_IDS = [
  'scared-straight', 'short-circuit', 'popcorn', 'money-bags', 'extra-die', 'house-rules',
] as const;

export type BadgeIcon = 'trophy' | 'medal' | 'shield' | 'target' | 'barbell' | 'campfire'
  | 'flame' | 'puzzle' | 'bolt' | 'gift';
export type BadgeAccent = 'gold' | 'orange' | 'red' | 'violet' | 'blue' | 'cyan' | 'green' | 'teal';
export type AchievementMetric = 'dailyWins' | 'dailyPercentile' | 'chapter' | 'score' | 'hand'
  | 'bonfires' | 'inferno' | 'scenarios' | 'forgedEffects' | 'cursedBossClear';

export interface BadgeDefinition {
  key: string;
  name: string;
  goal: string;
  notification: string;
  icon: BadgeIcon;
  accent: BadgeAccent;
  metric: AchievementMetric;
  target: bigint;
  milestone?: string;
  revealAfter?: string;
  secret?: boolean;
  minimumBoardSize?: number;
}

const championGoal = 'Be #1 on the daily run leaderboard when the day ends.';
const percentile = (percent: number, minimumBoardSize: number, accent: BadgeAccent): BadgeDefinition => ({
  key: `daily-top-${percent}`, name: `Daily Top ${percent}%`,
  goal: `Finish a Daily Run in the top ${percent}%.`,
  notification: `You finished a Daily Run in the top ${percent}%.`, icon: 'medal', accent,
  metric: 'dailyPercentile', target: BigInt(percent), milestone: `${percent}%`, minimumBoardSize,
});
const chapter = (value: number, revealAfter?: string): BadgeDefinition => ({
  key: `chapter-${value}`, name: `Chapter ${value}`, goal: `Clear Chapter ${value} in Free Play or a Daily Run.`,
  notification: `You cleared Chapter ${value}.`, icon: 'shield', accent: value < 5 ? 'green' : value < 15 ? 'cyan' : value < 30 ? 'blue' : 'violet',
  metric: 'chapter', target: BigInt(value), milestone: String(value), revealAfter,
});
const score = (key: string, name: string, goalAmount: string, target: bigint, revealAfter?: string): BadgeDefinition => ({
  key, name, goal: `Score ${goalAmount} in a single Free Play run or Daily Run.`, notification: `You scored ${goalAmount} in one run.`,
  icon: 'target', accent: target < 1_000_000n ? 'green' : target < 1_000_000_000n ? 'cyan' : target < 1_000_000_000_000n ? 'blue' : target < 1_000_000_000_000_000n ? 'violet' : target < 1_000_000_000_000_000_000n ? 'orange' : 'red',
  metric: 'score', target, milestone: name.slice(6), revealAfter,
});
const hand = (key: string, name: string, value: number, revealAfter?: string): BadgeDefinition => ({
  key, name, goal: `Get a Hand to level ${value}.`, notification: `You got a Hand to level ${value}.`,
  icon: 'barbell', accent: value === 25 ? 'green' : value === 50 ? 'blue' : 'violet', metric: 'hand',
  target: BigInt(value), milestone: String(value), revealAfter,
});
const inferno = (value: number, numeral: string, revealAfter?: string): BadgeDefinition => ({
  key: `inferno-${value}`, name: `Inferno ${numeral}`, goal: `Reach Inferno ${value} in one run.`,
  notification: `You reached Inferno ${value}.`, icon: 'flame', accent: value === 1 ? 'orange' : value === 5 ? 'red' : 'violet',
  metric: 'inferno', target: BigInt(value), milestone: numeral, revealAfter,
});

export const BADGE_CATALOG = [
  { key: 'daily-champion', name: 'Daily Champion', goal: championGoal,
    notification: 'You finished #1 on the daily run leaderboard.', icon: 'trophy', accent: 'gold',
    metric: 'dailyWins', target: 1n },
  { key: 'five-time-champion', name: 'Five-Time Champion', goal: `${championGoal.slice(0, -1)} five times.`,
    notification: 'You finished #1 on the daily run leaderboard five times.', icon: 'trophy', accent: 'orange',
    metric: 'dailyWins', target: 5n, milestone: '5', revealAfter: 'daily-champion' },
  { key: 'twenty-time-champion', name: 'Twenty-Time Champion', goal: `${championGoal.slice(0, -1)} twenty times.`,
    notification: 'You finished #1 on the daily run leaderboard twenty times.', icon: 'trophy', accent: 'red',
    metric: 'dailyWins', target: 20n, milestone: '20', revealAfter: 'five-time-champion' },
  percentile(50, 2, 'green'), percentile(25, 4, 'cyan'), percentile(10, 10, 'blue'), percentile(5, 20, 'violet'),
  chapter(1), chapter(5, 'chapter-1'), chapter(15, 'chapter-5'), chapter(30, 'chapter-15'),
  score('score-1k', 'Score 1K', '1,000', 10n ** 3n),
  score('score-1m', 'Score 1M', '1 million', 10n ** 6n, 'score-1k'),
  score('score-1b', 'Score 1B', '1 billion', 10n ** 9n, 'score-1m'),
  score('score-1t', 'Score 1T', '1 trillion', 10n ** 12n, 'score-1b'),
  score('score-1qa', 'Score 1Qa', '1 quadrillion', 10n ** 15n, 'score-1t'),
  score('score-1qi', 'Score 1Qi', '1 quintillion', 10n ** 18n, 'score-1qa'),
  hand('hand-25', 'Hand in Training', 25), hand('hand-50', 'Hand Specialist', 50, 'hand-25'),
  hand('hand-100', 'Hand Master', 100, 'hand-50'),
  { key: 'five-bonfires', name: 'Five Bonfires', goal: 'Have 5 Bonfires at once.',
    notification: 'You had 5 Bonfires at once.', icon: 'campfire', accent: 'orange', metric: 'bonfires', target: 5n, milestone: '5' },
  inferno(1, 'I'), inferno(5, 'V', 'inferno-1'), inferno(10, 'X', 'inferno-5'),
  { key: 'scenario-master', name: 'Scenario Master', goal: 'Complete every scenario in the launch collection.',
    notification: 'You completed every scenario in the launch collection.', icon: 'puzzle', accent: 'gold',
    metric: 'scenarios', target: 6n, milestone: '6' },
  { key: 'its-alive', name: "It’s Alive!", goal: 'Forge a Die with 6 different effects.',
    notification: 'You forged a die with 6 different effects.', icon: 'bolt', accent: 'green',
    metric: 'forgedEffects', target: 6n, secret: true },
  { key: 'gift-from-the-hexer', name: 'Gift From the Hexer', goal: 'Conquer a Kingdom with a Cursed Die in your Roster.',
    notification: 'You conquered a Kingdom with a Cursed Die in your Roster.', icon: 'gift', accent: 'green',
    metric: 'cursedBossClear', target: 1n, secret: true },
] as const satisfies readonly BadgeDefinition[];

export type BadgeKey = typeof BADGE_CATALOG[number]['key'];
export const BADGES_BY_KEY = new Map<string, BadgeDefinition>(BADGE_CATALOG.map(badge => [badge.key, badge]));

export function visibleBadgeDefinitions(earned: ReadonlySet<string>): BadgeDefinition[] {
  return (BADGE_CATALOG as readonly BadgeDefinition[]).filter(badge => earned.has(badge.key)
    || (!badge.secret && (!badge.revealAfter || earned.has(badge.revealAfter))));
}

export function scoreBadgeKeys(highestScore: string): BadgeKey[] {
  if (!/^(0|[1-9]\d*)$/.test(highestScore)) return [];
  const scoreValue = BigInt(highestScore);
  return BADGE_CATALOG.filter(badge => badge.metric === 'score' && scoreValue >= badge.target)
    .map(badge => badge.key);
}
