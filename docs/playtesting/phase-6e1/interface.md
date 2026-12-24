# Interface

[Review index](README.md) · Current column includes excerpts and rendered examples. Braces denote live fields. The source and rule notes below apply to each row in this group. Q references link to [decisions](discrepancies.md). A dash means no separate question.

## Gameplay controls, Camp and results

Current column samples visible labels, disabled reasons, warnings and accessibility text. Keep actual amount, currency and loss next to commitment. Preserve distinct battle outcomes. Dynamic fields must come from the same quote, preview or receipt as the action.

Source · src/components/{ShopScreen,TrainingScorecard,MagicRerollModal,DieManagementPresentation,RoundSummaryScreen,BustScreen,ItemInventory,ItemDescription}.tsx → src/game/{items,forge,dieManagement,effects}.ts. Battle surfaces in src/dev/{BattlePreview,BattleFinish}.tsx

| ID | Name | Current | Proposal | Class | Priority | Rule, rationale and inspection detail | Open question |
|---|---|---|---|---|---|---|---|
| A01 | Deployment warning | ONLY {n} OF 5 DICE EQUIPPED | {n} OF {capacity} DICE EQUIPPED | CORRECT | P1 | ShopScreen 145, 227, 353, 552. Keep the existing below-five trigger and impossible Hand warning. Six and seven are possible capacities. | — |
| A02 | Training | Next level {value} Mult | Next level · ×{value} MULT | STANDARDIZE | P3 | Show current → next and actual price including free status. Use “times” in audio. | — |
| A03 | Forge inputs | Choose two dice to combine | Choose two Dice to combine | STANDARDIZE | P3 | Order independent. Fusion when one effect set contains the other. Different pricing, same service. | — |
| A04 | Forge output | Choose an empty or ingredient slot for the result. | Place the result in an empty slot or replace an ingredient. | REWRITE | P2 | Do not imply both ingredients survive. | — |
| A05 | Forge limit | {effect} cannot be forged above level {maximum}. | {effect} cannot be forged above level {maximum}. | KEEP | PRESERVE | Keep the actual cap. Pandora’s III and Diminished V. | — |
| A06 | Cursed movement | Cursed Dice cannot be moved into Storage. | Cursed Dice cannot be moved into Storage. | KEEP | PRESERVE | A failed drag needs this reason too. | — |
| A07 | Removal | The final equipped die cannot be removed. | Keep at least 1 Die in your Roster. | REWRITE | P2 | Explain the remedy before sale. | — |
| A08 | Sale | SELL DIE? / REMOVE DIE? | Sell for {amount} Gold? / Pay {cost} Gold to remove? / Remove for free? | RESTRUCTURE | P2 | Use signed quote. Keep “This sale remains final if you decline the shipment.” when making room. Keep Quest and attached effect warnings. | — |
| A09 | Appreciation | Black Market appreciation | Black Market appreciation | KEEP | PRESERVE | Separate from component payment in sale details. | — |
| A10 | Camp exit | Finish preparing here. The next kingdom begins immediately after your visit. | Finish preparing now. The next Kingdom begins after this visit. | STANDARDIZE | P3 | Preserve departure warning. | — |
| A11 | Magic | Choose an outcome for each Magic die, or leave it on Normal Roll to preserve its Uses. | Choose a face or select NORMAL to save a Magic use. | SHORTEN | P2 | Repeat per Die. Keep selected reroll cost visible. | — |
| A12 | Hot Iron armed | Waiting for the next played Hand · awards 25 Temper if that Hand wins the Round. | Next Hand · +25 Temper if you take the lead. | CORRECT | P1 | Battle variant only. Free Plays can consume the armed effect. Use I16’s clear condition elsewhere. | — |
| A13 | Tax Evasion active | Double Interest and cap · {n} Round payouts remaining. | Double Interest and cap · {n} payouts left · Police risk +25 pts | RESTRUCTURE | P2 | Only where Police exist. Patrol checks before Rounds 1, 2, 4 and 5. Show current total in risk details. | — |
| A14 | Battery Pack blocked | Your maximum is ×1. Raise it by stoking a Flame that builds Charge. | Your maximum is ×1. Raise it by stoking a Flame that builds Charge. | KEEP | PRESERVE | Keep actionable reason near disabled use. | — |
| A15 | Life Insurance | Active policy · {amount} Gold if you Bust now. | Active policy · {amount} Gold if you Bust now. | KEEP | PRESERVE | Actual capped quote beats a formula. | — |
| A16 | Hammer | Ready · the next successful Forge costs no Temper. | Ready · the next successful Forge costs no Temper. | KEEP | PRESERVE | Keep “successful” on active Item. | — |
| A17 | Encounter inspection | ENCOUNTER DETAILS | ENCOUNTER DETAILS | KEEP | PRESERVE | Camp badge opens the rule without advancing. | — |
| A18 | Round payout | Base Reward / Unused Rerolls / Interest | Base Reward / Unused Rerolls / Interest | KEEP | PRESERVE | Preserve distinct payout sources. | — |
| A19 | Treasury receipt | Already earned · {amount} {currency} from the Treasury | Already earned · {amount} {currency} from the Treasury | KEEP | PRESERVE | Exclude from newly credited amount. | — |
| A20 | Bust | ♥ → ♡ | {before} → {after} Hearts | RESTRUCTURE | P2 | Keep icons. Include counts in accessible text and preserve protection. | — |
| A21 | AP | Spend bonus AP (+) first, then Adrenaline (−), then recurring AP. | Spend bonus AP first, then Adrenaline, then recurring AP. | RESTRUCTURE | P2 | Retain glyph key beside diamonds. Minus is a type, not a penalty. | — |
| A22 | Allies | Your ally acts independently. Your Scores add together. | Your ally acts independently. Your Scores add together. | KEEP | PRESERVE | Preserve human-only input and team total. | — |
| A23 | Exhaustion | {name} has run out of moves. | {name} has run out of moves. | KEEP | PRESERVE | Individual exhaustion need not end battle. Keep human grammar. | — |
| A24 | Comparison | Both sides ran out of moves. Final scores decide the battle. | Both sides ran out of moves. You win the tie. | RESTRUCTURE | P2 | Use only on an exact comparison tie. Never for confirmed stalemate. | — |
| A25 | Outcome | ESCAPED / VICTORY / DEFEAT | ESCAPED / VICTORY / DEFEAT | KEEP | PRESERVE | Keep reason, margin, actual Heart loss and any retry obligation. Distinguish Knockout and stalemate. | — |
| A26 | Buy | BUY {price} | BUY {price} | KEEP | PRESERVE | Show final quote. Include Gold in accessible name even if icon is visible. | — |
| A27 | Camp placement | Select or drag a die here | Select or drag a Die here | STANDARDIZE | P3 | Keep non-drag option. | — |
| A28 | Merchant blocked | Insufficient Gold for the remaining stock. | You can’t afford the remaining Items. | REWRITE | P2 | Keep Camp exit available. | — |
| A29 | Full inventory | Make room for {Item} | Make room for {Item} | KEEP | PRESERVE | In ItemInventory and MerchantScreen show outgoing Item, sale amount and incoming cost independently. | — |
| A30 | Growth blocked | That Die has no Effect level that can increase. | All effects on this Die are at their limit. | SHORTEN | P2 | Distinguish no eligible targets from no owned Dice. | — |
| A31 | Scoring preview | PLAY / REROLL | PLAY / REROLL | KEEP | PRESERVE | Use Hand Score for ordinary preview and projected team lead in battle. Label cost separately from available rerolls. | — |
| A32 | Guarded storage | Roster / Storage | Roster / Storage | KEEP | PRESERVE | Lead with current location. N10. Repeat restrictions only at movement or confirmation. | — |

