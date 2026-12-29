"""Offline evidence tables. Requires private archives and replay output. No network."""
from pathlib import Path
from collections import Counter,defaultdict
from datetime import datetime,timezone
from statistics import mean,median
from decimal import Decimal as D
import json,re,hashlib
p=Path('artifacts/phase-7a')
d=Path(__file__).parent
def read(f):return json.loads((p/f).read_text('utf8'),object_hook=lambda x:int(x['$rollCallBigInt']) if '$rollCallBigInt'in x else x)
def write(f,s):(d/(f+'.md')).write_text(re.sub(r' +$', '',s.strip(),flags=re.M)+'\n','utf8')
def table(head,rows):
 def cell(v):return str(v if v!=None and v!='' else '–').replace('|','/').replace('\n',' ')
 return '\n\n|'+head+'|\n|'+'---|'*len(head.split('|'))+'\n'+''.join('|'+'|'.join(map(cell,r))+'|\n'for r in rows)+'\n'
def ts(t):return datetime.fromtimestamp(t/1000,timezone.utc).isoformat(timespec='milliseconds').replace('T',' ')[:-6]
def pct(a,b):return f'{D(a)*100/b:.2f}%' if b else '—'
def join(v):return ', '.join(map(str,v)) or '–'
def pairs(v):return join(f'{k} {n}' for k,n in v.items() if n)
def pack(r):return join(x.split(':')[1] or 'Basic I' for x in r)
def levels(r):return pairs({k:v for k,v in r.items()if v>1})
def load(t):return pack(t['roster'])+' / '+join(t['items'])+' / '+join(x['type']+' '+str(x['investedGold']) for x in t['flameSlots'] if x)
def act(x):
 x=x or {};y=x.get('command',{}).get('action',x)
 return y.get('type','start')+' '+str(y.get('hand',x.get('op','')))
def ch(r):return (r-1)//6+1
def delta(t,i,k):return t[i][k]-t[max(i-1,0)][k]
def who(e):return e.get('participant',{}).get('participantId','human')
def award(e):return e['score']['awarded']
def hands(hh):
 return [[k,len(v),sum(v),f'{D(sum(v))/len(v):.1f}',max(v)]for k,v in sorted(hh.items(),key=lambda z:-sum(z[1]))]
