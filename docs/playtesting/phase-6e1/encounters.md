# Encounters

[Review index](README.md) · Current column includes excerpts and rendered examples. Braces denote live fields. The source and rule notes below apply to each row in this group. Q references link to [decisions](discrepancies.md). A dash means no separate question.

## Treasury arrival, Camp badge and live progress

Chapter Round 3. Keep flavor at arrival. Always separate “On clear · 15 Gold + 2 Temper” from the bonus. Show current credited amount separately from conditional or pending amounts. Revision 22 timing below. For earlier rules use the saved revision, especially when bonuses wait for settlement. Preserve applicable Silence restrictions.

Source · src/game/treasuries.ts · treasuryRule, recordTreasuryHand → effects.ts and src/components/RoundSummaryScreen.tsx

| ID | Name | Current | Proposal | Class | Priority | Rule, rationale and inspection detail | Open question |
|---|---|---|---|---|---|---|---|
| T01 | THE ROYAL BANK | Your first Right Hand scores normally. Earn 5, 10, 15 or 25 Gold for reaching 10%, 25%, 50% or 100% of the Goal with it. Later Right Hands score ×0.25. | First Right Hand earns up to 25 Gold. Later Right Hands score ×0.25. | RESTRUCTURE | P2 | Keep the tier ladder next to the preview. 10/25/50/100% → 5/10/15/25 Gold. Pending wagers and possible sacrifice can delay payment. Arrival · You get one shot to grab what you can. Make it count. | — |
| T02 | THE TAX OFFICE | On completion, collect up to 25 bonus Gold. Each Right Hand reduces it by 5 Gold. | Clear for 25 bonus Gold minus 5 per Right Hand. Minimum 0. | RESTRUCTURE | P2 | Show remaining amount, not earned Gold. Silence stops further deductions. Arrival · The less you spend, the more you steal. | — |
| T03 | THE GOLD MINE | Only one scoring Die rerolls after a manual Hand. Earn 5 Gold for every two physical Dice that score, up to 25 Gold. Free Plays count. | Only one scoring Die rerolls after a manual Hand. Every 2 scoring Dice earn 5 Gold, up to 25. | RESTRUCTURE | P2 | Count distinct bodies per Play, including Free Plays. Repeated triggers on one body are not multiple Dice. Arrival · There's Gold in every roll. Dig deep. | — |
| T04 | THE ROYAL VAULT | Start with zero ordinary Manual Rerolls. Buy a reroll for 5 Gold from the 25 Gold Treasury reserve. Keep the remaining reserve on clear. | Start with no ordinary Manual Rerolls. Each costs 5 from a 25 Gold reserve. Keep what’s left on clear. | RESTRUCTURE | P2 | Label reserve separately from wallet. Arrival · Every mistake has a price. | — |
| T05 | THE ROYAL MINT | Manually Play a Left Hand to roll an extra available Die and earn Gold. Faces 1–3 earn 1 Gold, 4 earns 3, 5 earns 5, 6 earns 10 and 7–9 earn 15. Maximum 25 Gold. | Manually Play a Left Hand to roll an extra available Die for Gold. Up to 25 Gold. | RESTRUCTURE | P2 | Keep face ladder in details and show actual face, position and credited amount. No extra preview roll. Arrival · Let's make some money. | — |
| T06 | THE ARCHIVE | Play a marked Hand unused in the preceding Rounds this Chapter to earn 5 Gold, once per Hand, up to 25 Gold. Free Plays count. | Earn 5 Gold once per marked Hand, up to 25. Free Plays count. | RESTRUCTURE | P2 | Explain marks as unused earlier this Chapter. Arrival · Fortune favors the forgotten. | — |
| T07 | THE FOUNDRY | Earn 1 bonus Temper for each distinct Hand you play manually. The clearing Hand counts. | Earn 1 Temper per different Hand played manually, including the clearing Hand. | RESTRUCTURE | P2 | Track distinct manual Hands. No 25 Gold cap. Arrival · Every strike strengthens the steel. | — |

