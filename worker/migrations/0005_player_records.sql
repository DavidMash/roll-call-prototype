create table if not exists player_record (
  user_id text primary key not null references "user"(id) on delete cascade,
  highest_score text,
  furthest_round_reached integer,
  initialized integer not null default 0,
  updated_at integer not null,
  check (highest_score is null or (highest_score <> '' and highest_score not glob '*[^0-9]*')),
  check (furthest_round_reached is null or furthest_round_reached >= 1),
  check (initialized in (0, 1))
);
