# Feedback evidence and coverage

These are the original submissions in server order. Spelling is unchanged. Each lettered finding inherits the quote, time, screen and action directly above it. Numbers refer to global Rounds. The note anchor identifies reporting time, which may follow the underlying event. File names without paths are under src, src/game, src/components or src/dev. See recommendations.md for work order, benefit and approval.

Confidence concerns the diagnosis. High means source or replay establishes the behavior. Medium means an interpretation or design hypothesis. No event log can disprove a reading or pacing complaint. Intended means authored by current code, without implying design approval.

## N01 · 18:59:19 ET · A22 · R2 · shop:shop

> The intro sequences for the 3rd and 6th rounds should come right before the round now and not before the prior camp.

### N01a · Treasury reveal arrives before preparation

P2 · Flow · High confidence · Authored behavior, reception subjective. Players crossing this transition.

App.tsx 179,541 and engine.ts 1131 gate the prior Shop. A21,157,360 dismissed the preview before R3,9,15. Intended early planning costs context.

**Response** — Move the full beat to arrival. Keep a compact Camp rule link. Arrival only loses preparation information.

### N01b · Trial reveal interrupts Camp

P1 · Flow · High confidence · Authored behavior, reception subjective. Players crossing this transition.

A78 and 219 dismissed before the final Camp. The King later introduces the battle again. Two independent gates repeat the setup.

**Response** — Keep one King entrance with the live rule and preserve inspection in Camp. Moving both sequences later stacks delays.

## N02 · 19:01:56 ET · A40 · R3 · shop:shop

> Getting gold from a Treasury or similar round should instantly put the gold into your total with a particle animation, like a gold die or jackpot. Then the totals for earned gold don't have to go in the summary.

### N02a · Earned Treasury money feels disconnected from play

P1 · Clarity · High confidence · Authored behavior, reception subjective. Especially new or returning readers.

R3 A38 paid 15 base plus 5 Archive bonus on clear. treasuries.ts records bonus separately. Immediate spendable income would change Bust, interest and resource effects.

**Response** — Show each gain at the source in a pending Treasury subtotal. Immediate wallet credit requires economic and rollback redesign.

### N02b · Summary repeats earnings

P2 · Clarity · High confidence · Authored behavior, reception subjective. Especially new or returning readers.

RoundSummaryScreen.tsx 28–37 lists guaranteed and bonus separately. Currently this is the actual settlement receipt.

**Response** — Collapse to one paid total with breakdown on demand. Removing totals entirely makes verification harder.

## N03 · 19:05:07 ET · A63 · R4 · shop:shop

> The merchant should have an intro sequence and the outro is way too fast. We probably don't need the outro anyway. Also NPCs should only ever say a single line.

### N03a · Merchant lacks an entrance beat

P2 · Flow · High confidence · Authored behavior, reception subjective. Players crossing this transition.

MerchantScreen.tsx 79–88,172–177 starts a 1050 ms pose and greeting inside the shop. A60 had no separate scene. Presence is easy to miss.

**Response** — Use a single skippable arrival attached to the existing transition. Standalone modal adds another stop.

### N03b · Farewell cannot be read comfortably

P1 · Visual · High confidence · Authored behavior, reception subjective. Readers and motion-sensitive players.

A62 leaves. App.tsx 89–94,533 removes the farewell after 750 ms regardless of reading progress. Explicit timer confirmed.

**Response** — Remove the timed reading requirement. A longer fixed wait still excludes slow readers.

### N03c · Outro seems unnecessary

P2 · Design · High confidence · Authored behavior, reception subjective. Players learning this rule.

A62,218,395 all leave through the same path. The message is cosmetic, with no choice.

**Response** — Cut routine exits and keep purchase feedback in the shop. Removing every reaction can weaken personality.

### N03d · NPCs take too many lines

P1 · Pacing · Medium confidence · Authored behavior, reception subjective. Readers and repeat players.

MerchantScreen.tsx 175–177 exposes more greeting lines. A63 was already back in Camp. No record of which lines were read.

