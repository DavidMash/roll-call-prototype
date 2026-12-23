"""Generate evidence tables from private local evidence. No network or game writes."""
import collections, json, pathlib, datetime, hashlib, re, html, math
from decimal import Decimal as D
p=pathlib.Path('artifacts/phase-6a')
d=pathlib.Path(__file__).parent
assert hashlib.sha256((p/'archive.json').read_bytes()).hexdigest()=='70e9b055ef418715aefcf405185dc89e96f6fca1644c054016034e44c184bb31'
a=json.loads((p/'archive.json').read_bytes(),object_hook=lambda x:int(x['$rollCallBigInt']) if '$rollCallBigInt' in x else x)
n=json.loads((p/'notes.json').read_bytes())[0]['results']
t=[json.loads(x) for x in (p/'trace.jsonl').read_text().splitlines()]
c=a['chunks']
assert len(t)==len(c)==476 and len(n)==20
x=[z['action'] or {} for z in c]
es=[(z['ordinal'],e) for z in c for e in z['events']]
def events(k):return [(i,e) for i,e in es if e['kind']==k]
def write(f,s): (d/(f+'.md')).write_text(s.strip()+'\n',encoding='utf8')
def tbl(header,rows):
 return '\n'.join('| '+' | '.join(map(str,r))+' |' for r in [header.split('|'),['---']*len(header.split('|')),*rows])+'\n'
def fmt(v):return re.sub('([a-z])([A-Z])',r'\1 \2',v.replace('_',' ')).title().replace('Three Kind','Three of a Kind').replace('Four Kind','Four of a Kind').replace('Five Kind','Five of a Kind')
def tm(ms):return datetime.datetime.fromtimestamp(ms/1000,datetime.timezone(datetime.timedelta(hours=-5))).strftime('%H:%M:%S')
def dice(arr):return ', '.join(str(k)+' '+('+'.join(map(fmt,v)) or 'plain') for k,*v in arr if k!=None) or '—'
def training(r):return ', '.join(fmt(k)+' '+str(v) for k,v in r['handLevels'].items() if v>1) or 'base'
def ratio(v,g):return f'{D(v)*100/g:.2f}%'
def ch(r):return (r-1)//6+1
def side(h):return 'Left' if h in 'ones twos threes fours fives sixes chance'.split() else 'Right'
def val(e):return e['score']['awarded']
H=events('hand_scored')
matches=[];rows=[];build=[];performance=[]
for (start,u),(end,f) in zip(events('round_attempt_started'),events('round_attempt_finished')):
 r=f['round'];k=ch(r);battle=r%6==0
 if battle:start=next(i for i in range(end-30,end) if x[i].get('op')=='enter')
 g=f['target'];v=f['score'];lab=f"{k}.{(r-1)%6+1} / {r}.{f['attempt']}"
 hs=[e for i,e in H if start<=i<=end];high=max(hs,key=val)
 nroll=sum(z.get('command',{}).get('action',z).get('type')=='MANUAL_REROLL' and z.get('command',{}).get('participantId','human')=='human' for z in x[start:end+1])
 rr=t[end]['manualRerollsRemaining'] if f['outcome']=='cleared' else 0
 acts=[z['itemType'] for i,z in events('item_lifecycle') if start<=i<=end and z['transition']=='activated']
 name={3:'Archive',6:'Horatio',9:'Mint',12:'Magnus',15:'Tax Office'}.get(r,'Ordinary')
 b=t[start];z=t[end]
 matches.append([lab,start,end,v,g,len(hs),nroll,name])
 rows.append([lab,name,f'{start}–{end}',g,v,ratio(v,g),v-g,len(hs),nroll,rr,fmt(high['hand'])+' '+str(val(high)),z['gold']-b['gold'],z['temper']-b['temper'],str(f['livesBefore'])+'→'+str(f['livesAfter']),','.join(acts) or '—',f['outcome']])
 build.append([lab,dice(b['roster']),dice(b['storage']),training(b),', '.join(fmt(y['type'])+' '+str(y['investedGold']) for y in b['flameSlots'] if y) or '—'])
for group in [1,2,3,0]:
 sub=[m for m in matches if m[7]=='Ordinary' and (not group or m[0].startswith(str(group)+'.'))]
 wins=[v for v in sub if v[3]>=v[4]]
 performance.append([group or 'All',len(sub),len(wins),sum(z[5] for z in wins),f'{D(sum(z[5] for z in wins))/len(wins):.2f}',sum(z[5]==1 for z in wins),sum(z[6]==0 for z in wins),sum(z[3]*10<=z[4]*11 for z in wins),sum(z[3]*2>=z[4]*3 for z in wins),sum(z[3]>=2*z[4] for z in wins)])
