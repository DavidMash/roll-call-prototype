"""Offline campaign workbook. Rebuild with the companion TypeScript runner."""
import math, json, sys, statistics, re
from decimal import Decimal
from pathlib import Path
from collections import Counter
root=Path('artifacts/phase-7f1')
name=sys.argv[1] if len(sys.argv)>1 else 'R5'
assert re.fullmatch('[A-Za-z0-9_-]+',name)
def data(file):return json.loads((root/(file+'.json')).read_text('utf8'))
a=data(name)
s=a['summary']
stats=s['stats']
rows=a['rows']
active=[w for w in rows if not w.get('excluded')]
for key in ('meters','battles'):
 a[key]=[w for w in a[key] if not w.get('excluded')]
def ch(r):return (r-1)//6+1
def dump(f,obj):(root/f).write_text(json.dumps(obj,indent=1,ensure_ascii=False),'utf8')
def median(seq):return statistics.median(seq) if seq else None
# End-of-attempt values are authoritative. Keep roadside contributions out of destination totals.
rounds=[]
for r in a['attempts']:
 if r['outcome']!='cleared':continue
 rr=r['round']
 hh=[h for h in a['hands'] if h['round']==rr and h['attempt']==r['attempt'] and h['timeline']==r['timeline'] and (r.get('start') or 0)<=h['i']<=r['i'] and not h.get('nonQualifyingBattle')]
 peak=max(hh,key=lambda h:int(h['awarded']),default=None)
 end=rows[r['i']]
 manual=sum(h['playSource']=='manual' for h in hh)
 rerolls=sum(w['action']=='MANUAL_REROLL' or w['move']=='MANUAL_REROLL' and w['side']=='human' for w in rows if w['round']==rr and w['i']<=r['i'] and w['i']>(r.get('start') or 0) and not any(b[0]==w['i'] for b in a['excluded']))
 fight=next((b['kind'] for b in a['battles'] if b['i']==r['i']),None)
 rounds.append(dict(**r,fight=fight,chapter=ch(rr),ratio=float(Decimal(r['score'])/Decimal(r['target'])) if len(str(r['score']))-len(str(r['target']))<307 else str(Decimal(r['score'])/Decimal(r['target'])),manual=manual,overkill=str(int(r['score'])-int(r['target'])) if not fight else None,free=len(hh)-manual,rerolls=rerolls,winning=hh[-1]['awarded'] if hh else None,peak=peak['awarded'] if peak else None,peakHand=peak['hand'] if peak else None,used=end['used'],left=None if fight else end['manualRerollsRemaining']))
chapters=[]
for c in sorted({ch(x['round']) for x in active}):
 days=[r for r in rounds if r['chapter']==c]
 regular=[r for r in days if not r['fight']]
 ordinary=[r for r in regular if r['round']%6!=3]
 king=next((b for b in a['battles'] if b['kind']=='finalTrial' and ch(b['round'])==c),None)
 turns=[w for w in active if ch(w['round'])==c]
 last=turns[-1]
 accounts=next((w['accounts'] for w in reversed(turns) if 'accounts' in w),{})
 prev=chapters[-1]['cumulative'] if chapters else {}
 flow={k:sum(v.values())-sum(prev.get(k,{}).values()) for k,v in accounts.items()}
 load=next((w for w in reversed(turns) if 'loadout' in w),{})
 chapters.append(dict(chapter=c,clears=len(days),median=median([r['ratio'] for r in ordinary]) if all(isinstance(r['ratio'],float) for r in ordinary) else None,manual=sum(r['manual'] for r in ordinary),single=sum(r['manual']==1 for r in ordinary),spare=sum(r['left'] or 0 for r in ordinary),gold=last['gold'],temper=last['temper'],lives=last['lives'],king=king,inferno=last['infernoMultiplier'],flow=flow,cumulative=accounts,levels=load.get('levels'),roster=load.get('loadout'),flames=last['flames'],notes=[n['action'] for n in a['notes'] or [] if ch(n['round'])==c]))