**Response** — Default to one line per beat across encounters. A rigid one-line limit risks concealing obligations.

## N04 · 19:05:34 ET · A63 · R4 · shop:shop

> Items maybe a bit too expensive. Let's try lowering them a bit

### N04a · Items compete heavily for Gold

P2 · Balance · Medium confidence · Authored behavior, reception subjective. Players with similar resources.

merchant.ts 32–35 prices tiers at 15/30/45/60. Whistle took 30 of 38. A394 spent 45 of 46. The middle visit had 49 and no purchase. Intended tradeoff, real liquidity pressure.

**Response** — Test modest reductions only against matched shelves. Broad cuts could crowd out Dice and remove scarcity.

## N05 · 19:07:18 ET · A79 · R5 · shop:shop

> Yeah, let's not do a dedicated reveal for the final trial. Just the king intro is enough

### N05a · King intro can replace the dedicated Trial reveal

P1 · Flow · High confidence · Authored behavior, reception subjective. Players crossing this transition.

A79 follows the second preannouncement. A85 starts Horatio. This refines N01b and should take precedence over moving both scenes.

**Response** — Consolidate the reveal and keep optional Trial inspection. Removing rule access penalizes preparation.

## N06 · 19:12:33 ET · A108 · R6 · roundSummary

> There should be some kind of indication that the battle is ending. Maybe the board flashing a relavent color and a banner saying "[name] has run out of moves."

### N06a · End of battle feels abrupt

P1 · Clarity · High confidence · Authored behavior, reception subjective. Especially new or returning readers.

A107 and A261 finished by opponent exhaustion below both End Zones. battle.ts 309–332 settles immediately. BattlePreview.tsx 1215 marks team exhaustion but offers no equivalent advance cue here.

**Response** — Name the exhausted participant and state why the leader won in the existing outcome transition. Predictive warnings can be wrong before optional actions settle.

### N06b · A banner or board flash might signal the finish

P2 · Visual · High confidence · Authored behavior, reception subjective. Readers and motion-sensitive players.

The observed path bypassed Knockout effects. BattlePreview.tsx 612,1578 distinguishes the outcome. No video of the last frame.

**Response** — Use a short text cue with an accessible announcement. A flash alone misses reduced-motion and nonvisual users.

## N07 · 19:14:14 ET · A118 · R6 · infernoVisit

> Again NPCs should never have more than one dialogue line. Also I thought we were going to have the inferno not speak directly to the player. Also I want to update NPC interactions so that NPCs dialogue always appears before their eyes and name is announced.

### N07a · Repeated request for one-line NPC dialogue

P1 · Pacing · High confidence · Authored behavior, reception subjective. Readers and repeat players.

A118 opens ChapterInferno.tsx 14–35. Its array and Continue control permit several beats even with Skip. Repeat signal strengthens N03d.

**Response** — Keep one premise and the choice visible. Skip alone still makes readers hunt for necessary rules.

### N07b · Inferno speaks directly despite expected distance

P1 · Design · Medium confidence · Intent unclear. Players learning this rule.

ChapterInferno.tsx closings and FlameSelectionScreen.tsx 39 address the player directly. Authored behavior confirmed, prior narrative intent unresolved.

**Response** — Decide whether the Inferno is impersonal before rewriting. Keeping direct speech retains personality but conflicts with the expected tone.

### N07c · Speech should precede identity

P2 · Flow · Medium confidence · Authored behavior, reception subjective. Players crossing this transition.

ChapterInferno renders eyes and title with dialogue. QuestEncounter.tsx 138 also presents the speaker in CharacterStage. Existing order varies.

**Response** — Use the line before the reveal on first meetings where identity is not needed yet. Withholding identity on repeat visits can impede quick decisions.

## N08 · 19:15:50 ET · A119 · R6 · flameSelection

> Way too much flavor text and info on the flame selection screen. We need to reduce. We probably don't need to have the infornos eyes visible when selecting flames. Also there is too much info on the flames. There should be a more concise and clear way to explain the flames