write('statistics',"""# Every attempt

Chapter.local / global.attempt. C1 Clockwork, C2 Militant, C3 Corrupted. Each displayed Goal equals the final engine target. For Kings this is the symmetric End Zone and Reference Goal. Their percentage and difference below compare personal output to that reference only. They won by comparison with the opponent. All 155 recorded human Hands were manual. No Free Plays or scorecard resets. Rerolls count declared actions, including Flywheel. Left is unused ordinary charges at settlement or zero at Bust before rollback. See battles.md for opposing rerolls. G/T are net wallet changes through resolution before Camp. Bust income was reversed. Time per attempt was not logged.

"""+tbl('Round|Type|Actions|Goal|Score|Ratio|vs goal|Hands|Rolls|Left|Peak|G|T|Hearts|Item|Result',rows)+"""
## Ordinary only

Close means up to 10% over, big means at least 50% over. Counts after wins refer only to successful attempts. These are descriptive cutoffs.

"""+tbl('Chapter|Attempts|Wins|Hands won|Mean|First Play|No reroll|Close|Big|Double',performance))
with (d/'statistics.md').open('a',encoding='utf8') as f:
 f.write("""
## How fast did the target move?

src/game/config.ts and goals.ts use 100 × 1.26^(6 × (Chapter − 1)), then local factors 1, 1.5, 2, 2.5, 3 and 4, applicable encounter modifiers and display-friendly rounding with adjacent Goal checks. Each Chapter base is multiplied by exactly 4.001504141376. The first targets went 100 → 400 → 1,600. At local Round 5 the targets went 300 → 1,200 → 5,000. The best observed attempt at each scored 550 → 1,218 → 4,966, shrinking from 183.33% to 101.50% to 99.32%. The first Chapter surplus did not persist.

The sharpest sustained squeeze was the 17, 18 and 15-point margins in consecutive nonbattle attempts R10, R11 and R13. Then the same nine-Hand count produced 1,119 and 2,547 on successive R14 attempts. The latter included a 1,519 Full House and full Third Rail. Neither randomness nor the investment can be isolated from those two attempts alone. R16 needed twelve Hands. No clear doubled the target. This run was approaching the limits of a five-Die board, but the alternate R17 clears disprove a hard progression wall here.

Overall 16 clears, three Busts across 19 attempts. All three Treasuries cleared in 24 Plays (8.0 mean). All three Busts were ordinary, 3/14 ordinary attempts, concentrated in C3. Human Hands totaled 45, 44 and 66 by Chapter. No continuous series of identical one-action wins. A repeated Full House plan emerged even as the surrounding play stayed consequential.
""")
write('loadouts',"""# Attempt entry boards

Physical IDs precede abilities. Empty effects are original plain Dice. Suffixes give levels. Training lists values above I. Flame amounts are invested Gold. Guardians use the prepared Camp board. See timeline for Items.

"""+tbl('Round|Roster|Storage|Training|Flames',build))
groups=collections.defaultdict(list)
for i,e in H:
 for k in [e['hand'],side(e['hand']),'Total']:groups[k].append(e)
def handrow(k):
 h=groups[k];return [fmt(k),len(h),sum(map(val,h)),ratio(sum(map(val,h)),sum(map(val,groups['Total']))),max(map(val,h)),sum(e['round']%6==0 for e in h)]
handtable=tbl('Hand|Plays|Score|Share|Peak|In battle',[handrow(k) for k in ['Total','Left','Right']+sorted(set(groups)-{'Total','Left','Right'},key=lambda k:-sum(map(val,groups[k])))])
def selected(fn):return [(i,e)for i,e in H if fn(i,e)]
pips=collections.Counter()
for i,e in H:
 for u in e['pipsContributions']:pips[u['source']]+=u['amount']
activations=collections.Counter(e['dieType'] for i,e in events('special_die_activated'))
print(handtable,performance,pips,activations)
print('occurrences',sum(len(e['scoreOccurrences']) for _,e in H),sum(len(e['selectedDice']) for _,e in H))
print('max plays',max(v[5] for v in matches))
print('times',[(tm(q['created_at']),q['latest_action_id']) for q in n],tm(1797983702717),tm(1797987821580))
prices=[]
for i,z in events('shop_offers_presented'):
 if z['pool']!='dice':continue
 offers=z['offers'];bought=[y['transaction']['dieType'] for _,y in events('shop_transaction') if y['transaction']['type']=='dice_purchased' and y['transaction']['shopVisitId']==z['shopVisitId']]
 prices.append([i,z['round'],t[i]['gold'],', '.join(fmt(o['contentId'])+' '+str(o['price']) for o in offers),sum(o['price']<=t[i]['gold'] for o in offers),','.join(map(fmt,bought)) or '—'])