## Special Offer families and historical effects

Do not merge with similarly named Items. Version-sensitive historical copy stays with its original offers. These excerpts are cross-references, not a claim that each card still rolls in current Free Play.

Source · src/game/specialOffers.ts and effectDescriptions.ts 251–65 → effects.ts special offer resolution

| ID | Name | Current | Proposal | Class | Priority | Rule, rationale and inspection detail | Open question |
|---|---|---|---|---|---|---|---|
| O01 | On The House | the first die you purchase and the first individual Training you purchase will both be free. | Next Camp · first Die and first individual Training free. | SHORTEN | P2 | Keep individual restriction. | — |
| O02 | Great Fairy | If you already have the maximum number of Lives, gain 15 Gold instead. | Restore all Hearts. At full Hearts, gain 15 Gold instead. | STANDARDIZE | P3 | Show actual branch. | — |
| O03 | Focus | Train {Hand} four times without spending any Gold. | Train {Hand} 4 times for free. | SHORTEN | P2 | Keep target. | — |
| O04 | Time Travel | Return to Round 1 of the current Chapter while keeping your current Build. | Return to Round 1 of the current Chapter while keeping your current Build. | KEEP | PRESERVE | Legacy retained-build effect only. Never use this for Time Machine. | — |
| O05 | Care Package | Gain 3 additional Manual Rerolls. | Gain 3 Manual Rerolls. Unused extras carry over. | RESTRUCTURE | P2 | Separate persistent extras from Round budget. | — |
| O06 | Silence | The next Boss Effect that would affect your run will be disabled. | The next Boss Effect that would affect your run will be disabled. | KEEP | PRESERVE | Legacy next effect, distinct from Silencer. | — |
| O07 | Tax Evasion | For the next 3 Rounds, the amount of Interest you earn will be doubled. | For the next 3 Rounds, the amount of Interest you earn will be doubled. | KEEP | PRESERVE | Do not import the 4-payout Item wording. | — |
| O08 | Fire Keeper | A random Ember you currently hold moves halfway from its current investment toward Bonfire. | Move a random Ember halfway to Bonfire, rounded up. | SHORTEN | P2 | Retain random target. | — |
| O09 | Bottled Fairy | if you would Bust, your Manual Rerolls will refill once during that Round. | For 3 Rounds, refill Manual Rerolls once per Round when you would Bust. | RESTRUCTURE | P2 | Different from restoring Hearts. | — |
| O10 | Bad Dream | if your run ends, you will return to Camp after Round 3 | For 3 Rounds, a fatal loss returns you to Camp after Round 3 with your build and 1 Heart. | RESTRUCTURE | P2 | Keep destination and recovery. | — |
| O11 | Team Training | Increase the level of every Hand by 1 for the rest of the run. | All Hands gain 1 level this run. | SHORTEN | P2 | Do not conflate with Whistle. | — |

