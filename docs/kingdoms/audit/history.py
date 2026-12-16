"""Aggregate private read-only Run History V2 exports. Output contains no account or run identifiers."""
import argparse
import csv
import json
import hashlib
from collections import Counter, defaultdict
from pathlib import Path
from statistics import mean, median

def number(x):
    return int(x["$rollCallBigInt"] if isinstance(x, dict) else x)

def write(path, rows):
    with path.open("w", newline="", encoding="utf-8") as f:
        writer = csv.DictWriter(f, fieldnames=list(rows[0]))
        writer.writeheader()
        writer.writerows(rows)

def summarize(attempts):
    closed = [r for r in attempts if r.get("outcome")]
    first = [r for r in closed if not r["retry"]]
    cleared = [r for r in closed if r["outcome"] == "cleared"]
    visits = {(r["run"], r["round"]) for r in attempts}
    wins = {(r["run"], r["round"]) for r in cleared}
    row = dict(starts=len(attempts), runs=len({r["run"] for r in attempts}),
               players=len({r["player"] for r in attempts}), visits=len(visits), visitsEverCleared=len(wins),
               firstFinished=len(first), firstCleared=sum(r["outcome"]=="cleared" for r in first),
               clears=len(cleared), busts=sum(r["outcome"]=="bust" for r in closed),
               retreats=sum(r.get("retreat",False) for r in closed), open=len(attempts)-len(closed),
               retries=sum(r["retry"] for r in attempts), retriesPerVisit=round(sum(r["retry"] for r in attempts)/len(visits),2),
               oneGenuineHandClears=sum(r["hands"]==1 for r in cleared))
    for key in ["hands","manual","free","rerolls","charges","lifeIn","lifeOut","goalRatio"]:
        values=[r[key] for r in closed]
        row[key+"Avg"]=round(mean(values),3) if values else ""
        row[key+"Median"]=round(median(values),3) if values else ""
    return row

