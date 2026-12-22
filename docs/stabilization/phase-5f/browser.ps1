# Run at the repo root. All browser cases use the isolated guest setup with no watcher.
param([int]$Start = 0, [string]$Prefix = 'fApp', [string]$OutputRoot = 'artifacts/phase-5f')
$monitor = 'docs/audits/memory-performance/monitor.py'
$specs = @(Get-ChildItem tests -Filter '*.spec.ts' | Sort-Object Name)
$env:VITE_CONFIG_NATIVE_IGNORE_WARNING = 'true'
for ($i=$Start; $i -lt $specs.Count; $i+=12) {
  $batch = @($specs | Select-Object -Skip $i -First 12 | ForEach-Object { "tests/$($_.Name)" })
  $label = "$Prefix$i"
  python $monitor $label node node_modules/@playwright/test/cli.js test @batch --workers 1 --trace off --output "$OutputRoot/$label"
  $exit = $LASTEXITCODE
  $log = "artifacts/memory-performance/$label.log"
  if ($exit -and (!(Test-Path $log) -or !(Select-String -Path $log -Pattern '^  \d+ failed' -Quiet))) {
    throw "Check monitor and harness before resuming at $i"
  }
  Get-Content $log -Tail 4
  python $monitor "$label-probe" | Select-Object -First 2
}