## Entry, records, conflict and history

Do not expose raw event names, account identifiers or private notes. History identity may differ from the current Roster. No production data used.

Source · src/components/{LandingScreen,ScenarioBrowser,DailyHistory,DailyStandings,SaveConflictDialog,PlayerProfileModal}.tsx and src/game/runHistoryV2Renderer.ts

| ID | Name | Current | Proposal | Class | Priority | Rule, rationale and inspection detail | Open question |
|---|---|---|---|---|---|---|---|
| Y01 | Free Play | CONTINUE FREE PLAY / FREE PLAY | CONTINUE FREE PLAY / FREE PLAY | KEEP | PRESERVE | Keep resume distinct from starting. | — |
| Y02 | Daily | One ranked attempt · resets at 2:00 a.m. Eastern | One ranked attempt · resets at 2:00 a.m. Eastern | KEEP | PRESERVE | Show cutoff zone. Keep provisional and official results distinct. | — |
| Y03 | Past days | Days appear here once the Daily Run closes and your placement is official. | Days appear here once the Daily Run closes and your placement is official. | KEEP | PRESERVE | Correctly distinguishes final placement. | — |
| Y04 | Standings | Rank / Player / Status / Result | Rank / Player / Status / Result | KEEP | PRESERVE | Preserve four independent columns. | — |
| Y05 | Conflict | Continue with this save | Continue with {local or cloud} save | RESTRUCTURE | P2 | Keep Chapter, Round, phase and action count. Give repeated controls distinct accessible names. | — |
| Y06 | Personal best | Highest Score / Furthest Round Reached | Highest Score / Furthest Round Reached | KEEP | PRESERVE | Do not substitute cleared for reached. | — |
| Y07 | Profile | Badges / Achievements / View achievement | Badges / Achievements / View achievement | KEEP | PRESERVE | Preserve locked and hidden conditions. | — |
| Y08 | History identity | Die #{id} | Die ID {id} | STANDARDIZE | P3 | Do not imply a current slot. Show position only with historical mapping. | — |
| Y09 | History equation | {factors} = {awarded} | {factors} = {awarded} | KEEP | PRESERVE | Retain exact totals. Distinguish Charge and ordered multipliers. | — |
| Y10 | History wallet | {source} +{amount}G / −{amount}G | {source} +{amount}G / −{amount}G | KEEP | PRESERVE | Preserve sign and source. | — |
| Y11 | Scenarios | Start from a curated build, then use every normal Roll Call system to reach Engulfment. | Reach Engulfment with a preset build and classic rules. | CORRECT | P1 | All six pin revision 11. No promise of current campaign systems. | Q4 · Use classic? |

