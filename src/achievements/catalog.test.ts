import { describe, expect, it } from 'vitest';
import { BADGE_CATALOG, LAUNCH_SCENARIO_IDS, scoreBadgeKeys, visibleBadgeDefinitions } from './catalog';
import { dailyPercentileBadgeKeys, eligibleGameplayBadgeKeys, rankDailyProgress } from '../../server/achievementEvaluator';

describe('launch achievement catalog', () => {
  it('contains 27 unique stable badge definitions', () => {
    expect(BADGE_CATALOG).toHaveLength(27);
    expect(new Set(BADGE_CATALOG.map(badge => badge.key)).size).toBe(27);
    expect(BADGE_CATALOG.every(badge => badge.name && badge.goal && badge.notification)).toBe(true);
  });
  it('uses exact integers through one quintillion and awards skipped thresholds', () => {
    expect(scoreBadgeKeys('999')).toEqual([]);
    expect(scoreBadgeKeys('1000000000000000000')).toEqual([
      'score-1k', 'score-1m', 'score-1b', 'score-1t', 'score-1qa', 'score-1qi',
    ]);
    expect(scoreBadgeKeys('999999999999999999')).not.toContain('score-1qi');
  });
  it('keeps chained and secret goals hidden and shows Scenario Master from zero', () => {
    const initial = visibleBadgeDefinitions(new Set()).map(badge => badge.key);
    expect(initial).toContain('scenario-master');
    expect(initial).toContain('chapter-1');
    expect(initial).not.toContain('chapter-5');
    expect(initial).not.toContain('its-alive');
    expect(visibleBadgeDefinitions(new Set(['its-alive'])).map(badge => badge.key)).toContain('its-alive');
    expect(visibleBadgeDefinitions(new Set(['daily-champion'])).map(badge => badge.key)).toContain('five-time-champion');
  });
  it('pins Scenario Master to the six launch scenarios', () => {
    const progress = { score: '0', highestChapterCleared: 0, highestHandLevel: 0,
      maxSimultaneousBonfires: 0, highestInferno: 0, completedScenarioIds: [...LAUNCH_SCENARIO_IDS, 'future'],
      forgedEffectCount: 0, cursedBossClear: false, dailyWins: 0 };
    expect(eligibleGameplayBadgeKeys(progress)).toContain('scenario-master');
  });
});

describe('official daily ranking', () => {
  it('uses score, round, shared competition ranks, and permits unfinished progress', () => {
    const ranked = rankDailyProgress([
      { userId: 'a', score: '100', furthestRound: 4, acceptedAt: 1 },
      { userId: 'b', score: '100', furthestRound: 4, acceptedAt: 2 },
      { userId: 'c', score: '100', furthestRound: 3, acceptedAt: 3 },
      { userId: 'd', score: '99', furthestRound: 99, acceptedAt: 4 },
    ]);
    expect(ranked.map(item => [item.userId, item.rank])).toEqual([['a', 1], ['b', 1], ['c', 3], ['d', 4]]);
  });
  it('applies minimum boards and includes percentile boundary ties', () => {
    const ranked = rankDailyProgress(Array.from({ length: 20 }, (_, index) => ({
      userId: String(index), score: String(100 - Math.floor(index / 2)), furthestRound: 5, acceptedAt: index,
    })));
    expect(dailyPercentileBadgeKeys(ranked[1], ranked)).toEqual([
      'daily-top-50', 'daily-top-25', 'daily-top-10', 'daily-top-5',
    ]);
    expect(dailyPercentileBadgeKeys(ranked[2], ranked)).not.toContain('daily-top-5');
    const small = rankDailyProgress([{ userId: 'a', score: '1', furthestRound: 1, acceptedAt: 1 }]);
    expect(dailyPercentileBadgeKeys(small[0], small)).toEqual([]);
  });
});
