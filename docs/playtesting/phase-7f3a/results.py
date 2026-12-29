"""Summarize the six bounded, matched Vitest batches. No player data required."""
from collections import Counter
from fractions import Fraction
from pathlib import Path
from itertools import groupby
from urllib.parse import urlencode
from statistics import mean
from math import ceil
import json, csv

import os
compare=os.environ.get('POWER_COMPARE')
models=['B','Final'] if compare else ['Current','A','B','C']
root=Path('artifacts/phase-7f3b' if compare else 'artifacts/phase-7f3a')
rows=sum([json.loads((root/f'{i}.json').read_text()) for i in range(6)],[])
assert len(rows)==68*len(models)
def dump(name,values):
    with (root/name).open('w',newline='',encoding='utf-8') as f:
        out=csv.DictWriter(f,fieldnames=list(values[0]))
        out.writeheader()
        out.writerows(values)
def pct(xs,p):
    return round(sorted(xs)[max(0,ceil(len(xs)*p)-1)]*100,2) if xs else None
def actor(e):
    return 'away' if e['actor']=='opponent' else 'home'

series=[]
for j,r in enumerate(rows):
    o=r['o']
    match=j//len(models)
    ref=rows[len(models)*match]
    assert all(r[k]==ref[k] for k in ['human','goal','zone','first','ap'])
    if o['chapter']==1: assert r['events']==ref['events']
    z=int(r['zone'])
    res=r['result']
    events=r['events']
    assert res and r['first']==events[0]['actor']
    turns=[list(g) for _,g in groupby(events,key=lambda e:e['turn'])]
    pressure=[]
    before=0
    for e in events:
        if e['actor']=='human':
            pressure.append(before/z)
            before=0
        if e['actor']=='opponent':
            before+=int(e['delta'])
            for h in e['hands']:
                raw=Fraction(h['pre'])*Fraction(r['power'])
                assert int(raw+Fraction(1,2))==int(h['score'])
        if 'expected'in e: assert e['expected']==e['hands'][0]['score']
    pressure.append(before/z)
    # Adjacent human and ally turns can share a single team response.
    stands=Counter()
    for side,g in groupby(events,key=actor):
        block=list(g)
        for _,response in groupby(block,key=lambda e:e['turn'] if side=='away' or not o.get('ally') else 0):
            response=list(response)
            if not response[0]['stand']:continue
            lead=int(response[-1]['lead'])*(1 if side=='home' else -1)
            stands[side]+=1
            stands[side+'Saved']+=lead>-z
    margin=int(res['humanScore'])+int(res.get('allyScore',0))-int(res['opponentScore'])
    assert margin==int(events[-1]['lead'])
    opposing=[e for e in events if e['actor']=='opponent']
    actions=Counter(e['action'] for e in opposing)
    hands=[h['ratio'] for e in opposing for h in e['hands']]
    turnscores=[sum(int(e['delta']) for e in t)/z for t in turns if t[0]['actor']=='opponent']
    series.append(dict(match=match,model=o['model'],role=o['role'],chapter=o['chapter'],kingdom=o['kingdom'],
        build=o['build'],ally=o.get('ally',''),first=r['first'],power=r['power'],zone=z,
        outcome=res['outcome'],reason=res['reason'],turns=res['turn'],margin=margin,marginZones=round(margin/z,3),
        decisions=sum(e['actor']=='human' for e in events), plays=actions['PLAY'],rerolls=actions['MANUAL_REROLL'],
        specials=len(opposing)-actions['PLAY']-actions['MANUAL_REROLL'],usedAP=sum(e['cost']for e in opposing),
        humanStand=stands['home'],humanSaved=stands['homeSaved'],npcStand=stands['away'],npcSaved=stands['awaySaved'],
        missed=sum(int(e.get('best',0))>=int(e['need'])>int(e['delta']) and e['ended'] for e in opposing),
        peakHandPct=pct(hands,1),peakTurnPct=pct(turnscores,1),peakBeforeHumanOrEndPct=pct(pressure,1),
        roster=' / '.join('+'.join(d) or 'Basic I' for d in r['gear']),
        link='http://127.0.0.1:5174/power-lab?play=1&'+urlencode(o)))
    r.update(handPressure=hands,turnPressure=turnscores)
dump('battles.csv',series)
def summarize(key,indices):
    s=[series[i]for i in indices]
    h=[x for i in indices for x in rows[i]['handPressure']]
    t=[x for i in indices for x in rows[i]['turnPressure']]
    return dict(group=key,n=len(s),wins=sum(x['outcome']=='victory' for x in s),
        humanKO=sum(x['outcome']=='victory'and x['reason']=='knockout' for x in s),
        npcKO=sum(x['outcome']=='defeat'and x['reason']=='knockout' for x in s),
        exhaustion=sum(x['reason']=='exhaustion'for x in s),comparison=sum(x['reason']=='comparison'for x in s),
        turns=round(mean(x['turns']for x in s),2),decisions=round(mean(x['decisions']for x in s),2),
        zero=sum(x['decisions']==0 for x in s),openingKO=sum(x['turns']<=2 and x['reason']=='knockout'for x in s),
        **{k:sum(x[k]for x in s) for k in 'humanStand humanSaved npcStand npcSaved missed plays rerolls specials usedAP'.split()},
        hands=len(h),full=sum(x>=1 for x in h),double=sum(x>=2 for x in h),
        handP10=pct(h,.1),handP50=pct(h,.5),handP90=pct(h,.9),turnP50=pct(t,.5),turnP90=pct(t,.9))
groups=[]
for m in models:
    ss=[i for i,x in enumerate(series)if x['model']==m]
    main=[i for i in ss if series[i]['role']=='Guardian' and not series[i]['ally'] and 'first' not in rows[i]['o'] and series[i]['build']!='exceptional']
    for key,ids in [('all',ss),('solo',main),('early',[i for i in main if series[i]['chapter']<=5]),('middle',[i for i in main if 5<series[i]['chapter']<16]),('late',[i for i in main if series[i]['chapter']>=16])]:
        groups.append(summarize(m+' '+key,ids))
    for field,ids in [('role',ss),('chapter',main),('kingdom',main),('build',ss),('ally',ss)]:
        for v in sorted(set(series[i][field]for i in ids)):
            groups.append(summarize(f'{m} {field} {v}',[i for i in ids if series[i][field]==v]))
dump('distribution.csv',groups)
print('Verified',len(series),'battles,',sum(x['plays'] for x in series),'opposing Plays')
