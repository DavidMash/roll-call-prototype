"""Build the local decision brief from completed captures and rendering checks."""
from pathlib import Path
from hashlib import sha256
from zipfile import ZipFile, ZIP_DEFLATED
import json, subprocess, shutil
import pymupdf as fitz

root = Path('artifacts/phase-7f4d')
docs = Path(__file__).parent
root=root.resolve()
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
    text(36,29,540,20,'ROLL CALL    /    7F.4D                                      DEVELOPMENT    34      •      LIVE DEFAULT    23',10,True,teal)
    text(36,60,540,41,title,23,True,navy)
    text(36,105,540,61,subtitle,12)
    page.draw_line((36,742),(576,742),color=teal,width=.8)
    text(36,753,536,20,'PLAYTEST REVIEW      /      CAMPAIGN ART                                           %02d' % len(pdf),9,True,teal)
def note(y,title,description):
    text(36,y,540,23,title,13,True,teal)
    text(36,y+26,540,78,description)
def photos(names,y=170,h=415):
    width=550/len(names)
    for i,(name,label) in enumerate(names):
        x=36+i*width
        page.insert_image((x,y,x+width-10,y+h),filename=str(root/'shots'/(name+'.png')))
        text(x,y+h+9,width-9,49,label,10,True)
def spread(title,caption,rows):
    begin(title,caption)
    for i,row in enumerate(rows):
        photos([tuple(item.split('|')) for item in row.split(';')],165+i*280,228)
shots=root/'shots'
for n,dpr in [('one',1),('two',2)]:
    shutil.copyfile(root/'plates'/f'{dpr}-040b14.png',shots/f'plate-{n}.png')

def detail(src,name,rect,step):
    im=fitz.Pixmap(str(shots/(src+'.png')))
    assert im.n==3 and im.width==390
    x,y,r,b=rect
    raw=im.samples
    data=bytearray()
    for j in range(y,b):
        row=raw[(j*390+x)*3:(j*390+r)*3]
        data.extend(b''.join(row[i:i+3]*step for i in range(0,len(row),3))*step)
    fitz.Pixmap(fitz.csRGB,(r-x)*step,(b-y)*step,bytes(data),False).save(str(shots/f'detail-{name}.png'))

for src,key in [('prior-gear','old'),('native-gear','new')]:
    detail(src,key,(66,462,207,594),6)
for src,key in [('prior-dealer','prior'),('dealer-ready','dealer')]:
    detail(src,key,(126,234,264,302),8)
detail('plate-one','ruins',(0,298,390,660),3)
detail('win-flag','map',(5,220,385,616),3)
spread('An Orange beginning','Seed coal-8 in a new Free Play run. Compare the rounded white letters, native lower line and repeated village roofs. Play new.webm to see the complete departure.',[
 'prior-home|4B home;home|Hybrid home;new-moving|Rising letters',
 'prior-title|4B clearing;title|Hybrid clearing;map|First departure'])
spread('A closer look at the gear','Top row shows the earlier Hybrid inspector and new equipment under the same flat lighting. Compare silhouette and detail. The lower pair uses the same camera and seed.',[
 'detail-old|4C equipment;detail-new|Native equipment',
 'prior-map|4B map;map|Hybrid map'])
spread('Black pupils in yellow eyes','The film keeps the asymmetric brow and separate halo. The pupil boundary is resolved before the fade. The flat plate isolates these same materials from the scene.',[
 'detail-prior|Previous Dealer;detail-dealer|Integrated Dealer',
 'dealer-camp|Lift;dealer-ready|Identified;plate-one|Flat proof'])
spread('At the edge of the fire','The four discoveries retain their own pivots. Look for the suspended book, the handle just before impact and the separation of crimson eyes from blue fire.',[
 'receipt-camp|Trainer;opening-camp|Inferno;smith-camp|Smith',
 'camp-camp|Four watchers;severe-camp|Severe;caravan-approach|Visitor'])
spread('What remains after the fire','The comparison plate pairs eleven families with their damaged forms. The castle keeps its separate victory pennant. The lower pair uses controlled Chapter 5 checkpoints.',[
 'detail-ruins|Individual silhouettes;detail-map|White fire',
 'peace-flag|Peaceful;road|Last approach;win-flag|Infernal'])
spread('Continuity across encounters','The artwork follows the existing quest, combat and Engulfment components. The status bar on return reflects the surviving Free Play identity.',[
 'pilgrim-settlement|Wanderer;caravan-settlement|Caravan;power|POWER',
 'wide-hold|Short landscape;engulf|Engulfment;return|Home after reload'])
