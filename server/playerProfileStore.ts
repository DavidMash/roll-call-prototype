import type { BadgeDefinition } from '../src/achievements/catalog.ts';

export type AvatarKey = `die-${1 | 2 | 3 | 4 | 5 | 6}`;
export interface PublicPlayerProfile {
  playerId: string;
  displayName: string;
  avatarKey: AvatarKey;
  earnedBadgeKeys: string[];
}
export interface AchievementRow extends Omit<BadgeDefinition, 'target'> {
  target: string;
  progress: string;
  earnedAt: number | null;
}
export interface BadgeNotification { badgeKey: string; createdAt: number }
export interface OwnerPlayerProfile extends PublicPlayerProfile {
  achievements: AchievementRow[];
  pendingNotifications: BadgeNotification[];
}
export interface PlayerAchievementFacts {
  highestChapterCleared: number;
  highestHandLevel: number;
  maxSimultaneousBonfires: number;
  highestInferno: number;
}
export interface PlayerProfileStore {
  initializeCompetitiveStart?(now: number): Promise<string>;
  ensure(userId: string, now: number): Promise<PublicPlayerProfile>;
  publicById(playerId: string): Promise<PublicPlayerProfile | null>;
  owner(userId: string, now: number): Promise<OwnerPlayerProfile>;
  updateDisplayName(userId: string, displayName: string, now: number): Promise<OwnerPlayerProfile>;
  markNotificationSeen(userId: string, badgeKey: string, now: number): Promise<void>;
  recordProgress?(userId: string, input: { score?: string; facts?: Partial<PlayerAchievementFacts>;
    scenarioIds?: readonly string[]; forgedEffectCount?: number; cursedBossClear?: boolean },
    now: number, notify?: boolean): Promise<string[]>;
}
