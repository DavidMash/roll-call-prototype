# Accounts and active cloud saves

Deployed playtest builds require Google sign-in before playing. When account
configuration or the connection is unavailable, the home screen offers a retry.
Only the Vite development server supports guest play: opt in with
`VITE_LOCAL_GUEST_PLAY=true` and leave OAuth unconfigured. Existing IndexedDB
runs are retained and reconciled with the cloud save when the player signs in.

New and existing testers see a two-page welcome on their first signed-in home
visit after rollout. Its dismissal is private and belongs to the account.
Apply `worker/migrations/0013_account_welcome.sql` before deploying the Worker
and client. Local Node applies `server/migrations/0010_account_welcome.sql` on startup.

## Local Node setup

Copy `.env.example` to `.env.local`, use a random secret of at least 32
characters, and create a Google OAuth web client specifically for Roll Call.
For the default development origin, register this authorized redirect URI:

```text
http://localhost:5173/api/auth/callback/google
```

`ROLL_CALL_BASE_URL` must exactly match the browser origin and registered OAuth
origin. `ROLL_CALL_DATABASE_PATH` defaults to
`.roll-call/roll-call.sqlite`. The Vite development and preview servers create
the database and apply all migrations in `server/migrations/`, including the
Run Explorer tables, local archive mirror, and account Scenario completions.

## Sync behavior

Signing in observes the latest committed IndexedDB snapshot immediately; no
new game action is required. A fresh browser imports a cloud snapshot through
`RunRepository.importSnapshot()` and resumes through the normal load path.
Each upload includes the current session and the history following the shared
prefix of the acknowledged revision. The browser coalesces newer commits and
retains the write ID when a response is lost. A fresh device receives the
complete portable snapshot, including every history chunk.

Each write supplies the expected server revision and expected run ID. The
server performs the check and update in one database transaction, then issues
the next revision. Free Play and Scenario each have one account save. Daily uses
its own challenge and attempt. On sign-in, resume, reconnect, or a revision
conflict, a copy that contains the other copy’s full move history wins. Different
run IDs, diverging histories, and matching histories with different saved states
require a choice. The home screen marks the affected mode. Opening it shows the
two saves, their run type, and progress. Other modes remain playable.

Deploy `worker/migrations/0015_active_scenario_save.sql` before the Worker and
client. Node applies `0012_active_scenario_save.sql` at startup. Existing Free
Play rows and the `/api/saves/active` endpoint keep their schema and behavior for
older clients. Scenario writes use `/api/saves/scenario` and a separate R2 prefix.

Sign-out or account
switch aborts and invalidates account-bound reads and queued uploads.
Every save request also carries the initiating account ID, which the server
checks against the authenticated session before reading or writing.

Game speed, dice renderer, and dice face style are private account settings,
independent of the active run. Guests keep those choices in browser storage.
The first signed-in device seeds a new settings row from its local choices;
later devices load that row. A menu edit updates only the selected field, so
changing speed on one device does not overwrite a renderer change on another.
Unsynced edits stay in an account-specific browser cache and retry on reconnect.
The `?speed=` playback override does not change the saved preference.

Apply `worker/migrations/0012_game_preferences.sql` before deploying the
updated Worker. Node applies `server/migrations/0009_game_preferences.sql`
automatically at startup.

Scenario completion remains local for guests. On sign-in, unclaimed guest
completions are merged into an account-scoped browser cache and the account's
D1 completion set. The `(user_id, scenario_id)` key makes uploads idempotent
and allows different devices to add completions concurrently without a
revision conflict. Failed writes remain visible from the local account cache
and retry in the background. Account caches and guest claims are isolated so
switching accounts cannot upload one account's completion set to another.

Standard, Daily, and archive uploads support the `parts-v1` protocol. Browsers
gzip payloads of at least 32,768 characters when compression is available.
Updates longer than 524,288 UTF-16 code units are split, including across one
large event. Each part is acknowledged by digest and scoped to the signed-in
account and write ID. Only the final request changes the save revision. An
interrupted upload can resend a missing part. The Worker sweeps temporary R2
parts after 24 hours. SQLite clears expired parts on subsequent writes.

Each request allows 1,950,000 bytes on the wire and up to 4 MiB after gzip
decoding. One staged update allows up to 16 MiB of UTF-8 JSON. A first upload
must fit that update budget. Continuing runs can grow beyond it because later
updates reuse accepted history. The Worker still materializes the complete
snapshot for durable storage, archive reads, and cross-device restore. Actual
capacity also depends on available Worker memory and CPU.
Daily standings refreshes reuse the browser's saved snapshot when the server
confirms the same attempt and revision.

