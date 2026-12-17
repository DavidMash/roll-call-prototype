# Phase 4G.2 balance adjustments

[Repository hygiene report](repository-hygiene.md) · [Complete index-removal manifest](untracked-outputs.txt)

## Gameplay balance

New runs and Dailies use revision **16**. The revision selects the Harvest multiplier, Mint award table and Tax Evasion duration. Revision 15 retains all three previous values. The save format, Item identity, active counter, transaction ledger and random streams need no migration.

| Mechanic | Revision 15 | Revision 16 |
|---|---|---|
| Endless Harvest Goal factor | ×1.5 | ×1.25 |
| Royal Mint bonus for faces 1–3 / 4 / 5 / 6 / 7–9 | 0 / 2 / 5 / 10 / 15G | 1 / 3 / 5 / 10 / 15G |
| Tax Evasion, Uncommon, used at Camp | Double Interest for two settlements | Double Interest and its cap for four settlements |

The Harvest preview and opened Round use the same Goal calculation. Hands still return after six other manual Hands. Silencer, rewards and kingdom selection retain their existing paths. The Mint still requires a qualifying manual Left Hand and an available equipped Die. Its reserve clips each award to the remaining headroom up to 25G. A clear pays the existing 15G and 2 Temper base. The Treasury payout ledger continues to guard repeated visits.

### Matched simulations

Run `node docs/stabilization/phase-4g2/compare.mjs` at the repository root. It bundles the existing simulation harnesses locally and writes raw CSVs under `artifacts/phase-4g2/simulations/`. Each revision uses identical builds, seeds, action limits and greedy/adaptive policies. Each table summarizes 64 attempts (eight builds × four seeds × two policies). Phase 4F used these same controlled conditions. An action-limit result is censored and is separate from a Bust.

| Endless Harvest | Revision 15 | Revision 16 |
|---|---:|---:|
| Median manual Hands across attempts | 35 | 27.5 |
| Clears | 46/64 (71.9%) | 48/64 (75.0%) |
| Busts | 13/64 (20.3%) | 13/64 (20.3%) |
| Reached 90-action limit | 5/64 | 3/64 |
| Longest observed, manual Hands | 89 | 89 |
| Longest completed clear, manual Hands | 78 | 87 |

The median shortened while the longest observed attempts persisted. Two more builds/policies clearing within the limit can increase the longest *completed* encounter. These controlled runs do not estimate player population clear rates.

| Royal Mint performance Gold | Revision 15 | Revision 16 |
|---|---:|---:|
| Clears | 34/64 | 34/64 |
| Mean per clear | 4.71G | 6.26G |
| Median per clear | 0G | 2.5G |
| Zero on clear | 18/34 (52.9%) | 15/34 (44.1%) |
| Maximum on clear | 0/34 | 0/34 |
| Mean paid per attempt, counting Bust as zero | 2.50G | 3.33G |

Some clears produce no eligible bonus roll. A qualifying roll with any legal face now earns Gold while the reserve has room. Deterministic tests separately exercise clipping and further rolls at the cap.

### Tax Evasion returns

Interest uses the existing wallet snapshot at settlement. For wallet W and upgraded ordinary cap C, ordinary Interest is `min(floor(W / 5), C)`; active Interest is `min(2 × floor(W / 5), 2 × C)`. Other payout components pass through normally. The four settlements may span Chapters. A zero-Interest clear spends one use. Reopening a receipt, retreating or using Time Machine does not replay the committed transaction. An active copy prevents overlapping activation.

The following comparison fixes the **post-purchase** wallet at each of the four settlements and uses the starting 10G cap. Net amounts subtract the purchase price from the incremental Interest.

| Wallet at each payout | Ordinary / active per Round | Four-Round gain | Net at 30G | Net at 20G specialty |
|---:|---:|---:|---:|---:|
| 0–4G | 0 / 0G | 0G | −30G | −20G |
| 9G | 1 / 2G | 4G | −26G | −16G |
| 25G | 5 / 10G | 20G | −10G | 0G |
| 35G | 7 / 14G | 28G | −2G | +8G |
| 40G | 8 / 16G | 32G | +2G | +12G |
| 50G or more | 10 / 20G | 40G | +10G | +20G |

