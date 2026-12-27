# Evidence and reproduction

Base dev 85d06de78a25dea17683fd2021fe93e7cfe38cdf. Compare the [Phase 7A investigation](../phase-7a/README.md). R numbers identify anonymized runs, A numbers are action anchors, not proof of which earlier action prompted feedback. R5 reconstruction covered 2,720 chunks with debugTrace the reported differing top-level key. No production actions. Browser probes used local dist (index-qyalTWcR.js), isolated Chrome pages, synthetic anonymous responses and intercepted local assets. No running server needed. The observation shim depends on that bundle's diagnostic shape. Check binding writes before trusting another build. No artwork or application file was changed.

## Repeat locally

From the checkout in PowerShell with existing dependencies, Chrome, PyMuPDF and psutil. Use fresh labels. Only run the private replay and browser sections with the authorized Phase 7A archives and corresponding extracted checkpoints present. Do not distribute those files. The effects and synthetic Daily probes need no archive.

~~~powershell
$m='docs/audits/memory-performance/monitor.py'
$d='docs/playtesting/phase-7b1'
$a='artifacts/phase-7b1'
New-Item -ItemType Directory -Force $a
python $m local71build node_modules/@esbuild/win32-x64/esbuild.exe $d/effects.ts --bundle --platform=node --format=esm --outfile=$a/effects.mjs
python $m local71effects node $a/effects.mjs
python $m local71daily node $d/daily.cjs
python $m local71journal python -X utf8 $d/journal.py
python $m local71checkpoint node $d/checkpoint.cjs
python $m local71ui node $d/probe.cjs 2334 408 2342 2337
python $m local71faces node $d/probe.cjs 2334-seq 2334-seqfast 2334-reduce 2334-resume 2334-seqcut 2334-seqchange
python $m local71controls node $d/probe.cjs 1814-menu 452-act 1814-act 2261-act 2261-seqskip
python $m local71layout node $d/probe.cjs 520-layout 1003-layout 1814-layout 2231-layout 2261-layout
python $m local71pixels python $d/pixels.py
python $m local71red python $d/pixels.py --require-four
~~~

The last assertion intentionally fails until corrected. daily.cjs characterizes the current unsafe branch, so invert its missing-binding expectation when fixing it. checkpoint.cjs adapts the local Phase 7A replay source for A452 and A2337. It depends on that source's literal checkpoint list. Other anchors use the existing Phase 7A output. The first Die selector could target an offscreen opponent. Final captures target the foreground tile with independent full-screen inspection. The initial journal reader needed a null-action guard. Disposable controls and rejected setup actions are not counted as player results.

## Selected local evidence

- [Instant settled board](../../../artifacts/phase-7b1/2334result.png), [same VM after diagnostic edge](../../../artifacts/phase-7b1/2334pulse.png), [fresh four](../../../artifacts/phase-7b1/2337fresh.png), [early Skip](../../../artifacts/phase-7b1/2334-seqcutend.png).
- [Tank menu](../../../artifacts/phase-7b1/1814-menuactions.png), [deployment](../../../artifacts/phase-7b1/1814-menudeployed.png), [Training](../../../artifacts/phase-7b1/520-layout320x568.png), [landscape](../../../artifacts/phase-7b1/2261-layout844x390.png), [after scrolling](../../../artifacts/phase-7b1/2261-layoutedge.png).

## Resource record

Sequential monitor logs under artifacts/memory-performance, prefix b1. No safeguard interruption. Observed investigation samples through the size check had at least 10,384 MiB available RAM, 46,989 MiB commit headroom, at most 42.63% commit and 219 high local ports. These are sampled process-tree private peaks, not game heap measurements.

|Workload|Seconds|Peak MiB|
|---|---:|---:|
|R5 replay|37.9|556|
|Browser mixed batch b1more|49.2|1,392|
|Browser b1second|68.0|1,073|
|Menu probe|7.4|765|
|Daily hook|6.9|700|
|Pixel comparison|2.1|584|
|Effect probe, final execution|1.4|5|
|Repository size and duplicate review|7.2|28|

No comprehensive application or Worker runs, broad simulations, Vite server, live cloud tests or phone lab. The probes closed their browser contexts. The report is an investigation, not a release certification.
