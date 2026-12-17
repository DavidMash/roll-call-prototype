"""Rebuild the descriptive tables from this audit's raw local samples. Python 3."""
from pathlib import Path
from collections import Counter
from statistics import mean, median
import csv,json
base=Path(__file__).resolve().parent
def rows(name):return [json.loads(line) for line in (base/(name+'.jsonl')).read_text().splitlines()]
def table(head, data):
    return '\n'.join('| '+' | '.join(map(str,row))+' |' for row in [head,['---']*len(head),*data])
def group(a,key):
    return [(k,[r for r in a if key(r)==k]) for k in dict.fromkeys(map(key,a))]
def pct(n,d):return f'{100*n/d:.1f}%' if d else '—'
def write(name,s):(base/name).write_text(s+'\n',encoding='utf-8')
def readcsv(file):
    with (base/file).open() as f:return list(csv.DictReader(f))
def dist(values):return ', '.join(f'{v}×{n}' for v,n in sorted(Counter(values).items()))
tr=[]
for (b,arm),a in group(readcsv('trials.csv'),lambda r:(r['boss'],r['arm'])):
    ok=[r for r in a if r['outcome']=='roundSummary']
    tr.append([b,arm,len(ok),len(a)-len(ok),median(int(r['manual']) for r in a),median(int(r['manual']) for r in ok) if ok else '—',round(mean(int(r['free']) for r in a),1),round(mean(int(r['rerolls']) for r in a),1),sum(int(r['manual'])<=1 for r in ok),max(int(r['manual']) for r in a)])
te=[]
for b,a in group(readcsv('treasuries.csv'),lambda r:r['encounter']):
    ok=[r for r in a if r['outcome']=='roundSummary']
    bonus=[int(r['bonus']) for r in ok]
    te.append([b,len(ok),len(a)-len(ok),round(mean(bonus),1),median(bonus),dist(bonus),sum(int(r['bonus'])==int(r['maxBonus']) for r in ok),round(mean(int(r['manual']) for r in a),1),round(mean(int(r['rerolls']) for r in a),1),round(mean(int(r['walletDelta']) for r in a),1)])
