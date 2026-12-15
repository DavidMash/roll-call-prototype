# Item reward sessions

The Mini-Boss opens a three-card session with one pick. The same engine entry point accepts two or three picks. An Item enters inventory only when Take or a confirmed replacement succeeds. Use remains a separate inventory command. Item Stockpile and Inferno continue to use their own reward pools and settlement rules.

## Calling from a future Quest

Call the resolver from the **authoritative action that earns the reward**. This keeps opening, generation, and the resulting player commands reproducible in the action journal. The caller supplies one of the three integer allowances.

```ts
resolver.openItemReward({
  source: 'quest',
  heading: 'QUEST REWARDS',
  allowance: picks,
  continuation: 'resumeShop',
});
```

| Intended caller | Picks |
|---|---:|
| Mini-Boss Special Offer | 1 |
| Standard Quest | 1 |
| High-risk Quest | 2 |
| Favored character Quest | 2 |
| High-risk Quest with a favored character | 3 |

Use `resumeShop` when awarding from an existing Shop. It preserves the visit ID, offers, purchases, and current stage. Use `openShop` for a transition into a fresh Shop. The live Mini-Boss uses `openShop`. Opening a Quest session is available only through the resolver and test fixtures during Phase 2.

Phase 3 should compute the allowance in Quest logic and persist which Quest instance issued the reward when it opens. The screen ordinal identifies an experienced reward session within a run. Quest settlement will also need its own persistent identity so replaying a Round with Time Machine cannot award the same completed Quest again.

## Generation and settlement

- The generator draws three distinct families from the eligible 22-Item catalog. The Mini-Boss keeps Phase 1's seed address and sequence of rarity and family draws. The Quest address includes the Round and experienced-screen ordinal. All three allowances produce the same cards for the same source and state.
- Like Inferno, the session freezes its original cards, allowed count, and successful claims. Cards stay in their original positions. Remaining picks are derived from the allowance and the claimed offer IDs.
- Every Take, replacement, cancel, and Skip command carries the screen ordinal and an interaction step. An inventory commit, opening replacement, or canceling it advances that step. Old commands cannot confirm a newly reopened dialog or skip another screen.
- The inventory transaction allocates or replaces one held copy. Only then does the engine record the offered card as Taken and give its family the three-screen cooldown. Replacing a copy taken earlier on the screen leaves its original claim intact. Active copies are protected.
- Presentation advances repetition history once. Every successful claim uses that same ordinal. Untaken families are excluded for the following screen. Scarce pools use the existing relaxation order and seeded rarity fallback.
- The final claim or confirmed skip closes the session and executes its continuation in the same command. Skipping keeps all committed acquisitions. History records the source, offered families, picks, acquisition or replacement, and completion reason.

## Saves and replay

Revision 4 introduces session-bound reward commands for new runs. The existing `specialOffer` board field carries the frozen session across browser refresh, IndexedDB, and portable cloud snapshots. Local save version 42 reads versions 40 and 41. The IndexedDB stores and portable snapshot format retain their existing versions. An invalid saved session is rejected before another Item can be acquired.

Historical runs and previously issued Daily challenges keep their starting revision. Phase 1 pending offers, including an open replacement dialog, accept the original choose-one commands. Adopted pre-Phase-1 runs still export under the Phase 1 compatibility ruleset. The shared repetition state lives outside the attempt checkpoint. Time Machine and attempt rollback preserve settled Items and experienced-screen memory.

## Verification

The Phase 1 baseline at `8b4ed51` passed 1,257 unit and integration tests and seven focused browser tests. Phase 2 passed typecheck, the production build, 1,277 unit and integration tests, and 21 focused browser tests. A 32-seed comparison produced identical Mini-Boss choices and offer IDs under revisions 3 and 4.

The full application browser suite passed 337 of 345 tests. All eight failures also occurred on the untouched Phase 1 checkout. They cover the authored Chameleon face, Large Straight playback duration, two Bust playback cases, both Inferno countdown speeds, the Inferno tip countdown, and a Rive scoring cue. The Inferno tip case passed all four serial baseline attempts and failed twice in twelve concurrent baseline attempts.

All 24 local Worker cases passed across runs. The oversized Daily upload exceeded its 90-second limit in the first run and passed at the same limit when rerun independently. The local Worker cross-device test uploaded a partially claimed reward to emulated D1 and R2, restored it in a fresh browser, and completed the remaining pick. The screenshots below use production UI components and seeded test fixtures.

## Code and screenshots

| Area | Files |
|---|---|
| Catalog draws, session invariants, and commands | `src/game/itemRewards.ts`, `types.ts`, `effects.ts`, `engine.ts` |
| Reward screen, Skip Remaining, and Tips | `src/components/ItemRewardScreen.tsx` (formerly `SpecialOfferScreen.tsx`), `RewardSkipConfirmation.tsx`, `src/App.tsx`, `src/styles.css`, `src/tips/catalog.ts` |
| Compatibility, history, and export | `src/game/rulesRevision.ts`, `persistence.ts`, `runRepository.ts`, and the `runHistoryV2` event, renderer, summary, and export files |
| Verification | `src/game/itemRewards.test.ts`, `runRepository.test.ts`, `itemOfferConversions.test.ts`, `src/cloud/cloudSync.test.ts`, `server/dailyRunVerifier.test.ts`, `src/components/RarityPresentation.test.tsx`, `tests/itemRewards.spec.ts`, `browser.spec.ts`, `handFixtures.ts`, `tests-worker/cloudflareWorker.spec.ts` |

[Initial choose-two screen](screenshots/item-rewards/choose-two-desktop.png) · [First Item taken at 320 px](screenshots/item-rewards/first-taken-320.png) · [Two of three taken](screenshots/item-rewards/two-taken-desktop.png) · [Replacement at 320 px](screenshots/item-rewards/replacement-320.png) · [Restored partial session at 390 px](screenshots/item-rewards/restored-390.png)
