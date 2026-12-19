import json
from pathlib import Path
from statistics import median
rows = json.loads(Path('artifacts/phase-5b4b/study.json').read_text())
def report(group,zone):
    sample=[r for r in rows if r['zone']==zone and (r['group']==group if group else r['group']!='double')]
    def total(key):
        return sum(r[key] for r in sample)
    times=sorted(t for r in sample for t in r['ms'])
    turns=[r['turns'] for r in sample]
    wins=sum(r['win']=='victory' for r in sample)
    first=sum((r['win']=='victory')==(r['first']=='human') for r in sample if r['win'])
    ko=sum(r.get('reason')=='knockout' for r in sample)
    print(group or 'all',zone,len(sample),wins,first,total('turns'),median(turns),max(turns),*[total(k) for k in ['actions','hands','rolls','dice','spent','items']],ko,total('stands'),total('recovered'),total('counter'),total('opening'),total('missing'),total('limit'),round(median(times),2),round(times[int(.95*len(times))],2),round(max(times),2))
print('group zone n human first turns median max commands hands rolls targets spent items KO stands survived counter opening missing limit p50ms p95ms maxms')
for z in [0,75,100,125]:
    report(None,z)
    for name in sorted(set(r['group'] for r in rows if r['zone']==z)):
        if z==100 or name in ['equal','double']:report(name,z)

ap = Path('artifacts/phase-5b4b/ap.json')
if ap.exists():
    rows=json.loads(ap.read_text())
    for group in ['equal','double']:
        report(group,100)
        for starter in ['human','opponent']:
            sample=[r for r in rows if r['group']==group and r['first']==starter]
            print(group,starter,len(sample),sum(r['win']=='defeat' for r in sample),'opponent wins')
