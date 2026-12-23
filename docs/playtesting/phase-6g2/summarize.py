"""Run from root after monitored single-worker studies. No gameplay files are read."""
import json, statistics as st, sys
from pathlib import Path
from math import ceil

def load(name):
    f=Path('artifacts/memory-performance/g2'+name+'.log')
    data=[json.loads(l[3:]) for l in f.read_text(encoding='utf8').splitlines() if l.startswith('G2 ')]
    assert "failed" not in f.read_text(encoding="utf8").split("Test Files")[-1]
    assert '2 passed' in f.read_text(encoding='utf8') or '3 passed' in f.read_text(encoding='utf8'), name
    for r in data:
        for k in ('goal','zone','peak','turnPeak','opening','delta','human','king','ally','wager'):
            r[k]=int(r[k])
        assert r['zone']==(r['goal']*r['pct']+99)//100
        assert r['human']+r['ally']-r['king']==r['delta']
    return data

pcts=[100,75,50,33,25]
def section(title,header):
    print('\n## '+title+'\n\n|'+header+'|')
    print('|---'*(header.count('|')+1)+'|')
def row(*args):
    print('|'+ '|'.join(map(str,args))+'|')
def freq(rs,k):
    return sum(bool(r[k]) for r in rs)
def sums(rs,k):
    return sum(r[k] for r in rs)
def med(rs,k):
    return st.median(r[k] for r in rs)
def count(rs,p):
    return sum(bool(p(r)) for r in rs)
def ratio(n,d):
    return f'{n} ({100*n/d:.1f}%)'
def pair(rs,k):
    return '/'.join(str(count(rs,lambda r:r['reason']==k and r['outcome']==o)) for o in ['victory','defeat'])
def group(rs,key):
    for v in sorted({r[key] for r in rs}):
        yield v,[r for r in rs if r[key]==v]
def short(label,rs):
    wins=count(rs,lambda r:r['outcome']=='victory')
    exhausted=[r for r in rs if r['reason']=='exhaustion']
    row(label,len(rs),ratio(wins,len(rs)),pair(rs,'knockout'),pair(rs,'comparison'),pair(rs,'exhaustion'),
        freq(rs,'changes'),sum(r['hs']+r['ks']>0 for r in rs),sums(rs,'hr')+sums(rs,'kr'),
        f"{sums(rs,'turns')/len(rs):.1f}",med(rs,'delta'),med(exhausted,'delta') if exhausted else '–',
        count(rs,lambda r:r['reason'] in ('open','stalemate')))
