create table if not exists daily_challenge (
  id text primary key not null,
  seed text not null,
  ruleset text not null,
  game_version text not null,
  starting_setup text not null,
  starts_at integer not null,
  cutoff_at integer not null,
  created_at integer not null
);

create table if not exists daily_attempt (
  id text primary key not null,
  challenge_id text not null references daily_challenge(id) on delete cascade,
  user_id text not null references "user"(id) on delete cascade,
  revision integer not null default 0,
  run_id text,
  object_key text,
  snapshot_hash text,
  last_write_id text,
  updated_at integer not null,
  result_submission_id text,
  result_score text,
  result_furthest_round integer,
  completed_at integer,
  unique (challenge_id, user_id),
  unique (object_key),
  check (revision >= 0),
  check (result_score is null or (result_score <> '' and result_score not glob '*[^0-9]*')),
  check (result_furthest_round is null or result_furthest_round >= 1)
);

create index if not exists daily_attempt_leaderboard
  on daily_attempt(challenge_id, completed_at);
