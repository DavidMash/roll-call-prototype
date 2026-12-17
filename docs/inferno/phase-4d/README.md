# The Chapter-ending Inferno

## Playing revision 15

Clear the Final Trial, collect its payout, settle any Chapter Quest, and finish collecting its Item rewards. The final Camp then opens. Training, Die sales, Forging, existing Flame investment, and Camp-only Items use their ordinary rules. **Meet the Inferno** ends the Camp visit. Discount Card expires on departure. A Die purchase from this Camp still counts for Punch Card on the next opening Round.

1. Advance or skip the greeting. When the player has Flames, the Inferno shows one performance meter for the completed kingdom.
2. A qualifying player can accept or decline one frozen Deal. Acceptance settles the requested assets and permanent multiplier, followed by the existing one-, two-, or three-claim Inferno reward flow.
3. The Inferno offers the standard Flame Gift from the eligible pool after the Deal and its rewards. The player can take a Flame, replace one when all slots are occupied, or skip.
4. A player who takes a Flame and has spendable Gold can invest in that specific new instance. Completing its 100G investment makes a Bonfire and awards the established 10 Temper. The closing line leads directly to the next Chapter introduction, character opportunity, map and opening roll.

The first ordinary kingdom introduces the Inferno and the Flame Gift. A player without a Flame bypasses the meter. Declining preserves the build and leaves the following Chapter eligible to qualify.

## Evidence and ownership

The first successful Final Trial payout stores the Chapter's final scoring-event sequence number in its existing lifecycle record. The resolver reads the canonical history up to that number. It selects the first surviving clear of each global Round within that Chapter. Bust and retreat use the existing timeline classifier. Earlier Time Machine branches retain credit for successful clears. Later clears cannot extend the captured window. The runtime ledger retains all events in the current Chapter horizon.

The existing evaluator attributes realized contributions to stable Flame instances. It excludes removed score packages and scores preceding the last Burn It Down for an attempt, preserves Charge counterfactual attribution and score weights, and aggregates the six Round multipliers geometrically. Completing a Bonfire at Camp leaves the recorded Hands as played. Qualification still requires at least three evidence Rounds and ×15 perceived power. The existing subset selection, Die interest, thresholds, six tiers and rewards apply.

The offer is built from eligible assets still owned **after** Quest settlement and Camp. Surrendered or sold Dice cannot be requested. Acceptance checks stable Flame identities and current Die ownership again before committing. The meter retains discovered checkpoints between meetings. Cosmetic dialogue reads existing Chapter, Quest, Hexer and Lives facts. Its greeting key is fixed at entry and consumes zero gameplay RNG.

## Recovery and historical rules

Revision 15 stores the visit stage, Chapter, greeting, acquired Flame identity when applicable, and the lifecycle's evidence boundary and completion flag. Existing meter, Deal, pending reward and Flame selection records retain their own data. Commands during a visit carry the expected action ordinal. Stale confirmations and repeated submissions are rejected before settlement. The existing Gold and Temper ledgers record investment and Bonfire creation. Chapter Inferno history records distinguish arrival, evaluation, decline, Gift and completion.

Reload resumes the authoritative decision. Transient dialogue line position, an unconfirmed slider amount and an open replacement picker may reset. Their underlying offers, resources and ownership persist. Local saves, IndexedDB, portable cloud saves and Daily replay use the existing envelopes. Older rulesets retain rolling per-Round evaluations, rejection cooldowns, Lure ownership and activation, and the earlier Flame placement in the Chapter. Revision 15's ordinary Item pool contains 20 types. Pelt is Quest-exclusive. Both retired Lures remain decodable.

## Local fixtures

