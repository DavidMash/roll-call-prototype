create table if not exists "user" (
  "id" text not null primary key,
  "name" text not null,
  "email" text not null unique,
  "emailVerified" integer not null,
  "image" text,
  "createdAt" integer not null,
  "updatedAt" integer not null
);

create table if not exists "session" (
  "id" text not null primary key,
  "expiresAt" integer not null,
  "token" text not null unique,
  "createdAt" integer not null,
  "updatedAt" integer not null,
  "ipAddress" text,
  "userAgent" text,
  "userId" text not null references "user" ("id") on delete cascade
);

create table if not exists "account" (
  "id" text not null primary key,
  "accountId" text not null,
  "providerId" text not null,
  "userId" text not null references "user" ("id") on delete cascade,
  "accessToken" text,
  "refreshToken" text,
  "idToken" text,
  "accessTokenExpiresAt" integer,
  "refreshTokenExpiresAt" integer,
  "scope" text,
  "password" text,
  "createdAt" integer not null,
  "updatedAt" integer not null
);

create table if not exists "verification" (
  "id" text not null primary key,
  "identifier" text not null,
  "value" text not null,
  "expiresAt" integer not null,
  "createdAt" integer not null,
  "updatedAt" integer not null
);

create table if not exists "rateLimit" (
  "id" text not null primary key,
  "key" text not null unique,
  "count" integer not null,
  "lastRequest" integer not null
);

create index if not exists "session_userId_idx" on "session" ("userId");
create index if not exists "account_userId_idx" on "account" ("userId");
create index if not exists "verification_identifier_idx" on "verification" ("identifier");

create table if not exists "active_run_save" (
  "user_id" text not null primary key references "user" ("id") on delete cascade,
  "revision" integer not null check ("revision" > 0),
  "run_id" text not null,
  "snapshot_json" text not null,
  "snapshot_hash" text not null,
  "last_write_id" text not null,
  "updated_at" integer not null
);
