# Roll Call · Phase 6H.2 production release

**PRODUCTION RELEASE COMPLETE** · [rollcallinferno.com](https://rollcallinferno.com) · new Free Play revision **23**. Cloudflare switched traffic on December 23, 2026 at 22:11:53 EST. Workers Builds confirmed success at 22:11:58 EST (December 24 at 03:11:58 UTC). Signed-in checks remain with the owner.

## Release record

| Field | Before | After |
|---|---|---|
| main | 989988b9bb0f06e82748daf71098bfed28214e79 | 5ea1aab4e132c990fd578c5e4369add367e0399e |
| Worker | 0523931a-013c-47d1-b838-01f60e86b944 | 1be79fbe-0657-4dbc-a48e-6224e6e81880 at 100% |
| Client | index-CqFXf6l4.js, revision 21 | index-qyalTWcR.js, revision 23 |

Fetched DavidMash/roll-call-prototype over SSH. Both remote tips matched preflight. Pushed dev at cf95f32ba0279ee582f284edc99099ba87acdfaa, merged with both parents preserved on main and pushed main. Remote refs confirmed. The merge tree equals published dev. Its application source matches [verified implementation](../phase-6h1/README.md) 686c497a95557c2d6998a56c016636e99c42a1d3, including unreadable-slot protection a23d816. No conflicts or further application changes.

**Automatic deployment confirmed.** GitHub reported no Actions workflows or repository webhooks. Cloudflare's trigger listing returned 403, but prior GitHub App checks established both integrations. No production switch followed dev. The main push ran Workers Builds for roll-call-staging and Cloudflare Pages. Both reported success. Wrangler was invoked by the build. No second manual deployment. The Worker custom domain is authoritative. Keep this report local on main until the next synchronization to avoid a documentation-only production build.

## Infrastructure and Daily

Authenticated Cloudflare inspection matched the single logged-in account, enabled production custom domain, integrated ASSETS SPA and API Worker, DB binding to roll-call-staging and SNAPSHOTS to roll-call-staging-snapshots. Confirmed D1 through 0015_active_scenario_save.sql, available Time Travel bookmark and R2 bucket metadata. No migration, secret rotation, binding change, copy of player data or recovery operation. R2 object recovery was not tested. Account session reported configured. Better Auth and both Google secret bindings, base URL, diagnostics, administrator setting and hourly cron at minute 17 remain present.

Read-only production D1 queries before and after deployment found **no issued challenge** for the December 23 Eastern window (December 23 07:00 to December 24 07:00 UTC). Latest stored day was December 22. The active window would issue 2026-12-23@v2 at revision 21 under either build. The first eligible unissued day starting December 24 at 02:00 EST uses revision 23. D1 retains existing rows on conflict and reads back their rules. No manual issuance, submission, ranking changes or user lookups. Historical official finishes exist. Live challenge issuance and signed-in standings remain unobserved.

## Live checks

* Fresh isolated 390×844 Chrome profiles visited the public site, chose guest Free Play, entered Chapter 1, saw six destinations and the restored gradient, waited for five ready Rive surfaces, played Chance and continued after refresh. IndexedDB confirmed revision 23, the same action index, Round and score. The final sample scored 11. A separate pre-release guest scored 16 on revision 21. Its isolated browser state reopened on the new client at revision 21 with 16 points and one accepted action. The temporary browser state was removed.
* [Map](../../../artifacts/phase-6h2/settledmap.png) and [settled Dice](../../../artifacts/phase-6h2/settleddice.png) are ignored local evidence. The public Guardian, map-lab and battle-lab test URLs showed the ordinary landing page. No page exceptions. Live entry SHA-256 EFE275F95955FB4E9145878594604D553B92AEF41ED0D6F2EE2489AB99B206F2 matched the local build.
* Public HTML, account session and auth session returned 200. Daily, history and attempt returned expected 401 without login. A short live Worker tail observed five events with no exceptions, error logs or 5xx responses. Tail closed and removed. This sample cannot exclude later errors.
* Sequential monitored production build passed (1,006 MiB peak private), browser checks peaked at 588 MiB. Size inventory found no duplicate binaries. Git whitespace passed. The unchanged [6H.1 suites](../phase-6h1/README.md) were not repeated. Their cloud and replay results are local evidence.

## Owner checks and recovery

Use a dedicated profile on the production site. Sign in with Google, verify the existing display name, awards, personal records and history. In an unused Free Play slot start a run, play a Hand and wait for cloud synchronization. Sign in independently on another device, confirm the same run and score, play again and check synchronization back on the first device. Check Daily and historical standings without submitting a test score. Verify the next eligible rollover. No controlled Google session was available here. Physical-device performance remains a follow-up.

Revision 23 is already in use. For a serious regression contain affected writes, retain evidence and fix forward from 5ea1aab with compatible readers and authoritative verification. Keep issued Daily rules pinned. Recheck version, bindings, guest recovery and authenticated continuity after recovery. The previous Worker is a reference only. Do not blindly revert to revision 21, rewrite Daily rows or restore player storage to roll back code. No schema rollback is needed.
