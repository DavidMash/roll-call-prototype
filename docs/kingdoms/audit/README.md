# Reproduce the kingdom audit

Run from the Roll Call checkout with its installed dependencies. These scripts are documentation tooling. They have no application entry point and do not seed a real run, write a save, contact a service or deploy anything.

## Engine comparisons

From PowerShell:

```powershell
$kingdomBundle = Join-Path ([System.IO.Path]::GetTempPath()) 'kingdom-4a-sim.cjs'
node -e "require('esbuild').buildSync({entryPoints:['docs/kingdoms/audit/simulate.ts'],bundle:true,platform:'node',format:'cjs',outfile:process.argv[1]})" $kingdomBundle
node $kingdomBundle docs/kingdoms/audit/matched.csv 4
node $kingdomBundle docs/kingdoms/audit/edges.csv 8 edges
python docs/kingdoms/audit/summarize.py
```

- [simulate.ts](simulate.ts) defines exact starting loadouts, training, seeds, policies and arms. The **ordinary** arm uses the same global Round with the Boss runtime omitted. **Goal** adds only the scheduled Goal modifier. **Mechanic** activates the runtime at the ordinary Goal. **Complete** enables both. Character selection and between-Round shopping are outside this experiment. The exact Revision 11 Goal helper is used. Synthetic Chapter fixtures can deliberately force a future unlock at an earlier position.
- [matched.csv](matched.csv) has one row per arm. Select all rows sharing boss, build, seed and policy to compare like with like. Numeric seed 0 denotes the public synthetic seed `kingdom-audit-0`. Outcomes are the engine's `roundSummary` (cleared) and `shop` (Bust, confirmed by the Round's Bust record). `action-cap` ends an experiment at 90 policy steps. `policy-stop` is available for an unsupported move; none occurred in the main sample. No retry is taken. A manual reroll action can spend multiple charges or none.
- `actions` counts policy steps, including Warden choice, manual plays and reroll decisions. The adaptive policy can arm Charge as part of the same decision. `manual` and `free` count recorded Hands; a scoring retrigger adds no Hand. `firstHand` identifies the first manual Hand. `score` is the terminal score from the finish event, or current score when censored. A retry Shop can already show a reset score. `walletAfterExitDelta` is the resulting balance change including payout or rollback, **not** an isolated toll. `discountedHands` counts bossFactor < 1, and `freeOnOpening` counts genuine opening Free Plays. No opening settled before the matched Goal substitution.
- [matched-summary.csv](matched-summary.csv) reports counts per encounter, build and policy. Ordinary controls recur across encounter blocks; never treat the rows as independent player observations. [summarize.py](summarize.py) checks that every block has exactly four arms.
- [edges.csv](edges.csv) contains a separate 176 attempts, pairing Crawler and ordinary rules on authored Scenario loadouts/Goals and varying the Warden opener. These rows are excluded from the main denominator.

## Historical analysis

[history.py](history.py) is an offline reader. For an **already authorized, private export**, run:

```powershell
python docs/kingdoms/audit/history.py $privateExportDirectory docs/kingdoms/audit
```

The input directory contains `index.json` and `run-0.json` through `run-(N-1).json`, in index order. Each archive uses the existing portable-history format (`session.state`, `session.coverage`, `chunks[].events`, `chunks[].action`). Private files are unnecessary to use the supplied results. They must stay outside source control.

The original retrieval used a read-only D1 query over `run_summary`, ordered by `created_at,run_id`, with fields `run_id,user_id,run_mode,archive_object_key,archive_hash,status,current_round,latest_event_seq`. Each indexed object was retrieved with R2 object **get**, and its SHA-256 compared with `archive_hash`. Notes came from the read-only fields `run_id,user_id,round,body,reaction` of `playtest_note`, ordered by `created_at,id`. A later snapshot is a new cohort. Neither index keys, raw feedback nor account/run identifiers are distributed here.

| Output | Interpretation |
|---|---|
| [history.csv](history.csv) | Rows for all encounters and each boss. Select **one** dimension at a time; dimensions overlap. `normal` = Free Play, `daily` = Daily, `scenario` = Scenario. Joint strata give mode / exact Chapter / rules revision / attempt. Stage bands are Chapters 1–2, 3–5 and 6+. The grouping uses archive slot because Daily can use the normal game engine. `firstFinished` excludes open attempts; `retriesPerVisit` divides by distinct run/global Round. Bust includes explicit Retreat; `retreats` is its subset here. Means/medians use finished attempts only; one-Hand clears count all genuine Hands, even automatic ones. |
| [effect-signals.csv](effect-signals.csv) | Number of emitted signals and distinct attempts containing each. Parent Hand side effects and separate Boss events are different representations and **must not be added**. `return_roll` is stronger evidence of Magician recovery than end-of-Round cleanup. A scored marked die is a proxy for exposure, not the value of a forgone activation. A penalty-free clear is not proof that the player ignored the rule. |
| [sensitivity.csv](sensitivity.csv) | Repeat the encounter totals after omitting the most represented account. Shows clustering without publishing an identifiable longitudinal record. |
| [economy.csv](economy.csv) | First observed clear payout per global Round, requiring all six in that run/Chapter. Four standard sources only. Values are mean Gold per completed Chapter; they exclude transactions such as purchases, sales, play-triggered Gold and uncompleted Chapters. |

## Baseline checks

```powershell
node node_modules/vitest/vitest.mjs run src/game/bossFairnessPatch.test.ts src/game/miniBosses.test.ts src/game/wardenRelease.test.ts src/game/chapters.test.ts src/game/goals.test.ts src/game/bossEncounterIntro.test.ts src/game/itemOfferConversions.test.ts src/game/hunter.test.ts src/game/infernoMeter.test.ts src/game/engulfment.test.ts
node node_modules/@playwright/test/cli.js test tests/bossProgression.spec.ts tests/miniBosses.spec.ts --output "$env:TEMP/phase4a-boss-browser-results"
git diff --exit-code HEAD -- . ':(exclude)docs/kingdoms/**'
git status --short --untracked-files=all
```

The existing browser setup starts a local Vite guest server on port 5174. Focused results on the audited checkout were 153 engine tests and 18 browser tests passing. No migration, full-suite certification or live balance change is part of this audit.
