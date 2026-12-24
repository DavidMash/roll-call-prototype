# Items

[Review index](README.md) · Current column includes excerpts and rendered examples. Braces denote live fields. The source and rule notes below apply to each row in this group. Q references link to [decisions](discrepancies.md). A dash means no separate question.

## Inventory, targeting and use

Current example is a new run. Use a common single-use indicator for consumables. Preserve timing, valid targets, remaining duration, replacement loss and battle AP inline. Pelt is cargo for the Hunter. The two Lures are historical, never suggest buying them in a fresh run.

Source · src/game/items.ts · itemDescription, itemUseInstruction, target guards → effects.ts 900–1100 and 2827–45. src/components/ItemInventory.tsx · active status

| ID | Name | Current | Proposal | Class | Priority | Rule, rationale and inspection detail | Open question |
|---|---|---|---|---|---|---|---|
| I01 | Pelt | Collected by capturing PREY. The Hunter buys your Pelts at Chapter’s end. Each Pelt occupies one Item slot. Selling early reduces your final reward. | Each Pelt fills an Item slot. Sell now or deliver to the Hunter for a better final reward. | SHORTEN | P2 | Deliver at Chapter’s end · Keep use window separate from effect. | — |
| I02 | Playbook | Arm to permanently raise the next Hand you manually play by 3 levels before it scores. Single use. | Your next manual Hand gains 3 Training levels before scoring. Lasts this run. | SHORTEN | P2 | Use during a Round · Keep use window separate from effect. | — |
| I03 | Whistle | Permanently raise Ones, Twos, Threes, Fours, Fives, Sixes by 1 level each. Targets are your six lowest-level Hands. Single use. | Your six lowest-level Hands gain 1 level each this run. | RESTRUCTURE | P2 | Use during a Round or at Camp · List the actual six targets before use. | — |
| I04 | Fairy in a Bottle | Restore all missing Lives. Single use. | Restore all missing Hearts. | SHORTEN | P2 | Use during a Round or at Camp · Keep use window separate from effect. | — |
| I05 | Tax Evasion | Double your Interest and Interest cap for the next 4 Rounds. Single use. | Double Interest and its cap for 4 payouts. Police risk · +25 percentage points before adjustments. | RESTRUCTURE | P1 | Use at Camp · Zero Interest still consumes a payout. Storing Dice does not cancel Tax Evasion. | Q3 · Show risk on use? |
| I06 | Silencer | Suppress the current detrimental Treasury or Final Trial rule. Keep earned bonuses. Single use. | Suppress this Treasury or Final Trial’s harmful rule. Keep earned bonuses. | SHORTEN | P2 | Use during a Treasury or Final Trial · Keep use window separate from effect. | — |
| I07 | Time Machine | Return to the beginning of this Chapter. All progress made during this Chapter will be lost. Single use. | Return to the beginning of this Chapter. All progress made during this Chapter will be lost. Single use. | KEEP | PRESERVE | Use at Camp · Keep loss warning. Restore Chapter-opening state. The spent Time Machine stays consumed. | — |
| I08 | Little Inferno | Choose a Hand. That Hand gains ×5 XMULT for the remainder of the Round. Single use. | Choose a Hand. It gains ×5 XMULT this Round. | SHORTEN | P2 | Use during a Round · Keep use window separate from effect. | — |
| I09 | Battery Pack | Use during a Round to triple stored Charge, up to Max Charge. Single use. | Triple stored Charge, up to Max Charge. | SHORTEN | P2 | Use during a Round · Keep use window separate from effect. | — |
| I10 | Emergency Pack | Gain 5 additional Manual Rerolls for the current Round. Single use. | +5 Manual Rerolls this Round. | SHORTEN | P2 | Use during a Round · Keep use window separate from effect. | — |
| I11 | Refreshment | Refresh the entire Scorecard, restoring all consumed Hand uses. Single use. | Restore used Hands on the Scorecard. | RESTRUCTURE | P2 | Use during a Round · Do not imply the natural refresh Temper award. | — |
| I12 | Rewinder | Restore all limited-use Dice Effects to their maximum Round uses. Single use. | Refill limited Die effect uses for this Round. | SHORTEN | P2 | Use during a Round · Keep use window separate from effect. | — |
| I13 | Escape Rope | Retreat from the current Round without losing a Heart. Single use. | Retreat without losing a Heart. Check which encounter remains. | RESTRUCTURE | P2 | Use during a Round · Guardian remains mandatory. One-time interceptions end. No clear reward. | — |
| I14 | Cherry Bomb | Instantly gain Score equal to 40% of the current Round Goal. Single use. | Gain 40% of the Goal as Score, rounded up. Battles use the Reference Goal. | RESTRUCTURE | P2 | Use during a Round · Show the calculated award. End Zone can differ. | — |
| I15 | Life Insurance | If you Bust this Round, gain 10 Gold for every Hand played during this Round, up to 100 Gold. Single use. | Bust this Round to earn 10 Gold per Hand played, up to 100. | RESTRUCTURE | P2 | Use during a Round · Ordinary Bust only. Preserve battle restriction. | — |
| I16 | Hot Iron | Earn 25 Temper if your next played Hand wins the Round. Single use. | Your next Hand earns 25 Temper if it clears the Round or takes the lead in battle. | CORRECT | P1 | Use during a Round · From tied or behind to strictly ahead. Update armed text too. | — |
| I17 | Discount Card | All Dice purchases cost 50% less during the current Camp visit. Single use. | Half-price Dice this Camp. Round prices up. | SHORTEN | P2 | Use at Camp · Keep use window separate from effect. | — |
| I18 | Growth Hormone | Choose a Die and increase all of its existing Effects by one level. Single use. | Raise each uncapped effect on one Die by 1 level. | CORRECT | P1 | Use at Camp · Capped components are skipped even on a valid mixed Die. effects.ts 1038–54. | — |
| I19 | Clone Machine | Duplicate a Die of your choice. Single use. | Copy an eligible Die. | RESTRUCTURE | P2 | Use at Camp · Show placement and capacity. In ItemInventory target preview, replace “new stable Die” with “permanent copy”. Keep the list of copied properties and Curse status. | — |
| I20 | Andre's Hammer | Perform your next Forge operation for no Temper cost. Single use. | Your next Forge costs no Temper. | SHORTEN | P2 | Use at Camp · Keep use window separate from effect. | — |
| I21 | Inferno Lure | Multiply the Inferno's perceived power by 1.65 for the current Round's evaluation. Single use. | Multiply the Inferno's perceived power by 1.65 for the current Round's evaluation. Single use. | KEEP | PRESERVE | Use during a Round · Historical offer only. | — |
| I22 | Hexer Lure | Advance the Hexer's encounter calculation by five Rounds. Single use. | Advance the Hexer's encounter calculation by five Rounds. Single use. | KEEP | PRESERVE | Use during a Round · Historical offer only. | — |
| I23 | Firewood | Stoke an Ember of your choice by 30. Single use. | Add 30 investment to an Ember, up to 100. | SHORTEN | P2 | Use during a Round or at Camp · Keep use window separate from effect. | — |
