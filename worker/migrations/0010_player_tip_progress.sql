pragma foreign_keys = on;

create table if not exists player_tip_seen (
  user_id text not null references "user"(id) on delete cascade,
  seen_key text not null,
  seen_at integer not null,
  primary key (user_id, seen_key)
);

create table if not exists player_tip_preference (
  user_id text primary key not null references "user"(id) on delete cascade,
  enabled integer not null check (enabled in (0, 1)),
  updated_at integer not null
);
