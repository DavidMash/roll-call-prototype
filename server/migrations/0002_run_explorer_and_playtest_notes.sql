create table if not exists run_summary (
  run_id text not null primary key,
  user_id text not null references "user" ("id") on delete cascade,
  archive_object_key text not null,
  archive_hash text not null,
  game_version text not null,
  status text not null check (status in ('active', 'lost', 'completed')),
  furthest_round_cleared integer not null default 0,
  current_round integer not null default 1,
  current_screen text not null,
  latest_action_id integer not null default 0,
  latest_event_seq integer not null default 0,
  created_at integer not null,
  last_activity integer not null
);
create index if not exists run_summary_user_idx on run_summary (user_id, last_activity desc);
create index if not exists run_summary_filters_idx on run_summary (game_version, status, last_activity desc);

create table if not exists playtest_note (
  id text not null primary key,
  run_id text not null references run_summary (run_id) on delete cascade,
  user_id text not null references "user" ("id") on delete cascade,
  scope text not null check (scope in ('mid_run', 'overall')),
  round integer,
  screen text,
  latest_action_id integer,
  body text not null default '' check (length(body) <= 500),
  reaction text check (reaction in ('amazing', 'positive', 'neutral', 'negative', 'confused', 'frustrated')),
  created_at integer not null,
  check (length(trim(body)) > 0 or reaction is not null),
  check ((scope = 'overall' and round is null and screen is null and latest_action_id is null)
    or (scope = 'mid_run' and round is not null and screen is not null and latest_action_id is not null))
);
create index if not exists playtest_note_run_idx on playtest_note (run_id, created_at);
create index if not exists playtest_note_reaction_idx on playtest_note (reaction, created_at desc);

-- The Node/Vite development runtime has no R2 binding. This local-only mirror
-- provides API parity; hosted Workers keep the same payload in private R2.
create table if not exists local_run_archive (
  run_id text not null primary key references run_summary (run_id) on delete cascade,
  snapshot_json text not null
);
