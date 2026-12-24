"""Aggregate disposable Guardian study logs with exact integer totals."""
import json, statistics as st, sys
from pathlib import Path

rows = [json.loads(line.split("G1ROW ",1)[1]) for file in sys.argv[1:]
        for line in Path(file).read_text(encoding="utf8").splitlines() if line.startswith("G1ROW ")]
assert rows and len(rows) % 5 == 0
for i in range(0,len(rows),5):
    match = rows[i:i+5]
    assert ''.join(r['model'] for r in match) == "ABCDE"
    assert len({(r['seed'],r['id'],r['ch'],r['build'],r['zone']) for r in match}) == 1
    for r in match:
        assert int(r['human'])+int(r['ally'])-int(r['king'])==int(r['delta'])

def table(title,groups):
    print(f"\n## {title}\n")
    print("|Group|N|Human / King wins|KO / comparison / exhaustion / stalemate / open|Stand / recover / counter|Turns mean / median / max|Median team / King / difference|Median King % Goal|Lead changes|Late turns|Refresh / tail|")
    print("|---"*11+"|")
    for label,subset in groups:
        def count(k,values):
            return '/'.join(str(sum(r[k]==v for r in subset)) for v in values)
        def freq(k):
            return sum(r[k]>0 for r in subset)
        def med(k):
            return st.median(int(r[k]) for r in subset)
        turns=[r['turns'] for r in subset]
        scores=st.median(int(r['human'])+int(r['ally']) for r in subset)
        zone=st.median(100*int(r['king'])/int(r['zone']) for r in subset)
        print('',label,len(subset),count('outcome',['victory','defeat']),
            count('reason',['knockout','comparison','exhaustion','stalemate','open']),
            '/'.join(str(freq(k)) for k in ['stands','recoveries','counters']),
            f'{st.mean(turns):.1f}/{st.median(turns)}/{max(turns)}',
            f"{scores}/{med('king')}/{med('delta')}",f'{zone:.3g}%',
            freq('changes'),f"{100*sum(r['turns']-r['last'] for r in subset)/sum(turns):.1f}%",
            f"{freq('refresh')}/{freq('tail')}",'',sep='|')

print("""# Matched Guardian comparisons

Counts are battles with at least one event. Human includes any ally. Late turns are the pooled share after the last nonzero lead switch (or first lead if never reversed). Tail means play after a side finished. Medians are independent. Percentages are rounded for display. See [study design](guardians.md).
""")
table('All trials',[(m,[r for r in rows if r['model']==m]) for m in 'ABCDE'])
for name,key in [('Chapter','ch'),('Kingdom','id'),('Player policy and build','build')]:
    table(name,[(str(v)+' '+m,[r for r in rows if r[key]==v and r['model']==m])
                for v in sorted({r[key] for r in rows}) for m in 'ABCDE'])
print("\n## Individual matched outcomes\n")
print("Team–King with turns in parentheses. Asterisks mark King wins.\n")
print("|Chapter|Kingdom|Build|Seed|A|B|C|D|E|\n|---|---|---|---|---|---|---|---|---|")
for i in range(0,len(rows),5):
    r=rows[i]
    print('', r['ch'],r['id'],r['build'],r['seed'],*[
        f"{int(x['human'])+int(x['ally'])}–{x['king']} ({x['turns']})"+('∗' if x['outcome']=='defeat' else '')
        for x in rows[i:i+5]],'',sep='|')

quiet = [json.loads(line.split("G1SILENT ",1)[1]) for file in sys.argv[1:]
         for line in Path(file).read_text(encoding="utf8").splitlines() if line.startswith("G1SILENT ")]
print("\n## Trial effect at Chapter 3, Model A\n")
print("Team differential on matched seeds with and without the human restriction. Decisions can diverge.\n")
print("|Kingdom|Seed|Active|Silenced|Change from imposing Trial|\n|---|---|---|---|---|")
for q in quiet:
    on=next(r for r in rows if r['build']=='balanced' and r['model']=='A' and r['seed']==q['seed'])
    print('',q['id'],q['seed'],on['delta'],q['delta'],int(on['delta'])-int(q['delta']),'',sep='|')
