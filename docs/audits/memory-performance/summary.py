"""Run after monitoring. Browser stages are approximate nearest samples."""
import json,pathlib
d=pathlib.Path('artifacts/memory-performance')
for f in sorted(d.glob('*.jsonl')):
    rows=[json.loads(x) for x in f.read_text().splitlines()]
    def total(r,name='',tag=''):
        return round(sum(p[6] for p in r[2] if name in p[2] and tag in p[3]))
    print(f.stem,rows[-1][0],max(map(total,rows)),total(rows[-1]),
          *[max(total(r,n) for r in rows) for n in ['node','chrome','workerd']],
          *[(a[0],max(a),a[-1]) for a in [[x[3][0] for x in rows]]+[[x[3][1].get(k,0) for x in rows] for k in ['TIME_WAIT','CLOSE_WAIT']]],
          min(r[1][0] for r in rows),max(r[1][1] for r in rows))
    if f.stem not in ['dense','prod','prod3']:continue
    start=f.stat().st_mtime-rows[-1][0]
    for line in f.with_suffix('.log').read_text().splitlines():
        if not line.startswith('{"stage"'):continue
        a=json.loads(line)
        r=min(rows,key=lambda x:abs(x[0]+start-a['ts']/1000))
        print(a['stage'],total(r,'chrome'),total(r,'chrome','renderer'),total(r,'chrome','gpu'),
              *[round(a.get(k,0)/1048576,1) for k in ['before','usedSize','totalSize','backingStorageSize']],
              *[a.get(k) for k in ['dice','nodes','jsEventListeners','timers','frames','workers','requests','types']])
