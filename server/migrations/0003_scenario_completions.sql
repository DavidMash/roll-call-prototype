create table if not exists scenario_completion (
  user_id text not null references "user" ("id") on delete cascade,
  scenario_id text not null,
  scenario_version integer not null check (scenario_version > 0),
  first_completed_at integer not null,
  updated_at integer not null,
  primary key (user_id, scenario_id)
);

create index if not exists scenario_completion_updated_idx
  on scenario_completion (user_id, updated_at desc);