def sig(name):return dict(MAGNUS='ones',SEVERUS='fourKind',HORATIO='smallStraight',BENEDICT='fullHouse',REGINALD='largeStraight',FELIX='twoPair',MOLDER='threeKind').get(name.split()[-1])
meta=read('runs.json')
notes=[x for x in read('notes.json') if x['created_at']>1797987901570]
assert len(notes)==len(set(x['id'] for x in notes))==51
R=[];B=[];F=[];M=[];Q=[];E=[];H=[];A=[];T=[];S=[];L=[];U=[];X=[];P=[];W=[];I=[];Z=[];O=[];CH=[];Y=[];C=[];N=[];J=[]
nb='';context={};bundle={};ab=[];defs=[];bs='';dl='';details=''
outcomes=['Same seed, no input','Daily start only','Unfinished','Defeated','Stopped by choice','Incomplete Daily','Unfinished']
reviews=[
'Same seed as the baseline with a distinct identity. Five distinct opening Dice in data cannot resolve the reported overlay. No decision or loss recorded.',
'Daily allocation persisted before a move. This is evidence of entry only.',
'Recovered the Mint and trained early. The first interruption is legibility during shopping. R4 cleared, no evidence of why play ceased.',
'Recovered from a one-point miss, beat Horatio and bought a Heart. Two consecutive Mint failures ended the run. Hunter competed with survival. See the last-action branches before attributing this to Gold.',
'Recovered Archive, then won every remaining attempt and encounter. Four Gold engines and repeated Training financed broad coverage. The player explicitly stopped at Camp after C16. Winning was no longer the interesting problem. Ask when the last risky investment occurred.',
'Eleven accepted inputs. Later feedback anchors exceed both durable copies. The journey beyond this prefix is unknown. Obtain the device ledger before drawing conclusions about interruption.',
'Three clears and a Merchant. A short successful opening is compatible with several intentions. No feedback or defeat establishes one.']
for n in range(30,37):
 r='R'+str(n-29);m=meta[n-1];a=read(f'r{n}.json');s=a['session']['state'];c=a['chunks'];t=[json.loads(x) for x in (p/f'{n}.jsonl').read_text().splitlines()];maps=read(f'{n}maps.json')
 ev=[e for x in c for e in x['events']];x=[z['action']or {}for z in c]
 assert len(t)==len(c)==m['latest_action_id']+1 and a['runId']==m['run_id']
 events=lambda k:[e for e in ev if e['kind']==k]
 h=events('hand_scored');u=s['stats'];noteset=[(j,z)for j,z in enumerate(notes,1)if z['run_id']==a['runId']]
 g=s['rulesRevision'];mode=m['run_mode'];seed=s['seed'];title=f'{r} · {mode} · revision {g}'
 fins=events('round_attempt_finished');clears=[f for f in fins if f['outcome']=='cleared'];start=len(R)
 stamp=ts(m['created_at']);end=ts(m['last_activity']);span=(m['last_activity']-m['created_at'])/60000
 S.append([r,g,mode,outcomes[n-30],s['round'],sum(f.get('guardian',False) for f in clears),len(c)-1,len(ev),len(noteset),f'{span:.2f}',max([z['score'] for z in fins]+[s['score']]),max(map(award,h),default=0)])
 intro=f'## {title}\n\nSeed **{seed}**. {stamp} to {end} UTC ({span:.2f} minutes between server records). {outcomes[n-30]} at R{s["round"]}, {s["phase"]}. {len(x)-1} commands, {len(ev)} events. Evidence checked against the hash and action journal. '
 if noteset:nb+=f'\n## {title}\n\nSeed {seed}\n'
 for j,z in noteset:
  i=z['latest_action_id'];key=f'P7-N{j:03}';k=min(i if i!=None else len(t)-1,len(t)-1);w=t[k];rr=z['round'] or s['round']
  anchor=f'{r} · {ts(z["created_at"])} UTC · '+(f'R{rr} · {z["screen"]} · A{i}' if i!=None else 'overall')+' · '+(z['reaction'] or 'no reaction tag')
  nb+=f'\n### {key} · {anchor}\n\n'+z['body']+'\n'
  side='Last durable position only. A24 absent. ' if i and i>k else ''
  if w.get('b') or k+1<len(t) and t[k+1].get('b'):side+='Battle near anchor. Shop metadata can refer to the underlying Camp. '
  context[j]=f'{anchor}. C{ch(rr)} {maps[ch(rr)-1]["kingdom"]}. '+side+f'A{k} {act(x[k]).strip()} → '+(act(x[k+1]).strip() if k+1<len(x) else 'end of evidence')+f'. Wallet {w["gold"]}G {w["temper"]}T, {w["lives"]} Hearts. Roster / Items / Flames · {load(w)}.'
  N.append([key,r,ts(z['created_at']),i,z['screen'],z['body']])
 intro+='Notes '+join(f'N{j:03}'for j,z in noteset)+'.\n'
 for q in (s.get('quests') or {}).get('contracts',[]):
  Q.append([r,q['chapter'],q['character'],q['terms']['objective'],q['stage'],pairs(q['progress']),q.get('settlementGold'),q.get('allowance'),q.get('hunt',{}).get('delivered')])
 for v in maps:
  b=v['chapterNumber'];indices=[i for i,row in enumerate(t) if ch(row['round'])==b]
  if not indices:continue
  lo,hi=indices[0],indices[-1];w=t[hi];l=t[lo]
  M.append([r,b,v['kingdom'],v['treasury'],v['edge'],join(f'{a}:{y}'for a,y in v['path']),''.join(map(str,v['damage']))])
  CH.append([r,b,v['kingdom'],f'{lo}–{hi}',*[f'{l[k]}→{w[k]}' for k in ['gold','temper','lives','infernoMultiplier']],pairs(Counter(act(x[i]).split()[0] for i in indices if x[i].get('type') in 'BUY_DIE TRAIN_HAND CONFIRM_FORGE SELL_DIE MERCHANT STOKE_FLAME ACTIVATE_ITEM'.split()))])
  L.append([r,b,load(w),pack(w['storage']),levels(w['handLevels'])])
  P.append([r,b,pairs({name:str(z['quarters'])+'/4'for name,z in w['npc']['characters'].items()}),pairs(w['npc']['opening']['favor']),join(w['rewards']['claimedOfferIds'])])
 for i,y in enumerate(x):
  if i and (delta(t,i,'gold') or delta(t,i,'temper')):W.append([r,i,t[i]['round'],act(y).strip(),delta(t,i,'gold'),t[i]['gold'],delta(t,i,'temper'),t[i]['temper']])
  if i and (t[i]['roster']!=t[i-1]['roster'] or t[i]['storage']!=t[i-1]['storage']):I.append([r,i,act(y).strip(),join(t[i]['roster']),join(t[i]['storage'])])
 for k,coin in [('gold','G'),('temper','T')]:
  earned=u[k+'Earned'];spent=u[k+'Spent'];balance=s[k]
  E.append([r,coin,earned,spent,balance-earned+spent,balance,pairs(u[k+'BySource']),pairs(u[k+'SpentBySource'])])
 for e in events('merchant_visit'):
  if e['operation'] in ['arrived','refreshed','bought']:
   O.append([r,e['actionId'],e['round'],e['operation'],e['balance'],join(y['type']+('*'if y['specialty']else '')+' '+str(y['price']) for y in e['offers']),e.get('price'),next((v['itemType']for v in events('item_lifecycle')if v['actionId']==e['actionId'] and v['transition']=='acquired'),'') if e['operation']=='bought' else ''])
 for e in events('shop_offers_presented'):
  if e['pool']=='dice':
   for y in e['offers']:Z.append([r,e['actionId'],y['contentId'],y['price'],t[e['actionId']]['gold']])
 tx=[e['transaction']for e in events('shop_transaction')]
 for e in tx:
  if e['type']=='dice_purchased':Y.append([r,e['dieType'],e['pricePaid']])
 for e in events('item_lifecycle'):
  if e['transition'] in ['acquired','activated','expired']:U.append([r,e['actionId'],e['round'],e['itemId'],e['itemType'],e['transition']])
 for e in events('inferno_evaluated'):
  z=e['evaluation'];J.append([r,e['actionId'],z['chapter'],z['readiness'],z['success'],z['tier'],z['rewardClaimCount']])
 changes=[(e['actionId'],e['change'])for e in events('flame_changed')]
 for i,z in changes:
  if z['type']!='acquired':continue
  f=z['flame'];inst=z['instanceId'];group=[y for a0,y in changes if y.get('instanceId')==inst]
  hits=[y for y in group if y['type']=='activated']
  co=[y for e in h for y in e['xMultContributions'] if y.get('sourceInstanceId')==inst and y['sourceId']==f]
  F.append([r,i,f,join(y['flame']for y in (t[i-1]['flames'] or {}).get('offers',[]) if y['flame']!=f),sum(y['amount']for a0,y in changes if y.get('instanceId')==inst and y['type']=='stoked' and x[a0]['type']=='STOKE_FLAME'),len(hits),len(co),max([y['factor'] for y in co],default='–'),next((a0 for a0,y in changes if y['type']=='bonfire_created' and y.get('instanceId')==inst),None)])
 for e in h:
  val=award(e);i=e['actionId'];hs=e['score'];k=e['hand']
  H.append([r,i,e['round'],k,e['playSource'],val,hs['finalPips'],hs['handMult'],hs['finalMult'],hs['finalXMult'],hs['infernoMultiplier'],sum(z['amount']for z in e['pipsContributions'] if z['source']=='die_base'),len(e['scoreOccurrences']),bool(e.get('participant'))])
  for z in e['scoreOccurrences']:X.append([r,z['dieId'],z['cause'],e['round']])
 for i,y in enumerate(t):
  if y.get('base')!=None:
   pkg=next(e for e in c[i]['events']if e['kind']=='score_package_completed')
   A.append([r,i,y['round'],x[i]['hand'],pkg['score'],int(y['base']),int(y['off']),join(y['available'])])
 for e in events('special_die_activated'):C.append([r,e['actionId'],e['dieType'],e['level'],e['detail']])

 battles=s.get('battleJournal',{}).get('receipts',[])
 for ix,b in enumerate(battles):
  ids=[j for j,y in enumerate(x) if y.get('id')==b['id'] and y.get('op')=='move'];conf=t[ids[0]]['b']['config'];terms=b['terms'];res=b['result'];zone=terms['endZone'];name=b['opponentName'];tag=r+'·'+str(ix+1)
  assert zone==((terms['referenceGoal']*33+99)//100 if b['kind']=='finalTrial' else terms['referenceGoal'])
  lead=last=sw=0;peak=low=0;prior=0;sc=Counter();cost=Counter();roll=Counter();atk=Counter();trace=[];ls=set();stand=[];signature=sig(name)if b['chapter']>1 else None;uses=[];lastrows={};threat=None
  for ix2,j in enumerate(ids):
   a1=t[j]['b'];pid=a1['id'];turn=a1['turn'];mv=x[j]['command']['action'];kind=mv['type'];delta1=int(a1['after'])-int(a1['score']);sc[pid]+=delta1;lastrows[pid]=a1
   cost[pid]+=int(kind in ['PLAY','MANUAL_REROLL','ACTIVATE_LIGHTNING_STRIKE','ACTIVATE_ITEM']);roll[pid]+=int(kind=='MANUAL_REROLL')
   if a1['ls'] and pid not in ls:ls.add(pid);stand.append(pid)
   if pid=='opponent'and signature and mv.get('hand')==signature:uses.append(delta1)
   atk[pid]=max(atk[pid],delta1);after=t[ids[ix2+1]]['b']['scores'] if j!=ids[-1] else dict(human=res['humanScore'],ally=res.get('allyScore',0),opponent=res['opponentScore']);lead=int(after['human'])+int(after.get('ally',0))-int(after['opponent']);peak=max(peak,lead);low=min(lead,low)
   if abs(lead)>=zone and not threat:threat=turn
   sign=(lead>0)-(lead<0)
   if sign and sign!=prior:sw+=bool(prior);prior=sign;last=turn
   trace.append([j,turn,pid,act(x[j]).strip(),a1['ap']['remaining'],a1['rem'],delta1,lead,'LS'if a1['ls'] else ''])
  assert lead==res['humanScore']+res.get('allyScore',0)-res['opponentScore'],tag
  o=conf['opponent'];lv=o['levels'].get(signature) if signature else None
  B.append([tag,b['round'],name,terms['referenceGoal'],zone,res['humanScore'],res.get('allyScore',0),res['opponentScore'],lead,res['turn'],res['reason'],sw,peak,-low,atk['human'],atk['opponent'],join(stand),signature,lv,len(uses),sum(uses),res['outcome']])
  def inv(y):
   inv=y['inventory'];return join('+'.join(ef['type']+str(ef['level']) for ef in inv['instances'][str(j)]['effects']) or 'Basic I' for j in inv['roster'] if j!=None)
  bs+=f"\n### {tag} · {name} · R{b['round']}\n\n{maps[b['chapter']-1]['kingdom']} · {maps[b['chapter']-1]['boss'] if b['kind']=='finalTrial' else b['source']} · level {b['npcLevel']} · {terms['first']} opens · {b['intervention']['source']}. Reference {terms['referenceGoal']}, zone {zone}. Human {res['humanScore']} + ally {res.get('allyScore',0)} vs {res['opponentScore']}. {res['outcome']} by {res['reason']}, Hearts {res['livesBefore']}→{res['livesAfter']}.\n\n"
  bs+=f"Opponent {inv(o)}. Training {levels(o['levels'])}. Signature {signature or 'none'} {lv or ''}, contributions {join(uses)}. Human {load(t[ids[0]-1])}. Training {levels(t[ids[0]-1]['handLevels'])}. "+('Ally '+conf['names'].get('ally',str(b['intervention'].get('ally','ally')))+' '+inv(conf['ally']) if conf.get('ally') else '')+'\n\n'
  bs+=f"Lead range {low} to +{peak}, {sw} reversals. First crossing T{threat or '–'}, {res['turn']-last} turns after last leader established. Largest gains {pairs(atk)}, opponent {pct(atk['opponent'],zone)} of zone. AP debits {pairs(cost)}. Rerolls {pairs(roll)}. Last Stand participants {join(stand)}. "+('Immediate separation. 'if res['turn']<=2 else 'Both sides led. 'if sw else 'No leader reversal. ')+('Opponent never led.' if low==0 else 'Opponent maximum advantage '+pct(-low,zone)+'.')+'\n'
  bs+=table('A|Turn|Actor|Command|AP in|RR in|Gain|Lead|Stand',trace)
 for e in events('round_attempt_started'):
  rr=e['round'];att=e['attempt'];i=e['actionId'];endrow=next((f for f in fins if f['round']==rr and f['attempt']==att and f['actionId']>=i),None)
  j=endrow['actionId'] if endrow else len(t)-1;f=endrow or {};typ='King'if rr%6==0 else maps[ch(rr)-1]['treasury']if rr%6==3 else 'ordinary'
  hh=[z for z in h if z['round']==rr and z['attempt']==att and not z.get('participant',{}).get('additional') and i<=z['actionId']<=j]
  mx=max(hh,key=award,default=None);goal=int(f.get('target',t[j]['target']));score=int(f.get('score',t[j]['score']));out=f.get('outcome','open');batch=range(i+1,j+1)
  mr=sum(act(x[o]).strip()=='MANUAL_REROLL' and x[o].get('command',{}).get('participantId','human')=='human' for o in batch)
  flow=[sum(max(0,sign*delta(t,o,k))for o in batch) for k in ['gold','temper'] for sign in [1,-1]]
  free=sum(z['playSource']!='manual'for z in hh);rem=t[j]['manualRerollsRemaining'] if out!='bust' else t[j-1]['manualRerollsRemaining']
  items=join(e['itemType'] for e in events('item_lifecycle') if i<=e['actionId']<=j and e['transition']=='activated')
  flames=Counter(z['flame'] for pos,z in changes if i<=pos<=j and z['type']=='activated')
  R.append([r,rr,att,typ,goal,score,pct(score,goal),score-goal,len(hh)-free,free,mr,rem if typ!='King' else None,mx['hand'] if mx else None,award(mx)if mx else 0,*flow,t[j]['lives'],out,f'{i}–{j}',items,pairs(flames),maps[ch(rr)-1]['kingdom'],f'{ch(rr)}.{(rr-1)%6+1}',len(t[j].get('consumed',[])) if typ!='King' and out!='bust' else None])
  if typ not in ['ordinary','King']:
   pay=next((z['transaction']['treasury']for z in c[j]['events'] if z.get('transaction',{}).get('treasury')),None)
   live=sum(z['transaction']['amount'] for z in ev if i<=z['actionId']<=j and z.get('transaction',{}).get('source')=='treasury' and z['transaction']['type']=='gold_earned')
   live+=sum(y['amount'] for event in hh for y in event.get('sideEffects',[]) if y['type']=='gold' and y.get('source')=='treasury')
   bonus=pay['trial']['bonus'] if pay else '–'
   if pay and typ in ('archive','mine','mint','bank'):assert live==bonus
   T.append([r,rr,att,typ,out,bonus,live,len(hh),score-goal])
  if out=='bust':
   w=t[j-1];branch=[(int(t[u0-1]['score'])+int(t[u0]['best']['value']),u0,t[u0]['best']['hand'])for u0 in range(max(i+1,j-6),j+1)if 'best'in t[u0]]
   best=max(branch,default=(0,0,'–'));a0=t[j].get('best',{});priorcamp=[(u0,act(x[u0]).strip()) for u0 in range(i) if x[u0].get('type') in ['BUY_DIE','TRAIN_HAND','STOKE_FLAME','CONFIRM_FORGE','MERCHANT']][-3:]
   defs.append([r,rr,att,score,goal-score,w['gold'],w['temper'],join(w['items']),w['chargeXMult'],w['manualRerollsRemaining'],a0.get('hand'),a0.get('value'),best[0],best[1],best[2]])
   dl+=f"\n### {r} · R{rr}.{att} · {typ} · A{j}\n\n{score}/{goal}, short {goal-score}. Hearts {f['livesBefore']}→{f['livesAfter']}. Last input {act(x[j])}. Before it {w['score']} points, {w['gold']}G {w['temper']}T, Charge ×{w['chargeXMult']} armed {w['chargeArmed']}, {w['manualRerollsRemaining']} rerolls. Items {join(w['items'])}. Nearby investments {join(priorcamp)}. Last board candidates {join(t[j].get('available',[]))}. Best tested immediate total {best[0]} using {best[2]} at A{best[1]}. "+('A one-step escape exists at that state.'if best[0]>=goal else 'No tested single substitution clears. Earlier divergent play remains open.')+'\n'
 assert len(R)-start==len(events('round_attempt_started'))
 hh=defaultdict(list)
 for z in h:hh[z['hand']].append(award(z))
 subset=lambda arr:[v[1:] for v in arr if v[0]==r]
 body=intro+table('C|Kingdom|Treasury|Edge|Route|Fire',subset(M))+table('C|Kingdom|Actions|Gold|Temper|Hearts|Inferno|Commitments',subset(CH))+table('C|End Roster / Items / Flames|Stored|Training above I',subset(L))+table('C|Quest|Objective|Stage|Progress|Gold|Picks|Pelts',subset(Q))+table('R|Try|Type|Goal|Score|Ratio|±|Manual|Free|RR|Left|Peak Hand|Peak|G+|G−|T+|T−|♥|Outcome|A|Items|Flames|Kingdom|C.local|Used',subset(R))+table('Hand|Count|Points|Mean|Peak',hands(hh))+table('Currency|Earned|Spent|Adjustment|End|Sources|Sinks',subset(E))
 body+='\n**Reading** · '+reviews[n-30]+' See the detailed attempt, battle and wallet ledgers by action. No per-input clock.\n'
 write('runs/'+r,'# Run file · '+r+'\n\n'+body);details+=body+'\n'
bundle=dict(attempts=R,battles=B,flames=F,maps=M,quests=Q,economy=E,scores=H,alternatives=A,runs=S,treasuries=T,loadouts=L,items=U,physical=X,growth=P,wallet=W,inventory=I,diceEffects=C,chapters=CH,merchant=O,notes=N,defeats=defs,diceOffers=Z,purchases=Y,evaluations=J)
(p/'data.json').write_text(json.dumps(bundle,ensure_ascii=False),'utf8')
(p/'context.json').write_text(json.dumps(context),'utf8')
write('runs','# Seven archive journeys\n\n'+details)
write('notes','# Original submissions · one designer\n\nAll times UTC. A is the submitted action anchor, not a keystroke timestamp. Numbering follows creation time then immutable note ID. Quoted bodies below retain the original spelling and punctuation. Two Daily references exceed the archive.\n'+nb)
write('duels','# Competitive action ledger\n\nLead is home minus away. Turn and AP are pre-action, LS is Last Stand. Gains use acting board deltas. Lead uses all boards at the next decision or settlement, including passive opening points and Feudal tribute. Names distinguish ally contributions. Training omits base levels.\n'+bs)
write('defeats','# All six Busts\n\nBounded hindsight comparison. Test each legal unconsumed family in the last seven command positions on Play only, first 24 combinations per family, cloned RNG state, same Charge setting. Actual command remains among candidates where represented. No continuation assumed. A replayed package may reroll differently. Final board means playable combinations before the last input, excluding setup actions. A retry is not a clean first clear.\n'+dl)

headers=dict(attempts='Run|R|Try|Type|Goal|Score|Ratio|±|Manual|Free|RR|Left|Peak Hand|Peak|G+|G−|T+|T−|♥|Outcome|A|Items|Flames|Kingdom|C.local|Used',battles='Fight|R|Opponent|Ref|Zone|Human|Ally|Away|Margin|Turns|Reason|Changes|Max home|Max away|Peak human|Peak away|LS|Signature|Lv|Uses|Points|Result',flames='Run|A|Choice|Passed over|Gold|Triggers|Factors|Peak factor|Bonfire A',maps='Run|C|Kingdom|Treasury|Edge|Route|Fire',quests='Run|C|Presenter|Objective|End|Progress|Gold|Allowance|Delivered',economy='Run|Unit|Gross|Spent|Adjustment|Final|Sources|Sinks',scores='Run|A|R|Hand|Origin|Points|PIPS|Hand MULT|MULT|XMULT|Inferno|Natural|Occurrences|Battle',alternatives='Run|A|R|Hand|Actual|Level I|Unarmed|Available families',runs='Run|Rev|Mode|Status|Round|Kings beaten|Actions|Events|Notes|Span min|Peak Round|Peak Hand',treasuries='Run|R|Try|Treasury|Result|Bonus on receipt|Gold live|Hands|Margin',loadouts='Run|C|Roster / Items / Flames|Stored|Training',items='Run|A|R|Instance|Item|Operation',physical='Run|Die|Cause|R',growth='Run|C|Growth|Opening Favor|Rewards to date',wallet='Run|A|R|Action|ΔG|G|ΔT|T',inventory='Run|A|Action|Roster|Stored',diceEffects='Run|A|Effect|Lv|Evidence',chapters='Run|C|Kingdom|Actions|Gold|Temper|Hearts|Inferno|Commitments',merchant='Run|A|R|Action|Balance|Shelf|Paid|Bought',notes='Note|Run|UTC|A|Screen|Body',defeats='Run|R|Try|Score|Gap|G|T|Items|Charge|RR|Hand|Peak final|Best subtotal|A|Choice',diceOffers='Run|A|Die|Price|Balance',purchases='Run|Die|Cost',evaluations='Run|A|Chapter|Readiness|Pass|Tier|Claims')
assert sum(y[4] for y in F)==1505
for k,v in bundle.items():assert all(len(row)==len(headers[k].split('|'))for row in v),k
def grid(k):return table(headers[k],bundle[k])
rc=[v for v in R if v[19]!='open'];ordy=[v for v in rc if v[3]=='ordinary'];kings=[v for v in B if v[2].startswith('KING')]
assert len(rc)==117 and len(B)==23 and len(kings)==17
def metrics(v):
 w=[z for z in v if z[19]=='cleared']
 return [len(v),len(w),len(v)-len(w),sum(z[8]==1 for z in w),sum(z[10]==0 for z in w),sum(z[5]*10<=11*z[4] for z in w),sum(z[5]>=2*z[4] for z in w),round(mean(z[8] for z in w),2) if w else None,round(mean(z[10]for z in v),2)]
def pctn(a,b):return f'{a}/{b} ({pct(a,b)})'
funnel=[[i,ch(i),sum(v[4]>=i for v in S if v[1]==23 and v[2]=='normal'),sum(e[1]==i and e[19]=='cleared'for e in rc)]for i in range(1,97)]
bundle['funnel']=funnel;headers['funnel']='Round|Chapter|Reached|Cleared'
write('statistics',"""# One designer, seven records

Four revision 23 Free Plays reached R4, R9, R96 and R3. Mean 28, median 6.5. The other three records are two Daily entries and a revision 21 restart-like opening with no action. The two zeroes are server spans. Neither implies zero time spent. R5 supplies 96/111 clears. Equal weighting of every Round would almost entirely describe this survivor.
"""+grid('runs')+"""
## Progression · revision 23 Free Play

4/4 cleared R1 and reached Treasury. 2/4 reached a King, won Chapter 1, acquired a Flame and entered Chapter 2. Only 1/4 reached the second Inferno return, made a Deal or reached C3 through C16. One defeated, two censored before the King, one stopped voluntarily. There is no inferred failure for a short record. All four C1s were Clockwork or Militant. No estimate for the third starter.

Closed attempts only below. Narrow means up to 110% inclusive on a clear. Double means at least 200%. First and zero RR count wins. Manual mean uses clears. RR mean uses all closed attempts. King results are excluded from these Goal comparisons.
"""+table('Group|Attempts|Won|Bust|First|Zero RR|Narrow|Double|Manual mean|RR mean',[[k,*metrics(v)]for k,v in [('Ordinary',ordy),('Treasury',[z for z in rc if z[3] not in ['ordinary','King']])]+[(f'R5 {lo}–{hi}',[z for z in ordy if z[0]=='R5' and lo<=z[1]<=hi])for lo,hi in [(1,12),(13,30),(31,60),(61,96)]]+[(k,[z for z in rc if z[23]==k and z[3]!='King']) for k in sorted(set(v[23]for v in rc))]])+"""
Five of six Busts were Treasuries, three at the Mint. R3 recovered at +5, R4 missed Foundry by one then cleared it by 163. In R5 the last 24 ordinary clears used 80 manual Hands and 22 rerolls yet 21 reached double Goal. Setup still takes effort. Large finishes alone cannot show when decisions stopped mattering. The direct stop note supplies that separate judgment.
"""+grid('funnel'))
write('rounds',"""# Attempt evidence

A identifies accepted command ordinals including the opening snapshot A0. R is global. Goal for Kings is the reference and ± is personal output against that reference, never a win test. See battles for actual margins. Open rows are snapshots. Left is rerolls after clear or before the Bust command. Used is consumed IDs where retained, not a count of still achievable combinations. No board refresh Temper in R5. The alternatives export provides qualifying families before ordinary Plays. G/T columns sum positive and negative committed wallet steps through resolution, including checkpoint resets. They can net simultaneous transactions. Battle credits include settlement. No per-attempt clock.
"""+grid('attempts'))
ab=defaultdict(list);comb=Counter();seen=Counter()
for v in H:ab[v[3]].append(v[5])
for v in A:seen.update(v[7].split(', '))
for nd in range(30,37):
 for chunk in read(f'r{nd}.json')['chunks']:
  for e in chunk['events']:
   if e['kind']=='hand_scored':
    for z in e['scoringDice']:comb['+'.join(y['type']+str(y['level']) for y in z['effects']) or 'Basic I']+=1
side=[]
for run in ['R3','R4','R5','R6','R7']:
 for key in ['Left','Right']:
  hh=[v for v in H if v[0]==run and (v[3] in 'ones twos threes fours fives sixes chance'.split())==(key=='Left')]
  side.append([run,key,len(hh),sum(v[5]for v in hh),sum(v[11]for v in hh),sum(D(str(v[6]))-D(str(v[11]))for v in hh)])
score=table('Hand|Uses|Score|Mean|Peak|Available before ordinary Plays',[[*a,seen[a[0]]] for a in hands(ab)])+table('Run|Side|Uses|Score|Natural PIPS|Other PIPS',side)
types=sorted(set([v[2] for v in Z]+[v[1]for v in Y]+[v[2]for v in C]))
score+=table('Effect|Shelf slots|Affordable|Bought|Recorded activations',[[k,sum(v[2]==k for v in Z),sum(v[2]==k and v[3]<=v[4]for v in Z),sum(v[1]==k for v in Y),sum(v[2]==k for v in C)]for k in types])
write('scoring',"""# A broad setup with a concentrated finish

All human Hand awards including Busts, competitive contributions and the short Daily prefix. The table describes recorded work, not banked wins. Alternative availability covers nonbattle manual inputs only. Each presentation counts again on refresh. Slots measure exposure at the committed wallet, not desire or legal capacity. An effect can enter through a Quest or reward, and passive effects need not emit a special activation.
"""+score+"""
In R5 Ones was played 57 times and Large Straight only 23. The latter generated 164,270,041,279,110 points. Full House (20 uses, 2,040,267,820,353) was an early Training target, but it did not own the late game. Left Plays can build Charge, reroll, bank Treasury progress and set up a finish.

At R95 A2666, 30 natural PIPS became 2,558 final PIPS. 2,558 × 12,488.5 × 22 × 64,000 = 44,979,380,864,000. On a cloned board with Charge off the package was 2,044,517,312,000. With that Hand reset to I alone it was 25,211,648,000. Both estimates include other multipliers. Never add these marginal losses. Across ordinary packages 23 changed when disarmed. The alternatives file preserves exact totals per input. The benefit of Training measured this way excludes how much could have been bought instead.

Basic levels, Bonus and Bootleg improve the PIPS that later effects amplify. Kingpin copies the running subtotal including itself, so placement matters. In R5 there were 13 Kingpin, 25 Bootleg, 33 Tank and 230 Golden activation records, 105 Hitchhiker and 66 Double Time extra occurrences, and seven Jumping Bean Free Plays. These are different units. Tank was explicitly deployed 16 times. No evidence of an infinite renewal. Repeated same-side Training changed 634 levels in R5 while 67 combines changed physical identity. Strong mechanical variety can coexist with a repetitive decision loop. Keep positional synergies.

## Most frequently scored equipment forms
"""+table('Components|Scoring Dice entries',comb.most_common(24))+'\nIndividual IDs, movement, effects, package alternatives, retriggers and every scoring factor are in the machine tables. Physical IDs are run-local.')
write('economy',"""# What was spendable

Gross and spending are engine lifetime counters. Adjustment is ending wallet less gross plus spent, verified against the step ledger. Openings start empty. The −25, −42 and −18 Gold differences match the abandoned Mint credits and the Archive attempt (15 Archive plus 3 Golden). R4 also loses ten provisional Foundry Temper. These are reversals, not missing payments.
"""+grid('economy')+"""
R4 bought healing for 25, trained for 34, invested 35 and spent 20 at the Merchant. Final 25 includes rollback, not a guaranteed chance to purchase while losing. R5 earned 951 Jackpot, 910 Interest and 575 Quest Gold. Together 2,436 of 4,297. Interest supplied almost as much as the headline Die. Training (1,362) and Flames (1,470) consumed 2,832 of 4,191. The remaining 88 understates liquidity because the player repeatedly converted income into power. Temper had a real sink (614/703 spent). Phase 6A saw only 48 Interest across 16 clears. Different length and builds preclude a causal price comparison.

## Treasury

Each success also earns 15G and 2T. Bonus is the mechanic receipt in Gold except Foundry in Temper. Gold live is included in bonus where applicable. Never sum those columns. Archive pays 5 per distinct unused marker, Mine 5 per two physical Dice, Mint per manual Left roll (1/3/5/10/15), each capped at 25. Foundry pays one per distinct manual Hand. Bank pays 5–25 for the first Right Hand thresholds, later Rights quartered. Tax and Vault settle the remaining 25 reserve after five per Right or paid reroll respectively. Two Vault perfect reserves and both Bank maxima in R5 illustrate how strong finishes bypass some tradeoffs. Mint later paid 0, 3 and 7 in R5 despite dominance. The mechanic can be ignored. At the beginning it competed with survival. The receipt cannot establish whether a player saw the particle.
"""+grid('treasuries')+"""
## Merchant

Asterisk denotes specialty. Regular 10/20/35/50 vs 8/16/28/40. Arrivals and refreshed generations are separate exposures. Purchase rows show post-transaction balance. A4's counterpart R4 bought Tax Evasion. R5 took discounted Rewinder, Clone Machine, Playbook and Cherry Bomb, also choosing regular Items over specials. This is evidence of use, not a measured demand curve. Fairy cost 20 at A361, activated A661. Test 25 against healing abundance before repricing. Merchant decisions competed with more frequent training. Phase 6A's Item criticism survives as a question of relative utility.
""".replace("A4's counterpart R4","R4")+grid('merchant')+grid('items'))
write('flames',"""# Gifts, realized use and tradeoffs

R4 chose Lowball over Punch Card and Full of Grace. It triggered 19 times and still did not prevent death. R5 turned every one of 15 gifts into a Bonfire. An activation can generate Charge, provide a factor or do nothing useful at cap. Factors below count matching recorded source instance and type. The peak is a multiplier, not a share. R5 spent 1,470 actual Gold and used a 30-point Firewood credit. Each Bonfire contributed 10 Temper. R4 spent 35. The duplicate history event is investigated separately.
"""+grid('flames')+grid('evaluations')+"""
R5 encountered anonymous discovery at C1, a power assessment at C2 and subsequent returns, then took three Deals after C5, C10 and C13. The path to ×64,000 is a permanent force multiplier. Seven claims are recorded below with growth. R5 generated about 214.50 Charge units, used 184.74 and ended at ×3.125. These running additions include cycles and resets. Momentum triggered 134 times, Three’s Company five. The former appeared twice with different exposure. The latter still reached ×9. Rewarding rare, memorable finishes can justify low frequency.

Punch Card was passed over three times and Epinephrine once. There is no observed sustained benefit or evidence of staying on one Heart intentionally. Full of Grace passed over, no basis here to rate its rescue. No observed All In, Double or Nothing, Quicken or Flurry strategy. The disappearing investment issue concerns agency after one click, even where accounting is exact. Preserve distance at discovery, review the request for silent eyes separately from making the Inferno speak.
""")
write('battles',"""# Competitive pressure

All 17 Kings lost. R4 beat Horatio 177–119 by exhaustion after two reversals. R5 won every King and all four Police and two Enforcer fights by Knockout. All six additional encounters used full reference distance. No home Last Stand or successful enemy recovery, counterattack, tie or stalemate. The opponent took Last Stand actions in all 22 Knockouts. Four allied encounters included a teaching intervention. Ally totals are distinct from human records. One player's 17 wins are not an estimate for all players.

In Phase 6G.4, the policy lost 49/208 and saw signatures in 115/159 eligible battles. Here 5/15 eligible Kings used their signature. Horatio at R18 reached 2,162 with Small Straight, above the 2,112 zone in one attack. The home lead absorbed it. Magnus and Molder also found theirs. Reginald receives tribute. His large final Score overstates his independent attacks. Some Kings never had time to build a combination. Inspect the command ledger before interpreting unused signatures as poor AI.

R5 C1–3 all had reversals. After that only C14 reversed. C4 and C9 ended in two turns. R78 still required 18 turns despite a decisive finish. Do not infer idle time or a mathematically locked result from the last change of leader. A 90–110% reference target would often exceed three entire zones and is unsafe as an opening attack target. First study independent output and real opportunities to answer. No evidence supports matching the player's build.
"""+grid('battles')+'\nSee duels.md for each action, AP, Trial, equipment, lead and recovery state.')
write('quests',"""# Character paths

Chapter 1 has no Quest. R4 accepted Hunter but lost before settlement. R5 had an opening opportunity in all 15 subsequent Chapters including the Hexer at R37. Thirteen accepted contracts from 14 offers resulted in seven completions, four unsuccessful returns and two explicit refusals at delivery. One Caravan offer declined. Consecutive presenters did not repeat. Favor and Growth are reconstructed internals. Whether the player noticed changes is unknown.
"""+grid('quests')+"""
Wanderer Pair teaching finally succeeded in C8 and guaranteed assistance. No evidence here for full graduation. Collector still paid 25 and 15 on unsuccessful outcomes. Caravan's two deliveries paid 80 each. Hunter returned 375 across four Chapters with item allowances in addition. Cartel refusals led to Enforcer battles, both won. Police detected four times and all four went to combat. A powerful build may discount the cost of refusing. There is no matched surrender path. The Hexer replaces one contract opportunity. Merchant offers are in economy. Do not infer unseen alternatives from realized outcomes.
"""+grid('growth'))
write('maps',"""# Geography and damage

Reconstructed from seed, Chapter, Kingdom and canonical evidence. Coordinates run from bottom left to top right. Digits are destination damage 0–3. Unreached slots are zero, never count them as undamaged clears. A final destination need not be displayed again. Ambient Treasury and Guardian gradients are independent of damage. The roughly twenty grouped outlines, 120% light and 1.2-second dashed travel are the adopted presentation, not telemetry of attention.
"""+grid('maps')+"""
R5 reaches predominantly severe damage, unlike Phase 6A. This is a saturation question. Once every stop has the same fire, progression stops being readable even if the mechanics differ. N020 notices icons and asks for square sparks. Compare one anchored plume to the existing icon on the same route at similar brightness. Keep a static silhouette for reduced motion. No new complaint establishes poor routing or validates the old density concern.
""")
(p/'tables.json').write_text(json.dumps({k:[dict(zip(headers[k].split('|'),v))for v in rows]for k,rows in bundle.items()},ensure_ascii=False),'utf8')
