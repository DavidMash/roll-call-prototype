import { randomUUID } from 'node:crypto';
import type Database from 'better-sqlite3';
import { BADGE_CATALOG, LAUNCH_SCENARIO_IDS } from '../src/achievements/catalog.ts';
import { achievementRows, eligibleGameplayBadgeKeys, EMPTY_ACHIEVEMENT_PROGRESS } from './achievementEvaluator.ts';
import { DISPLAY_NAME_MODERATION_VERSION, normalizeDisplayName } from './displayNameModeration.ts';
import { isGoogleProfileImageUrl, PLAYER_AVATAR_THEME_KEYS, type OwnerPlayerProfile,
  type PlayerAchievementFacts, type PlayerAvatarSource, type PlayerAvatarThemeKey,
  type PlayerProfileStore, type PublicPlayerProfile } from './playerProfileStore.ts';
import { gameplayAchievementEvidence } from './gameplayAchievementEvidence.ts';
import type { PortableRunSnapshot } from '../src/game/runRepository.ts';

interface ProfileRow { user_id: string; public_id: string; display_name: string;
  avatar_source: PlayerAvatarSource; avatar_theme_key: PlayerAvatarThemeKey; display_name_source: string;
  updated_at: number }
interface UserRow { name: string; image: string | null; updatedAt: number }
interface FactRow { highest_chapter_cleared: number; highest_hand_level: number;
  max_simultaneous_bonfires: number; highest_inferno: number; completed_scenarios: string;
  forged_effect_count: number; cursed_boss_clear: number }

