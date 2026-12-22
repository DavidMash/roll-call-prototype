# Phase 5B.7C.5A · Team ownership

This is a development foundation. Open [the team lab](http://localhost:4000/team-lab) with the existing Vite server or run `npm run dev -- --port 4000`. The human button issues an ordinary legal Hand or Flame decision. A single Worker plans autonomous actions. Reload the tab to reconstruct the accepted prefix. Reset discards only this scenario's tab snapshot. “Script complete” means there are no more diagnostic windows. It never awards a victory, declares a stalemate, or charges a Heart.

## Ownership audit and migration

| Prior assumption | Boundary in 5A |
|---|---|
| 5B.1–2 participant scopes, selections and receipts knew two local ID namespaces. | MemberId extends the duel vocabulary with ally. The same ParticipantEncounter opens independent working states in one stream, with a third opening after the original two. The optional attempt joins encounter and member on team scopes, Die references, receipts and effect targets. |
| 5B.3–4D CompetitiveBattle.other, active AP, peer pressure and completedHumanRun assume one actor per side. | Duels retain their scheduler. TeamBattle owns one stream of explicitly supplied diagnostic windows and independent AP allocations. It never invokes duel advance, settle, close or completedHumanRun. Shared cost, AP, recovery, availability, qualification, command validation and scoring still run. |
| Controller previously read a single peer's points and treated only the human actor as winning a tie. | The team observation supplies public member IDs, both totals, signed acting lead, pressure and opposing exhaustion. Planning retains the existing candidate bounds. The actor sees only its own filtered board. A request binds controller version, encounter, attempt, side, actor, window and accepted ordinal. The response must match profile, request and decision identity before ordinary command validation. |
| 5B.5 projection, Rive, transfers, board rim and animation queues display two surfaces. | The duel frame consumer filters out the third identity. Events keep local IDs under their owner. The lab displays three static boards and a receipt summary. No third cinematic surface or playback-driven commands. |
| 5B.6A–C run entry, recovery digest, settlement receipt and Daily moves describe one human and one named enemy. | Keep the integrated duel path and version 2 portable battle format. The separate development team-1 format captures explicit membership, encounter and attempt, seed, AP, original loadouts, progression evidence, controllers, windows and accepted commands. Working boards and events are reconstructed. No player schema or revision 17 change. |
| 5B.7A–B wager targets and proofs used a single opposing board. | Score thresholds now account for teammates. The two-board stalemate proof, automatic turn transfer, terminal recovery and reward routing are excluded from these scripts. |
| 5B.7C.1–4B character generation and teaching previously fed an opponent or a future promise. | teamFromWorld uses the same authoredBattle and configuredBattle conversion for both NPC roles, with the character's effective level, seed, Training, tactics and education. The snapshot freezes gear, quarter progress, rate and learned records. Graduation follows the complete repertoire. No relationship rolls, gear writeback or Quest activation. |

## Score and effect matrix

Home has human and ally. Away has opponent. Only human is manually controlled. The membership table is shared by targeting and team queries. Every total is a bigint sum over current members, including exhausted members. Home minus away fixes the display perspective. Lead, threat, recovery and tie advantage are evaluated from the acting side. A team finishes only when no member remains active. Claim eligibility is advisory here.

| Scope | Rules |
|---|---|
| Local | Physical and temporary Dice, Bootleg, faces, selections, retriggers, genuine Free Plays, PIPS, MULT, XMULT, Training, refresh Temper, cooldowns, score packages, wallets, counters and rerolls live on the acting board. The existing addressed resolver includes encounter and participant. Another board cannot draw from a shared random cursor. |
| Team position | The personal tie threshold equals all enemy points minus other friendly points. Jackpot and Hot Iron use that threshold for a strict lead crossing. Only the triggering owner receives proceeds. Allied scoring never fires human equipment. |
| Encounter | Captured Reference Goal supplies Cherry Bomb and Charge calculations. The symmetric End Zone supplies danger, recovery, pressure and the Flurry threshold. Initiative belongs to the first window's team. Adrenaline in fixtures is explicitly supplied per member. |
| Human | Quicken, Flurry, Flames, inventory, Quest and PREY tracking, Inferno evidence, records and Lives stay human-owned. Burn It Down spends personal Score. Grace checks the translated recovery floor before each Play. All In uses the translated End Zone target or exhausted-side tie. Failure removes its own package. Double or Nothing suspends the window even at zero AP. The offer and redemption belong to the human board across NPC actions. |
| Unresolved | A preview reports the known contribution, with the existing wager uncertainty flag. No ally is promised a recovery turn by this diagnostic. Fatal wager blocking needs the complete team opportunity model before integrated play. Escape Rope is refused here because it requires run settlement. |

The accepted ordinal includes free decisions. Failed validation never advances it. Replay checks membership and controller version, re-plans autonomous commands and validates each entry in order. Pending decisions, AP, counters, event history and the next planning key are derived. This format assumes a trusted local fixture origin. It is not a Daily submission format. Retained state includes one frozen setup, working boards and the shared per-action receipts, with no history of full encounter copies. The inspector runs finite scripts with no polling loop.

## Review

| Link | Check |
|---|---|
| [Police](http://localhost:4000/team-lab?case=Police) | All three contribute, including Police preparation rerolls. Reload after the last action. |
| [Enforcer](http://localhost:4000/team-lab?case=Enforcer) · [Hunter ally](http://localhost:4000/team-lab?case=Hunter) | Wanderer or two-AP Hunter against Enforcer. |
| [Graduate](http://localhost:4000/team-lab?case=Graduate) | Synthetic completed education on a Chapter 100 progression snapshot. Expand Hands and counters. |
| [Forged](http://localhost:4000/team-lab?case=Forged) | Three Die zeros, two chained Bootlegs apiece, distinct Basic levels and local Golden income. These intentionally override authored gear. |
| [Flame](http://localhost:4000/team-lab?case=Flame) · [All In](http://localhost:4000/team-lab?case=All%20In) · [Wager](http://localhost:4000/team-lab?case=Wager) | Grace with diagnostic Adrenaline, failed package and accepted removal. Wager cases start with 77 allied points. |
| [Exhaustion](http://localhost:4000/team-lab?case=Exhaustion) · [Exact](http://localhost:4000/team-lab?case=Exact) | Finished human with active ally, or one-point lead across 351-digit totals. |

## Remaining integration for 5B.7C.5B

- Replace explicit windows with the authorized initiative rotation and exhausted-seat skips. Evaluate terminal comparison, recovery, independent Adrenaline grants, counterattacks and unsafe wager acceptance at shared boundaries.
- Refine team tactics without exposing private decisions. Define team-aware proof requirements before using stalemate detection.
- Bind the encounter to trusted run terms, immutable retry equipment and a server-validated team journal. Extend position checks, checkpoint recovery, interrupted planning, settlement receipts, Escape Rope and protection. Commit only human persistence and distinguish Quest assistance from voluntary intervention.
- Integrate three participant-qualified board surfaces and playback separately. Keep production scheduling and assistance selection disabled until their own approvals.

## Inventory

- Engine: `src/game/participantScope.ts`, `participants.ts`, `battle.ts`, `npcObservation.ts`, `npcController.ts`, `teamBattle.ts`.
- Development: `src/main.tsx`, `src/dev/participantFixture.ts`, `BattleLab.tsx`, `teamFixtures.ts`, `TeamLab.tsx`.
- Verification: `src/game/teamBattle.test.ts`, `tests/team.spec.ts`, this report, [duel comparison](duels.ts), [measurement script](measure.ts) and [verification notes](verification.md).