flows=[];decisions=[]
for k,(st,en) in enumerate([(0,122),(122,295),(295,475)],1):
 inc=collections.Counter();sink=collections.Counter();tem=collections.Counter()
 for i in range(st+1,en+1):
  y=t[i];prev=t[i-1];delta=y['gold']-prev['gold'];typ=x[i]['type']
  for e in c[i]['events']:
   if e['kind']=='temper_changed':tem[e['source']]+=e['amount']
   if e['kind']=='shop_transaction' and e['transaction']['type']=='round_payout':
    u=e['transaction'];inc.update(u['sources']);delta-=u['total']
  if delta>0:inc[{'SELL_DIE':'sale','SETTLE_QUEST':'quest'}.get(typ,'board')]+=delta
  if delta<0:sink['rollback' if typ in ('PLAY','MANUAL_REROLL') else typ]-=delta
  if typ in ['TRAIN_HAND','MERCHANT','BUY_DIE','CONFIRM_FORGE','ACTIVATE_ITEM','SELL_DIE','STOKE_FLAME','SETTLE_QUEST','CHOOSE_SPECIAL_OFFER']:
   what=typ
   if typ=='TRAIN_HAND':what='Train '+fmt(x[i]['hand'])+' '+str(y['handLevels'][x[i]['hand']])
   if typ=='STOKE_FLAME':what='Stoke '+fmt(next(v['type'] for v in y['flameSlots'] if v and v['instanceId']==x[i]['flameInstanceId']))
   if typ=='MERCHANT':what='Merchant '+x[i]['decision']['kind']
   for e in c[i]['events']:
    q=e.get('transaction',{})
    if q.get('type')=='dice_fused':what=q['operation']+' '+str(q['ingredientIds'])+' → '+str(q['resultId'])+' '+'+'.join(fmt(z['type'])+str(z['level']) for z in q['effects'])
    if q.get('type')=='dice_purchased':what='Buy '+fmt(q['dieType'])+' #'+str(q['dieId'])
    if e['kind']=='item_lifecycle':what=e['transition']+' '+fmt(e['itemType'])
   decisions.append([i,k,what,y['gold']-prev['gold'],y['temper']-prev['temper'],y['gold'],y['temper']])
 print(k,inc,sink,tem,sum(inc.values()),sum(sink.values()))
 assert t[st]['gold']+sum(inc.values())-sum(sink.values())==t[en]['gold']
 flows.append([k,t[st]['gold'],sum(inc.values()),sum(sink.values()),t[en]['gold'],t[st]['temper'],t[en]['temper'],max(r['gold'] for r in t[st:en+1])])
print('affordable',sum(v[4]for v in prices),len(prices),sum(v[4]==3 for v in prices))
write('transactions',"""# Camp and transaction evidence

Opening shelf affordability checks individual prices at presentation. It does not assume all three can be bought together or that every card was inspected. A later sale can fund a purchase.

"""+tbl('Action|Round|Gold|Dice offers and prices|Affordable|Bought',prices)+'\n## Decisions\n\n'+tbl('Action|Chapter|Decision|ΔG|ΔT|G|T',decisions))
write('tables','# Human scoring and resource totals\n\nAll attempts including Busts.\n\n'+handtable+'\n'+tbl('Chapter|Start G|In|Out incl rollback|End G|Start T|End T|Peak G',flows))
print('charged',[(i,val(e),t[i]['unarmed'])for i,e in H if e['score']['finalXMult']!=1])
assert sum(z[6] for z in matches)==49 and all(e['playSource']=='manual' and e['score']['handMult']==e['score']['finalMult'] for i,e in H)
assert sum(val(e) for i,e in H)==27347
assert sum(v[3] for v in matches)==29347
assert all(sum(z['amount'] for z in h['pipsContributions'])==h['score']['finalPips'] for _,h in H)

