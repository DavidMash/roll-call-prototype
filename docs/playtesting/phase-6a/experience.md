# Pacing, communication and technical review

## What the clock can establish

D1 first archive activity to last activity spans 68m 38.863s. Overall feedback was stored another 79.990s later. These timestamps include reading, typing, thinking, waiting and possible interruptions. Neither active minutes nor idle minutes can be isolated. Note timestamps below are server receipt anchors, rounded down to seconds.

| Bracket ET | Interval | Includes |
| --- | --- | --- |
| 18:55:02–19:07:18 | 12:16 | First five clears, Camps, Merchant, previews and writing |
| 19:07:18–19:12:33 | 5:15 | A79–108 preparation through Horatio and note |
| 19:14:14–19:16:50 | 2:36 | Three Inferno screens and three comments, just two new committed actions |
| 19:16:50–19:21:00 | 4:10 | C1 investment through first C2 Camp note |
| 19:24:08–19:28:06 | 3:58 | Before Mint to after, including Camp, three comments |
| 19:33:02–19:39:44 | 6:42 | A220–265 Camp, Magnus and delivery |
| 19:39:44–19:41:33 | 1:49 | Same action 265, separate comments |
| 19:44:54–20:03:41 | 18:47 | Closing C2 through both R17 failures |

C1 boundary A122 falls between minutes 21:48 and 25:58. A295 follows the minute 49:52 note, so C2 spans at least about 24 minutes and C3 at most about 19. Approximate bounds assume prompt note submission. The note at A63 followed by another A63 about 27 seconds later is another reason not to infer slowness from wall time. Screens, map time, menu dwell, skips, speed changes, individual roll durations, reload counts and individual combat durations are not recorded. A missing note is not evidence of smoothness.

## What made it feel both slow and rushed

The game repeatedly asks for a new mental model, then quickly removes the result of the decision. Counts include 49 shop stage changes, seven backs, 20 Forge ingredient actions, 29 Training buys and 27 stokes. Fourteen stokes were 1G, eleven were 5G. A336–342 alone took seven commits for 34 Gold. The 44 battle moves include five enemy rerolls. These are action counts, not click counts. Give the outcome a stable place while trimming repeated explanation. Adding a Continue screen to every exchange would make the break-length problem worse.

A beginner needs to see the current aim, cost and consequence. Someone who knows the rules wants to inspect a special case without sitting through a repeated introduction. The same short, persistent transaction result helps both. No need to soften Chapter 1 or script rolls. It had four ordinary wins on four attempts but two close finishes and ten Hands on R2.

## Independent finding I01 · Mint identity mismatch · P1

At A165, the exact N12 anchor, the Golden Die in slot three is called Die #8 by the Mint. The permanent ID is legitimate data but it disagrees with the tray. src/game/effects.ts 2256–2271 credits the extra Die by ID. src/game/treasuries.ts 104–125 builds text from that raw ID. src/components/BossPanel.tsx 21,46 consumes that text. src/components/Die.tsx 67 uses one-based Roster position. This is a confirmed label inconsistency. It could compound N11–12 but cannot establish that this is what the player noticed.

| Action | Mint ID shown | Tray Die | Face | Gain | Pending |
| --- | --- | --- | --- | --- | --- |
| 164 | 3 | 4 | 4 | 3 | 3 |
| 165 | 8 | 3 | 4 | 3 | 6 |
| 168 | 8 | 3 | 1 | 1 | 7 |
| 172 | 1 | 2 | 6 | 10 | 17 |

All four labels diverge. An extra roll shares a batch with ordinary post-Hand rolls. Only the nominated extra Die pays. 17 plus 15 base, 5 Round and 2 interest gives a 39 Gold settlement. Three Golden gains bring the net to 42. A payout error is unsupported. The current progress text already reports a gain. The feedback shows why text alone was insufficient.

## Map evidence

Reconstructed through src/game/worldMap.ts and src/components/WorldMap.tsx. Each step spans 52 units on a 560-square viewBox, with 72-unit margins. The nine integer positions include both edges. There are eight intervals. Scenery is placed in continuous space and is not constrained to the marker lattice.

| Kingdom | Edge | Groups | Six coordinates, in order |
| --- | --- | --- | --- |
| Clockwork | Foothills | 31 | (0,0) (0,2) (0,5) (4,5) (6,5) (8,8) |
| Militant | Riverside | 30 | (0,0) (5,0) (5,5) (7,4) (6,8) (8,8) |
| Corrupted | Village | 30 | (0,0) (1,3) (4,3) (2,5) (6,5) (8,8) |

At A191 only the first three Militant connections had been traveled. Two maximal axis-aligned stretches and one short diagonal are poor cues for the grid. Keep the geography. Compare fewer groups on this same route before deciding on scale. No screenshot, device dimensions or pixel sampling exist for this session.

## Other presentation and technical findings

- N19a is supported by deterministic state transitions and the missing delayed-spend target. The 45G action changes 95→50, investment 0→45, same operation. A normal large transfer has a 400 ms flight and up to 750 ms nominal burst window. The closing view replaces the slider immediately. Actual frame duration, skip or cancellation unknown. Reduced motion can snap. Protect animation continuity without changing commitment.
- At A265 the verified state is already specialOffer. A263 opened the return, A264 reviewed it. A successful handover lacks a dedicated reply in the component branch. That makes “maybe I missed it” a reasonable reaction.
- No crash, softlock, repeated payment, stale NPC command, mismatched Score or unexplained Heart loss was established. The matching archive establishes a recoverable terminal state. It cannot rule out client-side trouble. No device trace, rendered frames, button rejection history, preview values, memory samples, network timing, or complete save-size series. No basis for inferring incorrect Rive faces, mobile clipping, sync latency or a memory leak. The bounded debug trace truncated at R8, as designed. It retained the three checkpoint markers.
- The terminal archive was 1,141,950 bytes. This single snapshot does not establish a growth curve or transfer size. Offline replay costs in methodology.md include extra alternatives and must not be presented as player performance.
