# Designer feedback · individual investigations

Each quotation applies in full to its component findings. Context is the reconstructed state after the anchor and the next command where available. The first R identifies the archive, the next R the displayed Round. Equipment uses internal short names and levels. A feedback anchor cannot identify the precise frame described. A prior event or subsequent reproduction is called out separately. See Technical for test families and Recommendations for dependencies and verification by risk.

P1 before another release, P2 schedule, P3 polish, OBSERVE gather evidence, PRESERVE protect. S copy or local adjustment, M component or interaction, L cross-system or rules risk. Confidence applies to the assessment, not prevalence. No confirmed run-invalidating P0. A missing primary action would become critical if no recovery exists.


## P7-N001 · R1 · normal · revision 21 · Seed roll-1ulvv9w-1gxjgop

> All of the dice rolled into the same central position, covering each other up. They are also really big. I only see the 6 die right now.

R1 · 2026-12-23 05:18:37.603 UTC · R1 · round · A0 · no reaction tag. C1 clockwork. A0 start → end of evidence. Wallet 0G 0T, 3 Hearts. Roster / Items / Flames · Basic I, Basic I, Basic I, Basic I, Basic I / – / –.

### P7-N001a · Rendering • unverified

**P1 M** · RiveDice.tsx · scheduleSurfaceUpdate

Five physical IDs are distinct at A0. A shared center suggests stale tray geometry during first layout. No original viewport or frame exists. A cold animated load deserves priority because four choices become invisible.

**Response** · Require five separate landing rectangles before launch or use static faces until measured. Check rotation and cold cache. Delaying all starts would penalize healthy devices.

### P7-N001b · Sizing • unverified

**P2 S** · DiceRow / DiceDock

The reported oversized six may amplify the overlap. The opening ledger cannot establish scale. Treat size independently from center alignment.

**Response** · Bound each surface to its slot after safe-area changes. Compare one, five and seven Dice. A global shrink loses touch area.

## P7-N002 · R3 · normal · revision 23 · Seed roll-15nqcs5-ffirr4

> I would prefer if dice had their descriptions in the info modal alone and instead have only their name visible. The descriptions add too much clutter to the screen

R3 · 2026-12-24 03:31:38.281 UTC · R1 · shop:shop · A10 · negative. C1 militant. A10 UNLOCK_SHOP_EXIT → SET_SHOP_STAGE. Wallet 5G 0T, 3 Hearts. Roster / Items / Flames · Basic I, Basic I, Basic I, Basic I, Basic I / – / –.

### P7-N002 · Density • high

**P2 M** · ShopScreen / effectDescriptions

R3 at its first shelf repeats the old Cargo readability problem. Names help an expert scan but a newcomer cannot price an unfamiliar effect by name.

**Response** · Try name plus one verb and Info, with a names-only comparison. Check new shoppers can explain the tradeoff before buying. Hiding restrictions increases mistakes.

## P7-N003 · R3 · normal · revision 23 · Seed roll-15nqcs5-ffirr4

> The royal mint and maybe other treasuries have bad descriptions. Perhaps the designs need work because they may be too complicated to express concisely

R3 · 2026-12-24 03:34:19.829 UTC · R2 · shop:train · A27 · no reaction tag. C1 militant. A27 SET_SHOP_STAGE → NEXT_ROUND. Wallet 11G 1T, 3 Hearts. Roster / Items / Flames · Basic I, Basic I, Basic I, Basic I, Basic I / – / –.

### P7-N003a · Terminology • high

**P2 S** · treasuries.ts · mintRule

Manual Left qualification, face bands and cap compete in one rule. R3 capped a failed attempt and cleared at 19 bonus. The incentive matters before a roll.

**Response** · Use “Play a Left Hand manually to roll for Gold.” Keep live total /25 with odds on tap. Test Free Play and face 7. Removing the table entirely hides upside.

### P7-N003b · Mechanical load • medium

**OBSERVE M** · treasuries.ts · TREASURIES

Repeated concern from 6A N11a extends to other Treasuries. R5 used seven types. A single complicated sentence does not establish seven complicated decisions.

**Response** · Compare predicting the next payout at Mint and Vault after shorter copy. Keep variation unless players still cannot predict it. Flattening removes preparation.

## P7-N004 · R4 · normal · revision 23 · Seed roll-12yvsd2-12rp4ul

> The PIPS and MULT rectangles are doing that thing again where they reappear after they merge together

R4 · 2026-12-24 14:01:11.213 UTC · R3 · round · A42 · negative. C1 clockwork. A42 PLAY pair → PLAY threes. Wallet 3G 5T, 2 Hearts. Roster / Items / Flames · Basic I, Basic I, Basic I, Basic I, Basic I / – / –.

### P7-N004 · Animation • unverified

**P1 M** · App / scoring playback

A42 follows the Foundry retry. Returning PIPS and MULT rectangles would suggest a second calculation. Each accepted result reconciles. Frame retention and remount are candidates.

**Response** · Capture the last merge frame and next idle frame under Skip and normal playback. Retire only the completed presentation key. Suppressing all returning nodes can hide Free Plays.

## P7-N005 · R4 · normal · revision 23 · Seed roll-12yvsd2-12rp4ul

> We can get rid of the skip playback button and banner. It is flashing in and out and moving the UI in a bad way

R4 · 2026-12-24 14:06:36.323 UTC · R5 · shop:train · A88 · no reaction tag. C1 clockwork. Battle near anchor. Shop metadata can refer to the underlying Camp. A88 BATTLE enter → PLAY twos. Wallet 0G 16T, 2 Hearts. Roster / Items / Flames · Basic I, Basic I, jackpot1, Basic I, Basic I / taxEvasion / –.

### P7-N005a · Layout • medium

**P1 M** · App / gameplay header

The flashing banner is itself distracting, independent of actual scoring time. It appears while playback is interruptible. No timing trace confirms flicker.

**Response** · Reserve one stable status line during consecutive beats. Film rapid low-value Hands. An always empty bar would waste mobile space.

### P7-N005b · Control • high

**P2 S** · App / Skip playback

Removing Skip entirely makes a long combination expensive for a short session. Earlier 6A pacing concerns support keeping escape from playback.

**Response** · Keep a stationary Skip target inside the existing bar, with keyboard access. Verify tap-through protection. A gesture alone hurts discoverability.

## P7-N006 · R4 · normal · revision 23 · Seed roll-12yvsd2-12rp4ul

> Jackpot dice should not act differently in battle. They should still only get gold if played in the final hand that wins the battle or the final hand before the opponent loses

R4 · 2026-12-24 14:10:23.733 UTC · R5 · shop:train · A104 · no reaction tag. C1 clockwork. Battle near anchor. Shop metadata can refer to the underlying Camp. A104 PLAY fives → PLAY chance. Wallet 0G 16T, 2 Hearts. Roster / Items / Flames · Basic I, Basic I, jackpot1, Basic I, Basic I / taxEvasion / –.

### P7-N006a · Rule mismatch • high

**P2 L** · effects.ts · tookLead, resolveJackpot

The live rule rewards taking a lead from behind or tied as well as ordinary winning Plays. A later loss need not erase the lead event under that rule. Battle-specific exceptions cost trust.

**Response** · Show “Earn 3 Gold per level when this Die scores on a clear or takes the lead in battle.” Verify repeated crossings. This preserves the incentive but adds mode text.

### P7-N006b · Settlement proposal • high

**OBSERVE L** · battlePersistence / effects

Crediting only the decisive or last pre-loss Hand would require remembering qualifying Dice across enemy exhaustion, allies and intervening actions. Hot Iron also uses this gate.

**Response** · Compare a separate once-at-victory Jackpot receipt with current take-lead credit. Decide whose Hand counts on allied wins and ties. Replay and budget tests are essential before approval.

## P7-N007 · R4 · normal · revision 23 · Seed roll-12yvsd2-12rp4ul

> After king heratio ran out of moves and I saw the banner, the screen went black and just showed king heratio for a second before showing the victory screen. That was weird and I don't want that to happen. In fact, I think that after king heratio runs out of moves, it should move to the round results screen like a normal round, so we can skip the. Victory screen as well.

R4 · 2026-12-24 14:12:53.210 UTC · R6 · roundSummary · A111 · no reaction tag. C1 clockwork. A111 BATTLE ack → CONTINUE_ROUND_SUMMARY. Wallet 29G 19T, 2 Hearts. Roster / Items / Flames · Basic I, Basic I, jackpot1, Basic I, Basic I / taxEvasion / –.

### P7-N007a · Reaction • high

**P2 S** · BattleFinish · reaction

Horatio lost by exhaustion 177–119. The eyes-only beat after the banner is authored. N024 later likes it. The abrupt blank feeling and the portrait have different causes.

