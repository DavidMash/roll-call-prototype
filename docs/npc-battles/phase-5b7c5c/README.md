# Allied presentation · Phase 5B.7C.5C

[Measurements and verification](verification.md)

## Review

Reuse the local Vite server or run `npm run dev -- --port 4000`. Start in a fresh tab. A reload resumes accepted commands. Menu → Restart resets a standalone fixture. Quest Lab uses a separate IndexedDB fixture per lesson and has a Reset fixture control outside battles.

- [Wanderer, human first](http://localhost:4000/team-lab?match=Wanderer) · [Police first](http://localhost:4000/team-lab?match=Away) · [Hunter against Enforcer](http://localhost:4000/team-lab?match=Hunter) · [Graduate](http://localhost:4000/team-lab?match=Graduate)
- [Dense inspection](http://localhost:4000/team-lab?match=Dense) · [Three Die 0 faces](http://localhost:4000/team-lab?match=Surfaces) · [Learned Pair](http://localhost:4000/team-lab?match=Learned) · [Counterattack](http://localhost:4000/team-lab?match=Counter)
- [Combined recovery](http://localhost:4000/team-lab?match=Combined) · [Failed stand](http://localhost:4000/team-lab?match=Failure) · [Ally continues](http://localhost:4000/team-lab?match=Solo%20ally) · [Human continues](http://localhost:4000/team-lab?match=Solo%20human) · [Stalemate](http://localhost:4000/team-lab?match=Hollow)
- [Teaching](http://localhost:4000/quest-lab?lesson=lesson) · [Graduation](http://localhost:4000/quest-lab?lesson=lessonGraduate) · [Loss and retry](http://localhost:4000/quest-lab?lesson=lessonPressure) · [Escape and rejoin](http://localhost:4000/quest-lab?lesson=lessonRope)

Advance dialogue with Enter or the screen. Choose Skip to settle entry. Add `&fast` or `&instant` for shorter review, `&review` for stage controls or `&technical` for the earlier diagnostic harness. Use Sixes in Learned. In Combined, play Sixes then Chance. Police have 23, the human banks 12 and the Wanderer adds 12. The final margin is one. The Learned fixture uses authored fixed faces, a Pair lesson receipt and a finite opposing board. These isolated fixtures make the events repeatable without changing regular opponent generation.

For the Quest, enter the next Chapter, accept, continue, play to settlement, acknowledge the lesson, play to settlement again and enter the Trial. The pressure fixture uses two single-Die rerolls to demonstrate defeat. In Rope, open the inventory before playing and use Escape Rope. Continue through Camp and reenter. Play Chance in the victory fixtures, continue, play to settlement and settle the Quest. The teaching shortcut still accelerates ordinary Rounds. All battle decisions go through actual participants.

## Ownership and choreography

AlliedStage binds the existing TeamBattle to BattlePreview. The latter still owns the single gameplay header, shared scorecard and Die components, inspection dialogs, scoring flight, AP emitters, announcements and BattleFinish. Three stable participant keys keep Rive providers mounted against a shared file. The field clips offscreen seats. CSS positions them by the signed offset from the current seat. This retains extra canvases while avoiding initialization on every swipe. Duels retain their original two-seat order.

The signed number shares the center cell with YOU. The full cell selects the human, the meter opens exact scores. Swipe the feedback strip or use arrows on a focused name. Only human turns on the human board can submit actions. Leaving the active seat suspends planning and intent playback. Read-only boards still support details. Exhausted names remain available. The header uses text, strike-through and a dash in addition to color. Battle Tips explain the shared recovery window.

The opening cursor filters existing events by participant. It runs opponent dialogue, interjection, join, opponent roll, human roll, ally roll and the initiative banner. No command can run until the cursor releases. Cosmetic lines use the existing seeded observation helper and education evidence. A taught-Hand response checks the ally's actual Play against its education record. The Worker receives only the public coordinator request. The pending request and timers are detached on inspection, transition or unmount. A stale result cannot submit another seat's command.

A paid command commits once before its 210 ms launch. The outgoing board remains visible for departure. The ordinary scoring frame projection then drives Hand feedback, Rive cues and transfers. A friendly personal award compares against opponent minus the other teammate. An enemy award compares against the whole home total. All calculations stay in bigint until the existing display ratios. The provisional display follows playback, never writes back to the engine, and preserves human wallet routing. The team coordinator exposes the current bonus AP remainder and Flurry forecast for presentation. Replay reconstructs these without new save fields.

The first eligible teammate can recover without canceling the second's Adrenaline. The second banner uses current danger and retained entitlement independently. A teammate change within a shared Stand cannot start a counterattack. Outcomes wait for scoring and the Quest settlement receipt. The receipt supplies actual Lives. Personal statistics come from participant-qualified actions and awards. Team totals include both teammates.

Standalone sessions store the accepted prefix in session storage. Selection is cosmetic and scoped by URL, attempt, encounter and sequence. The teaching screen retains one coordinator throughout the flight and submits its accepted action to the existing repository. Continuing consumes the existing acknowledgment. Reloading after settlement can land directly on the pending Trial acknowledgment. No new RNG draw, scheduling policy, reward, gameplay revision, production encounter or save migration.

## Local review media

- [Mobile shared recovery](../../../artifacts/phase-5b7c5c/movies/alliedStage-actual-team-playback-standard-Combined/video.webm) · [Desktop learned Pair](../../../artifacts/phase-5b7c5c/movies/alliedStage-actual-team-playback-standard-Learned/video.webm)
- [Interjection](../../../artifacts/phase-5b7c5c/join-390.png) · [Dense phone](../../../artifacts/phase-5b7c5c/dense-320.png) · [Dense desktop](../../../artifacts/phase-5b7c5c/dense-1280.png) · [Outcome details](../../../artifacts/phase-5b7c5c/finish-390.png)