### N08a · Gift screen has competing flavor and instructions

P1 · Clarity · High confidence · Authored behavior, reception subjective. Especially new or returning readers.

A119 displays Minigun, Box Set and Full of Grace. FlameSelectionScreen.tsx 38–46 stacks the title, direct address and Ember instructions before choices.

**Response** — Lead with the choice and one investment rule. Moving all instructions into help hurts first-use comprehension.

### N08b · Inferno eyes compete with the choices

P2 · Visual · High confidence · Authored behavior, reception subjective. Readers and motion-sensitive players.

The conditional eye block is mounted in gift mode at A119 and A292. No viewport telemetry to quantify displacement.

**Response** — Keep eyes in the reveal, reclaim the selection space. Removing all identity cues can detach the gift from its giver.

### N08c · Individual Flame text is hard to compare

P1 · Clarity · Medium confidence · Authored behavior, reception subjective. Especially new or returning readers.

flames.ts and effectDescriptions.ts convey trigger, scaling and sometimes future payoff. Box Set never paid. That does not establish misunderstanding.

**Response** — Use comparable trigger, current benefit and growth preview rows. Overcompression may hide first-Play or side limits.

## N09 · 19:16:50 ET · A120 · R6 · infernoVisit

> The stoking screen also has way too much text and does not express what we are looking at

### N09a · Stoking asks for too much reading

P1 · Clarity · High confidence · Authored behavior, reception subjective. Especially new or returning readers.

A120 has 15 Gold and untouched Box Set. ChapterInferno.tsx 37–53 shows two effect descriptions around the slider and a 100G denominator.

**Response** — Replace repeated prose with a compact change preview. Icons alone would obscure the cost.

### N09b · What the investment represents is unclear

P1 · Interaction · Medium confidence · Authored behavior, reception subjective. Players switching contexts.

A121 puts 5 into Box Set. The selector starts at 1. Current investment, chosen spend and capacity are different concepts. Existing responses are correct.

**Response** — Label spend, remaining wallet and before/after effect explicitly. A generic progress bar can imply guaranteed payoff.

## N10 · 19:21:00 ET · A136 · R7 · shop:shop

> The cargo dice descriptions are too technical and give too much info that the player doesn't need. It's another case of player facing text being too much and not being consice and readable.

### N10a · Cargo descriptions read like technical specifications

P1 · Clarity · High confidence · Authored behavior, reception subjective. Especially new or returning readers.

At A136 all three Cargo Dice were stored. cargoCopy.ts 5–21 explains level formulas, forging and exceptions together. Most urgent information was safe storage and delivery liability.

**Response** — First show this Die’s current restriction and delivery risk. Hide neither the permanent break nor the Left Hand risk.

### N10b · Technical copy is a wider readability pattern

P2 · Clarity · Medium confidence · Authored behavior, reception subjective. Especially new or returning readers.

The note spans Cargo and general text. Repeated numeric rules in cargoCopy and Flame selection share the same structure.

**Response** — Review in context, keeping advanced detail expandable. Blanket shortening can remove important exceptions.

## N11 · 19:24:08 ET · A158 · R8 · shop:shop

> The mint description was confusing. The headline here is that we need to review all player facing text. Especially new things

### N11a · Mint rule is difficult to parse

P1 · Clarity · High confidence · Authored behavior, reception subjective. Especially new or returning readers.

A157 preview. treasuries.ts 23–25 describes an extra equipped Die after manual Left Hands plus five payout ranges and a cap. R9 earned 17.

**Response** — Lead with the action and result. Put the payout lookup underneath. Hiding the face schedule makes deliberate planning harder.

### N11b · New text needs an editorial review

P1 · Clarity · Medium confidence · Authored behavior, reception subjective. Especially new or returning readers.

A158 is the fourth text-related screen family called out. No basis to label every tooltip bad.

