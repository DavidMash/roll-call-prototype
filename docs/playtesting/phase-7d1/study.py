"""Print the Markdown table from the opt-in Vitest study."""
import json
from pathlib import Path
from statistics import mean, median
data = json.loads(Path('artifacts/phase-7d1/rewards.json').read_text())
assert len(data) == 504
print('|Treasury|Policy|Mean|Median|Range|Zero|Cap|Plays|Rolls|Bust|Changes|C1|C3+|')
print('|---|---|---:|---:|---|---:|---:|---:|---:|---:|---:|---:|---:|')
for id in dict.fromkeys(x[0] for x in data):
    for p in range(3):
        group = [x for x in data if x[0] == id and x[3] == p]
        rewards = [x[4] for x in group]
        def avg(index, builds=None):
            return round(mean(x[index] for x in group if not builds or x[1] in builds), 2)
        print('', id, 'ABC'[p], avg(4), median(rewards), f'{min(rewards)}–{max(rewards)}',
              rewards.count(0), rewards.count(20 if id=='archive' else 25), avg(5), avg(6),
              sum(x[7] for x in group), avg(8), avg(4,['basic','trained']),
              avg(4,['forged','charge','exceptional']), '', sep='|')
for b in dict.fromkeys(x[1] for x in data):
    rows = [x for x in data if x[1]==b and x[3]==0]
    print(b,len(rows),'clears',sum(1-x[7] for x in rows),'Gold >=10/15',
          *[sum(x[9]>=v and not x[7] for x in rows) for v in (10,15)],
          'Temper >=2/4',*[sum(x[10]>=v and not x[7] for x in rows) for v in (2,4)])