Legacy JSON clients retain their 1,900,000-byte snapshot limit. Both protocols
use the same portable format, revision checks and save slots. A rejected upload
leaves the committed device save available for play.

## Node runtime

`npm run build` emits the browser app to `dist/` and the Node entry point to
`dist-server/start.js`. `npm start` serves both the SPA and `/api/*` from one
origin. Startup applies the account/save and Run Explorer migrations
idempotently before listening. It fails if the base URL, Better Auth secret,
Google client, or database path is absent, and requires HTTPS except in the
explicit local smoke configuration. `npm run smoke:production` checks the
compiled game shell, health endpoint, and account API.

## Cloudflare staging

`wrangler.jsonc` deploys `worker/index.ts`, sends `/api/*` to the Worker, and
serves the Vite build from Workers Static Assets with SPA fallback. Better Auth
1.7.29 receives the `DB` binding directly through its supported D1 database
integration. The account/save schema is in
`worker/migrations/0001_accounts_and_active_saves.sql`; migration
`0002_r2_snapshot_pointers.sql` adds the private-R2 object pointer, and
`0003_run_explorer_and_playtest_notes.sql` adds archived run summaries and
playtest notes. `0004_scenario_completions.sql` adds account-owned Scenario
completion rows independently of active saves. `0005_player_records.sql` adds
account-level exact high-score and furthest-round records; it seeds furthest
rounds from existing run summaries on first read and backfills exact scores from
active and archived snapshots in R2 where those objects are available.
`0006_daily_runs.sql` adds server-owned Daily challenge definitions and one
attempt row per account and challenge. Daily snapshots use separate `daily/`
R2 keys; their revisions, run IDs, results, and idempotency IDs never replace
the active standard save. Committed Daily progress is merged separately into
the shared account player-record row.

The `SNAPSHOTS` binding targets `roll-call-staging-snapshots`. Each save first
writes a new immutable key under an account-specific, one-way-hashed prefix.
A conditional D1 update then advances the revision and points at that key only
when the expected revision and run ID still match. A failed R2 upload never
touches D1. A lost or rejected D1 update re-reads the pointer before deleting
the candidate, so it cannot delete a candidate that actually committed. The
previous active object is removed only after the new pointer commits. Conflict
candidates are removed immediately. Per-account background cleanup and the
hourly `17 * * * *` scheduled sweep remove age-gated objects left by interrupted
or response-uncertain requests without touching any key currently referenced
by D1. Full committed run archives use immutable `run-archives/` objects. D1
stores the owner and current archive pointer for every run, so replacing the
one active save does not remove older Run Explorer history. Active-save cleanup
enumerates only `active/`; a separate archive sweep removes only unreferenced,
day-old archive candidates.

The separate `roll-call-staging` D1 database is provisioned in ENAM as
`322f2746-9713-425e-8402-aee0a44f9ca2`; migrations 0001 and 0002 have been
applied. Migrations 0003 through 0006 must be applied before the next staging deploy. The
private `roll-call-staging-snapshots` R2 bucket is also provisioned.
Neither resource is shared with Party Mashup or any production service.

For local Worker development, copy `.dev.vars.example` to `.dev.vars`, then:

```sh
npm run build:client
npm run worker:migrate:local
npm run worker:dev
```

The top-level `wrangler.jsonc` configuration is the staging target; there is no
separate Wrangler `env.staging` block. It sets the public base URL, without a
trailing slash, to:

```text
https://roll-call-staging.davidmash134.workers.dev
```

The Google OAuth web client must use that exact authorized JavaScript origin
and this exact redirect URI:

```text
https://roll-call-staging.davidmash134.workers.dev/api/auth/callback/google
```

Keep the three sensitive values out of `wrangler.jsonc`. Because the staging
Worker does not exist until its first deploy, upload them alongside that deploy
with a temporary JSON file outside the repository. The following PowerShell
commands prompt without echoing the Google credentials and generate a distinct
32-byte Better Auth secret locally:

