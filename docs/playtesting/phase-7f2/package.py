"""Build the local decision brief from completed captures and replay aggregates."""
from pathlib import Path
from hashlib import sha256
from zipfile import ZipFile, ZIP_DEFLATED
import json, subprocess, shutil
import pymupdf as fitz

root = Path('artifacts/phase-7f2')
docs = Path(__file__).parent
def read(name):
    return json.loads((root / (name + '.json')).read_text('utf8'))

history = read('historical')
runs = read('runs')
curves = read('curves')
windows = history['windows']
pays = [x for x in history['changes'] if 'held' in x]
crafts = [x for x in history['changes'] if 'kind' in x]
def totals(rows, keys):
    return {k: sum(x[k] for x in rows) for k in keys.split()}

r5 = totals(pays, 'base interest revised sequence old newT jackpot')
assert list(r5.values()) == [480,910,426,525,364,634,951]
for k in ('fusion','forge'):
    r5[k] = totals([x for x in crafts if x['kind']==k],'paid cost')
assert r5['fusion']==dict(paid=430,cost=860) and r5['forge']==dict(paid=184,cost=184)
assert next(x['i'] for x in crafts if x['projectedT'] < 0)==129
assert len(windows)==14 and len(pays)==96
offers = [sum(bool(v[k].get('tier')) for v in windows) for k in 'ABCD']
assert offers==[3,4,5,6]
groups = {}
for rev in (31,32):
    group = [x for x in runs if x['rev']==rev]
    assert len({(x['seed'],x['style']) for x in group})==15
    groups[rev] = totals(group,'clears merchant visible bonfire training income temper level')
    groups[rev]['investment'] = sum(x['spend']['flameInvestment'] for x in group)
assert [list(g.values()) for g in groups.values()] == [[148,3,38,3,410,2320,294,0,338],[175,3,60,3,703,3529,516,0,647]]
summary = dict(r5=r5, offersABCD=offers, journeys=groups)
(root/'summary.json').write_text(json.dumps(summary,indent=2),'utf8')
shutil.copyfile(docs/'README.md',root/'Review.md')
pdf = fitz.open()
toc = []
navy = (.055,.107,.17)
ink = (.13,.21,.29)
teal = (.0,.40,.41)
def text(x,y,w,h,s,size=11,bold=False,color=ink):
    spare = page.insert_textbox((x,y,x+w,y+h),str(s),fontname='Strong' if bold else 'Body',
                                fontsize=size,color=color,lineheight=1.32)
    assert spare>=0,(s,spare)
def begin(title, subtitle):
    global page
    page=pdf.new_page(width=612,height=792)
    page.insert_font(fontname='Body', fontfile='C:/Windows/Fonts/segoeui.ttf')
    page.insert_font(fontname='Strong', fontfile='C:/Windows/Fonts/seguisb.ttf')
    toc.append([1,title,len(pdf)])
    text(36,29,540,20,'ROLL CALL    /    7F.2                                      DEVELOPMENT    32      •      LIVE DEFAULT    23',10,True,teal)
    text(36,60,540,41,title,23,True,navy)
    text(36,105,540,61,subtitle,12)
    page.draw_line((36,742),(576,742),color=teal,width=.8)
    text(36,753,536,20,'PLAYTEST REVIEW      /      PROGRESSION & ECONOMY                                           %02d' % len(pdf),9,True,teal)
def table(y,rows,widths,h=26):
    assert sum(widths)==540
    for i,row in enumerate(rows):
        page.draw_rect((36,y,576,y+h),color=None,fill=navy if not i else ((.91,.96,.96) if i%2 else (.96,.97,.98)))
        x=36
        for j,(v,w) in enumerate(zip(row,widths,strict=True)):
            text(x+6,y+4,w-10,h-4,v,10,i==0 or j==0,(1,1,1) if not i else ink)
            x+=w
        y+=h
def note(y,title,description):
    text(36,y,540,23,title,13,True,teal)
    text(36,y+26,540,78,description)
def photos(names,y=170,h=415):
    width=550/len(names)
    for i,(name,label) in enumerate(names):
        x=36+i*width
        page.insert_image((x,y,x+width-10,y+h),filename=str(root/(name+'.png')))
        text(x,y+h+9,width-9,49,label,10,True)
