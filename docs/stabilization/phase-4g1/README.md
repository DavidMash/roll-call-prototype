# Phase 4G.1 gameplay stabilization

## Final verification

| Check | Result |
| --- | --- |
| TypeScript and production client/server builds | Passed. Vite retains its existing chunk-size warning. |
| Full unit and integration suite | **1,591 passed** in 131 files, up from 1,557. |
| Dedicated Chapter engine regressions | **19 passed**, including all seven Kingdoms and Treasuries in one run. |
| Full application Playwright | **466 passed, zero failed** in 22.8 minutes. The original full baseline had 456 passes and six failures. |
| Isolated original browser failures | All six passed on repeated checks. Chameleon also passed twice with the cue-frame pixel check. |
| Local Worker, cloud and Daily suite | **35 passed** in 5.3 minutes, including multipart Daily upload. |
| Responsive and input coverage | Full suite passed at 320, 390, 430, 768 and 1280 px, including touch, keyboard and reduced motion. Native Roster drag-and-drop and the 390 px Item sale confirmation passed. |
| Whitespace check | `git diff --check` passed. |

The complete application suite ran against a frozen checkout of the final changes. The fresh Chapter regression failed against the original tree at the Hunter offer and passed on the corrected tree. The final joined run included all three Chapter journeys and the rendered Clockwork regression. No known stabilization failure remains. Phase 4G.2 can proceed separately.

## Chapter opening

On revision 15, a complete Free Play run with seed `4f-road-0` could clear Chapter 1, receive its Flame Gift, leave the Inferno and meet the Hunter. Clicking **Skip dialogue** then threw `Invalid Quest continuation.` The award, Inferno departure and character draw had already committed. Copying command 100's portable snapshot to a second repository succeeded. Copying command 101's newly generated Quest failed validation. After the correction, the same 258,126-byte snapshot imported in phase `quest`; commands 1, 51 and 100 also restored with the original wire sizes and destinations. The positive browser regression failed on the original checkout waiting for **Accept Quest**. [Original audit and reproduction](../../audits/phase-4f/verification.md)

The previous validator required a retained Camp for every Quest unless the contract explicitly resumed a Round payout. A Chapter-opening offer has no settlement continuation yet. Revision 15 correctly closes the final Camp before the Inferno. Earlier test setups often retained the old Camp and masked this mismatch. Saving and dispatching both validated the same state, explaining why refresh and the next command failed together.

The validator now checks opening contracts against the first Round of their own Chapter. Settlement still needs its pending payout or Camp. The engine's original action sequence owns Chapter initialization, character selection, map destination and opening rolls. The Hexer uses an immediate encounter and has no Quest contract to validate. An empty character draw takes the normal map route.

## Rewinder

Clockwork increments `clockworkRolls` on each Clockwork-controlled manual roll. It starts at zero. The old eligibility helper subtracted that counter from capacity, so a fresh Clockwork could consume Rewinder and a fully exhausted Clockwork could prevent activation. Restoration already reset the counter to zero. The helper now counts spent rolls, bounded by three per permanent level. The inventory UI and engine command share the same availability check. Other qualifying invocation-based effects store *remaining* uses and retain their existing deficit calculation. Cargo counters retain their existing separate rules.

## Browser investigations

| Reproduction | Cause | Regression assertion |
| --- | --- | --- |
| Dice Animation Tester loadouts | The expected byte count and SHA-256 identified a superseded Rive binary. | Compare the bytes fetched by Chrome with the checked-out authored asset. Verify the view-model contract, independent attachments and edited seven-Die loadout. |
| Chameleon sweep | The original seed now opens on three and changes the physical face's rank to one. A fixed-delay sample also allowed the animated sweep to obscure pips before the test read them. | Seed `chameleon-sweep-405` produces displayed ranks six, three, two, three through invocation and two rolls. Capture the old pips on the cue, then check the actual settled pixels, stable position, remaining uses and unchanged invocation roll ID. Exercise both speeds. |
| Large Straight | The mobile fixture projects seven 400 ms pip beats and six 600 ms effect, multiplier and final-score beats, totaling 6,400 ms. Its old 6,000 ms literal failed before the UI checks. | Lock both seeds to the current duration and advance the browser clock through each event, including interaction during the score flight. |
| Bust with one Life | The stale 1,496 fixture total disagreed with the finalized 1,654 in both the engine and UI. | Check the failed board against the committed Bust score, the final Life and terminal presentation. |
| Bust with two Lives | Same stale score, on the recovery path. | Check the committed score, remaining Life, input lock and recoverable Bust presentation. |
| Independent Rive cues | Instant playback merges the pre-final pip events; the test was looking for a per-Die score cue on a beat only present in Sequenced playback. | Use Sequenced for the physical scoring Die, Magnetic anchor and subject, Chameleon and Tank. The separate Instant tests still check the settled tally and rendered faces. |

## Permanent journeys and persistence

