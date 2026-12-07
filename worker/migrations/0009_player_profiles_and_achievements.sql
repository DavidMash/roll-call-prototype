pragma foreign_keys = on;

create table if not exists player_profile (
  user_id text primary key references "user"(id) on delete cascade,
  public_id text not null unique,
  display_name text not null,
  avatar_key text not null check (avatar_key in ('die-1','die-2','die-3','die-4','die-5','die-6')),
  moderation_version integer not null default 1,
  created_at integer not null,
  updated_at integer not null
);
create index if not exists player_profile_public_id on player_profile(public_id);

create table if not exists player_achievement_facts (
  user_id text primary key references "user"(id) on delete cascade,
  highest_chapter_cleared integer not null default 0,
  highest_hand_level integer not null default 0,
  max_simultaneous_bonfires integer not null default 0,
  highest_inferno integer not null default 0,
  completed_scenarios text not null default '[]',
  forged_effect_count integer not null default 0,
  cursed_boss_clear integer not null default 0,
  updated_at integer not null
);

create table if not exists earned_badge (
  user_id text not null references "user"(id) on delete cascade,
  badge_key text not null,
  earned_at integer not null,
  source_kind text not null,
  source_id text,
  primary key (user_id, badge_key)
);
create index if not exists earned_badge_user_earned on earned_badge(user_id, earned_at);

create table if not exists badge_notification (
  user_id text not null references "user"(id) on delete cascade,
  badge_key text not null,
  created_at integer not null,
  seen_at integer,
  primary key (user_id, badge_key),
  foreign key (user_id, badge_key) references earned_badge(user_id, badge_key) on delete cascade
);

create table if not exists daily_leaderboard_progress (
  challenge_id text not null references daily_challenge(id) on delete cascade,
  user_id text not null references "user"(id) on delete cascade,
  score text not null,
  furthest_round integer not null,
  source_revision integer not null,
  accepted_at integer not null,
  primary key (challenge_id, user_id)
);
create index if not exists daily_progress_rank on daily_leaderboard_progress(challenge_id, furthest_round);

create table if not exists daily_finalization (
  challenge_id text primary key references daily_challenge(id) on delete cascade,
  status text not null check (status in ('staging','complete')),
  eligible_count integer not null default 0,
  standings_hash text,
  started_at integer not null,
  completed_at integer,
  awards_completed_at integer
);

create table if not exists daily_official_finish (
  challenge_id text not null references daily_challenge(id) on delete cascade,
  user_id text not null references "user"(id) on delete cascade,
  score text not null,
  furthest_round integer not null,
  official_rank integer not null,
  eligible_count integer not null,
  primary key (challenge_id, user_id)
);
create index if not exists daily_finish_rank on daily_official_finish(challenge_id, official_rank);

create table if not exists feature_state (
  key text primary key,
  value text not null,
  updated_at integer not null
);

create table if not exists achievement_backfill_state (
  user_id text primary key references "user"(id) on delete cascade,
  status text not null check (status in ('pending','complete','error')),
  attempts integer not null default 0,
  last_error text,
  updated_at integer not null
);
