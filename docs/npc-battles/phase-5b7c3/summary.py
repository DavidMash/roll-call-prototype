from collections import Counter
from statistics import median
from pathlib import Path
import json,sys
opening="opening" in sys.argv

rows=[json.loads(l) for l in Path('artifacts/phase-5b7c3/'+('opening' if opening else 'pairs')+'.jsonl').read_text().splitlines()]
assert len(rows)==(144 if opening else 552) and not any(r['reason']=='limit' for r in rows)
pairs=list(zip(rows[::2],rows[1::2]))
for h,n in pairs:
    assert h['first']=='human' and n['first']=='opponent'
    assert all(h[k]==n[k] for k in ['chapter','level','profile','rate','build','seed'])
def total(data,key):
    return sum(r[key] for r in data)
def report(name,data):
    for side in ['human','opponent']:
        a=[r for r in data if r['first']==side]
        why=Counter(r['reason'] for r in a)
        wins=sum(r['result']=='victory' for r in a)
        print('|',' | '.join(map(str,[name,side,len(a),wins,round(100*wins/len(a),1),total(a,'threat'),total(a,'stand'),total(a,'saved'),
             median(r['turn'] for r in a),why['knockout'],why['exhaustion'],why['comparison'],median(int(r['diff']) for r in a),
             round(100*total(a,'spent')/total(a,'budget'),1),total(a,'formed'),total(a,'hunt4')])), '|')

print('# Initiative by matchup\n')
print('Each breakdown reuses the same paired sample. Wins and win % are human. Threat counts first turns ending at the opposing threshold or beyond, LS counts actual second-turn Last Stands, and saved counts those recovering. Turns and signed human lead are medians. KO, exhaustion and comparison count both winners. AP is combined spend as a percentage of starting plus earned AP. Five counts completed matching Tank formations. Four counts Hunter four-AP turns.\n')
print('| Group | First | N | Wins | % | Threat | LS | Saved | Turns | KO | Exhaustion | Comparison | Lead | AP % | Five | Four |')
print('|'+ '---|'*16)
report('All',rows)
for key in ['profile','chapter','build']:
    for val in sorted(set(r[key] for r in rows)):
        report(str(val),[r for r in rows if r[key]==val])
for rate in (4,6):
    report('Hunter '+str(rate/4),[r for r in rows if r['profile']=='Hunter' and r['chapter'] in (5,20,50) and r['rate']==rate])
for character in ('Wanderer','Police','Hunter','Enforcer'):
    report(character+(' C1 basic/balanced' if opening else ' C1 balanced/income'),[r for r in rows if r['profile']==character and r['chapter']==1 and r['build'] in ('basic','balanced','income')])
print('\nPaired human results in human-first / NPC-first order\n')
for key,v in sorted(Counter((h['result'],n['result']) for h,n in pairs).items()):
    print('-',*key,v)
print()
if opening:
    h=[r for r in rows if r['profile']=='Hunter' and r['first']=='opponent']
    print('Hunter first-turn AP spent',Counter(r['firstSpend'] for r in h))
    sys.exit()
for c in [None,250]:
    a=[r for r in rows if r['profile']=='Police' and (not c or r['chapter']==c)]
    print('Police',c or 'all', '-',total(a,'hits'),'of',total(a,'plays'),'manual Plays reached 1.9 billion in',sum(bool(r['hits']) for r in a),'of',len(a),'battles.\n')
print('Largest hit',max(r['peak'] for r in rows),'- longest battle',max(r['turn'] for r in rows),'turns.')
