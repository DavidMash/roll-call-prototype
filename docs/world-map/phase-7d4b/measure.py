"""Reduce one sequential Chromium run to phase intervals and settled counters."""
from pathlib import Path
import json
import math

root = Path('artifacts/phase-7d4b')
runs = json.loads((root/'raw/performance.json').read_text(encoding='utf8'))
assert len(runs) == 3
for run in runs:
    frames = run.pop('frames')
    run['intervals'] = {}
    for name, lo, hi in [('reaction',0,1010), ('map',1010,1700), ('resolve',1700,2010),
                         ('flag',2010,3100), ('hold',3100,3960), ('reveal',3960,5350),
                         ('settled',5350,5351)]:
        times = sorted(dt for t,dt in frames if lo <= t < hi)
        if times:
            run['intervals'][name] = [len(times), *[round(times[math.ceil(len(times)*p)-1],1) for p in (.5,.95,1)]]
    assert run['end']['conquest'] == 0
    print(run['id'],run['intervals'],run['exit'])
(root/'performance.json').write_text(json.dumps(runs,indent=2),encoding='utf8')
