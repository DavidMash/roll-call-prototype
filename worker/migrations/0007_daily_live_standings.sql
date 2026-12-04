alter table daily_attempt add column live_score text;
alter table daily_attempt add column live_furthest_round integer;

create index if not exists daily_attempt_live_standings
  on daily_attempt(challenge_id, completed_at, live_score);