balance='# Matched attempts\n\n64 attempts per row. Other means Bust or the 90-action cap; five current Harvest attempts reached the cap, all other non-clears went to Bust recovery. Harvest duration among clears and unconditional duration answer different questions. Opening Free Plays can clear with zero manual Hands. Spent Item value, lives lost after insurance, seconds and independent mechanic activations are not inferred from these counters.\n\n'+table(['Effect','Role','Clears','Other','Median manual','Median manual (clear)','Mean Free Plays','Mean rerolls','Clears ≤1 manual','Max manual'],tr)+'\n\n## Midpoint\n\nBonus distribution shows value × frequency among clears. Foundry bonuses are Temper. Wallet delta is mean Gold for all attempts including ordinary settlement components and spending. It is not the isolated Treasury reward. Each current clear pays 15G and 2T base. A zero bonus can reflect failed execution or a rational race.\n\n'+table(['Midpoint','Clear','Other','Mean bonus','Median','Distribution','At cap','Mean manual','Mean rerolls','Mean wallet Δ'],te)
m=rows('matrix')
balance+='\n\n## Matched Chapter, five levels in every Hand\n\nEach cell shows end Gold / Temper. All 49 reached the next Chapter. One common seed and one policy cannot estimate interaction probabilities.\n\n'
ts=list(dict.fromkeys(r['treasury'] for r in m))
balance+=table(['Kingdom',*ts],[[k,*[next(f"{x['end']['gold']}G / {x['end']['temper']}T" for x in a if x['treasury']==t) for t in ts]] for k,a in group(m,lambda r:r['kingdom'])])
events=readcsv('trial-events.csv')
current=[r for r in events if r['arm']=='final' and r['boss'] not in ('juggler','fly')]
builds=list(dict.fromkeys(r['build'] for r in current))
balance+='\n\n## Build dependence\n\nClears per eight attempts in each cell. Specialized profiles change several factors at once.\n\n'+table(['Trial',*builds],[[k,*[sum(r['build']==b and r['outcome']=='roundSummary' for r in a) for b in builds]] for k,a in group(current,lambda r:r['boss'])])
balance+='\n\n## Defining mechanics observed in engine state\n\nAcross 64 attempts per Final Trial, 56 Pendulums switched section and 60 recorded a discounted Hand. Royal Decree recorded at least one met demand in 46 attempts and at least one missed call in 47, with overlap. Of nine Grand Illusion clears, six matched no requested Hand, two matched one and one matched all three. Fifty-two failed attempts matched all three. Recovering the missing Die is possible but does not ensure sufficient scoring power. The Dungeon reached a mean maximum of 4.67 active Dice across mixed sizes. All 64 Blight and First Legion attempts registered affected faces (mean maximum 15.7 infected / 14.0 transformed). Marking a face does not establish that its effect later changed a scoring decision.\n\nHarvest at ×1.25: 48 clears, 13 Busts, three action-censored. At ×1.5: 46 clears, 13 Busts, five censored. This compares observed clears within the budget; it cannot classify every censored outcome. Calculating wall time from action counts depends on speed settings and the number of triggered effects. See [event rows](trial-events.csv) and [alternative Goal rows](harvest125.csv).'
write('balance.md',balance)
n=rows('natural');m=rows('milestones')
e='# Integrated wallet measurements\n\nFresh start, 12 identical seeds per policy. End balances include failed runs. Shelf affordability counts individual affordable positions, so three individually affordable Items need not be affordable together.\n\n'
e+=table(['Policy','Lost','Blocked','Mean Round reached','Mean final Gold','Temper','Mean plays','Longest non-Round action chain','Median state bytes'],[[p,sum(r['reason']=='lost' for r in a),sum('exception' in r['reason'] for r in a),round(mean(r['end']['round'] for r in a),1),round(mean(r['end']['gold'] for r in a),1),round(mean(r['end']['temper'] for r in a),1),round(mean(r['actions'].get('PLAY',0) for r in a),1),max(r['longest'] for r in a),median(r['bytes'] for r in a)]for p,a in group(n,lambda r:r['policy'])])
e+='\n\n## Controlled Chapter cross-sections\n\nEach starts with 25G, 0T, a fresh Roster and a Goal-scaled Inferno multiplier. These samples measure transactions under a high-scoring build. They cannot measure the probability of reaching a Chapter, realistic inflation, or a typical player’s late-game income. Three seeds × five policies per row. Balances after exiting Inferno.\n\n'
e+=table(['Chapter','Mean ending G','Mean ending T','Mean Interest','Mean Treasury G','Mean training cost','Mean Merchant spending','Mean stoking cost','Final Camps ≥100G'],[[c,*[round(mean(f(r) for r in a),1) for f in [lambda r:r['end']['gold'],lambda r:r['end']['temper'],lambda r:r['end']['income']['interest'],lambda r:r['end']['income'].get('treasury',0),lambda r:r['end']['spending']['handTraining'],lambda r:r['end']['spending']['merchantPurchase'],lambda r:r['end']['spending']['flameInvestment']]],sum(x>=100 for r in a for x in r['finalCamps'])]for c,a in group(m,lambda r:r['milestone'])])
for name,rs in [('Fresh wallet',n),('Controlled wallet',m)]:
    visits=[v for r in rs for v in r['merchants']]
    e+='\n\n## '+name+' at the Merchant\n\n'
    for key in ['round','treasury']:
        e+=table([key,'Visits','Mean Gold','0 affordable','1','2','3'],[[k,len(a),round(mean(v['gold'] for v in a),1),*[sum(v['affordable']==i for v in a) for i in range(4)]] for k,a in group(visits,lambda v:v['treasury'] if key=='treasury' else (v['round']-1)%6+1)])+'\n\n'
e+='## Observed ledger source and sink means\n\nPer independent sample including losses. An absent or zero entry means the tested policy did not exercise that channel.\n\n'
for k in ['income','spending','temperIn','temperOut']:
    keys=sorted({v for r in n+m for v in r['end'][k]})
    e+=table([k,'Fresh runs','Controlled Chapters'],[[v,*[round(mean(r['end'][k].get(v,0) for r in rs),2) for rs in [n,m]]] for v in keys])+'\n\n'
