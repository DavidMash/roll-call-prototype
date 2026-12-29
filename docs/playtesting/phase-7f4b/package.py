"""Build the local decision brief from completed captures and rendering checks."""
from pathlib import Path
from hashlib import sha256
from zipfile import ZipFile, ZIP_DEFLATED
import json, subprocess, shutil
import pymupdf as fitz

root = Path('artifacts/phase-7f4b')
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
    text(36,29,540,20,'ROLL CALL    /    7F.4B                                      DEVELOPMENT    34      •      LIVE DEFAULT    23',10,True,teal)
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
spread('One clearing, two views','Seeded Free Play. Watch new.webm from the home screen to Round 1. The letters rise from the Orange fire before the dashed route appears.',[
 'home|Home;new-moving|Ignition;new-hold|Hold',
 'new-depart|Departure;new-round|First turn;instant-round|Instant'])
spread('A little more height','Matched inspector frames. The extra height helps the smaller landscape word while preserving letter spacing, flight paths and clearance from the moon.',[
 'classic390|Previous;tall390|115% height',
 'classic844|Previous landscape;tall844|Adopted landscape'])
spread('From victory to discovery','Seeded checkpoints enter the campaign results and discovery components. Watch receipt.webm and dealer.webm for the object movement and reveals.',[
 'receipt-results|First victory;receipt-camp|Book;receipt-ready|Trainer',
 'dealer-camp|Traveling sack;dealer-ready|Raised brow;camp-camp|Four watchers'])
spread('Visitors and reactions','Controlled Quest checkpoints use the campaign visitor and settlement surfaces. The Caravan keeps multiple pairs. The Wanderer is one person.',[
 'interrupt|Roadside marker;curious|Curious;pilgrim-settlement|Delighted',
 'caravan-approach|Arrival;caravan-settlement|Settlement'])
spread('Edges that survive sampling','Matched Simplified B maps. Follow the roofline and pine branches, then compare the ridges. The route and landmark selection stay fixed.',[
 'classicvillage|Previous village;tallvillage|Refined village',
 'classicpeaks|Previous ridges;tallpeaks|Refined ridges'])
spread('Fire and the ivory flag','Selected landmarks retain their burn evidence. The dark edge under the pennant separates the cloth from White fire.',[
 'road|Travel;fire|Conquest;flag|Ivory standard',
 'classicwhite|Previous edge;tallwhite|Refined edge'])
spread('Color follows the campaign','Controlled presentations show a severe Camp, a successful transformation and the restored Free Play identity. Intensity stays independent of hue.',[
 'severe-camp|Severe fire;engulf|Transformation;return|Home after reload',
 'wide-hold|Landscape;wide-depart|Departure'])
begin('Review on the local server','Use the links with the review server running. Checkpoints reset their own review slots. Full-size PNGs and continuous WebM takes accompany this brief.')
photos([('reduced-hold','Reduced motion'),('power','Guardian POWER'),('turn','Battle')],165,270)
for i,(label,path) in enumerate([
 ('Start a new campaign','camp-review?identity=new&reset&pilot&seed=coal-8&speed=sequenced'),
 ('Dealer discovery','camp-review?identity=dealer&reset&art=integrated&pilot&speed=sequenced'),
 ('Caravan settlement','camp-review?pockets&reset&results&leg=2&assignment=caravan&scene=full&art=integrated&speed=sequenced'),
 ('White conquest','camp-review?identity=win&level=4&art=integrated&pilot&reset&speed=sequenced'),
 ('Compare title treatments','pixel-lab?letters=tall&ms=2300&phone=1')]):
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
# Remove only the initial blank white browser document. Require every subsequent
# decoded frame to match the capture, including the black opening and exit.
def decode(f, *args):
    return subprocess.check_output(['ffmpeg','-nostdin','-v','error','-xerror','-threads','1','-i',str(f),*args])
def hashes(f):
    result=decode(f,'-f','framemd5','-')
    return [row.split(b',')[-1] for row in result.splitlines() if row and row[:1]!=b'#']
(root/'clips').mkdir(exist_ok=True)
takes=sorted((root/'takes').glob('*.webm'))
assert len(takes)==14
for take in takes:
    clip=root/'clips'/take.name
    lum=decode(take,'-frames:v','60','-vf','scale=1:1','-pix_fmt','gray','-f','rawvideo','-')
    start=next(i for i,l in enumerate(lum) if l<200)
    if not clip.exists() or clip.stat().st_mtime<=take.stat().st_mtime:
        decode(take,'-vf',f'trim=start_frame={start},setpts=PTS-STARTPTS','-fps_mode','passthrough',
               '-c:v','libvpx-vp9','-threads','1','-speed','6','-lossless','1','-y',str(clip))
    assert hashes(clip)==hashes(take)[start:],take
clips=sorted((root/'clips').glob('*.webm'))
assert len(clips)==14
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
files=[file,report,root/'frames.json',root/'cleanup.json']+shots+clips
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
