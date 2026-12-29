# Inferno identity — Phase 7D.4C.1

## Decision for artistic review

I recommend **B, Living lettering**, the **3.50 s Standard** Orange opening, and **C, Core first** over **2 s** after a completed Engulfment. At phone scale the small upward sparks connect the lower word with the fire at the start of the road. The upper lettering keeps its shape and luminance. C's continuous line under the word competes with the top border of Free Play. A has the least movement and makes a good quiet fallback.

The study starts at dev f74ece8. It is isolated behind the Vite development gate at [/identity-lab](http://127.0.0.1:5174/identity-lab). Development Free Play remains at 30. Production and Daily registration stay at 23. No gameplay command, persistence, account, reward, map damage, audio or campaign choreography was added. The existing LandingMark span tree is extracted verbatim for both scales. The two optional Camp ink parameters default to the existing colors.

## Review desk

- [Existing versus B](http://127.0.0.1:5174/identity-lab?view=home&compare=original) · [All three marks](http://127.0.0.1:5174/identity-lab?view=title&compare=logos) · [Six home identities](http://127.0.0.1:5174/identity-lab?view=home&compare=six)
- [Standard first departure](http://127.0.0.1:5174/identity-lab?view=opening&clean=1) · [Quick A](http://127.0.0.1:5174/identity-lab?view=opening&timing=Quick&logo=A) · [Atmospheric C](http://127.0.0.1:5174/identity-lab?view=opening&timing=Atmospheric&logo=C)
- [Synchronized Camp](http://127.0.0.1:5174/identity-lab?view=camp&compare=six&intensity=3&pause=1&ms=3500) · [Full cycle](http://127.0.0.1:5174/identity-lab?view=camp&animation=cycle&clean=1) · [Red core to Blue](http://127.0.0.1:5174/identity-lab?view=camp&animation=transform&color=red&model=C)
- [Occupied hearth](http://127.0.0.1:5174/identity-lab?view=travel&bands=000000&compare=six&ms=0&pause=1) · [Burning Kingdom](http://127.0.0.1:5174/identity-lab?view=map&compare=six) · [Castle only](http://127.0.0.1:5174/identity-lab?view=castle&bands=000003&color=white) · [Conquest](http://127.0.0.1:5174/identity-lab?view=conquest&animation=cycle)
- [Restored Free Play alongside Daily](http://127.0.0.1:5174/identity-lab?view=home&slot=daily%2Bfree&engulfments=11) · [Unresolved conflict](http://127.0.0.1:5174/identity-lab?view=home&slot=conflict&engulfments=11) · [Gaze comparison](http://127.0.0.1:5174/identity-lab?view=inferno&compare=six)

Use color=count for the ownership examples. Explicit hues are art overrides. Seed lantern-8, Chapter 8, Clockwork, six travel bands 333333, castle 3, moon 3 and four watchers define the default study. Digits select bands in route order. Enter or blur commits a text field. The sequence cycles every 12 s with a 740 ms dwell and a compressed 1260 ms change per color. Compare at fixed geometry with pause=1 and ms in timeline milliseconds. R restarts and Space toggles playback away from controls. Clean view hides the desk. Escape returns from clean view. Fullscreen uses the browser API. Only Free Play launches a preview. Daily, Scenario and settlement destinations are inert. The visible record is a composition fixture, never a player's session.

## Palette specification

Each cell is sRGB hex. The first five entries follow the existing Camp's particle age and heat indexing from deepest to lightest. Spark covers the bright ember accents. Body and middle supply atmospheric bloom and the lower word's glow. The ink columns apply to decorative light only.

|Count mod 6|Identity|Shadow / base / mid / bright / core|Spark / smoke|Near / far / reflection|Letter|
|---|---|---|---|---|---|
|0|Orange|EA3513 FF6311 FF9815 FFCF38 FFF19E|FFD761 ADA4A1|FF7C18 AE3600 FFC074|FF5722|
|1|Red|8F0827 E11632 FF3443 FF7370 FFD5AE|FF9788 AD868C|FF3034 900420 FF7065|FF3947|
|2|Blue|182792 2353EF 248FFF 46DCFF D7FCFF|91EAFF 859BB4|288AFF 1B2E96 73BFFF|459FFF|
|3|Green|075444 009865 10D975 7EFF96 E3FFD8|ABFFB2 89A599|18DF88 005543 74E5AA|39E88C|
|4|White|575E70 929AAC C0CADA E5F1FF FFFFFF|F5FAFF A1A7B0|C4D6EB 515B71 D5DDEB|E4EFFF|
|5|Purple|43138A 7321CF 9F53FF C690FF F7DBFF|D9AFFF A695B1|9942FF 491080 C296FF|B678FF|

Orange deliberately retains the renderer defaults, including the severe hearth ramp B91232 F62917 FF6118 FFB122 FFE467 and the original map stops. Ordinary, low, moderate and severe Camp fire have 118, 139, 173 and 216 flame particles, six smoke particles and 7, 10, 14 and 21 sparks. Peak pool usage is 243 of 260. F2 framing uses 115% ambient light with the balanced foreground, original moon phases and undamaged scenery. Hues do not change the simulation, fire radius, occupied site, route, severity, or propagation. The canvas keeps the bounded particle pool, with the palette passed to the same paint loop. CSS selectors apply only within inspector frames and match the existing authored SVG fire inks, including ground light, material highlights and smoke. This adapter is sensitive to future literal changes. For integration, put the same named variables with Orange fallbacks at the authored primitives.

- **Orange** is the reference. Keep the familiar yellow center with a much darker rim at high intensity.
- **Red** exchanges the yellow body for scarlet and a pale warm highlight. Keep danger text out of the glow.
- **Blue** uses a deep royal perimeter to separate it from cyan Draconian architecture. The distinction is weakest around the crown.
- **Green** holds its mint core against the darker Hexer eyes. Preserve green badge ink and achievement state.
- **White** uses cool gray shadows. The black trim on the pennant is essential when the core is white. Avoid increasing bloom.
- **Purple** has a lavender center over violet, especially important against the Vassalized skyline. On the return to Orange retain a cool rim until the core has warmed.

## Opening and Engulfment

The enlarged and ambient versions share LandingMark. A varies internal luminance, B adds eleven staggered CSS squares, and C adds a lit lower edge, a moving highlight and seven one-shot sparks. The opening uses up to fourteen drifting points. Quick, Standard and Atmospheric set the first map reveal at 2500, 3500 and 4800 timeline ms. Home fades over the first 16%, ivory rises at 18–38%, ignition at 43–57%, and the full mark fades at 79–99%. Give the map 440 ms to emerge. The dashed route runs from +650 to +1680 ms. Standard ends at 5180 ms. Quick works for repeat starts but leaves less anticipation. Atmospheric holds an already legible title for longer than needed.

A single visible-only animation clock advances finite timelines around 30 Hz, with a 100 ms step cap. Accelerated uses 2.4 times the playback rate. Skip and Instant land at route progress 1 without dispatching a command. Reduced motion removes drifting particles, freezes background movement and steps directly to the route endpoint after the hold. No eyes, Chapter number, lore or Continue precede Round 1. The inspector uses a deterministic Chapter 1 Kingdom and departure, default seed clock-22. Returning to the landing screen or starting a campaign is outside the fixture.

A blends corresponding roles in approximately linear light, preserving brightness between complementary colors. The midpoints can read as a third identity. B contracts the Camp fire to 11% and briefly expands to 120%. It recalls a discovery, a strong accent for a rare event but abrupt on repeated viewing. C changes hot particles first, followed by the body, reflection, smoke and distant light. The blue center inside Red and amber center inside Purple make the change legible without adding another burst. For reduced motion use A at fixed size. Place C over the existing successful Engulfment reveal after the authoritative result is known, before the result settles. No new acknowledgment, replay on restore, or transition for a rejected Deal.

## Future ownership and integration

### Color across a campaign

- Use the surviving state's **engulfmentLevel**. The engine initializes it at zero and normalizes missing historical values. The evaluation in game/engulfment.ts records before and after counts. The committed effect in game/effects.ts writes infernoLevelAfter. Never advance on evaluation alone, a refusal, acquiring a Flame, investment or a Bonfire. Do not invert the multiplier, count archived events from abandoned timelines, or infer identity from map destruction. Recompute on restore, rewind or replacement. The inspector uses exact integer remainder even for very large decimal fixture inputs.
- App.tsx already derives resumableRun from normalGame.hasStoredRun and isResumableRun. Read it only after the active owner, normal slot and cloud choice are settled. A verified guest save, signed-in continuation or restored cloud winner can supply the level. Daily and Scenario screens should leave the independent Free Play hint alone. In offline mode require the existing resolved owner. Clear the hint immediately on sign-out or account change. For unknown ownership, terminal, absent, protected, conflicting or unreadable data, use Orange. If loading is brief, withhold just the colored word until the normal state resolves. Never animate a fabricated level change.
- Reuse the already hydrated state and existing restoration work. No new network request, replay, independent browser cache or migration is needed. If the landing screen later stops hydrating the state, include an optional normal-slot hint with the existing committed run summary, scoped to account, run, revision and surviving branch. Invalidate with the summary. Never use it for scoring. A new run resets to Orange at confirmation, even from a Purple home.
- Use current color for all active Inferno fire, including persistent fires. Map Model B owns locations and heat. Leave spent logs, residual charcoal, Quest markers, treasury tint, Kingdom ink and the flag alone. For historical screenshots or replay at a past command, use that command's surviving count. No per-location palette ledger is needed.
- Keep the discovery's original crimson eyes. Reuse the palette on the hearth, attributed fire, fire particles around investment and the successful Engulfment effect. Keep the meter's power thresholds, ChapterInferno recognition, offer tier, Deal consequences, evaluation multiplier, selection cards, individual Flame art, rarity, resource and warning colors semantic. The gaze and Hexer studies composite existing eyes above the Camp. They do not simulate a Deal, a battle or a new visit.

### Opening integration

Keep the Orange opener for a genuinely new normal campaign only. Continuing a run should restore its exact screen. Preserve existing Daily and Scenario entry and authored rules until separately approved. Bind the handoff to the existing first departure, finish once, and let the existing decision boundary own activation. Omit premature Chapter 1 labels and the first CHAPTER 1 COMPLETE line in the later integration, then reveal CHAPTER 2 without introductory flavor text. Preserve the first Inferno encounter at Camp after conquest. Neither visual change requires a rules revision if commands, scheduling, RNG and restoration stay untouched. No campaign changes are enabled here.


## Measurements

Chrome, 390 × 844, watch-free development modules, single worker. Each route got a 350 ms first window then a separate warm sample. The default B sample ran for 10 seconds and the changing Camp for 12.5 seconds. Cold load includes navigation, module requests, fonts and an intentional 105 ms settle. It is a local development comparison. The browser can retain earlier documents across navigation. Do not attribute the step up in process heap across routes to any particular logo. The last two measurements use the same document.

|Surface|Load ms|Cold p95 ms|Warm median / p95 / max ms|Heap MiB after GC|DOM / SVG|Listeners|Animation objects|
|---|---:|---:|---|---:|---|---:|---:|
|original|583|16.8|16.7 / 16.8 / 16.8|17.3|239 / 0|354|17|
|home&logo=A|526|16.7|16.7 / 16.8 / 16.8|17.3|239 / 0|354|8|
|home|377|16.7|16.7 / 16.8 / 16.9|35.7|239 / 0|354|19|
|home&logo=C|341|34.0|16.7 / 16.8 / 16.8|35.7|239 / 0|354|15|
|opening|352|16.8|16.7 / 16.8 / 133.5|37.0|291 / 78|345|0|
|camp|386|276.9|16.7 / 16.8 / 16.8|35.9|343 / 135|346|0|
|camp&intensity=3|378|16.8|16.7 / 16.8 / 16.8|35.9|343 / 135|346|0|
|travel&bands=000000|358|16.7|16.7 / 16.8 / 16.8|36.3|285 / 75|344|0|
|map|374|16.8|16.7 / 16.8 / 16.8|36.2|699 / 489|343|124|
|conquest|394|16.8|16.7 / 16.8 / 50.0|37.3|667 / 426|353|101|
|camp&animation=transform|393|16.8|16.7 / 16.8 / 16.8|36.3|343 / 135|347|0|
|camp&animation=cycle|362|16.8|16.7 / 16.8 / 16.8|36.5|343 / 135|347|0|
|home&compare=six|410|16.8|16.7 / 16.8 / 16.8|36.7|404 / 0|409|114|
|before|—|—|16.7 / 16.8 / 16.8|36.2|238 / 0|347|18|
|after|—|—|16.7 / 16.8 / 16.8|37.1|238 / 0|347|18|

The original and B have the same element count and listener count. The persistent mark uses CSS animation, with stepped spark motion and no React frame loop. Keep it at this cadence or sample the sparks more slowly on low-power devices. Avoid animating a full-screen filter. The 114 animation objects in the six-up home inspector are a comparison cost only. getAnimations includes filled effects. Canvas particles are counted by the renderer budget above. Burning map samples had 106 DOM cinders, wisps and road sparks. The controller stops on completion, cancels on unmount and suspends its timeline on visibility change. The Camp keeps its existing visibility observer.

There was a 276.9 ms interval in the first ordinary Camp sample, 133.5 ms during opening, and 50 ms during conquest. A separate three-pass home / opening / map / Camp remount with all six hue changes each pass produced maximum intervals of 16.8, 51.4 and 16.8 ms, 362 listeners each time and post-GC heap of 19.31, 19.44 and 19.61 MiB. Eighteen restarts and skips retained 238 elements and 347 listeners. These bounded measurements show isolated stalls and modest heap variation. They do not establish an overnight memory bound or GPU cost. Confirm cold first paint on a physical low-end phone before campaign activation.

## Verification and reproduction

- Source 3265cd1 and browser coverage 3284c3c. TypeScript, optimized client, server, focused tests and repo-size inventory completed. Compiled client and server assets contain no identity-lab path, custom ink, fixture marker or id-coal animation. Existing Vite native config extension and large bundle warnings remain. No binary additions. The generated directory is ignored.
- 89 unit and integration checks passed. Two ROAD_STUDY opt-ins for simulation and archival replay stayed off. Six Playwright checks passed including the four local capture and metrics jobs. The initial inspector journey timed out locating the wrapped speed selector. An explicit accessible name corrected it. The next pass matched both Restart and help text, corrected with an exact button role. Earlier intermediate type checks caught an incomplete signed-out fixture and unfinished capture imports. Final checks passed.
- Tested 320×568, 360×800, 375×667, 390×844, 412×915, 430×932, 667×375, 844×390, 932×430, 768×1024, 1280×800 and 1920×1080. Checked landing controls, word, opening and Skip, four watchers, result facts, six-way terrain and site parity, frozen / active Chrome lifecycle, rotation, keyboard restart, repeated Skip, scrubbing, 125% text at DPR 2, system reduced motion and Instant. Compared the two Orange canvas outputs pixel-for-pixel at a fixed timestamp, verified the Blue difference, and checked the original renderer defaults separately. This uses the shared renderer as the reference rather than a historical binary. The browser storage snapshot was unchanged through Free Play preview and Skip. No physical-device suspension, live account, comprehensive application or Worker suite was exercised.
- One monitored workload at a time. Peak private workload 1690 MiB, minimum available RAM 10050 MiB, minimum remaining system commit 37765 MiB, maximum commit utilization 53.9%, peak distinct high TCP ports 253. No safeguard interruptions. Final watch-free Vite PID 31116 on loopback 5174, HMR disabled, zero watched roots, 303.08 MiB observed peak, approximately 195 MiB after settling. Verify source timestamps and restart the monitor if changing renderer code.
- The 24-page review begins with the recommendation. The second sheet is the executive comparison. It includes 157 separate screenshots in the archive and 22 silent WebM recordings. The movies include the natural startup lead-in. Standard, Quick and Atmospheric pair B, A and C respectively. The Skip recording presses Skip after about 1.38 seconds. The short landscape and desktop records use 667×375 and 1280×800. Other recordings use 390×844. The ZIP includes the exact frame links, original browser pixels, metrics, sheets, consolidated report and recordings. Open Review.md for the full index. The interactive links require a local server.

For a fresh checkout, first check port 5174 and avoid running a second server. With the port free, use the existing standalone monitor in a separate terminal. The copy below only redirects its output directory. To stop the server create an empty stop file inside that directory. Rename the sentinel before restarting.

```powershell
$dir = 'artifacts/phase-7d4c1'
New-Item -ItemType Directory -Force $dir | Out-Null
Copy-Item docs/playtesting/phase-7d3e3c/serve.mjs $dir
(Get-Content -Raw docs/playtesting/phase-7d3e3c/watch.py).Replace('phase-7d3e3c','phase-7d4c1') | Set-Content -Encoding utf8 "$dir/watch.py"
python -B "$dir/watch.py"
```

Run from the checkout against the same monitored, watch-free review server. Use a fresh monitor label per invocation. The packaging script rejects source files newer than the server or captures older than it. The local server writes its process start epoch in server.json. The generators require the existing Python PyMuPDF installation, FFmpeg and Chrome.

```powershell
$m = 'docs/audits/memory-performance/monitor.py'
python $m identityTypes node node_modules/typescript/bin/tsc --noEmit
python $m identityTests node node_modules/vitest/vitest.mjs run --maxWorkers=1 src/dev/identity/identity.test.ts src/dev/conquest.test src/dev/conquestCampaign.test src/dev/camp/clearing.test src/dev/camp/discovery.test src/dev/camp/opening.test src/components/fireTrail.test src/game/worldMap.test src/game/engulfment.test
python $m identityClient node node_modules/vite/bin/vite.js build
python $m identityServer node scripts/build-server.mjs
$env:IDENTITY_REVIEW = '1'
foreach ($case in 'journey','parity','plates','movies','metrics') {
  python $m "identity$case" node node_modules/@playwright/test/cli.js test phase7d4c1.spec --workers=1 --config docs/playtesting/phase-7d3e3c/external.ts -g $case --trace off
  if ($LASTEXITCODE) { throw $case }
}
Remove-Item Env:IDENTITY_REVIEW
python $m identityPDF python -B docs/inferno/phase-7d4c1/review.py
python $m identitySize python scripts/repo-size.py
```

The remaining decisions are the letter treatment, the length of the Orange hold, the amount of White light near ivory artwork and the exact frame for the core change within a successful evaluation. Stop at artistic review.
