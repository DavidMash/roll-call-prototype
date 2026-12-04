alter table run_summary add column run_mode text not null default 'normal'
  check (run_mode in ('normal', 'tutorial', 'scenario', 'daily'));

create index if not exists run_summary_mode_idx
  on run_summary (run_mode, last_activity desc);