export class SqlitePlayerProfileStore implements PlayerProfileStore {
  constructor(private readonly database: Database.Database) {}
  async ensure(userId: string, now: number): Promise<PublicPlayerProfile> {
    let row = this.row(userId);
    const identity = this.identity(userId);
    if (!row) {
      const id = randomUUID().replace(/-/g, '').slice(0, 12).toUpperCase();
      let hash = 0; for (const character of id) hash = (hash * 31 + character.charCodeAt(0)) >>> 0;
      const generated = `Player ${id.slice(0, 6)}`;
      let displayName = generated; let nameSource = 'generated';
      try { if (identity?.name) { displayName = normalizeDisplayName(identity.name); nameSource = 'google'; } }
      catch { /* Provider names still have to pass public-name moderation. */ }
      this.database.prepare(`insert into player_profile
        (user_id, public_id, display_name, avatar_key, avatar_source, avatar_theme_key,
          display_name_source, moderation_version, created_at, updated_at)
        values (?, ?, ?, ?, 'google', ?, ?, ?, ?, ?) on conflict(user_id) do nothing`).run(userId, id, displayName,
          `die-${hash % 6 + 1}`, `die-${hash % 6 + 1}`, nameSource, DISPLAY_NAME_MODERATION_VERSION, now, now);
      row = this.row(userId);
    }
    if (!row) throw new Error('Unable to create player profile.');
    if (row.display_name_source === 'generated' && identity?.name) try {
      const displayName = normalizeDisplayName(identity.name);
      this.database.prepare(`update player_profile set display_name = ?, display_name_source = 'google',
        moderation_version = ?, updated_at = ? where user_id = ? and display_name_source = 'generated'`)
        .run(displayName, DISPLAY_NAME_MODERATION_VERSION, now, userId);
      row = this.row(userId)!;
    } catch { /* Keep the safe generated name. */ }
    this.database.prepare(`insert into player_achievement_facts (user_id, updated_at)
      values (?, ?) on conflict(user_id) do nothing`).run(userId, now);
    return this.public(row);
  }
  async publicById(playerId: string): Promise<PublicPlayerProfile | null> {
    const row = this.database.prepare(`select user_id, public_id, display_name, avatar_source,
      avatar_theme_key, display_name_source, updated_at
      from player_profile where public_id = ?`).get(playerId) as ProfileRow | undefined;
    return row ? this.public(row) : null;
  }
  async owner(userId: string, now: number): Promise<OwnerPlayerProfile> {
    await this.ensure(userId, now);
    await this.backfillRecoverable(userId, now);
    const row = this.row(userId)!;
    const facts = this.database.prepare('select * from player_achievement_facts where user_id = ?')
      .get(userId) as FactRow;
    const earnedRows = this.database.prepare(`select badge_key, earned_at, case when source_kind='gameplay' then source_id end as origin from earned_badge
      where user_id = ? order by earned_at, badge_key`).all(userId) as Array<{ badge_key: string; earned_at: number; origin:string|null }>;
    const earned = new Map(earnedRows.map(item => [item.badge_key, item.earned_at]));
    const record = this.database.prepare('select highest_score from player_record where user_id = ?')
      .get(userId) as { highest_score: string | null } | undefined;
    const scenarios = this.scenarios(facts.completed_scenarios);
    const progress = { ...EMPTY_ACHIEVEMENT_PROGRESS, score: record?.highest_score ?? '0',
      highestChapterCleared: facts.highest_chapter_cleared, highestHandLevel: facts.highest_hand_level,
      maxSimultaneousBonfires: facts.max_simultaneous_bonfires, highestInferno: facts.highest_inferno,
      completedScenarioIds: scenarios, forgedEffectCount: facts.forged_effect_count,
      cursedBossClear: Boolean(facts.cursed_boss_clear) };
    const notifications = this.database.prepare(`select badge_key, created_at from badge_notification
      where user_id = ? and seen_at is null order by created_at, badge_key`).all(userId) as
      Array<{ badge_key: string; created_at: number }>;
    const identity = this.identity(userId);
    return { ...this.public(row), achievements: achievementRows(progress, earned).map(b => {
      const origin = earnedRows.find(r=>r.badge_key===b.key)?.origin;
      return origin ? {...b,origin} : b;
    }),
      avatarOptions: { googleAvailable: isGoogleProfileImageUrl(identity?.image),
        googlePreviewUrl: isGoogleProfileImageUrl(identity?.image)
          ? `/api/players/me/google-avatar?v=${identity?.updatedAt ?? row.updated_at}` : null },
      pendingNotifications: notifications.map(item => ({ badgeKey: item.badge_key, createdAt: item.created_at })) };
  }
  async updateDisplayName(userId: string, displayName: string, now: number): Promise<OwnerPlayerProfile> {
    const value = normalizeDisplayName(displayName);
    await this.ensure(userId, now);
    this.database.prepare(`update player_profile set display_name = ?, display_name_source = 'custom',
      moderation_version = ?, updated_at = ? where user_id = ?`)
      .run(value, DISPLAY_NAME_MODERATION_VERSION, now, userId);
    return this.owner(userId, now);
  }
  async updateAvatar(userId: string, source: PlayerAvatarSource, themeKey: PlayerAvatarThemeKey | undefined,
    now: number): Promise<OwnerPlayerProfile> {
    await this.ensure(userId, now);
    if (source === 'google' && !isGoogleProfileImageUrl(this.identity(userId)?.image))
      throw new Error('google_avatar_unavailable');
    if (source === 'themed' && (!themeKey || !PLAYER_AVATAR_THEME_KEYS.includes(themeKey)))
      throw new Error('invalid_avatar');
    this.database.prepare(`update player_profile set avatar_source = ?, avatar_theme_key = coalesce(?, avatar_theme_key),
      updated_at = ? where user_id = ?`).run(source, themeKey ?? null, now, userId);
    return this.owner(userId, now);
  }
  async googleImageForPlayer(playerId: string): Promise<string | null> {
    const row = this.database.prepare(`select u.image from player_profile p join "user" u on u.id = p.user_id
      where p.public_id = ? and p.avatar_source = 'google'`).get(playerId) as { image: string | null } | undefined;
    return isGoogleProfileImageUrl(row?.image) ? row.image : null;
  }
  async googleImageForOwner(userId: string): Promise<string | null> {
    const image = this.identity(userId)?.image;
    return isGoogleProfileImageUrl(image) ? image : null;
  }
  async markNotificationSeen(userId: string, badgeKey: string, now: number): Promise<void> {
    this.database.prepare(`update badge_notification set seen_at = coalesce(seen_at, ?)
      where user_id = ? and badge_key = ?`).run(now, userId, badgeKey);
  }
  async recordProgress(userId: string, input: { score?: string; facts?: Partial<PlayerAchievementFacts>;
    sourceFor?: (key:string)=>string|null; scenarioIds?: readonly string[]; forgedEffectCount?: number; cursedBossClear?: boolean }, now: number,
    notify = true): Promise<string[]> {
    await this.ensure(userId, now);
    const old = this.database.prepare('select * from player_achievement_facts where user_id = ?').get(userId) as FactRow;
    const scenarios = [...new Set([...this.scenarios(old.completed_scenarios), ...(input.scenarioIds ?? [])])]
      .filter(id => (LAUNCH_SCENARIO_IDS as readonly string[]).includes(id));
    const facts = {
      chapter: Math.max(old.highest_chapter_cleared, input.facts?.highestChapterCleared ?? 0),
      hand: Math.max(old.highest_hand_level, input.facts?.highestHandLevel ?? 0),
      bonfires: Math.max(old.max_simultaneous_bonfires, input.facts?.maxSimultaneousBonfires ?? 0),
      inferno: Math.max(old.highest_inferno, input.facts?.highestInferno ?? 0),
      forged: Math.max(old.forged_effect_count, input.forgedEffectCount ?? 0),
      cursed: old.cursed_boss_clear || input.cursedBossClear ? 1 : 0,
    };
    this.database.prepare(`update player_achievement_facts set highest_chapter_cleared = ?, highest_hand_level = ?,
      max_simultaneous_bonfires = ?, highest_inferno = ?, completed_scenarios = ?, forged_effect_count = ?,
      cursed_boss_clear = ?, updated_at = ? where user_id = ?`).run(facts.chapter, facts.hand, facts.bonfires,
        facts.inferno, JSON.stringify(scenarios), facts.forged, facts.cursed, now, userId);
    const record = this.database.prepare('select highest_score from player_record where user_id = ?')
      .get(userId) as { highest_score: string | null } | undefined;
    const eligible = eligibleGameplayBadgeKeys({ ...EMPTY_ACHIEVEMENT_PROGRESS,
      score: input.score ?? record?.highest_score ?? '0', highestChapterCleared: facts.chapter,
      highestHandLevel: facts.hand, maxSimultaneousBonfires: facts.bonfires, highestInferno: facts.inferno,
      completedScenarioIds: scenarios, forgedEffectCount: facts.forged, cursedBossClear: Boolean(facts.cursed) });
    const existing = new Set((this.database.prepare('select badge_key from earned_badge where user_id = ?')
      .all(userId) as Array<{ badge_key: string }>).map(item => item.badge_key));
    const added = eligible.filter(key => !existing.has(key));
    const transaction = this.database.transaction(() => { for (const key of added) {
      this.database.prepare(`insert into earned_badge (user_id, badge_key, earned_at, source_kind, source_id)
        values (?, ?, ?, 'gameplay', ?) on conflict(user_id, badge_key) do nothing`).run(userId, key, now, input.sourceFor?.(key)??null);
      if (notify) this.database.prepare(`insert into badge_notification (user_id, badge_key, created_at)
        values (?, ?, ?) on conflict(user_id, badge_key) do nothing`).run(userId, key, now);
    } });
    transaction();
    return added;
  }
  private row(userId: string) { return this.database.prepare(`select user_id, public_id, display_name, avatar_source,
    avatar_theme_key, display_name_source, updated_at
    from player_profile where user_id = ?`).get(userId) as ProfileRow | undefined; }
  private identity(userId: string) { return this.database.prepare(`select name, image, updatedAt from "user" where id = ?`)
    .get(userId) as UserRow | undefined; }
  private scenarios(value: string): string[] { try { const result = JSON.parse(value) as unknown;
    return Array.isArray(result) ? result.filter((item): item is string => typeof item === 'string') : [];
  } catch { return []; } }
  private async backfillRecoverable(userId: string, now: number): Promise<void> {
    const state = this.database.prepare('select status from achievement_backfill_state where user_id = ?')
      .get(userId) as { status: string } | undefined;
    if (state?.status === 'complete') return;
    this.database.prepare(`insert into achievement_backfill_state (user_id, status, attempts, updated_at)
      values (?, 'pending', 1, ?) on conflict(user_id) do update set status = 'pending',
      attempts = attempts + 1, updated_at = excluded.updated_at`).run(userId, now);
    try {
      const run = this.database.prepare(`select max(furthest_round_cleared) furthest from run_summary
        where user_id = ? and run_mode in ('normal','daily')`).get(userId) as { furthest: number | null };
      const scenarios = this.database.prepare('select scenario_id from scenario_completion where user_id = ?')
        .all(userId) as Array<{ scenario_id: string }>;
      const record = this.database.prepare('select highest_score from player_record where user_id = ?')
        .get(userId) as { highest_score: string | null } | undefined;
      const archives = this.database.prepare(`select a.snapshot_json from run_summary r
        join local_run_archive a on a.run_id = r.run_id
        where r.user_id = ? and r.run_mode in ('normal','daily') order by r.last_activity`)
        .all(userId) as Array<{ snapshot_json: string }>;
      const retained = { highestChapterCleared: Math.floor((run?.furthest ?? 0) / 6), highestHandLevel: 0,
        maxSimultaneousBonfires: 0, highestInferno: 0, forgedEffectCount: 0, cursedBossClear: false };
      for (const archive of archives) try {
        const evidence = gameplayAchievementEvidence(JSON.parse(archive.snapshot_json) as PortableRunSnapshot);
        retained.highestChapterCleared = Math.max(retained.highestChapterCleared,
          evidence.facts.highestChapterCleared ?? 0);
        retained.highestHandLevel = Math.max(retained.highestHandLevel, evidence.facts.highestHandLevel ?? 0);
        retained.maxSimultaneousBonfires = Math.max(retained.maxSimultaneousBonfires,
          evidence.facts.maxSimultaneousBonfires ?? 0);
        retained.highestInferno = Math.max(retained.highestInferno, evidence.facts.highestInferno ?? 0);
        retained.forgedEffectCount = Math.max(retained.forgedEffectCount, evidence.forgedEffectCount);
        retained.cursedBossClear ||= evidence.cursedBossClear;
      } catch { /* Invalid retained data cannot prove an achievement. */ }
      await this.recordProgress(userId, { ...(record?.highest_score ? { score: record.highest_score } : {}),
        facts: { highestChapterCleared: retained.highestChapterCleared,
          highestHandLevel: retained.highestHandLevel,
          maxSimultaneousBonfires: retained.maxSimultaneousBonfires, highestInferno: retained.highestInferno },
        forgedEffectCount: retained.forgedEffectCount, cursedBossClear: retained.cursedBossClear,
        scenarioIds: scenarios.map(item => item.scenario_id) }, now, false);
      this.database.prepare(`update achievement_backfill_state set status = 'complete', last_error = null,
        updated_at = ? where user_id = ?`).run(now, userId);
    } catch (error) {
      this.database.prepare(`update achievement_backfill_state set status = 'error', last_error = ?,
        updated_at = ? where user_id = ?`).run(error instanceof Error ? error.message.slice(0, 500) : 'unknown',
          now, userId);
      throw error;
    }
  }
  private public(row: ProfileRow): PublicPlayerProfile {
    const earned = this.database.prepare('select badge_key from earned_badge where user_id = ? order by earned_at, badge_key')
      .all(row.user_id) as Array<{ badge_key: string }>;
    const identity = this.identity(row.user_id);
    const imageAvailable = row.avatar_source === 'google' && isGoogleProfileImageUrl(identity?.image);
    return { playerId: row.public_id, displayName: row.display_name,
      avatar: { source: row.avatar_source, themeKey: row.avatar_theme_key,
        imageUrl: imageAvailable ? `/api/players/${encodeURIComponent(row.public_id)}/avatar?v=${identity?.updatedAt ?? row.updated_at}` : null },
      earnedBadgeKeys: earned.map(item => item.badge_key).filter(key => BADGE_CATALOG.some(badge => badge.key === key)) };
  }
}