## Scenarios

Preserve the authored challenge and actual starting preview. These opt into historical rules.

Source · src/game/scenarios.ts · SCENARIOS → ScenarioBrowser.tsx

| ID | Name | Current | Proposal | Class | Priority | Rule, rationale and inspection detail | Open question |
|---|---|---|---|---|---|---|---|
| S01 | Scared Straight | Build a straight-focused engine and prove it can survive all the way to Engulfment. | Build a straight-focused engine and prove it can survive all the way to Engulfment. | KEEP | PRESERVE | Rules 11 · base Goal 6,000, 10 Gold, 3 Hearts. Keep build preview separate. | — |
| S02 | Short Circuit | Turn precision and Charge into an engine powerful enough to Engulf. | Turn precision and Charge into an engine powerful enough to Engulf. | KEEP | PRESERVE | Rules 11 · base Goal 6,000, 10 Gold, 3 Hearts. Keep build preview separate. | — |
| S03 | Popcorn | Ride a chaotic chain of jumping dice and rerolls all the way to Engulfment. | Ride a chaotic chain of jumping dice and rerolls all the way to Engulfment. | KEEP | PRESERVE | Rules 11 · base Goal 9,000, 5 Gold, 3 Hearts. Keep build preview separate. | — |
| S04 | Money Bags | Make money, spend money, and turn an economy engine into real scoring power. | Make money, spend money, and turn an economy engine into real scoring power. | KEEP | PRESERVE | Rules 11 · base Goal 4,000, 15 Gold, 3 Hearts. Keep build preview separate. | — |
| S05 | Extra Die! | Start with six Basic dice and new six-die Hands. Build from scratch and prove the expanded roster can reach Engulfment. | Start with six Basic dice and new six-die Hands. Build from scratch and prove the expanded roster can reach Engulfment. | KEEP | PRESERVE | Rules 11 · base Goal 2,000, 0 Gold, 3 Hearts. Keep build preview separate. | — |
| S06 | House Rules | Start with a normal Basic roster but an expanded scorecard. Use the extra scoring options to build toward Engulfment. | Start with a normal Basic roster but an expanded scorecard. Use the extra scoring options to build toward Engulfment. | KEEP | PRESERVE | Rules 11 · base Goal 2,000, 0 Gold, 3 Hearts. Keep build preview separate. | — |

## Achievements and badge notifications

Goal and earned message are separate states. Compare catalog thresholds, not live accounts. Preserve secret and prerequisite visibility. No assessment of server award delivery.

Source · server/gameplayAchievementEvidence.ts 29–48, server/achievementEvaluator.ts 20–34 and src/achievements/catalog.ts · BADGE_CATALOG, visibleBadgeDefinitions, scoreBadgeKeys → PlayerProfileModal.tsx

