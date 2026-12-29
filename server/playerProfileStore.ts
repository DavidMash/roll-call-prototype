import type { BadgeDefinition } from '../src/achievements/catalog.ts';

export const PLAYER_AVATAR_THEME_KEYS = ['die-1', 'die-2', 'die-3', 'die-4', 'die-5', 'die-6',
  'flame', 'hand', 'forge', 'hexer', 'bonfire', 'inferno'] as const;
export type PlayerAvatarThemeKey = typeof PLAYER_AVATAR_THEME_KEYS[number];
export type PlayerAvatarSource = 'google' | 'themed';
export interface PlayerAvatar {
  source: PlayerAvatarSource;
  themeKey: PlayerAvatarThemeKey;
  imageUrl: string | null;
}
export function isGoogleProfileImageUrl(value: unknown): value is string {
  if (typeof value !== 'string' || !value) return false;
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && !url.username && !url.password
      && (url.hostname === 'googleusercontent.com' || url.hostname.endsWith('.googleusercontent.com'));
  } catch { return false; }
}
export interface PublicPlayerProfile {
  playerId: string;
  displayName: string;
  avatar: PlayerAvatar;
  earnedBadgeKeys: string[];
}
export interface AchievementRow extends Omit<BadgeDefinition, 'target'> {
  target: string;
  progress: string;
  earnedAt: number | null;
  origin?: string;
}
export interface BadgeNotification { badgeKey: string; createdAt: number }
export interface OwnerPlayerProfile extends PublicPlayerProfile {
  achievements: AchievementRow[];
  pendingNotifications: BadgeNotification[];
  avatarOptions: { googleAvailable: boolean; googlePreviewUrl: string | null };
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
  updateAvatar(userId: string, source: PlayerAvatarSource, themeKey: PlayerAvatarThemeKey | undefined,
    now: number): Promise<OwnerPlayerProfile>;
  googleImageForPlayer(playerId: string): Promise<string | null>;
  googleImageForOwner(userId: string): Promise<string | null>;
  markNotificationSeen(userId: string, badgeKey: string, now: number): Promise<void>;
  recordProgress?(userId: string, input: { score?: string; facts?: Partial<PlayerAchievementFacts>;
    sourceFor?: (key:string)=>string|null; scenarioIds?: readonly string[]; forgedEffectCount?: number; cursedBossClear?: boolean },
    now: number, notify?: boolean): Promise<string[]>;
}
