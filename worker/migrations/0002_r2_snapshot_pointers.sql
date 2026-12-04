alter table active_run_save add column object_key text;

create unique index if not exists active_run_save_object_key_idx
  on active_run_save (object_key)
  where object_key is not null;