**Response** · Keep the eyes while the outcome caption remains. Test exhaustion and KO with music off. Removing the reaction loses the later positive response.

### P7-N007b · Pacing • high

**P2 M** · BattleFinish · results

A111 already sits at Round Summary. A separate victory title after an explicit cause can require the player to parse the same result twice.

**Response** · Compare one receipt with margin, exhaustion and payout against the dedicated result. Keep details accessible. Do not obscure Heart or Quest consequences on defeat.

## P7-N008 · R4 · normal · revision 23 · Seed roll-12yvsd2-12rp4ul

> We need to keep the UI stable when we have the dialogue appear and then the NPC eyes appear. The text always seems to move when the eyes appear. I want to change my mind about not showing The inferno. We should show his eyes, but he doesn't talk yet. We can have a very similar text to what we have now, but we just show the infernos eyes instead of that flame symbol

R4 · 2026-12-24 14:15:19.061 UTC · R6 · flameSelection · A120 · no reaction tag. C1 clockwork. A120 ADVANCE_INFERNO_VISIT → CHOOSE_FLAME. Wallet 25G 19T, 2 Hearts. Roster / Items / Flames · Basic I, Basic I, jackpot1, Basic I, Basic I / taxEvasion / –.

### P7-N008a · Motion • medium

**P1 M** · characters/EncounterIntro

Line precedes identity. A changing center of mass makes the line hard to track even without a second utterance. No original recording shows the displacement.

**Response** · Reserve the final text baseline from the first frame. Check long lines at 320 and reduced motion. A fixed pixel height can clip enlarged text.

### P7-N008b · Narrative • high

**P2 M** · FlameSelectionScreen / ChapterInferno

The designer reverses part of 6A N08b and now wants eyes instead of a symbol. Discovery and lingering eyes over cards have distinct attentional costs.

**Response** · Try a dim eye reveal at arrival only. Compare with the existing emblem and test recognition later. Persistent eyes can overwhelm gift comparison.

### P7-N008c · Narrative • high

**PRESERVE S** · ChapterInferno / engulfment

The request keeps the Inferno silent early. R4 reached discovery but never a later assessment. Keeping distance preserves a reason to wonder.

**Response** · Keep impersonal text until realized use. Check ownership alone cannot trigger personal speech. Early dialogue would dilute the first recognition.

## P7-N009 · R4 · normal · revision 23 · Seed roll-12yvsd2-12rp4ul

> The inferno stoking screen skipped automatically after I pressed the +5 button once. Surely there should be a continue button for this.
>
> Also, I am almost certain that we should not have the inferno after the last camp. I don't like the post inferno stoking screen. So I am leaning toward putting the inferno interaction after the final trial and before the camp so we can get rid of that screen.

R4 · 2026-12-24 14:17:46.153 UTC · R6 · infernoVisit · A122 · no reaction tag. C1 clockwork. A122 STOKE_FLAME → ADVANCE_INFERNO_VISIT. Wallet 20G 19T, 2 Hearts. Roster / Items / Flames · Basic I, Basic I, jackpot1, Basic I, Basic I / taxEvasion / lowball 5.

### P7-N009a · Agency • high

**P1 M** · FlameInvestment / effects · STOKE_FLAME

A121 Lowball, A122 +5, A123 closing. The transaction succeeded once. The first increment also ends new-gift investment, unlike repeated Camp increments. The 6B transfer fix did not resolve this.

**Response** · Allow repeated increments with an explicit Done or choose amount then confirm. Verify reload between increments, last Gold and Bonfire. Repeated acceptance changes legal command order.

### P7-N009b · Sequence • high

**P2 L** · ChapterInferno / ShopScreen

Final Camp, gift, another investment surface and opening Quest compress separate decisions. Moving the gift before Camp would expose it to different balances and later spending.

**Response** · Prototype Trial → settlement → gift → one Camp. Compare a return link to the existing investment tab. Audit Quest reward ordering and Chapter snapshots before changing rules.

### P7-N009c · Redundancy • high

**P2 M** · FlameInvestment · eligible

Dislike of the separate post-gift step can persist even though 6D shares the component. Only the new instance is eligible here.

**Response** · Offer “Invest now” or “Later at Camp” if the next opportunity is explicit. Verify the ability to fund the next Round. Deferral could remove a useful first boost.

## P7-N010 · R4 · normal · revision 23 · Seed roll-12yvsd2-12rp4ul

> I don't like the quick auto-continue on the NPC appearances. I want to be able to press continue on them. And we could give them a few seconds before we auto skip. We can follow a similar formula to the map continue button

R4 · 2026-12-24 14:20:02.137 UTC · R7 · quest · A124 · no reaction tag. C2 corrupted. A124 SHOW_QUEST_OFFER → ACCEPT_QUEST. Wallet 20G 19T, 2 Hearts. Roster / Items / Flames · Basic I, Basic I, jackpot1, Basic I, Basic I / taxEvasion / lowball 5.

### P7-N010a · Reading time • high

**P2 S** · EncounterIntro · hold

The timed automatic reveal addressed clicks but does not guarantee a comfortable reading window. Earlier 6A N20c anticipated this tension.

**Response** · Offer a hold-to-read preference or pause on focus. Verify long text with screen readers. A mandatory stop on every return would restore the interruption.

### P7-N010b · Navigation • medium

**P2 M** · EncounterIntro / RunMapTransition

A visible countdown like travel would make control predictable. An unlabeled full-screen tap and a visible button have different discoverability.

**Response** · Compare a quiet Continue with delayed auto-advance. Preserve Skip and swallow the triggering input. Test a second tap over Accept.

## P7-N011 · R4 · normal · revision 23 · Seed roll-12yvsd2-12rp4ul

> The pelts might sell for too much. Maybe they should only be 5 each to make the player want to hold onto them for the quest more

R4 · 2026-12-24 14:27:50.575 UTC · R9 · shop:flames · A197 · no reaction tag. C2 corrupted. A197 SELL_ITEM → RETRY_ROUND. Wallet 25G 22T, 1 Hearts. Roster / Items / Flames · Basic I, Basic I, jackpot1, Basic I, Basic I / taxEvasion / lowball 35.

### P7-N011 · Incentive • high

**OBSERVE M** · items · pelt / hunterReward

Immediate sale is 10. R4 sold three for 30 without reaching delivery. Earlier liquidity can be rational when facing the Mint.

**Response** · Compare 5 and 10 with slot pressure and survival held visible. A lower floor may punish struggling players more than it encourages delivery.

## P7-N012 · R4 · normal · revision 23 · Seed roll-12yvsd2-12rp4ul

> Getting enough gold to kickstart the run feels kind of hard. Not sure. There may just be too much going on too which makes it harder to figure out a clear objective to follow overall. We should consider curating the reveal of certain things, like maybe you can only buy dice from the merchant or something (not that we should do that). That would indicate to the player that they should focus on hand training

R4 · 2026-12-24 14:31:29.756 UTC · overall · no reaction tag. C2 corrupted. A210 PLAY threes → end of evidence. Wallet 25G 22T, 0 Hearts. Roster / Items / Flames · Basic I, Basic I, jackpot1, Basic I, Basic I / taxEvasion / lowball 35.

### P7-N012a · Onboarding • medium

**P1 M** · ShopScreen / round payouts

R4 spent 129G and finished with 25 after rollback. End balance cannot disprove opening scarcity. R5 later banked 910 Interest, which describes a different phase.

**Response** · Show the next affordable improvement and what it leaves in reserve. Compare first two Camps from fresh seeds. Extra starting Gold would also accelerate strong runs.

### P7-N012b · Cognitive load • high

**P1 M** · ShopScreen / training

The first shelf asks for a valuation before a player knows what their Hands lack. N002 and N051 echo 6A N20a.

**Response** · Lead with a one-line next Goal and available Training example. Keep alternatives open. Test whether a novice can identify a plan without a scripted choice.

### P7-N012c · Curation • high

**OBSERVE L** · merchant.ts / ShopScreen

Merchant-only Dice was explicitly tentative. R4 bought a Die for 15, and delaying equipment could make randomized visits disproportionately important.

**Response** · Test progressive disclosure before moving inventory. Compare early purchase diversity and access before the first Treasury. Do not gate Dice without design review.

### P7-N012d · Strategy cue • medium

**P2 S** · ShopScreen · Training

A cheap Training choice is easy to overlook among large cards. The long run eventually used 634 Training actions.

**Response** · Preview one affordable Hand’s current and next MULT on request. Check that it does not imply a recommended universal build or add overlapping text.

## P7-N013 · R5 · normal · revision 23 · Seed roll-1ch0wml-yoi6c9

> Maybe the tax office should be that you are given 25 gold at the start and then every right hand actually takes five gold from you

