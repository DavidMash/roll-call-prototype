# December 6 Time Travel checkpoint

The source is the unchanged [December 6 action journal](625a632d.json), seed `daily:2026-12-06:dice-pips-hand-mult-v1:addressed-v1:standard-v2`. The [compressed fixture](625a632d-667.json.gz) contains provenance and a complete normal-slot save with its ledger. After 667 accepted commands the player is in round 27 at Special Offers. Action 668 chooses Time Travel offer 106. Action 669 plays Ones with die 29.

Generate from the repository root with the project dependencies installed. Use a separate, clean checkout at the last revision before the Warden opening-roll fix.

```sh
git worktree add --detach ../roll-call-dec6-engine 73cb5f6558cd14f65c9a2a596440866811d0bca2
node scripts/generate-time-travel-checkpoint.mjs ../roll-call-dec6-engine
git worktree remove ../roll-call-dec6-engine
```

The generator runs the historical engine on the original commands, fixes the local ledger identity to `fixture:625a632d`, commits the result and exports it through the historical repository. Two generations yielded the same snapshot. The [browser regression](../../timeTravelDice.spec.ts) checks integrity, imports the snapshot with the supported IndexedDB repository and resumes through the application. It compares rendered faces before and after reload and scores the die. The December 8 journal still replays with the current engine.

| SHA-256 input | Digest |
| --- | --- |
| Journal, UTF-8 `JSON.stringify` of parsed source | `754d7149c32d036a2883d16ede542340e88deb8f0be6d51af2be7c2a7c0b8691` |
| Snapshot, UTF-8 `JSON.stringify` | `bed4a6e19d21085ec8459610208e8b93679fc4bfbc981d8d8edb2d077250c107` |
| Distributed gzip bytes | `56aa51cff3be0578a2c43d2cbd491fb5ba202866f72974661c9d61f896dc61af` |
