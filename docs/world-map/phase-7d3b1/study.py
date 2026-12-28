"""Summarize the opt-in matched study without archiving raw diagnostic rows."""
import json
from pathlib import Path
from statistics import mean

rows = json.loads(Path('artifacts/phase-7d3b1/study.json').read_text())
assert len(rows) == 294 * 3 * 13
def report(label, cohort):
    # Each series element is [affected, castle, merged, infernal, lit sites, burning landmarks].
    approach = [row['series'][5] for row in cohort]
    coverage = [round(mean(r['series'][i][0]/r['eligible'] for r in cohort)*100, 1) for i in range(7)]
    print(label, len(cohort), round(mean(r['eligible'] for r in cohort),2), coverage,
          round(mean(a[0] for a in approach),2), round(mean(a[5] for a in approach),2),
          *[sum(a[i]>0 for a in approach) for i in (1,2,3)],
          sum(r['series'][6][1]>0 for r in cohort))
print('group n fuel coverage_by_leg_and_final affected burning castle merged infernal final_castle')
for m in 'ABC':
    for p in sorted({r['pattern'] for r in rows}):
        report(m+p,[r for r in rows if r['model']==m and r['pattern']==p])
for dim in ['edge','k']:
    for k in sorted({r[dim] for r in rows}):
        report(k,[r for r in rows if r['model']=='B' and r['pattern']=='333330' and r[dim]==k])
