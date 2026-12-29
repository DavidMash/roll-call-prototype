# Four simulations stopped at the Dungeon

The original rdfind log named clock-22, road-1, road-2 and road-16. All four reproduced TypeError "Cannot read properties of undefined (reading 'id')" under revision 27, right-Hand policy, leg-18 target. The first failing frame was src/dev/camp/journey.ts at line 81 in trial, called from line 193. The human entered Chapter 2 Round 6 (absolute Round 12) against King Severus, Warden restriction, with five effect-free Dice, three Rerolls, no Quest and no initial active Die.

| Seed | Opening faces | Corrected run |
|---|---|---|
|clock-22|3 3 6 2 2|defeat R17|
|road-1|2 4 2 4 5|defeat R15|
|road-2|4 2 5 5 5|Camp after R17|
|road-16|2 6 5 6 5|Camp after R17|

The policy assumed no Play implied an available Manual Reroll. The validator correctly rejected every Die until the Dungeon choice. The non-null assertion on find then failed before submitting a command. A human can reach the same decision. A legal input cannot execute that development helper. No scheduling, participant or gameplay exception was necessary to explain it.

The policy now chooses the first encounter Die using UNLOCK_WARDEN_DIE through command, submit and acceptedBattleCommand. An unsupported fallback reports the Round explicitly. The four regressions check one accepted unlock each and a terminal or target state. No forced ranks, altered RNG, victory guarantee or revision change.
