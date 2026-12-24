"""Aggregate monitored logs. Run from the checkout with UTF-8 output."""
import json
from pathlib import Path
from collections import Counter
from statistics import mean, median
from math import ceil

def read(name):
    text = Path('artifacts/memory-performance/g3'+('final' if name in batches else '')+name+'.log').read_text(encoding='utf8')
    assert 'Test Files  1 passed' in text, name
    rows = [json.loads(line[3:]) for line in text.splitlines() if line.startswith('G2 {')]
    for r in rows:
        r['zone']=int(r['zone'])
        assert r['zone']==(int(r['goal'])*33+99)//100
        assert int(r['delta'])==int(r['human'])+int(r['ally'])-int(r['king'])
        for x in r['stats']:
            for i in (3,4,5,7): x[i]=int(x[i])
    return rows

def key(r):
    return tuple(r[k] for k in ('id','ch','build','index','seed','zone'))

def group(rs,k):
    for v in sorted({r[k] for r in rs}):
        yield v,[r for r in rs if r[k]==v]

def table(title,heads):
    print('\n## '+title+'\n\n|'+heads+'|')
    print('|---'*(heads.count('|')+1)+'|')

def row(*a):
    print('|'+ '|'.join(map(str,a))+'|')

def dist(values,p):
    return sorted(values)[ceil(p*len(values))-1] if values else 0

def frac(n,d):
    return f'{n} ({100*n/d:.1f}%)' if d else '–'

def avg(x):
    return round(mean(x),2) if x else '–'

def counts(rs):
    for m,g in group(rs,'model'):
        n=len(g)
        num=lambda f:sum(bool(f(r)) for r in g)
        pair=lambda a,b:f'{a}/{b}'
        turns=[r['turns'] for r in g]
        won=num(lambda r:r['outcome']=='victory')
        lost=num(lambda r:r['outcome']=='defeat')
        ko=[num(lambda r:r['reason']=='knockout' and r['outcome']==o) for o in ('victory','defeat')]
        comeback=num(lambda r:r['hr'] and r['outcome']=='victory' or r['kr'] and r['outcome']=='defeat')
        total=lambda k:sum(r[k] for r in g)
        opp=[(r,x) for r in g for x in r['stats'] if x[0]=='opponent']
        sig=[x[3] for r,x in opp if x[2]==r['spec']['hand']]
        score=sum(int(r['king']) for r in g)
        yield [m,n,frac(won,n),frac(lost,n),pair(*ko),pair(total('hs'),total('ks')),pair(total('hr'),total('kr')),
            total('counters'),comeback,num(lambda r:r['changes']),f'{avg(turns)}/{median(turns)}/{dist(turns,.9)}',
            num(lambda r:r['turns']<=2),pair(num(lambda r:r['reason']=='open'),num(lambda r:r['reason']=='stalemate')),
            sum(x[6] for r,x in opp),len(sig),avg(sig),max(sig,default=0),frac(sum(sig),score)]

batches=['opening','early','middle','allies','late']
main=sum((read(k) for k in batches),[])
base=[r for r in main if r['model']=='A']
assert len(set(map(key,base)))==len(base)
for m,rs in group(main,'model'):
    assert list(map(key,rs))==list(map(key,base))
print("""# Matched results

Same seeded offers, one unchanged human policy across A–D. H includes the home team. K means King. Stands and saves count team response windows. Counters count consecutive response windows. Comebacks count winners who recovered. Swings count fights crossing zero, ignoring ties. Turns count individual participants. Open/stale separates unresolved observations and engine stalemates. Opportunities count decision points with a legal signature Play, including repeated looks. Share divides signature points by total King score, including tribute. See [method and limitations](guardian-pressure.md).""")
heads='Model|N|H wins|K wins|KO H/K|Stands H/K|Saves H/K|Counters|Comebacks|Swings|Mean/median/p90|≤2|Open/stale|Opps|Uses|Mean sig|Max sig|Share'
for label,rs in [('Main',main),('Chapters 1–5',[r for r in main if r['ch']<=5]),('Chapter 1 beginner', [r for r in main if r['ch']==1 and r['build']=='starter']),
                 ('Assisted',read('allies')),('Two archived boards',[r for r in main if r['build']=='archive']),
                 ('Sensitivity · greedy',[r for r in main if r['ch']==1 and r['index']<10 and r['build']!='archive']),
                 ('Sensitivity · alternate',read('casual')),('Sensitivity · King initiative',read('first'))]:
    table(label,heads)
    for a in counts(rs):row(*a)
for k in ('ch','id'):
    table('By '+('Chapter' if k=='ch' else 'Kingdom'),'Group|'+heads)
    for v,g in group(main,k):
        for a in counts(g):row(v,*a)

