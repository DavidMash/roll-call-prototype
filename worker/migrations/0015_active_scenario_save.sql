create table if not exists "active_scenario_save" (
  "user_id" text not null primary key references "user" ("id") on delete cascade,
  "revision" integer not null check ("revision" > 0),
  "run_id" text not null,
  "object_key" text unique,
  "snapshot_json" text not null,
  "snapshot_hash" text not null,
  "last_write_id" text not null,
  "updated_at" integer not null
);
