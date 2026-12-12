# Roll Call — New player experience overhaul plan

Investigation and design for the public playtest · December 12, 2026 · Awaiting review

## A. Executive summary

The tester cleared round 1, trained three hands in the first Shop, recovered from a failed boss attempt and reached chapter 2. The clearest barrier is deciding what to do *before* committing. Three ones can represent different hands, a reroll is useful while a scoring hand is still available, and a reward can reference Charge several rounds before the player can use it. The interface already knows the selected hand, cost and reward. Putting that information at the decision would teach more than another introductory screen.

Two defects warrant attention before inviting more players. The first Shop and boss Tips vanish during the Shop’s automatic exit unlock, and the Buy button obscures the Conjoined die’s attachment. Both reproduced locally from the tester’s action sequence. Reward presentation is a third barrier. Round 1 describes a currency the player did not earn, round 4 highlights zero gains, and the boss introduction omits a bonus the player actually receives. The proposed changes preserve hand selection, risk-taking, reward odds and the pace at which an experienced player can act.

**Evidence and scope.** The requested Google login matched one account on the deployed Worker’s remote `DB` binding, database `roll-call-staging`. The same configuration sets the public base URL to `rollcallinferno.com` and binds `roll-call-staging-snapshots`. The remote D1 inventory contained one Roll Call–named database. I queried D1 with SELECTs and fetched the referenced private R2 archive with GET. Its SHA-256 matched the complete digest in D1 (prefix `dc3de6c205b24d48`). I replayed all 109 recorded actions locally against checkout `d432f8a`, then examined selected screens in disposable local Chrome contexts. The archived game version is `0.1.0`. It does not identify a deployment commit.

| Account and run evidence | Result |
| --- | --- |
| Account and sign-in | Requested Google account created Dec 11 at 8:33:59 p.m. EST. One retained authentication session, reporting Windows. Welcome dismissal recorded. |
| Archive | Free Play, `roll-1qgbsud-asj2cp:185e32ed-752c-4b7f-96dc-d8c3b3af9a10`. First indexed 8:35:07 p.m., last archived 9:19:39 p.m. EST. |
| Last committed state | Active in round 7 after clearing round 6, action 109, history sequence 268. The active-save pointer agrees, revision 108. |
| Feedback reconciliation | All dates, all scopes and all modes for the account yielded **10 notes, 10 unique IDs, 1 run**. Looking up notes by the account’s archived runs yielded the same inventory. All ten are mid-run text, with no reaction selected. Zero overall or reaction-only notes. |
| Guidance and display | Tips enabled, 15 distinct seen keys. Saved preferences were normal speed, animated dice and pips. The client marks a Tip seen on display. D1 timestamps its first successful merge, which can occur later. The archive cannot establish reading time, clicks on Got It, viewport size, or which preview the tester inspected. |

**How the records fit together.** Opening Add a playtest note captures a UUID, run ID, round, screen and latest committed action in `src/App.tsx`. `PlaytestNoteDialog.tsx` submits that context with the text or reaction. `EndRunFeedback.tsx` uses the same route with overall scope and null anchors. `src/cloud/cloudApi.ts` retries an ownership miss after ensuring the run is archived. `server/accountApi.ts` authenticates submissions to `/api/playtest-notes` and restricts the Run Explorer endpoints to admins. `worker/r2RunArchiveStore.ts` checks run ownership and note idempotency. The D1 schema in `worker/migrations/0003_run_explorer_and_playtest_notes.sql` stores notes separately from each run’s summary and archive pointer. `server/sqliteRunArchiveStore.ts` supplies the local counterpart.

The Explorer at `/admin/runs` lists run summaries. Its detail view reads the notes, verifies the R2 snapshot and interleaves projected history events with mid-run notes by committed action. Overall notes appear separately. For this audit the direct account-wide lookup avoided list limits or UI filters. The archived action journal also identifies actions with no projected event, including the two Shop unlocks. Note timestamps below are server receipt times in **EST on December 11**, rounded down to the second. The captured screen and action describe the moment the composer opened. Adjacent actions establish sequence. The journal has no inter-action timings.

**Journey assessment.** The signed-in welcome recommends Free Play and explains how to leave feedback. The landing page distinguishes starting and resuming. The chapter/map transition, Round Goal highlight, dice selection and scorecard already provide a working first-round path. Keep those entry points and the existing post-play score playback. Improve the choice at the dock and the timing of the first reroll explanation. Follow the player into the payout, training, dice purchase, boss, item and Flame screens with the same vocabulary. The first Shop is a good example of why guidance should follow the available choices. With 6 Gold, training was affordable and every die was out of reach. In the recovery path, distinguish how many Hearts changed from how many remain. One experienced tester cannot establish novice success rates, balance difficulty or a need to retune bosses. Section F tests those comprehension questions with first-time players.

## B. Complete feedback inventory

Each entry is one original database row. Labels F01–F10 link the full source IDs to the design and verification below. All ten are high priority.

### 1. F01 — The hand behind Play

`87113d20-73e5-4d0c-951a-eade63592c42` · 20:37:47 EST · round 1 · `round` · action 0  
Selection and scoring · confirmed UX problem

> maybe the play button should say the name of the selected hand. If I'm a new user I dont know that the 3 would be ones vs three of a kind

**Run context.** Opening roll 1, 3, 1, 2, 1 with 0/100 points. The next action played Three of a Kind using dice 0, 2 and 4 for 3 pips × 3 = 9. No action recorded which row or dice were selected before the note.

**Finding.** The scorecard highlights the selected hand. The main button shows the equation and a Play or Last Play label. Its accessible name also omits the hand. Multiple exact matches can leave a manual selection unresolved.

**Response.** C3 names the resolved hand at the dock and gives a choice cue for an ambiguous selection. Keep the scorecard shortcut and existing selection rules.

### 2. F02 — When rerolls become discoverable

`2225b749-1b3b-4bf0-97bb-36bdc29f841b` · 20:40:02 EST · round 1 · `round` · action 4  
Action discovery · confirmed eligibility mismatch, proposed timing to test

