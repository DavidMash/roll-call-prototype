# Phase 5B.7D · Inferno battle powers

The existing Inferno upgrade cards, evaluation, claim allowances, history and deferral rules handle both powers. Only the next Quicken ID is eligible. Flurry is a single claim. The human loadout derives its powers from ordered permanent claim IDs at battle creation, with existing explicit lab overrides preserved. No additional mutable ownership record, slot or currency is required. Round rollback already snapshots the reward ledger. Legacy saves and ordinary runs omit the opt-in and retain revision 17.

| Power | Initial rarity | Recurring AP | Battle Right Hand factor |
| --- | --- | ---: | ---: |
| Quicken I | Uncommon | 2 | ×0.5 |
| II | Uncommon | 3 | ×0.25 |
| III | Rare | 4 | ×0.125 |
| IV | Rare | 5 | ×0.0625 |
| V | Legendary | 6 | ×0.03125 |
| Flurry | Rare | unchanged | unchanged |

These provisional rarities make entry easier and reserve Legendary for the last tier, following the existing upgrade convention. The catalog and shared weights live in `infernoRewards.ts`. Common/Uncommon/Rare/Legendary retain 45/35/15/5 weights, uniform selection within rarity, existing fallback, at most two cards per category and one Legendary. No extra rolls occur in ordinary runs.

The existing engine divides each positive Right Hand contribution after ordinary scoring by 2 to the tier power, rounding down with minimum one. Zero stays zero. Genuine Free Plays are classified individually. Flurry grants one AP once per turn for a positive manual contribution strictly below one tenth of the End Zone after Quicken. Adrenaline doubles recurring AP before Flurry. Ordinary scoring and NPC boards receive neither power.

## Review

Use [Quicken I or Flurry](http://localhost:4000/inferno-lab?powers=0), [II](http://localhost:4000/inferno-lab?powers=1), [III](http://localhost:4000/inferno-lab?powers=2), [IV](http://localhost:4000/inferno-lab?powers=3), [V plus Flurry](http://localhost:4000/inferno-lab?powers=4) or [maximum tier exclusion](http://localhost:4000/inferno-lab?powers=5). The parameter is the prior tier. Fixed seeds and staged earlier claims lead through real Chapter 2 evaluation, offer generation and acceptance. Reload between claims or during battle. Choose both powers on the two-claim screen and select Last Stand to start with 12 human AP. The review skips the gift, clears the opening Round and stages a Chapter 3 Police interception with the Wanderer. Last Stand starts Police at the diagnostic 10,000-point End Zone. Reset review clears the tab-local save.

Local screenshots · [Mobile](../../../artifacts/phase-5b7d/screenshots/flurry-390.png) · [Desktop](../../../artifacts/phase-5b7d/screenshots/offer-1280.png)

## Evidence

- Matched two-Sixes Pair plays against End Zone 100 scored 24, 12, 6, 3, 1 and 1 across tiers 0–V. Flurry first qualified at II. The positive floor compresses small hits at IV–V. Maximum normal and Last Stand turns can reach 7 and 13 actions. Monitor long turns during testing.
- Forty seeded reward sequences (`powers-study-0` through `-39`) used up to 16 generated single-claim screens, prioritizing Quicken, then Flurry, then the first card, stopping at empty offers or mandatory placement. Counts reaching I–V were 40, 40, 34, 21 and 4. Flurry reached 34. These measure reward access under a focused policy, excluding time to earn Deals. Use the V fixture for targeted testing. No combat tuning.
- 304 tests in 14 files and five Chrome journeys passed, including partial claims, local restoration, simulated cloud transfer, local Daily replay, checkpoints, retries, Rope, team AP, projections, Flames and existing reward flows. Ten ordinary comparison hashes matched Phase 5B.7C.5D. Typecheck and both production builds passed with the existing bundle size warning. Whitespace and repository inventory passed. No duplicate binaries. Full application Playwright and Worker suites deferred to the major integration milestone.
- Sequential monitoring peaked at 1,567 MiB workload private memory, with at least 9,676 MiB free RAM and 45,583 MiB commit headroom. Peak high local ports 229, TIME_WAIT 106. Existing Vite on port 4000, PID 8396, start 1797773580, measured 3,060 → 3,368 MiB private and 1,624 → 1,628 handles, one listener at both samples. Two samples cannot establish sustained growth.

## Registration and files

When competitive Guardians ship, enable `infernoRewards.competitivePowers` at trusted run creation for the applicable ruleset and matching Daily setup. Preserve earlier runs' pools and pin the new offer stream under the applicable replay revision. Route Guardian entries through the existing run battle factory. Verify the complete Chapter journey and deferred suites before release.

Changed under `src/game` are types, infernoRewards, effects, runBattle and infernoPowers.test. Under `src/dev/inferno` the files are fixture, InfernoLab, powers and PowerReview. Additional coverage lives in `src/cloud/cloudSync.test.ts` and `tests/infernoPowers.spec.ts`.

Run sequentially with fresh monitor labels in PowerShell.

```powershell
$m='docs/audits/memory-performance/monitor.py'
python $m powerbuild cmd.exe /d /c npm run build
python $m powerengine node node_modules/vitest/vitest.mjs run --maxWorkers=1 src/game/infernoPowers.test.ts --silent=false src/game/infernoRewards.test.ts src/game/chapterInferno.test.ts src/game/engulfment.test.ts src/game/battleUpgrades.test.ts src/game/battleFlames.test.ts src/game/teamSchedule.test.ts src/game/teamBattle.test.ts src/game/battlePersistence.test.ts src/game/runBattle.test.ts src/game/scoreProjection.test.ts src/game/persistence.test.ts src/game/battleStalemate.test.ts src/cloud/cloudSync.test.ts
python $m powerbrowser node node_modules/@playwright/test/cli.js test tests/infernoPowers.spec.ts tests/infernoRewards.spec.ts --workers 1 --trace off --output "artifacts/phase-5b7d/browser"
python $m powerordinarypack node_modules/@esbuild/win32-x64/esbuild.exe docs/npc-battles/phase-5b2/compare.ts --bundle --platform=node --outfile=artifacts/phase-5b7d/ordinary.cjs
python $m powerordinary node artifacts/phase-5b7d/ordinary.cjs
python $m powersize python scripts/repo-size.py
git diff --check
```
