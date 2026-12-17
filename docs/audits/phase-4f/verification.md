# Verification and review material

## Fresh baseline

All checks used the local revision-15 tree at `950f0eeb3332179ec2a1309a3e28efbc3df8673d`. The working tree was clean, on main, 14 commits ahead of the local tracking ref. Builds, browser tests and simulated cloud verification ran in a disposable local checkout. External account access and deployment were unnecessary.

| Check | Result |
|---|---|
| TypeScript and production client/server build | Passed. Vite reported a chunk above its 500 kB warning threshold. |
| Full unit/integration suite | **1,557 passed**, 130 files, 86.95 seconds. |
| Full application Playwright | **456 passed, 6 failed** out of 462 in 11.7 minutes. |
| Independent single-worker failure reproduction | Same **6 failures**. The neighboring 6,400ms Large Straight parameter passed. |
| Local Worker/portable cloud/Daily suite | **35 passed** in 7.8 minutes, extended 600-second case timeout. Multipart Daily upload passed. |
| Separate fresh player journey | **Reproduced P0** in real Chrome after playing the entire first Chapter. The audit test passes by detecting the expected application exception. It is additional to the 462 baseline tests. |
| Portable two-device reproduction | At command 100 the local destination imported the exported snapshot. At 101 it rejected the naturally created Quest. [Wire sizes and error](boundary.jsonl) |
| Restored 390px keyboard journey | Reproduced P0 from the last valid Inferno closing state with reduced motion. [Screenshot](media/restored-hunter-390.png) · [driver](restored.spec.ts) |
| Rewinder/Clockwork | Confirmed reversed eligibility on the two endpoints in a single-effect Roster. [Four counter states](rewinder.jsonl) |
| Controlled Chapter-opening probes | Of 105 six-Round fixtures, **55** produced ordinary Quest contracts in the next Chapter. Following the selected offer failed in all 55 (25 Caravan, 20 Collector, 10 Hunter). These include repeated policies/seeds and are not 55 independent frequency observations. |

The unchanged native drag-and-drop collection case passed. The 390px Item sale confirmation passed in this full run. The audit's first extra fresh-browser driver stalled at a Bust because it omitted the visible Continue action. The corrected driver clicked Continue and reached the Chapter 2 failure. That initial driver failure is separate from the six application failures.

## Exact recurring browser failures

| Test location | Classification and evidence | Response |
|---|---|---|
| tests/diceAnimationTester.spec.ts:308 | **Obsolete test expectation.** The test reads the actual Rive file; it expects 244,513 bytes and an older SHA-256. The shipped file is 300,669 bytes, digest BE8AC7D67D70A93C9A28DC3CF58EB45FEA44B4E8198EA031E2B9EB7AE77D9880. Failure precedes loadout assertions. | Verify asset provenance and test actual authoring contract/loadout independently of pinning an artifact. |
| tests/diceAnimationTester.spec.ts:499 | **Obsolete seeded precondition.** The test expects six opening pips before executing its sweep. The rendered pattern is three. An isolated diagnostic read initialFace=3 and targetFace=3 on that Die. | Establish the intended six-to-three starting condition explicitly; still assert both pre/post pixels. The failing test gives no evidence about the sweep itself. |
| tests/handPlayback.spec.ts:81 (6000ms case) | **Incorrect or obsolete expectation for current event schedule.** The deterministic sum of playback delays is 6,400ms before a browser interaction occurs. The alternate seed's 6,400ms case passes. Wall-clock timeout changes cannot resolve this. | Review the extra 400ms beat against intended timing, then verify input is available during the actual flight. |
| tests/handPlayback.spec.ts:259 (one Life) | **Obsolete score expectation.** The test sees the Bust pulse, then expects 1,496 while the display reads 1,654. Independent dispatch of the exact fixture yields finalized score and bust.score both 1,654. | Assert rendered score against committed engine score; retain the failed-Board-before-Bust and input-lock checks. |
| tests/handPlayback.spec.ts:259 (two Lives) | **Obsolete score expectation.** Same deterministic 1,654 at both engine and UI, with a remaining Life. | Preserve separate recoverable and terminal Bust coverage. [Engine fixture](bust.ts) |
| tests/riveMainGame.spec.ts:202 | **Obsolete speed-mode precondition for the first cue assertion.** The test requests Instant playback. In the identical engine fixture, Instant collapses pre-final pip events into one score breakdown, whereas Sequenced exposes DIE_PIPS_RESOLVED for Die 0. That is the event which adds triggerScoreAnimation in src/RiveDice.tsx. The missing cue persisted after an additional 1.5s. Later Magnetic, Chameleon and Tank assertions do not execute. [Projection probe](playback.jsonl) | Run targeted scoring-cue assertions under Sequenced; verify Instant separately against its settled tally. The later effect-specific assertions still require independent verification. |

