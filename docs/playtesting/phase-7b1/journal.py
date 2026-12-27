"""Offline comparison only. Never persists a game or emits user identifiers."""
import json,re
from pathlib import Path
from collections import Counter
p=Path('artifacts/phase-7a')
for idx in range(30,37):
    run=json.loads((p/f'r{idx}.json').read_text('utf8'))
    total=estimate=0
    for action,chunk in enumerate(run['chunks']):
        events=chunk['events']
        changes=Counter(json.dumps(e['change'],sort_keys=True) for e in events
                        if e['kind']=='flame_changed' and e['change']['type']!='activated')
        for k,v in changes.items():
            if v>1: print('duplicate',idx-29,action,json.loads(k)['type'],v)
        if (chunk['action'] or {}).get('type')!='BATTLE': continue
        paid=sum(int(re.search(r'paid (\d+)',e['detail'])[1]) for e in events
                 if e.get('dieType')=='jackpot' and 'paid ' in e.get('detail',''))
        hands=[e for e in events if e['kind']=='hand_scored' and e.get('participant',{}).get('participantId') in ('human','ally')]
        if not hands:continue
        h=hands[-1]
        # Composition proxy, not a re-simulated battle. Assumes no suppression.
        candidate=sum(3*eff['level'] for die in h['scoringDice'] for eff in die.get('effects',[]) if eff['type']=='jackpot') if h['participant']['participantId']=='human' else 0
        total+=paid
        estimate+=candidate
        if paid or candidate:print(idx-29,action,h['hand'],paid,candidate)
    print('run',idx-29,total,estimate)
