import json,statistics as st,sys
from pathlib import Path
rows=[json.loads(s) for s in Path(sys.argv[1]).read_text().splitlines() if s.startswith('{')]
solo={x['i']:x['win'] for x in rows if x['variant']=='Solo'}
for v in ['Solo','Early','Developed','Graduate','Hunter']:
 r=[x for x in rows if x['variant']==v]
 def total(k):return sum(x[k] for x in r)
 print(v,len(r),*[total(k) for k in ('win','ko','stands','recovered','counter','he','ae')],sum(x['win']>solo[x['i']] for x in r),sum(x['win']<solo[x['i']] for x in r),sum(x['reason']=='open' for x in r))
 print('mean/max',*[str(round(total(k)/len(r),2))+'/'+str(max(x[k] for x in r)) for k in ('turns','ap','auto','autoTime','bytes')])
 print('human ally, planning, commit, restore, bytes per move',*[round(x,2) for x in [total('h')/len(r),total('a')/len(r),total('plan')/total('npc'),total('ms')/total('actions'),st.mean(x['restore'] for x in r if x['restore']!=None),total('growth')/total('actions')]])