**Response** — Prioritize the observed journey, then review shared terminology. A global rewrite before retest could lose precision.

## N12 · 19:26:30 ET · A165 · R9 · round

> We should also see the gold appear at the mint during the round

### N12a · Mint earnings need in-Round feedback

P1 · Clarity · High confidence · Authored behavior, reception subjective. Especially new or returning readers.

A165 follows two manual Left Hands. Four triggers ultimately paid 17. At this exact action ID 8 appeared in slot 3. See I01 in experience.md. Three Golden awards were separate. effects.ts 4765 and RoundSummaryScreen defer the Treasury payout.

**Response** — Show a provisional gain with the extra roll and cap progress. Direct credit can double-pay if settlement remains unchanged.

## N13 · 19:28:06 ET · A175 · R9 · shop:shop

> I want to address the labeling of "guaranteed" gold and temper in the round report. It seems like a clunky label

### N13a · Guaranteed Gold and Temper labels feel clumsy

P3 · Clarity · High confidence · Authored behavior, reception subjective. Especially new or returning readers.

A175 follows 15 base Gold, 2 Temper and 17 bonus Gold. EncounterBonus.tsx and RoundSummaryScreen.tsx repeat guaranteed wording.

**Response** — Use Treasury base and Bonus with on-clear condition. Base alone may imply payout even on failure.

## N14 · 19:29:44 ET · A191 · R10 · round

> I like a lot about the map. There maybe too many decorations currently. We may want to favor fewer but bigger decorations. Also, I don't know what grid we are using for the layout of the round points on the map, but it is definitely not the 9x9 grid we discussed

### N14a · Map is enjoyable

PRESERVE · Positive · Medium confidence · Authored behavior, reception subjective. Campaign players.

A191 occurs immediately after travel to R10. WorldMap.tsx uses six destinations with a progressive path. The note does not isolate which element was liked.

**Response** — Preserve the route and visual identity while comparing variants. Large redesign could lose a successful moment.

### N14b · Decorations feel numerous

P2 · Visual · High confidence · Authored behavior, reception subjective. Readers and motion-sensitive players.

worldMap.ts 129–135 caps placements at 32. This Riverside map places 30 groups, each potentially several shapes. Density is real, clutter is perceptual.

**Response** — Compare a lower density on the same seed. Too few features can erase the rationale for detours.

### N14c · Try larger scenery

P2 · Visual · Medium confidence · Authored behavior, reception subjective. Readers and motion-sensitive players.

WorldMap.tsx 85–110 draws groups on the same square viewBox. Screen size is unknown. Larger shapes were a proposal, not a tested result.

**Response** — Scale selected landmarks after reducing count. Blind enlargement could overlap routes or labels.

### N14d · Route does not read as a 9×9 grid

P2 · Perception · High confidence · Authored behavior, reception subjective. Especially small screens.

worldMap.ts 68 has 81 points. WorldMap.tsx 41,185–190 uses 72 + 52x and inverted y. Militant starts with two five-unit runs and uses only five x values. Geometry passes, visual legibility remains open.

**Response** — Review this seed at actual phone size and compare silhouettes. A visible grid would add clutter and undermine geography.

## N15 · 19:33:02 ET · A220 · R11 · shop:shop

> If we move the merchants intro to before the shop, then we can not show him during the actual shop and retain the normal UI header

### N15a · Separate the Merchant greeting from shopping

P2 · Flow · Medium confidence · Authored behavior, reception subjective. Players crossing this transition.

A217–218 opened and left without buying. The introduction shares the shelf. A220 was already past it.

**Response** — Combine greeting with arrival, without extra mandatory input. A new scene could slow repeat visits.

### N15b · Keep the normal shop header while browsing

P2 · Interaction · High confidence · Authored behavior, reception subjective. Players switching contexts.

App.tsx 506 suppresses TopHud for Merchant. MerchantScreen mounts eyes and speech in the store. Intentional layout divergence.

**Response** — Retain familiar resource and menu anchors after greeting. Duplicate wallet indicators could disagree during transfers.