R5 · 2026-12-24 14:34:10.200 UTC · R3 · round · A21 · no reaction tag. C1 militant. A21 NEXT_ROUND → PLAY fullHouse. Wallet 11G 10T, 3 Hearts. Roster / Items / Flames · Basic I, Basic I, Basic I, Basic I, Basic I / – / –.

### P7-N013 · Tax Office • high

**OBSERVE L** · treasuries.ts · tax

R5 received 15 variable after two Right Hands. Giving 25 first and clawing back 5 each is equivalent only if none is spent, lost or used for Interest.

**Response** · Show a depleting “25 reserved” at entry and debit that visually. Test zero, five Rights and Bust. Spendable advances risk debt or farming.

## P7-N014 · R5 · normal · revision 23 · Seed roll-1ch0wml-yoi6c9

> Why does the merchant shop have a different UI? The continue button is not at the bottom and it just feels different and weird

R5 · 2026-12-24 14:36:16.607 UTC · R3 · merchant · A26 · no reaction tag. C1 militant. A26 CONTINUE_ROUND_SUMMARY → MERCHANT. Wallet 51G 13T, 3 Hearts. Roster / Items / Flames · Basic I, Basic I, Basic I, Basic I, Basic I / – / –.

### P7-N014a · Consistency • high

**P2 M** · MerchantPreview / TopHud

The shared header resolved one 6A issue, while shelf structure and exit still identify another mode. It is reasonable for stock to differ without moving navigation.

**Response** · Use the same footer frame with Merchant-specific refresh and departure. Retain specialty and sold labels. Test long shelves and replacement dialogs.

### P7-N014b · Reach • high

**P1 S** · MerchantPreview · departure

The expected bottom exit is a motor habit. Reaching for it near a purchase grid raises cost even if the screen works.

**Response** · Pin Continue in the Camp location after transfers. Verify at 320 with a full inventory and safe area. Never overlay the last offer.

## P7-N015 · R5 · normal · revision 23 · Seed roll-1ch0wml-yoi6c9

> Why are there different playback speeds for battles vs regular rounds. There is a real smell that the rounds and battles are implemented VERY differently and are not sharing all that they should

R5 · 2026-12-24 14:41:54.442 UTC · R6 · shop:shop · A91 · confused. C1 militant. A91 UNLOCK_SHOP_EXIT → BUY_DIE. Wallet 54G 15T, 3 Hearts. Roster / Items / Flames · basic2, bonus1, jackpot1, basic2, Basic I / – / –.

### P7-N015a · Playback • high

**P2 M** · uiSettings / BattlePreview

Ordinary preferences offer Sequenced or Instant. Battle additionally offers Standard and Accelerated and maps non-Instant back to sequenced. The difference is real.

**Response** · Make the same global choice readable on both screens. Retain battle speed override only if labeled. Test persisted preferences after returning to Camp.

### P7-N015b · Interaction consistency • high

**P1 M** · BattlePreview · perform / DiceDock

6B shared parts of the UI. Separate selection, animation and tray wiring remain. N023, N041 and N044 expose actual consequences.

**Response** · Specify common contracts for selection, direct actions and final faces. Test equivalent boards side by side. A wholesale battle rewrite risks AP and ownership errors.

## P7-N016 · R5 · normal · revision 23 · Seed roll-1ch0wml-yoi6c9

> We don't need the UI at the top if the player can unlock dice by clicking them at the bottom

R5 · 2026-12-24 16:05:57.051 UTC · R11 · shop:flames · A228 · no reaction tag. C2 draconian. Battle near anchor. Shop metadata can refer to the underlying Camp. A228 UNLOCK_WARDEN_DIE move → PLAY ones. Wallet 0G 13T, 2 Hearts. Roster / Items / Flames · clockwork1, bonus2, jackpot4, golden2, basic5 / discountCard / highRoller 51.

### P7-N016 · Redundancy • medium

**P2 S** · BattlePreview · wardenLockedIds

A228 is Severus, where visible locked Dice and a top instruction may compete. The exact referenced control was not recorded.

**Response** · Keep the bottom action and a compact remaining-count cue. Compare first-time discovery before hiding instructions. Preserve accessible unlock targets.

## P7-N017 · R5 · normal · revision 23 · Seed roll-1ch0wml-yoi6c9

> I think that if playing a hand would win the round or in a battle it would put the opponent into their last stand, then the yellow striped projection bar should pulse a yellow light to raise the excitement

R5 · 2026-12-24 17:24:12.637 UTC · R13 · shop:shop · A273 · no reaction tag. C3 clockwork. A273 UNLOCK_SHOP_EXIT → SET_SHOP_STAGE. Wallet 54G 23T, 2 Hearts. Roster / Items / Flames · clockwork1, bonus2, jackpot4, golden2, basic5 / discountCard / highRoller 54, momentum 0.

### P7-N017a · Anticipation • high

**P3 S** · BattlePreview · projected / ordinary Score

A finishing preview is an opportunity to reward planning. The cue must use actual package qualification, not just the visible Hand value.

**Response** · Try a single static yellow edge at a predicted clear. Test Free Plays and wagers. Do not promise a result dependent on future rolls.

### P7-N017b · Competitive forecast • high

**P3 M** · battle · recoveryNeeded / BattlePreview

Crossing the zone during a turn and forcing a Last Stand at turn end differ, especially with AP left.

**Response** · Label “Threat at turn end” using the team projection. Use one restrained pulse only with motion enabled. Verify crossing and retreat, allied continuation and a one-point recovery.

## P7-N018 · R5 · normal · revision 23 · Seed roll-1ch0wml-yoi6c9

> We should change the order of events for effects that happen after a round concludes, such as brittle and jackpot. The score bar should do its flash green, and THEN we should do the final effects that are supposed to only happen at the end

R5 · 2026-12-24 17:27:48.856 UTC · R14 · shop:shop · A299 · no reaction tag. C3 clockwork. A299 UNLOCK_SHOP_EXIT → SET_SHOP_STAGE. Wallet 70G 22T, 2 Hearts. Roster / Items / Flames · clockwork1, bonus2, jackpot4, golden2, basic5 / discountCard / highRoller 54, momentum 14.

### P7-N018a · Choreography • medium

**P2 M** · effects · resolveJackpot / scoring queue

A299 led to Camp. Breaking a Die or paying Gold before the clear reads as premature. A committed event is not a frame timestamp.

**Response** · Test visual order Score lands → green confirmation → break and payout. Keep availability and spending synchronized. Do not delay ordinary mid-battle lead rewards to settlement.

### P7-N018b · Feedback • high

**PRESERVE S** · Score bar / currency playback

The requested green flash provides a valuable boundary between scoring and cleanup. It should never become the only proof of success.

**Response** · Retain a readable cleared state and numeric result in Instant. Check Skip with both break and Jackpot. Adding a fixed wait would slow repeated clears.

## P7-N019 · R5 · normal · revision 23 · Seed roll-1ch0wml-yoi6c9

> I don't like the new interface for stoking flames using the scrub bar to input an arbitrary amount. It does not feel as good as the 1 and 5 investment buttons. Let's remove that

R5 · 2026-12-24 17:29:05.961 UTC · R14 · shop:flames · A314 · no reaction tag. C3 clockwork. A314 STOKE_FLAME → NEXT_ROUND. Wallet 39G 22T, 2 Hearts. Roster / Items / Flames · clockwork1, bonus2, jackpot4, golden2, basic5 / discountCard / highRoller 59, momentum 26.

### P7-N019a · Touch • high

**P2 S** · FlameInvestment · invest

A scrubber makes precise repeated spending harder for this player. R5 still committed large single amounts such as 87.

**Response** · Prioritize fixed +1 and +5. Offer Max or exact entry separately. Verify precision with one Gold remaining. Removing all bulk input would multiply late actions.

### P7-N019b · Tactility • high

**PRESERVE S** · FlameInvestment · invest

Discrete taps provide immediate control and feedback. N009 demonstrates why a button labeled +5 must not secretly mean finish.

**Response** · Keep the increments and announce the new total after the transfer. Check keyboard repeat and busy gating. Queuing taps could overspend.

## P7-N020 · R5 · normal · revision 23 · Seed roll-1ch0wml-yoi6c9

> To represent flames on the map, I think we could do a cooler effect where the fire is made up of reddish orange square particles that move upward to quickly turn yellow, then gray (smoke) as they fade away. This would be a much more satisfying effect. Then we can remove the fire icons we are using.

R5 · 2026-12-24 17:32:21.301 UTC · R16 · round · A349 · no reaction tag. C3 clockwork. A349 PLAY threes → PLAY ones. Wallet 51G 24T, 2 Hearts. Roster / Items / Flames · clockwork1, bonus2, jackpot5, golden2, basic5 / discountCard / highRoller 69, momentum 45.

### P7-N020a · Map art • high

**P3 M** · WorldMap · scars

