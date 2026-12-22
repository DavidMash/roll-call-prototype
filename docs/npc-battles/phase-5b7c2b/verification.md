# Verification and reproduction

Run from the repository root in PowerShell, one command at a time. Use fresh monitor labels to keep earlier observations. Raw output and screenshots stay under ignored artifacts.

```powershell
$p='docs/npc-battles/phase-5b7c2b'
$a='artifacts/phase-5b7c2b'
$mon='docs/audits/memory-performance/monitor.py'
New-Item -ItemType Directory -Force $a | Out-Null
python $mon c2bunit node node_modules/vitest/vitest.mjs run --maxWorkers=1 src/game/npc src/game/combatProfiles src/game/battle src/game/runBattle src/game/participants src/game/encounterRoutes src/game/addressedRandomness src/game/chapters src/game/chapterContinuation src/game/chapterHexer src/game/chapterInferno src/game/quests src/game/hunter src/game/collector src/game/caravan src/game/merchant src/game/persistence src/game/runRepository src/cloud/cloudSync src/dev/battle src/game/equipmentGrowth src/game/handTraining src/game/hands src/game/scoring src/game/scoreMath src/game/temperForge src/game/flame src/game/handFamilyFlames
python $mon c2bextraFinal node node_modules/vitest/vitest.mjs run --maxWorkers=1 src/game/npcProgression
python $mon c2bbrowser node node_modules/@playwright/test/cli.js test tests/equipmentGrowth.spec.ts tests/combatProfiles.spec.ts tests/npcProgression.spec.ts tests/battleFlames.spec.ts tests/battleFinish.spec.ts tests/battleRecovery.spec.ts -g "finite Enforcer|high equipment|Combat profile editor|Hunter succession|mobile growth|run-backed Hunter|forced zero loop|restores pending offer|resume committed formation" --workers 1 --trace off --output "$a/browser"
python $mon c2binspector node node_modules/@playwright/test/cli.js test tests/equipmentGrowth.spec.ts tests/npcProgression.spec.ts --workers 1 --trace off --output "$a/browser"
python $mon c2bproduction cmd.exe /d /c npm run build
python $mon c2bsize python scripts/repo-size.py
git diff --check
```

- 990 tests passed in 47 focused files. After adding a high-level replan comparison, all 13 progression tests passed including 12 overlaps, giving 991 distinct passes across runs. Compare full snapshot before mutating the human world, then opponent ownership and the next plan after mutation. Coverage includes ordinary scoring and Training, deterministic randomness, Chapter transitions, AP, upgrades, Flames and wagers, stalemate, settlement, restoration, local cloud doubles and Daily fixture replay. Training recurrence compared for each Hand through 520, crossing the cache boundary.
- 14 focused browser tests passed. Five inspector cases passed again after label clarification. The selected checks include touch, keyboard, reduced motion, 320/390/430/768/1280 widths, painted Rive Dice, formation and finite pursuit restoration, legitimate renewal, Hunter actions, wager and stalemate. The isolated test server on 5174 closed after testing.
- TypeScript and both production builds passed. Vite still warns about large chunks over 500 kB. Repository inventory and whitespace checks passed. No new tracked binary. Full application Playwright and Worker runs deferred to the integration milestone. No external services or live account tests.
- Over 1,044 monitor samples the highest observed workload tree was 1,667.03 MiB during browser work. Unit peak about 779 MiB, final build 729 MiB, matrix 224 MiB in 69.8 s, exceptional build 207 MiB in 14.8 s. Free memory stayed at least 16,619 MiB and commit headroom 56,297 MiB. Peak high local TCP ports 277 and TIME_WAIT 173. Existing port 4000 Vite private memory moved from 2,281.64 to 2,226.6 MiB with 1,545 to 1,552 handles and one listener at both observations. No guard tripped. These sampled observations cannot exclude shorter spikes.

## Study

The original local 2A sample supplies the paired baseline. If artifacts/phase-5b7c2a/sample.jsonl is missing, first run the following optional reconstruction. The bundler substitutes the previous combat profiles and Hand implementation in memory from Git. The bundle compiled locally. This audit used retained results rather than rerunning all 768 historical trials.

```powershell
New-Item -ItemType Directory -Force artifacts/phase-5b7c2a | Out-Null
python $mon c2bpriorBundle node "$p/baseline.mjs"
python $mon regenerate node "$a/prior.cjs" sample
```

```powershell
python $mon c2bbundleFinal node_modules/@esbuild/win32-x64/esbuild.exe "$p/study.ts" --bundle --platform=node --outfile="$a/study.cjs"
python $mon c2bsmall node "$a/study.cjs" pilot
python $mon c2bmatrixFinal node "$a/study.cjs"
python $mon c2beliteFinal node "$a/study.cjs" elite
python $mon c2bsummary python "$p/summary.py"
Copy-Item "$a/gear.md","$a/results.md" -Destination $p
```

The last command refreshes only the two lightweight tables. Planning timings vary. Read results by battle count N. Hand and Peak cover NPC manual contributions, Turn divides their sum by acting turns including preparation, and Turn/G divides by the reference goal. Wins count NPC wins, KO either side, Open first NPC turn threats and Open KO NPC knockout victories before a second NPC turn. LS records NPC saves over attempts. Cycles count NPC renewals, Exh counts comparison outcomes, Five counts battles with five matching deployed Tanks. Length uses participant turn ordinals. Planning includes observation per command. Events count returned events and Chars measures serialized presentation event characters per NPC Play.

## File inventory

- src/game/combatProfiles.ts and hands.ts implement equipment curves and bounded exact Training reuse.
- src/game/copy.ts and src/components/HandList.tsx handle high-level display.
- Development tools in npcEquipment.ts, NpcProgressionLab.tsx, CombatEditor.tsx, BattleLab.tsx and battleFixtures.ts expose the inspector, overrides and review states.
- src/game/combatProfiles.test.ts, npcProgression.test.ts and equipmentGrowth.test.ts cover authored profiles, ownership, renewal and arithmetic. The old renewable test keeps an explicit legacy three-Hand fixture. tests/npcProgression.spec.ts and tests/equipmentGrowth.spec.ts cover the browser.
- This directory contains README.md, verification.md, gear.md, results.md, study.ts, baseline.mjs and summary.py. Local review media stays in artifacts/phase-5b7c2b.