dump(name+'-detail.json',dict(chapters=chapters,rounds=rounds))
if name=='R5':
 assert s['clears']==len(rounds)==96 and s['guardians']==16 and s['actions']==2719 and s['events']==6768
 assert int(s['inferno'])==math.prod(m['earnedInfernoFactor'] for m in a['milestones'] if 'earnedInfernoFactor' in m)
 assert stats['goldEarned']-stats['goldSpent']-18==rows[-1]['gold']==88
 assert stats['temperEarned']-stats['temperSpent']==rows[-1]['temper']==89
 checked=0
 for line in Path('docs/playtesting/phase-7a/rounds.md').read_text('utf8').splitlines():
  if line.startswith('|R5|') and 'bust' not in line:
   p=line.split('|')
   x=rounds[int(p[2])-1]
   assert [str(x[k]) for k in ['manual','free','peak']]==p[9:11]+[p[14]]
   assert str(x['rerolls'])==p[11] or (x['round']==74 and x['fight']=='interception' and x['rerolls']==3)
   checked+=1
 assert checked==96
 for c in chapters:
  print(c['chapter'],round(c['median'],2),c['manual'],c['single'],c['spare'],c['king']['reason'],c['king']['turn'],c['king']['margin'],c['inferno'],c['lives'])
 print('changes',[(r['round'],r['target'],r['equivalent31']) for r in rounds if r['target']!=r['equivalent31']])
 print('excluded',len(a['excluded']),[b for b in a['excluded'] if b[-1]],'milestones',Counter(m.get('kind') for m in a['milestones']))
 print('meters',[(m['round'],round(m['power'],2),m['checkpoints'],m['deal'] and (m['deal']['requestedDieId'],round(m['deal']['requestedDieInterest'],3),m['deal']['rewardClaimCount'])) for m in a['meters']])
 print('ordinary manual',sum(r['manual'] for r in rounds if not r.get('guardian')),'last roster',chapters[-1]['roster'],chapters[-1]['levels'])
 print('income',chapters[-1]['cumulative'])
 print('manual peak',max(int(r['peak'] or 0) for r in rounds),Counter(b['kind'] for b in a['battles']))
 print('natural',[(n['variant'],n['clears'],n['status']) for n in data('natural')])
 print('prices',data('math')['prices'])

from html import escape
def fmt(v):
 if v is None:return '–'
 if isinstance(v,float):return f'{v:,.2f}'
 return str(v)
def table(labels,items):
 return '<table><thead><tr>'+''.join('<th>'+escape(k)+'</th>' for k in labels.split('|'))+'</tr></thead><tbody>'+''.join('<tr>'+''.join('<td>'+escape(fmt(v))+'</td>' for v in row)+'</tr>' for row in items)+'</tbody></table>'
def chart(keys,colors,values,log=False):
 x=lambda i:48+890*i/max(1,len(values)-1)
 transform=lambda v:math.log10(1+int(v)) if log else Decimal(v)
 peak=max([transform(v) for _,*vs in values for v in vs if v is not None]+[1])
 y=lambda v:225-195*float(transform(v)/peak)
 parts=['<svg viewBox="0 0 970 264">']
 for k in range(5):
  t=peak*k/4; n=Decimal(10)**Decimal(t)-1 if log else t
  parts.append(f'<path d="M48 {225-195*k/4} h890" stroke="#324355"/><text x="0" y="{229-195*k/4}">{n:.2g}</text>')
 for j,(key,color) in enumerate(zip(keys,colors)):
  pts=[(i,row[j+1]) for i,row in enumerate(values) if row[j+1]!=None]
  parts.append(f'<text x="{55+j*205}" y="16" style="fill:{color}">{escape(key)}</text>')
  parts.append('<polyline stroke="'+color+'" fill="none" stroke-width="2" points="'+' '.join(f'{x(i)},{y(v)}' for i,v in pts)+'"/>')
  for i,v in pts:parts.append(f'<circle cx="{x(i)}" cy="{y(v)}" r="3.5" fill="{color}"><title>{escape(str(values[i][0]))} · {key} {v}</title></circle>')
 for i,row in enumerate(values):
  if i%max(1,math.ceil(len(values)/16))==0:parts.append(f'<text x="{x(i)}" y="247">{row[0]}</text>')
 return ''.join(parts)+'</svg>'
