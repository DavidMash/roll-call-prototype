"""Summarize the matched schedules and export the exact reviewed lines."""
from pathlib import Path
import json
root=Path('artifacts/phase-7d3e3b')
docs=Path(__file__).parent
base,free,blocked,catalog,patrol=json.loads((root/'study.json').read_text(encoding='utf8'))
n=base['n']
text=['# Matched schedules','',
'Each cell gives cumulative paths out of 2,000 and percent. A uses 25/50, B uses 50/100. Only removal can trigger either model.','',
'| Removal | Model | Ch5 | Ch10 | Ch15 | Ch20 | Ch30 |',
'|---|---|---|---|---|---|---|']
def pct(x):return f'{x} ({x*100/n:.2f}%)'
def row(*xs):text.append('| '+' | '.join(map(str,xs))+' |')
for r in base['rows']:
    if not r['win']:row(f"{r['p']:.0%}",'A' if r['old'] else 'B',*map(pct,r['cumulative']))
text.extend(['','## First encounter and recurrence','',
'First statistics exclude paths with no trigger. Paired columns show no victories / every victory. Repeat counts paths with at least two incidents. Every victory restores one point after the trigger.','',
'| Removal | Model | Earliest | Mean | Median | Repeat | Events |','|---|---|---|---|---|---|---|'])
for r,w in zip(base['rows'][::2],base['rows'][1::2]):
    row(f"{r['p']:.0%}",'A' if r['old'] else 'B',r['earliest'] or '-',round(r['mean'],2) if r['mean'] else '-',r['median'] or '-',f"{r['repeat']} / {w['repeat']}",f"{r['total']} / {w['total']}")
text.extend(['','## Assignment exposure and sensitivity','',
'Histogram entries count paths with 0, 1, 2, ... Hexer assignments through Chapter 30.',''])
for d in (base,free,blocked,catalog,patrol):
    a=d['assignments']
    while not a[-1]:a.pop()
    text.append(f"- {d['mode']} · {sum(i*x for i,x in enumerate(a))} assignments · {a} · arrivals {d['legs']}")
text.extend(['','Model B by Chapter 30. No guard permits consecutive presenters. Blocked independently removes 20% of whole Chapter opportunities and clears the immediate predecessor. Debt assumes the same ordinary shortfall rate, no refusal or surrender.','',
'| Removal | Base | No guard | Blocked | Enforcer paths | Enforcer events |','|---|---|---|---|---|---|'])
for r,u,b in zip(base['rows'][2::4],free['rows'][2::4],blocked['rows'][2::4]):
    row(f"{r['p']:.0%}",*[pct(t['cumulative'][-1]) for t in [r,u,b]],pct(r['debtRuns']),r['debt'])
text.append('')
text.append('Using reservation catalog order instead of the earlier study registry order gives the following B counts by Chapter 30 at 0/25/50/75/100% removal.')
text.append(', '.join(str(r['cumulative'][-1]) for r in catalog['rows'][2::4]))
text.append('The patrol case independently blocks 20% of legs 1 and 2. Leg 3 remains available. Event counts match the base exactly.')
text.extend(['','## Terminal Hexer Favor at Chapter 30','',
'Counts include survivors without an assignment.','',
'| Removal | Model | Wins | -3 | -2 | -1 | 0 | +1 | +2 | +3 |','|---|---|---|---|---|---|---|---|---|---|'])
for r in base['rows']:
    row(f"{r['p']:.0%}",'A' if r['old'] else 'B','All' if r['win'] else 'None',*r['favor'])
