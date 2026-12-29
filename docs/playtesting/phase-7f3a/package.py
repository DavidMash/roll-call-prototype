"""Build the local decision brief from completed captures and replay aggregates."""
from pathlib import Path
from hashlib import sha256
from zipfile import ZipFile, ZIP_DEFLATED
import json, subprocess, shutil
import pymupdf as fitz

root = Path('artifacts/phase-7f3a')
docs = Path(__file__).parent
import csv
root=root.resolve()
def data(name):
    return list(csv.DictReader((root/name).open(encoding='utf8')))
stats={r['group']:r for r in data('distribution.csv')}
matches=data('battles.csv')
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
    text(36,29,540,20,'ROLL CALL    /    7F.3A                                      DEVELOPMENT    33      •      LIVE DEFAULT    23',10,True,teal)
    text(36,60,540,41,title,23,True,navy)
    text(36,105,540,61,subtitle,12)
    page.draw_line((36,742),(576,742),color=teal,width=.8)
    text(36,753,536,20,'PLAYTEST REVIEW      /      COMPETITIVE PRESSURE                                           %02d' % len(pdf),9,True,teal)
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
        page.insert_image((x,y,x+width-10,y+h),filename=str(root/'shots'/(name+'.png')))
        text(x,y+h+9,width-9,49,label,10,True)
begin('POWER brings the threat back','Use B as a playtest starting point. Keep its requirement ratio, but review mature Training before release. Late bursts are already strong without a signature XMULT.')
table(175,[['Profile','Human wins','Human KOs','NPC KOs','Turns','Hand P90']]+
    [[m,s['wins']+'/68',s['humanKO'],s['npcKO'],s['turns'],s['handP90']+'%'] for m in ['Current','A','B','C'] for s in [stats[m+' all']]], [80,100,100,85,75,100])
note(340,'What changed in 68 matched starts per profile','Current forced no human Last Stands. Model A brought 12. B produced 41 with 12 successful responses. C produced 57 with 27 saves, alongside a still heavier upper tail. One shared controller and a simple human policy limit inference.')
note(465,'Why the median alone can mislead','In B’s solo controls, the median Hand covered 34% of an End Zone. At Chapters 16–100 it reached 102%, with 19 of 37 Hands covering the entire zone. Strong openers also end fights before weaker Hands are used.')
note(590,'Where to look first','Start with mature.webm and human-recovery-hexer.webm. Compare the same Chapter 16 opening in late.webm and burst.webm. The clips are continuous browser excerpts. The CSV links let you take over from the start.')
begin('One score, distinct factors','The Chapter 1 King has no POWER tile. The second Chapter introduces the fourth factor. Missing Pair is an explicit display control used only for the right-hand capture.')
photos([('intro','Chapter 1 • native'),('first','Chapter 2 • ×4'),('conditional','XMULT ×3 and POWER ×4')],168,360)
note(605,'Inspect the decision','Open the score details for exact values. LAB shows the last decision and pre-POWER product, rounded Hand points and percentage of the zone. All 2,701 manual previews agreed with the Hand award before separate Trial consequences.')
begin('Pressure has a timing cost','A high Hand can force a response. The responding side still owns its AP. Recovering can reverse the threat within the same turn.')
photos([('developing','Dungeon • Chapter 5'),('mature','Horatio • counterattack'),('extreme','Chapter 100 • compact')],170,360)
note(607,'Do not multiply the old Roster','R5’s Chapter 16 King scored 108,939. Multiplying that total by 1,075,000,000 would imply 117.1 trillion. The new controlled Severus scored 684.24 billion over 21 turns. This is a different player and decision path.')
begin('The secondary encounters','Coefficients act on scheduled growth. They never modify an End Zone. Keep Police and Enforcer initiative distinct. The roadside samples are too small for final tuning.')
photos([('assistance','Wanderer • assistance'),('police','Police • failed escape'),('human-recovery-hexer','Hexer • human recovers')],170,360)
note(607,'Keep equipment doing real work','The Enforcer spent two turns setting up before a large burst. The Hexer can threaten recovery even with bounded Training. Check both on modest human builds. The Wanderer never independently supplied a full zone in five assists.')
begin('Review at phone proportions','A narrow landscape example and deterministic local starting points. Run the review server on port 5174. Select a link to play, or append &auto to watch.')
photos([('corrupted-landscape','The Blight • 844 × 390')],155,243)
for i,(idx,title) in enumerate([(3,'First POWER'),(29,'Clockwork reversal'),(36,'Grand Illusion'),(55,'Hexer recovery'),(50,'Extreme values')]):
    y=466+i*44
    text(36,y,535,29,title+'    /    '+matches[idx*4+2]['link'].split('?')[1],9)
    page.insert_link({'kind':fitz.LINK_URI,'from':fitz.Rect(36,y,576,y+34),'uri':matches[idx*4+2]['link']})
pdf.set_toc(toc)
file=root/'POWER.pdf'
pdf.save(file,deflate=True,garbage=4)
pdf.close()
with fitz.open(file) as book:
    assert book.get_toc()==toc and len(book[-1].get_links())==5
    for p in book:
        assert len(p.get_text())>160 and not p.get_pixmap().is_unicolor
        assert not any(bad in p.get_text() for bad in ('�','â€','Ã'))
clips=sorted((root/'clips').glob('*.webm'))
assert len(clips)==16
shots=sorted((root/'shots').glob('*.png'))
latest=max(Path(f).stat().st_mtime for f in ['src/dev/powerLab/Lab.tsx','src/dev/powerLab/model.ts','src/components/ScoreResolution.tsx'])
for f in clips+shots:
    assert f.stat().st_mtime>=latest and f.stat().st_size>4096,f
for f in clips:
    assert f.stem in [s.stem for s in shots]
    subprocess.run(['ffmpeg','-nostdin','-threads','1','-v','error','-xerror','-i',str(f),'-f','null','-'],check=True)
for f in shots:
    assert not fitz.Pixmap(str(f)).is_unicolor
report=root/'README.md'
shutil.copyfile(docs/'README.md',report)
files=[file,report,root/'battles.csv',root/'distribution.csv']+[root/f'{i}.json'for i in range(6)]+shots+clips
manifest=root/'SHA256.txt'
manifest.write_text(''.join(sha256(f.read_bytes()).hexdigest()+'  '+f.relative_to(root).as_posix()+'\n' for f in files),'utf8')
with ZipFile(root/'POWER.zip','w',ZIP_DEFLATED) as z:
    for f in files+[manifest]:z.write(f,f.relative_to(root).as_posix())
with ZipFile(root/'POWER.zip') as z:
    assert z.testzip() is None and len(z.namelist())==len(files)+1
print(len(toc),'bookmarks',len(shots),'screens',len(clips),'decoded clips',len(files)+1,'verified files')