## Kingdom introductions

Preserve names, line breaks and palette. Eligibility is an earliest Chapter, not a promise of appearance.

Source · src/game/kingdoms.ts · KINGDOMS → src/components/ChapterSplash.tsx

| ID | Name | Current | Proposal | Class | Priority | Rule, rationale and inspection detail | Open question |
|---|---|---|---|---|---|---|---|
| K01 | THE DRACONIAN KINGDOM | In this kingdom, there is a law for everything. · And a cell for everyone. | In this kingdom, there is a law for everything. · And a cell for everyone. | KEEP | PRESERVE | Available from Chapter 2. Keep world building separate from the challenge. | — |
| K02 | THE CLOCKWORK KINGDOM | Every citizen rises at the same hour. · Every citizen takes the same steps. · Even the rebels march in time. | Every citizen rises at the same hour. · Every citizen takes the same steps. · Even the rebels march in time. | KEEP | PRESERVE | Available from Chapter 1. Keep world building separate from the challenge. | — |
| K03 | THE HYPNOTIZED KINGDOM | The King assures his people that they are happy. · They couldn't agree more. | The King assures his people that they are happy. · They couldn't agree more. | KEEP | PRESERVE | Available from Chapter 1. Keep world building separate from the challenge. | — |
| K04 | THE CORRUPTED KINGDOM | The King insists there's nothing wrong with the water. · He's had it shipped in from elsewhere for years. | The King insists there's nothing wrong with the water. · He's had it shipped in from elsewhere for years. | KEEP | PRESERVE | Available from Chapter 2. Keep world building separate from the challenge. | — |
| K05 | THE VASSALIZED KINGDOM | The King answers to a greater power. · You answer to the King. | The King answers to a greater power. · You answer to the King. | KEEP | PRESERVE | Available from Chapter 2. Keep world building separate from the challenge. | — |
| K06 | THE FEUDAL KINGDOM | By the time the last lord has collected his share, · the first has returned for more. | By the time the last lord has collected his share, · the first has returned for more. | KEEP | PRESERVE | Available from Chapter 3. Keep world building separate from the challenge. | — |
| K07 | THE MILITANT KINGDOM | One Crown. One banner. One people. · One. | One Crown. One banner. One people. · One. | KEEP | PRESERVE | Available from Chapter 1. Keep world building separate from the challenge. | — |

## King reveal and live Trial rule

Use current King and Trial pairs on the competitive route. Preserve the greeting and “and the …” subtitle exactly as rendered. Earlier Endless Harvest and First Legion descriptions belong only to their historical encounters. Address the human, not both boards.

Source · src/game/kingdoms.ts · guardians → effects.ts 2057–64, 2357–80, 2743–48, bosses.ts and src/dev/Guardian.tsx