> maybe reroll note should come up earlier, like after the first 'test' hand

**Run context.** At action 4 the player had played Three of a Kind, Ones, Sixes and Pair. Score 28/100, all three manual rerolls left. They played Twos at 5 and first manually rerolled one die at 6.

**Finding.** The reroll Tip was already recorded as seen at 8:38:48, before this note. The current gate waits until no right-section hand is playable. Local replay still had Pair available after actions 1–3. The tester identified late guidance, even though the Tip had appeared.

**Response.** C4 puts the choice at the first settled manual play with a legal reroll, using the existing scoring explanation when possible. Never require a practice reroll.

### 3. F03 — What did I earn?

`b71355d9-96e0-4189-9968-985d690d1532` · 20:43:38 EST · round 1 · `roundSummary` · action 10  
Resource vocabulary · confirmed UX problem

> round payout tip, add click popup definitions for gold and temper (if possible), would be helpful for extra context

**Run context.** First clear, 105/100. Gold increased from 0 to 6, comprising 5 base and 1 unused reroll. Interest and Temper were zero. Round Payout was recorded as seen at 8:41:53.

**Finding.** The payout Tip names both currencies in plain text. The summary uses G/T marks and values. The glossary lacks Gold and Temper entries. Learning what to spend 6 Gold on matters immediately.

**Response.** C2 and C5 define both resources on demand and introduce Gold in the first payout, with Temper guidance at the first positive award. F04 refines this request.

### 4. F04 — Unread Shop Tip and first Temper

`8f62e43f-6bc9-49b8-8bbb-46854be0d1ec` · 20:48:32 EST · round 1 · `shop:shop` · action 12  
Tip lifetime and resource timing · reproduced defect plus confirmed copy mismatch

> build your roster tip disappeared before I could read it.
>
> also FU for last note hold off on mentioning temper until they get 1+ and then have new tip that says "this is temper... etc."

**Run context.** First Shop, 6 Gold and 0 Temper. Golden cost 15, Bonus and Weighted each cost 10. The train-or-save variant was recorded as seen at 8:46:51. Action 12 automatically unlocked the exit. Actions 13–16 opened Training and trained Pair, Three of a Kind and Small Straight. The first +2 Temper came from overkill at action 22.

**Finding.** The one-second unlock submits an action. Saving/playback can suspend the Tip, which was already persisted as seen. Local replay showed Build Your Roster appear and disappear with no input. The first payout also teaches Temper one round before this player earned any.

**Response.** C1 fixes interruption and acknowledgment. C5 introduces Temper on an actual gain. Preserve the affordable Training suggestion in the first Shop.

### 5. F05 — Vanishing boss Tip and missing bonus

`7cc3e9ad-e4c2-456e-908c-1aeab22e2557` · 20:54:32 EST · round 2 · `shop:shop` · action 25  
Tip lifetime and encounter rewards · reproduced defect and confirmed omission

> boss note disappeared before I could read it. also boss intro screens should say gold as well as temper

**Run context.** After round 2, the player had 8 Gold and 2 Temper. They continued past the upcoming Crawler introduction at action 24. Boss Rounds was recorded as seen at 8:53:51. Action 25 unlocked the exit. Clearing Crawler at action 33 actually paid 15 boss Gold and 2 mini-boss Temper, in addition to other earnings.

**Finding.** The same disappear-on-unlock path reproduced. The encounter screen and its reopenable Shop details show only Temper. The separate Tip mentions extra Gold without the amount.

**Response.** C1 retains the unread Tip. C6 shows both guaranteed bonus amounts next to the encounter rule, including when players reopen the details.

### 6. F06 — Charge before owning a Flame

`6670d2e0-657a-49e0-9c51-6b2a9b7abe21` · 21:00:25 EST · round 3 · `specialOffer` · action 34  
Offer comprehension and consumable eligibility · confirmed UX problem

> I dont know what charge is. if special offers include references to things I havent seen before, add more clickable definitions (explaining charge, flames, etc. in a more general way)

**Run context.** After Crawler (243/200), Care Package, Battery Pack and Refreshment were offered. No Flames, Charge ×1, capacity ×1. The tester chose Care Package at action 35. The first Flame offer came after round 6.

**Finding.** Battery Pack says it multiplies current Charge by 3. Item offers bypass RichDescription, unlike Care Package. In this build the player could hold the Battery Pack, but its round-use validation would report a full meter until capacity grew. The dock was also gated on owning a Charge Flame.

**Response.** C2 and C7 make item terms inspectable and explain the unmet capacity prerequisite before choosing. C10 reuses the same explanation at Flame acquisition.

### 7. F07 — Zero is styled like a gain

`96d12729-f974-42cb-af30-ac50cc17246a` · 21:06:24 EST · round 4 · `roundSummary` · action 56  
Payout hierarchy · confirmed presentation problem