(docs/'results.md').write_text('\n'.join(text)+'\n',encoding='utf8')
text=['# Presenter dialogue','',
'First, repeat, friendly and unfriendly are roadside greetings. Remaining rows are identified Camp reactions except the committed departure and the experimental preview. Each quoted line is a separate alternative.','',
'Preserved lines retain prior wording. Revised lines replace a generic prompt or an older request. New lines cover additional circumstances. The inspector also offers alternate first takes for comparison. The first actual meeting always uses take one.','']
preserved={'Heading east? So are we!','A small shipment this time.','Back from the road? Do tell!','Plenty of game around here.','Wind’s in our favor.','Shall we see what passed this way?','Good. You know the tracks.','I still need more practice.','Count on me in the Final Trial!',"I see you've misplaced my gift.",'And how have you two been getting along?'}
for name,lines in json.loads((root/'catalog.json').read_text(encoding='utf8')).items():
    text.extend(['## THE '+('WANDERER' if name=='pilgrim' else name.upper()),''])
    for key,options in lines.items():
        for i,line in enumerate(options):
            kind='Future only' if key=='pending' else 'Preserved' if line in preserved else 'Revised' if i==0 and key in ('first','full','missing') else 'New'
            text.append(f'- {key} · {kind} · "{line}"')
    text.append('')
text.extend(['## Preserved exceptions','',
'Recorded geographic and late observations can still precede neutral or familiar requests.','',
'- Caravan · "Best keep your papers somewhere handy. All thirty-seven of them."',
'- Caravan · "We used to make this journey both ways."',
'- Collector · "Everyone around here seems terribly fond of Ones. Dreadfully monotonous."',
'- Collector · "Some of these specimens are getting awfully difficult to find."',
'- Hunter · "They\'ve started moving before we even arrive."','',
'## Superseded and historical copy','',
'These generic Camp questions are retired from the dynamic presentation.','',
'- Caravan · "What made it through?"',
'- Cartel · "Let’s see the shipment."',
'- Hunter · "How was the hunt?"',
'- Collector · "Show me what you found."','',
'The Wanderer panel now reads "Lesson complete. Choose 1 Item." The selection receipt retains "The Wanderer will join you in the Final Trial." The old panel combined both sentences. Historical contracts and legacy Hexer encounters retain their recorded text.'])
text.extend(['','## Existing voluntary interventions','',
'Preserved Wanderer line and action pairs. The final two ordinary lines need prior education. Graduation at one Heart overrides the pool.','',
"""- "They're not alone." / "steps in."
- "You'll have to get through me, too." / "takes a stand."
- "I owe you one." / "returns the favor."
- "You helped me once." / "offers a helping hand."
- "Let's see if I've learned anything." / "joins the fight."
- "I haven't forgotten what you taught me." / "puts his lessons to use."
- "I made you a promise." / "keeps his word."

Preserved Hunter pairs

- "This one's too good a hunt to miss." / "joins the hunt."
- "Mind if I take a shot?" / "takes aim."
- "I've been tracking this one." / "catches up."
- "Looks like you're in a bit of trouble." / "comes to your aid."
- "I was hoping for a challenge." / "enters the fray."

## Historical pools

The following are source pools, not a second sequence of spoken lines. Where a line is absent from the active catalog above, revision 29 bypasses that pool in the new greeting or settlement slot. Older encounters, authored terms and historical dialogue remain intact.

- Cartel / assignment · "We have a shipment that needs to make it across the kingdom."
- Cartel / assignment · "We'd prefer you didn't ask what's inside."
- Cartel / review · "Let's see what made it through."
- Wanderer / dynamic prompt · "Could you show me how to play {Hand}?"
- Hexer / former first greeting · "I have been sent to stop you from going further."
"""])
def pool(key,values):
    if isinstance(values,dict):
        for name,v in values.items():pool(key+' / '+name,v)
    elif isinstance(values,list):
        for v in values:pool(key,v)
    else:text.append(f'- {key} · "{values}"')
for k,v in json.loads((root/'prior.json').read_text(encoding='utf8')).items():pool(k,v)
text.extend(['','## Future hostile introduction','',"""!! · "You don't seem very fond of my dice. Well, let me show you just how powerful they can be!" · THE HEXER"""])
(docs/'dialogue.md').write_text('\n'.join(text)+'\n',encoding='utf8')