| ID | Name | Current | Proposal | Class | Priority | Rule, rationale and inspection detail | Open question |
|---|---|---|---|---|---|---|---|
| B01 | Daily Champion | Be #1 on the daily run leaderboard when the day ends. | Be #1 on the daily run leaderboard when the day ends. | KEEP | PRESERVE | Catalog target 1. Earned message “You finished #1 on the daily run leaderboard.” | — |
| B02 | Five-Time Champion | Be #1 on the daily run leaderboard when the day ends five times. | Be #1 on the daily run leaderboard when the day ends five times. | KEEP | PRESERVE | Catalog target 5. Earned message “You finished #1 on the daily run leaderboard five times.” | — |
| B03 | Twenty-Time Champion | Be #1 on the daily run leaderboard when the day ends twenty times. | Be #1 on the daily run leaderboard when the day ends twenty times. | KEEP | PRESERVE | Catalog target 20. Earned message “You finished #1 on the daily run leaderboard twenty times.” | — |
| B04 | Daily Top 50% | Finish a Daily Run in the top 50%. | Finish a Daily Run in the top 50%. | KEEP | PRESERVE | Catalog target 50. Earned message “You finished a Daily Run in the top 50%.” | — |
| B05 | Daily Top 25% | Finish a Daily Run in the top 25%. | Finish a Daily Run in the top 25%. | KEEP | PRESERVE | Catalog target 25. Earned message “You finished a Daily Run in the top 25%.” | — |
| B06 | Daily Top 10% | Finish a Daily Run in the top 10%. | Finish a Daily Run in the top 10%. | KEEP | PRESERVE | Catalog target 10. Earned message “You finished a Daily Run in the top 10%.” | — |
| B07 | Daily Top 5% | Finish a Daily Run in the top 5%. | Finish a Daily Run in the top 5%. | KEEP | PRESERVE | Catalog target 5. Earned message “You finished a Daily Run in the top 5%.” | — |
| B08 | Chapter 1 | Clear Chapter 1 in Free Play or a Daily Run. | Conquer the Kingdom in Chapter 1 in Free Play or a Daily Run. | CORRECT | P1 | Catalog target 1. Earned message “You cleared Chapter 1.” Hold for Q1. Server accepts Treasury evidence early. Proposed copy assumes the advertised conquest condition is upheld. Do not ship copy alone. | Q1 · Chapter or Treasury? |
| B09 | Chapter 5 | Clear Chapter 5 in Free Play or a Daily Run. | Conquer the Kingdom in Chapter 5 in Free Play or a Daily Run. | CORRECT | P1 | Catalog target 5. Earned message “You cleared Chapter 5.” Hold for Q1. Server accepts Treasury evidence early. Proposed copy assumes the advertised conquest condition is upheld. Do not ship copy alone. | Q1 |
| B10 | Chapter 15 | Clear Chapter 15 in Free Play or a Daily Run. | Conquer the Kingdom in Chapter 15 in Free Play or a Daily Run. | CORRECT | P1 | Catalog target 15. Earned message “You cleared Chapter 15.” Hold for Q1. Server accepts Treasury evidence early. Proposed copy assumes the advertised conquest condition is upheld. Do not ship copy alone. | Q1 |
| B11 | Chapter 30 | Clear Chapter 30 in Free Play or a Daily Run. | Conquer the Kingdom in Chapter 30 in Free Play or a Daily Run. | CORRECT | P1 | Catalog target 30. Earned message “You cleared Chapter 30.” Hold for Q1. Server accepts Treasury evidence early. Proposed copy assumes the advertised conquest condition is upheld. Do not ship copy alone. | Q1 |
| B12 | Score 1K | Score 1 thousand in one Free Play or Daily Run. | Reach 1 thousand points in a single Round of Free Play or a Daily Run. | RESTRUCTURE | P2 | Catalog target 1000. Earned message “You scored 1 thousand in one run.” Use the highest recorded Round Score, not a cumulative run sum. src/game/playerRecords.ts 41–70. | — |
| B13 | Score 1M | Score 1 million in one Free Play or Daily Run. | Reach 1 million points in a single Round of Free Play or a Daily Run. | RESTRUCTURE | P2 | Catalog target 1000000. Earned message “You scored 1 million in one run.” Use the highest recorded Round Score, not a cumulative run sum. src/game/playerRecords.ts 41–70. | — |
| B14 | Score 1B | Score 1 billion in one Free Play or Daily Run. | Reach 1 billion points in a single Round of Free Play or a Daily Run. | RESTRUCTURE | P2 | Catalog target 1000000000. Earned message “You scored 1 billion in one run.” Use the highest recorded Round Score, not a cumulative run sum. src/game/playerRecords.ts 41–70. | — |
| B15 | Score 1T | Score 1 trillion in one Free Play or Daily Run. | Reach 1 trillion points in a single Round of Free Play or a Daily Run. | RESTRUCTURE | P2 | Catalog target 1000000000000. Earned message “You scored 1 trillion in one run.” Use the highest recorded Round Score, not a cumulative run sum. src/game/playerRecords.ts 41–70. | — |
| B16 | Score 1Qa | Score 1 quadrillion in one Free Play or Daily Run. | Reach 1 quadrillion points in a single Round of Free Play or a Daily Run. | RESTRUCTURE | P2 | Catalog target 1000000000000000. Earned message “You scored 1 quadrillion in one run.” Use the highest recorded Round Score, not a cumulative run sum. src/game/playerRecords.ts 41–70. | — |
| B17 | Score 1Qi | Score 1 quintillion in one Free Play or Daily Run. | Reach 1 quintillion points in a single Round of Free Play or a Daily Run. | RESTRUCTURE | P2 | Catalog target 1000000000000000000. Earned message “You scored 1 quintillion in one run.” Use the highest recorded Round Score, not a cumulative run sum. src/game/playerRecords.ts 41–70. | — |
| B18 | Hand in Training | Get a Hand to level 25. | Get a Hand to level 25. | KEEP | PRESERVE | Catalog target 25. Earned message “You got a Hand to level 25.” | — |
| B19 | Hand Specialist | Get a Hand to level 50. | Get a Hand to level 50. | KEEP | PRESERVE | Catalog target 50. Earned message “You got a Hand to level 50.” | — |
| B20 | Hand Master | Get a Hand to level 100. | Get a Hand to level 100. | KEEP | PRESERVE | Catalog target 100. Earned message “You got a Hand to level 100.” | — |
| B21 | Five Bonfires | Have 5 Bonfires at once. | Have 5 Bonfires at once. | KEEP | PRESERVE | Catalog target 5. Earned message “You had 5 Bonfires at once.” | — |
| B22 | Inferno I | Reach Inferno 1 in one run. | Reach Inferno 1 in one run. | KEEP | PRESERVE | Catalog target 1. Earned message “You reached Inferno 1.” | — |
| B23 | Inferno V | Reach Inferno 5 in one run. | Reach Inferno 5 in one run. | KEEP | PRESERVE | Catalog target 5. Earned message “You reached Inferno 5.” | — |
| B24 | Inferno X | Reach Inferno 10 in one run. | Reach Inferno 10 in one run. | KEEP | PRESERVE | Catalog target 10. Earned message “You reached Inferno 10.” | — |
| B25 | Scenario Master | Complete every scenario in the launch collection. | Complete every scenario in the launch collection. | KEEP | PRESERVE | Catalog target 6. Earned message “You completed every scenario in the launch collection.” | — |
| B26 | It’s Alive! | Forge a die with 6 different effects. | Forge a Die with 6 different effects. | STANDARDIZE | P3 | Catalog target 6. Earned message “You forged a die with 6 different effects.” Count different effect types. | — |
| B27 | Gift From the Hexer | Clear a boss round with a Cursed die in your Roster. | Clear a Treasury or Final Trial after starting it with a Cursed Die in your Roster. | RESTRUCTURE | P1 | Catalog target 1. Earned message “You cleared a boss round with a Cursed die in your Roster.” Current boss check includes Treasury. Confirm coverage before narrowing. | Q2 · Include Treasuries? |