table('Baseline attacks','Group|Actor|Hands|Mean|Median|Max|p90|p95|>25%|>50%|>100%|Mean best per fight|Median best as %|Mean opening turn|Max turn|Max lead|Ever led|Led by ≥½ zone')
for label,g in [('All',base),*group(base,'ch'),*group(base,'id')]:
    for actor in ['human','opponent']:
        hands=[]; best=[]; ratios=[]; first=[]; peaks=[]; leads=[]
        for r in g:
            points=[int(v) for a,h,v in r['hands'] if a==actor]
            hands.extend((v,r['zone']) for v in points)
            best.append(max(points,default=0))
            ratios.append(100*best[-1]/r['zone'])
            turns=Counter()
            for a,t,h,v,*rest in r['stats']:
                if a==actor:turns[t]+=v
            first.append(turns[min(turns)] if turns else 0)
            peaks.append(max(turns.values(),default=0))
            leads.append(max([0]+[x[4]*(1 if actor=='human' else -1) for x in r['stats']]))
        vals=[v for v,z in hands]
        row(label,actor,len(vals),avg(vals),median(vals),max(vals),dist(vals,.9),dist(vals,.95),
            *(frac(sum(v*100>z*p for v,z in hands),len(vals)) for p in (25,50,100)),
            avg(best),round(median(ratios),2),avg(first),max(peaks),max(leads),sum(v>0 for v in leads),
            sum(v*2>=r['zone'] for v,r in zip(leads,g)))
table('Baseline scoring mix, Chapters 1–5','Actor|Hand|Plays|Finalized points|Share')
for actor in ['human','opponent']:
    scores=Counter(); uses=Counter()
    for r in base:
        if r['ch']>5:continue
        for a,h,v in r['hands']:
            if a==actor:
                scores[h]+=int(v);uses[h]+=1
    for h,v in scores.most_common():row(actor,h,uses[h],v,frac(v,sum(scores.values())))
table('Controller decisions','Model|King|Signature levels by Chapter 1–5|Offered|Played|Skipped highest signature|Lower Play than best|Rerolls|Passed available boundary')
for m,g in group(main,'model'):
    for id,rs in group(g,'id'):
        looks=[(r,x) for r in rs for x in r['stats'] if x[0]=='opponent']
        levels=['/'.join(map(str,sorted({r['spec']['level'] for r in rs if r['ch']==ch and r['spec']['available']}))) or '–' for ch in range(1,6)]
        row(m,id,', '.join(levels),sum(x[6] for r,x in looks),sum(x[2]==r['spec']['hand'] for r,x in looks),
            sum(x[6] and x[7]>=x[5]>0 and x[2]!=r['spec']['hand'] for r,x in looks),
            sum(x[2][0].islower() and x[3]<x[5] for r,x in looks),sum(x[2]=='MANUAL_REROLL' for r,x in looks),
            sum(x[4]>-r['zone'] and x[4]+x[3]-x[5]<=-r['zone'] for r,x in looks))

table('Archive reconstruction','Chapter|Model|Score H/K|Turns|Result|Signature plays')
for r in main:
    if r['build']=='archive':
        row(r['ch'],r['model'],r['human']+'/'+r['king'],r['turns'],r['outcome']+' '+r['reason'],
            sum(x[0]=='opponent' and x[2]==r['spec']['hand'] for x in r['stats']))
table('Opening risk','Model|Fights|First King turn forces Stand|Human KOd by turn three|Stand in both directions|Home ahead before first King turn')
for m,g in group(main,'model'):
    def immediate(r):
        o=next((x[1] for x in r['stats'] if x[0]=='opponent'),None)
        return any(x[0]=='human' and x[1]==o+1 and x[8] for x in r['stats']) if o else False
    row(m,len(g),sum(map(immediate,g)),sum(r['turns']<=3 and r['reason']=='knockout' and r['outcome']=='defeat' for r in g),
        sum(bool(r['hs'] and r['ks']) for r in g),sum(next((x[4]+x[3] for x in r['stats'] if x[0]=='opponent'),0)>0 for r in g))
table('Peak finalized Hand by baseline start','Chapter|Kingdom|Build|Index|Zone|Human peak|King peak|King peak / zone|Largest King lead')
for r in base:
    def top(actor):return max([0]+[int(v) for a,h,v in r['hands'] if a==actor])
    row(r['ch'],r['id'],r['build'],r['index'],r['zone'],top('human'),top('opponent'),
        f"{100*top('opponent')/r['zone']:.3g}%",max([0]+[-x[4] for x in r['stats']]))
