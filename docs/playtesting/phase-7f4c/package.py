"""Build the local decision brief from completed captures and rendering checks."""
from pathlib import Path
from hashlib import sha256
from zipfile import ZipFile, ZIP_DEFLATED
import json, subprocess, shutil
import pymupdf as fitz

root = Path('artifacts/phase-7f4c')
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
    text(36,29,540,20,'ROLL CALL    /    7F.4C                                      DEVELOPMENT    34      •      LIVE DEFAULT    23',10,True,teal)
    text(36,60,540,41,title,23,True,navy)
    text(36,105,540,61,subtitle,12)
    page.draw_line((36,742),(576,742),color=teal,width=.8)
    text(36,753,536,20,'PLAYTEST REVIEW      /      EDGE STUDY                                           %02d' % len(pdf),9,True,teal)
def note(y,title,description):
    text(36,y,540,23,title,13,True,teal)
    text(36,y+26,540,78,description)
def photos(names,y=170,h=415):
    width=550/len(names)
    for i,(name,label) in enumerate(names):
        x=36+i*width
        page.insert_image((x,y,x+width-10,y+h),filename=str(root/'shots'/(name+'.png')))
        text(x,y+h+9,width-9,49,label,10,True)
methods=['A','B','C','D','Hybrid']
subjects=sorted(f.stem[:-2] for f in (root/'shots').glob('*-A.png'))
assert len(subjects)==21
shots=[root/'shots'/f'{subject}-{method}.png' for subject in subjects for method in methods]
details=root/'details'
details.mkdir(exist_ok=True)
# Duplicate source pixels exactly, without interpolation or a color conversion.
crops={'title':(73,195,307,385),'R':(81,196,141,266),'fireword':(81,345,309,384),
       'reference':(0,318,390,527),'village':(12,243,118,371),'dealer':(99,363,284,460),
       'pine':(65,270,162,344),'peaks':(0,245,390,596),'white':(291,225,376,320),
       'gear':(65,463,211,591),'camp':(55,310,337,461),'king':(32,293,358,547),
       'delight':(73,351,317,483),'wanderer':(53,335,337,500),'caravan':(34,321,356,524),
       'enforcer':(34,321,356,524),'hexer':(34,321,356,524),'inferno':(35,323,355,522)}
for key,(x,y,r,b) in crops.items():
    for method in methods:
        src='title' if key in ('R','fireword') else key
        f=root/'shots'/f'{src}-{method}.png'
        im=fitz.Pixmap(str(f))
        assert im.n==3 and (im.width,im.height)==(390,844)
        step=8 if key in ('R','dealer','village','pine','white','gear','fireword') else 4
        raw=im.samples
        data=bytearray()
        for j in range(y,b):
            row=raw[(j*390+x)*3:(j*390+r)*3]
            data.extend(b''.join(row[i:i+3]*step for i in range(0,len(row),3))*step)
        out=fitz.Pixmap(fitz.csRGB,(r-x)*step,(b-y)*step,bytes(data),False)
        out.save(str(details/f'{key}-{method}.png'))
def strip(key,variants,y,h):
    w=550/len(variants)
    for i,k in enumerate(variants):
        folder=details if key in crops else root/'shots'
        page.insert_image((36+i*w,y,26+(i+1)*w,y+h),filename=str(folder/f'{key}-{k}.png'))
        text(36+i*w,y+h+4,w-10,23,k,10,True)
def spread(title,summary,a,b,variants=('A','C','Hybrid')):
    begin(title,summary)
    strip(a,variants,165,235)
    strip(b,variants,447,239)