issues="""01a|P2|Flow|Treasury reveal arrives before preparation|App.tsx 179,541 and engine.ts 1131 gate the prior Shop. A21,157,360 dismissed the preview before R3,9,15. Intended early planning costs context.|Move the full beat to arrival. Keep a compact Camp rule link|Arrival only loses preparation information|M/Y
01b|P1|Flow|Trial reveal interrupts Camp|A78 and 219 dismissed before the final Camp. The King later introduces the battle again. Two independent gates repeat the setup.|Keep one King entrance with the live rule and preserve inspection in Camp|Moving both sequences later stacks delays|M/Y
02a|P1|Clarity|Earned Treasury money feels disconnected from play|R3 A38 paid 15 base plus 5 Archive bonus on clear. treasuries.ts records bonus separately. Immediate spendable income would change Bust, interest and resource effects.|Show each gain at the source in a pending Treasury subtotal|Immediate wallet credit requires economic and rollback redesign|M/Y
02b|P2|Clarity|Summary repeats earnings|RoundSummaryScreen.tsx 28–37 lists guaranteed and bonus separately. Currently this is the actual settlement receipt.|Collapse to one paid total with breakdown on demand|Removing totals entirely makes verification harder|S/Y
03a|P2|Flow|Merchant lacks an entrance beat|MerchantScreen.tsx 79–88,172–177 starts a 1050 ms pose and greeting inside the shop. A60 had no separate scene. Presence is easy to miss.|Use a single skippable arrival attached to the existing transition|Standalone modal adds another stop|M/Y
03b|P1|Visual|Farewell cannot be read comfortably|A62 leaves. App.tsx 89–94,533 removes the farewell after 750 ms regardless of reading progress. Explicit timer confirmed.|Remove the timed reading requirement|A longer fixed wait still excludes slow readers|S/Y
03c|P2|Design|Outro seems unnecessary|A62,218,395 all leave through the same path. The message is cosmetic, with no choice.|Cut routine exits and keep purchase feedback in the shop|Removing every reaction can weaken personality|S/Y
03d|P1|Pacing|NPCs take too many lines|MerchantScreen.tsx 175–177 exposes more greeting lines. A63 was already back in Camp. No record of which lines were read.|Default to one line per beat across encounters|A rigid one-line limit risks concealing obligations|M/Y
04a|P2|Balance|Items compete heavily for Gold|merchant.ts 32–35 prices tiers at 15/30/45/60. Whistle took 30 of 38. A394 spent 45 of 46. The middle visit had 49 and no purchase. Intended tradeoff, real liquidity pressure.|Test modest reductions only against matched shelves|Broad cuts could crowd out Dice and remove scarcity|S/Y
05a|P1|Flow|King intro can replace the dedicated Trial reveal|A79 follows the second preannouncement. A85 starts Horatio. This refines N01b and should take precedence over moving both scenes.|Consolidate the reveal and keep optional Trial inspection|Removing rule access penalizes preparation|M/Y
06a|P1|Clarity|End of battle feels abrupt|A107 and A261 finished by opponent exhaustion below both End Zones. battle.ts 309–332 settles immediately. BattlePreview.tsx 1215 marks team exhaustion but offers no equivalent advance cue here.|Name the exhausted participant and state why the leader won in the existing outcome transition|Predictive warnings can be wrong before optional actions settle|M/N
06b|P2|Visual|A banner or board flash might signal the finish|The observed path bypassed Knockout effects. BattlePreview.tsx 612,1578 distinguishes the outcome. No video of the last frame.|Use a short text cue with an accessible announcement|A flash alone misses reduced-motion and nonvisual users|S/Y
07a|P1|Pacing|Repeated request for one-line NPC dialogue|A118 opens ChapterInferno.tsx 14–35. Its array and Continue control permit several beats even with Skip. Repeat signal strengthens N03d.|Keep one premise and the choice visible|Skip alone still makes readers hunt for necessary rules|M/Y
07b|P1|Design|Inferno speaks directly despite expected distance|ChapterInferno.tsx closings and FlameSelectionScreen.tsx 39 address the player directly. Authored behavior confirmed, prior narrative intent unresolved.|Decide whether the Inferno is impersonal before rewriting|Keeping direct speech retains personality but conflicts with the expected tone|S/Y
07c|P2|Flow|Speech should precede identity|ChapterInferno renders eyes and title with dialogue. QuestEncounter.tsx 138 also presents the speaker in CharacterStage. Existing order varies.|Use the line before the reveal on first meetings where identity is not needed yet|Withholding identity on repeat visits can impede quick decisions|M/Y
08a|P1|Clarity|Gift screen has competing flavor and instructions|A119 displays Minigun, Box Set and Full of Grace. FlameSelectionScreen.tsx 38–46 stacks the title, direct address and Ember instructions before choices.|Lead with the choice and one investment rule|Moving all instructions into help hurts first-use comprehension|S/N
08b|P2|Visual|Inferno eyes compete with the choices|The conditional eye block is mounted in gift mode at A119 and A292. No viewport telemetry to quantify displacement.|Keep eyes in the reveal, reclaim the selection space|Removing all identity cues can detach the gift from its giver|S/Y
08c|P1|Clarity|Individual Flame text is hard to compare|flames.ts and effectDescriptions.ts convey trigger, scaling and sometimes future payoff. Box Set never paid. That does not establish misunderstanding.|Use comparable trigger, current benefit and growth preview rows|Overcompression may hide first-Play or side limits|M/N
09a|P1|Clarity|Stoking asks for too much reading|A120 has 15 Gold and untouched Box Set. ChapterInferno.tsx 37–53 shows two effect descriptions around the slider and a 100G denominator.|Replace repeated prose with a compact change preview|Icons alone would obscure the cost|S/N
09b|P1|Interaction|What the investment represents is unclear|A121 puts 5 into Box Set. The selector starts at 1. Current investment, chosen spend and capacity are different concepts. Existing responses are correct.|Label spend, remaining wallet and before/after effect explicitly|A generic progress bar can imply guaranteed payoff|M/N
10a|P1|Clarity|Cargo descriptions read like technical specifications|At A136 all three Cargo Dice were stored. cargoCopy.ts 5–21 explains level formulas, forging and exceptions together. Most urgent information was safe storage and delivery liability.|First show this Die’s current restriction and delivery risk|Hide neither the permanent break nor the Left Hand risk|S/N
10b|P2|Clarity|Technical copy is a wider readability pattern|The note spans Cargo and general text. Repeated numeric rules in cargoCopy and Flame selection share the same structure.|Review in context, keeping advanced detail expandable|Blanket shortening can remove important exceptions|M/N
11a|P1|Clarity|Mint rule is difficult to parse|A157 preview. treasuries.ts 23–25 describes an extra equipped Die after manual Left Hands plus five payout ranges and a cap. R9 earned 17.|Lead with the action and result. Put the payout lookup underneath|Hiding the face schedule makes deliberate planning harder|S/N
11b|P1|Clarity|New text needs an editorial review|A158 is the fourth text-related screen family called out. No basis to label every tooltip bad.|Prioritize the observed journey, then review shared terminology|A global rewrite before retest could lose precision|M/N
12a|P1|Clarity|Mint earnings need in-Round feedback|A165 follows two manual Left Hands. Four triggers ultimately paid 17. At this exact action ID 8 appeared in slot 3. See I01 in experience.md. Three Golden awards were separate. effects.ts 4765 and RoundSummaryScreen defer the Treasury payout.|Show a provisional gain with the extra roll and cap progress|Direct credit can double-pay if settlement remains unchanged|M/Y
13a|P3|Clarity|Guaranteed Gold and Temper labels feel clumsy|A175 follows 15 base Gold, 2 Temper and 17 bonus Gold. EncounterBonus.tsx and RoundSummaryScreen.tsx repeat guaranteed wording.|Use Treasury base and Bonus with on-clear condition|Base alone may imply payout even on failure|S/N
14a|PRESERVE|Positive|Map is enjoyable|A191 occurs immediately after travel to R10. WorldMap.tsx uses six destinations with a progressive path. The note does not isolate which element was liked.|Preserve the route and visual identity while comparing variants|Large redesign could lose a successful moment|S/N
14b|P2|Visual|Decorations feel numerous|worldMap.ts 129–135 caps placements at 32. This Riverside map places 30 groups, each potentially several shapes. Density is real, clutter is perceptual.|Compare a lower density on the same seed|Too few features can erase the rationale for detours|S/Y
14c|P2|Visual|Try larger scenery|WorldMap.tsx 85–110 draws groups on the same square viewBox. Screen size is unknown. Larger shapes were a proposal, not a tested result.|Scale selected landmarks after reducing count|Blind enlargement could overlap routes or labels|S/Y
14d|P2|Perception|Route does not read as a 9×9 grid|worldMap.ts 68 has 81 points. WorldMap.tsx 41,185–190 uses 72 + 52x and inverted y. Militant starts with two five-unit runs and uses only five x values. Geometry passes, visual legibility remains open.|Review this seed at actual phone size and compare silhouettes|A visible grid would add clutter and undermine geography|S/Y
15a|P2|Flow|Separate the Merchant greeting from shopping|A217–218 opened and left without buying. The introduction shares the shelf. A220 was already past it.|Combine greeting with arrival, without extra mandatory input|A new scene could slow repeat visits|M/Y
15b|P2|Interaction|Keep the normal shop header while browsing|App.tsx 506 suppresses TopHud for Merchant. MerchantScreen mounts eyes and speech in the store. Intentional layout divergence.|Retain familiar resource and menu anchors after greeting|Duplicate wallet indicators could disagree during transfers|M/Y
16a|P1|Interaction|Battle UI breaks familiar conventions|A265 follows Magnus. BattlePreview.tsx implements a separate action surface from RoundScreen.tsx. Different turn constraints explain some divergence.|Audit the same tasks side by side and reuse control conventions|Removing battle-only ownership locks would permit invalid input|M/N
16b|P1|Interaction|Hamburger behaves differently|BattlePreview.tsx 924,1007 opens its own modal with pause and inspection gates. App supplies ordinary menu behavior. No click log identifies the exact failed expectation.|Match common actions and return behavior, preserving pause|Offering incompatible run actions mid-turn risks state loss|M/N
16c|P1|Interaction|Reroll behaves differently|RoundScreen.tsx 201,319 handles selection, Magic and cost. BattlePreview.tsx 537,1603 adds AP and observed-board locks. Three human rerolls accepted in each match. No rejected input record.|Align label, cost and disabled reason. Keep AP and charge rules|Identical wording could hide the extra AP cost|M/N
17a|P1|Clarity|Caravan return screen is overloaded|A264 reviewed all three physical Dice for 60 Gold. CaravanDelivery.tsx and QuestEncounter.tsx mix dialogue, selection and settlement. No forged extras here.|Compact the complete case to due, returning and payout|Removing review can destroy attached components unintentionally|M/N
17b|P1|Flow|No readable thank-you before reward|QuestEncounter.tsx 107–121 sets a completion reply for Collector but no equivalent successful Caravan reply. A265 goes directly to specialOffer. Missing acknowledgment confirmed.|Use existing reward header for a short receipt|A separate modal would worsen pacing|S/Y
17c|P1|Pacing|Transition is too fast to know what happened|Exit pose begins after 350 ms and submits at 1250 ms, both zero with reduced motion. Exact playback preference unknown.|Keep confirmation visible while the reward is chosen|Longer timers still disappear and penalize repeat visits|S/N
18a|OBSERVE|Balance|Epinephrine looks poor value|A292 offered it with three Lives. flames.ts 487 requires exactly one at Round start and first Play. First eligible Play would have been A457. Never owned.|Clarify the trigger and test last-Heart openings on more builds|Buffing a rare forced condition can reward staying at one Life|S/Y
18b|OBSERVE|Design|Consider ×3 across all Hands|Only one qualifying attempt. Matched arithmetic in scoring.md suggests a large increase even after removing Charge. Duration and investment curve need approval.|Test separately before changing availability or multiplier|An all-Round factor rewards deliberately losing Hearts|M/Y
19a|P1|Confirmed presentation defect|Investment page disappears before coins finish|A294 moves 45 Gold to Third Rail. engine.ts 1646 changes to closing immediately. CurrencyTransfers.tsx 70–79 excludes STOKE_FLAME from delayed target handling. ChapterInferno replaces the slider in that render. No missing money.|Keep the destination mounted through landing with skip and reduced-motion snap|Delaying the transaction itself risks duplicate spend on reload|M/N
20a|P1|Pacing|Combined additions create friction|475 commands and 44 battle turns. N03,07,08,09,16,17 pinpoint switches. Overall elapsed time includes writing feedback.|Consolidate repeated reveals and test one Chapter with novice and returning players|Cutting thinking time is different from removing repetition|M/Y
20b|P1|Usability|Build feels unfinished|Confirmed farewell timer, transient investment target and missing completion receipt support this judgment. No evidence of ledger corruption.|Prioritize transition continuity and familiar controls|Cosmetic fixes alone may miss cognitive load|M/N
20c|P1|Pacing|Many things happen too quickly at once|A261–266 bundles outcome, summary, settlement, review, reward and Camp. Time between clicks is unmeasured.|Leave key results visible into the next decision|Extra pauses or persistent HUD text would worsen the problem|M/N
20d|PRESERVE|Positive|Battles could be a good addition|Two distinct human restrictions, two clear wins and a request for better closure. Positive potential rather than endorsement of every turn.|Keep the differential and tactical rules during polish|Removing comparison wins would change both observed results|S/N"""
items=[line.split('|') for line in issues.splitlines()]
assert len(set(z[0] for z in items))==len(items)==45
feedback="""# Feedback evidence and coverage

These are the original submissions in server order. Spelling is unchanged. Each lettered finding inherits the quote, time, screen and action directly above it. Numbers refer to global Rounds. The note anchor identifies reporting time, which may follow the underlying event. File names without paths are under src, src/game, src/components or src/dev. See recommendations.md for work order, benefit and approval.

Confidence concerns the diagnosis. High means source or replay establishes the behavior. Medium means an interpretation or design hypothesis. No event log can disprove a reading or pacing complaint. Intended means authored by current code, without implying design approval.

"""
coverage=[];work=[]
impact={'Flow':'Players crossing this transition','Design':'Players learning this rule','Clarity':'Especially new or returning readers','Pacing':'Readers and repeat players','Perception':'Especially small screens','Interaction':'Players switching contexts','Visual':'Readers and motion-sensitive players','Usability':'Campaign players','Positive':'Campaign players','Balance':'Players with similar resources','Confirmed presentation defect':'Players using animated transfers'}
for j,q in enumerate(n,1):
 tag=f'{j:02}'
 anchor=('A'+str(q['latest_action_id'])+' · R'+str(q['round'])+' · '+q['screen']) if q['round'] else 'Overall'
 feedback+=f"## N{tag} · {tm(q['created_at'])} ET · {anchor}\n\n> {q['body']}\n\n"
 ids=[]
 for key,priority,kind,title,evidence,response,risk,eff in items:
  if not key.startswith(tag):continue
  ids.append('N'+key)
  confidence='Medium' if key in '03d 04a 07b 07c 08c 09b 10b 11b 14a 14c 15a 16b 16c 18a 18b 20a 20b 20c 20d'.split() else 'High'
  intended='Transition defect' if key=='19a' else 'Intent unclear' if key in ['07b','17b','20b'] else 'Authored behavior, reception subjective'
  feedback+=f"### N{key} · {title}\n\n{priority} · {kind} · {confidence} confidence · {intended}. {impact[kind]}.\n\n{evidence}\n\n**Response** — {response}. {risk}.\n\n"
  work.append([priority,'N'+key,title,response,risk,eff])
 coverage.append(['N'+tag,anchor,', '.join(ids),len(ids)])
 assert ids
