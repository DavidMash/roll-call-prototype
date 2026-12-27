# Playback, cancellation and outcomes

## Why the menu disagrees with itself

uiSettings.ts persists roll-call:game-speed as sequenced or instant. Legacy normal and fast parse to sequenced. App can override via speed in the query and changePreference. GameMenu in TopHud swaps those two options for Standard, Accelerated and Instant when given battleSpeed. BattlePreview:1029 maps **both** Standard and Accelerated back to sequenced. KingTrial passes only an instant boolean. AlliedStage initializes local speed from that boolean and instant/fast query options. A later encounter cannot recover the accelerated distinction. BattleLab independently supports the speed query and its own state. No independent durable Accelerated setting was found.

The deeper inconsistency is in useGame:42. handPlayback.usesSequencedPlayback forces PLAY, MANUAL_REROLL and ACTIVATE_LIGHTNING_STRIKE to sequenced even when preferredSpeed is instant. A2261 under Instant showed the normal transfer and a DICE_REROLL_STARTED write. Campaign battles drop those frames. This distinction explains both the felt timing and the reliability difference.

## Schedule and cancellation inventory

|Owner|Clock or gate|What cancellation means|
|---|---|---|
|game/playback, config|350 ms sequenced tick, 200 ms Die PIPS, 1,000 ms breakdown, 420 ms summary jump, 720/420 ms refresh|Find the next presented event or checkpoint, never dispatch again.|
|useGame, handPlayback|Project scoring and manual roll order, barrier at a decision or map, setTimeout cleanup by effect|Skip finds summary, boundary or refresh. A repeated Skip must not restart the hold. The outcome branch may advance immediately.|
|riveDicePresentation, useOpeningThrowPlayback|Expand physical cues. nextRiveInstantEventIndex retains Rive events and adjacent states on animation frames for other Instant actions. Reduced tick ceiling 160 ms with separate repair and breakdown rules.|Keep the final face even when intermediate frames are dropped. Dispose pending opening frames and ignore stale completions.|
|ScoreResolution, ScoreContributionFlight, RoundScoreTransfer|CSS formula merge, measured tile travel, contribution overlays, pending score and goal pulse|Skip, reduced motion and Instant select direct paths. Outcome completion owns advancement. A transfer is never a spending signal.|
|App currency transfers, investment and inventory|Source and destination measurements around accepted transactions|Preserve mounted targets, resolve once on cancellation. A reopened screen must never pay again.|
|AlliedStage, battleScoring|Frames from projectHandEvents. Launch before the action when paid and animated. beatMs and impact hold, 600 ms × rate differential interpolation.|Skip replaces playback with empty frames and no launch. Changing speed after queue construction can instead drain retained frames. Hidden or paused scenes gate advancement.|
|battlePresentation.usePresentation, battleEnergy, BattleFinish|Actor focus, calls, intent, entry, hover, payment, exhaustion and result beats. Accelerated generally ×0.42, turn banners ×0.4. NPC anticipation varies by action and controller.|Entry Skip advances to live. It is separate from scoring Skip. Pause, visibility and turn sequence must also gate worker replies. Reduced motion suppresses travel and impact without changing AP.|
|KingTrial, Guardian, EncounterIntro, RunMapTransition|Campaign introductions, map arrival, cinematic and pending battle barriers|Preserve explicit decisions and prevent an advance tap from activating the next screen. No universal speed scaling of decision windows.|

## Returning PIPS and MULT rectangles · N004

ScoreResolution derives merging solely from scorePresentation(event). Its layout effect measures offsets on event ID and merge state. styles.css score-tile-merge reaches opacity zero by 56% and holds through 100% with fill mode both. The row itself stays mounted while score exists. Removing is-merging on a subsequent nonfinal handScore can expose base tiles again. A new Free Play legitimately starts another formula. A stale callback or remount could look similar, but no capture proves which occurred at R4 A42. There is no independent ScoreBox timer to cancel. The reconstructed A2261 win and Skip did not establish a duplicate score. Do not hide every subsequent formula.

Next test the exact R4 command at frame cadence. Record event ID, root Play, Free Play index, formula node identity, computed opacity, merge class, transfer completion and queue index. Fail only when the completed package's stale tiles become visible again without a new scoring stage. Include Skip during pullback and transfer. Check that one score and one resource receipt still commit.

## Proposed contract

One stored Standard / Accelerated / Instant preference. Read old sequenced as Standard and keep existing Instant. Preserve the current cinematic Standard battle schedule. Apply the existing battle rate as a comparison starting point for ordinary Accelerated, subject to reading tests. Instant should land in the same state without mandatory intermediate motion. Resolve final-face correctness first. Keep reduced motion orthogonal, with readable static outcomes and no mandatory extra clicks.

Reserve one Skip location within the existing header or resolution footprint. Keep geometry fixed when unavailable, remove disabled targets from focus and guard release clicks through the next decision. Do not remove the shortcut. Share one cancellation completion contract with a scoped generation, projected final board, spent resources and outstanding settlement acknowledgments. Preserve staggered PIPS, bonus contributions, MULT, XMULT, Charge, AP energy, retriggers and genuine Free Plays on uninterrupted playback. No shared megatimer.
