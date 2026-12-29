"""Build the local decision brief from completed captures and rendering checks."""
from pathlib import Path
from hashlib import sha256
from zipfile import ZipFile, ZIP_DEFLATED
import json, subprocess, shutil
import pymupdf as fitz

root = Path('artifacts/phase-7f4a')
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
    text(36,29,540,20,'ROLL CALL    /    7F.4A                                      DEVELOPMENT    34      •      LIVE DEFAULT    23',10,True,teal)
    text(36,60,540,41,title,23,True,navy)
    text(36,105,540,61,subtitle,12)
    page.draw_line((36,742),(576,742),color=teal,width=.8)
    text(36,753,536,20,'PLAYTEST REVIEW      /      PIXEL ART STUDY                                           %02d' % len(pdf),9,True,teal)
def note(y,title,description):
    text(36,y,540,23,title,13,True,teal)
    text(36,y+26,540,78,description)
def photos(names,y=170,h=415):
    width=550/len(names)
    for i,(name,label) in enumerate(names):
        x=36+i*width
        page.insert_image((x,y,x+width-10,y+h),filename=str(root/'shots'/(name+'.png')))
        text(x,y+h+9,width-9,49,label,10,True)
levels=['original','fine','medium','coarse']
begin('Let the fire write the title','Recommended for review     /     C opening     •     Medium scenery     •     Fine eyes\nSimplified geography keeps the outer villages legible and the path through Camp clear.')
photos([('C','01   /   Rising letters'),('opening-medium','02   /   Living title'),('origin','03   /   Same clearing')],165,385)
note(601,'Watch clips/rise.webm first','One Orange fire anchors both scenes. A 100 ms stagger lets the eye follow each letter before the completed mark holds for 1.1 seconds. The cut passes through black. The first route begins on the same seeded geography.')
begin('The same opening, three ways','A preserves the familiar isolated mark. B is quieter. C gives the off-center fire a role in the reveal. See classic, fade and rise in the clips folder.')
photos([('A','A    Existing'),('B','B    Stationary fade'),('C','C    From the hearth')],160,360)
photos([('early','0.57 s'),('C','1.33 s'),('opening-medium','2.30 s'),('origin','3.58 s'),('departure','4.21 s')],575,116)
for scene,desc,tip in [
('opening','The Orange title','The coarse grid costs too many small letter counters. The middle treatment keeps the weight of ROLL CALL and the firelit baseline.'),
('camp','The familiar clearing','Read the hammer head, book spine and the small Dealer eyebrow. Use Fine for watchers even when scenery uses Medium.'),
('map','The last approach','Same village, same route, same damage. Watch the slanted roof edges and the narrow openings in the gate.')]:
    begin(desc,'Original, then approximately 260, 195 and 130 samples across a 390 px phone. Open shots/ at full size to judge individual edges.')
    photos([(scene+'-'+s,s.title()) for s in levels],165,285)
    note(511,'What to compare',tip)
    note(626,'Sampling','The grid acts on art layers. Functional type, payments, controls and battle tiles stay on their normal rendering path. Short landscapes use their smaller dimension.')
begin('Landmarks worth losing','Draconian Kingdom     /     Village     /     lantern-8. Follow each column from quiet approach to burning castle. The simulation uses the complete set of original landmarks.')
for i,d in enumerate(['000000','122330','333333']):
    photos([(x+d,y) for x,y in zip('ABC',['A   Existing','B   Simplified','C   Bold'])],151+i*193,159)
begin('Seven routes through the fire','Seven outskirts paired with seven Kingdoms. The second row of each pair shows the same map after conquest. Watch the ivory pennant in Vassalized.')
for i,group in enumerate([['draconian','clockwork','hypnotized','corrupted'],['vassalized','feudal','militant']]):
    for j,end in enumerate(['','-end']):
        photos([(id+end,id.title()) for id in group],153+290*i+143*j,112)
begin('Warnings in the clearing','Only the illustration changes resolution. The three roadside symbols keep their original edges, type and size. The bottom pair shows the final journey and its consequence.')
photos([('quest','Quest'),('merchant','Merchant'),('police','Interruption')],165,165)
photos([('B111110','Low fire'),('B122330','Spreading'),('vassalized-end','White and ivory')],379,168)
note(600,'Preserve the route','The quieter B composition leaves space for interruptions. C can leave an unexplained detour where a cluster used to stand. Both use the full propagation graph, so a hidden relay can still carry heat.')