## N16 · 19:39:44 ET · A265 · R12 · specialOffer

> The battles seem to use different UI elements where it is entirely unnecessary. The hamburger menu, the reroll button, etc. these elements act differently than they do ina regular round. These inconsistencies are not good.

### N16a · Battle UI breaks familiar conventions

P1 · Interaction · High confidence · Authored behavior, reception subjective. Players switching contexts.

A265 follows Magnus. BattlePreview.tsx implements a separate action surface from RoundScreen.tsx. Different turn constraints explain some divergence.

**Response** — Audit the same tasks side by side and reuse control conventions. Removing battle-only ownership locks would permit invalid input.

### N16b · Hamburger behaves differently

P1 · Interaction · Medium confidence · Authored behavior, reception subjective. Players switching contexts.

BattlePreview.tsx 924,1007 opens its own modal with pause and inspection gates. App supplies ordinary menu behavior. No click log identifies the exact failed expectation.

**Response** — Match common actions and return behavior, preserving pause. Offering incompatible run actions mid-turn risks state loss.

### N16c · Reroll behaves differently

P1 · Interaction · Medium confidence · Authored behavior, reception subjective. Players switching contexts.

RoundScreen.tsx 201,319 handles selection, Magic and cost. BattlePreview.tsx 537,1603 adds AP and observed-board locks. Three human rerolls accepted in each match. No rejected input record.

**Response** — Align label, cost and disabled reason. Keep AP and charge rules. Identical wording could hide the extra AP cost.

## N17 · 19:41:33 ET · A265 · R12 · specialOffer

> A lot of the new screens need cleaning up because there is too much text. For instance, there is too much text on the quest return screen for the caravan and then there isn't even a thank you dialogue at the end. It just jumps to the reward and maybe there was something, but it went by incredibly fast

### N17a · Caravan return screen is overloaded

P1 · Clarity · High confidence · Authored behavior, reception subjective. Especially new or returning readers.

A264 reviewed all three physical Dice for 60 Gold. CaravanDelivery.tsx and QuestEncounter.tsx mix dialogue, selection and settlement. No forged extras here.

**Response** — Compact the complete case to due, returning and payout. Removing review can destroy attached components unintentionally.

### N17b · No readable thank-you before reward

P1 · Flow · High confidence · Intent unclear. Players crossing this transition.

QuestEncounter.tsx 107–121 sets a completion reply for Collector but no equivalent successful Caravan reply. A265 goes directly to specialOffer. Missing acknowledgment confirmed.

**Response** — Use existing reward header for a short receipt. A separate modal would worsen pacing.

### N17c · Transition is too fast to know what happened

P1 · Pacing · High confidence · Authored behavior, reception subjective. Readers and repeat players.

Exit pose begins after 350 ms and submits at 1250 ms, both zero with reduced motion. Exact playback preference unknown.

**Response** — Keep confirmation visible while the reward is chosen. Longer timers still disappear and penalize repeat visits.

## N18 · 19:44:17 ET · A292 · R12 · flameSelection

> Epinephrine is not worth it as it exists. Maybe it should be less, like x3 but for all hands

### N18a · Epinephrine looks poor value

OBSERVE · Balance · Medium confidence · Authored behavior, reception subjective. Players with similar resources.

A292 offered it with three Lives. flames.ts 487 requires exactly one at Round start and first Play. First eligible Play would have been A457. Never owned.

**Response** — Clarify the trigger and test last-Heart openings on more builds. Buffing a rare forced condition can reward staying at one Life.

### N18b · Consider ×3 across all Hands

OBSERVE · Design · Medium confidence · Authored behavior, reception subjective. Players learning this rule.

Only one qualifying attempt. Matched arithmetic in scoring.md suggests a large increase even after removing Charge. Duration and investment curve need approval.

**Response** — Test separately before changing availability or multiplier. An all-Round factor rewards deliberately losing Hearts.

## N19 · 19:44:54 ET · A294 · R12 · infernoVisit

