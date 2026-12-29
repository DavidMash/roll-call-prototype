import { BADGE_CATALOG, LAUNCH_SCENARIO_IDS } from '../src/achievements/catalog.ts';
import { achievementRows, eligibleGameplayBadgeKeys, EMPTY_ACHIEVEMENT_PROGRESS,
  type AchievementProgress } from '../server/achievementEvaluator.ts';
import { DISPLAY_NAME_MODERATION_VERSION, normalizeDisplayName } from '../server/displayNameModeration.ts';
import { isGoogleProfileImageUrl, PLAYER_AVATAR_THEME_KEYS, type OwnerPlayerProfile,
  type PlayerAchievementFacts, type PlayerAvatarSource, type PlayerAvatarThemeKey,
  type PlayerProfileStore, type PublicPlayerProfile } from '../server/playerProfileStore.ts';
import type { D1Database } from './cloudflareTypes.ts';
import { dailyChallengeAt } from '../server/dailyRunVerifier.ts';
import type { R2Bucket } from './cloudflareTypes.ts';
import type { PortableRunSnapshot } from '../src/game/runRepository.ts';
import { gameplayAchievementEvidence } from '../server/gameplayAchievementEvidence.ts';

interface ProfileRow { user_id: string; public_id: string; display_name: string;
  avatar_source: PlayerAvatarSource; avatar_theme_key: PlayerAvatarThemeKey; display_name_source: string;
  updated_at: number }
interface UserRow { name: string; image: string | null; updatedAt: number }
interface FactRow { highest_chapter_cleared: number; highest_hand_level: number;
  max_simultaneous_bonfires: number; highest_inferno: number; completed_scenarios: string;
  forged_effect_count: number; cursed_boss_clear: number }

function publicId(): string { return crypto.randomUUID().replace(/-/g, '').slice(0, 12).toUpperCase(); }
function avatarFor(value: string): PlayerAvatarThemeKey {
  let sum = 0; for (const char of value) sum = (sum * 31 + char.charCodeAt(0)) >>> 0;
  return `die-${sum % 6 + 1}` as PlayerAvatarThemeKey;
}

export class D1PlayerProfileStore implements PlayerProfileStore {
  constructor(private readonly database: D1Database, private readonly bucket?: R2Bucket) {}

  async ensure(userId: string, now: number): Promise<PublicPlayerProfile> {
    let row = await this.byUser(userId);
    const identity = await this.identity(userId);
    if (!row) {
      const id = publicId();
      const generated = `Player ${id.slice(0, 6)}`;
      let displayName = generated; let nameSource = 'generated';
      try { if (identity?.name) { displayName = normalizeDisplayName(identity.name); nameSource = 'google'; } }
      catch { /* Provider names still have to pass public-name moderation. */ }
      const themeKey = avatarFor(id);
      await this.database.prepare(`insert into player_profile
        (user_id, public_id, display_name, avatar_key, avatar_source, avatar_theme_key,
          display_name_source, moderation_version, created_at, updated_at)
        values (?, ?, ?, ?, 'google', ?, ?, ?, ?, ?) on conflict(user_id) do nothing`)
        .bind(userId, id, displayName, themeKey, themeKey, nameSource,
          DISPLAY_NAME_MODERATION_VERSION, now, now).run();
      row = await this.byUser(userId);
    }
    if (!row) throw new Error('Unable to create player profile.');
    if (row.display_name_source === 'generated' && identity?.name) try {
      const displayName = normalizeDisplayName(identity.name);
      await this.database.prepare(`update player_profile set display_name = ?, display_name_source = 'google',
        moderation_version = ?, updated_at = ? where user_id = ? and display_name_source = 'generated'`)
        .bind(displayName, DISPLAY_NAME_MODERATION_VERSION, now, userId).run();
      row = (await this.byUser(userId))!;
    } catch { /* Keep the safe generated name. */ }
    await this.database.prepare(`insert into player_achievement_facts (user_id, updated_at)
      values (?, ?) on conflict(user_id) do nothing`).bind(userId, now).run();
    return this.project(row);
  }