The designer noticed fire. R5 reached severe damage at 74 destinations. Identical iconic flames risk reading as status markers.

**Response** · Compare anchored square embers rising red → yellow → grey with the current fire at fixed seed. Limit lifetime and test six damaged stops. Dense smoke may obscure routes.

### P7-N020b · Accessibility • medium

**P2 S** · WorldMap · damage

Replacing every icon with motion alone would discard the evidence in stills and reduced motion.

**Response** · Keep a recognizable static damaged outline and one ember at rest. Test all four levels against both lights. Avoid adding a second competing symbol.

## P7-N021 · R5 · normal · revision 23 · Seed roll-1ch0wml-yoi6c9

> Fairy in a bottle is probably not really making sense economically. It should be at least 25. I would go with that

R5 · 2026-12-24 17:34:43.384 UTC · R16 · merchant · A361 · no reaction tag. C3 clockwork. A361 MERCHANT → MERCHANT. Wallet 68G 24T, 2 Hearts. Roster / Items / Flames · clockwork1, bonus2, jackpot5, golden2, basic5 / discountCard, fairyInABottle / highRoller 69, momentum 45.

### P7-N021 · Item value • high

**OBSERVE M** · items · fairyInABottle

20 Gold restores all missing Hearts if eligible. R5 bought at A361 and activated at A661. An unconditional +5 costs 25% more and would not affect free rewards.

**Response** · Compare 25 against 20 by Hearts actually restored and timing of availability. Verify specialty rounding. One delayed use cannot establish excessive value.

## P7-N022 · R5 · normal · revision 23 · Seed roll-1ch0wml-yoi6c9

> Also, the flame investment UI moves when you invest, making it hard to spam click the invest buttons. We should fix this. Perhaps we don't need so much info about how much the investment will change the multiplier. The player can just invest and see it change.

R5 · 2026-12-24 17:36:31.392 UTC · R16 · shop:flames · A372 · no reaction tag. C3 clockwork. A372 STOKE_FLAME → NEXT_ROUND. Wallet 45G 24T, 2 Hearts. Roster / Items / Flames · clockwork1, bonus2, jackpot5, golden2, basic5 / discountCard, fairyInABottle, taxEvasion / highRoller 69, momentum 48.

### P7-N022a · Target movement • medium

**P1 M** · FlameInvestment · stoke-compare

Conditional preview text and changing amounts can reflow the action row. The previous Bonfire height fix covers only one state.

**Response** · Anchor the buttons and reserve two lines above them. Measure bounding boxes through 9→10, 99→100 and low Gold. Recheck touch safety without masking input locks.

### P7-N022b · Information hierarchy • high

**P2 S** · flameCopy / FlameInvestment

Seeing only the new value after paying would hide diminishing returns or a threshold. The player wants less competing copy.

**Response** · Keep one current → next line and move advanced comparisons to Info. Test Charge caps and newly acquired Flames. Do not hide irreversible spend.

## P7-N023 · R5 · normal · revision 23 · Seed roll-1ch0wml-yoi6c9

> Arming the charge during a battle deselected my selected hand. Once again, I am noticing implementation differences between the round interactions and battle interactions that are making me curious about why they interact so differently

R5 · 2026-12-24 17:41:00.004 UTC · R17 · shop:flames · A409 · no reaction tag. C3 clockwork. Battle near anchor. Shop metadata can refer to the underlying Camp. A409 TOGGLE_CHARGE move → PLAY fourKind. Wallet 50G 8T, 2 Hearts. Roster / Items / Flames · clockwork1, bonus2+missingLink1, jackpot6, golden2, basic5 / discountCard, fairyInABottle, taxEvasion / highRoller 73, momentum 48.

### P7-N023a · Confirmed interaction defect • high

**P1 M** · BattlePreview · perform

Reproduced at A408 and A2342. Four of a Kind and Full House changed from selected to playable on arming. perform clears every command, including a zero-cost toggle.

**Response** · Revalidate and keep legal selection on Charge only. Recompute Score before enabling PLAY. Check disarm, ally inspection and turn change. Never preserve an illegal set.

### P7-N023b · Consistency • high

**P1 M** · BattlePreview / App selection

The repeated contrast is justified. Familiar visuals conceal different state lifetimes. Sharing appearance did not settle the contract.

**Response** · Use one action-to-selection policy table and parity tests for all zero-cost controls. Keep participant changes as hard resets. Avoid sharing live board state across actors.

## P7-N024 · R5 · normal · revision 23 · Seed roll-1ch0wml-yoi6c9

> Okay actually I kind of like seeing the kings eyes for a second after their defeat.

R5 · 2026-12-24 17:41:54.953 UTC · R18 · roundSummary · A413 · no reaction tag. C3 clockwork. A413 BATTLE ack → CONTINUE_ROUND_SUMMARY. Wallet 135G 16T, 2 Hearts. Roster / Items / Flames · clockwork1, bonus2+missingLink1, jackpot6, golden2, basic5 / discountCard, fairyInABottle, taxEvasion / highRoller 73, momentum 48.

### P7-N024 · Positive reversal • high

**PRESERVE S** · BattleFinish · reaction

After Horatio at A413 the designer explicitly likes the brief defeated eyes. It revises N007 without withdrawing the objection to extra results.

**Response** · Keep the reaction in the result transition. Compare consecutive failed and successful trials. Avoid a new mandatory screen.

## P7-N025 · R5 · normal · revision 23 · Seed roll-1ch0wml-yoi6c9

> The police detection description is kind of weird to have at the top of the screen at camp. I think it should just be on the item description as a clickable expansion. Also the description should not mention the things that apply police detection because the player may not have seen those things

R5 · 2026-12-24 17:44:25.207 UTC · R18 · shop:train · A424 · no reaction tag. C3 clockwork. A424 SET_SHOP_STAGE → SET_SHOP_STAGE. Wallet 215G 16T, 2 Hearts. Roster / Items / Flames · clockwork1, bonus2+missingLink1, jackpot6, golden2, basic5 / discountCard, fairyInABottle, taxEvasion / highRoller 73, momentum 48.

### P7-N025a · Hierarchy • high

**P2 M** · ShopScreen / contraband

Persistent Police information competes with preparation even if no immediate action follows. Detection actually occurred four times, so eliminating risk disclosure would harm consent.

**Response** · Put specifics in Die Info and retain a compact risk link on affected purchase and departure. Check Storage and Forged components. Avoid relying on color.

### P7-N025b · Discovery • high

**P2 S** · contraband / encounter details

A list of unseen triggers is a spoiler even when accurate. Distinguish present exposure from a catalogue of possible encounters.

**Response** · Explain only the current cause and consequence, with optional full rules. Verify first exposure versus returning player. Never hide a risk already in the Roster.

## P7-N026 · R5 · normal · revision 23 · Seed roll-1ch0wml-yoi6c9

> Why does the wanderer have two sets of eyes. It should only have 1 set of eyes

R5 · 2026-12-24 17:46:50.278 UTC · R19 · shop:train · A463 · no reaction tag. C4 vassalized. A463 SET_SHOP_STAGE → SET_SHOP_STAGE. Wallet 179G 39T, 2 Hearts. Roster / Items / Flames · clockwork1, bonus2+missingLink1, jackpot6, golden2, basic5 / discountCard, fairyInABottle, taxEvasion / highRoller 100, momentum 100, oneShort 5.

### P7-N026 · Identity • high

**P2 S** · characters/portraits · pilgrim

The two sets are authored, one small round pair at scale .44 and a weary pair at 1.28. A single traveler reads as an unexplained group.

**Response** · Compare a solo lead pair in greeting, lesson and allied reveal. Keep groups for Caravan and Police. Decide whether the small companion carries intended lore before removal.

## P7-N027 · R5 · normal · revision 23 · Seed roll-1ch0wml-yoi6c9

> The numbers for the mult on training hands overlap on mobile. Maybe we just don't say how much it will be and just say how it is

R5 · 2026-12-24 18:01:54.082 UTC · R21 · shop:train · A520 · no reaction tag. C4 vassalized. A520 TRAIN_HAND fiveKind → TRAIN_HAND chance. Wallet 156G 50T, 2 Hearts. Roster / Items / Flames · clockwork1, bonus2+missingLink1, jackpot7, golden2, basic5 / discountCard, fairyInABottle / highRoller 100, momentum 100, oneShort 100.

### P7-N027a · Confirmed layout defect • high

**P1 M** · ShopScreen / styles.css · training-next-mult

The A520 320px capture shows MULT and next values overlapping on both sides. This hides the value of a purchase, particularly on trained rows.

**Response** · Give the price and current MULT priority, wrapping the next value below or into details. Assert nonintersecting text bounds at 320 and 390 with high levels.

### P7-N027b · Decision support • high

**P2 S** · Training preview

