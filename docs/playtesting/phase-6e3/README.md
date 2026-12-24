# Phase 6E.3 · Visual review

**Ready for Phase 6F.** Three reproducible presentation problems were corrected. No gameplay, save, balance, map or narrative changes. Baseline b83ee9a on dev. The review follows the [original notes](../phase-6a/notes.md) and the [6B](../phase-6b/README.md), [6C](../phase-6c/README.md), [6D](../phase-6d/README.md) and [6E.2](../phase-6e2/README.md) reports.

## Local review package

[PDF with bookmarks](../../../artifacts/phase-6e3/Roll-Call-6E3.pdf) · [ZIP](../../../artifacts/phase-6e3/Roll-Call-6E3.zip) · [PNG sheets](../../../artifacts/phase-6e3/sheets/) · [recordings](../../../artifacts/phase-6e3/recordings/) · [frame index](sheets.txt)

57 pages, 57 native-resolution sheets, 124 distinct source PNGs. The ZIP includes both sheets and originals. Labels sit outside the captures. Start with **A1, D1, D6, F5, J1–4**. Use actual size for desktop sheets. All binaries are local only.

| Sheets | What to look at | Assessment |
|---|---|---|
| A1–3 | Five Basic Dice in an ordinary Round, Guardian and allied battle. Developed seven-Die build with Charge, team stress case, inspection of each participant | The wallet and lower actions stay recognizable. The rim tracks the visible board well. The compact team strip and AP cost use space that would otherwise show more Hands. A1 compares equipment class across different rolls. A2 compares density, not identical inventories. |
| B1–5 | Both menus, reroll selection, Magic, Hand, Basic, Forged, Fragile Cargo, Bootleg, Hollow, Items and targeting | Familiar actions are in the right places. Battle tips belong in this menu. Separate cost choices are useful. Multiple colored effect names and links compete on a complex Die, especially when a permanent risk follows them. |
| C1–4 | Shop, Storage, Training, empty Forge, Fusion versus combined effects, Merchant, details, replacement and surrender | Whistle tells me the number and which Hands before purchase. Details supplies the actual six names. Hot Iron includes the win condition. Rewinder needs prior knowledge of limited uses. The normal header makes the 38G wallet versus a disabled 45G offer understandable. The red surrender review deserves its space. |
| D1–6 | Caravan, Collector, Hunter, Cartel, Wanderer, Mint, Archive, Vault, Pendulum and Dungeon, Camp inspection, voluntary and teaching allies | **These read as one interface.** At 390 × 844 the same wallet, Lives, Items, menu, title baseline and amber action frame three different choices. In D1 the action begins around y=517 for the Quest, 410 for the Mint and 390 for the Trial, relative to each screenshot. The content explains the movement. Shipment art earns the extra space. The 2-Heart exception fits at 320 but looks much like the ordinary 1-Heart sentence. |
| E1–6 | Anonymous line to reveal to Pair, King and intervention, shipment, receipt, exceptions, failure, Police and Enforcer | The short opening leaves the decision to the next screen. The receipt remains visible during the Item choice. E4 justifies extra reading for whole-Die loss. E5 branches from the real delivery into deliberate refusal. Its character reaction depends on the preceding warning to explain the loss. Police choices are more demanding than the single-line Enforcer reveal. |
| F1–5 | Discovery, unrecognized return, recognition, evaluation, Deal, powers, selection, Momentum at two stages, Bonfire and investment | Discovery keeps the speaker mysterious. Short trigger then Bonfire benefit works better than stacked parentheticals. Charge limits are still the densest part of inspection. F5 holds Third Rail, 95G wallet, 45G spend, 50G balance and ×1.1125 preview constant. The card is consistent, though its vertical position changes with Camp navigation. |
| G1–5 | Clear, Mint earnings, Chapter payout, extra roll, visible slot 3 for physical ID 8, Horatio exhaustion, comparison, Knockout, loss, team results and breakdown | The split between already earned and newly awarded is important. The exhaustion line explains the cut to results. A one-point margin and actual Hearts lost communicate more than the headline alone. Team totals are easy to find, per-player activity takes expansion. Preview fixtures use Play Again, campaign clips show the actual continuation. |
| H1–4 | Welcome, Goal and Battle Tips, How to Play, keyboard focus, definitions, Hands, disabled Item, synthetic profile achievements and Flame card | Underlining distinguishes definitions from colored emphasis. No underline crossed surrounding text in the inspected examples. The narrow popover covers some context, but closes back to the trigger. Short disabled explanations help more than dimming alone. |
| I1–6 | Small phones, tablet, desktop, larger text | Portrait favors a reachable action row. Desktop leaves generous side space, keeping related controls together. Enlarged text trades visible rows for readability. |
| J1–4 | Direct before and after evidence | See confirmed defects below. |
| K1–9 | Historical Mint, controls, Merchant, handover, selection, investment, offer, Treasury and Trial information | Source epochs are on each frame. K3 shows an earlier 6C visit, not the original pre-6C Merchant. K7 compares lab and campaign. K9 includes inline terminology in context. No matched historical close-up of the same glossary trigger was established. C4 and F4 explicitly reuse 6E.2 material. Different builds, offers and scroll positions limit pixel comparisons. |