write('notes',feedback+'## Coverage · 20 submissions, 45 observations\n\n'+tbl('Source|Reported at|Investigations|Count',coverage))
write('priorities',"""# Action index

Use each ID to look up the original observation, supporting evidence and source in notes.md. Sorted by delivery group, then source number. Repeated IDs from separate notes are evidence for one change, not separate tickets. S = isolated copy/style, M = coordinated components or testing. Y needs design approval, N fits existing semantics. No changes authorized in this report.

"""+tbl('Priority|ID|Problem or strength|Response|Alternative or risk|Size/approval',sorted(work,key=lambda v:['P1','P2','P3','OBSERVE','PRESERVE'].index(v[0]))))
battle=[]
for i,y in enumerate(t):
 if 'b' not in y:continue
 b=y['b'];cmd=x[i]['command']['action'];grp=1 if i<200 else 2
 battle.append([grp,i,b['turn'],b['id'],fmt(cmd.get('hand',cmd['type'])),(b.get('rule')or{}).get('requestedSection','—'),int(b['after'])-int(b['score']),b['after'],b['rem']])
write('turns',"""# Reconstructed battle actions

One AP available and spent on every row. Score is personal after the command. Rerolls are ordinary charges before acting. Side is the current human Pendulum request, when applicable.

"""+tbl('Chapter|Action|Turn|Actor|Command|Side|Added|Score|Rerolls',battle))
cases=[]
for i,h in H:
 if h['round']<13:continue
 z=t[i];q=h['score']
 cases.append([i,h['round'],fmt(h['hand']),q['finalPips'],q['finalMult'],q['finalXMult'],val(h),z['unarmed'],z['base'],z['plain']])