## Decisions, warnings and accessibility

Keep keypad, pointer, speech and touch equivalents aligned. Preserve confirmation where the choice is irreversible. Use the amount calculated by the action preview.

Source · src/components/{RoundScreen,RewardSkipConfirmation,ItemInventory,FlameInvestment,characters/Cartel}.tsx and src/dev/BattlePreview.tsx → effects.ts, treasuries.ts and cartel.ts

| ID | Name | Current | Proposal | Class | Priority | Rule, rationale and inspection detail | Open question |
|---|---|---|---|---|---|---|---|
| W01 | All In tooltip | The Play package must clear the Round or its Score is lost. | Clear with this Play or lose its Score, including its Free Plays. | REWRITE | P2 | Ordinary only. Keep separate battle test in L44. Avoid “package”. | — |
| W02 | Burn It Down | Sacrifice {score} Score · Charge ×{before} → ×{after} | Sacrifice {score} Score · Charge ×{before} → ×{after} | KEEP | PRESERVE | Show own Score and capped result before confirmation. | — |
| W03 | Dare Devil | Up the ante by rerolling all dice? | Up the ante by rerolling all Dice? | STANDARDIZE | P3 | Preserve the voice and actual risk. | — |
| W04 | Wild choice | HOW SHOULD THIS HAND QUALIFY? | WHICH EFFECT WILL YOU USE? | REWRITE | P2 | Keep affected Roster position and remaining uses. | — |
| W05 | No Hand | NO PLAYABLE HANDS / Use a Reroll. | NO PLAYABLE HANDS / Try a Manual Reroll. | STANDARDIZE | P3 | Only when available. Do not imply guaranteed success. | — |
| W06 | Royal Vault | Buy Reroll · 5G from Treasury | Buy a reroll · 5G from reserve | STANDARDIZE | P3 | Paid from Treasury reserve, not player wallet. | — |
| W07 | Reward skip | Skip remaining Items? / You keep the Items you took. Continue without the remaining selections? | Skip remaining Items? / You keep the Items you took. Continue without the remaining selections? | KEEP | PRESERVE | Keep existing choices explicit. Distinct from skipping entire reward. | — |
| W08 | Inventory | Open item inventory. {held} of {capacity} slots occupied | Open Items. {occupied} of {capacity} slots filled. {active} active. | RESTRUCTURE | P2 | Occupied includes held and active. Preserve active count. | — |
| W09 | Firewood | {Flame} preview {after} of 100 Stoke | {Flame} · {after} of 100 invested after use | STANDARDIZE | P3 | Stoke is a verb. This is not a Gold debit. | — |
| W10 | Investment | Wallet · {before}G → {after}G | Wallet · {before}G → {after}G | KEEP | PRESERVE | Keep beside the selected spend and the resulting effect. | — |
| W11 | Police attack | Attack · You act first. Win to clear the Round and stop patrols. Lose a Heart and face confiscation before the Round. | Attack first. Win to clear this Round and stop patrols this Chapter. Lose and risk 1 Heart plus confiscation. | RESTRUCTURE | P2 | Keep protection and original Round continuation in review. | — |
| W12 | Confiscation | Confiscation · {n} whole Dice, all attached effects, no payment. Storage protected. | Confiscation · {n} whole Dice, all attached effects, no payment. Storage protected. | KEEP | PRESERVE | Preserve whole-Die warning. Inflect Die for one. | — |
| W13 | Battle refresh | Play every available Hand to refresh your scorecard and earn 2 Temper. | Use every possible Hand this cycle to refresh your Scorecard and gain 2 Temper. | STANDARDIZE | P3 | P12. Not every Hand matching this roll. | — |
| W14 | Battle Hand Details | Level {n} · ×{value} MULT | Level {n} · ×{value} MULT | KEEP | PRESERVE | Keep the current participant’s data. Show requirement from H rows alongside it. | — |
| W15 | Flurry inspection | Flurry adds one AP once per turn for a positive manual Hand below 10% of the End Zone. | Once per turn, regain 1 AP for a manual Hand scoring 1–{maximum}. | RESTRUCTURE | P2 | Maximum is floor((End Zone − 1) / 10). If zero, no qualifying Score. Keep percent in detail. | Q7 · Show exact range? |