- `chapterContinuation.spec.ts` plays the audit's full Chapter from the Free Play button, including two Bust recoveries, Camp training, the Treasury, Merchant, conquest and Inferno. It refreshes the Hunter offer, accepts, enters the Round 7 map and plays a Hand. The fixture contains player commands, not a prepared save.
- Two additional browser journeys use a stronger initial build to keep the same production transitions practical. Seed `boundary-7` crosses an empty Chapter opening, then the Hexer. Seed `boundary-228` enters a Caravan contract, settles it, takes the Item reward, visits final Camp and the Inferno, then enters the Hunter encounter.
- Twelve generated engine journeys cross two consecutive Chapters and restore pending phases. Six additional cases transfer pending offers between two independent run repositories through the serialized cloud snapshot format, exercise accept **and** decline for Caravan, Collector and Hunter, reject a repeated decision and play the opening Hand.
- A seven-Chapter engine journey clears all seven Kingdoms and all seven Treasuries, alternating Merchant replacement purchases and departures. Existing feature suites exercise qualified Inferno sacrifices and reward placement, Hunter captures and Pelt delivery, Hexer Affliction, Camp transactions, failed contracts, Time Machine, Daily replay and the local Worker.
- Revision 15 and the persisted schema remain in use. No migration or repair path was added for damaged development saves. The repository README now records the policy for unreleased revisions.

## Evidence

[Hunter offer after the Inferno](media/hunter-offer.png) · [Restored offer](media/restored-offer.png) · [Round 7 with the active Hunt](media/opening-round.png) · [Exhausted Clockwork](media/clockwork-exhausted.png) · [Restored Clockwork](media/clockwork-restored.png) · [Six before Chameleon](media/chameleon-6-old-pips.png) · [Three after Chameleon](media/chameleon-3-scales-gone.png)

## Changed files

| Files | Purpose |
| --- | --- |
| `README.md` | Development-save policy. |
| `src/game/quests.ts`, `src/game/items.ts` | Quest continuation validation and Rewinder eligibility. |
| `src/game/items.test.ts`, `src/game/chapterContinuation.test.ts` | Counter, transaction, multi-Chapter and portable restoration regressions. |
| `tests/chapterContinuation.spec.ts`, `tests/fixtures/chapter-opening-hunter.json` | Fresh and generated browser journeys. |
| `tests/chapterInferno.spec.ts` | Carries an accepted Die sacrifice, reward claims, Flame Gift and investment into a playable Caravan contract. |
| `tests/browser.spec.ts`, `tests/caravanChapter.spec.ts` | Updated dormant Warden paths to use the current initial-Die action and accessible label, exercised by the two-Chapter Caravan journey. |
| `tests/diceAnimationTester.spec.ts`, `tests/handPlayback.spec.ts`, `tests/riveMainGame.spec.ts` | Rive asset/pixel checks, playback contracts, Bust and Clockwork restoration. |
| `docs/stabilization/phase-4g1/` | Findings and browser captures. |

## Reproduction and verification

From the repository root, using local services:

```powershell
npm run build
npm test -- --maxWorkers=4
npx vitest run src/game/chapterContinuation.test.ts src/game/items.test.ts
npx playwright test
npx playwright test chapterContinuation.spec.ts
npx playwright test --grep 'edits one-to-seven|authored Chameleon sweep|resolves in 6400|shows the failed board|independent instances' --workers=1 --repeat-each=2
npx playwright test --config playwright.worker.config.ts --timeout 600000
git diff --check
```

The unchanged audit commit was `950f0ee`. The whole original unit/integration suite also passed locally in a fresh, single-worker run (1,557 tests in 130 files). Its full baseline was 1,557 unit/integration passes, 456 browser passes and six failures, and 35 local Worker passes. The six browser failures, Chapter-opening exception and inverted Rewinder endpoints were reproduced in a separate unchanged checkout during this phase. During verification, overlapping Chrome runs, TypeScript builds and Vitest workers caused cases to exceed their unchanged 5-second budgets. An earlier four-worker run passed all 1,581 cases present at that point. The subsequent 1,591-case run had 14 case timeouts and no assertion mismatches. The final isolated run used the same ordinary deadlines and passed all 1,591 tests in 131 files.

### Review notes

The new browser journeys uncovered two issues in test drivers. The Dungeon exposes **Choose Active Die** for its initial unlock. Older drivers still searched for **Unlock Die**. The new Caravan journey exercises that action, and the two older drivers use the same current accessible labels. A recorded Manual Reroll can immediately follow a transition or playback. Reading whichever slots happen to be enabled at that instant can silently omit its intended selection. The shared browser driver now waits for the requested physical Die, reads the actual selection by stable ID, and clicks only the necessary changes.

The positive audit trace uses a fresh normal build. The shorter generated journeys use a stronger initial multiplier; they verify continuation and persistence rather than difficulty. The portable restore checks use local repositories, and the Worker uses local D1 and browser sessions. The balance observations from Phase 4F remain separate playtesting work.
