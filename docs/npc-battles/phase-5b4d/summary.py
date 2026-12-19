import json
from pathlib import Path
from statistics import mean, median
from collections import defaultdict

base = Path("artifacts/phase-5b4d/simulations")
rows = [json.loads(line) for i in range(3) for line in (base / f"run{i}.jsonl").read_text().splitlines()]
grid = [r for r in rows if r["control"] == "grid"]
assert len(rows) == 5160 and len(grid) == 4608
print('runs, diagnostics', len(rows), sum(r['limit'] for r in rows))

def table(rs, *keys):
    groups = defaultdict(list)
    for row in rs:
        groups[tuple(row[k] for k in keys)].append(row)
    print(*keys, 'n wins ko stands recovered openingThreats/starts median/maxTurns avgTurns actions manual L R leftPts rightPts refresh rerolls AP+ AP+/turn unused gold temper vintage market min1')
    for key, sample in sorted(groups.items()):
        def total(k):
            return sum(r[k] for r in sample)
        def avg(k):
            return round(total(k)/len(sample),2)
        turns = [r['turns'] for r in sample]
        print(*key, len(sample), *[total(k) for k in ['win','ko','stands','saved','threat']],sum(r['first']=='human' for r in sample),median(turns), max(turns), *[avg(k) for k in ['turns','actions','manual','left','right','leftScore','rightScore','refresh','rolls','flurry']],round(total('flurry')/total('humanTurns'),3), *[avg(k) for k in ['unused','gold','temper','vintage','market']], total('minimum'))
table(grid,'q','f')
table(grid,'build','q','f')
table(grid,'build','id','level','q','f')
table([r for r in grid if r['build'] in ('rogue','right','left') and r['id'] in ('Hunter','Enforcer')],'build','id','q','f')
table([r for r in grid if r['level']==10 and r['id'] in ('Hunter','Enforcer') and r['build'] in ('left','right','rogue','income') and r['q'] in (0,1,3,5) and r['f']]+[r for r in rows if r['control']=='threshold'],'pct')
table([r for r in rows if r['control'] not in ('threshold','grid') or (r['level']==10 and r['id'] in ('Hunter','Enforcer') and r['build'] in ('rogue','income') and r['q']==3 and r['f'])],'control','build')
table(grid,'first','q','f')
table(grid,'level','q','f')
ms=sorted(t for r in grid for t in r['ms'])
print('planning time',median(ms),ms[int(len(ms)*.95)],max(ms))
print('post claim',sum(r['postClaim'] for r in rows))

if (base / 'run4.jsonl').exists():
    extra = [json.loads(line) for i in [3,4] for line in (base / f"run{i}.jsonl").read_text().splitlines()]
    assert len(extra)==5440
    print('paired diagnostics',sum(r['limit'] for r in extra))
    matched=[r for r in extra if r['control'] in ('paired-low','paired-high')]
    print('zone build id q f n wins threat ko-on-reply starts recovered stands avg AP per normal turn max paid max normal avg Flurry per turn median turns')
    def paired(rs,*keys):
        groups=defaultdict(list)
        for r in rs:
            groups[tuple(r[k] for k in keys)].append(r)
        for labels,v in sorted(groups.items()):
            def total(k):return sum(r[k] for r in v)
            print(*labels,len(v),total('win'),total('threat'),total('openingLoss'),sum(r['first']=='human' for r in v),total('saved'),total('stands'),round(total('normalActions')/max(1,total('normalTurns')),2),max(r['maxPaid'] for r in v),max(r['normalMax'] for r in v),round(total('flurry')/total('humanTurns'),3),median(r['turns'] for r in v))
    ordinary=[r for r in matched if r['pct']==10]
    paired(ordinary,'zone','q','f')
    paired(ordinary,'build','id','q','f')
    paired(ordinary,'zone','build','q','f')
    paired([r for r in matched if r['q']==3 and r['f']],'zone','pct')
    paired([r for r in extra if ('flame' in r['control'] or 'only' in r['control'])],'control','q')
    table(extra,'control','build','id','pct','q','f')