| ID | Name | Current | Proposal | Class | Priority | Rule, rationale and inspection detail | Open question |
|---|---|---|---|---|---|---|---|
| G01 | KING SEVERUS · The Dungeon | Choose one starting Die. Each manual Hand releases another locked Die. | Choose 1 starting Die. Each manual Hand unlocks another. | RESTRUCTURE | P2 | Show locked count. Free Plays do not release a Die. Keep “Your very presence here is a crime.” | — |
| G02 | KING HORATIO · The Pendulum | Play the requested side to switch between Left and Right Hands. Wrong-side Plays score ×0.5. | Play the requested side to switch it. The other side scores ×0.5 and keeps the request. | RESTRUCTURE | P2 | Show Left or Right live. Preview and NPC Plays never switch it. Keep “You're late.” | — |
| G03 | KING FELIX · The Grand Illusion | One Die disappears. Play three called Left Hands to recover it. Start with twice the normal Manual Rerolls. | Start with double Manual Rerolls. Play 3 called Left Hands to recover the missing Die. | RESTRUCTURE | P2 | Keep called Hand and progress visible. Keep “You seem unhappy. We can fix that.” | — |
| G04 | KING MOLDER · The Blight | Scoring infects the exposed faces of your scoring Dice. Infected faces lose 3 Pips and suppress special effects. | Scoring infects the face shown. Infected faces lose 3 PIPS and suppress effects. Curses still apply. | CORRECT | P1 | effects.ts 1155 explicitly handles Curse exceptions. Keep “There's nothing wrong with the water.” | — |
| G05 | KING BENEDICT · The Royal Decree | Play the demanded Hand within three manual Plays or lose half your accumulated Score. Reaching the opposing End Zone avoids the penalty. | Meet the demand within 3 manual Plays or lose half your Score. Reach the enemy End Zone to avoid the loss. | RESTRUCTURE | P2 | Show remaining manual Plays. Do not imply allied Score can be taken. Keep “I'm afraid these orders come from above.” | — |
| G06 | KING REGINALD · The King's Share | The King claims 10% of every Hand you score. | The King takes 10% of each Hand’s Score, rounded down. | RESTRUCTURE | P2 | Integer transfer, not destruction. A 19-point Hand gives you 18 and him 1. Keep “Surely you weren't planning on keeping all of that?” | — |
| G07 | KING MAGNUS · The Snake Eyes | Each face you score becomes a One for the remainder of the battle. | Each face you score turns into a 1 for this battle. | RESTRUCTURE | P2 | Physical face mutation. Other faces on the same Die stay unchanged. Keep “There is only one acceptable outcome.” | — |

## Character, offer, decision and receipt families

No Chapter 1 opening Quest. Keep one anonymous line, then eyes and uppercase name. Use first, return, trust, failure and hostility variants only where already selected. No extra clicks or farewell. Keep explicit review of selected whole Dice, Storage, clones, attached effects, Curses and extra or missing levels. Dialogue variants share one editorial decision per moment.

Source · src/components/characters/{QuestEncounter,CaravanDelivery,CollectorCollection,Hunt,Cartel}.tsx, merchant/MerchantScreen.tsx, HexerEncounterScreen.tsx → src/game/{quests,caravan,collector,hunter,cartel,patrol,merchant,hexer,encounterDialogue}.ts and src/dev/{AlliedStage,Guardian}.tsx