begin('Color without added force','Six moods, the same severe intensity. The moon advances one phase per panel. The second strip holds Orange constant while heat grows.')
photos([(k,k.title()) for k in ['orange','red','blue','green','white','purple']],160,180)
photos([(k,str(i)) for i,k in enumerate(['heat0','heat1','heat2','orange'])],390,246)
begin('A light beyond the grid','Keep the center bright and let the falloff carry warmth to the edge of the clearing. The stepped version shows a series of distinct rings.')
photos([('glow','Smooth   /   preferred'),('steps','Stepped   /   comparison')],158,465)
note(666,'Motion','Watch embers.webm for independent blinks, flicker and the equipment silhouette.')
begin('Who is watching?','Balanced composition, F2, 115% ambient. Watch the book and hammer when the Dealer wakes. Caravan approaches with the full group intact.')
photos([('bare','Empty'),('trainer','Trainer'),('wake','Dealer')],155,235)
photos([('arrival','Visitor'),('talk','Settlement'),('intro','Introduction')],447,236)
begin('Every face at Fine','Kings, visitors, supporting cast and Camp entities. Use the full-size sheet files for Original, Fine, Medium and Coarse at identical poses.')
photos([('sheet-fine','Full cast   /   sheet-fine.png')],159,535)
begin('Expression at phone scale','Within each strip     /     Original     •     Fine     •     Medium     •     Coarse\nEach pair of eyes comes from its original artwork. Inspect the -large files at full resolution.')
for i,(key,name) in enumerate([('pilgrim','Wanderer, curious'),('pilgrim-pleased','Wanderer, delighted'),('caravan','Caravan, group'),('Dealer','Dealer, raised brow'),('draconian','King Severus, narrow lids')]):
    photos([(key+'-row',name)],158+113*i,80)
begin('Keep the interface sharp','The last two frames come from isolated campaign checkpoints. The effects attach to portrait artwork inside the existing presentations.')
photos([('line','Dialogue'),('board','Allied turn'),('deal','Engulfment')],160,372)
note(592,'Keep Fine for expressions','Coarser settings introduce small gaps in thin brows and make tiny pupils hard to follow. Watch eyes.webm and visit.webm for different group scales.')
begin('A wide sky, a small screen','The short edge limits sample size in landscape. Reduced motion replaces letter travel with a stationary fade. Instant and Skip can go straight to the route.')
photos([('width320','320 × 568'),('reduced','Reduced motion'),('width768','Tablet')],158,264)
photos([('width667','667 × 375'),('width932','932 × 430')],487,164)
begin('Five live comparisons','Open these links with the local review server running. Use the 390 control to lock each panel to phone size. Choose Clean for an unobstructed view and Escape to restore controls.')
for i,(name,query) in enumerate([('Opening   /   A, B, C','compare=opening&phone=1'),('Clearing   /   four grids','scene=camp&compare=grids&phone=1'),('Village   /   three densities','scene=map&edge=Village&seed=lantern-8&kingdom=draconian&leg=6&compare=density'),('Caravan   /   speaking','scene=eyes&actor=caravan&pose=speaking&compare=grids'),('Conquest   /   White','scene=map&leg=conquest&damage=333333&hue=white&heat=3')]):
    y=180+69*i
    text(36,y,540,38,name+'    ›',14,True,teal)
    page.insert_link({'kind':fitz.LINK_URI,'from':fitz.Rect(36,y,576,y+34),'uri':'http://127.0.0.1:5174/pixel-lab?'+query})
note(573,'For review only','No campaign activation. Full-size frames, continuous WebM clips, browser timings, reproduction instructions and file checksums are included in the local archive.')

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
assert len(takes)==12
for take in takes:
    clip=root/'clips'/take.name
    lum=decode(take,'-frames:v','60','-vf','scale=1:1','-pix_fmt','gray','-f','rawvideo','-')
    start=next(i for i,l in enumerate(lum) if l<200)
    if not clip.exists() or clip.stat().st_mtime<=take.stat().st_mtime:
        decode(take,'-vf',f'trim=start_frame={start},setpts=PTS-STARTPTS','-fps_mode','passthrough',
               '-c:v','libvpx-vp9','-threads','1','-speed','6','-lossless','1','-y',str(clip))
    assert hashes(clip)==hashes(take)[start:],take
clips=sorted((root/'clips').glob('*.webm'))
assert len(clips)==12
shots=sorted(f for f in (root/'shots').glob('*.png') if not f.name.startswith('proof-'))
latest=max(f.stat().st_mtime for f in [Path('src/main.tsx'),*Path('src/dev/pixel').glob('*')] if '.test.' not in f.name)
assert len(shots)>=90 and (root/'performance.json').stat().st_mtime>=latest
for f in takes+clips+shots:
    assert f.stat().st_mtime>=latest and f.stat().st_size>4096,f
for f in clips:
    details=json.loads(subprocess.check_output(['ffprobe','-v','error','-show_entries','packet=pts_time:stream=width,height','-of','json',str(f)]))
    assert float(details['packets'][-1]['pts_time'])>=2.9 and details['streams'][0]['width']>=390, f
    # Decode through the final frame and require movement in every recording.
    result=subprocess.check_output(['ffmpeg','-nostdin','-threads','1','-v','error','-xerror','-i',str(f),'-f','framemd5','-'])
    assert len({row.split(b',')[-1] for row in result.splitlines() if row and row[:1]!=b'#'})>10,f
for f in shots:
    assert not fitz.Pixmap(str(f)).is_unicolor
report=root/'README.md'
shutil.copyfile(docs/'README.md',report)
assert not any(bad in report.read_text(encoding='utf8') for bad in ('�','â€','Ã'))
files=[file,report,root/'performance.json']+shots+clips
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
