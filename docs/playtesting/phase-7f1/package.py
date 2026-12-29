"""Publish an offline decision brief and check the archived evidence."""
from pathlib import Path
from decimal import Decimal
from math import log10, ceil, log
import json
import hashlib
import zipfile
import pymupdf as pdf

src = Path(__file__).parent
out = Path('artifacts/phase-7f1')
def read(file):
    return json.loads((out / file).read_text('utf8'))

raw = read('R5.json')
report = read('R5-detail.json')
sample = read('natural.json')
mat = read('math.json')
cs, rs = report['chapters'], report['rounds']
gs = mat['goals']
visits = raw['meters']
assert len(cs) == 16 and len(rs) == 96 and len(sample) == 12
assert len(gs) == 30 and [v['computedTier'] for v in mat['tiers']] == list(range(1, 7))
assert all(v['status']=='loss' and not v['offers'] for v in sample)
assert [v['deal']['earnedInfernoFactor'] for v in visits if v['deal']] == [40,32,50]
assert all(int(g['zone']) == (int(g['rounds'][5])*33+99)//100 for g in gs)
assert all(rs[i]['equivalent31']==gs[i//6]['rounds'][i%6] for i in range(96))
assert all(x['i']==i for i,x in enumerate(raw['rows']))
assert not any(k in (out/'R5.json').read_text() for k in ['"seed"', '"runId"', '"run_id"', '"accountId"'])
g = Decimal('4.001504141376')
def num(v):
    return str(v) if len(str(v))<=7 else f'{Decimal(v):.2E}'.replace('E+','e')
growth = []
for row in gs:
    v = int(row['rounds'][0])
    growth.append([str(row['chapter']), *map(num,row['rounds']), num(row['zone']),
                   num(v//100) if v%100==0 else str(v/100),
                   f"{row['growth']:.3f}" if row['previous'] else '—'])
projections = {
    'rawChapterFactor': str(g),
    'openingRatios': [
        dict(chapter=row['chapter'], numerator=row['rounds'][0],
             priorDenominator=row['previous'], initialDenominator=gs[0]['rounds'][0])
        for row in gs
    ],
    'fixedRebuild': [
        dict(interval=k, required=str(g**k), factor=t['factor'],
             relativeStrength=float(t['factor']/g**k))
        for k in range(1,6) for t in mat['tiers']
    ],
    'assumptions': 'Raw Chapter growth, unchanged conventional strength and restored temporary power. Ratios are approximate.'
}
(out/'growth.json').write_text(json.dumps(projections, indent=2), 'utf8')
labels = ['Ch','Open','R2','Treasury','R4','R5','King','Zone','vs C1','vs prior']
md = (src/'README.md').read_text('utf-8-sig')
md += '\n\n## Numerical appendix\n\nRounded for comparison. King is reference. Both ratios use opening Goals. Sustained raw growth is ×4.001504 per Chapter throughout.\n\n'
def markdown(header, rows):
    return '\n'.join('|'+ '|'.join(map(str,line))+'|' for line in [header,['---']*len(header),*rows])
md += markdown(labels,growth)
metrics = [[c['chapter'],f"{c['median']:.2f}",c['manual'],c['single'],c['spare'],c['king']['turn'],
            c['king']['margin'],c['gold'],c['temper'],c['inferno']] for c in cs]
cols = ['Ch','Median ×','Plays','Singles','Spare','Turns','King margin','Gold','Temper','Permanent']
md += '\n\n### R5 • ordinary clears, King and ending balances\n\n'+markdown(cols,metrics)+'\n'
(out/'Review.md').write_text(md,'utf8')
doc = pdf.open()
toc = []
ink, teal, gold, sub = [(0.07,0.14,0.23),(0,0.43,0.41),(.72,.30,.03),(.28,.36,.45)]
def box(y, text, size=12, x=42, width=636, height=60, color=ink, bold=False):
    left = p.insert_textbox((x,y,x+width,y+height),str(text),fontname='strong' if bold else 'body',
                            fontsize=size,color=color,lineheight=1.26)
    assert left>=0, (text,left)

def page(title, caption):
    global p
    p = doc.new_page(width=720,height=840)
    for key,font in [('body','segoeui'),('strong','seguisb')]:
        p.insert_font(fontname=key,fontfile='C:/Windows/Fonts/'+font+'.ttf')
    toc.append([1,title,len(doc)])
    box(26,'ROLL CALL   /   INFERNO     •     PROGRESSION REVIEW                                     7F.1     /     %02d'%len(doc),11,color=teal,bold=True)
    box(58,title,25,bold=True)
    box(104,caption,13,color=sub)
    p.draw_line((42,790),(677,790),color=teal)
    box(799,'LOCAL DESIGN REVIEW     /     REVISION 23 HISTORY     +     REVISION 31 INVESTIGATION',9,color=sub,height=24)

def note(y, heading, text):
    box(y,heading,15,bold=True,color=teal)
    box(y+28,text,12,height=92)

def table(y,headers,body,widths,dy=25):
    assert sum(widths)<=640
    for j,line in enumerate([headers,*body]):
        top = y+j*dy
        if j%2==0:
            p.draw_rect((40,top,680,top+dy),color=None,fill=(.92,.96,.96))
        x = 44
        for col,w in zip(line,widths):
            box(top+4,col,10,x,w-2,dy-4,teal if j==0 else ink,j==0)
            x+=w

def plot(top,names,series,labels,logarithmic=False):
    palette=[teal,gold,(.38,.25,.68)]
    wrap=lambda v: log10(int(v)) if logarithmic else v
    peak=ceil(max(wrap(v) for line in series for v in line))
    for j,name in enumerate(names):
        box(top,name,11,48+205*j,201,32,palette[j],True)
    for i in range(5):
        y=top+234-i*49
        p.draw_line((96,y),(663,y),color=(.81,.86,.89))
        box(y-7,('10^' if logarithmic else '')+f'{peak*i/4:g}',9,42,54,20,sub)
    xs=[96+567*i/(len(labels)-1) for i in range(len(labels))]
    for i,t in enumerate(labels):
        if t: box(top+242,t,9,xs[i]-5,45,22,sub)
    for j,line in enumerate(series):
        points=[(x,top+234-196*wrap(v)/peak) for x,v in zip(xs,line)]
        p.draw_polyline(points,color=palette[j],width=1.6)
        if len(points)<24:
            for pt in points: p.draw_circle(pt,2.7,color=None,fill=palette[j])

page('Where did the challenge go?', 'R5 stopped after 16 Chapters with four Hearts. The player reported that meaningful challenge had disappeared. The save still had a playable future.')
plot(162,['Goal or reference','R5 score','Peak human Hand'],[[r[k] for r in rs] for k in ('target','score','peak')],[str(i) if i%6==1 else '' for i in range(1,97)],True)
note(443,'96 clears   /   16 King Knockouts   /   ×64,000 permanent','Log score by global Round. Four Police interceptions and sixteen Kings have competitive references. The shortfall in resistance is visible even when a battle takes many turns.')
note(553,'Keep the current curve for the next human test','The best Deal buys 2.82 Chapters at equal rebuilt strength. The historical surplus depended on repeated rebuilding, Training and equipment. Twelve simple current policies never earned a Deal.')
note(666,'Separate three questions','Can players discover the loop? Is rebuilding still a decision after a big Deal? Can a King threaten a developed player? Raising all Goals would confound those tests.')
page('R5  /  When dominance persisted','Ordinary score divided by Goal, by Chapter. Medians exclude Treasury and all competitive fights. Every point summarizes three or four clears.')
plot(156,['Median score / Goal','Manual Plays summed'],[[c[k] for c in cs] for k in ['median','manual']],list(range(1,17)))
note(441,'The first surge preceded the first sacrifice','Chapter 5 reached 5.38× before cashing in. Chapter 6 rose to 7.88×. The advantage narrowed again in Chapters 8 and 9. Every Chapter from 10 onward had a median above four.')
note(555,'R95  /  a 44.98 trillion Hand against 300 billion','The player used six Plays and kept two rerolls. One payoff supplied almost the entire result. An early clear hides unused power, and multiple Plays can be deliberate preparation.')
note(668,'Round 96  /  13,342,003,363,563 versus 108,939','King Severus lasted 14 turns. All sixteen Kings lost by Knockout. Separate encounter duration from the chance that an opponent can actually win.')
page('R5  /  Three rebuilds','Joint realized power at recorded evaluations, indexed by completed Chapter. A new Flame starts with no past contribution of its own.')
plot(155,['Realized power','Eligibility floor'],[[m['power'] for m in visits],[15]*len(visits)],[m['round']//6 for m in visits])
table(440,['Ch','Power','Die interest','Tier','Award','Permanent','Claims'],[[v['round']//6,round(v['power'],3),round(v['deal']['requestedDieInterest'],3),v['deal']['tier'],v['deal']['earnedInfernoFactor'],c, v['deal']['rewardClaimCount']] for v,c in zip([v for v in visits if v['deal']],[40,1280,64000])],[55,85,115,65,90,125,90])
note(565,'Each Deal cost four Bonfires and one Die','The first ×40 was followed by a reading of ×1. The permanent factor remains in the score while the meter measures newly demonstrated Flame power. All three offers were accepted.')
note(679,'Power is measured across Rounds','Within each Round the weight is the score without the selected effects. Across Rounds the geometric mean gives equal influence to each clear. A quiet Round can move the result sharply.')
page('R5  /  Decisions and reserves','Plays, single-manual clears and spare rerolls cover ordinary positions only. Turns and team margin refer to the King. Balances are last observed within each Chapter.')
table(162,cols,metrics,[31,60,42,47,40,42,121,52,57,110])
note(618,'What funded the rebuilds?','4,297 Gold credited − 4,191 spent − 18 reversed = 88. Training absorbed 1,362, Flame investment 1,470 and Dice 996. Fusion took 430 Temper and Forge 184. The workbook separates counters, checkpoint reversals, feedback anchors and the excluded Round 9 bust.')
page('How fast must the build grow?','Raw Goals rise by ×4.001504 per Chapter. The last column below assumes an identical build restored after sacrifice. Losing a useful Die can extend the recovery.')
table(161,['Tier','Flame threshold','Factor','Claims','Chapters covered'],[[i+1,f"{v['power']:.3f}",v['factor'],v['claims'],f"{v['chapters']:.2f}"] for i,v in enumerate(mat['tiers'])],[60,165,105,100,180],27)
note(378,'Two Chapters need ×16.012. Three need ×64.07.','A ×20 Deal every two Chapters pulls ahead once the same build is back. Even ×50 every three needs another ×1.28 from elsewhere. Reaching Chapter 100 at fixed rebuilt strength would take roughly 36 top awards.')
note(502,'One controlled Hand, six legal outcomes','Four sixes scored 144 at level 1 and 2,964 at level 10. Basic II raised that to 5,928. One Short reached 35,568 and Heavy Hitters brought it to 106,704. Two more conditions yielded 1,280,448.')
note(637,'An unused Ember left ×18 unchanged','One quiet Round among six drops otherwise uniform ×18 power to ×11.12. Accepting a ×15 Deal in exchange for ×18 needs a 20% rebuild immediately. Refusal keeps the existing combination.')
page('Current campaigns  /  limited evidence','Matched revision 31 runs. The figures below are clears before defeat. All twelve ended in actual losses. The policies make no attempt to plan an optimal combination.')
table(160,['Seed','Policy','Clears','Gifts','Bonfires','Peak reading','Offers'],[[v['seed'],v['variant'],v['clears'],len(v['flames']),v['bonfires'],round(max(w[1] for w in v['powers']),3) if v['powers'] else '—',v['offers']] for v in sample],[118,95,74,70,80,115,74])
note(511,'Early investment raised power but displaced purchases','Eleven reached selection, six received another Flame and three developed a Bonfire. The four-gift survivor never invested. None of the three investors reached a third gift. No natural refusal or acceptance was observed.')
note(643,'Instrument the next human review','Use the offline workbook to locate the first productive combination, the last meaningful threat, assets sacrificed and time spent rebuilding in Rounds. Ask why a player passed. Active minutes cannot be inferred from a server span.')
for start,end in [(0,15),(15,30)]:
    page('Goals  /  '+('Chapters 1–15' if not start else 'Chapter 16 and beyond'),'Engine samples for clock-22. R3 is Treasury. R5 is the last ordinary Goal. King is the reference and Zone is the required lead. Ratios compare openings with Chapter 1 and the immediately preceding Chapter.')
    table(170,labels,growth[start:end],[31,65,65,65,65,65,65,65,65,55],27)
    note(625,'Exact integers are in math.json','Scientific notation rounds to three significant figures. Multiply 100 by 1.26 raised to six times the completed Chapter count. Apply 1, 1.5, 2, 2.5, 3 or 4, then engine rounding. No milestone changes the exponential rate.')
page('What to decide next','Keep release rules fixed during this investigation. The full Markdown explains the assumptions, historical differences and reproduction procedure.')
note(158,'01   /   Retain the baseline','Protect early learning and exceptional builds. Test whether experienced players can repeatedly cash in, rebuild and still encounter decisions with consequences.')
note(276,'02   /   A steeper curve carries a long tail','A fixed ×4.2 after Chapter 5 raises requirements by about 62% at Chapter 15 and about 99-fold at Chapter 100. Consider this only if ordinary play repeatedly loses tension.')
note(395,'03   /   Smaller top awards also compound','Replacing ×40 and ×50 with ×32 and ×40 gives ×40,960 on R5’s choices. The remaining advantage would still be substantial. Test willingness to sacrifice before reducing it.')
note(514,'Numerical follow-up   /   display only','At synthetic Basic level 30,000, Die interest still yielded tier six but the inverse meter projection overflowed. Bound the display separately. No reachable campaign failure was established.')
note(633,'Evidence limits','R5 is one human run on revision 23. The current comparison changes four scheduled Treasuries and makes no replay claim across revisions. The offline HTML and machine files provide the detail behind this brief.')
doc.set_toc(toc)
doc.subset_fonts()
file = out/'Progression.pdf'
doc.save(file,garbage=4,deflate=True)
doc.close()
with pdf.open(file) as check:
    assert check.get_toc()==toc and len(check)==9
    for i,page in enumerate(check):
        assert toc[i][1] in page.get_text() and len(page.get_text())>420
        raster=page.get_pixmap()
        if i in (0,7): raster.save(out/f'page-{i+1}.png')
        assert '�' not in page.get_text()
assert all(bad not in md for bad in ['�','â€','Ã'])
files = [out/f for f in ['Review.md','Progression.pdf','R5.html','R5.json','R5-detail.json','natural.json','math.json','workbook.png','growth.json']]
files += [src/f for f in ['README.md','package.py','study.ts','check.cjs','report.py']]
files.append(Path('src/dev/camp/journey.ts'))
for f in files[3:7]:
    assert f.stat().st_mtime >= (src/'study.ts').stat().st_mtime
assert (out/'R5.html').stat().st_mtime >= (src/'report.py').stat().st_mtime
contents = {(f.name if f.parent==out else f.as_posix()):f.read_bytes() for f in files}
contents['SHA256.txt']=''.join(hashlib.sha256(v).hexdigest()+'  '+k+'\n' for k,v in contents.items()).encode()
with zipfile.ZipFile(out/'Progression.zip','w',zipfile.ZIP_DEFLATED) as archive:
    for k,v in contents.items(): archive.writestr(k,v)
with zipfile.ZipFile(out/'Progression.zip') as archive:
    assert archive.testzip() is None and set(archive.namelist())==set(contents)
    assert all(archive.read(k)==v for k,v in contents.items())
print('Verified',len(toc),'bookmarks and rendered pages,',len(contents),'archive members')
