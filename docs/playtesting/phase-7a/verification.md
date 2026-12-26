# Scope, evidence and reproduction

## Collection

Read-only investigation on dev at cf95f32. Compared the deployed release history at 5ea1aab, Phase 6 reports and the interrupted local extracts. The rollout at 2026-12-24 03:11:53 UTC replaced revision 21 with 23 for new ordinary games. R1 preceded it. R2 retained the issued revision 21 Daily before the 07:00 UTC boundary. R3–7 use revision 23. No individual browser bundle hash was logged with feedback. The optimized local reproduction is equivalent source, not proof of the original client's cache.

The last of 20 historical Phase 6A submissions was 1797987901570 ms UTC. Matched the original collection on archive, body, screen and time. The later same-seed start is distinct. Rechecked through December 26 at 21:02 UTC. Queried the account and immutable run association directly, including archived summaries, active slots and Daily attempts. No dependence on the UI's history window or a single page. Compared full counts, IDs and object hashes. The feedback table requires a run. There is no separate inbox of unattached submissions in this schema. Local unsent drafts are outside that guarantee. The older Scenario predates the window.

138 stored notes reconcile to 67 earlier, 20 baseline and 51 subsequent. Of the earlier notes, 28 are the designer's. **Supplementary evidence** · 39 older entries from three other testers discussed early difficulty, Magnetic and Jealous eligibility, Inferno display, Item value and possible rollback. None were post-cutoff. These are historical prompts only. No other tester's words or identifying data are exported.

## Reproduction contract

Private inputs stay in ignored artifacts/phase-7a. runs.json is the original chronological owner summary export with archive hashes, notes.json the owner submissions, r30.json through r36.json the exact archived objects in that order. Do not pretty-print hashed inputs. These files are intentionally absent from the shareable package. Scripts have no production credentials. Run from the repository root with unique monitor labels and installed project dependencies. Use the same Node runtime for serialized checkpoints.

~~~powershell
$m='docs/audits/memory-performance/monitor.py'
$d='docs/playtesting/phase-7a'
$a='artifacts/phase-7a'
python $m auditBuild node_modules/@esbuild/win32-x64/esbuild.exe $d/replay.ts --bundle --platform=node --format=esm --outfile=$a/replay.mjs
python $m auditRun node $a/replay.mjs
python $m branchBuild node_modules/@esbuild/win32-x64/esbuild.exe $d/branch.ts --bundle --platform=node --format=esm --outfile=$a/branch.mjs
python $m branchRun node $a/branch.mjs
python $m auditTables python -X utf8 $d/report.py
python $m auditReview python -X utf8 $d/review.py
python $m auditBrowser node $d/inspect.cjs 520 1003 1814 2231 2261 2342 408 988 2692 2334
python $m auditPackage python -X utf8 $d/package.py
~~~

Browser inspection requires the corresponding optimized dist, Chrome and Playwright. It intercepts requests offline in disposable guest contexts. Inspect expected frames and console output, including missing targets. Packaging uses Python Markdown (local lib under the artifact folder or installed) and PyMuPDF. The complete Markdown includes detailed tables. The PDF selects readable summaries, original observations, evidence and decisions. JSON preserves integer scores. Use a lossless parser for future larger values.

## Validation boundary

All seven SHA-256 matches. Reconstructed 3,054 commands and 7,715 events including initial chunks. Asserted accepted action and event equality using portable integers and recorded battle steps. Six final states agree entirely. R5 agrees except debugTrace under the compaction model in Technical. This is conditional reproduction. No inference of exact client restart timing. Active snapshots and archives do not extend R6 beyond A11. Scores are engine results, percentages rounded for reading. The 117 closed Round attempts comprise 100 Goal attempts and 17 Kings. Six additional competitive encounters are not additional Round wins. An open attempt is neither a Bust nor a clear.

Monitored sequential replay peaked around 408 MiB in exploratory runs and 380 MiB on the final pass. Offline browser inspection peaked around 1,415 MiB, focused follow-up around 908 MiB. The monitored ceiling remained 4 GiB with 8 GiB physical and 16 GiB commit headroom minima, 80% commit and 8,192 high-port safeguards. No sustained server was needed. These are analysis workloads, not player device measurements. No comprehensive application or Worker suite, new balance simulation, deployment or production writes. Revisit integration coverage with an implementation.

Treat the quoted text as direct observation, the journeys as reconstruction, the screenshots as local reproductions, totals as calculations, alternative branches as simulations and response proposals as design judgments. No command proves what someone noticed. No absence of telemetry proves a healthy session.
