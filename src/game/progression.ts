import { TREASURIES, treasuryForChapter, type TreasuryId } from './treasuries';
import { BOSSES, bossTypeForRound, isBigBossRound, isBossRound, isMiniBossRound } from './bosses';
import { formatPlayerNumber } from './copy';
import { chapterEncounterRounds, chapterNumberForRound, chapterRoundForRound, firstRoundOfChapter } from './chapters';
import { getEncounterGoalBreakdown, NORMAL_STARTING_TARGET, type BossForRound } from './goals';
import type { BossType, ChapterPlan, RunNode } from './types';
import type { ExactScore } from './scoreMath';

export const encounterNode = (round: number, boss?: BossType | null, treasury?: TreasuryId): RunNode => boss || isBossRound(round)
  ? { id: `boss:${round}`, type: treasury ? 'treasury_round' : isMiniBossRound(round) ? 'mini_boss_round' : 'boss_round', round, boss: boss ?? undefined, ...(treasury && { treasury }) }
  : { id: `round:${round}`, type: 'normal_round', round };
export const shopNodeBefore = (round: number): RunNode => ({ id: `shop:before-round:${round}`, type: 'shop', round });
export const postBossShopNodeAfter = (round: number): RunNode => ({ id: `shop:after-round:${round}`, type: 'shop', round });
export const flameNodeAfter = (round: number): RunNode => ({ id: `flame:after-round:${round}`, type: 'flame_selection', round });
export const specialOfferNodeAfter = (round: number): RunNode => ({ id: `special:after-round:${round}`, type: 'special_offer', round });
export const postBossRewardForRound = (round: number, revision = 1): 'flame' | 'specialOffer' | 'shop' =>
  !isMiniBossRound(round) ? 'flame' : revision >= 13 ? 'shop' : 'specialOffer';

export const timeTravelDestinationRound = (completedMiniBossRound: number): number =>
  Math.max(1, completedMiniBossRound - 2);

export function routeThrough(seed: string, throughRound: number, revision = 1): RunNode[] {
  const route: RunNode[] = [];
  for (let round = 1; round <= throughRound; round++) {
    const boss = bossTypeForRound(seed, round, revision);
    const treasury = revision >= 13 && isMiniBossRound(round) ? treasuryForChapter(seed, chapterNumberForRound(round),revision) : undefined;
    route.push(encounterNode(round, boss, treasury));
    const reward = boss && postBossRewardForRound(round, revision);
    if (reward === 'flame') route.push(flameNodeAfter(round));
    if (reward === 'specialOffer') route.push(specialOfferNodeAfter(round));
    route.push(isBigBossRound(round) ? postBossShopNodeAfter(round) : shopNodeBefore(round + 1));
  }
  return route;
}

export function chapterRoute(seed: string, chapterNumber: number, plan?: ChapterPlan): RunNode[] {
  const firstRound = firstRoundOfChapter(chapterNumber);
  const { miniBossRound, bossRound } = chapterEncounterRounds(chapterNumber);
  const miniBoss = plan?.miniBoss ?? bossTypeForRound(seed, miniBossRound);
  const boss = plan?.boss ?? bossTypeForRound(seed, bossRound);
  return [
    encounterNode(firstRound),
    shopNodeBefore(firstRound + 1),
    encounterNode(firstRound + 1),
    shopNodeBefore(miniBossRound),
    encounterNode(miniBossRound, miniBoss, plan?.treasury),
    shopNodeBefore(firstRound + 3),
    encounterNode(firstRound + 3),
    shopNodeBefore(firstRound + 4),
    encounterNode(firstRound + 4),
    shopNodeBefore(bossRound),
    encounterNode(bossRound, boss),
    postBossShopNodeAfter(bossRound),
  ];
}

/** Retained name for callers; the map now receives the whole current Chapter. */
export function routeWindow(seed: string, destinationId: string, _radius = 2, plan?: ChapterPlan): RunNode[] {
  const roundMatch = Number(destinationId.match(/\d+/)?.[0] ?? 1);
  return chapterRoute(seed, chapterNumberForRound(roundMatch), plan);
}

export function nodeLabel(node: RunNode): string {
  if (node.type === 'normal_round') return `R${formatPlayerNumber(chapterRoundForRound(node.round))}`;
  if (node.type === 'treasury_round') return 'TREASURY';
  if (node.type === 'mini_boss_round') return 'MINI-BOSS';
  if (node.type === 'boss_round') return 'BOSS';
  if (node.type === 'flame_selection') return 'FLAME';
  if (node.type === 'special_offer') return 'SPECIAL OFFER';
  return 'CAMP';
}

export function encounterTarget(node: RunNode, bossForRound?: BossForRound,
  startingTarget: ExactScore = NORMAL_STARTING_TARGET, bossSilenced = false, revision = 1): ExactScore | null {
  if (node.type !== 'normal_round' && node.type !== 'treasury_round' && node.type !== 'mini_boss_round' && node.type !== 'boss_round') return null;
  return getEncounterGoalBreakdown(node.round, node.boss ?? null, bossSilenced, bossForRound,
    startingTarget, revision).finalGoal;
}

export const nodeDescription = (node: RunNode) => node.treasury ? TREASURIES[node.treasury].name : node.boss ? BOSSES[node.boss].name : nodeLabel(node);