> The flame investment screen goes away before the gold is done flying to the flame

### N19a · Investment page disappears before coins finish

P1 · Confirmed presentation defect · High confidence · Transition defect. Players using animated transfers.

A294 moves 45 Gold to Third Rail. engine.ts 1646 changes to closing immediately. CurrencyTransfers.tsx 70–79 excludes STOKE_FLAME from delayed target handling. ChapterInferno replaces the slider in that render. No missing money.

**Response** — Keep the destination mounted through landing with skip and reduced-motion snap. Delaying the transaction itself risks duplicate spend on reload.

## N20 · 20:05:01 ET · Overall

> I am worried about some of the pacing with all of the new additions. The game definitely does not feel polished yet. And it can feel like there is A LOT going on fast which is not ideal. I do think the battles can be a good addition

### N20a · Combined additions create friction

P1 · Pacing · Medium confidence · Authored behavior, reception subjective. Readers and repeat players.

475 commands and 44 battle turns. N03,07,08,09,16,17 pinpoint switches. Overall elapsed time includes writing feedback.

**Response** — Consolidate repeated reveals and test one Chapter with novice and returning players. Cutting thinking time is different from removing repetition.

### N20b · Build feels unfinished

P1 · Usability · Medium confidence · Intent unclear. Campaign players.

Confirmed farewell timer, transient investment target and missing completion receipt support this judgment. No evidence of ledger corruption.

**Response** — Prioritize transition continuity and familiar controls. Cosmetic fixes alone may miss cognitive load.

### N20c · Many things happen too quickly at once

P1 · Pacing · Medium confidence · Authored behavior, reception subjective. Readers and repeat players.

A261–266 bundles outcome, summary, settlement, review, reward and Camp. Time between clicks is unmeasured.

**Response** — Leave key results visible into the next decision. Extra pauses or persistent HUD text would worsen the problem.

### N20d · Battles could be a good addition

PRESERVE · Positive · Medium confidence · Authored behavior, reception subjective. Campaign players.

Two distinct human restrictions, two clear wins and a request for better closure. Positive potential rather than endorsement of every turn.

**Response** — Keep the differential and tactical rules during polish. Removing comparison wins would change both observed results.

## Coverage · 20 submissions, 45 observations

| Source | Reported at | Investigations | Count |
| --- | --- | --- | --- |
| N01 | A22 · R2 · shop:shop | N01a, N01b | 2 |
| N02 | A40 · R3 · shop:shop | N02a, N02b | 2 |
| N03 | A63 · R4 · shop:shop | N03a, N03b, N03c, N03d | 4 |
| N04 | A63 · R4 · shop:shop | N04a | 1 |
| N05 | A79 · R5 · shop:shop | N05a | 1 |
| N06 | A108 · R6 · roundSummary | N06a, N06b | 2 |
| N07 | A118 · R6 · infernoVisit | N07a, N07b, N07c | 3 |
| N08 | A119 · R6 · flameSelection | N08a, N08b, N08c | 3 |
| N09 | A120 · R6 · infernoVisit | N09a, N09b | 2 |
| N10 | A136 · R7 · shop:shop | N10a, N10b | 2 |
| N11 | A158 · R8 · shop:shop | N11a, N11b | 2 |
| N12 | A165 · R9 · round | N12a | 1 |
| N13 | A175 · R9 · shop:shop | N13a | 1 |
| N14 | A191 · R10 · round | N14a, N14b, N14c, N14d | 4 |
| N15 | A220 · R11 · shop:shop | N15a, N15b | 2 |
| N16 | A265 · R12 · specialOffer | N16a, N16b, N16c | 3 |
| N17 | A265 · R12 · specialOffer | N17a, N17b, N17c | 3 |
| N18 | A292 · R12 · flameSelection | N18a, N18b | 2 |
| N19 | A294 · R12 · infernoVisit | N19a | 1 |
| N20 | Overall | N20a, N20b, N20c, N20d | 4 |
