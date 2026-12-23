"""Read monitored study logs from the checkout root. No player data is exported."""
import json
from pathlib import Path
from statistics import mean


def read(prefix):
    for batch in ('opening','early','middle','allies','late'):
        path = Path('artifacts/memory-performance', prefix + batch + '.log')
        for line in path.read_text(encoding='utf8').splitlines():
            if line.startswith('G2 '):
                yield json.loads(line[3:])


def key(r):
    return tuple(r[k] for k in ('id','ch','build','index','seed','zone'))


old = {(key(r), r['model']): r for r in read('g3final')}
mixed = list(read('g4'))
assert len(mixed) == len(set(map(key,mixed))) == 208
base = [old[key(r),'A'] for r in mixed]
for r in mixed:
    model = 'A' if r['ch']==1 else 'C' if r['id'] in ('militant','hypnotized','corrupted') else 'D'
    match = old[key(r),model]
    for k in r.keys() - {'model','study','spec'}:
        assert r[k]==match[k], (key(r), k)
    if r['build']=='archive':
        for x in (old[key(r),'A'],r):
            print(x['ch'],x['model'],x['human'],x['king'],x['turns'],x['reason'])


def report(label,rows):
    def total(k):
        return sum(r[k] for r in rows)
    def wins(side,ko=False):
        return sum(r['outcome']==side and (not ko or r['reason']=='knockout') for r in rows)
    use = [sum(a=='opponent' and h==r['spec']['hand'] for a,h,_ in r['hands']) if r['ch']>=2 else 0 for r in rows]
    assert all(n in (0,1) for n in use) and not total('counters')
    assert wins('victory') + wins('defeat') == len(rows)
    assert all(r['reason'] in ('comparison','knockout','exhaustion') for r in rows)
    print('',label,len(rows),wins('victory'),wins('defeat'),wins('victory',True),wins('defeat',True),
          total('hs'),total('hr'),total('ks'),total('kr'),
          sum(bool(r['hr'] if r['outcome']=='victory' else r['kr']) for r in rows),
          sum(r['changes']>0 for r in rows),round(mean(r['turns'] for r in rows),2),
          sum(r['turns']<=2 for r in rows),sum(use),'',sep='|')


for field in (None,'ch','id'):
    for v in sorted(set(r.get(field) for r in mixed)):
        for tag,data in (('A',base),('M',mixed)):
            report(f'{v or "All"} {tag}',[r for r in data if r.get(field)==v])
