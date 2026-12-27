# Viewport reliability and numerical presentation

## Evidence by observation

The local Chrome probe restored individual decisions, then resized the same page through 390×844, 320×568, 844×390, 390×530 and back to 390×844. Document widths matched. This checks layout recovery with warmed assets, not every transition in a live phone session.

|P7 report|Observed or inferred boundary|Next discriminating check|
|---|---|---|
|N001 stacked, oversized Dice|R1 revision 21 opening. No surviving capture of that first paint. A shared initial origin is plausible if opening placement stalls. It does not explain a later single wrong rank.|Record slot rect, throw endpoint, canvas backing size, transform and VM readiness before first paint, after fonts and at rest. Delay each separately.|
|N027 overlapping Training|A520 at 320 confirms crowded current and next MULT in TrainingScorecard. Long formatted values compete with price and Hand label.|Keep current value and exact cost. Show next value in inspection or on selection when both cannot fit. Compare long levels and free quotes.|
|N035 Impossible|Low contrast from dimmed row (opacity .42) and restricted overflow in scorecard copy reduce readability even when text exists.|Retain a legible reason independently of disabled styling. Test contrast after ancestor opacity and visible bounding box at larger font sizes.|
|N036 Camp Back/Continue|A1003 and A520 footer lower edges approximately 835, 559, 377, 521 and 835 CSS px across the sweep. No disappearance reproduced.|Repeat across a real Shop transition with feedback keyboard and address bar. Check presence, clipping and hit test separately.|
|N042 Results Continue|A2231 bottom about 834 portrait and 380 landscape. Healthy restore does not test the prior transfer completion.|Trace result gate, safe inset and footer rect from score transfer through focus return.|
|N043 tray and PLAY below screen|A2261 is the next decision, not proof of the previous Round's condition. Landscape independently reproduces below-fold controls in ordinary and allied play.|Test compact scrollers at entry, after long scoring, orientation change, and menu close.|
|N045 additional Items|Current overflow conceals identity behind a count. A nominal 390 px width alone does not establish room for five buttons.|Four 44 px targets cost at least 176 px, five 220 before gaps. Measure remaining width after wallet, menu, Hearts and insets. Fit whole slots dynamically, retain a labeled overflow target, test 320 with largest counters.|

### Reproduced scroll trap risk

At 844×390 the ordinary PLAY bottom was 671.6 px. A wheel input at (400,290) left it near 672. Window scrollY was zero. The active gameplay container had client height 390 and scroll height 682. A second wheel at (210,37) moved PLAY to 379.6. See styles.css around 2464, short landscape overflow and minimum play height. In A1814 the allied PLAY bottom was 656 with duel-field 85 high for 365 of content. Scrolling over the card did not bring PLAY into view. Moving that container directly brought the bottom to 376. These are below-fold and scroll-discovery failures. Programmatic reachability does not establish touch accessibility. Nor do these tests prove a permanently missing button.

### Physical plan for 7C

Use real Safari and Android Chrome at narrow and typical widths, both orientations and multiple device pixel ratios. Compare CSS rects in visualViewport coordinates including offsets and bottom safe inset, not just innerHeight. Log one bounded sample before and after resize, ResizeObserver, font readiness, delayed WASM/data binding, visibility and pageshow. RiveDice schedules surface updates. Compare canvas CSS size with backing size divided by DPR and final parent transforms. Distinguish overlap of HTML tile centers from identical internal artwork offsets. Repeat cold and warm seven-Die Forged, five Basic, two- and three-board transitions, late scoring and reload. Expand browser chrome, open feedback, type, dismiss keyboard, return from background mid-throw and after settlement. Exercise touch, focus and zoom. Require distinct settled centers, no stale rank, visible actionable exit or one discoverable scroll path, no covered controls and no lost selection. Keep a single scroll owner per constrained region and reserve footer space before reducing type.

## N039 and N040 · formatting ownership

|Current owner|Use and difference|
|---|---|
|game/copy.ts formatPlayerNumber and formatPercentage|Bounded grouped values, negative zero normalization, percentage scaling. TrainingScorecard levels, quotes, Camp costs, bounded descriptions and counts.|
|formatExactScore, formatScore, formatScoreProgress, formatScoreEquation|BigInt or parsed exact digits, grouped ordinary Goals and scores, factors and totals. RunMapTransition.formatMapTarget wraps this.|
|formatExactDecimal|Decimal half-up to three places before grouping. ScoreResolution, PIPS or fractional factor where selected. Item and Flame copy also composes local signs, percent and multiplier labels.|
|formatOpponentStat|English compact Intl at 10,000 with three significant digits. Can disagree with the nearby dynamic battle value.|
|dev/battleClimax.compact|More than nine digits becomes one leading digit and three following digits with exponent. Truncates. A2334 showed 8.910e9. Ordinary screens can show 10,000,000,000 in full.|
|CurrencyAmount, ChargeMeter, HandList, TrainingScorecard|Currency branches on bigint versus number. Local count pairs, upgrade arrows and MULT labels must fit fixed columns. Avoid treating prices like rounded score projections.|
|ScoreResolution, battleScoring, BattleFinish, settlement|Formula, moving differential, preview and receipt have different widths and local wrappers. Use one visible precision for a value at a given width.|
|RunExplorer, runHistoryV2Export, achievements and DailyStandings|Preserve exact exports, progression thresholds and ranking keys. DailyStandings already imports exact and bounded helpers. Static authored achievement copy must be checked separately from computed totals.|

Proposed display only. Prefer grouped full values when they fit. For constrained score, projection, Goal and differential use three significant digits, K, M, B, T, then scientific from 10^15. Examples 8.91B, 10B, 1.25T and 1.23e15. Use absolute decimal digits, round half up, promote suffix on carry and reapply sign. If promotion would imply a threshold crossed early, show a less-than boundary or the full exact number. Keep exact one-point deficits visible even if both ends round to the same label. Preserve exact Gold, Temper, prices, level, uses and eligibility on decisions. Show × and + distinctly. Allow tap, focus and accessible full-value text on abbreviated displays. Never parse a rendered value, feed rounding into commands or convert a large exact integer to Number. Test 999/1,000, each suffix boundary ±1, 2^53±1, signed differences, zero, tiny positive factors, carry and hundreds of digits. Validate matching full values across receipt, history and standings.