## Confirmed defects and corrections

* **J1 · Fresh Instant entry.** Seed `review`, Free Play, Chapter splash, Continue, Welcome. Five live targets could show one large central pile until resize. A canvas buffer update could replace the Rive framing while the CSS geometry cache still matched. In `src/RiveDice.tsx` the tray now checks the active layout and observes buffer width and height resets. It uses the existing frame scheduler and disconnects on cleanup. `tests/newPlayerExperience.spec.ts` checks five targets and actual ink in each before and after dismissing Welcome. The capture also checks a one-pixel resize.
* **J2 · Storage.** At 390px, Fragile Cargo and Bootleg levels ended abruptly at the cell edge. Scoped wrapping in `src/styles.css` keeps the effect and level inside the cell. Four labels checked for overflow. See C1 for the scrolled view.
* **J3–4 · Short landscape.** At 844 × 390 the dense ordinary screen had a zero-height main area and a hidden 474px stack. Short landscape now reserves a usable scorecard and scrolls the ordinary shell. Its content measures 734px. After scrolling, PLAY spans y=328–380. The team field keeps its own scroll with PLAY at y=332–376. Both ends of the ordinary screen are shown. This preserves access at the cost of travel between the header and controls.

## Responsive and input checks

Chrome, one worker. Ordinary dense and team screens at 320 × 568, 375 × 667, 390 × 844, 430 × 932, 768 × 1024, 1280 × 720, 1920 × 1080 and 844 × 390 all had document width equal to viewport width. Seven ordinary canvases and 13 across mounted team boards were recorded. Counts alone cannot establish correct painting. The stress build uses seven Chameleon/Furnace Dice, five Flames, 123456789 Gold, 12345678 Temper, Score 10^47 and Goal 10^55. At 320 only a few scorecard rows fit. Card lists, Help, Storage and expanded results intentionally scroll internally. No evidence that every internal region should expand the document.

Mouse navigation, keyboard menu and Enter/Escape, explicit focus return after Escape and Close, emulated touch and reduced motion were exercised. A 320px tap on Manual Reroll inside a Flame offer opened the definition with no selected offer afterward. A rapid double click left the Caravan offer waiting for a decision. Double-clicking map Continue left the Treasury waiting for Begin Round, including after an inline definition. I6 uses 125% root text. A 1.5× Chromium page-scale probe approximates pinch zoom, not OS text scaling or desktop browser reflow.

**Physical validation outstanding** — iOS Safari and Android Chrome with browser bars and safe areas, rotation during Rive startup, touch scroll from the card into landscape actions, pinch and OS large text, desktop browser zoom, VoiceOver/TalkBack reading order and dismissal, low brightness contrast and slower GPU transitions. No claim of accessibility certification.

## Ranked proposals for review only

1. D6 — emphasize the exceptional two-Heart cost beside Begin Battle.
2. I1–2 — test a subtle cue that more Hands are below the visible rows.
3. J4 — compare the corrected scroll with a more compact short-landscape dock on hardware.
4. C1 — make the Storage scroll boundary above the fixed Roster easier to discover.
5. B5/E4 — lead with the permanent loss warning on long Forged inspections.
6. H4 — check whether small inline terms need larger touch padding without changing line breaks.
7. F4–5 — distinguish a Flame's own Charge limit from the combined limit more economically.
8. C3 — test a concrete example for Rewinder in Details while keeping the short shelf copy.
9. E6 — check red dialogue contrast on dim screens before changing the palette.
10. G5 — test a clearer cue to expand individual team statistics.

Keep the shared header, one visible board, deliberate Begin actions, readable receipts and quiet Inferno discovery. No subjective redesign applied.

## Recordings and reproduction

Six uninterrupted Standard-speed browser clips under `artifacts/phase-6e3/recordings/`. Each starts from a prepared entry point. No edits or stitched transitions.

| WebM | Entry and scope |
|---|---|
| 01-opening | student-6 Chapter boundary fixture, Wanderer reveal through acceptance |
| 02-treasury | Recorded action 21, Archive travel, reading pause, deliberate Begin Round |
| 03-allied | Clockwork Camp with Wanderer, King, intervention, details and opening rolls |
| 04-delivery | Recorded action 260, finishing Play against Magnus through Caravan reward and Camp |
| 05-investment | Recorded action 119, discovery to Box Set and 5G investment |
| 06-exhaustion | Recorded action 106, Horatio through exhaustion, results and conquest |