begin('What changes on a clear?', 'A fresh development campaign banks 10G on a qualifying clear. At 50G held, base plus Interest falls from 15G to 14G. At 80G the two rules pay equally.')
photos([('seeded','Seeded • clock-22, reloaded'),('held','Controlled • 65G held'),('cap','Controlled • 2,560G held')],166,370)
note(603,'Keep these settings for human playtesting','The biggest tradeoff is equipment development. More Overkill pays for early combinations, but repeated high-level matching consumes Temper faster than R5 earned it. Watch which projects players postpone.')
begin('Saving versus spending','Theoretical clear with no modifiers. Both columns use the same pre-payment wallet. Independent payouts are excluded.')
gold = [0,5,10,20,40,50,80,160,320,640,1280,2560,5120,81920,83886080]
def rate(g):
    return sum(g>=5*2**i for i in range(25))
table(166,[['Held G','Old','New','Old + base','New + base','New at cap 25']]+
      [[f'{g:,}',min(10,g//5),min(10,rate(g)),5+min(10,g//5),10+min(10,rate(g)),rate(g)] for g in gold],
      [100,65,65,100,100,110],25)
note(593,'Interest upgrades now need very large reserves','The first point above the standard cap requires 5,120G. No R5 snapshot reached even the revised base cap. Tax Evasion doubles both credited Interest and its ceiling. It does not double held Gold.')
begin('Developing equipment','Matching effects combine levels. The new normal price is twice the resulting level sum. Combining different effects still multiplies the two ratings.')
table(163,[['Jackpot','Buy I copies','Paid clear','Feed old / new T','Balanced old / new T']]+
      [[v['n'],v['buy'],v['payout'],f"{v['linear']//2} / {v['linear']}",f"{v['balanced']//2} / {v['balanced']}"] for v in curves['jackpot']],[74,97,83,132,154])
note(365,'A paid clear requires actual participation','Five paying clears recover the modeled purchase Gold at any level. That excludes Temper and other opportunities. A direct higher-level award avoids the entire combination tree.')
page.insert_image((36,471,366,705),filename=str(root/'mixed.png'))
page.insert_image((384,460,576,711),filename=str(root/'match.png'))
text(36,687,335,40,'Controlled • mixed 16T / matching 10T',10,True)
begin('Exceptional clears pay more','Each additional 20% of Goal earns one whole Temper. The first five units cost the same excess Score as before. Higher caps do not double the rate.')
table(165,[['Score / Goal','Old','New','New + I','New + II']]+[[str(i*20+100)+'%',min(i,5),min(i,10),min(i,15),min(i,20)] for i in [0,1,4,5,6,9,10,15,20]],[140,100,100,100,100],23)
photos([('early-summary','Controlled • 10T'),('upgrade-summary','Controlled • 20T')],410,275)
begin('R5   /   What would run short?', 'Historical revision 23. All 2,719 accepted actions and 6,768 events reconstructed. The revised column prices those same observations independently.')
table(166,[['Source or cost','Recorded','Repriced','Change'],['Base Gold',480,960,'+480'],['Interest',910,426,'−484'],['Gross Gold',4297,4293,'−4'],['Overkill T',364,634,'+270'],['Gross Temper',703,973,'+270'],['Matching T',430,860,'+430'],['Different T',184,184,'0']],[210,110,110,110])
table(398,[['Through Chapter','Fixed ΔG','Carried ΔG','Carried ΔT'],[5,'+21','+49','−44'],[10,'+16','+66','−53'],[16,'−4','+95','−160']],[180,120,120,120])
note(533,'First break • action 129, Round 7','Carrying previous changes forward leaves 7T for Basic V at 10T. At historical wallets alone the first shortfall comes at action 1,089, Round 39. All downstream totals are accounting projections. No negative balance was played.')
note(642,'What stays valuable','Jackpot still accounts for 951G across 43 credited clears. Check direct acquisition and recurring activations before drawing conclusions from the cost of matching alone.')
begin('R5   /   The six possible Deals','Fixed historical checkpoints. A uses six and the old gate. B changes only the window. C changes only Die eligibility. D combines both. Cells show permanent factors.')
table(164,[['Ch','Six ×','Five ×','A','B','C','D','D requests']]+
      [[v['round']//6,round(v['A']['power'],2),round(v['B']['power'],2)]+[v[k].get('award','–') for k in 'ABCD']+[v['D'].get('die') or '–'] for v in windows],[48,75,75,55,55,55,55,122],24)
note(550,'Chapter 4 • a near miss becomes Tier II','Best Five raises ×10.75 to ×14.06. Jackpot VIII bridges the remaining deficit. With six Rounds the assisted offer reaches Tier I instead.')
note(642,'Chapter 12 • two routes to a Deal','Best Five passes ×15 before Die interest. The combination pays ×25, as does Best Five with the original gate. At Chapter 13 the same ×50 award now leaves Die 118 intact.')
begin('The Die makes up the difference','Controlled campaign checkpoint. Five ×12 clears and one ×1 yield ×12 under Best Five. Basic X in Storage contributes 7.5 interest against a 6.69 deficit.')
photos([('accept-meter','Flames then equipment'),('accept-offer','Explicit sacrifice'),('accept-receipt','Accepted • permanent ×15')],162,383)
note(615,'Two separate outcomes','Accepting surrenders both contributing Flames and the requested Die. Refusal keeps all three and continues to Flame selection. Watch accept.webm and refuse.webm from the same starting point.')
begin('What the policies could reach','Three seeds, five decision policies, two revisions. These are recorded engine outcomes. Longer survival also increases total opportunities to earn and spend.')
table(165,[['Across 15 runs','Revision 31','Revision 32']]+[[label,groups[31][key],groups[32][key]] for label,key in zip(
    ['Clears','Merchant visits (runs)','Clears holding 40G+','Bonfire seen (runs)','Training purchases','Gross Gold','Earned Temper','Engulfments','Invested Gold'],groups[31])],[270,135,135])
note(461,'Small sample, no natural Deal','All runs ended in defeat. The Right Hand policies reached the Smith with affordable projects. None of these policies attempts Forging. The controlled offers test a reachable calculation without estimating how often players will see it.')
note(575,'Questions for the next human sessions','Record balances on the first Smith visit, postponed equipment combinations, Merchant opportunities lost to spending, and how often a tempting sacrifice is refused. Check whether Interest upgrades still feel worth choosing.')
pdf.set_toc(toc)
pdf.subset_fonts()
book=root/'Progression.pdf'
pdf.save(book,garbage=4,deflate=True)
pdf.close()
with fitz.open(book) as doc:
    assert doc.get_toc()==toc
    for p in doc:
        pix=p.get_pixmap()
        assert p.get_text().strip() and pix.width==612
        if p.number in (0,2,5): pix.save(root/f'proof-{p.number}.png')
    assert '×15' in doc[6].get_text()
media=[]
newest=max(f.stat().st_mtime for f in Path('src').rglob('*') if f.is_file() and '.test.' not in f.name)
clips='early held cap upgrade match mixed accept refuse overflow'.split()
shots=clips+['seeded']+[x+'-summary' for x in clips[:4]]+[x+'-'+y for x in clips[6:] for y in ['meter','offer']]+['accept-receipt','overflow-receipt']
for name in clips:
    movie=root/(name+'.webm')
    subprocess.run(['ffmpeg','-nostdin','-v','error','-xerror','-threads','1','-i',str(movie),'-f','null','-'],check=True)
    media.append(movie)
for name in shots:
    shot=root/(name+'.png')
    pix=fitz.Pixmap(str(shot))
    assert (pix.width,pix.height) in [(430,932),(844,390),(390,844)]
    media.append(shot)
assert all(f.stat().st_mtime>=newest for f in media),[f.name for f in media if f.stat().st_mtime<newest]
files=media+[book,root/'Review.md']+[root/(k+'.json') for k in ('summary','historical','runs','curves')]
assert not any(bad in (root/'Review.md').read_text('utf8') for bad in ('Ã','â€','�'))
def digest(data):
    return sha256(data).hexdigest()
manifest=root/'SHA256.txt'
manifest.write_text(''.join(digest(f.read_bytes())+'  '+f.name+'\n' for f in files),'utf8')
with ZipFile(root/'Progression.zip','w',compression=ZIP_DEFLATED) as z:
    for f in files+[manifest]: z.write(f,f.name)
with ZipFile(root/'Progression.zip') as z:
    assert z.testzip() is None
    assert all(digest(z.read(f.name))==digest(f.read_bytes()) for f in files+[manifest])
    print(len(z.namelist()),'entries,',len(toc),'bookmarks,',len(clips),'decoded videos,',len(shots),'screenshots')
