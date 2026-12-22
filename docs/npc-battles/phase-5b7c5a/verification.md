# Verification and costs

## Results

- TypeScript and production client and server builds passed. Vite warned about future native config loading and chunks over 500 kB.
- 960 tests passed in 48 files, one worker, 119.77 s. Includes 22 new team cases and focused participant, equipment, education, relationship, controller, competitive Flame, AP, stalemate, route, replay, persistence, cloud and Daily tests.
- Five Chrome cases passed in 17.3 s with one worker. The 360 px inspector ran a real autonomous Worker for both seats, restored all contributions and resumed a pending Double or Nothing decision. Existing duel checks covered manual play and reload, opening rolls, Flurry and two independent Rive surfaces.
- Ten ordinary comparison hashes matched before and after. The four level-5 seeded controller journeys also matched exactly, including the portable journal, receipts with playback events, final boards, wallets, counters and outcome. Each run compared the original with its own restoration. Police, Hunter and Wanderer ended by Knockout after 9, 13 and 9 commands respectively. Enforcer exhausted after 10. These are event and board comparisons, not frame-by-frame pixel comparisons.
- The initial Police sample sometimes ended on preparation with zero Police points. The finite diagnostic script allows additional windows and asserts positive contributions from all seats. The final measured sample ended at 13 + 11 against 141. The Bootleg test inspects resolved copies rather than the permanent effects array.
- Git whitespace and read-only repository inventory passed. No new binaries proposed. Comprehensive application Playwright and local Worker suites deferred to integration. No hosted verification, allied settlement, cloud upload or production Daily support for team journals.

## Matched local measurements

Node 22.12, same encounter, human Hand and Police controller. The cost-only script places Police immediately after the human on both paths. One warm-up and 20 measured samples per operation, median milliseconds. Each command uses a freshly initialized instance outside the timed interval. Portable save includes JSON encoding, restoration starts from the parsed snapshot after one human action. V8 serialized lengths are retained-data proxies, not measured heap allocations. Event bytes are included in state.

| Operation | Duel | Team |
|---|---:|---:|
| Initialize | 1.013 | 1.335 |
| Command | 1.459 | 1.156 |
| Preview | 0.118 | 0.072 |
| Observation | 0.177 | 0.121 |
| Plan | 5.017 | 3.624 |
| Serialize | 0.149 | 0.090 |
| Restore | 2.414 | 2.678 |
| Portable bytes | 2,888 | 4,570 |
| State bytes | 77,763 | 97,948 |
| Event bytes | 57,225 | 68,189 |

The extra opening and loadout increased state by about 26%. Treat small timing differences cautiously. Warm-up order and omitted terminal checks favor the second path. Longer team journals also re-plan each recorded autonomous move during validation. Profile that replay cost before integrating extended battles.

Across 549 samples including pilots, peak private process tree memory was 1,430 MiB. Minimum available RAM was 8,589 MiB during Vitest, just 397 MiB above the guard, with monitored Vitest tree peak 768 MiB. Minimum commit headroom was 45,117 MiB. Peak distinct high TCP ports 300, peak TIME_WAIT 175. No stop threshold crossed. Existing Vite PID 8396 on port 4000, start 1797773580, went from 2,612 to 2,781 MiB private and 1,588 to 1,597 handles with a single listener at both samples. These endpoints do not establish sustained growth. Temporary watch-free port 5174 closed. The original server was left alone.

## Reproduce from the repository root in PowerShell

Use fresh monitor labels when preserving prior logs. Compare the ordinary and duel output logs with their counterparts captured before editing. Generated bundles and monitor logs stay under ignored artifacts.

```powershell
$m='docs/audits/memory-performance/monitor.py'
$p='docs/npc-battles/phase-5b7c5a'
$a='artifacts/phase-5b7c5a'
New-Item -ItemType Directory -Force $a | Out-Null
python $m teamunit node node_modules/vitest/vitest.mjs run --maxWorkers=1 src/game/battle src/game/runBattle src/game/encounterRoutes src/game/participants src/game/npc src/game/combatProfiles src/game/equipmentGrowth src/game/goals src/game/chapters src/game/chapterContinuation src/game/charge src/game/flame src/game/handFamilyFlames src/game/score src/game/scoring src/game/persistence src/game/runRepository src/cloud/cloudSync src/dev/battle server/daily src/game/teamBattle src/game/teaching src/game/relationships
python $m teambuild cmd.exe /d /c npm run build
python $m teamwebfinal node node_modules/@playwright/test/cli.js test tests/team.spec.ts tests/battleLab.spec.ts tests/battlePreview.spec.ts --grep "team inspector|alternates ordinary|lands the two|Flurry crosses|both Rive surfaces" --workers 1 --trace off --output "$a/browser"
foreach ($source in @("docs/npc-battles/phase-5b2/compare.ts","$p/duels.ts","$p/measure.ts")) {
  $name=[IO.Path]::GetFileNameWithoutExtension($source)
  python $m "team-pack-$name" node_modules/@esbuild/win32-x64/esbuild.exe $source --bundle --platform=node --outfile="$a/$name.cjs"
  python $m "team-run-$name" node "$a/$name.cjs"
}
python $m teamsize python scripts/repo-size.py
git diff --check
```