```powershell
$secretFile = Join-Path ([IO.Path]::GetTempPath()) 'roll-call-staging-secrets.json'
function Read-SecretText([string]$prompt) {
  $secure = Read-Host $prompt -AsSecureString
  $pointer = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($secure)
  try { [Runtime.InteropServices.Marshal]::PtrToStringBSTR($pointer) }
  finally { [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($pointer) }
}
$randomBytes = New-Object byte[] 32
$random = [Security.Cryptography.RandomNumberGenerator]::Create()
$random.GetBytes($randomBytes)
$random.Dispose()
$secretValues = @{
  ROLL_CALL_BETTER_AUTH_SECRET = [Convert]::ToBase64String($randomBytes)
  ROLL_CALL_GOOGLE_CLIENT_ID = Read-SecretText 'Google OAuth client ID'
  ROLL_CALL_GOOGLE_CLIENT_SECRET = Read-SecretText 'Google OAuth client secret'
}
try {
  $utf8 = New-Object Text.UTF8Encoding($false)
  [IO.File]::WriteAllText($secretFile, ($secretValues | ConvertTo-Json), $utf8)
  npm run build:client
  if ($LASTEXITCODE -ne 0) { throw 'Client build failed.' }
  npx wrangler deploy --config wrangler.jsonc --secrets-file $secretFile
  if ($LASTEXITCODE -ne 0) { throw 'Worker deployment failed.' }
} finally {
  if (Test-Path -LiteralPath $secretFile) { Remove-Item -LiteralPath $secretFile }
  Remove-Item function:Read-SecretText -ErrorAction SilentlyContinue
  Remove-Variable randomBytes, secretValues -ErrorAction SilentlyContinue
}
```

For later credential rotation on the existing Worker, use the interactive
commands below; each command reads the value without placing it in shell history:

```powershell
npx wrangler secret put ROLL_CALL_BETTER_AUTH_SECRET --config wrangler.jsonc
npx wrangler secret put ROLL_CALL_GOOGLE_CLIENT_ID --config wrangler.jsonc
npx wrangler secret put ROLL_CALL_GOOGLE_CLIENT_SECRET --config wrangler.jsonc
```

Never reuse Party Mashup or production OAuth credentials, secrets, cookies, D1
databases, or player data.

Set `ROLL_CALL_ADMIN_EMAILS` in `wrangler.jsonc` to the comma-separated Google
account email addresses that may use `/admin/runs`. Matching is
case-insensitive. This allowlist is enforced by the Worker on both explorer API
routes; hiding the client link is only a convenience. Before the next staging
deploy, apply the new D1 migration:

```powershell
npm run worker:migrate:staging
```

Run summaries are created on successful signed-in cloud saves. Notes are kept
in D1 and linked to the owning archived run; a client-generated note UUID makes
retries idempotent. The full Run History ledger remains private in R2 and is
rendered on demand in the explorer. The player-facing text-history copy action
has been removed, but the structured ledger remains part of local/cloud resume.

Daily challenge IDs and seeds are assigned by the Worker. The challenge window
rolls at 2:00 a.m. `America/New_York`; the shared rollover helper uses the first
valid local minute after 2:00 on a daylight-saving gap day. Daily progress is a
portable snapshot in the separate `daily` IndexedDB/R2 slot. Each committed
Daily save updates the same account-level Highest Score and Furthest Round
Reached maxima as a standard run; the fields update independently and scores
remain exact decimal text. The cutoff and result-submission state determine
leaderboard eligibility only. Results rank by score, then furthest round, with
shared ranks for exact ties. This first release accepts the completed game's
reported result; replay verification and server-side Speed Demon timing remain
follow-up work.

Apply D1 migration `0014_daily_event_records.sql` before deploying the updated
Worker. It stores the exact score and round maxima from committed events.
An append combines those maxima with new events and the current session.
Existing attempts and replacement branches rebuild their maxima from history.
The save revision and eligible standing commit in a single D1 transaction.
Eligibility uses the server time when the validated final update is ready to
commit, after its snapshot is durable in R2. Staged parts do not reserve a place.
Once finalization starts, the standings for that challenge are closed.

`npm run test:worker:browser` builds the SPA, applies the migration to local
Wrangler D1, and tests the Worker-shaped account/save API. Its test-only auth
entry is `worker/localTest.ts`; the deployed entry does not expose those test
helpers.

## Live staging acceptance

These checks require the final HTTPS host and real Google credentials:

1. On a device with a retained local run, sign in and dismiss the welcome.
   Confirm the cloud status becomes saved without another game action.
2. In a clean second-device browser, sign in and verify the same offer; accept
   it once and confirm the first device is offered the advanced cloud revision
   instead of overwriting it.
3. Sign in as a second Google account and confirm it sees neither the first
   account's save nor an upload queued by that account.
4. Redeploy the Worker, then repeat session and save lookup to verify D1 and R2
   data remain attached.

Do not reuse Party Mashup's credentials, cookies, user tables, or database.