write('contrasts',"""# Matched Chapter 3 Hands

Three independent local engine replays of each recorded selection. Disarm only, reset just that Hand to Training I, or remove Basic effects from this board. No future plays included. Columns are alternative scores and cannot be added together. Factors are recorded numeric metadata. Awards are the engine’s integer results.

"""+tbl('Action|Round|Hand|PIPS|MULT|XMULT|Actual|Disarmed|Training I|No Basic',cases))
print('hypothetical 3x',sum(int((D(v['rawNoRail'])*3).to_integral_value(rounding='ROUND_HALF_UP')) for v in t if 'rawNoRail'in v))

# Local reading copy. Escape text before interpreting the small Markdown subset.
pages='README notes timeline statistics scoring economy battles quests experience recommendations methodology turns tables loadouts transactions contrasts priorities'.split()
def inline(line):
 line=html.escape(line)
 line=re.sub(r'\*\*(.*?)\*\*',r'<strong>\1</strong>',line)
 line=re.sub(r'`([^`]+)`',r'<code>\1</code>',line)
 line=re.sub(r'\[([^\]]+)\]\((\w+).md\)',r'<a href="#\2">\1</a>',line)
 return line.replace('[Local interactive reading copy](../../../artifacts/phase-6a/report.html)','Local reading copy')
