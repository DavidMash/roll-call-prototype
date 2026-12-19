import json
from pathlib import Path
from statistics import median,mean
rows=[json.loads(line) for line in Path('artifacts/phase-5b4c/battles.jsonl').read_text().splitlines()]
def report(rs):
    def total(k): return sum(int(r[k]) for r in rs)
    def avg(k): return round(total(k)/len(rs),2)
    def lat(data):
        a=sorted(data)
        return [round(x,2) for x in (median(a),a[int(len(a)*.95)],a[-1])] if a else []
    plans=[p for r in rs for p in r['plan']]
    print(len(rs),*[total(k) for k in ['win','starter','ko','allStands','allRecovery','stands','recovery']],median(r['turns'] for r in rs),max(r['turns'] for r in rs),*[avg(k) for k in ['plays','rolls','final','peer']],total('refresh'),total('limit'))
    print('timing',lat([p[0] for p in plans]),'legal/evals/projections/groups/sequences',[(round(mean(p[i] for p in plans),1),max(p[i] for p in plans)) for i in range(1,6)],'resolver',lat([p[6] for p in plans]))
    for i in [4,5]:
        print('with',i,lat([p[0] for p in plans if p[i]]))
    print('turns plays twoAP twice left leftPts damage',*[total(k) for k in ['turnCount','plays','both','twice','left','leftPoints','damage']])
    print('normal/both/scoredTwice/standBoth/spent4/renewed/interruptions',*[total(k) for k in ['normalTurns','normalBoth','normalScoredTwice','standBoth','fourSpent','renew','interruptions']])
    hits=[r for r in rs if r['hit']]
    print('prep3/4/5/formed/early/pressure hits mean survived',median(r['prep'] for r in rs),*[total(k) for k in ['three','four','five','formed','early','pressure']],len(hits),round(mean([r['hit'] for r in hits] or [0])),sum(r['hitSurvived'] for r in hits))
base=[r for r in rows if r['control']=='default']
print('N wins starter KO stands recovered npcStand npcRecovery med max hands rerolls final peer refresh limit')
report(base)
for name in ['Wanderer','Police','Hunter','Enforcer']:
    rs=[r for r in base if r['id']==name]
    print(name)
    report(rs)
    print('wins by level', [sum(r['win'] for r in rs if r['l']==l) for l in [1,3,5,10,15,20,30]])
    print('wins by build', [sum(r['win'] for r in rs if r['build']==b) for b in ['basic','intermediate','forged']])
    print('level 30 max latency',round(max(p[0] for r in rs if r['l']==30 for p in r['plan']),2))
    if name in ['Hunter','Enforcer']:
        for c in dict.fromkeys(r['control'] for r in rows):
            ss=[r for r in rows if r['id']==name and r['l']==10 and r['control']==c]
            if ss: print(c,len(ss),sum(r['win'] for r in ss),round(mean(int(r['final']) for r in ss)),sum(r['limit'] for r in ss))

for zone in [100,500,2500,5000]:
    sample=[r for r in rows if r['control']=='formation' and r['zone']==zone]
    if sample:
        print('zone',zone)
        report(sample)
