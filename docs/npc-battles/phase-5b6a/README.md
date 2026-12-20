# Phase 5B.6A — Run-owned battles

Development only, revision 17. No production scheduling, new character, balance change or battle loot.

## Ownership

1. A prepared Camp supplies an offer to `enterRunBattle`. Replacements check the ordinary Camp exit rules. The journal locks normal commands. Seed, Chapter, Round and class identify the opportunity. Extra encounters use source within Chapter instead of Round. Retries have an attempt ordinal. The existing ledger ID guards against a different save with the same seed and never seeds gameplay.
2. The portable origin holds the starting build. Only the human participant edits the working run. Round preparation initializes physical dice, counters, Flame targets, Charge, PREY and participant-addressed rolls. The ordinary Boss script stays off. Extra encounters skip the map, Round start event, checkpoint and Treasury. The NPC has its own inventory and rolls even when Die IDs match.
3. The battle coordinator owns decisions, commands, AP and results. The development caller settles synchronously on the terminating command, independent of playback. The results dialog only navigates.
4. `settleRunBattle` checks the token, attempt, run and Camp. It prepares the next state and ledger separately, then publishes once and replaces pending status with a receipt. Repeated and stale submissions cannot pay again. Only human events join the run ledger. The V2 receipt records opponent, source, classification, attempt, Chapter, Round, reason, both exact scores, Lives, wallet changes, payout and destination. Its wallet deltas are descriptive.

## Settlement

| Class | Victory | Defeat | Escape Rope |
|---|---|---|---|
| Final Trial | Ordinary conquest, payout, Quest, earned Item rewards, final Camp, Inferno and next Chapter | Bust checkpoint, one Life, same opponent on retry | Retreat checkpoint and same Camp, Trial outstanding |
| Interception | Clear underlying Round once, including scheduled Merchant and new Camp | Keep transactions, lose a Life, start original Round with fresh checkpoint | Keep transactions and resume prepared Camp, Round outstanding |
| Additional | Keep transactions, resume Camp | Keep transactions, lose a Life and resume Camp if alive | Keep transactions and resume Camp |

All escapes cost one Rope and no Life. Terminal losses block ordinary progression. The original opponent loadout, starter, AP configuration and End Zone survive retry under a new attempt address. Returning to Camp retains the visit, offers, Training, purchases and refresh costs.

The clear resolver accepts an authorized win even below the normal Goal. Scheduled Trial identity determines payout. Only a replacement clear generates regular income, Interest and evidence. Inferno reads the human score and qualifying Flame contributions. Failed, escaped and extra attempts remain in history with an exclusion flag so their Hands cannot contaminate a clear with the same attempt number. Chapter freeze and first-clear logic stay intact.

## Persistent and temporary effects

| State | Handling |
|---|---|
| Wallets, Golden, Jackpot, scorecard Temper, appreciation | Keep real earnings and spending on clears and one-time outcomes. Mandatory failure restores checkpoint economics. No conversion of pending amounts to extra payouts. |
| Physical inventory, Training, Items | Keep permanent changes where applicable. Existing checkpoint patches retain consumed copies, Playbook Training and permanent Fragile breaks on retreat or Bust. |
| Face runtime, Bootleg copies, Charge, used Hands and rerolls | Initialize per encounter. The final playback tray is separate from the owned projection. Summary keeps factual score. The next board starts fresh. AP, pressure, decisions and selection stay in battle. |
| Tax Evasion | Once per replacement clear including zero Interest. No decrement otherwise. |
| Little Inferno and Hot Iron | Encounter-local. Existing lead test for Hot Iron. Unused local effects expire at close. |
| Playbook and Andre's Hammer | Next manual Hand and next Forge respectively. Pending ownership follows ordinary checkpoint policy. |
| Discount Card | Expires on ordinary Camp exit. Preserved in additional fights within Camp. |
| Life Insurance, Silencer and legacy Lures | Battle activation exclusions remain. Insurance pays on eligible Bust and cannot prevent death. |
| Fairy in a Bottle | Real manual heal before defeat. Consumes one copy and action. Defeat still costs one Life. |
| Legacy Bad Dream and Bottled Fairy | Bad Dream intercepts a terminal mandatory Bust once and returns to post-R3 Camp with one Life. Bottled Fairy replenishes an exhausted ordinary board. Competitive exhaustion alone is not a Bust. |
| Flame protection | No generic automatic Life shield found. Full of Grace, All In and Double or Nothing remain deferred. |

Only human rolls move PREY. Full inventory pauses for a Pelt decision. A recorded capture prevents another on the same underlying Round. Additional battles issue no PREY. High Risk failure survives rollback. Collector and Caravan use permanent human ownership. Ordinary settlement handles handover and reward selection.

## Local review

