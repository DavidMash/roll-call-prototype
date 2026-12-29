# Interaction audit · P7-N006, N015, N023 and N041

## The Tank control was displaced

R5 A1814, C11, Molder with Wanderer. restoreTeam.humanActionError accepted DEPLOY_TANK for 103. The human tray has no Deploy action. However, **Menu → Items and actions → DEPLOY TANK · 104** worked in the optimized campaign. The cannon appeared on the third Die and AP stayed at one. The number is physical ID plus one, not visible position. This revises 7A's inference about total unavailability while confirming the reported usability problem.

DiceDock supplies directActionRows and renderDirectActions to DiceRow. BattlePreview:1439 does not. Its only additional controls come through p.abilities inside the interactive actions panel. AlliedStage:195–242 builds this list for BOTH live duel and allied battles. It enumerates Tank and Chameleon but omits Furnace. Legal checks filter invalid buttons out rather than displaying reasons. BattleLab:665 has all three for a selected single Die. Testing that fixture alone would miss the shipping gap. No generic FEED_FURNACE route exists in the campaign panel. A special recovery list is not a normal feed control.

## Action contract

|Action|Engine and cost|Ordinary|Campaign solo / team|Cancellation, feedback and restoration|
|---|---|---|---|---|
|Basic selection|Active physical IDs, legal shape, required Dice|DiceDock → DiceRow|Same row, different owner|Toggle or cycle before PLAY. No RNG. Revalidate after a board change.|
|Tank|Undeployed, unsuppressed active component, 0 AP|Inline Deploy, deployed status and face|Hidden menu, misleading number|Immediate commitment. Hold current face and apply scoring bonus, restore runtime from board.|
|Furnace|Positive integer, sufficient wallet, 5G maximum per Round, 0 AP|Feed one, remaining and PIPS reserve|Missing in both campaign lists|Immediate debit. Restore fed amount and reserve once. Verify currency source and recipient.|
|Chameleon|Remaining invocations and another equipped Die, 0 AP|Inline Invoke and count|Menu with physical ID plus one|Commit invocation, update affected faces and capacity. Revalidate prior claims.|
|Magic|Eligible selected outcomes carried in reroll command|RerollControl and MagicRerollModal|Same with competitive checker|Cancel prediction before commit, retain selection. Consume applicable reroll and 1 AP on acceptance. Legacy ARM_MAGIC/DISARM_MAGIC are not required participant commands.|
|Lightning Strike|Predictions and applicable Magic outcomes|LightningStrikeModal|Shared picker with battle prediction adapter|Back preserves eligible choices. One accepted command costs 1 AP. No additional synthetic Manual Reroll.|
|Clockwork, Magnetic, Flywheel|Roll controller, interception or coverage|Projected rolls and cost|Same board rules, separate frame delivery|No separate activation. Verify intercepted outcomes without a false spin. Covered reroll still subject to AP.|
|Weighted, Jumping Bean|Persistent number configuration and automatic triggers|Configuration outside live selection|No equivalent battle editor required|Do not add SET_DIE_EFFECT_NUMBER to combat. Persist configured values, separate genuine Free Plays.|
|Mirror, Missing Link, Conjoined|Combination or qualification claims|Hand cycle|battlePlays and claim index|Preserve matching claim, invalidate if displaced. Never infer a second spend from a retrigger.|
|Forged and Bootleg|effectOf combines permanent and current copy by physical owner|Direct actions resolve effective components|Same list gaps inherited|Rebuild when copy changes, preserve physical ID and runtime. No stale cached source action.|
|Cursed, Cargo, Trial|Suppression, restraint, required and excluded IDs|Availability reason, heavy restraints, Warden selection|TrialStatus unlock, availableHands, battle gate|Do not grant interaction to foreign pieces. Keep disabled reason and screen reader name. Check Silencer, expiry and restoration.|
|Item|items.ts checks environment, ownership, held state and target|Inventory, eligible target, no AP|Inventory plus secondary options, 1 AP|Dismiss before commitment. Never decrement on inspection. Preserve pending Pelt and replacement decisions.|
|Inspect|No command|Die details, help, menu|Opponent/ally boards read-only, human actions gated|Return focus and selection only if same valid turn. No ownership transfer.|

The diagnostic submitted each direct action against a fresh two-Die CompetitiveBattle. Chameleon and Tank left 5G, Furnace left 4G. A preliminary one-Die Chameleon was correctly rejected. Team UI omission is established by shared source. No claim that a particular archived allied build had a legal Furnace.

## Selection lifetime

App.submit explicitly retains Charge, All In, Bribery, Burn It Down, Grease and item sale. Tank normalizes. Warden unlock starts selection on the unlocked Die. Most other accepted actions clear. App also clears at run/phase transitions. selection.ts normalizeBoardSelection filters inactive IDs, preserves order, tests the exact Hand and carries intent. Hand cycling and deselecting a Die are deliberate changes.

BattlePreview.perform runs the gate, calls p.send, then unconditionally clears selection and claim. A408 Four of a Kind and A2342 Full House each changed selected → playable on **both** arm and disarm after reselection. This is not a failed preview formula. Item activation, the manual Flame buttons using perform and rerolls inherit its clear. The actions panel clears on any descendant button click. All In and Warden send directly, bypassing that cleanup. ParticipantEncounter also clears its actor cache on accepted commands. The visible campaign state is local, so changing only that cache cannot fix the defect.

Menu, details, glossary and view navigation are not commits. They have no direct perform clear. Test remounts and queued opponent activity separately. The sessionStorage hints duel.hand and allied.hand contain URL and sequence. The team branch checks attempt and encounter on restored sessions. The duel comparison uses selected IDs. Neither is authority to dispatch. Changing a visible board should not transfer selection to it.

**Proposed rule.** After acceptance compare encounter, attempt, member, decision epoch, physical IDs, claim and Hand eligibility against the new board. Preserve still-legal selections and recompute the preview for toggles, legal Item and Flame effects and manual abilities. Remove only invalid IDs and claims. Keep a valid subset as Dice selection if the Hand becomes impossible. Clear on committed Play or reroll, explicit cancellation, turn loss, result, rewind or replacement encounter. Reject stale command tokens even if the same numbers recur. A rejected submission should not silently lose the player's input.

Share a small action descriptor list with action, displayed roster position, remaining uses, cost and rejection reason. Inject ordinary validateAction or competitive error/humanActionError. Do not directly reuse DieDirectActions' ordinary validator unmodified. Render the same descriptors inline and in overflow. Test forged combinations, exhausted uses, locked slots, duplicate taps and disabled explanations via touch and keyboard.
