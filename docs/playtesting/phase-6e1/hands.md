# Hands

[Review index](README.md) · Current column includes excerpts and rendered examples. Braces denote live fields. The source and rule notes below apply to each row in this group. Q references link to [decisions](discrepancies.md). A dash means no separate question.

## Scorecard and virtual Hands

Current quotes use Help for starters and acquisition text for unlocks. Help iterates starter IDs only. Keep the two columns but use available Hands in details. MULT samples are base values at Training levels 1 and 3, excluding temporary effects. A match describes ranks, not the number of physical Dice after wild claims.

Source · src/game/hands.ts · HANDS, handStats, combinationsForHand, planQualification → dice.ts HAND_RANKS. src/components/HelpModal.tsx 18–62 and src/game/infernoRewards.ts

| ID | Name | Current | Proposal | Class | Priority | Rule, rationale and inspection detail | Open question |
|---|---|---|---|---|---|---|---|
| H01 | Ones | Ones | One or more Dice showing 1. | RESTRUCTURE | P2 | MULT 1 → 2.5. Keep value beside name. Separate qualification from value. | — |
| H02 | Twos | Twos | One or more Dice showing 2. | RESTRUCTURE | P2 | MULT 1 → 2.5. Keep value beside name. Separate qualification from value. | — |
| H03 | Threes | Threes | One or more Dice showing 3. | RESTRUCTURE | P2 | MULT 1 → 2.5. Keep value beside name. Separate qualification from value. | — |
| H04 | Fours | Fours | One or more Dice showing 4. | RESTRUCTURE | P2 | MULT 1 → 2.5. Keep value beside name. Separate qualification from value. | — |
| H05 | Fives | Fives | One or more Dice showing 5. | RESTRUCTURE | P2 | MULT 1 → 2.5. Keep value beside name. Separate qualification from value. | — |
| H06 | Sixes | Sixes | One or more Dice showing 6. | RESTRUCTURE | P2 | MULT 1 → 2.5. Keep value beside name. Separate qualification from value. | — |
| H07 | Sevens | Sevens | Free Play only · no Scorecard slot. | RESTRUCTURE | P2 | Virtual, no Training purchase. Separate qualification from value. | — |
| H08 | Eights | Eights | Free Play only · no Scorecard slot. | RESTRUCTURE | P2 | Virtual, no Training purchase. Separate qualification from value. | — |
| H09 | Nines | Nines | Free Play only · no Scorecard slot. | RESTRUCTURE | P2 | Virtual, no Training purchase. Separate qualification from value. | — |
| H10 | Odds | Unlock Odds at ×2 Mult. Score all eligible odd dice; at least 3 are required. | All eligible odd Dice. At least 3. | RESTRUCTURE | P2 | MULT 2 → 5.25. Keep value beside name. Separate qualification from value. | — |
| H11 | Evens | Unlock Evens at ×2 Mult. Score all eligible even dice; at least 3 are required. | All eligible even Dice. At least 3. | RESTRUCTURE | P2 | MULT 2 → 5.25. Keep value beside name. Separate qualification from value. | — |
| H12 | Chance | Scores every active Roster die. | All your eligible Dice. | STANDARDIZE | P3 | MULT 1 → 2.5. Keep value beside name. Separate qualification from value. | — |
| H13 | Pair | Two matching Faces. | 2 matching ranks. | STANDARDIZE | P3 | MULT 2 → 5.25. Keep value beside name. Separate qualification from value. | — |
| H14 | Two Pair | Unlock Two Pair at ×2 Mult: two different pairs. | Two pairs of different ranks. | RESTRUCTURE | P2 | MULT 2 → 5.25. Keep value beside name. Separate qualification from value. | — |
| H15 | Mini Straight | Unlock Mini Straight at ×2.5 Mult: any 3 consecutive faces. | 3 consecutive ranks. | RESTRUCTURE | P2 | MULT 2.5 → 6.5. Keep value beside name. Separate qualification from value. | — |
| H16 | Three of a Kind | Three matching Faces. | 3 matching ranks. | STANDARDIZE | P3 | MULT 3 → 7.75. Keep value beside name. Separate qualification from value. | — |
| H17 | Odd Straight | Unlock Odd Straight at ×3 Mult: one each of 1, 3, and 5. | A 1, a 3 and a 5. | RESTRUCTURE | P2 | MULT 3 → 7.75. Keep value beside name. Separate qualification from value. | — |
| H18 | Even Straight | Unlock Even Straight at ×3 Mult: one each of 2, 4, and 6. | A 2, a 4 and a 6. | RESTRUCTURE | P2 | MULT 3 → 7.75. Keep value beside name. Separate qualification from value. | — |
| H19 | Small Straight | Four consecutive Faces. | 4 consecutive ranks. | STANDARDIZE | P3 | MULT 4 → 10.25. Keep value beside name. Separate qualification from value. | — |
| H20 | Three Pair | Unlock Three Pair at ×5 Mult: three distinct pairs. | Three pairs of different ranks. | RESTRUCTURE | P2 | MULT 5 → 13. Keep value beside name. Separate qualification from value. | — |
| H21 | Full House | Three of one Face and two of another. | Three of one rank and two of another. | STANDARDIZE | P3 | MULT 5 → 13. Keep value beside name. Separate qualification from value. | — |
| H22 | Four of a Kind | Four matching Faces. | 4 matching ranks. | STANDARDIZE | P3 | MULT 6 → 15.5. Keep value beside name. Separate qualification from value. | — |
| H23 | Wide Straight | Unlock Wide Straight at ×7 Mult: three consecutive pairs. | Three consecutive pairs, e.g. 22 33 44. | RESTRUCTURE | P2 | MULT 7 → 18. Keep value beside name. Separate qualification from value. | — |
| H24 | Double Triple | Unlock Double Triple at ×7 Mult: two distinct Three-of-a-Kinds. | Two triples of different ranks. | RESTRUCTURE | P2 | MULT 7 → 18. Keep value beside name. Separate qualification from value. | — |
| H25 | Large Straight | Five consecutive Faces. | 5 consecutive ranks. | STANDARDIZE | P3 | MULT 7 → 18. Keep value beside name. Separate qualification from value. | — |
| H26 | Fuller House | Unlock Fuller House at ×8 Mult: four of one face and two of another. | Four of one rank and two of another. | RESTRUCTURE | P2 | MULT 8 → 20.75. Keep value beside name. Separate qualification from value. | — |
| H27 | Five of a Kind | Five matching Faces. | 5 matching ranks. | STANDARDIZE | P3 | MULT 8 → 20.75. Keep value beside name. Separate qualification from value. | — |
| H28 | XL Straight | Unlock XL Straight at ×10 Mult: 1, 2, 3, 4, 5, 6. | 6 consecutive ranks. | CORRECT | P1 | MULT 10 → 25.75. Keep value beside name. Any six consecutive ranks fit, including 2–7. Odd and Even have fixed ranks. | — |
| H29 | Six of a Kind | Unlock Six of a Kind at ×12 Mult: six matching faces. | 6 matching ranks. | RESTRUCTURE | P2 | MULT 12 → 31. Keep value beside name. Separate qualification from value. | — |