header='Group|N|Human wins|KO H/K|Compare H/K|Exhaust H/K|Lead swings|Stands|Recoveries|Mean turns|Median lead|At exhaustion|Open or stale'
def report(rs):
    g=[r for r in rs if r['model']=='G']
    sets=[(p,[r for r in g if r['pct']==p]) for p in pcts]
    print('# Matched results\n\nScores include allies. Lead is signed from the human side. Counts of battles except individual Stand and recovery events. Percentages use all starts, including any unresolved. Standard seconds use the rough mean of the two timed 22-action replays per action. See [method](end-zones.md).')
    section('Outcomes','Zone|N|Human|King|KO H/K|Comparison H/K|Exhaustion H/K|Ties|Stale|Open|Refresh|Any solo tail')
    for p,a in sets:
        n=len(a)
        row(p,n,ratio(count(a,lambda r:r['outcome']=='victory'),n),ratio(count(a,lambda r:r['outcome']=='defeat'),n),
            *[pair(a,k) for k in ('knockout','comparison','exhaustion')],count(a,lambda r:r['delta']==0),
            count(a,lambda r:r['reason']=='stalemate'),count(a,lambda r:r['reason']=='open'),freq(a,'refresh'),freq(a,'tail'))
    section('Pressure','Zone|Boundary|Stand battles|Home / away Stands|Home / away recovered|Failed|Counter events|Chain ≥2 battles|Multiple Stands|Comeback H/K|Median recovery surplus')
    for p,a in sets:
        h,k,x,y=[sums(a,i) for i in ['hs','ks','hr','kr']]
        margins=[int(v) for r in a for v in r['recovery']]
        row(p,freq(a,'threat'),ratio(count(a,lambda r:r['hs']+r['ks']),len(a)),f'{h}/{k}',f'{x}/{y}',h+k-x-y,sums(a,'counters'),
          count(a,lambda r:r['chain']>=2),count(a,lambda r:r['hs']+r['ks']>1),
          str(count(a,lambda r:r['hr'] and r['outcome']=='victory'))+'/'+str(count(a,lambda r:r['kr'] and r['outcome']=='defeat')),st.median(margins) if margins else '–')
    section('Pacing','Zone|Mean / median / p90 / max turns|Mean / median commands|≤2 turns|One side never acted|Mean turns after last lead|Standard seconds')
    for p,a in sets:
        t=sorted(r['turns'] for r in a)
        u=sums(a,'actions')/len(a)
        row(p,f'{st.mean(t):.2f}/{st.median(t)}/{t[ceil(.9*len(t))-1]}/{max(t)}',f"{u:.2f}/{med(a,'actions')}",t.count(1)+t.count(2),len(a)-freq(a,'both'),f"{st.mean(r['turns']-r['last'] for r in a):.1f}",round(u*196.63/44))
    section('Scoring','Zone|Median first turn|Max attack / turn|Opening threats|Peak ≥2× / ≥3×|Median team / King|Median lead')
    for p,a in sets:
        row(p,med(a,'opening'),str(max(r['peak'] for r in a))+'/'+str(max(r['turnPeak'] for r in a)),count(a,lambda r:r['opening']>=r['zone']),
        '/'.join(str(count(a,lambda r:r['peak']>=x*r['zone'])) for x in [2,3]),str(st.median(r['human']+r['ally'] for r in a))+'/'+str(med(a,'king')),med(a,'delta'))
    for key in ['ch','id']:
        section('Equipment at 100% by '+key,header)
        for label,z in group([r for r in rs if r['pct']==100],key):
            for model,a in group(z,'model'):short(str(label)+' '+model,a)
        section('Graduated by '+key,header)
        for label,z in group(g,key):
            for p in pcts:short(str(label)+' '+str(p),[r for r in z if r['pct']==p])
    section('All starts by equipment at 100%',header)
    for model,a in group([r for r in rs if r['pct']==100],'model'):short(model,a)
    section('Early Chapters 1–3',header)
    for p,a in sets:short(p,[r for r in a if r['ch']<=3])
    section('Supplemental controlled builds, Chapter 1','Build / zone|N|Wins|Opening threats|Wins by KO|Human Stands / recoveries|Grace battles|Flurry / during Stand|Manual Plays|All In wins / mean retained|Double accepted / blocked')
    for label,z in group([r for r in load('effects') if r['model']=='G'],'build'):
        for p in pcts:
            a=[r for r in z if r['pct']==p]
            row(label+' '+str(p),len(a),count(a,lambda r:r['outcome']=='victory'),count(a,lambda r:r['opening']>=r['zone']),pair(a,'knockout'),f"{sums(a,'hs')}/{sums(a,'hr')}",freq(a,'grace'),f"{sums(a,'flurry')}/{sums(a,'standFlurry')}",sums(a,'plays'),f"{sums(a,'won')}/{sums(a,'wager')/len(a):.1f}",f"{sums(a,'accepted')}/{sums(a,'blocked')}")
    section('Recurring NPC controls',header)
    for label,z in group(load('other'),'id'):
        for p,a in group(z,'pct'):short(label+' '+str(p),a)
if __name__=='__main__':
    rs=sum([load(k) for k in ['opening','early','middle','late','allies']],[])
    for i in range(0,len(rs),7):
        a=rs[i:i+7]
        assert len({(r['id'],r['ch'],r['seed'],r['build'],r['goal']) for r in a})==1
        assert [r['pct'] for r in a]==[100,100]+pcts
    report(rs)
    section('Untrained sensitivity at Chapters 2 and 3',header)
    for p,a in group([r for r in load('thin') if r['model']=='G'],'pct'):short(p,a)
    section('Controlled defenses with high Basic levels','Build / zone|Stands H/K|Recovered H/K|Counter events|Flurry / in Stand|Grace battles|Double accepted / blocked|KO H/K')
    for label,z in group(load('defense'),'build'):
        for p,a in group(z,'pct'):
            row(label+' '+str(p),f"{sums(a,'hs')}/{sums(a,'ks')}",f"{sums(a,'hr')}/{sums(a,'kr')}",sums(a,'counters'),f"{sums(a,'flurry')}/{sums(a,'standFlurry')}",freq(a,'grace'),f"{sums(a,'accepted')}/{sums(a,'blocked')}",pair(a,'knockout'))
    section('Allied starts at 100% and 25%','Build|Chapter|Index|Zone|Home / King|Ally|Turns|Ally turns after human finished|Result')
    for r in load('allies'):
        if r['model']=='G' and r['pct'] in (100,25):
            row(r['build'],r['ch'],r['index'],r['pct'],str(r['human']+r['ally'])+'/'+str(r['king']),r['ally'],r['turns'],r['continued'],r['outcome']+' '+r['reason'])