begin('Review on the local server','Use the links with the review server running. Checkpoints reset their own review slots. Full-size PNGs and continuous WebM takes accompany this brief.')
photos([('reduced-hold','Reduced motion'),('power','Guardian POWER'),('turn','Battle')],165,270)
for i,(label,path) in enumerate([
 ('Start a new campaign','camp-review?identity=new&reset&pilot&seed=coal-8&speed=sequenced'),
 ('Dealer discovery','camp-review?identity=dealer&reset&art=integrated&pilot&speed=sequenced'),
 ('Caravan settlement','camp-review?pockets&reset&results&leg=2&assignment=caravan&scene=full&art=integrated&speed=sequenced'),
 ('White conquest','camp-review?identity=win&level=4&art=integrated&pilot&reset&speed=sequenced'),
 ('Inspect raw materials','pixel-lab?proof')]):
    y=495+i*41
    text(36,y,525,28,label,13,True,teal)
    page.insert_link({'kind':fitz.LINK_URI,'uri':'http://127.0.0.1:5174/'+path,'from':fitz.Rect(36,y,535,y+25)})

pdf.set_toc(toc)
file=root/'Pixel.pdf'
pdf.save(file,deflate=True,garbage=4)
pdf.close()
with fitz.open(file) as book:
    assert book.get_toc()==toc and len(book[-1].get_links())==5
    for p in book:
        assert len(p.get_text())>160 and not p.get_pixmap().is_unicolor
        assert not any(bad in p.get_text() for bad in ('�','â€','Ã'))
# Copy complete takes byte-for-byte. Include the browser's initial document.
(root/'clips').mkdir(exist_ok=True)
takes=sorted((root/'takes').glob('*.webm'))
assert len(takes)==18
for take in takes:
    shutil.copyfile(take,root/'clips'/take.name)
    assert (root/'clips'/take.name).read_bytes()==take.read_bytes()
clips=sorted((root/'clips').glob('*.webm'))
assert len(clips)==18
shots=sorted(f for f in (root/'shots').glob('*.png') if not f.name.startswith('proof-'))
latest=max(f.stat().st_mtime for f in [Path('src/App.tsx'),*Path('src/components/pixel').glob('*'),Path('src/dev/pixel/Lab.tsx'),Path('src/components/CampArrival.tsx'),Path('src/components/RunMapTransition.tsx'),Path('src/components/Prologue.tsx'),Path('src/dev/KingdomConquest.tsx')] if '.test.' not in f.name)
assert len(shots)>=40 and (root/'frames.json').stat().st_mtime>=latest
for f in takes+clips+shots:
    assert f.stat().st_mtime>=latest and f.stat().st_size>4096,f
for f in clips:
    details=json.loads(subprocess.check_output(['ffprobe','-v','error','-show_entries','packet=pts_time:stream=width,height','-of','json',str(f)]))
    assert float(details['packets'][-1]['pts_time'])>=1.5 and details['streams'][0]['width']>=390, f
    # Decode through the final frame and require movement in every recording.
    result=subprocess.check_output(['ffmpeg','-nostdin','-threads','1','-v','error','-xerror','-i',str(f),'-f','framemd5','-'])
    assert len({row.split(b',')[-1] for row in result.splitlines() if row and row[:1]!=b'#'})>10,f
for f in shots:
    assert not fitz.Pixmap(str(f)).is_unicolor
report=root/'README.md'
shutil.copyfile(docs/'README.md',report)
assert not any(bad in report.read_text(encoding='utf8') for bad in ('�','â€','Ã'))
plates=sorted((root/'plates').glob('*.png'))
assert len(plates)==15 and all(f.stat().st_mtime>=latest for f in plates)
links=' '.join(f'<a href="{f.relative_to(root).as_posix()}">{f.stem}</a>' for f in shots+plates)
gallery=root/'index.html'
gallery.write_text((docs/'gallery.html').read_text(encoding='utf8').replace('LINKS',links).replace('TAKES',json.dumps([f.stem for f in clips])),encoding='utf8')
files=[file,report,gallery,root/'frames.json',root/'baseline.json',root/'cleanup.json',root/'materials.json']+shots+clips+plates
manifest=root/'SHA256.txt'
manifest.write_text(''.join(sha256(f.read_bytes()).hexdigest()+'  '+f.relative_to(root).as_posix()+'\n' for f in files),'utf8')
with ZipFile(root/'Pixel.zip','w',ZIP_DEFLATED) as z:
    for f in files+[manifest]:z.write(f,f.relative_to(root).as_posix())
with ZipFile(root/'Pixel.zip') as z:
    assert z.testzip() is None and len(z.namelist())==len(files)+1
    for entry in z.read('SHA256.txt').decode('utf8').splitlines():
        digest,name=entry.split('  ',1)
        assert sha256(z.read(name)).hexdigest()==digest
print(len(toc),'bookmarks',len(shots),'screens',len(clips),'decoded clips',len(files)+1,'verified files')