## Browser review

| Evidence | What it documents |
|---|---|
| [First Hand](media/first-hand.png) | Ordinary fresh desktop Free Play with the scorecard, roster and action. |
| [Chapter 2 encounter](media/chapter-two.png) · [17-second boundary recording](media/chapter-boundary.webm) · [full journey](media/chapter-one.webm) | After the first Inferno, the Hunter encounter is reached. Advancing dialogue invokes the failing engine action. The full recording includes the Treasury, Merchant, Camp, two recoveries and conquest. |
| [320px Merchant](media/visit-320.png) · [768px](media/visit-768.png) · [1280px](media/visit-1280.png) | Fixture stock and prices at three widths; mobile rows versus desktop cards. |
| [390px active contract](media/active-contract-390.png) · [430px Caravan offer](media/shipment-430.png) | Amounts, cargo preview, status and action area in compact layouts. |

The responsive samples come from the current automated browser suite. The fresh journey used default presentation and default Tips in an empty desktop Chrome context. No participant performed a moderated playtest. A screenshot of the first entrance frame alone does not establish the outcome; the [command trace](natural.jsonl.repro.json), browser error stack and portable restore result establish the failure.

## Reproduce locally

Run from the repository root in a disposable checkout with the pinned dependencies. Browser tests and Worker verification use local services. The following commands do not require a production account.

```powershell
npm run build
npm test
npx playwright test
npx playwright test --config playwright.worker.config.ts --timeout 600000
npx playwright test diceAnimationTester.spec.ts:308 diceAnimationTester.spec.ts:499 handPlayback.spec.ts:81 handPlayback.spec.ts:259 riveMainGame.spec.ts:202 --workers=1
```

For the audit studies, regenerate outputs only if new measurements are desired. These commands write into the audit directory and the local temporary directory.

```powershell
$audit = 'docs/audits/phase-4f'
node "$audit/matched.mjs"
node "$audit/harvest.mjs"
node "$audit/trial-events.mjs"
node "$audit/sensitivity.mjs"
foreach ($name in 'journeys','probe','boundary','bust','playback','rewinder') {
  npx esbuild "$audit/$name.ts" --bundle --platform=node "--outfile=$env:TEMP/rollcall-4f-$name.cjs"
}
foreach ($mode in 'natural','milestones','matrix','endurance') {
  node "$env:TEMP/rollcall-4f-journeys.cjs" "$audit/$mode.jsonl" $mode
}
node "$env:TEMP/rollcall-4f-bust.cjs"
node "$env:TEMP/rollcall-4f-rewinder.cjs"
node "$env:TEMP/rollcall-4f-playback.cjs"
node "$env:TEMP/rollcall-4f-boundary.cjs" "$audit/natural.jsonl.repro.json"
node "$env:TEMP/rollcall-4f-probe.cjs" "$audit/natural.jsonl.repro.json"
python "$audit/summarize.py"
```

The probe and boundary commands print JSON to stdout; the captured executions are in [probe.json](probe.json) and [boundary.jsonl](boundary.jsonl). The table generator reads those stored results. Use UTF-8 when saving replacement stdout on Windows. Threshold sensitivities adapt only the earlier *model* entry point. The shorter Harvest target scales the already calculated Goal by 5/6 after opening resolution. No application modules or test expectations are patched by these studies.

For the UI reproduction, copy [fresh.spec.ts](fresh.spec.ts) into the **test directory of the disposable checkout**, set `RC4F_TRACE` to the absolute path of [the recorded commands](natural.jsonl.repro.json) and `RC4F_MEDIA` to an existing temporary directory, then run `npx playwright test fresh.spec.ts --workers=1`. The local test Vite server enables guest play. The recording uses an isolated empty browser context. Keep the historical fixtures and production tests intact.