def page(k):
 result='<section id="'+k+'">'
 table=code=False
 for line in (d/(k+'.md')).read_text(encoding='utf8').splitlines()+['']:
  if table and not line.startswith('|'):
   result+='</tbody></table></div>';table=False
  if line.startswith('```'):
   result+='</pre>' if code else '<pre>';code=not code
  elif code:result+=html.escape(line)+'\n'
  elif line.startswith('|'):
   if line.startswith('| ---'):continue
   tag='td' if table else 'th'
   if not table:result+='<div class="scroll" tabindex="0"><table><thead>'
   result+='<tr>'+''.join('<'+tag+'>'+inline(z.strip())+'</'+tag+'>' for z in line.strip('|').split('|'))+'</tr>'
   if not table:result+='</thead><tbody>'
   table=True
  elif line.startswith('#'):
   level=str(min(4,len(line.split()[0])+1));result+='<h'+level+'>'+inline(line.lstrip('# '))+'</h'+level+'>'
  elif line.startswith('> '):result+='<blockquote>'+html.escape(line[2:])+'</blockquote>'
  elif line:result+='<p>'+inline(line)+'</p>'
 return result+'</section>'
def graph(title,labels,series,log=False):
 conv=lambda x:math.log10(max(1,x)) if log else x
 cap=max(conv(max(v)) for name,col,v in series) or 1
 X=lambda i:58+760*i/(len(labels)-1)
 Y=lambda v:213-184*conv(v)/cap
 out='<figure><figcaption>'+title+'</figcaption>'+' · '.join('<b style="color:'+co+'">'+name+'</b>' for name,co,v in series)
 out+='<svg viewBox="0 0 850 254" role="img" aria-label="'+title+'">'
 for j in range(5):
  y=213-46*j;v=cap*j/4
  out+=f'<path d="M58 {y}H820" stroke="#334751"/><text x="2" y="{y+4}">{(10**v if log else v):.1f}</text>'
 for j,l in enumerate(labels):
  if len(labels)<26 or j%50==0:out+=f'<text x="{X(j)}" y="238" text-anchor="middle">{l}</text>'
 for name,co,values in series:
  out+='<polyline fill="none" stroke="'+co+'" stroke-width="2.5" points="'+' '.join(f'{X(i):.1f},{Y(v):.1f}' for i,v in enumerate(values))+'"/>'
  for i,v in enumerate(values):
   if len(values)<26:out+=f'<circle cx="{X(i)}" cy="{Y(v)}" r="4" fill="{co}"><title>{labels[i]} · {name} {v}</title></circle>'
 return out+'</svg></figure>'