write('economy.md',e)
p=json.loads((base/'probe.json').read_text(encoding='utf-8'))
tips=['Build a repeatable Hand before its first important score. Sell if the run cannot exploit future plays.','Train lagging Hands. Sell if the relevant Hands are already well ahead.','Hold for multiple missing Lives. Sell at full Lives only if the slot or cash is urgent.','Hold cash through two payouts. Sell if upcoming Interest is small.','Keep for a dangerous active restriction. A trivial Trial has little suppression value.','Trade time for additional Rounds with the existing build. Sell if repeating the Chapter costs more Lives than the income is worth.','Multiply a repeatable scoring Hand. Sell if no useful plays remain.','Useful only with stored Charge and headroom. Sell when Charge is low or already capped.','Extend a viable but roll-starved attempt. Sell when rerolls already go unused.','Restore valuable consumed Hands. Sell on fresh scorecards or when the clear is imminent.','Recharge limited-use effects. Sell when the build has none or all are full.','Preserve resources through the documented exit effect. Sell when recovery is already comfortable.','Hedge a likely Bust after multiple Hands. Consider immediate sale when a clear is secure.','Arm directly before a winning Hand. Sell when the next Hand cannot clear or Temper has no outlet.','Discount several Dice in the same Camp. Sell if no purchases are planned.','Target a multi-effect Die that can still gain levels. Sell when upgrades cannot affect the build.','Duplicate a valuable die, including eligible Cargo or a specimen. Sell if placement or lost slot makes that marginal.','Reserve for an expensive Forge. Sell when ingredients or a useful target are missing.','Stoke an Ember near a meaningful threshold. Sell when no suitable Ember exists.']
guidance=dict(zip(['playbook','whistle','fairyInABottle','taxEvasion','silencer','timeMachine','littleInferno','batteryPack','emergencyPack','refreshment','rewinder','escapeRope','lifeInsurance','hotIron','discountCard','growthHormone','cloneMachine','andresHammer','firewood'],tips))
guidance['cherryBomb']='Useful when the remaining gap is at most 40% of Goal. Sell if damage is unnecessary.'
source={'start':'Merchant, Quest, Stockpile','specialOffer':'Merchant, Quest','chapterOne':'Merchant, Quest, Stockpile after Chapter 1','quest':'PREY capture'}
restriction={'silencer':'An unsuppressed detrimental rule; eligible Treasuries are Bank, Mine and Tax with reserve left.','littleInferno':'Select an unlocked Hand.','fairyInABottle':'Requires missing Lives.','taxEvasion':'No existing active tax benefit.','batteryPack':'Max Charge >1 and room below cap.','refreshment':'At least one restorable consumed Hand.','rewinder':'Requires missing limited uses.','escapeRope':'A Round checkpoint must exist.','lifeInsurance':'Cannot arm a second active insurance copy.','discountCard':'Once active, cannot rearm in the same Camp.','growthHormone':'An owned Die with an uncapped or below-cap effect.','cloneMachine':'An owned Die and valid placement; a Cursed clone needs a free Roster slot.','andresHammer':'Cannot rearm while an existing Hammer is active.','firewood':'Choose an owned, unfinished Ember.','pelt':'No Use action.'}
items=[]
for d in p['items']:
    quest=d['type']=='pelt'
    items.append([d['name'],d['rarity'],'—' if quest else f"{d['regular']} / {d['special']}",d['sell'],d['window'],source[d['discovery']],restriction.get(d['type'],'Held copy, legal window and unresolved Round where applicable.'),d['description'].replace(' Single use.',''),guidance.get(d['type'],'Keep for a capture payout; sell early for 10G and one slot.' if quest else 'Compare the immediate effect with the opportunity cost of its slot.')])
write('items.md','# Inventory valuation\n\nMerchant merchandise, shared Quest rewards and Inferno Item Stockpile draw from eligible ordinary Items. Pelt comes from Hunter captures only. Firewood has Chapter-one discovery gating. Active copies occupy slots and cannot be sold. Neither Lure is currently generated. Prices are Gold. The catalog descriptions below come directly from the checkout.\n\n'+table(['Item','Rarity','Regular / special','Sell','Activation','Sources','Restriction','Effect','Use versus sale'],items))