Current-only text solves a width problem but removes marginal value before a nonrefundable purchase.

**Response** · Keep current in the row and expose “Next ×…” on inspection or focus. Compare purchasing with a stacked preview. Do not make hover the sole path.

## P7-N028 · R5 · normal · revision 23 · Seed roll-1ch0wml-yoi6c9

> Also we don't need to add a new badge for when a hand is trained. Maybe the train button can just become more red with how expensive it is to train

R5 · 2026-12-24 18:02:35.486 UTC · R21 · shop:train · A520 · no reaction tag. C4 vassalized. A520 TRAIN_HAND fiveKind → TRAIN_HAND chance. Wallet 156G 50T, 2 Hearts. Roster / Items / Flames · clockwork1, bonus2+missingLink1, jackpot7, golden2, basic5 / discountCard, fairyInABottle / highRoller 100, momentum 100, oneShort 100.

### P7-N028a · Clutter • high

**P2 S** · ShopScreen · trained count

The TRAINED marker competes with numbers and truncates at the recorded density. Purchase acknowledgment still matters during repeated clicks.

**Response** · Use a short in-place confirmation or an accessible count in details. Check consecutive purchases. Removing all feedback could encourage double taps.

### P7-N028b · Accessibility • medium

**P3 S** · Training price state

Increasing redness by expense could imply unavailable or dangerous even when a Hand is affordable.

**Response** · Keep exact price plus disabled reason. Compare a subtle cost tint as reinforcement only. Test contrast and red-blind viewing.

## P7-N029 · R5 · normal · revision 23 · Seed roll-1ch0wml-yoi6c9

> I don't think the kings need to have one eye darker than the other

R5 · 2026-12-24 18:06:03.341 UTC · R23 · shop:flames · A601 · no reaction tag. C4 vassalized. A601 SET_SHOP_STAGE → BATTLE enter. Wallet 114G 29T, 2 Hearts. Roster / Items / Flames · clockwork1, bonus5+missingLink1, jackpot8, golden2, basic5 / discountCard, fairyInABottle, rewinder / highRoller 100, momentum 100, oneShort 100.

### P7-N029 · Expression • medium

**P3 S** · dev/Guardian · royal-eyes

Asymmetric brightness can read as an injury common to every King. No historical frame establishes that the difference persisted across expressions.

**Response** · Compare equal resting brightness with asymmetry reserved for reactions. Review all seven palettes. Flattening every expression may weaken identity.

## P7-N030 · R5 · normal · revision 23 · Seed roll-1ch0wml-yoi6c9

> I don't know why, but I keep losing track of the wanderer quest. Is the desired hand marked in the scorecard? Maybe it should be if it isnt

R5 · 2026-12-24 18:07:39.310 UTC · R24 · shop:shop · A609 · no reaction tag. C4 vassalized. A609 UNLOCK_SHOP_EXIT → SET_SHOP_STAGE. Wallet 177G 37T, 2 Hearts. Roster / Items / Flames · clockwork1, bonus5+missingLink1, jackpot8, golden2, basic5 / discountCard, fairyInABottle, rewinder / highRoller 100, momentum 100, oneShort 100.

### P7-N030a · Discoverability • high

**P1 M** · HandList / QuestEncounter

HandList marks PREY and Treasury conditions but lacks an equivalent persistent lesson cue. Pair progress stopped at two in C2. A second unsuccessful visit and eventual success show the problem matters without proving causality.

**Response** · Mark only the current teaching Hand with a book and “Teach Pair 2/4”. Include the accessible name. Verify disappearance on completion, rewind and Trial. Avoid competing with the crown.

### P7-N030b · Objective recovery • high

**P2 S** · QuestEncounter / TopHud

A Chapter objective competes with each new Goal. The player should be able to check the remaining requirement after leaving the offer.

**Response** · Make the existing Quest shortcut show remaining progress and deadline. Compare a row-only cue. Preserve battle space and hide inactive goals.

## P7-N031 · R5 · normal · revision 23 · Seed roll-1ch0wml-yoi6c9

> It would be cool if the pelt symbol flew up to the item slot after the hand is scored.

R5 · 2026-12-24 18:11:55.011 UTC · R26 · roundSummary · A665 · no reaction tag. C5 feudal. A665 PLAY smallStraight → CONTINUE_ROUND_SUMMARY. Wallet 84G 44T, 3 Hearts. Roster / Items / Flames · clockwork1, bonus5+missingLink1, jackpot8, hitchhiker2+golden2, basic5 / discountCard, pelt, rewinder / highRoller 100, momentum 100, oneShort 100, potentialEnergy 100.

### P7-N031 · Reward feedback • high

**P3 M** · PreyTracker / effects · collectPeltIfSpaceOpened

A665 is after scoring. Capturing PREY and actually receiving a Pelt can separate when slots are full.

**Response** · Fly a small paw to the committed slot only on acquisition. Use a static highlight with reduced motion. Test immediate sale and replacement to avoid a false receipt.

## P7-N032 · R5 · normal · revision 23 · Seed roll-1ch0wml-yoi6c9

> When gold particles are moving to the wallet it appears that they have an ease out transition to a central point then an ease in toward the wallet. Please check on this. It would better if then smoothly accelerated toward the wallet

R5 · 2026-12-24 18:18:03.836 UTC · R29 · roundSummary · A755 · no reaction tag. C5 feudal. A755 PLAY smallStraight → CONTINUE_ROUND_SUMMARY. Wallet 145G 65T, 3 Hearts. Roster / Items / Flames · clockwork1, bonus5+missingLink1, jackpot8, hitchhiker2+golden2, basic5 / discountCard, pelt, pelt / highRoller 100, momentum 100, oneShort 100, potentialEnergy 100.

### P7-N032 · Motion • medium

**P2 S** · styles.css · currency-transfer-flight

Translation uses endpoints with cubic-bezier(.2,.72,.25,1). The 12% and 82% keys change opacity. No authored central position proves a deliberate two-leg stop. The front-loaded curve plausibly feels stalled.

**Response** · Track centroid frame by frame and compare one accelerating easing against present spend and earn paths. Do not alter credit timing. Overspeed near arrival can hide the destination.

## P7-N033 · R5 · normal · revision 23 · Seed roll-1ch0wml-yoi6c9

> We should probably nerf jackpot or maybe make forging the same types together grow more expensive with each forge

R5 · 2026-12-24 18:23:15.357 UTC · R30 · shop:forge · A810 · no reaction tag. C5 feudal. A810 CONFIRM_FORGE → SET_SHOP_STAGE. Wallet 238G 54T, 3 Hearts. Roster / Items / Flames · clockwork1, bonus5+missingLink1, jackpot9, jackpot10, basic5 / discountCard / highRoller 100, momentum 100, oneShort 100, potentialEnergy 100.

### P7-N033a · Economy • high

**OBSERVE L** · effects · resolveJackpot

951G in R5 versus 12 in R4. R5 also earned 910 Interest. Jackpot mattered but reducing it alone leaves another income stream of similar size.

**Response** · First measure take-lead versus clear payouts by level. Compare a capped battle trigger and unchanged ordinary rate on these builds. Repricing every level could break early purchases.

### P7-N033b · Forging • medium

**OBSERVE L** · diceEconomy / effects

Escalating same-type cost would hit Basic stacking, Bonus and utility Dice as well. R5 spent 614 Temper and finished with 89. Stock at the decision matters more than the endpoint.

**Response** · Measure repeated-type upgrades and affordability at each forge. Compare a targeted Jackpot rule first. Global escalation would alter unrelated progression and future replay.

## P7-N034 · R5 · normal · revision 23 · Seed roll-1ch0wml-yoi6c9

> I like the reserve as a premise as a Treasury. If we need to remove some or rework some, we should use this as a basis.

R5 · 2026-12-24 21:09:49.194 UTC · R33 · round · A899 · no reaction tag. C6 hypnotized. A899 NEXT_ROUND → PLAY smallStraight. Wallet 75G 63T, 4 Hearts. Roster / Items / Flames · clockwork1, bonus5+missingLink1, jackpot9, hitchhiker3+golden2, basic6 / discountCard, escapeRope, littleInferno / threesCompany 100.

### P7-N034a · Positive design • high

**PRESERVE S** · treasuries · vault

R33 is Royal Vault. The player calls the 25 reserve “the reserve”. The tradeoff is explicit and spendable only for rerolls there.

**Response** · Keep the visible diminishing pot and price beside Reroll. Check that players distinguish it from the wallet. Do not give free wallet credit.

### P7-N034b · Design model • high

**P2 M** · treasuries · tax and vault

A visible remaining amount teaches cost with less text than conditional award schedules. This does not imply all Treasuries should work alike.

**Response** · Use the same reserve language for Tax Office first. Compare payout prediction at entry and after a Right Hand. Preserve different scoring puzzles.

