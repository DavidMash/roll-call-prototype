"""Build the local decision brief from completed captures and replay aggregates."""
from pathlib import Path
from hashlib import sha256
from zipfile import ZipFile, ZIP_DEFLATED
import json, subprocess, shutil
import pymupdf as fitz

root = Path('artifacts/phase-7f3b')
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
    text(36,29,540,20,'ROLL CALL    /    7F.3B                                      DEVELOPMENT    34      •      LIVE DEFAULT    23',10,True,teal)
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
begin('POWER in campaign battles','Revision 34 keeps Chapter 1 familiar. From Chapter 2 the fourth tile shows the opponent’s permanent multiplier. Inspect exact scores for a participant breakdown.')
photos([('intro','Chapter 1 • historical'),('first','Chapter 2 • earned build'),('mature','Chapter 16 • mature gear')],170,360)
note(596,'Where to start','Watch first.webm. The clock-22 player reaches King Severus through campaign commands, survives Last Stand and can fight back. Other campaign clips use controlled saves. Only conditional.webm uses the comparison inspector.')
begin('Less routine pressure, room for bursts','68 matched starts per profile. The same immediate-score policy controls the human in each pair. The existing autonomous controller plays the NPCs.')
table(170,[['Solo Guardians','Starts','Wins','Median','P90','Full zone','Turns']]+[
 [band+' / '+m, r['n'],r['wins'],r['handP50']+'%',r['handP90']+'%',r['full']+'/'+r['hands'],r['turns']] for band in ('early','middle','late') for m in ('B','Final') for r in [stats[m+' '+band]]],[117,63,62,76,77,85,60])
note(384,'Read by stage','Human wins. Each percentile measures one opposing Hand against the End Zone. Early covers Chapters 1–5, middle 7–15 and late 16–100. Excludes initiative swaps, allies and exceptional builds.')
note(498,'Watch early decisions','Five of six developing builds lost. Three runs share the same Chapter 2 start. Only one of 48 opposing Hands filled a zone alone. Check options over long fights before adjusting introductory difficulty.')
note(610,'Keep the Vassalized combination','Match 49 fell from 20.52 to 11.25 zones on one Full House. Both teams recovered and the player won on turn four. The separate campaign burst clip shows a different Chapter 50 battle.')
begin('A chance to answer','The threshold signals a response window. A committed Knockout decides the battle. Inspect both the opponent and team when reviewing a large lead.')
photos([('recovery','Militant • opponent responds'),('defeat','Vassalized • defeat'),('conquest-after','Clockwork • conquest')],170,365)
note(598,'Across all starts','Human recoveries rose from 12/41 to 19/44. Opponents recovered 21/49 times. Eleven encounters ended in exhaustion. Five exceptional builds won by Knockout within two turns.')
begin('Who owns the multiplier?','The Wanderer contributes to the home team with independent POWER. Police escalation stays in encounter terms. The Hexer keeps the personalized cursed Roster.')
photos([('ally','Wanderer'),('police','Police'),('hexer','Hexer')],170,365)
note(600,'Scheduled ratios','Divide the scheduled requirement by the same leg in Chapter 1. Multiply by 1 for Guardians, 0.60 for Wanderer, 0.70 for Police and Hunter, 0.85 for Hexer or 1.20 for Enforcer. Round only the completed Hand.')
begin('Large numbers and conditional effects','The comparison inspector can force Missing Pair for a four-box test. Campaign opponents receive no extra Flames. The player retains INFERNO.')
photos([('conditional','Lab • XMULT and POWER'),('extreme','Chapter 100'),('enforcer','Enforcer')],170,365)
note(600,'A stable plateau','Support / preferred Training rises from 1 / 3 to 2 / 4 in Chapter 4, then 2 / 5 from Chapter 7. Equipment adds combinations until Chapter 16. See README.md for the complete development tables.')
begin('Playable campaign checkpoints','Run the local review server at port 5174. Each link resets its isolated review slot. Select Continue Free Play. Add &pilot for automatic human commands.')
photos([('landscape','Short landscape • Chapter 10')],155,243)
for i,key in enumerate(['earned','7-militant','5-draconian-ally','50-vassalized','100-clockwork']):
    y=466+i*44
    url='http://127.0.0.1:5174/camp-review?reset&powerBattle='+key
    text(36,y,535,29,url,11)
    page.insert_link({'kind':fitz.LINK_URI,'from':fitz.Rect(36,y,576,y+34),'uri':url})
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
assert len(clips)==14
shots=sorted((root/'shots').glob('*.png'))
latest=max(Path(f).stat().st_mtime for f in ['src/dev/powerLab/Lab.tsx','src/game/npcPower.ts','src/game/battlePersistence.ts','src/dev/AlliedStage.tsx','src/components/ScoreResolution.tsx'])
for f in clips+shots:
    assert f.stat().st_mtime>=latest and f.stat().st_size>4096,f
for f in clips:
    assert f.stem in [s.stem for s in shots]
    subprocess.run(['ffmpeg','-nostdin','-threads','1','-v','error','-xerror','-i',str(f),'-f','null','-'],check=True)
for f in shots:
    assert not fitz.Pixmap(str(f)).is_unicolor
report=root/'README.md'
shutil.copyfile(docs/'README.md',report)
assert not any(bad in report.read_text(encoding='utf8') for bad in ('�','â€','Ã'))
assert len(shots)==32 and len(matches)==136
assert stats['Final late']['handP50']=='70.27' and stats['B late']['handP50']=='102.27'
files=[file,report,root/'battles.csv',root/'distribution.csv']+[root/f'{i}.json'for i in range(6)]+shots+clips
manifest=root/'SHA256.txt'
manifest.write_text(''.join(sha256(f.read_bytes()).hexdigest()+'  '+f.relative_to(root).as_posix()+'\n' for f in files),'utf8')
with ZipFile(root/'POWER.zip','w',ZIP_DEFLATED) as z:
    for f in files+[manifest]:z.write(f,f.relative_to(root).as_posix())
with ZipFile(root/'POWER.zip') as z:
    assert z.testzip() is None and len(z.namelist())==len(files)+1
    for entry in z.read('SHA256.txt').decode('utf8').splitlines():
        digest,name=entry.split('  ',1)
        assert sha256(z.read(name)).hexdigest()==digest
print(len(toc),'bookmarks',len(shots),'screens',len(clips),'decoded clips',len(files)+1,'verified files')
