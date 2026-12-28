"""Condense the opt-in Vitest observations. Run from checkout root."""
from pathlib import Path
from collections import Counter
import statistics as st
import json
base=Path("artifacts/phase-7d3e3a")
read=lambda name:json.loads((base/(name+'.json')).read_text())
data=read("study")
assert len(data)==476
out=[]
put=out.append
def table(head,rows):
    put('|'+head+'|')
    put('|'+('---|'*(1+head.count('|'))))
    for row in rows:put('|'+ '|'.join(map(str,row))+'|')
    put('')
main=[x for x in data if x['seed'].startswith('ash')]
names=['A','B','C','D','E','Enforcer','Guardian']
def sample(k):
    return [x for x in main if x['model']==k] if k in names else [x for x in data if x['model']=='Greedy' and x['fund']==k]
keys=names+['G'+str(i) for i in range(5)]
def counts(k):
    z=sample(k)
    n=len(z)
    win=sum(x['outcome']=='victory' for x in z)
    t=[x['turns'] for x in z]
    c=Counter(x['reason'] for x in z)
    return [k,n,win,round(100*win/n,1),sum(x['outcome']=='defeat' for x in z),c['knockout'],c['exhaustion'],c['comparison'],c['stalemate'],c['limit'],round(st.mean(t),1),st.median(t),f'{min(t)}–{max(t)}']
put('# Matched results\n\nH and N are human-policy and NPC wins. KO, Ex and Compare are terminal reasons across both sides. Open means 80-command cutoff. Turns include the terminal turn.\n')
table('Model|n|H|H %|N|KO|Ex|Compare|Stale|Open|Mean|Median|Range',map(counts,keys))
def pressure(k):
    z=sample(k)
    best=max(z,key=lambda r:r['peak'])
    return [k,*[sum(x[key][i] for x in z) for key in ['stands','saves'] for i in range(2)],sum(x['counter'] for x in z),sum(x['changes'] for x in z),best['peakHand'],best['peak'],best['seed']]
put('Completed Last Stand turns and successful recoveries by side, reverse-boundary finishes and strict sign changes. Peak is the largest NPC finalized Hand.\n')
table('Model|H LS|N LS|H saves|N saves|Reverse|Changes|Hand|Peak|Seed',map(pressure,keys))
put('## NPC wins per eight builds\n')
table('Model|3|5|8|10|15|20',[[k,*[sum(x['ch']==ch and x['outcome']=='defeat' for x in sample(k)) for ch in [3,5,8,10,15,20]]] for k in names])
put('## Wallet totals\n\nEach G row starts with 512 Gold across 24 runs. Other rows start with 948 across 48. Feed is voluntary Gold, excluding automatic shared Furnace credit. Dry counts scoring commands with a participating Greedy Die but no debit for that Die. Zero counts empty human wallets at finish.\n')
table('Model|Spent by Greedy|Feed|Taken|Returned|Dry|Final Gold|Zero',[[k,*[sum(x[t] for x in sample(k)) for t in ['spent','feed','stolen','returned','dry','wallet']],sum(not x['wallet'] for x in sample(k))] for k in keys])
put('## Synergy evidence\n\nTotal accepted post-opening PIPS at D1 to D7. Then PIPS from hosts carrying each curse in J, B, G, H, P, D order. A host can count in two columns. These are exposures, not additive causal estimates. Break is Brittle amplification above original bonus. Extra counts occurrences after the first on Jealous hosts.\n')
def detail(k):
    z=sample(k)
    a=Counter()
    for x in z:a.update(x['attribution'])
    return [k,' / '.join(str(sum(x['pips'].get(str(i),0) for x in z)) for i in range(max(len(x['gear']['inventory']['instances']) for x in z))), ' / '.join(str(a['host:'+c]) for c in ['jealous','brittle','greedy','hollow','pandora','diminished']),round(a['brittleBonus'],1),a['extraOccurrences']]
table('Model|Physical PIPS|Curse hosts|Break|Extra',map(detail,keys))
put('Card screening adds Chance to test high ranks. D variants below use the regular card. One coal seed per row. Opening Score is shown separately.\n')
table('Focus|Opening|D1 hits|D1 PIPS|Peak Hand Score|Human result',[[x['card'] if x['model']=='Card' else 'D '+x['curse'],x['openings'],x['hits'].get('0',0),x['pips'].get('0',0),x['peak'],x['outcome']] for x in data[1:20]])
put('## Forge matrix\n\nEditorial grades at I. Plus means supportive, minus indicates friction, dot means no direct interaction identified, ? depends on context, F means Fusion. Column order follows the six curse IDs. The JSON includes both equal-level trials, signed sale value, cost, ranks, source constraints and NPC flags.\n')
m=read('matrix')
cs=list(dict.fromkeys(r['curse'] for r in m))
grade=dict(positive='+',negative='−',neutral='.',conditional='?',fusion='F')
table('Partner|'+'|'.join(cs),[[t,*[grade[r['assessment']] for r in m if r['component']==t]] for t in dict.fromkeys(r['component'] for r in m)])
put('## Favor scenarios\n\nCumulative first encounters per 2,000 surviving paths, by independent removal probability.\n')
f=read('favor')['counts']
table('Removal|Ch5|Ch8|Ch10|Ch15|Ch20',[[p,*[f.get(str(p)+'@'+str(i),0) for i in [5,8,10,15,20]]] for p in [0,0.25,0.5,1]])
Path(__file__).with_name('results.md').write_text('\n'.join(out).strip()+'\n',encoding='utf8')