## Reading in context

These are retained captures from the preceding implementations, supplemented by source review. Links are local only. No fresh viewport sweep or confirmed clipping claim.

| Decision | Context and risk | Keep in view → inspection |
|---|---|---|
| Merchant Shop | [375 × 667 shelf](../../../artifacts/phase-6c/cArrive/phase6c-Merchant-arrival-and-direct-exit/shelf.png) fits three offers. Hot Iron and Rewinder both say “Use during a Round”. An icon and timing alone do little to distinguish their value. | Add a compact payoff where space permits, e.g. “Refill limited Die uses”. Keep timing, cost and Details. Avoid a paragraph per row. |
| Camp and Treasury | [390 × 844 Archive inspection](../../../artifacts/phase-6c/cArrive/phase6c-Treasury-inspection-at-Camp-and-arrival/inspection.png) wraps the eligibility rule over three lines alongside Goal and separate completion currencies. The shot catches the modal in transition. | Keep the badge, marked-Hand trigger, cap and on-clear line. Expand how marks were chosen. Keep Mint’s actual extra face and payment visible during play. |
| Die Details and Storage | N10a/b. A stored Die can show its full mechanical text plus status rows and valuation. “Uses Remaining” suggests availability even in reserve. | Location, actual effect, danger and remaining uses when active → scaling, value components and override order. Use effect icons alongside names, especially on Forged Dice. |
| Hand Details and Training | BattlePreview 1772 shows section, level and MULT. TrainingScorecard shows an arrow and next MULT. Neither number alone teaches a pattern. | Show formation beside name. Match the preview arrow to a spoken current and next value. Explain wild exceptions on inspection. Keep abbreviated scorecard labels out of Help. |
| Item selection | ItemInventory can repeat use window, active status, description, target and “Review the result, then confirm. Nothing is consumed until confirmation succeeds.” | Actual target, cost and finality first. Prefer “Confirm to use this Item.” Preserve replacement and irreversible risks. Pair symbols with spoken amounts. |
| Flame choice | [390 × 844 Box Set](../../../artifacts/phase-6d/dShow/phase6d-recorded-Box-Set/selection.png) keeps the three choices and skip path together. Adding all Bonfire tie and ordering rules to every card would displace those choices. | Keep trigger and labeled ceiling → actual effect and dependencies. Preserve the shared INFO path. |
| Investment | [Box Set investment](../../../artifacts/phase-6d/dShow/phase6d-recorded-Box-Set/investment.png) pairs spend with wallet. [320 × 568 Third Rail](../../../artifacts/phase-6d/dShow/phase6d-same-Third-Rail-card-in-both-contexts/rail.png) has little room before scrolling. | Preserve the 5G example’s 15G → 10G and ×1.55. Keep spend and result together. Avoid repeating the heading, formula or speaker. |
| Quest offer | QuestEncounter uses objective, progress, risk and allowance. A Helping Hand can show both the teaching request and count. | Keep requested Hand, count, deadline and two-Heart total on the decision screen. Collapse only eligibility background. Never rely on the timed greeting. |
| Settlement | [Caravan review](../../../artifacts/phase-6c/cFinal/caravan-settlement-shows-a-9cddb-review-and-refusal-recovery/forged-warning.png) shows 4 Dice, 5 levels, 100 Gold and one Item pick. Four warning blocks precede the list. The last two repeat the attached-effect loss. | Keep selected bodies, required levels, extra Cargo, Curse and Storage indicators. Combine the duplicate loss sentences. Keep “Cancel” and explicit handover. |
| Guardian and ally | Battle Tips already distinguish the team turn. A linked glossary tap returns personal wording. A minus glyph on Adrenaline can look like lost AP. | Keep name, live Trial rule and exact recovery need. Explain diamond order in AP inspection. Preserve individual exhaustion, tie and result reasons. |
| Results and history | A receipt reports a change. History reconstructs a sequence. A stable number such as Die #8 can look like a nonexistent slot on a five-Die board. | Keep “Already earned” distinct from settlement. Use Roster position live, “Die ID” for historical identity. Preserve exact figures and timeline boundaries. |