  async publicById(playerId: string): Promise<PublicPlayerProfile | null> {
    const result = await this.database.prepare(`select user_id, public_id, display_name, avatar_source,
      avatar_theme_key, display_name_source, updated_at
      from player_profile where public_id = ?`).bind(playerId).all<ProfileRow>();
    return result.results[0] ? this.project(result.results[0]) : null;
  }

  async owner(userId: string, now: number): Promise<OwnerPlayerProfile> {
    await this.ensure(userId, now);
    await this.backfillRecoverable(userId, now);
    const row = await this.byUser(userId);
    if (!row) throw new Error('Player profile missing.');
    const [earnedResult, notificationResult, factsResult, recordResult, winsResult] = await Promise.all([
      this.database.prepare(`select badge_key, earned_at, case when source_kind='gameplay' then source_id end as origin from earned_badge where user_id = ? order by earned_at, badge_key`)
        .bind(userId).all<{ badge_key: string; earned_at: number; origin:string|null }>(),
      this.database.prepare(`select badge_key, created_at from badge_notification
        where user_id = ? and seen_at is null order by created_at, badge_key`).bind(userId)
        .all<{ badge_key: string; created_at: number }>(),
      this.database.prepare('select * from player_achievement_facts where user_id = ?').bind(userId).all<FactRow>(),
      this.database.prepare('select highest_score from player_record where user_id = ?').bind(userId)
        .all<{ highest_score: string }>(),
      this.database.prepare(`select count(*) wins from daily_official_finish f
        join daily_finalization d on d.challenge_id = f.challenge_id and d.status = 'complete'
        where f.user_id = ? and f.official_rank = 1`).bind(userId).all<{ wins: number }>(),
    ]);
    const earned = new Map(earnedResult.results.map(item => [item.badge_key, item.earned_at]));
    const facts = factsResult.results[0];
    const scenarios = facts ? this.parseScenarios(facts.completed_scenarios) : [];
    const progress: AchievementProgress = { ...EMPTY_ACHIEVEMENT_PROGRESS,
      score: recordResult.results[0]?.highest_score ?? '0',
      highestChapterCleared: facts?.highest_chapter_cleared ?? 0,
      highestHandLevel: facts?.highest_hand_level ?? 0,
      maxSimultaneousBonfires: facts?.max_simultaneous_bonfires ?? 0,
      highestInferno: facts?.highest_inferno ?? 0, completedScenarioIds: scenarios,
      forgedEffectCount: facts?.forged_effect_count ?? 0, cursedBossClear: Boolean(facts?.cursed_boss_clear),
      dailyWins: winsResult.results[0]?.wins ?? 0 };
    const identity = await this.identity(userId);
    return { ...(await this.project(row)), achievements: achievementRows(progress, earned).map(b => {
      const origin = earnedResult.results.find(r=>r.badge_key===b.key)?.origin;
      return origin ? {...b,origin} : b;
    }),
      avatarOptions: { googleAvailable: isGoogleProfileImageUrl(identity?.image),
        googlePreviewUrl: isGoogleProfileImageUrl(identity?.image)
          ? `/api/players/me/google-avatar?v=${identity?.updatedAt ?? row.updated_at}` : null },
      pendingNotifications: notificationResult.results.map(item => ({ badgeKey: item.badge_key,
        createdAt: item.created_at })) };
  }

  async updateDisplayName(userId: string, displayName: string, now: number): Promise<OwnerPlayerProfile> {
    const normalized = normalizeDisplayName(displayName);
    await this.ensure(userId, now);
    await this.database.prepare(`update player_profile set display_name = ?, display_name_source = 'custom',
      moderation_version = ?, updated_at = ? where user_id = ?`)
      .bind(normalized, DISPLAY_NAME_MODERATION_VERSION, now, userId).run();
    return this.owner(userId, now);
  }