Run `npm run dev` and open [the Inferno lab](http://127.0.0.1:5173/inferno-lab). Each preset starts an isolated run in memory. Restart reloads that preset. The lab uses the same resolver, Deal, reward, Gift and investment screens as gameplay.

| Scene query | What to try |
| --- | --- |
| `?scene=first` | Skip or advance the first greeting, choose a Gift and invest. |
| `?scene=weak` | Inspect the meter below qualification. |
| `?scene=tier1` through `tier6` | Accept or decline. Tier 6 allows three independent claims. |
| `?scene=partialRewards` or `rewardPlacement` | Resume after the first tier-six claim, or choose a Die to replace for a pending curated reward. |
| `?scene=die` or `multiple` | Inspect a Deal requesting a valuable stored Die or multiple Flames. |
| `?scene=full` | Decline, select a Gift, cancel replacement, then replace a Flame and stoke its successor. |
| `?scene=poor` or `bonfire` | Compare zero Gold with enough Gold to immediately complete a Bonfire. |
| `?scene=collector` | Hand over or keep the Collector specimen. Resolve rewards, leave final Camp, and compare the resulting sacrifice request. |
| `?scene=finalCamp` | Sell the stored Die before leaving Camp. Compare the resulting Deal with the Die preset. |
| `?scene=rewind` | Use Time Machine at final Camp to return to the Chapter's first Round. |
| `?scene=late` | Preview a later-Chapter greeting. |

## Visual review

[First visit on a phone](review/first-visit.webm) · [Accepted Deal through the next Chapter encounter](review/accepted-deal.webm) · [390 px introduction](review/390-intro.png) · [390 px Gift](review/390-gift.png) · [desktop Gift](review/1280-gift.png) · [Deal and requested Die](review/deal.png) · [Inferno rewards](review/rewards.png).

Investment previews are available at [320](review/320-investment.png), [390](review/390-investment.png), [430](review/430-investment.png), [768](review/768-investment.png) and [1280 px](review/1280-investment.png).

## Balance comparison

[The reproducible study](study.ts) evaluates 3,000 paired seeds through Chapter 12. It imports the game's addressed RNG, geometric power calculation, Interest curve, tier thresholds and multiplier factors. Each seed supplies the same build strength and per-Round variation across regimes. Chapter 1 has no Flame. The fixed-history comparison models one representative Flame and no qualifying additional Die. Historical declines block the next three evaluations. The Lure sensitivity assumes one perfectly timed historical Lure per run.

| Policy | Deals per run | Mean first qualifying Chapter | Tier 1 / 2 / 3 / 4 / 5 / 6 share (%) |
| --- | ---: | ---: | --- |
| Historical, decline | 12.56 | 4.06 | 26 / 19 / 20 / 17 / 12 / 5 |
| Historical, decline with one Lure | 13.30 | 2.93 | 30 / 18 / 19 / 16 / 11 / 5 |
| Chapter-end, decline | 8.27 | 4.36 | 20 / 20 / 20 / 19 / 14 / 7 |
| Historical, always accept | 6.27 | 4.15 | 86 / 14 / <1 / 0 / 0 / 0 |
| Chapter-end, always accept | 6.12 | 4.46 | 38 / 33 / 20 / 7 / 1 / <1 |
| Chapter-end, accept with stronger replacement Flames | 6.89 | 3.81 | 33 / 32 / 23 / 10 / 2 / <1 |

On identical unspent builds, 4.84% of post-first Chapters qualified at some point mid-Chapter and finished below threshold. All synthetic seeds qualified by Chapter 12. The historical cadence favored locking in an early low-tier Deal. Waiting until Chapter end produced fewer offers and more developed Flame performances.

The always-accept rows model loss of the scoring asset, replacement at Chapter end, and a twelve-Round ramp to its full contribution. The investment sensitivity multiplies realized power by 1.3. This is an assumption about a stronger build. Actual effects scale individually. Mean log10 cumulative earned multiplier was 7.48 under historical acceptance, 7.91 under Chapter-end acceptance and 9.02 in the investment sensitivity. These figures describe a counterfactual with no attrition, no progression feedback from earned multipliers, and no model of player spending. For Phase 4E, compare first qualification, missed short-lived peaks and high-tier completion in actual surviving runs before changing the ×15 threshold.

To reproduce with the checkout's dependencies, run these commands from the repository root.

```powershell
node -e "require('esbuild').buildSync({entryPoints:['docs/inferno/phase-4d/study.ts'],bundle:true,platform:'node',outfile:require('path').join(require('os').tmpdir(),'rc-inferno-study.cjs')})"
node (Join-Path ([IO.Path]::GetTempPath()) 'rc-inferno-study.cjs')
```

## Verification

| Check | Result |
| --- | --- |
| Typecheck and production client/server build | Passed |
| Full unit and integration suite | 1,547 passed across 129 files. The unchanged checkout passed 1,527. |
| Local Worker and cloud suite | 35 passed, including restoration of the new Flame and its committed 100G investment on a second device. |
| Dedicated Chapter Inferno browser suite | All six passed. Coverage includes 320, 390, 430, 768 and 1280 px, touch, keyboard, reduced motion, restoration, inspection and accepting a Deal with an additional Die. |
| Full application browser suite | 449 passed, seven failed in the full invocation. The obsolete 21-Item catalog assertion was corrected and passed on rerun. The other six reproduced on the unchanged checkout. |
| Complete ordinary Chapter | Passed through six clears, Treasury, Merchant, final Camp, Inferno, Gift, investment and the next Chapter introduction. |

The fresh browser baseline at `bd69a5c` was 438 passed and 12 failed. The six failures common to both full runs were the two Dice Animation Tester cases (forged loadout and Chameleon sweep), the Large Straight playback timing case, the one-Life and two-Life Bust presentation cases, and the multi-effect Rive targeting case. The other six baseline failures passed in the Phase 4D run. The final catalog check covers four targeted and sixteen non-targeted ordinary Items and verifies the identities of the three excluded entries.

## Changed files

- `server/dailyRunVerifier.test.ts`
- `src/App.tsx`
- `src/components/ChapterInferno.tsx`
- `src/components/FlameSelectionScreen.tsx`
- `src/components/InfernoEvaluationScreen.tsx`
- `src/components/InfernoMeterScreen.tsx`
- `src/components/InfernoRewardScreen.tsx`
- `src/components/ItemInventory.test.tsx`
- `src/components/ShopScreen.tsx`
- `src/dev/characters/hunterFixtures.ts`
- `src/dev/characters/questFixtures.ts`
- `src/dev/inferno/InfernoLab.tsx`
- `src/dev/inferno/fixture.ts`
- `src/dev/kingdoms/KingdomLab.tsx`
- `src/game/chapterHexer.test.ts`
- `src/game/chapterInferno.test.ts`
- `src/game/chapters.ts`
- `src/game/collector.test.ts`
- `src/game/diceInventory.test.ts`
- `src/game/effects.ts`
- `src/game/engine.ts`
- `src/game/engulfment.ts`
- `src/game/hunter.test.ts`
- `src/game/infernoDialogue.ts`
- `src/game/infernoMeter.test.ts`
- `src/game/itemAcquisition.test.ts`
- `src/game/itemSelling.test.ts`
- `src/game/items.test.ts`
- `src/game/items.ts`
- `src/game/merchant.ts`
- `src/game/persistence.ts`
- `src/game/roundSummary.test.ts`
- `src/game/rulesRevision.ts`
- `src/game/runHistoryV2.ts`
- `src/game/runHistoryV2Export.ts`
- `src/game/runHistoryV2Renderer.ts`
- `src/game/runRepository.test.ts`
- `src/game/telemetry.ts`
- `src/game/types.ts`
- `src/main.tsx`
- `src/styles.css`
- `tests-worker/cloudflareWorker.spec.ts`
- `tests/camp.spec.ts`
- `tests/caravanChapter.spec.ts`
- `tests/chapterInferno.spec.ts`
- `tests/itemInventory.spec.ts`
- `tests/kingdoms.spec.ts`

The study, review media and this implementation record are under `docs/inferno/phase-4d/`.