parser=argparse.ArgumentParser(description=__doc__)
parser.add_argument("private_export",type=Path)
parser.add_argument("output",type=Path)
args=parser.parse_args()
index=json.loads((args.private_export/"index.json").read_text(encoding="utf-8-sig"))
rows=[]
budgets=defaultdict(list)
context=Counter()
for n,meta in enumerate(index):
    blob=(args.private_export/f"run-{n}.json").read_bytes()
    assert hashlib.sha256(blob).hexdigest()==meta["archive_hash"], "Archive checksum mismatch"
    doc=json.loads(blob)
    assert doc["runId"]==meta["run_id"] and doc["session"]["coverage"]["complete"]
    revision=doc["session"]["state"].get("rulesRevision",1)
    payouts={}
    for chunk in doc["chunks"]:
        for event in chunk["events"]:
            trx=event.get("transaction",{})
            if trx.get("type")=="round_payout":
                sources=trx["sources"]
                fixed={k:sources.get(k,0) for k in ["roundBase","unusedRerolls","interest","bossReward"]}
                payouts.setdefault(event["round"],dict(**fixed,total=sum(fixed.values())))
    for chapter in sorted({(i-1)//6+1 for i in payouts}):
        six=[payouts.get((chapter-1)*6+i) for i in range(1,7)]
        if all(six):
            band="1-2" if chapter<=2 else "3-5" if chapter<=5 else "6+"
            budgets[band].append({k:sum(x[k] for x in six) for k in
                ["roundBase","unusedRerolls","interest","bossReward","total"]})
    ordinary=[]
    attempts={}
    seen=set()
    for chunk in doc["chunks"]:
        for e in chunk["events"]:
            event=(e["timelineId"],e["seq"])
            if event in seen: continue
            seen.add(event)
            key=(e["timelineId"],e["round"],e["attempt"])
            kind=e["kind"]
            if kind=="round_attempt_started":
                if not e.get("boss"): continue
                assert key not in attempts
                attempts[key]=dict(run=n,player=meta["user_id"],round=e["round"],boss=e["boss"],
                    mode=doc["slot"],chapter=e["chapter"],revision=revision,retry=int(e["retry"]),
                    lifeIn=e["lives"],hands=0,manual=0,free=0,rerolls=0,charges=0,
                    metrics=Counter(), manualUsed=set())
                rows.append(attempts[key])
            r=attempts.get(key)
            if not r and kind=="hand_scored" and e["playSource"]=="manual":
                ordinary.append(e["hand"])
            if not r or r.get("outcome"):continue
            m=r["metrics"]
            if kind=="boss_state_changed" and e.get("state")=="restricted" and r["boss"]=="neglected" and not r.get("sampled"):
                r["sampled"]=True
                sample=ordinary[-30:]
                context["previous_ordinary_plays"]+=len(sample)
                context["in_restricted_set"]+=sum(h in e.get("hands",[]) for h in sample)
            if kind=="round_attempt_finished":
                r.update(retreat=(chunk["action"] or {}).get("type")=="RETREAT" or e["outcome"]=="retreat",outcome=e["outcome"],lifeOut=e["livesAfter"],goalRatio=number(e["score"])/number(e["target"]))
            elif kind=="hand_scored":
                r["hands"]+=1
                r["manual" if e["playSource"]=="manual" else "free"]+=1
                if e["playSource"]=="manual":
                    if e["hand"] in r["manualUsed"]:m["manual_hand_reused"]+=1
                    r["manualUsed"].add(e["hand"])
                factor=e["score"]["bossFactor"]
                if factor<1:m["reduced_score"]+=1
                for effect in e["sideEffects"]:
                    if effect["type"]!="boss_state":continue
                    label=effect.get("state") or effect["change"]
                    if r["boss"]=="capitalReturn":label="gold_lost" if effect.get("amount") else "empty_wallet"
                    m[label]+=1
                    if label=="caught":
                        m["hands_until_catch"]+=r["hands"]
                        m["rerolls_until_catch"]+=r["rerolls"]
                if r["boss"]=="caller":
                    if any(z.get("change")=="CALLER_CHANGED" and z.get("hand") and z.get("amount") is None for z in e["sideEffects"]):m["answered"]+=1
                    scores=e.get("roundScore",{})
                    if scores and number(scores["after"])<number(scores["afterAward"]):m["score_decreased_after_award"]+=1
                if r["boss"]=="infected":
                    marked=[d for d in e["scoringDice"] if d.get("bossMutation") and d.get("effects")]
                    if marked:m["scored_marked_effect_die"]+=len(marked)
            elif kind=="roll_batch":
                if e["reason"]=="juggler" and r.get("extra"):
                    selection=r.pop("extra")
                    for result in e["results"]:
                        if result["dieId"] in selection:
                            m["extra_roll_"+e["context"]]+=1
                            if result["beforeFace"]!=result["afterFace"]:m["extra_rank_changed_"+e["context"]]+=1
                if e["reason"]=="manual":
                    r["rerolls"]+=1
                    r["charges"]+=(e.get("spend") or {}).get("normalCharges",0)
                if e["reason"]=="magician_return":m["return_roll"]+=1
            elif kind=="boss_state_changed" and e["change"] not in ("started","cleared"):
                m["event_"+(e.get("state") or e["change"])]+=1
                if r["boss"]=="juggler" and e.get("state")=="triggered":
                    r["extra"]=e.get("dieIds",[])
            elif kind=="item_lifecycle" and e["itemType"]=="silencer":m["silencer_"+e["transition"]]+=1
groups=defaultdict(list)
for r in rows:
    for dim,value in [("all","all"),("mode",r["mode"]),("revision",r["revision"]),
        ("stage","1-2" if r["chapter"]<=2 else "3-5" if r["chapter"]<=5 else "6+"),
        ("attempt","retry" if r["retry"] else "initial"),
        ("mode_stage_revision_attempt","/".join(map(str,[r["mode"],r["chapter"],r["revision"],"retry" if r["retry"] else "initial"])))]:
        for b in [r["boss"],"ALL"]:groups[b,dim,str(value)].append(r)
write(args.output/"history.csv",[dict(boss=b,dimension=d,value=v,**summarize(rr)) for (b,d,v),rr in sorted(groups.items())])
metrics=[]
for key in ["return_roll","caught","event_restored","reduced_score","manual_hand_reused","scored_marked_effect_die"]:
    for r in rows:
        if r.get("outcome")=="cleared" and r["metrics"].get(key):
            r["metrics"]["cleared_with_"+key]=1
for b in sorted({r["boss"] for r in rows}):
    rr=[r for r in rows if r["boss"]==b]
    for metric in sorted(set().union(*(r["metrics"] for r in rr))):
        metrics.append(dict(boss=b,metric=metric,total=sum(r["metrics"][metric] for r in rr),attemptsWith=sum(metric in r["metrics"] for r in rr),starts=len(rr)))
write(args.output/"effect-signals.csv",metrics)

write(args.output/"economy.csv",[dict(band=band,completedChapters=len(records),**{k:round(mean(r[k] for r in records),2) for k in records[0]}) for band,records in sorted(budgets.items())])
print("Historical Neglected comparison",dict(context))

# Leave-one-account-out sensitivity without publishing a player-level trail.
largest=Counter(r["player"] for r in rows).most_common(1)[0][0]
sensitivity=[]
for boss in ["ALL",*sorted({r["boss"] for r in rows})]:
    pool=[r for r in rows if boss=="ALL" or r["boss"]==boss]
    kept=[r for r in pool if r["player"]!=largest]
    if kept:
        summary=summarize(kept)
        sensitivity.append(dict(boss=boss,starts=summary["starts"],players=summary["players"],
            clears=summary["clears"],busts=summary["busts"],open=summary["open"]))
write(args.output/"sensitivity.csv",sensitivity)