> if its +0 for gold or temper category on results screen after round maybe change font for that row to be white or grey (to indicate no gain (instead of gold/orange)

**Run context.** Round 4 cleared at 275/250. Replay shows +9 Gold (5 base, 1 interest, 3 from Jackpot), +0 from unused rerolls, +0 Temper. Held Temper remained 5. The history’s end bonus of 6 Gold excludes the prior Jackpot trigger.

**Finding.** Gold rows retain the positive amount color at zero. Zero Temper still receives an orange signed total, even alongside “No Temper earned this Round.” The currency symbol has its own color rule.

**Response.** C5 retains useful zero categories with neutral labels, values and symbols, and one clear statement when Temper earnings are zero.

### 8. F08 — Conjoined attachment under the Buy button

`c7cecbbb-332b-4c7b-8c2b-2e7a06a0cf1d` · 21:08:26 EST · round 4 · `shop:shop` · action 58  
Dice preview and responsive layout · reproduced visual bug

> conjoined has its attachment visual cut off, cant see it on screen

**Run context.** Shop after round 4. Offer 12 was legendary Conjoined for 40 Gold. The player held 14 Gold and bought Bonus (offer 14) at action 59. Conjoined was an offer, never an owned die in this run.

**Finding.** Local Chrome rendered the active attachment with transparent space below it inside the canvas. Its painted bottom extended 18 CSS px into Buy at 1280×900 and about 3.2 px at both 390×844 and 320×740. The attachment appears to be cut short where the button covers it. The existing mobile test checks canvas margins and card overflow, missing overlap with sibling controls.

**Response.** C8 reserves actual preview space and tests painted bounds against neighboring UI. The attachment communicates the effect that this die can count as two.

### 9. F09 — One Heart should feel different

`24511c67-3a09-4ce1-ae0e-4259e0f65e13` · 21:14:06 EST · round 6 · `shop:shop` · action 94  
Risk and recovery · confirmed HUD gap, design hypothesis about best signal

> when you have one life, add some kind of animation around hearts to let me know its close. make it throb or pulse

**Run context.** Round 6 Magician, first attempt. Action 94 was the ordinary Retreat action. At 127/400 the ledger recorded a Bust, 3 → 2 Hearts, and a checkpoint restore into the Shop. The retry at action 97 began with two Hearts. The note asks for the future one-Heart state.

**Finding.** The HUD shows filled/empty hearts or a compact count and lets players restore lives in the Shop. It gives one remaining Heart the same treatment as two. The record does not show this player at one Heart.

**Response.** C9 gives the last Heart a persistent text cue and a short optional pulse on entry. Verify an actual 2 → 1 transition and whether a first-time player understands the risk.

### 10. F10 — Definitions inside Tips

`58923665-c0df-4703-8848-680c907a37bc` · 21:18:03 EST · round 6 · `flameSelection` · action 100  
Contextual help and Flame activation · confirmed inconsistency

> any tips that mention things that could be defined should have those same clickable tips.

**Run context.** After retrying Magician, the player cleared 572/400. Third Rail, Grease the Engine and Lightning Strike were offered. The Flames Tip was recorded as seen at 9:15:59. They chose Third Rail at 101, stoked it three times for 5 Gold each, then entered round 7. Stoking and Charge guidance displayed later.

**Finding.** Flame offer cards have linked terms and individual details. The adjacent Tip renders one plain string. Its description of a condition applying hand XMult skips the arming step for all three offered Charge Flames. Later guidance cannot explain the prior choice.

**Response.** C1–C2 allow glossary use inside a Tip without dismissing it. C7 and C10 use consistent terms across offered items, Flame choices and the first actionable Charge state.

## C. Proposed changes

### Guidance and definitions

#### C1. Keep a Tip readable through brief interruptions

- **Feedback addressed.** F04, F05, F10
- **Current behavior.** useTips marks a candidate seen when it appears. App suspends candidates while busy, during map and boss transitions, and whenever a dialog exists. The Shop dispatches UNLOCK_SHOP_EXIT after roughly one second.
- **Problem.** A save, animation or opened menu can spend the player’s only opportunity to read a card. The existing reload test explicitly enshrines display-as-seen.
- **Proposed behavior.** Keep the card stable while its advice applies. A transition that obscures the game may temporarily hide it. Restore it when the same context becomes available. Got It acknowledges it. Acting or leaving may retire inapplicable advice without blocking play. Turning Tips off takes effect immediately.
- **Implementation approach.** Separate the current candidate and its context from visibility and persisted acknowledgments. Pin by run, topic/variant and relevant screen/visit/round or score event. A background exit unlock must leave the card intact or restore it immediately after busy clears. Recheck validity after a real change (e.g. purchase, boss entry, second hand). Keep action-specific advice tied to its originating decision. An unread opening card can return on resume while its opening state still applies. Skip opening guidance after the player scores. Treat a definition opened from the Tip as its own child dialog. Other dialogs suspend and restore the card. Remove markSeen from presentation and call it only on acknowledgment, including the combined first-play explanation in C4.
- **Relevant components/files.** `src/tips/useTips.ts`, `src/tips/types.ts`, `src/tips/TipCard.tsx`, `src/App.tsx`, `src/cloud/tipProgressSync.ts`, `src/tips/persistence.ts`, `src/components/ShopScreen.tsx`
- **Acceptance criteria.** At actions 11–12 and 24–25 an idle player can read for at least 10 seconds after unlock. Open and close Menu, feedback and a definition. The same eligible Tip returns, and each permanent key is written once on Got It. Completing the decision, changing account/run and turning Tips off produce no stale popup. Leaving before reading does not set the key.
- **Risk and compatibility.** Honor existing v1/v2 local migrations, account-scoped merged keys, previously stored seen keys and on/off settings. Older records cannot distinguish read from merely displayed. Avoid a global revision bump or replaying every lesson to veterans.
- **Estimated complexity.** Medium

#### C2. Use one glossary in Tips, rewards and item details

- **Feedback addressed.** F03, F04, F06, F10
- **Current behavior.** RichDescription already renders authored term/effect tokens with nested definitions and Back. Tip messages and item definitions are strings. Gold, Temper and the general Flame concept have no glossary IDs. The Charge entry opens with meter details and a capacity formula.
- **Problem.** Players can inspect a term in one panel and encounter dead text beside it. A formula-first definition assumes the reader knows what the resource does.
- **Proposed behavior.** Link the first meaningful occurrence of each defined game concept in every Tip variant, including dynamic ones. Give Gold, Temper, Flame, Charge, XMult and named effects the same definitions wherever encountered. Lead with what the player can do. For Charge, for example, “Charge stores a multiplier. Arm it before playing a hand to spend it on that hand. Afterward it returns to ×1.” Put capacity and synergy math one level deeper.
- **Implementation approach.** Use the existing RichText token constructors and effect references. Extend the typed registry for missing concepts used in the audited copy, including Scorecard/Roster/Storage where needed. Keep plain-text projections for accessibility, search, tests and noninteractive contexts. Reuse RichDescription’s definition stack, constrain its 340px popover to the viewport and restore focus to its trigger. Author links explicitly, including singular/plural and display aliases such as Round Goal. Apply pointer events only to term buttons and existing card controls. Scope dialog suspension so opening a definition cannot unmount its parent Tip. Keep links outside parent action buttons.
- **Relevant components/files.** `src/game/richText.ts`, `src/game/glossary.ts`, `src/game/effectDescriptions.ts`, `src/components/RichDescription.tsx`, `src/tips/types.ts`, `src/tips/catalog.ts`, `src/tips/TipCard.tsx`, `src/styles.css`
- **Acceptance criteria.** Audit all catalog variants against their game terms. Clicking, tapping, or pressing Enter on a term opens its definition. Back, Escape and Close restore the correct parent and focus. No unlock, play, purchase, reward choice or acknowledgment fires. At 320px and at text zoom the definition is readable and its close control is reachable.
- **Risk and compatibility.** Reuse existing glossary identifiers and existing effect detail. Limit repeated links within a message and preserve click-through outside interactive text. Keep this work out of persisted game state.
- **Estimated complexity.** Medium

### First scoring decisions and payout

#### C3. Name the hand at the Play button

- **Feedback addressed.** F01
- **Current behavior.** The main Play action uses formatScoreEquation and playActionLabel, while the scorecard’s quick-submit control already includes the full hand name in its accessible label. Manual dice selection can retain an explicit hand or leave several exact matches unresolved.
- **Problem.** The player must look away from the button to see which hand will score and become used.
- **Proposed behavior.** For a valid hand, put “Play Three of a Kind” on the primary line and the existing score equation on the second. Preserve the existing `LAST PLAY?` and `LAST PLAY.` risk cues beside the name. If several exact matches exist with no selected hand, show “Choose a hand on the scorecard” by the disabled action. With an empty or invalid selection retain the existing guidance or reason.
- **Implementation approach.** Read HANDS[effectiveSelection.hand].name from the same normalized selection used by submitPlay. Derive ambiguity from the legal exact-match results, reusing selection/scorecard logic and playback gates. Never choose between legal hands for the player. Include name, projected score and any warning in the accessible name. Allow line wrapping at narrow widths without obscuring Reroll or Flame Actions.
- **Relevant components/files.** `src/components/RoundScreen.tsx`, `src/components/HandList.tsx`, `src/game/selection.ts`, `src/game/scorecardAvailability.ts`, `src/game/copy.ts`, `src/styles.css`
- **Acceptance criteria.** With the opening values 1,3,1,2,1, select Ones and Three of a Kind in turn. Each label, equation, highlight, accessible name and committed hand agree. Exercise an unresolved exact match, switching rows, cycling combinations, and an unavailable hand. Last-play messaging and the resolving animation remain legible.
- **Risk and compatibility.** Preserve quick submit, keyboard shortcuts, Warden’s die choice, qualification prompts, Dare Devil and dynamic preview math. Use canonical hand names even when mobile scorecard labels are abbreviated.
- **Estimated complexity.** Small

#### C4. Teach the first optional reroll after a real hand

- **Feedback addressed.** F02, F01
- **Current behavior.** The current reroll Tip needs normal rerolls remaining, zero previous manual rerolls and no playable right-section hand. Read the Score and Used Hands have higher priority. The dock gives the die count and remaining pool, with explicit cost for mixed Flywheel selections.
- **Problem.** The right-section predicate ties the explanation to dice patterns even when the action is already useful. It also makes first exposure seed-dependent.
- **Proposed behavior.** At the first settled manual play in a continuing round, explain the score, mark the used hand on its row and add one short sentence if a manual reroll is legal and unused. For example, “Those dice rolled again. To reroll dice yourself, select them and press Reroll. Each die normally costs one.” A selectable scoring hand may still exist. Spending a reroll is always optional.
- **Implementation approach.** Compose the existing read-score, used-hands (if actually consumed) and reroll facts into one compact first result. On Got It acknowledge only the lessons actually displayed. If Read the Score was previously acknowledged, show only the unseen eligible lesson. If the first hand clears the round, defer the reroll lesson to the next settled decision where legal. Retain a standalone recovery prompt for a legal reroll on a dead board, including before the first play. Use hasLegalManualReroll/resolveManualRerollCost and validation for special cases. In the dock put actual cost beside remaining balance when dice are selected, including free or mixed coverage. Omit claims about post-hand rerolling when a boss/effect changes the roll. Use actual roll events.
- **Relevant components/files.** `src/tips/useTips.ts`, `src/tips/catalog.ts`, `src/components/RoundScreen.tsx`, `src/game/manualRerolls.ts`, `src/game/glossary.ts`, `src/game/selection.ts`
- **Acceptance criteria.** After action 1 on this seed, the player can discover manual rerolling while Pair is still playable. No extra Got It sequence is required for the combined explanation. Two ordinary dice cost two, covered Flywheel dice cost zero, and mixed selections show their computed cost. No prompt during resolution, after a completed manual reroll, or when no legal reroll exists.
- **Risk and compatibility.** Maintain independent seen keys and Tips-off play. Keep the Care Package pool, Flywheel, Magic choices, Lightning Strike predictions, refunds and hand selection behavior intact. Compaction of first-score copy should still name the hand, pips and multiplier.
- **Estimated complexity.** Medium

#### C5. Introduce each currency on a gain and make zero read as zero

- **Feedback addressed.** F03, F04, F07
- **Current behavior.** The first payout Tip describes Gold and Temper together. The results screen keeps the first three Gold source rows even at zero, filters zero Temper sources, and displays an orange +0 Temper total plus an empty message.
- **Problem.** The first payout introduces a future mechanic and gives a missed source the visual weight of an earned reward.
- **Proposed behavior.** For 105/100 show “6 Gold earned” and a linked Gold explanation such as “Spend Gold in the Shop on dice or training, or save it.” Keep useful zero Gold rows neutral with an unsigned 0. Do not proactively teach Temper at zero. At the next stable screen after the first positive Temper gain, explain “You earned 2 Temper from overkill. Save it to combine dice when the Forge opens.” Once familiar, a zero-Temper summary can simply say “No Temper earned.” Link the two currency headings whenever shown.
- **Implementation approach.** Use summary.totalGoldEarned, summary.sources and summary.temper, including legacy optional fields. Style the row label, value and symbol together, scoped to the summary. Keep signed positive amounts, reconciliation and source visibility. For the unintroduced zero-Temper summary suppress the teaching card/section when the player has never earned any. Keep the HUD balance available. Derive discovery from the existing committed economy history/balances and an eligible first-Temper Tip. Capture the source and amount of a positive award (combine simultaneous sources accurately), then present once at a stable summary or Shop. Separate its acknowledgment from round-payout@1. For established saves with prior earnings, show ordinary linked summary copy and avoid claiming an award is their first.
- **Relevant components/files.** `src/components/RoundSummaryScreen.tsx`, `src/components/CurrencyAmount.tsx`, `src/components/CurrencyTransfers.tsx`, `src/tips/catalog.ts`, `src/tips/useTips.ts`, `src/game/effects.ts`, `src/game/forge.ts`, `src/styles.css`
- **Acceptance criteria.** Round 1 shows +6 Gold, neutral 0 interest and no proactive Temper lesson. Round 2 explains +2 Temper even though the payout Tip was already seen. Round 4 reconciles +9 Gold, zero unused-reroll earnings and zero new Temper with 5 held. Positive values, zero and the before/after balances remain distinguishable in grayscale and to assistive technology. Dismissing a definition never advances the summary.
- **Risk and compatibility.** Do not hide already-earned resources after they are spent, equate a zero balance with first discovery, or imply the Forge is usable immediately. Preserve the existing conditional Forge unlock, economy ledger, currency animations and HUD values.
- **Estimated complexity.** Medium

### Shop, rewards and chapter progression

#### C6. Show the full encounter bonus wherever the boss is introduced

- **Feedback addressed.** F05, F03
- **Current behavior.** BossEncounterScreen and the Shop encounter-details modal both hard-code +2/+3 Temper. The payout uses bossRewardForEncounter for Gold and separately awards Temper.
- **Problem.** The player planning in the Shop cannot read the complete guaranteed return. The later payout mixes this bonus with base, rerolls, interest and overkill.
- **Proposed behavior.** Keep the boss rule prominent. Immediately beneath it, show “Clear bonus · 15 Gold + 2 Temper” for a mini-boss and “20 Gold + 3 Temper” for a boss. Use linked resource names in the details. A guaranteed future Temper reward may be named before first acquisition. Reserve the spending lesson for an actual gain.
- **Implementation approach.** Project both amounts through a single pure encounter-bonus lookup. Reuse the Gold helper and extract the existing tiered Temper constants so the payout, intro and reopenable details consume the same values. Supply accessible spelled-out names. Make the accompanying boss Tip describe preparing for the encounter, with the rule and reward available to reopen.
- **Relevant components/files.** `src/components/BossEncounterScreen.tsx`, `src/components/ShopScreen.tsx`, `src/game/config.ts`, `src/game/effects.ts`, `src/tips/catalog.ts`
- **Acceptance criteria.** Crawler previews +15 Gold and +2 Temper. Its archived clear also earned +1 overkill Temper and 7 non-boss Gold, which stay separate. Magician previews +20/+3. Test ordinary shops, introduction acknowledgment, return from a Bust, scenario-specific flows and saved acknowledged intros.
- **Risk and compatibility.** Keep all reward values, payout timing and boss mechanics identical. Avoid promising a total payout before knowing interest, remaining rerolls or score.
- **Estimated complexity.** Small

#### C7. Explain a consumable where the player chooses it

- **Feedback addressed.** F06, F10
- **Current behavior.** Ordinary offers use authored rich text. Item offers and replacement copy render plain strings. Battery Pack can be offered before Max Charge rises above ×1, while its activation guard reports “Charge is already full.”
- **Problem.** The player must value a single-use reward before seeing the mechanic it modifies. A permanently full-looking ×1 meter has a different cause from a temporarily full, invested meter.
- **Proposed behavior.** Give item offers and owned-item details the same definitions. Suggested Battery Pack wording is “Keep this item. Use it during a round to triple stored Charge, up to your maximum.” At capacity ×1 add “Stoke a Charge Flame to raise your maximum above ×1.” When capacity is higher but the meter is full, explain that spending Charge creates room. Keep choosing for a future build possible.
- **Implementation approach.** Author tokenized descriptions alongside or as the source of plain item copy. Share the renderer across offer, pending replacement and inventory detail/target surfaces, outside selectable card buttons. Derive the short build-specific line from actual maxCharge and chargeXMult. Use a prerequisite-specific reason on attempted activation when capacity is ×1. Apply the same glossary coverage to Refreshment’s Scorecard/used hands and keep Care Package’s existing linked Manual Rerolls.
- **Relevant components/files.** `src/game/items.ts`, `src/game/specialOffers.ts`, `src/game/effectDescriptions.ts`, `src/components/SpecialOfferScreen.tsx`, `src/components/ItemInventory.tsx`, `src/components/RichDescription.tsx`, `src/game/flames.ts`
- **Acceptance criteria.** From action 34 inspect Charge, determine why Battery Pack cannot help this build yet, close the definition and choose any of the same three offers. Inspecting never claims an item. A held Battery Pack can be used in-round once there is headroom, scales by 3 up to cap and is consumed exactly once. Verify cancel, replacement of a held item, and active-item protection.
- **Risk and compatibility.** Keep the offer pool, repetition protections, inventory capacity, refund policy and single-use rules. Keep special-offer selection distinct from item activation.
- **Estimated complexity.** Medium

#### C8. Give Conjoined’s attachment real space in the Shop

- **Feedback addressed.** F08
- **Current behavior.** The Rive preview already sets conjoinedActive, uses authored size 100 with Fit.Contain and enlarges its transparent canvas to 150% of the layout footprint. The visible art extends beyond the stage’s allocated space. Buy is stacked above it.
- **Problem.** The lower die disappears behind Buy even when the canvas itself has spare pixels. A larger canvas or visible card overflow alone cannot solve this.
- **Proposed behavior.** Reserve enough space below the face in the offer’s layout to show the entire attachment with at least 4 CSS px between painted art and Buy. Keep the name, rarity, details button and purchase price readable. Let the card grow in the Shop’s existing scroll area.
- **Implementation approach.** Size the grid’s preview row for the contained render’s painted footprint, including its downward extension, or reposition the face within that reserved row. Apply shared sizing to equivalent long attachments. Start with the offer stage. Use the same painted-bounds test on collection, forge and details, and adjust those surfaces only if they fail. Preserve pointer ownership for Buy and Info.
- **Relevant components/files.** `src/components/ShopScreen.tsx`, `src/components/CollectibleDieVisual.tsx`, `src/RiveDice.tsx`, `src/styles.css`, `tests/diceCollection.spec.ts`
- **Acceptance criteria.** Use action 58, offer 12, first slot, normal speed and animated pips. All opaque attachment pixels clear Buy, header and neighboring cards by the required margin at 320, 390 and 1280px. Check page screenshots as well as per-canvas alpha bounds, at 1×/2× device scale and after resizing. Verify classic rendering, unaffordable/affordable states and later offer slots.
- **Risk and compatibility.** Keep die scale legible, card grid scrollable, Buy target reachable, and gameplay tray/forge sizing independent. Never place artwork over a control by raising its z-index.
- **Estimated complexity.** Small

#### C9. Make the final Heart and the recovery outcome explicit

- **Feedback addressed.** F09
- **Current behavior.** TopHud uses the same heart glyphs or compact ratio at every count. Shop Hearts open Restore Lives. The post-Bust banner and intermediate Bust view hard-code a loss message. Escape Rope uses a distinct retreat reason and preserves Hearts.
- **Problem.** The magnitude of the last risk is easy to overlook. A no-loss retreat can display a false loss directly beside the correct Heart count.
- **Proposed behavior.** At exactly one Heart show “Last Heart” beside the existing count across round and Shop. On an actual transition into one, pulse the heart outline twice over about one second, then settle. With reduced motion show the static label immediately. On return to Shop report the actual outcome, for example “1 Heart lost · 2 remain” or “Retreated · Hearts kept.” Keep the existing restore button as the action in Shop.
- **Implementation approach.** Drive the state from the presented lives and maximum in TopHud. Compare committed transitions for the cue and announce the change once. Keep the label on resume without replaying the animation. For result copy derive the loss delta and reason from bust.livesBefore/livesAfter and reason. Apply it to the post-Bust banner and any intermediate result screen. For old snapshots that lack reason, derive the numeric delta. Remove the last-Heart treatment on recovery or run end. Respect the existing recovery/playback result for Bad Dream.
- **Relevant components/files.** `src/components/TopHud.tsx`, `src/components/BustScreen.tsx`, `src/components/ShopScreen.tsx`, `src/components/RestoreLivesModal.tsx`, `src/tips/catalog.ts`, `src/game/effects.ts`, `src/styles.css`
- **Acceptance criteria.** Action 94 reads 3 → 2, with no last-Heart warning. In a separate 2 → 1 fixture the label appears, persists through retry, and clears on restoration. At 1 → 0 the terminal result wins. Escape Rope at one keeps the static cue and reports zero lost. Test reduced motion, compact/high-capacity HUD, pending restore playback and polite announcements.
- **Risk and compatibility.** The cue is passive. Keep the existing consequences, retry checkpoint, optional rescue effects, restore cost and speed settings. Avoid a repeat confirmation or continuous animation.
- **Estimated complexity.** Small

#### C10. Teach Flame activation from the offers on screen

- **Feedback addressed.** F06, F10
- **Current behavior.** The first Flame Tip says the condition applies an extra multiplier to played hands. The offer cards already have precise rich descriptions. Third Rail builds Charge on rolled threes, Grease the Engine can consume Gold, and Lightning Strike uses predictions. A later round Tip explains arming Charge.
- **Problem.** The common introduction implies an automatic payoff even when every offered Flame builds a meter for a later manual decision. “Ineffective Ember” also lacks a practical next step if read apart from the stoking screen.
- **Proposed behavior.** Give one short family-aware introduction. For this offer set, use “These Flames build Charge in different ways. Choose a Flame, then stoke it with Gold in the Shop. Arm stored Charge before playing the hand you want it to multiply.” Link Flame, Charge and Stoke. For mixed offers, use “Each Flame has a different trigger. Read what starts its effect and which hand or resource it changes.” Keep the card’s real trigger/action and benefit visible. At the dock, invite arming only when stored Charge is spendable. Otherwise explain how the owned Flame will build it.
- **Implementation approach.** Derive offer families from the existing isChargeFlame metadata. Reuse the individual descriptions, detail view, investment projections, arm validation and Flame action controls. Keep the current context for first investment and first armed play. For the rolled-three example use the real roll trigger, distinguish it from playing the Threes hand, and explain the reset after the next manual Play. Provide action-specific wording on the existing Grease/Lightning controls or details where a shared description could otherwise imply automatic activation.
- **Relevant components/files.** `src/tips/catalog.ts`, `src/components/FlameSelectionScreen.tsx`, `src/components/FlameDetailsModal.tsx`, `src/components/DiceDock.tsx`, `src/components/ChargeMeter.tsx`, `src/game/effectDescriptions.ts`, `src/game/flames.ts`
- **Acceptance criteria.** At action 100 the player can explain how the three offered Flames differ and what choosing Third Rail will do. At zero investment, after stoking, after a rolled 3, when armed, and after discharge, guidance agrees with the meter and available controls. Check mixed offers, multiple Charge Flames and a non-Charge Flame. Definitions work before selection, after ownership and with Tips off on ordinary cards.
- **Risk and compatibility.** Keep direct, passive, manual, Charge and mixed build strategies available. Use the actual offer family and meter state instead of opening a sequence of mandatory lessons or changing Flame balance.
- **Estimated complexity.** Medium

## D. Recommended implementation sequence

| Phase | Changes in order | Dependency and exit condition |
| --- | --- | --- |
| 1 · Reliable guidance | C1 Tip lifetime, C2 shared glossary | Establish acknowledgment and focus behavior before placing interactive definitions inside Tips. Exit when idle, busy, menu, popover, reload and account-switch cases pass. |
| 2 · First round and payout | C3 named Play, C4 first manual reroll, C5 currency discovery and payout hierarchy | C3 gives the scoring explanation a visible referent. C4 and C5 reuse the interruption-safe card and vocabulary. Exit when a fresh player can make a deliberate hand choice and explain the first payout without opening How to Play. |
| 3 · Shop, bosses and chapter progression | C6 encounter rewards, C7 item offers, C8 Conjoined layout, C9 final Heart and recovery, C10 Flame activation | C6 reuses the currency terms. C7 establishes Charge vocabulary before C10. C8 and C9 can be developed independently of that copy. Exit when the complete round 1–7 path and the alternate one-Heart recovery path pass on desktop and mobile. |
| 4 · Release verification | Run the scenarios in F across C1–C10 | Require the two reproduced disappearing Tips, the obscured die, and pre-commit comprehension to pass on the release candidate before widening invitations. Treat every other note in G as part of the same release review. |

## E. Additional opportunities found during inspection

These findings came from code and replay. They are distinct from the ten quoted reports and fit inside the changes above.

- **A definition can dismiss its own Tip.** RichDescription uses a portaled `role="dialog"`. App watches all dialogs to suspend Tips. The Tip layer also ignores pointer events outside its existing controls. Simply changing the text renderer would create a link that cannot be tapped or a popup whose owner disappears. C1–C2 include this integration case, with keyboard, touch and focus-return checks.
- **The item is a possible future investment.** With no invested Charge Flame, the base maximum and stored value are both ×1. Battery Pack’s activation validator returns the same “already full” reason as it would for a built meter at its cap. This is a genuine prerequisite before a player can benefit. C7 explains it before choosing. The tester never selected Battery Pack, so this is a consequence found in investigation.
- **Glossary copy can contradict an effect.** The Manual Reroll definition says each die consumes one reroll. The resolver automatically covers eligible Flywheel dice. C4 uses the computed cost, and C2 links to a definition that says “normally one per die” with the exception available on demand. Align the display name of the existing Round Target term with the Round Goal label that the Tip points at.
- **Recovery copy can contradict the ledger.** Escape Rope calls the no-Heart-loss retreat path, while the Shop banner always says “BUST” and “1 Life Lost.” The tester’s ordinary action 94 *did* cost a Heart. C9 derives the message from the actual failure record, including the no-loss case.
- **The generic Flame lesson describes a different payoff.** All three round 6 offers built Charge. Their detailed cards explain individual triggers, but the adjacent Tip tells the player to expect an immediate hand multiplier. C10 fixes the common explanation while preserving those specific card descriptions.

## F. Verification strategy

**Baseline from this investigation.** The local engine accepted the seed and all 109 archived actions. The local Shop browser checks used the action 11, 24 and 58 states with a fresh browser context. In unattended normal-speed play, Build Your Roster and Boss Rounds each appeared and then disappeared. At action 58, both the screenshot and a painted-pixel/Buy-boundary comparison identified the preview overlap. These observations establish the baseline. The criteria below are for the future implementation.

| Local browser scenario | Required result and evidence |
| --- | --- |
| Truly fresh visit | Use an isolated browser profile with empty IndexedDB, local storage, Tip seen set and preference claims. Use a local test sign-in with fresh welcome state. Separately exercise guest mode. Start from the landing page, acknowledge the welcome, choose Free Play, continue the map and locate the Round Goal. Drive the ordinary UI without injecting a mid-game save. Record whether the player discovers the scorecard, die tray, Play and Reroll without opening Help. |
| First decision and change of mind | Replay the recorded seed in a new local run. Select the three ones by dice and via each matching row. Identify the hand and points before pressing Play. Exercise row cycling, deselection, no match, and Enter/quick submit. Verify one action journal entry, correct consumption, score equation and post-play roll. Repeat with another seed that has no opening right hand, and one that clears on its first play. |
| Reroll timing and cost | After the first manual hand, wait through playback at normal, fast and instant speeds. Read the result and see the reroll option while a right-section hand remains. Choose to keep scoring. Separately select two dice and predict their cost. Cover zero normal budget, Care Package, mixed/free Flywheel and a prohibited selection. Check a no-playable-hand board with and without a legal reroll. |
| First two payouts and Shops | Use the recorded 105/100 and 222/150 clears. Verify all sources, balances and the timing of first positive Temper. Save, exit and resume around the reward. During the first Shop and the Crawler preparation Shop, wait through automatic unlock. Open a glossary definition, Menu, feedback and an offer detail, then return. No unread applicable card is lost, no completed decision is repeated, and the dock stays usable. Try buy-die and train-or-save variants and a first Shop with no affordable action. |
| Boss and item decisions | Read the Crawler and Magician intro and Shop details, then compare promised bonuses against the corresponding payout sources. At the round 3 offer inspect Charge and Scorecard with no Flames. Opening a definition preserves the offer and focus. Choose Care Package in one pass and Battery Pack in another. Exercise inventory replacement, cap ×1, full invested meter, partial meter, activation and exactly one consumed item. |
| Payout and artwork | Use action 56 to check +9 Gold, 0 from unused rerolls and 0 new Temper. At 58 compare the composited screenshot with the painted canvas bounds for Conjoined. Test first/last slot, paid/unaffordable/purchased offers, both renderers, fit after resize, collection, detail and forge surfaces. Include a multi-effect die and a regular die as controls. Verify Info and Buy are still distinct hit targets. |
| Bust, retry and a real last Heart | Exercise the actual Magician retreat and retry. Also seed local fixtures for 2 → 1, restore 1 → 2, final loss, Bad Dream rescue and Escape Rope without loss. Verify labels, motion and announcements at lost, Shop, resume and round screens. Check that duplicate renders, transitions or purchases cannot announce or debit a Heart twice. Verify restored checkpoint and player-owned dice. |
| Flame choice into chapter 2 | At action 100 inspect Third Rail, Grease the Engine and Lightning Strike, including the linked definitions. Acquire Third Rail, spend 15 Gold in three investments, advance, roll a 3, arm, play, observe the multiplier and reset. Repeat with a mixed-family offer, a full-slot replacement/cancel, a manual Flame Action and a prediction reroll. Check that a definition never stokes, arms, predicts, selects or advances. |
| Returning players and saved games | Use existing seen keys and enabled/disabled preferences in guest and local signed-in flows. Test local-to-account merge, two tabs, delayed sync, offline/reload and account switching. Load a pre-overhaul Free Play snapshot including a partially acknowledged opening, a high-progression build with Temper spent, and an already acknowledged boss intro. Resume Daily/Scenario saves and legacy archive views. Check the original run, mode and progress survive. Confirm fast/instant playback, Skip, dropdowns, keyboard and existing shortcuts remain available. |

**Automated checks.** Extend `src/tips/catalog.test.ts`, `src/tips/persistence.test.ts`, `src/cloud/tipProgressSync.test.ts` and `tests/tips.spec.ts` for each first exposure, eligibility change, explicit acknowledgment and old-seen migration. Replace the existing displayed-equals-seen expectation deliberately. Use `src/game/effectDescriptions.test.ts` to validate nested term IDs and readable plain text. Extend `tests/scoringClarity.spec.ts`, `tests/manualRerolls.spec.ts`, `tests/bossProgression.spec.ts`, `tests/itemPresentation.spec.ts`, `tests/diceCollection.spec.ts`, `tests/headerLayout.spec.ts` and `tests/flameUxAudit.spec.ts` at their normal UI entry points. Add a composed-layout assertion to the existing Conjoined test. An empty or uninitialized canvas must fail the assertion.

Use deterministic engine fixtures to compare pre/post selected hand, score, consumed rows, dice, resources, Hearts, shop prices, offer identities, retries and action/event sequence. Checkpoint round 4 at 275/250 and the start of round 7 at 17 Gold, 5 Temper and 2 Hearts on the archived path. Ignore generated local run UUIDs. Compare gameplay fields and history semantics. Verify portable import/export, local saves, account Tip merge and Worker integration with local D1/R2 fixtures. Keep all browser sign-ins, purchases, retries and restore tests in local disposable accounts.

**Viewport and accessibility coverage.** Run the core path at 1280×900 with mouse and keyboard, 390×844 and 320×740 with touch, and a short landscape viewport. Include 200% text zoom, reduced motion, screen reader names, native focus order, Escape/Back, focus restoration and visible control focus. Verify the goal, selected hand, action dock, modal close control and final-Heart count remain reachable. Check currency gains without relying on color and the final Heart without relying on animation. Capture the whole card/viewport for visual regressions.

**Comprehension gate.** Use the local walkthrough to check deterministic mechanics, then give five people who have never played an uncoached first visit. Ask at the decision, “Which hand will you play?”, “What will rerolling these dice cost?”, “What did you earn?”, and, when offered Battery Pack, “Could this help you now or later?” Use a separate one-Heart fixture and a Charge Flame choice for participants who do not reach those states naturally. Record the choice, prediction, hesitation and observed outcome. The suggested release threshold is at least four of five independently predict each core outcome, with no silent wrong-hand commits, lost guidance, hidden attachments or inaccessible controls in the scripted checks. Repeat any failed scenario after revision. Use the observations to identify where the next revision is needed.

## G. Feedback coverage checklist

A checked box means the plan has a disposition and a verification case. The implementation gates are in section F. See the [local implementation and verification report](new-player-experience-implementation.md) for the results.

- [x] F01 → C3, C4. Identify Ones versus Three of a Kind before committing. Keep the first-score explanation tied to that choice.
- [x] F02 → C4. Offer a legal reroll after the first hand even when Pair is playable.
- [x] F03 → C2, C5. Explain Gold and Temper from the payout with direct term inspection.
- [x] F04 → C1, C5. Keep the first Shop Tip readable and introduce Temper on a positive gain.
- [x] F05 → C1, C6. Keep boss guidance readable and disclose Gold and Temper at introduction and on revisit.
- [x] F06 → C2, C7, C10. Explain Charge and Flames before an item choice and through later use.
- [x] F07 → C5. Distinguish zero source rows and zero totals visually and audibly.
- [x] F08 → C8. Verify the painted Conjoined attachment clears the Buy button at desktop and phone sizes.
- [x] F09 → C9. Identify the last Heart through text and a brief motion cue. Distinguish an actual loss from a safe retreat.
- [x] F10 → C1, C2, C7, C10. Support definitions in every relevant Tip variant and retain the parent when opening or closing them.

## H. Open design decisions

1. **What counts as having read a Tip?** Recommend Got It as the durable acknowledgment for new exposures. Let players act immediately and retire stale content. Honor historical seen keys. A minimum on-screen duration would reduce repeated exposure but still guesses when someone finished reading. Permanently marking on the next action also risks treating an accidental click as comprehension.
2. **How much should a first zero-Temper payout reveal?** Recommend a Gold-only payout lesson and no empty Temper section until the resource has been earned. Keep the HUD balance and explicitly promised encounter bonuses inspectable. The alternative is a subdued zero-Temper line from the outset. It provides a more uniform receipt at the cost of introducing an unexplained resource earlier.
3. **Should a pre-Flame Battery Pack remain available?** Recommend keeping the offer with a short, state-aware prerequisite. It preserves the choice to invest in a future build and the current seeded offer pool. Gating the item until capacity rises would simplify the choice but changes offer distribution, repetition and strategy. That would be a separate balance decision.

The recommended options preserve existing balance. The three recommended options were approved for local implementation.