  async updateAvatar(userId: string, source: PlayerAvatarSource, themeKey: PlayerAvatarThemeKey | undefined,
    now: number): Promise<OwnerPlayerProfile> {
    await this.ensure(userId, now);
    if (source === 'google' && !isGoogleProfileImageUrl((await this.identity(userId))?.image))
      throw new Error('google_avatar_unavailable');
    if (source === 'themed' && (!themeKey || !PLAYER_AVATAR_THEME_KEYS.includes(themeKey)))
      throw new Error('invalid_avatar');
    await this.database.prepare(`update player_profile set avatar_source = ?,
      avatar_theme_key = coalesce(?, avatar_theme_key), updated_at = ? where user_id = ?`)
      .bind(source, themeKey ?? null, now, userId).run();
    return this.owner(userId, now);
  }

  async googleImageForPlayer(playerId: string): Promise<string | null> {
    const result = await this.database.prepare(`select u.image from player_profile p join "user" u on u.id = p.user_id
      where p.public_id = ? and p.avatar_source = 'google'`).bind(playerId).all<{ image: string | null }>();
    const image = result.results[0]?.image;
    return isGoogleProfileImageUrl(image) ? image : null;
  }

  async googleImageForOwner(userId: string): Promise<string | null> {
    const image = (await this.identity(userId))?.image;
    return isGoogleProfileImageUrl(image) ? image : null;
  }

  async markNotificationSeen(userId: string, badgeKey: string, now: number): Promise<void> {
    await this.database.prepare(`update badge_notification set seen_at = coalesce(seen_at, ?)
      where user_id = ? and badge_key = ?`).bind(now, userId, badgeKey).run();
  }

  async recordProgress(userId: string, input: { score?: string; facts?: Partial<PlayerAchievementFacts>;
    sourceFor?: (key:string)=>string|null; scenarioIds?: readonly string[]; forgedEffectCount?: number; cursedBossClear?: boolean }, now: number,
    notify = true): Promise<string[]> {
    await this.ensure(userId, now);
    const factsResult = await this.database.prepare('select * from player_achievement_facts where user_id = ?')
      .bind(userId).all<FactRow>();
    const old = factsResult.results[0]!;
    const scenarios = [...new Set([...this.parseScenarios(old.completed_scenarios), ...(input.scenarioIds ?? [])])]
      .filter(id => (LAUNCH_SCENARIO_IDS as readonly string[]).includes(id));
    const highestChapter = Math.max(old.highest_chapter_cleared, input.facts?.highestChapterCleared ?? 0);
    const highestHand = Math.max(old.highest_hand_level, input.facts?.highestHandLevel ?? 0);
    const bonfires = Math.max(old.max_simultaneous_bonfires, input.facts?.maxSimultaneousBonfires ?? 0);
    const inferno = Math.max(old.highest_inferno, input.facts?.highestInferno ?? 0);
    const forged = Math.max(old.forged_effect_count, input.forgedEffectCount ?? 0);
    const cursed = old.cursed_boss_clear || input.cursedBossClear ? 1 : 0;
    await this.database.prepare(`update player_achievement_facts set highest_chapter_cleared = ?,
      highest_hand_level = ?, max_simultaneous_bonfires = ?, highest_inferno = ?, completed_scenarios = ?,
      forged_effect_count = ?, cursed_boss_clear = ?, updated_at = ? where user_id = ?`)
      .bind(highestChapter, highestHand, bonfires, inferno, JSON.stringify(scenarios), forged, cursed, now, userId).run();
    const recordResult = await this.database.prepare('select highest_score from player_record where user_id = ?')
      .bind(userId).all<{ highest_score: string }>();
    const progress = { ...EMPTY_ACHIEVEMENT_PROGRESS, score: input.score ?? recordResult.results[0]?.highest_score ?? '0',
      highestChapterCleared: highestChapter, highestHandLevel: highestHand, maxSimultaneousBonfires: bonfires,
      highestInferno: inferno, completedScenarioIds: scenarios, forgedEffectCount: forged,
      cursedBossClear: Boolean(cursed) };
    const eligible = eligibleGameplayBadgeKeys(progress);
    const existing = await this.database.prepare('select badge_key from earned_badge where user_id = ?')
      .bind(userId).all<{ badge_key: string }>();
    const prior = new Set(existing.results.map(item => item.badge_key));
    const added = eligible.filter(key => !prior.has(key));
    for (const key of added) {
      await this.database.prepare(`insert into earned_badge (user_id, badge_key, earned_at, source_kind, source_id)
        values (?, ?, ?, 'gameplay', ?) on conflict(user_id, badge_key) do nothing`).bind(userId, key, now, input.sourceFor?.(key)??null).run();
      if (notify) await this.database.prepare(`insert into badge_notification (user_id, badge_key, created_at)
        values (?, ?, ?) on conflict(user_id, badge_key) do nothing`).bind(userId, key, now).run();
    }
    return added;
  }