| Ordinary upgraded cap | Wallet for full rate | Active cap | Four-Round incremental maximum | Net ordinary / specialty |
|---:|---:|---:|---:|---:|
| 10G | 50G | 20G | 40G | +10 / +20G |
| 15G | 75G | 30G | 60G | +30 / +40G |
| 20G | 100G | 40G | 80G | +50 / +60G |
| 25G | 125G | 50G | 100G | +70 / +80G |

For varying balances, break-even requires total incremental Interest of at least 30G or 20G respectively. Keeping the purchase cash can itself earn Interest below the cap. For example, at an initial 80G wallet the regular purchase leaves 50G and can reach the full starting-cap return. Starting with only 30G can leave zero at the first settlement. Resale is still 10G. A held Item can be sold or activated once.

**Future Police integration** should use the active Tax Evasion check. Add 25 percentage points to detection on eligible Rounds. Surrender or defeat ends the effect. Escape or victory preserves its remaining duration. This rule is reserved for future implementation.

### Review and verification

Local captures: [Endless Harvest Goal](../../../artifacts/phase-4g2/screenshots/endless-harvest.png), [Mint face table](../../../artifacts/phase-4g2/screenshots/mint-table.png), [Mint settlement](../../../artifacts/phase-4g2/screenshots/mint-payout.png) and [restored Tax Evasion](../../../artifacts/phase-4g2/screenshots/tax-evasion.png). The unit and browser tests exercise the shared calculation, displayed Goal, Mint table and Tax Evasion inventory state. A portable repository round trip covers committing Interest and duration before restoring to another device, using Time Machine and retreating.

The verification copy was assembled from tracked and non-ignored candidate files. It shared the installed npm dependencies through a junction, built its own client/server output, and started fresh Vite and local Worker services. The original recordings, generated Worker bundle, local D1 state and previous test reports were absent.

| Verification | Phase 4G.1 | Phase 4G.2 |
|---|---:|---:|
| TypeScript and production client/server builds | Passed | Passed |
| Unit and integration | 1,591 passed | 1,599 passed |
| Focused Chapter, persistence, Item, kingdom and Treasury engine checks | — | 121 passed (subset) |
| Local Worker, cloud and Daily | 35 passed | 35 passed |
| Application Playwright | 466 passed | 468 passed, zero failed (21.1 minutes) |

The first broad browser run found two failures. The Camp test asserted revision 15 for a newly created run. It now checks the current revision and waits for the actual Camp unlock before inspecting the linked Tip. The Cargo workbench fixture opened with an automatic exit-unlock write still pending, which could overlap Forge confirmation. That development fixture now starts at an unlocked Camp. Four isolated repetitions of each corrected case passed, preserving their navigation, artwork and inventory assertions. The subsequent full run passed all 468 cases. Both working-tree and staged whitespace checks passed. Vite continues to report the existing chunk-size warning.

Reproduce from the repository root after installing the locked dependencies:

```sh
npm run typecheck
npm run build
npx vitest run --maxWorkers=4
npx vitest run src/game/chapterContinuation.test.ts src/game/itemOfferConversions.test.ts src/game/kingdoms.test.ts src/game/treasuries.test.ts src/game/runRepository.test.ts
npx playwright test
npx playwright test -c playwright.worker.config.ts --timeout 600000
node docs/stabilization/phase-4g2/compare.mjs
python scripts/repo-size.py
git diff --check
git diff --cached --check
```

### Changed-file inventory

- Repository policy and tools: `.gitignore`, `AGENTS.md`, `scripts/repo-size.py` and this report directory.
- Rules and balance: `src/game/{rulesRevision,kingdoms,bosses,treasuries,config,effects,items,glossary}.ts`.
- Presentation and lab: `src/components/{HelpModal,ItemDescription,ItemInventory,TopHud}.tsx`, `src/tips/catalog.ts`, `src/dev/kingdoms/fixtures.ts` and `src/dev/characters/cargoFixtures.ts`.
- Engine tests: `src/game/{kingdoms,treasuries,itemOfferConversions,runRepository}.test.ts`.
- Browser and artifact paths: `tests/{camp,kingdoms,treasuries,itemInventory,cursesPhase4,hexerPhase3,diceEffectsRedesign,flameUxAudit,itemPresentation}.spec.ts`.
- Analysis and evidence: `compare.mjs`, `repository-hygiene.md`, `untracked-outputs.txt` and this README. The manifest lists the 347 previously tracked generated paths. Earlier local stabilization and audit changes remain in the checkout.