| ID | Name | Current | Proposal | Class | Priority | Rule, rationale and inspection detail | Open question |
|---|---|---|---|---|---|---|---|
| Q01 | The Caravan | Deliver the Cargo | Return the requested Cargo after the Final Trial. | RESTRUCTURE | P2 | Keep “Greetings, traveler!” or a single returning or trust variant. Show the manifest and promised payment. Keep Fragile break risk on the offer. | — |
| Q02 | Caravan journal | Surplus Cargo earns additional Gold. | Extra Cargo earns more Gold. | SHORTEN | P2 | Keep the live quote distinct from payment. | — |
| Q03 | Caravan review | All Dice containing Cargo will be handed over, including their other effects. | Return every Cargo Die shown, including all attached effects. | SHORTEN | P2 | Preserve “Every crate accounted for!” on success. Keep the full list and explicit loss before confirmation. Merge repeated warnings, not the visible list. | — |
| Q04 | Caravan failure | Remaining Cargo can still be returned for partial payment. | Return remaining Cargo for partial payment. | SHORTEN | P2 | Keep “A rough road? Let’s see what came through.” Do not promise Item choices on failure. | — |
| Q05 | The Collector | Collect {required} {noun} by Chapter’s end. | Deliver {required} levels of {effect} by Chapter’s end. | RESTRUCTURE | P2 | Keep “Oh! A fellow enthusiast!” Inflect level. Show eligible inventory and missing levels, not just bodies. | — |
| Q06 | Collector review | Handing over these Dice will also surrender their other effects. | You lose each selected Die and all its effects. | SHORTEN | P2 | Keep refusal separate from partial return. | — |
| Q07 | The Hunter | Collect up to one Pelt per Round. Each takes one Item slot. Bring back more Pelts for a larger reward. | Up to 1 Pelt per Round. Each fills an Item slot. Rewards depend on Pelts delivered. | RESTRUCTURE | P2 | Keep “Quiet…” or “Back on the trail?” Keep PREY instruction and expandable tier table. | — |
| Q08 | Hunter settlement | The Hunter will collect all your held Pelts. | The Hunter will collect all your held Pelts. | KEEP | PRESERVE | Keep “A fine haul.” at 4–5 Pelts. Held count determines payment, not captures. | — |
| Q09 | Pelt overflow | Every slot holds an active Item. Sell or leave the incoming Pelt. | Every slot holds an active Item. Sell or leave the incoming Pelt. | KEEP | PRESERVE | Show sale price and no replacement option. | — |
| Q10 | The Wanderer | Could you show me how to play {Hand}? | Could you show me how to play {Hand}? | KEEP | PRESERVE | Keep the request personal. Show count and deadline in A Helping Hand. | — |
| Q11 | Teaching risk | Losing together costs two Hearts in total. | Losing together costs two Hearts in total. | KEEP | PRESERVE | Only guaranteed teaching assistance. Preserve the number before acceptance. | — |
| Q12 | Lesson learned | I see it now. Count on me at the castle! | I see it now. Count on me at the castle! | KEEP | PRESERVE | Keep graduation variant. Show learned Hand separately. | — |
| Q13 | The Cartel | Special Delivery • Return these Contraband levels after the Final Trial. | Special Delivery · Return the listed levels after the Final Trial. | RESTRUCTURE | P2 | Keep “We have a shipment that needs to make it across the kingdom.” Keep type-by-type amounts, detection and possible retaliation visible. | — |
| Q14 | Detection | Copies do not count. | Temporary copies don’t count. Permanent effects on clones do. | CORRECT | P1 | cartel.ts and contraband.ts count permanent Roster effects. Storage is safe. Distinguish copied and cloned. | — |
| Q15 | Police escape | Run · 75% escape. Evading costs trust. On failure the Police act first. | Run · 75% escape. Evading costs trust. On failure the Police act first. | KEEP | PRESERVE | Preserve cost and failed initiative. | — |
| Q16 | Police surrender | Confirm surrender | Surrender the listed Dice and end Tax Evasion? | RESTRUCTURE | P2 | When no Dice, omit the Dice clause. Keep active contract loss and whole Forged Die loss inline. | — |
| Q17 | The Enforcer | We had an agreement. | We had an agreement. | KEEP | PRESERVE | Keep threat. Explain repossession on loss in the decision context. | — |
| Q18 | The Merchant | Refreshing replaces the Merchant’s Special. | Refreshing replaces the Merchant’s Special. | KEEP | PRESERVE | Show before refresh with price. Keep “Ah! A new customer!” or the applicable benefit line, e.g. “Go on! Your first refresh is on the house!” See encounterDialogue.ts 77–108. | — |
| Q19 | The Hexer | THE HEXER | THE HEXER | KEEP | PRESERVE | Keep the assigned first line, e.g. “You’re still here?” Retain individual drawback and removal price below the reveal. Cursed Dice cannot enter Storage. | — |
| Q20 | Allied intervention | You showed me how. Now let me help. | You showed me how. Now let me help. | KEEP | PRESERVE | Keep taught variant distinct from voluntary intervention. | — |
| Q21 | Ally reaction | Just like you showed me! | Just like you showed me! | KEEP | PRESERVE | Only after actually using a taught Hand. | — |
| Q22 | Quest reward | Choose {allowance} of 3 Items | Choose {allowance} of {offered} Items | RESTRUCTURE | P2 | Use actual remaining picks during selection. Retain committed payment as a receipt. | — |
| Q23 | Teaching victory | You won together! Collect your Quest reward. | You won together! Collect your Quest reward. | KEEP | PRESERVE | Show only after team victory. | — |