## P7-N035 · R5 · normal · revision 23 · Seed roll-1ch0wml-yoi6c9

> The impossible label is not readable on mobile

R5 · 2026-12-24 21:15:10.125 UTC · R35 · shop:flames · A988 · no reaction tag. C6 hypnotized. Battle near anchor. Shop metadata can refer to the underlying Camp. A988 BATTLE enter → PLAY ones. Wallet 89G 70T, 4 Hearts. Roster / Items / Flames · clockwork1, bonus5+missingLink1, jackpot9, hitchhiker3+golden2, basic6 / discountCard, escapeRope / threesCompany 100.

### P7-N035 · Readability • high

**P1 S** · HandList / styles.css · impossible

Felix hides a Die. Structural impossibility is an xs outline badge inside a row with .42 opacity. It can disappear into narrow overflow. This differs from a bad roll.

**Response** · Keep the status at full contrast and say “Needs 5 Dice” with the actual minimum. Test horizontal bounds and accessible reasons with missing and returned Dice.

## P7-N036 · R5 · normal · revision 23 · Seed roll-1ch0wml-yoi6c9

> I'm not sure why, but I'm at camp right now and I don't see the continue and back buttons at the bottom!

R5 · 2026-12-24 21:16:56.667 UTC · R36 · shop:shop · A1003 · confused. C6 hypnotized. A1003 SET_SHOP_STAGE → BUY_DIE. Wallet 157G 73T, 4 Hearts. Roster / Items / Flames · clockwork1, bonus5+missingLink1, jackpot9, hitchhiker3+golden2, basic6 / discountCard, escapeRope / threesCompany 100.

### P7-N036 · Navigation • unverified

**P1 M** · ShopScreen / footer

A1003 enters Shop. Replayed footer bottoms were 835/844 and 559/568. A later action exists. Restoration cannot rule out a transient missing footer before reload.

**Response** · Capture visual viewport height, keyboard and footer rectangle after returning from a tab. Require a reachable safe-area footer. Do not infer player error or add another Continue.

## P7-N037 · R5 · normal · revision 23 · Seed roll-1ch0wml-yoi6c9

> It would be nice if the wanderer weren't so sad, especially when we complete their quest

R5 · 2026-12-24 21:31:21.123 UTC · R46 · shop:shop · A1256 · no reaction tag. C8 militant. A1256 UNLOCK_SHOP_EXIT → SET_SHOP_STAGE. Wallet 70G 50T, 4 Hearts. Roster / Items / Flames · clockwork2+magnetic2, bonus5+missingLink1, jackpot9, hitchhiker3+golden2, basic6+mirror1+bonus2 / cherryBomb, escapeRope / threesCompany 100, hailMary 100, missingPair 100.

### P7-N037a · Tone • high

**P2 S** · characters/portraits / characterEyes.css

The lead uses weary eyes with a lowered gaze. That is coherent at first meeting but can obscure emotional progress.

**Response** · Keep the silhouette and compare a raised gaze for a returning student. Verify the character remains recognizable. Permanent cheer would erase the arc.

### P7-N037b · Success reaction • high

**P2 S** · QuestEncounter · pleased

A pleased pose already exists. The report near C8 completion shows the distinction is too small to read. A successful lesson has consequences worth showing.

**Response** · Hold the lifted expression through the existing acknowledgment. Test a failed lesson beside success. Avoid adding an extra line or timer.

## P7-N038 · R5 · normal · revision 23 · Seed roll-1ch0wml-yoi6c9

> I think a good calibration for the bosses is that they should be able to score between 90 and 110 percent of what the current round score would be.

R5 · 2026-12-25 19:43:35.262 UTC · R54 · roundSummary · A1446 · no reaction tag. C9 vassalized. A1446 BATTLE ack → CONTINUE_ROUND_SUMMARY. Wallet 218G 50T, 4 Hearts. Roster / Items / Flames · clockwork2+magnetic3, bonus6+missingLink1, jackpot9, hitchhiker3+golden2, bonus3+basic6+mirror2 / cherryBomb, escapeRope / threesCompany 100, hailMary 100, missingPair 100, highRoller 100.

### P7-N038 · Difficulty • high

**OBSERVE L** · king · signatureKing / battle terms

C9 Benedict scored 930 against 26 million reference. A 90–110% total target could be three zones in a single attack. Initiative and actual response matter more than a percentage alone.

**Response** · Use the band as a diagnostic for total opportunity. Compare turns to first threat, recovery resources and independent output excluding tribute. No live normalization or player-relative changes.

## P7-N039 · R5 · normal · revision 23 · Seed roll-1ch0wml-yoi6c9

> When numbers transition to using scientific notation, I think we should actually use the actual scientific notation format until we hit quadrillion. For billion we should just show the first few significant digits and then "B", and "T" for trillion

R5 · 2026-12-26 02:28:33.356 UTC · R60 · roundSummary · A1644 · no reaction tag. C10 hypnotized. A1644 BATTLE ack → CONTINUE_ROUND_SUMMARY. Wallet 180G 61T, 4 Hearts. Roster / Items / Flames · clockwork2+magnetic3, bonus6+missingLink2, jackpot9, hitchhiker3+golden2, bonus3+basic6+mirror2 / cherryBomb, escapeRope, pelt / threesCompany 100, hailMary 100, missingPair 100, highRoller 100, potentialEnergy 100.

### P7-N039 · Notation • medium

**P2 M** · game/copy / BattlePreview

The note asks for scientific notation and B/T suffixes. The examples favor compact billion and trillion labels, while exact figures still matter near a threshold.

**Response** · Propose 1.23B, 1.23T, then 1.23e15. Confirm the boundary and significant digits first. Test rollover rounding. Always expose exact Score and never round eligibility.

## P7-N040 · R5 · normal · revision 23 · Seed roll-1ch0wml-yoi6c9

> The regular rounds should use the same number formatting system as the battles

R5 · 2026-12-26 02:35:49.610 UTC · R62 · roundSummary · A1715 · no reaction tag. C11 corrupted. A1715 PLAY largeStraight → CONTINUE_ROUND_SUMMARY. Wallet 64G 156T, 4 Hearts. Roster / Items / Flames · clockwork2+magnetic3, bonus6+missingLink2, tank3+flywheel3+clockwork1, hitchhiker3+golden2, bonus3+basic7+mirror2 / cherryBomb, escapeRope / heavyHitters 100, hailMary 100.

### P7-N040 · Comparison • high

**P1 M** · copy · formatExactScore / BattlePreview

The ordinary interface groups exact digits. The duel uses compact labels such as 8.910e9. The same magnitude can look unrelated and long values can clip.

**Response** · Share one width-aware formatter for totals, movement and opponent rows. Retain exact inspection. Test equal rounded labels one point apart with a separate recovery value.

## P7-N041 · R5 · normal · revision 23 · Seed roll-1ch0wml-yoi6c9

> I can't deploy my tank die in the battle!!

R5 · 2026-12-26 05:34:11.766 UTC · R65 · shop:flames · A1814 · confused. C11 corrupted. Battle near anchor. Shop metadata can refer to the underlying Camp. A1814 BATTLE enter → PLAY largeStraight. Wallet 10G 159T, 4 Hearts. Roster / Items / Flames · clockwork2+magnetic3, bonus6+missingLink2, tank4+flywheel3+clockwork1, hitchhiker3+golden2, bonus3+basic7+mirror2 / cherryBomb, escapeRope, taxEvasion / heavyHitters 100, hailMary 100.

### P7-N041 · Confirmed missing control • high

**P1 M** · BattlePreview · DiceRow / TeamBattle.humanActionError

At A1814 Tank IV on Die 103 was legal for the human. The reviewed battle DiceRow lacks the ordinary renderDirectActions prop. The manual laboratory path is not the campaign.

**Response** · Wire the existing Tank action through participant-scoped validation. Verify solo, allied, opponent read-only, infected and already deployed states. Do not auto-deploy or alter AP.

## P7-N042 · R5 · normal · revision 23 · Seed roll-1ch0wml-yoi6c9

> The continue button is not present on the screen during this round results screen.

R5 · 2026-12-26 06:09:10.383 UTC · R79 · roundSummary · A2231 · no reaction tag. C14 clockwork. A2231 PLAY fourKind → CONTINUE_ROUND_SUMMARY. Wallet 59G 172T, 4 Hearts. Roster / Items / Flames · clockwork2+magnetic4, doubleTime1+workout6+bootleg1+teamPlayer1, fragileCargo1, hitchhiker4+golden2, bonus4+basic7+mirror3 / fairyInABottle / momentum 0.

### P7-N042 · Navigation • unverified

**P1 M** · Round Summary / App

A2231 is the Four of a Kind clear. Reload shows Continue at 834/844 and 558/568. Similar symptom to N036 on a different surface. Original overlay and scroll state unknown.