gold='#ffcf65';blue='#66dfdf'
labels=[str(v[0].split('/ ')[1]).replace('.1','') for v in matches]
plots=graph('Score and reference by Round.attempt · logarithmic',labels,[('Human',blue,[m[3] for m in matches]),('Reference',gold,[m[4] for m in matches])],True)
plots+=graph('Actions per attempt',labels,[('Human Hands',blue,[m[5] for m in matches]),('Human rerolls',gold,[m[6] for m in matches])])
plots+=graph('Wallet by committed action',range(len(t)),[('Gold',gold,[v['gold']for v in t]),('Temper',blue,[v['temper']for v in t])])
plots+=graph('Hearts after each attempt',labels,[('Lives',blue,[t[m[2]]['lives'] for m in matches])])
nav=''.join(f'<a href="#{k}">{k.title() if k!="README" else "Summary"}</a>' for k in pages)
css="""body{font:17px/1.55 system-ui;background:#0a141c;color:#e3edf2;margin:0}main,header,nav{max-width:1100px;margin:auto;padding:1rem 5vw}header{padding-top:3rem}nav{display:flex;flex-wrap:wrap;gap:.5rem 1rem}a,h3{color:#66dfdf}h1,h2,figcaption{color:#ffcf65}h1{font-size:clamp(2rem,5vw,4rem);line-height:1.1;margin:0}section{border-top:1px solid #365965;padding:1rem 0;overflow-wrap:anywhere}p,blockquote{max-width:82ch}blockquote,figure{margin:1rem 0;padding:1rem;background:#132734;border-left:3px solid #66dfdf}figcaption{font-weight:bold}svg{width:100%;min-width:600px}text{font:13px system-ui;fill:#cedbe0}table{border-collapse:collapse;min-width:100%;font-size:14px;font-variant-numeric:tabular-nums}td,th{min-width:4em;padding:.55em;text-align:left;vertical-align:top;border-bottom:1px solid #304752;overflow-wrap:normal}tr:nth-child(even),th{background:#132734}.scroll,pre,figure{overflow:auto}pre{font-size:14px}h3{margin-top:2rem}#priorities td:nth-child(n+3){min-width:13em}#loadouts td:nth-child(4){min-width:23em}#transactions td:nth-child(4){min-width:15em}"""
doc='<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Roll Call · First playtest</title><style>'+css+'</style><header id="top">ROLL CALL / 06A · 22 DEC 2026<h1>Two Kings and a 34-point miss</h1><p>One archived run · 20 notes · 45 observations · 19 attempts</p></header><nav>'+nav+'</nav><main>'
for k in pages:
 doc+=page(k)
 if k=='README':doc+='<p>R6 and R12 are comparison wins. Their reference lines represent End Zones. A .2 suffix identifies a retry. Values are tabulated under Statistics.</p>'+plots
 doc+='<a href="#top">Back to navigation ↑</a>'
doc+='</main></html>'
assert all(q['body'] in (d/'notes.md').read_text(encoding='utf8') for q in n)
assert len(rows)==19 and len(battle)==44 and len(H)==155
assert all('id="'+q+'"' in doc for q in re.findall('href="#([^"]+)"',doc))
assert 'https://' not in doc and 'http://' not in doc
(p/'report.html').write_text(doc,encoding='utf8')
print('validated',len(n),len(items),len(rows),len(battle),len(doc))