  async initializeCompetitiveStart(now: number): Promise<string> {
    const current = dailyChallengeAt(now);
    const next = dailyChallengeAt(current.cutoffAt + 1).id;
    await this.database.prepare(`insert into feature_state (key, value, updated_at)
      values ('competitive_daily_start_id', ?, ?) on conflict(key) do nothing`).bind(next, now).run();
    const result = await this.database.prepare(`select value from feature_state
      where key = 'competitive_daily_start_id'`).all<{ value: string }>();
    return result.results[0]?.value ?? next;
  }

  async backfillRecoverableAccounts(now: number, limit = 50): Promise<{
    attempted: number; completed: number; errors: number; remaining: number;
  }> {
    const candidates = await this.database.prepare(`select u.id from "user" u
      left join achievement_backfill_state b on b.user_id = u.id
      where b.status is null or b.status != 'complete' order by u.createdAt, u.id limit ?`)
      .bind(limit).all<{ id: string }>();
    let completed = 0; let errors = 0;
    for (const candidate of candidates.results) {
      try {
        await this.ensure(candidate.id, now);
        await this.backfillRecoverable(candidate.id, now);
        completed += 1;
      } catch { errors += 1; }
    }
    const remaining = await this.database.prepare(`select count(*) count from "user" u
      left join achievement_backfill_state b on b.user_id = u.id
      where b.status is null or b.status != 'complete'`).all<{ count: number }>();
    return { attempted: candidates.results.length, completed, errors, remaining: remaining.results[0]?.count ?? 0 };
  }