**Response** · Test arrival as well as restore with long payout lists, browser controls visible and Skip. Log focus and clipped rectangles. Reserve a fixed action region only after reproducing the cause.

## P7-N043 · R5 · normal · revision 23 · Seed roll-1ch0wml-yoi6c9

> In the previous round the lower area with the dice and play button were pushed down, extending past the bottom of the screen. It is not doing that now. Not sure why

R5 · 2026-12-26 06:11:08.565 UTC · R80 · round · A2261 · no reaction tag. C14 clockwork. A2261 NEXT_ROUND → PLAY smallStraight. Wallet 35G 121T, 4 Hearts. Roster / Items / Flames · clockwork2+magnetic4, doubleTime1+workout6+bootleg1+teamPlayer1, bonus7+missingLink2, hitchhiker4+golden2, bonus5+basic7+mirror3 / fairyInABottle / momentum 4.

### P7-N043 · Viewport • unverified

**P1 M** · DiceDock / TopHud

The report explicitly concerns the previous Round. A2261 is already the next opening. PLAY fits at 833/844 and 557/568 there. No evidence that this captures the bad frame.

**Response** · Replay the prior transition with changing viewport, Charge and long Scores. Measure dock bottom on every resize. Avoid shrinking Dice to address a header reflow.

## P7-N044 · R5 · normal · revision 23 · Seed roll-1ch0wml-yoi6c9

> I'm trying this battle in instant mode and my dice faces are not changing when they roll after each play.

R5 · 2026-12-26 06:18:28.016 UTC · R83 · shop:flames · A2342 · negative. C14 clockwork. Battle near anchor. Shop metadata can refer to the underlying Camp. A2342 PLAY fullHouse → TOGGLE_CHARGE move. Wallet 35G 122T, 4 Hearts. Roster / Items / Flames · clockwork2+magnetic4, doubleTime1+workout6+bootleg1+teamPlayer1, bonus9+missingLink2, hitchhiker4+golden2, bonus5+basic7+mirror3 / fairyInABottle, silencer / momentum 45.

### P7-N044 · Confirmed face mismatch • high

**P1 M** · BattleLab · commit / RiveDice

Restoring four turns earlier and playing Ones at A2335 changes face five from 1 to 4. The accessibility tree says 4. After 3.3 s the fifth canvas still shows 1. The engine and pixels disagree.

**Response** · Synchronize the committed face when Instant omits roll beats. Test each Die after the next NPC turn and on shared boards. Do not issue another RNG roll or force a full animation.

## P7-N045 · R5 · normal · revision 23 · Seed roll-1ch0wml-yoi6c9

> I think there is enough room to show four and maybe even five item slots in the mobile header rather than putting plus sign in the third slot

R5 · 2026-12-26 06:27:09.864 UTC · R89 · shop:flames · A2500 · no reaction tag. C15 hypnotized. Battle near anchor. Shop metadata can refer to the underlying Camp. A2500 BATTLE enter → PLAY smallStraight. Wallet 51G 129T, 4 Hearts. Roster / Items / Flames · jumpingBean5+flywheel2+chameleon3, doubleTime2+workout8+bootleg2+teamPlayer2, bonus11+missingLink2, hitchhiker4+golden2, bonus5+basic7+mirror3 / pelt, pelt, pelt, pelt / momentum 100, thirdRail 100.

### P7-N045 · Capacity • high

**P2 M** · TopHud / Item inventory

A plus indicator hides immediately available equipment. Extra capacity was actually earned. The space competes with expanding resources, Quest and Hearts.

**Response** · Allow four visible slots where hit targets fit, then overflow with a count. Compare five at wider sizes. Test 320, long Gold and keyboard reach. Avoid a second header row.

## P7-N046 · R5 · normal · revision 23 · Seed roll-1ch0wml-yoi6c9

> The payout from the hunter is insanely good. It may need to be nerfed. Perhaps all pelts sell for 20 each max

R5 · 2026-12-26 06:28:31.434 UTC · R90 · shop:train · A2513 · no reaction tag. C15 hypnotized. A2513 SET_SHOP_STAGE → TRAIN_HAND fiveKind. Wallet 243G 135T, 4 Hearts. Roster / Items / Flames · jumpingBean5+flywheel2+chameleon3, doubleTime2+workout8+bootleg2+teamPlayer2, bonus11+missingLink2, hitchhiker4+golden2, bonus5+basic7+mirror3 / playbook, discountCard, rewinder / momentum 100, thirdRail 100.

### P7-N046a · Quest economy • high

**OBSERVE L** · hunter · hunterReward

Four delivered in C15 paid 150 plus three selections with Favor. Four successes returned 375 of 575 Quest Gold. The marginal fourth is worth more than the first, with a real slot cost.

**Response** · Review the step above two separately from early sales. Compare reward value after slot occupation and replacements. Cutting both Gold and picks would overcorrect.

### P7-N046b · Price proposal • high

**OBSERVE M** · hunterReward / items · pelt

20 each would reduce C15 from 150 to 80. Early sale is 10 today. This differs from N011’s 5 sale idea.

**Response** · Clarify whether 20 caps delivery only. Compare four observed deliveries at that rate while holding choices fixed. It would shrink the incentive for full loads. Keep sales and settlement distinct.

## P7-N047 · R5 · normal · revision 23 · Seed roll-1ch0wml-yoi6c9

> The kingpin die description is confusing, especially at level one. It just reads very awkwardly

R5 · 2026-12-26 06:30:29.621 UTC · R91 · shop:shop · A2538 · no reaction tag. C16 draconian. A2538 UNLOCK_SHOP_EXIT → MOVE_DIE. Wallet 136G 150T, 4 Hearts. Roster / Items / Flames · jumpingBean5+flywheel2+chameleon3, doubleTime2+workout8+bootleg2+teamPlayer2, bonus11+missingLink2, hitchhiker4+golden2, bonus5+basic7+mirror3 / playbook, discountCard, rewinder / momentum 100, thirdRail 100, potentialEnergy 100.

### P7-N047a · Terminology • high

**P2 S** · effectDescriptions · kingpin

“1 × current PIPS” can sound like no change. Kingpin adds another subtotal, making the running PIPS double on a qualifying level I occurrence.

**Response** · Use “After adding this Die’s PIPS, double the PIPS so far.” Show a before → after example on inspection. Verify suppression, later Dice and retriggers.

### P7-N047b · Order • high

**P2 S** · effects · Kingpin / npcController

The effect depends on Roster order. Saying only “double PIPS” could suggest a final total multiplier.

**Response** · At higher levels use “Add N copies of the PIPS so far.” Compare a first versus last placement preview. Keep the numeric level and avoid implying ordinary MULT.

## P7-N048 · R5 · normal · revision 23 · Seed roll-1ch0wml-yoi6c9

> Yeah the dice definitely are not rolling visually on instant mode when in battles

R5 · 2026-12-26 06:39:16.378 UTC · R95 · shop:flames · A2693 · no reaction tag. C16 draconian. Battle near anchor. Shop metadata can refer to the underlying Camp. A2693 PLAY largeStraight → PLAY largeStraight. Wallet 52G 81T, 4 Hearts. Roster / Items / Flames · jumpingBean5+flywheel2+chameleon3, doubleTime2+workout9+bootleg2+teamPlayer3, bonus14+missingLink2, bonus5+basic7+mirror3, kingpin1 / playbook, rewinder / momentum 100, thirdRail 100, potentialEnergy 100.

### P7-N048 · Repeated rendering defect • high

**P1 M** · RiveDice · rollId / BattleLab

A2693 follows Large Straight at Severus. This independently anchors the same symptom within R5, not a second player. Instant drops queued beats while Rive advances rollId on a reroll event.

**Response** · Add the C16 board to N044 regression coverage. Compare pixels and accessible ranks through consecutive Instant moves, toggling speed and restoration. Do not rely on ready-canvas counts.

## P7-N049 · R5 · normal · revision 23 · Seed roll-1ch0wml-yoi6c9

> I'm going to stop with this run now. It stopped being fun a long time ago since I have not experienced any challenge for many chapters.

R5 · 2026-12-26 06:43:48.882 UTC · R96 · shop:shop · A2719 · no reaction tag. C16 draconian. A2719 UNLOCK_SHOP_EXIT → end of evidence. Wallet 88G 89T, 4 Hearts. Roster / Items / Flames · jumpingBean5+flywheel2+chameleon3, doubleTime2+workout9+bootleg2+teamPlayer3, bonus14+missingLink2, bonus5+basic7+mirror3, kingpin1 / playbook, rewinder / momentum 100, thirdRail 100, potentialEnergy 100.

### P7-N049a · Voluntary stop • high

**P1 L** · chapterLifecycle / ShopScreen

