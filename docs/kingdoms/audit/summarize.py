"""Summarize matched arms. Always compare the same build, round, seed and policy."""
import csv
from collections import defaultdict
from pathlib import Path
from statistics import mean, median

root=Path(__file__).resolve().parent
pairs=defaultdict(dict)
for r in csv.DictReader((root/"matched.csv").open()):
    key=(r["boss"],r["build"],r["seed"],r["policy"])
    assert r["arm"] not in pairs[key]
    pairs[key][r["arm"]]=r
assert all(len(arms)==4 for arms in pairs.values())
rows=[]
for dim in ["boss","build","policy"]:
    groups=defaultdict(list)
    for key,arms in pairs.items():
        groups[arms["complete"][dim]].append(arms)
    for value,group in groups.items():
        summaries=dict(dimension=dim,value=value,blocks=len(group))
        for arm in ["ordinary","goal","mechanic","complete"]:
            sample=[g[arm] for g in group]
            summaries[arm+"Clears"]=sum(r["outcome"]=="roundSummary" for r in sample)
        complete=[g["complete"] for g in group]
        summaries.update(completeCensored=sum(r["outcome"] in ("policy-stop","action-cap") for r in complete),
            changedFirstHand=sum(g["ordinary"]["firstHand"]!=g["complete"]["firstHand"] for g in group),
            extraActionsMean=round(mean(int(g["complete"]["actions"])-int(g["ordinary"]["actions"]) for g in group),2),
            manualMedian=median(int(r["manual"]) for r in complete),
            oneManualOrFewerClears=sum(r["outcome"]=="roundSummary" and int(r["manual"])<=1 for r in complete))
        rows.append(summaries)
with (root/"matched-summary.csv").open("w",newline="") as f:
    writer=csv.DictWriter(f,fieldnames=list(rows[0]))
    writer.writeheader()
    writer.writerows(rows)