begin('Crisp edges, living light','Inspect the lossless originals in gallery.html at 1×, 4× or 8×. This brief is for judging composition. The campaign still uses A.')
photos([('title-A','A   /   Integrated'),('title-D','D   /   Native'),('title-Hybrid','Hybrid   /   Proposed')],164,366)
note(596,'Keep the curves','Use pixel-native landmarks and the small fiery word. Keep the original shape of ROLL CALL and the animated faces. Resolve the ink before adding glow.')
spread('The coverage test','A samples partially covered edges. B cuts at 50% but loses thin details. C builds opaque runs from isolated coverage. Compare straight, curved and overlapping edges.','reference','R',('A','B','C'))
spread('Letter weight','The native block alphabet is a useful limit case. The combined treatment keeps the original curved counters and gives the small letters a more stable skeleton.','title','fireword',('A','D','Hybrid'))
spread('Watching and smiling','Follow the arc above the Dealer’s right eye, then the delighted Wanderer. Check the original PNGs for individual pixels.','dealer','delight',('A','B','Hybrid'))
spread('Expression and scale','Keep the articulated eyes and crowns. Preserve group spacing, asymmetric lids and the single curious pair.','king','wanderer')
spread('Independent materials','The Caravan’s staggered pairs share a composition. The Enforcer retains a low, hostile lid. Neither takes the fire palette.','caravan','enforcer')
spread('Buildings and pines','Compare the same positions. Native roofs and branches bridge diagonal corner contacts. C is an option for single-stroke silhouettes.','village','pine')
spread('Ridges and victory','The white castle keeps a dark border around its pennant. See white-Hybrid.png for the entire conquered Kingdom.','peaks','white')
spread('Hardware and watchers','Look at the binding, shaft and tied opening. Avoid sampling thin hardware twice. The native book is a separate experiment.','gear','camp',('A','D','Hybrid'))
spread('The end of the road','A shared layout carries the original spread and site state. The native treatment uses split trunks and ruined walls.','infernal','severe',('A','D','Hybrid'))
begin('Review in motion','Use the WebM clips for timing and the PNGs for color. These are synchronized inspector scenes. The final board references use isolated campaign checkpoints.')
photos([('visit-Hybrid','Visitor'),('discovery-Hybrid','Discovery'),('home-Hybrid','Home mark')],162,292)
for i,(label,params) in enumerate([
 ('Compare openings','scene=opening&ms=2380'),('Village','scene=map&edge=Village&damage=000000'),
 ('Dealer','scene=eyes&actor=Dealer'),('Camp','scene=camp'),('Reference','scene=reference&ms=0')]):
    y=508+i*40
    text(36,y,525,27,label,13,True,teal)
    page.insert_link({'kind':fitz.LINK_URI,'uri':'http://127.0.0.1:5174/pixel-lab?compare=methods&phone=1&'+params,'from':fitz.Rect(36,y,535,y+25)})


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
assert len(takes)==7
for take in takes:
    clip=root/'clips'/take.name
    lum=decode(take,'-frames:v','60','-vf','scale=1:1','-pix_fmt','gray','-f','rawvideo','-')
    start=next(i for i,l in enumerate(lum) if l<200)
    if not clip.exists() or clip.stat().st_mtime<=take.stat().st_mtime:
        decode(take,'-vf',f'trim=start_frame={start},setpts=PTS-STARTPTS','-fps_mode','passthrough',
               '-c:v','libvpx-vp9','-threads','1','-speed','6','-lossless','1','-y',str(clip))
    assert hashes(clip)==hashes(take)[start:],take
clips=sorted((root/'clips').glob('*.webm'))
assert len(clips)==7
# The final coordinate correction only runs inside the calibration plate.
# Require identical scene source to the capture revision for earlier frames.
hard=Path('src/dev/pixel/Hard.tsx')
sources=[p for p in hard.parent.glob('*') if '.test.' not in p.name and p!=hard]+[Path('src/components/pixel/Grid.tsx')]
latest=max(p.stat().st_mtime for p in sources)
def scenes(source):
    a=source.index("    root.querySelectorAll<SVGPathElement>('.px-reference path')")
    return source[:a]+source[source.index('    root.dataset.cache',a):]
def current(f):
    if f.stat().st_mtime<latest:return False
    if f.stat().st_mtime>=hard.stat().st_mtime:return True
    if f.stem.startswith(('reference-', 'rotate-', 'A-', 'B-', 'C-', 'Hybrid-')) or f.name=='edges.json':return False
    return same_scenes
same_scenes=True
if any(f.stat().st_mtime<hard.stat().st_mtime for f in shots+takes):
    original=subprocess.check_output(['git','show','1685bd3:'+hard.as_posix()]).decode('utf8')
    same_scenes=scenes(original)==scenes(hard.read_text(encoding='utf8'))
pixels=sorted((root/'pixels').glob('*.png'))
assert len(shots)==105 and len(pixels)>=110
for f in takes+clips+shots+pixels+[root/'edges.json',root/'frames.json']:
    assert current(f) and f.stat().st_size>100,f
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
gallery=root/'gallery.html'
gallery.write_text((docs/'gallery.html').read_text(encoding='utf8').replace('SCENES',json.dumps(subjects)).replace('MOVIES',json.dumps([x.stem for x in clips])),encoding='utf8')
files=[file,report,gallery,root/'frames.json',root/'edges.json']+shots+clips+pixels+sorted((root/'details').glob('*.png'))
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