A2719 unlocks departure after clearing 96. The run is technically live with four Hearts. The designer explicitly stopped. Treat as an engagement endpoint, never a loss.

**Response** · Preserve this censored high-water mark in testing. Ask where the last meaningful risk occurred. A forced ending would take away the option to enjoy a spectacular build.

### P7-N049b · Challenge collapse • high

**P1 L** · engulfment / king / Training

The report says boredom began chapters earlier. 21 of the last 24 ordinary clears reached double Goal, yet only four cleared in one manual Hand. Repetitive setup can outlast tension.

**Response** · Review the ×40, ×1,280 and ×64,000 breakpoints against time spent repeating inputs before changing Kings. Separate dead time from earned power. Global nerfs would also hit R4.

## P7-N050 · R6 · daily · revision 23 · Seed daily:2026-12-26:dice-pips-hand-mult-v1:addressed-v1:balance-v2:item-offers-v3:reward-sessions-v4:caravan-v5:cargo-economy-v6:collector-v7:collector-chapter-2-v8:item-sales-v9:hunter-v10:chapter-hexer-v11:kingdoms-v12:treasuries-v13:merchant-v14:chapter-inferno-v15:balance-v16:contraband-v17:chapter-rewind-v18:guardians-v19:chapter-travel-v20:cartel-v21:treasury-credit-v22:sustained-v23:standard-v2

> I've been thinking about the flow of camp and I am imagining that we may be able to get rid of the flames tab in the camp. Instead, the camp ends with a continue button that says campfire. That transitions us out of the camp menu and we briefly see a campfire on screen. It could have simple brown logs and the same new fire animation (with square particles) that we have on the map but larger here. Then the camera pans up to the moon, then a fade to black. Then...

R6 · 2026-12-26 17:02:19.124 UTC · R1 · shop:shop · A24 · no reaction tag. C1 clockwork. Last durable position only. A24 absent. A11 PLAY sixes → end of evidence. Wallet 0G 0T, 3 Hearts. Roster / Items / Flames · Basic I, Basic I, Basic I, Basic I, Basic I / – / –.

### P7-N050a · Flow proposal • medium

**OBSERVE L** · ShopScreen / FlameInvestment

The Daily note is anchored beyond durable evidence. The proposal is still clear. Removing the tab could make mid-Camp price comparison and revisiting harder.

**Response** · Compare a Campfire exit that opens the same optional investment panel with the current tab. Keep Back until commitment. Check eligibility, rewind and repeated stoking.

### P7-N050b · Narrative concept • medium

**P3 L** · WorldMap / ChapterInferno

Logs, square sparks, pan and moon could unify map and Inferno motifs. No claim that this sequence currently exists. It is intentionally unfinished.

**Response** · Storyboard a single skippable transition on significant encounters only. Compare still reduced motion. A routine cutscene would conflict with N005 and N010.

## P7-N051 · R6 · daily · revision 23 · Seed daily:2026-12-26:dice-pips-hand-mult-v1:addressed-v1:balance-v2:item-offers-v3:reward-sessions-v4:caravan-v5:cargo-economy-v6:collector-v7:collector-chapter-2-v8:item-sales-v9:hunter-v10:chapter-hexer-v11:kingdoms-v12:treasuries-v13:merchant-v14:chapter-inferno-v15:balance-v16:contraband-v17:chapter-rewind-v18:guardians-v19:chapter-travel-v20:cartel-v21:treasury-credit-v22:sustained-v23:standard-v2

> (continuing thread about the flame menu) ... I'm not sure exactly and I'm not completely convinced we should take the flames out of the shop, but it's something to consider. The camp has a lot going on and we still need to work on the interaction with the inferno, so I'm keeping an open mind.

R6 · 2026-12-26 17:05:17.128 UTC · R1 · shop:shop · A24 · no reaction tag. C1 clockwork. Last durable position only. A24 absent. A11 PLAY sixes → end of evidence. Wallet 0G 0T, 3 Hearts. Roster / Items / Flames · Basic I, Basic I, Basic I, Basic I, Basic I / – / –.

### P7-N051a · Explicit uncertainty • high

**PRESERVE S** · ShopScreen

The continuation withdraws certainty about deleting Flames. It matters that the idea is exploratory rather than a settled request.

**Response** · Keep existing access during design comparisons. Ask which decision should close Camp. Do not remove a useful route on the strength of a sketch.

### P7-N051b · Overload • high

**P2 M** · ShopScreen / ChapterInferno

Repeated preparation concerns from N012, N019 and N022 converge here. Decision density can be real even when the archived Daily is incomplete.

**Response** · Prototype a compact Camp itinerary showing current, optional and final steps. Compare time to resume after a break. Avoid adding a new mandatory choice screen.

## Coverage and reconciliation

Phase 6A ends 2026-12-23 01:05:01.570 UTC. Subsequent submissions span 2026-12-23 05:18:37.603 to 2026-12-26 17:05:17.128 UTC. All 51 distinct, all associated, none missing a body. No exact duplicate records. Two anchors beyond the available journal (R6). No post-cutoff Scenarios. R1 through R7 contributed 1, 0, 2, 9, 37, 2 and 0 respectively. Repeated reports remain separate.

84 findings · P1 24 · P2 35 · OBSERVE 12 · PRESERVE 6 · P3 7

|Submission|Archive|Individual dispositions|
|---|---|---|
|P7-N001|R1|P7-N001a P1 · P7-N001b P2|
|P7-N002|R3|P7-N002 P2|
|P7-N003|R3|P7-N003a P2 · P7-N003b OBSERVE|
|P7-N004|R4|P7-N004 P1|
|P7-N005|R4|P7-N005a P1 · P7-N005b P2|
|P7-N006|R4|P7-N006a P2 · P7-N006b OBSERVE|
|P7-N007|R4|P7-N007a P2 · P7-N007b P2|
|P7-N008|R4|P7-N008a P1 · P7-N008b P2 · P7-N008c PRESERVE|
|P7-N009|R4|P7-N009a P1 · P7-N009b P2 · P7-N009c P2|
|P7-N010|R4|P7-N010a P2 · P7-N010b P2|
|P7-N011|R4|P7-N011 OBSERVE|
|P7-N012|R4|P7-N012a P1 · P7-N012b P1 · P7-N012c OBSERVE · P7-N012d P2|
|P7-N013|R5|P7-N013 OBSERVE|
|P7-N014|R5|P7-N014a P2 · P7-N014b P1|
|P7-N015|R5|P7-N015a P2 · P7-N015b P1|
|P7-N016|R5|P7-N016 P2|
|P7-N017|R5|P7-N017a P3 · P7-N017b P3|
|P7-N018|R5|P7-N018a P2 · P7-N018b PRESERVE|
|P7-N019|R5|P7-N019a P2 · P7-N019b PRESERVE|
|P7-N020|R5|P7-N020a P3 · P7-N020b P2|
|P7-N021|R5|P7-N021 OBSERVE|
|P7-N022|R5|P7-N022a P1 · P7-N022b P2|
|P7-N023|R5|P7-N023a P1 · P7-N023b P1|
|P7-N024|R5|P7-N024 PRESERVE|
|P7-N025|R5|P7-N025a P2 · P7-N025b P2|
|P7-N026|R5|P7-N026 P2|
|P7-N027|R5|P7-N027a P1 · P7-N027b P2|
|P7-N028|R5|P7-N028a P2 · P7-N028b P3|
|P7-N029|R5|P7-N029 P3|
|P7-N030|R5|P7-N030a P1 · P7-N030b P2|
|P7-N031|R5|P7-N031 P3|
|P7-N032|R5|P7-N032 P2|
|P7-N033|R5|P7-N033a OBSERVE · P7-N033b OBSERVE|
|P7-N034|R5|P7-N034a PRESERVE · P7-N034b P2|
|P7-N035|R5|P7-N035 P1|
|P7-N036|R5|P7-N036 P1|
|P7-N037|R5|P7-N037a P2 · P7-N037b P2|
|P7-N038|R5|P7-N038 OBSERVE|
|P7-N039|R5|P7-N039 P2|
|P7-N040|R5|P7-N040 P1|
|P7-N041|R5|P7-N041 P1|
|P7-N042|R5|P7-N042 P1|
|P7-N043|R5|P7-N043 P1|
|P7-N044|R5|P7-N044 P1|
|P7-N045|R5|P7-N045 P2|
|P7-N046|R5|P7-N046a OBSERVE · P7-N046b OBSERVE|
|P7-N047|R5|P7-N047a P2 · P7-N047b P2|
|P7-N048|R5|P7-N048 P1|
|P7-N049|R5|P7-N049a P1 · P7-N049b P1|
|P7-N050|R6|P7-N050a OBSERVE · P7-N050b P3|
|P7-N051|R6|P7-N051a PRESERVE · P7-N051b P2|
