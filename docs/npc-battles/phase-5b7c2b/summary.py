"""Aggregate local study streams. Old stream is optional, see README."""
from pathlib import Path
import json
from collections import Counter
from statistics import mean

a=Path('artifacts/phase-5b7c2b')
def read(file):
    return [json.loads(line) for line in file.read_text().splitlines()]

data=read(a/'sample.jsonl')
assert len(data)==560
def table(header,rows):
    return '\n'.join('| '+' | '.join(map(str,row))+' |' for row in [header,['---']*len(header),*rows])+'\n'

def group(rows):
    s=lambda k:sum(x[k] for x in rows)
    avg=lambda k,d:round(s(k)/max(1,s(d)),2)
    n=len(rows)
    per=avg('manual','turns')
    return [n,avg('manual','plays'),per,max(x['peak'] for x in rows),format(per/int(rows[0]['goal']),'.2e'),
            sum(x['winner']=='defeat' for x in rows),sum(x['reason']=='knockout' for x in rows),s('open'),s('openingKO'),
            f"{s('saved')}/{s('ls')}",s('refresh'),sum(x['reason']=='exhaustion' for x in rows),
            sum(x['reason']=='comparison' for x in rows),s('formed'),round(s('length')/n,1),avg('ms','actions'),
            avg('events','actions'),max(x['maxEvents'] for x in rows),round(s('chars')/max(1,s('plays')))]
header=['N','Hand','Turn','Peak','Turn/G','Wins','KO','Open','Open KO','LS','Cycles','Exh','Compare','Five','Length','ms','Events','Max','Chars']
report='# Matched trials\n\nSee README for denominators and player definitions.\n'
for build in ['balanced','developed']:
    rows=[]
    for p in ['Wanderer','Police','Hunter','Enforcer']:
        for c in [1,5,10,20,30,50,100,250]:
            subset=[x for x in data if x['profile']==p and x['build']==build and x['c']==c]
            for q in sorted(set(x['q'] for x in subset)):
                r=[x for x in subset if x['q']==q]
                rows.append([p,c,q/4,r[0]['l'],*group(r)])
    report+='\n## '+build.title()+' player\n\n'+table(['NPC','C','Rate','L',*header],rows)
if (a/'elite.jsonl').exists():
    elite=read(a/'elite.jsonl')
    assert len(elite)==96
    report+='\n## Five Kingpins · elite player\n\n'+table(['NPC','C',*header],[
        [p,c,*group([x for x in elite if x['profile']==p and x['c']==c])]
        for p in ['Wanderer','Police','Hunter','Enforcer'] for c in [5,10,30,50,100,250]])
    print('Elite',Counter((x['profile'],x['winner']) for x in elite),max(x['length'] for x in elite))
old=Path('artifacts/phase-5b7c2a/sample.jsonl')
if old.exists():
    prior=read(old)
    def key(x):return tuple(x[k] for k in ['profile','c','build','first','seed'])
    current={key(x):x for x in data if x['q']==(3 if x['profile']=='Wanderer' else 4)}
    paired=[(x,current[key(x)]) for x in prior if x['model']=='current' and key(x) in current]
    rows=[]
    for p in ['Wanderer','Police','Hunter','Enforcer']:
        for c in [1,5,10,20,30,50]:
            r=[(x,y) for x,y in paired if x['profile']==p and x['c']==c and x['build']=='balanced']
            before=sum(x['opponent']['manual'] for x,y in r)/sum(x['opponent']['turns'] for x,y in r)
            after=sum(y['manual'] for x,y in r)/sum(y['turns'] for x,y in r)
            rows.append([p,c,len(r),round(before,1),round(after,1),sum(x['opponent']['refresh'] for x,y in r),sum(y['refresh'] for x,y in r)])
    report+='\n## Same balanced seeds\n\n'+table(['NPC','C','N','Old / turn','New / turn','Old cycles','New cycles'],rows)
    tails=[current[key(x)] for x in prior if x['reason']=='limit']
    print('Old tails',len(tails),'unique',len(set(map(key,tails))), Counter(x['reason'] for x in tails),max(x['length'] for x in tails),Counter(x['winner'] for x in tails))
    print('pairs',len(paired))
print('results',Counter(x['reason'] for x in data),max(x['length'] for x in data))
print('longest',max(data,key=lambda x:x['length']))
print('max events',max(x['maxEvents'] for x in data))
print('peak',max(x['peak'] for x in data))
print('npc opening pressure',sum(x['open'] for x in data))
print('max chars',max(x['chars'] for x in data))
(a/'results.md').write_text(report,encoding='utf8',newline='\n')
