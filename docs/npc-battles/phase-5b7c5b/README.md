# Phase 5B.7C.5B · Allied battles

[Playable fixtures](#review) · [Study](study.md) · [Verification](verification.md)

Revision 17. The team coordinator now runs complete battles in development. The old finite 5A windows remain available for ownership comparisons. There is no production ally registration, voluntary intervention roll, or new enemy. The lab is a technical action selector, with no final board navigation or cinematic treatment.

## Team turns

The common participant resolver still owns each physical Die, Hand, resource, roll and scoring package. Only personal Scores are stored. The home lead is human plus ally minus opponent, all in bigint. A negative personal tie threshold is possible when the ally already leads. Reference Goal and symmetric End Zone remain captured encounter terms.

At team entry the coordinator snapshots the eligible seats in membership order and allocates every seat's own AP. A home opening gives human, ally, opponent. An away opening gives opponent, human, ally. Seats marked finished never rejoin. A participant with AP but no available action yields, and unused AP never moves between boards. Preparations, Pelt decisions, wagers and optional recovery use the same availability and AP rules as duels. A mandatory decision blocks the boundary even at zero AP.

At the end of the last eligible seat, test the acting team's unresolved danger first. A deficit equal to the zone still requires one point. Only a complete team turn can threaten the other side. A lead reaching the zone transfers a Last Stand to the other team, including on a successful counterattack. Adrenaline doubles each recipient's own starting allocation including human Quicken. Recovery by an earlier seat leaves the next seat's entitlement intact. Flurry is earned once by the human after initialization. No AP, round or duration limit decides an outcome.

| Situation | Resolution |
|---|---|
| A member is finished | Keep their Score and skip their seat. A teammate may finish the encounter alone. |
| Both teams are finished | Compare exact totals. Home wins ties. |
| One team finished | Apply existing automatic secured victory, including a home tie against a finished opponent. Otherwise the unfinished team continues alone. No new Claim command. |
| Shared Last Stand fails | Knockout after every available recovery seat and mandatory decision. |
| Proven stalemate | Human defeat through ordinary settlement. No defeat from a simulation cutoff or Worker failure. |
| Escape Rope | Spend the human Item, no Life cost, Camp continuation, no victory payout. Preserve the mandatory opponent and any guaranteed team for the retry. |
| Teaching Trial defeat | The underlying mandatory bust resolver owns the two-Heart total and protection. The board close is provisional. Fail the Quest, retain education, Favor and Growth, retry solo if alive. |
| Teaching Trial victory | Normal competitive clear, teaching success, settlement and ordinary Quest reward. Only human evidence enters personal records. |

### Tactical and scoring boundaries

NPC observations include public acting and opposing totals, teammate IDs, acted and remaining seats, recovery need and opposing exhaustion. Controller search retains the existing finished-board and known recovery witnesses, including legal Plays outside the shortlist. The last autonomous seat can secure or extend pressure with its final AP. Recovery need falls to zero after the teammate rescues the team. Personalities, equipment and the Hunter's two AP stay authored. The lab Worker receives its own board without the run seed. A transient generation rejects replies from previous coordinator instances. It never affects RNG, tactical choices or saved commands.

Grace reads current team danger at Play start. The local All In target already accounts for the ally's banked Score. Only the initiating human package is at risk and its success resolves before control passes. Double or Nothing decisions block seat transfer. Acceptance checks the projected human board and the remaining ally seat before blocking a fatal decision. A later NPC command cannot expire a human wager. Burn It Down consumes human Score only. Jackpot and Hot Iron observe the team lead and pay the triggering owner. NPC inventories, permanent counters, PREY, Quest and Inferno evidence never flow into the human ledger.

### Stalemates

At whole-team entry require every remaining board to have a certified fixed renewable rate under the existing proof restrictions. Any unproved survivor, decision, variable effect or unsupported upgrade prevents classification. Sum rates times recurring AP by team. Equal zero totals without an active Stand prove a nonproductive loop. For equal positive turn totals T, signed deficit D of the incoming side and zone Z, matched normal turns require −Z < D < Z and T − D < Z. Alternating forced replies require D ≥ Z and 2T − D ≥ Z. An unequal positive pursuit stays playable. Mixed-rate formations and variable play orders without a fixed certificate can remain unresolved. The wider duel-only volley proof was not generalized to teams.

### Persistence

A team launch adds a frozen ally loadout, AP, provenance and controllers to the existing flight. The run parks once. A single ordered BATTLE journal contains team, seat, attempt, turn and command ordinal. Reconstruct from the parked origin, verify the attempt and terms, re-plan autonomous entries against the pinned public inputs, then compare the reconstructed position. Replay has no authority to publish another payout or issue a fresh controller action. Only a new accepted boundary can publish the human run and receipt. Acknowledgment consumes its own token. Stand membership and spent AP are reconstructed from the journal, never incremented by mounting the UI.

The portable run format and duel snapshots remain compatible. Local Daily replay accepts team setup only from a trusted challenge factory. Ordinary Daily challenges have no such launch. The stand-alone lab uses the tab journal. The teaching route uses the development IndexedDB repository. Extended restoration revalidates NPC decisions, so cost grows with journal length and planning complexity. Avoid inferring latency on physical phones from the desktop measurements.

## Review

Run `npm run dev -- --port 4000` if the existing server is absent. Use Pause before the autonomous action, Step for one command, or choose Standard, Fast or Instant. Reload resumes the accepted prefix. Reset a completed fixture before replaying it.

- [Wanderer first team](http://localhost:4000/team-lab?match=Wanderer) · [same encounter, Police first](http://localhost:4000/team-lab?match=Away) · [Hunter against Enforcer](http://localhost:4000/team-lab?match=Hunter) · [Graduate](http://localhost:4000/team-lab?match=Graduate)
- [Human recovery](http://localhost:4000/team-lab?match=Human%20recovery) · [Ally recovery](http://localhost:4000/team-lab?match=Ally%20recovery) · [Combined](http://localhost:4000/team-lab?match=Combined) · [Counterattack](http://localhost:4000/team-lab?match=Counter) · [Failed recovery](http://localhost:4000/team-lab?match=Failure)
- [Ally finishes](http://localhost:4000/team-lab?match=Solo%20ally) · [Human finishes](http://localhost:4000/team-lab?match=Solo%20human) · [Exact tie](http://localhost:4000/team-lab?match=Tie) · [Hollow proof](http://localhost:4000/team-lab?match=Hollow)
- [Grace](http://localhost:4000/team-lab?match=Grace) · [All In](http://localhost:4000/team-lab?match=All%20In) · [Double or Nothing](http://localhost:4000/team-lab?match=Wager). Arm All In before playing. The wager example starts with a Police attack.
- [Lesson](http://localhost:4000/quest-lab?lesson=lesson) · [Graduation](http://localhost:4000/quest-lab?lesson=lessonGraduate) · [Danger and solo retry](http://localhost:4000/quest-lab?lesson=lessonPressure) · [Escape and rejoin](http://localhost:4000/quest-lab?lesson=lessonRope)

In Quest Lab enter the Chapter, accept, continue and play to settlement. Acknowledge the learned Hand, then play to settlement again to reach the prepared Trial Camp. Enter the allied Trial. Play a scoring Hand for victory, spend two actions rerolling in the pressure example for defeat, or use Escape Rope in the escape example. Continue from Trial, advance to the next decision, then settle the Quest or retry. Pressure explicitly uses level-100 Police with opponent initiative. The other Trials use progression-backed Police. The preexisting teaching fixtures accelerate Training and Inferno scoring for traversal. Fixed-face recovery scenarios are diagnostic boards. Neither group represents balance samples.