Open [the selector](http://127.0.0.1:4008/battle-integration) and choose Enter battle, Chance and PLAY. The development shortcut prepares Camp and Quest state without playing earlier Rounds. The Hunter stand-in has one Die and a controlled 1-point End Zone. Loss fixtures give it a very large starting lead. Play available Hands during Last Stand. Kingdom lab provides a compact Camp exit and real continuation commands. Add `&speed=Instant` for quick checks.

| Cases under /battle-integration?case= | Try |
|---|---|
| [trial](http://127.0.0.1:4008/battle-integration?case=trial), retry, trialEscape | Win, retry or use the Rope in inventory |
| hunter, captureLoss | Chance → Decide → sell Playbook for Pelt |
| caravan, delivery, collector | High Risk loss, handover or owned specimens |
| intercept, interceptLoss, interceptEscape | Clear, enter original Round or return to Camp |
| additional, additionalLoss, additionalEscape | Compare balances and same Camp |
| tax, active, fairy, badDream, terminal | Counted duration, Hot Iron, healing, legacy rescue and last Life |
| fragile, gold, appreciation | Numbered Left Hand for breakage or Chance for income and appreciation |
| chapter, inferno | Conquer, leave final Camp, resolve Inferno Gift and advance |
| duplicate, identity | Repeat settlement or inspect both Dice numbered 1 |

Local Standard recordings from the dedicated Playwright run

- [chapter](../../../artifacts/phase-5b6a/recordings/battleIntegration-run-battle-chapter/video.webm)
- [retry](../../../artifacts/phase-5b6a/recordings/battleIntegration-run-battle-retry/video.webm)
- [interceptLoss](../../../artifacts/phase-5b6a/mobile/battleIntegration-run-battle-interceptLoss/video.webm)
- [interceptEscape](../../../artifacts/phase-5b6a/mobile/battleIntegration-run-battle-interceptEscape/video.webm)
- [gold](../../../artifacts/phase-5b6a/mobile/battleIntegration-run-battle-gold/video.webm)

## Persistence boundary

Parked run, ledger, journal and portable battle snapshot together represent the transaction. Origin, NPC loadout, starter, End Zone, commands and selection support replay and reconstruct decisions. Receipts and any retry offer live outside Board rollback. Reloading the development route starts a fresh fixture. Future work includes atomic storage of all parts, interrupted settlement recovery, Daily command encoding, cloud conflict handling and replay validation. This integration starts at prepared Camps. An interception before the first Camp of a Chapter and any non-Camp extra continuation still require explicit routing when production scheduling is designed.

## Files

- Engine in `src/game/runBattle.ts`, `battle.ts`, `participants.ts`, `participantScope.ts`, `types.ts`, `engine.ts`, `effects.ts` and `hunter.ts`.
- Evidence and reporting in `src/game/engulfment.ts`, `runHistoryV2.ts` and `runHistoryV2Renderer.ts`.
- Development route in `src/main.tsx`, `src/dev/BattleIntegration.tsx`, `integratedFixtures.ts`, `BattleLab.tsx`, `BattlePreview.tsx`, `BattleFinish.tsx` and `kingdoms/KingdomLab.tsx`.
- Coverage and recording generator in `src/game/runBattle.test.ts` and `tests/battleIntegration.spec.ts`.

## Verification

Fresh Vitest baseline 1,966. Final 1,999 across 144 files, including 33 new engine cases. The matched ordinary payout test fixes physical outcomes because ordinary and participant RNG have independent addresses. Client and server builds and typecheck passed. Ten ordinary traces matched 1e727b7. Focused Chrome passed 13 journeys at 390 × 844 and 1280 × 800. Five recorded reruns passed at Standard speed. The interception test includes the upcoming Treasury preview. The Fairy test accounts for the AP spent healing.

```powershell
$d='artifacts/phase-5b6a'
npm run build
npx vitest run --maxWorkers 4
npx playwright test --output "$d/final-app"
npx playwright test --config playwright.worker.config.ts --timeout 180000 --output "$d/worker"
python docs/npc-battles/phase-5b2/verify-equivalence.py 1e727b7
$env:OUTPUT=$d
$env:REVIEW_URL='http://127.0.0.1:4008'
node docs/npc-battles/phase-5b5b3b/review.mjs
node docs/npc-battles/phase-5b5b3b/measure.mjs
$env:FILM_INTEGRATION='1'
npx playwright test tests/battleIntegration.spec.ts -g 'battle (chapter|retry|interceptLoss|interceptEscape|gold)$' --timeout 120000 --output "$d/recordings"
$env:FILM_INTEGRATION=$null
git diff --check
git diff --cached --check
python scripts/repo-size.py
```

Final application Playwright passed 589 of 589 in 28.7 minutes, including all 13 new journeys. The local Worker, cloud and Daily suite passed 36 of 36 in 3.5 minutes. Prior browser and Worker counts of 576 and 36 are the supplied baseline. Full runs include the multi-Chapter, ownership, controllers, archetypes, upgrades, AP, pressure, presentation and outcome suites. Six competitive scenarios (Flames, Police, Hunter, formation, pressure and long) matched command arrays, scores and outcomes at all three speeds across 18 runs. No staged or unstaged whitespace errors or new tracked binaries.

For the three phone links the recording run was repeated with a 390 × 844 initial Playwright context before video initialization. This gives portrait video instead of scaling into the default landscape recording. The shared development server used for verification had HMR disabled. Review browser tests exercise isolated run structures, not a live account or integrated cloud recovery.
