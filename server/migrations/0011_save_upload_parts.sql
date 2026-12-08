create table if not exists save_upload_part (
  key text primary key,
  value text not null,
  expires_at integer not null
);
create index if not exists save_upload_expiry on save_upload_part(expires_at);