Original seed `roll-1ulvv9w-1gxjgop`. Recorded branches use the private ignored Phase 6A archive through tests/playtestReplay.ts. Seed alone cannot reconstruct purchases. Additional fixtures use /team-lab?match=Dense&instant, /quest-lab, /inferno-lab?scene=first, /contraband?scene=police and /battle-preview on the local guest review server. These are rendered scenarios, not claims about encounter frequency. The profile uses local test data.

From the root with the existing guest Vite server on 127.0.0.1:5174, use a fresh output directory for each probe. The adapter copies selected specs into ignored storage, fixes capture dimensions, adds frames and omits reloads in continuous clips. The permanent fresh-entry test keeps its own viewport. Example PowerShell commands follow.

```powershell
$d='docs/playtesting/phase-6e3'
$a='artifacts/phase-6e3'
$m='docs/audits/memory-performance/monitor.py'
python $d/prepare.py
python $m reviewEntry node node_modules/@playwright/test/cli.js test -c $d/review.config.ts --output $a/check-entry -g "Instant entry paints|tips geometry|rapid skip|card glossary"
$env:FILM='1'
python $m reviewClip node node_modules/@playwright/test/cli.js test -c $d/review.config.ts --output $a/check-film capture -g "Archive arrival"
Remove-Item Env:FILM
$env:PYTHONPATH="$a/lib"
python $m reviewPackage python $d/package.py
```

Packaging uses Pillow 13 and ReportLab 5.2 in the ignored lib directory and Segoe UI. It assembles the retained batches named in package.py and sheets.txt. Historical files, pre-fix captures and the private archive are local prerequisites. A clean clone cannot recreate those originals. Do not replace J's before frames with captures of fixed code.

## Verification and resource results

- TypeScript --noEmit, production Vite build and scripts/build-server.mjs passed. Vite emitted its configuration and chunk-size warnings. Focused Vitest with one worker passed 27/27 across RiveDice, cursedRiveIntegration and diceInteractionRedesign.
- Capture batches used one Chrome worker. Six post-fix density, Camp, scroll and fresh-entry probes passed. The permanent fresh-entry case also passed separately. Three campaign/input checks, Flame touch, refusal reveal and Archive recording passed. Earlier capture retries corrected fixture state, mobile selectors, ordinal 264, animation waits and video configuration. These are targeted journeys, not full suite results. Full application and Worker suites remain deferred.
- Verified PDF page count and ZIP CRC, reviewed assembled sheets, checked Git whitespace and ran scripts/repo-size.py. No duplicate binaries or staged large files. Generated material and private data excluded.
- Sampled private peak 1,578 MiB for a monitored process tree, Chrome subtotal peak 1,088 MiB. Minimum free physical memory 9,989 MiB, peak system commit 39,761 of 81,904 MiB. System high TCP ports peaked at 398. Original Vite sampled around 239–242 MiB. The watch-free server was restarted for source changes, replacement PID 29356 had one listener. No sustained multi-GiB growth or port exhaustion observed in this window. Samples across restarts cannot establish long-session stability.

Changes limited to the tray, stylesheet, fresh-entry regression and this directory's report, capture source, Playwright configuration, adapter, sheet manifest and packager. No Phase 6F work.

## Port 5174 verification addendum

On December 23, 2026 (Eastern time), styles.css changed at 14:22:55 and RiveDice.tsx at 14:25:37. The replacement node.exe running Vite on 127.0.0.1:5174, PID 29356, started at **14:25:43.511 EST** with watch and HMR disabled. Verified the listening socket, process creation time and both live HTTP module responses (bufferObserver and the 260px landscape minimum) before refreshing the remaining earlier examples.

| Independent server measurement | Private MiB | Time EST |
|---|---:|---|
| Initial | 233.34 | 14:36:57.890 |
| Sampled peak | 371.91 | 14:40:52.371 |
| Final | 294.52 | 14:41:36.645 |

782 samples at a nominal 350 ms interval using psutil on the same PID and creation time, independently of the monitored Playwright process trees. These are window measurements, not startup or lifetime figures. The sampler ended with the browser workload. No long-session conclusion. Ignored local server-private.jsonl rows contain sample epoch, PID, creation epoch and private MiB.

Sequential freshFilm (10), freshScenes (11) and freshBoards (21) all passed. All six clips were refreshed. Retained post-restart density, glossary and refusal evidence. The packager checks the server identity in the local sample log, requires its creation after the edited sources and rejects earlier current captures. Only explicitly historical images and J1–J3 before frames are exempt. Rebuilt and checked the PDF and ZIP, then spot-reviewed A1, D1, E2, F3, G2, G3, H2 and J1.