colors=['#ffb454','#4bd7cb','#dd9cff','#ff8686']
def review():
 h=['''<!doctype html><meta charset="UTF-8"><meta name="viewport" content="width=device-width"><title>Roll Call · offline campaign</title>
<style>body{background:#0d1723;color:#e9f1fb;max-width:1100px;margin:auto;padding:3%;font:16px/1.6 system-ui}h1{font-size:38px;margin:10px 0}h2,summary{color:#ffb454}summary{cursor:pointer;padding:12px}svg{width:100%}svg text{fill:#ccdae4;font:12px monospace}section,details{background:#142435;margin:12px 0;padding:10px;overflow:auto;border-radius:8px}table{border-collapse:collapse;font:14px/1.65 monospace;white-space:nowrap;width:100%}td,th{text-align:right;padding:5px 10px;border-bottom:1px solid #304055}th{color:#4bd7cb}tr:hover{background:#254051}input:checked~.log,input:not(:checked)~.linear{display:none}</style>ROLL CALL &nbsp; / &nbsp; LOCAL CAMPAIGN REVIEW''']
 h.append(f"<h1>{name} · revision {s['revision']}</h1>Chapter {ch(s['round'])} · {s['clears']} clears · {s['guardians']} Kings · {s['lives']} Hearts · {s['phase']} · {s['inferno']}× permanent · {sum('earnedInfernoFactor' in x for x in a['milestones'])} Deals")
 h.append('<p>'+('Stopped by choice (P7-N049). Server span 2,411.60 minutes including interruptions.' if name=='R5' else 'Last recorded state only.')+' Active time unavailable. Hover over points for exact values. Open a Chapter for attempts and wallet detail.</p>')
 h.append('<section><h2>Cleared Rounds · R</h2><input id="scale" type="checkbox"><label for="scale"> Linear scale (default log10 of value + 1)</label>')
 for log in (True,False):
  h.append('<div class="'+('log' if log else 'linear')+'">'+chart(['Goal / reference','Final score','Peak human Hand'],colors,[[r['round'],r['target'],r['score'],r['peak']] for r in rounds],log)+'</div>')
 h.append('Check the fight column below for competitive Rounds, including Police interceptions. Its reference is not a required score. Separate roadside fights appear below.</section>')
 for title,fields in [('Resources by Chapter',['gold','temper']),('Survival by Chapter',['lives','clears'])]:
  h.append('<section><h2>'+title+'</h2>'+chart(fields,colors,[[c['chapter']]+[c[k] for k in fields] for c in chapters])+'</section>')
 h.append('<section><h2>Inferno visits · Chapter</h2>'+chart(['Power','Deal gate'],colors,[[ch(m['round']),m['power'],15] for m in a['meters']])+
 table('Action|Power|Counted|Requested Die interest|Tier|Requested Flames|Factor',[(m['i'],m['power'],len(m.get('counted',m['window'])),(m['deal'] or {}).get('requestedDieInterest'),(m['deal'] or {}).get('tier'),', '.join(f['flame'] for f in (m['deal'] or {}).get('flamesSnuffed',[])),(m['deal'] or {}).get('earnedInfernoFactor')) for m in a['meters']])+'</section>')
 h.append('<section><h2>Competitive receipts</h2>'+table('R|Opponent|POWER (opponent / ally)|Result|Via|Team margin|Turns|Stand starts observed|Resumes',[(b['round'],b['opponentName'],' / '.join(b.get('power',{}).get(k,'–') for k in ('opponent','ally')),b['outcome'],b['reason'],b['margin'],b['turn'],b['stands'],b['recoveries']) for b in a['battles']])+'</section>')
 h.append('<section><h2>Restoration and retry evidence</h2>'+table('Action|R|Try|Closed branch|Score|Hearts',[(i,t['round'],t['attempt'],t['outcome'],t['score'],t['livesAfter']) for i,_,_,t in a['excluded'] if t])+table('Action|R|Try|Other terminal attempt|Score|Hearts',[(t['i'],t['round'],t['attempt'],t['outcome'],t['score'],t['livesAfter']) for t in a['attempts'] if t['outcome']!='cleared'])+'</section>')
 for c in chapters:
  k=c['chapter']; h.append(f"<details><summary>Chapter {k} · {c['clears']} clears · {c['inferno']}× permanent · {len(c['notes'])} feedback anchors</summary>")
  h.append(table('R|Fight|Try|Goal|Score|Ratio|Peak|Last Hand|Manual|Other|Rerolls|Hearts',[(r['round'],r['fight'],r['attempt'],r['target'],r['score'],r['ratio'],r['peak'],r['winning'],r['manual'],r['free'],r['rerolls'],r['livesAfter']) for r in rounds if r['chapter']==k]))
  h.append('<p>Last recorded Roster · '+escape(' / '.join(c['roster'] or []))+'</p>')
  h.append('<p>Training · '+escape(', '.join(h+' '+str(l) for h,l in (c['levels'] or {}).items() if l>1))+'</p>')
  h.append('Wallet and earned / spent counter deltas including any reversals')
  h.append(table('Gold|Temper|Gold in|Gold out|Temper in|Temper out',[[c['gold'],c['temper']]+[c['flow'].get(f) for f in ['goldBySource','goldSpentBySource','temperBySource','temperSpentBySource']]]))
  h.append(table('Cumulative counters|By source',[(label,', '.join(f'{key} {amount}' for key,amount in group.items() if amount)) for label,group in c['cumulative'].items()]))
  h.append(table('Round|Peak observed joint Flame factor|Refresh events',[(r['round'],max((v['factor'] for v in a['hands'] if v['round']==r['round'] and not v.get('nonQualifyingBattle')),default=None),sum(w['refresh'] for w in active if w['round']==r['round'])) for r in rounds if r['chapter']==k]))
  h.append('Feedback · '+(', '.join('A'+str(n) for n in c['notes']) if a['notes'] is not None else 'unavailable'))
  h.append(table('Action|Asset transition|Held Flames and investment',[(w['i'],w['action'],' / '.join(f'{f} {n}' for _,f,n in w['flames'])) for w in rows[1:] if not w.get('excluded') and ch(w['round'])==k and w['flames']!=rows[w['i']-1]['flames']]))
  h.append('</details>')
 h.append('<p>Event exclusions by checkpoint are in the archive JSON. Wallet and encounter streams are chronological. Use the final counters for totals. Missing fields display as dashes.</p>')
 (root/(name+'.html')).write_text(''.join(h),'utf8')
review()