  private parseScenarios(value: string): string[] {
    try { const parsed = JSON.parse(value) as unknown; return Array.isArray(parsed)
      ? parsed.filter((item): item is string => typeof item === 'string') : []; } catch { return []; }
  }
  private async backfillRecoverable(userId: string, now: number): Promise<void> {
    const state = await this.database.prepare('select status from achievement_backfill_state where user_id = ?')
      .bind(userId).all<{ status: string }>();
    if (state.results[0]?.status === 'complete') return;
    await this.database.prepare(`insert into achievement_backfill_state (user_id, status, attempts, updated_at)
      values (?, 'pending', 1, ?) on conflict(user_id) do update set status = 'pending',
      attempts = attempts + 1, updated_at = excluded.updated_at`).bind(userId, now).run();
    try {
      const [runs, scenarios, record, archives] = await Promise.all([
        this.database.prepare(`select max(furthest_round_cleared) furthest from run_summary
          where user_id = ? and run_mode in ('normal','daily')`).bind(userId).all<{ furthest: number | null }>(),
        this.database.prepare('select scenario_id from scenario_completion where user_id = ?').bind(userId)
          .all<{ scenario_id: string }>(),
        this.database.prepare('select highest_score from player_record where user_id = ?').bind(userId)
          .all<{ highest_score: string | null }>(),
        this.database.prepare(`select archive_object_key from run_summary
          where user_id = ? and run_mode in ('normal','daily') order by last_activity`)
          .bind(userId).all<{ archive_object_key: string }>(),
      ]);
      const furthest = runs.results[0]?.furthest ?? 0;
      const retained = { highestChapterCleared: Math.floor(furthest / 6), highestHandLevel: 0,
        maxSimultaneousBonfires: 0, highestInferno: 0, forgedEffectCount: 0, cursedBossClear: false };
      if (this.bucket) for (const archive of archives.results) {
        const object = await this.bucket.get(archive.archive_object_key).catch(() => null);
        if (!object) continue;
        try {
          const evidence = gameplayAchievementEvidence(JSON.parse(await object.text()) as PortableRunSnapshot);
          retained.highestChapterCleared = Math.max(retained.highestChapterCleared,
            evidence.facts.highestChapterCleared ?? 0);
          retained.highestHandLevel = Math.max(retained.highestHandLevel, evidence.facts.highestHandLevel ?? 0);
          retained.maxSimultaneousBonfires = Math.max(retained.maxSimultaneousBonfires,
            evidence.facts.maxSimultaneousBonfires ?? 0);
          retained.highestInferno = Math.max(retained.highestInferno, evidence.facts.highestInferno ?? 0);
          retained.forgedEffectCount = Math.max(retained.forgedEffectCount, evidence.forgedEffectCount);
          retained.cursedBossClear ||= evidence.cursedBossClear;
        } catch { /* A missing or malformed archive is not evidence and must not create an award. */ }
      }
      await this.recordProgress(userId, { ...(record.results[0]?.highest_score
        ? { score: record.results[0].highest_score! } : {}),
        facts: { highestChapterCleared: retained.highestChapterCleared,
          highestHandLevel: retained.highestHandLevel,
          maxSimultaneousBonfires: retained.maxSimultaneousBonfires, highestInferno: retained.highestInferno },
        forgedEffectCount: retained.forgedEffectCount, cursedBossClear: retained.cursedBossClear,
        scenarioIds: scenarios.results.map(item => item.scenario_id) }, now, false);
      await this.database.prepare(`update achievement_backfill_state set status = 'complete', last_error = null,
        updated_at = ? where user_id = ?`).bind(now, userId).run();
    } catch (error) {
      await this.database.prepare(`update achievement_backfill_state set status = 'error', last_error = ?,
        updated_at = ? where user_id = ?`).bind(error instanceof Error ? error.message.slice(0, 500) : 'unknown',
          now, userId).run();
      throw error;
    }
  }
  private async byUser(userId: string): Promise<ProfileRow | null> {
    const result = await this.database.prepare(`select user_id, public_id, display_name, avatar_source,
      avatar_theme_key, display_name_source, updated_at
      from player_profile where user_id = ?`).bind(userId).all<ProfileRow>();
    return result.results[0] ?? null;
  }
  private async identity(userId: string): Promise<UserRow | null> {
    const result = await this.database.prepare(`select name, image, updatedAt from "user" where id = ?`)
      .bind(userId).all<UserRow>();
    return result.results[0] ?? null;
  }
  private async project(row: ProfileRow): Promise<PublicPlayerProfile> {
    const earned = await this.database.prepare('select badge_key from earned_badge where user_id = ? order by earned_at, badge_key')
      .bind(row.user_id).all<{ badge_key: string }>();
    const identity = await this.identity(row.user_id);
    const imageAvailable = row.avatar_source === 'google' && isGoogleProfileImageUrl(identity?.image);
    return { playerId: row.public_id, displayName: row.display_name,
      avatar: { source: row.avatar_source, themeKey: row.avatar_theme_key,
        imageUrl: imageAvailable ? `/api/players/${encodeURIComponent(row.public_id)}/avatar?v=${identity?.updatedAt ?? row.updated_at}` : null },
      earnedBadgeKeys: earned.results.map(item => item.badge_key).filter(key => BADGE_CATALOG.some(badge => badge.key === key)) };
  }
}
