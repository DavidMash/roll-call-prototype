"""Render and validate the Phase 7D.2A.1 review book after the Playwright batch."""
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED
import pymupdf as fitz
import json

root = Path('artifacts/phase-7d2a1')
pdf = root / 'Roll-Call-7D2A1.pdf'
book = fitz.open()
toc, used = [], set()
gold, white, grey = (1,.81,.34), (.95,.98,1), (.74,.81,.86)
def sheet(group, title, note, frames, wide=False):
    w, h = (1140,830) if not wide else (1140,775)
    p = book.new_page(width=w,height=h)
    if not toc or toc[-1][1] != group:
        toc.append([1,group,len(book)])
    p.draw_rect(p.rect,fill=(.035,.053,.068),color=None)
    def line(x,y,value,sz,color,font='helv'):
        assert fitz.get_text_length(value,fontname=font,fontsize=sz) < w-x-12,value
        p.insert_text((x,y),value,fontsize=sz,color=color,fontname=font)
    line(32,32,'ROLL CALL    /    NIGHT STUDIES    +    7D.2A.1      +      '+group.upper(),12,gold,'hebo')
    line(32,70,title,28,white,'hebo')
    line(32,96,note,14,grey)
    for i,(caption,name) in enumerate(frames):
        src = root/'screenshots'/(name+'.png')
        used.add(src)
        im = fitz.Pixmap(str(src))
        cell = w/len(frames)
        caption += f'    /    {im.width} x {im.height}'
        line(cell*(i+.5)-fitz.get_text_length(caption,fontsize=12)/2,124,caption,12,gold)
        p.insert_image(fitz.Rect(cell*i+16,138,cell*(i+1)-16,h-35),filename=str(src))
    line(32,h-12,'CHROMIUM    /    REVISION 24    +    DEVELOPMENT INSPECTOR',10,grey)
    line(w-54,h-12,str(len(book)).zfill(2),11,gold)


a,b,c,d,e,f,g,h,i,j,k,l = [
    '01   Before and after','02   Framing','03   Kingdoms','04   Outskirts','05   Mixed surroundings',
    '06   Light','07   Discovery','08   Placement','09   Shelter','10   Map sources','11   Viewports','12   Recommendation']
sheet(a,'From map symbols to a clearing','Matched pines and houses, Round 4. Look at the eye line against the porch, the low branches and the unchanged book.',
      [('Original B','phoneOriginal'),('Immersive','phoneF2')])
for key,title in [('Original','Original B'),('F2','Immersive')]:
    sheet(a,title,'The same foreground occupies the same pixels. The backdrop, stars, Dealer brow and watcher positions change.',[(title,'wide'+key)],True)
frames=['Restrained','Immersive','Enclosed']
sheet(b,'How much shelter?','The three treatments share the same fire clock. Read the edge of the roof and the gap above the Trainer.',
      [('F'+str(n)+'   /   '+name,'phoneF'+str(n)) for n,name in enumerate(frames,1)])
for n,(title,note) in enumerate(zip(frames,[
    'An open strip of sky and a single forest plane. The most room around the watchers.',
    'A second pine, a porch and a faint ground contour place the watchers just beyond the clearing.',
    'Closer walls and overhead branches make a narrower frame. The extra contours can compete with the eyes.']),1):
    sheet(b,'F'+str(n)+'    /    '+title,note,[('Balanced foreground','wideF'+str(n))],True)
kingdoms=['draconian','clockwork','hypnotized','corrupted','vassalized','feudal','militant']
edges=['Woodland','Farmland','Grassland','Foothills','Rocky wilderness','Riverside','Village']
for key in kingdoms:
    sheet(c,'The '+key.title()+' Kingdom','Chapter 3 after Round 5. The nearest terrain determines the view, so some sites share the same motifs.',[('Guardian eve',key)],True)
for n,edge in enumerate(edges):
    sheet(d,edge,'Opening Camp, Chapter 3. The outskirts are selected explicitly. The fitted map supplies the individual landmarks.',[(kingdoms[n].title()+' Kingdom','edge'+str(n))],True)
for key,title,note in [
 ('grove','Two depths of woodland','Near branches extend in from the left. The right trunk sits closer to the edge.'),
 ('desert','Cactus and stone','Manual art study only. There is no desert in the procedural outskirts catalog.'),
 ('agriculture','Farmland and battlements','Low rails leave more open sky than the taller crenellations.'),
 ('shore','Trees at the waterline','Quiet horizontal glints leave the right side open.'),
 ('mountain','Rock face and clock tower','A sloping rock face answers the strong vertical of the tower.'),
 ('village','Last house by the watchtower','A roof corner and a narrow window face the fire.'),
 ('mill','Windmill and gate','Part of the blade assembly enters from the left. The arch is cropped on the right.')]:
    sheet(e,title,note,[('Manual pairing   /   F2',key)],True)
sheet(f,'How much light reaches the edges?','The fire is fixed. Compare the relative strength of the cool outlines and reflected amber light.',
      [('Deep shade','shaded'),('Default','regular'),('Brighter returns','light')])
for key,title in [('shaded','62% brightness, 190% darkness, 30% firelight'),('regular','Default light'),('light','125% brightness, 35% darkness, 175% firelight')]:
    sheet(f,title,'The warm edges follow the fire clock. These frames are paused at the same 1.25 seconds.',[('F2',key)],True)
for group in [[0,1,2],[2,3,4]]:
    sheet(g,'A growing company','Geography, clock and camera stay fixed. Each new arrival leaves the earlier watchers in the same place.',
          [(['Alone','Trainer','Dealer joins','Inferno joins','Smith joins'][n],'state'+str(n)) for n in group])
with fitz.open() as tmp:
    study=tmp.new_page(width=1600,height=900)
    study.insert_image(study.rect,filename=str(root/'screenshots/eyes.png'))
    study.get_pixmap(clip=fitz.Rect(0,235,1600,600)).save(root/'screenshots/watchline.png')
sheet(h,'At the edge of the light','Left to right: Trainer, Smith, Inferno and Dealer. The raised brow belongs to the Dealer alone.',[('Eye line   /   crop','watchline')])
sheet(h,'Look above the clearing','The stars are confined to the upper sky. The crimson gaze remains the highest of the four.',[('Full moon','eyes')],True)
for key,title in [('open','Open water and grass'),('regular','Shelter on one side'),('enclosed','Under the canopy')]:
    sheet(i,title,'These are different sites. Compare the area of open sky and how strongly the sides contain the watchers.',[(title,key)],True)
for n,key in enumerate(kingdoms):
    for stem,title in [(key,key.title()+'   /   Round 5'),('edge'+str(n),edges[n]+'   /   arrival')]:
        sheet(j,title,'The current marker identifies the site. Dotted rings identify the actual pair of landmarks used for this view.',[('Source and interpretation',stem+'map')],True)
for key,title in [('peace','Before the clear'),('scars','Severe damage on the map only')]:
    sheet(j,title,'Woodland, ember-5. Watch the pines near the first marker. The Camp on the right stays pixel-identical.',[('Clockwork   /   Chapter 3',key)],True)
for widths in [(320,360,375),(390,412,430),(667,),(844,),(932,),(768,),(1280,),(1920,)]:
    sheet(k,'Responsive framing','CSS viewport sizes at native resolution in the ZIP. The foreground keeps its proportions through rotation.',
          [('F2','size'+str(x)) for x in widths],True)
sheet(l,'Recommendation    /    F2','Keep the second plane and default lighting. Use the natural gaps around the eyes. Reserve F3 for comparison.',[('Balanced foreground   /   immersive surroundings','regular')],True)
book.set_toc(toc)
book.save(pdf,garbage=4,deflate=True)
sheets=root/'sheets'
sheets.mkdir(exist_ok=True)
plates=[]
with fitz.open(pdf) as check:
    assert check.get_toc()==toc and len(toc)==12
    for page in check:
        assert page.get_images() and page.get_text()
        dst=sheets/f'{page.number+1:02}.png'
        page.get_pixmap(matrix=fitz.Matrix(1.5,1.5)).save(dst)
        plates.append(dst)
    check[3].get_pixmap(matrix=fitz.Matrix(.8,.8)).save(root/'proof.png')
files=[pdf,root/'views.json']+sorted(used)+plates+[root/'recordings'/(x+'.webm') for x in ['embers','watchers','landscapes','woodland','desert','village','still']]
manifest=json.loads((root/'views.json').read_text())
assert set(manifest)=={path.stem for path in used if path.stem!='watchline'}
latest=max(p.stat().st_mtime for p in [*Path('src').rglob('*'),Path('tests/phase7d2a1.spec.ts')] if p.is_file() and not p.name.endswith('.test.ts'))
assert all(p.stat().st_mtime>=latest and p.stat().st_size>1000 for p in files)
report=Path(__file__).with_name('README.md')
with ZipFile(pdf.with_suffix('.zip'),'w',ZIP_DEFLATED) as z:
    for file in files:
        z.write(file,file.relative_to(root))
    z.write(report,'README.md')
with ZipFile(pdf.with_suffix('.zip')) as z:
    assert not z.testzip() and len(z.namelist())==len(files)+1
    assert z.read('README.md')==report.read_bytes()
    assert z.read(pdf.name)==pdf.read_bytes()
print(len(book),'pages',len(toc),'sections',len(used),'images',len(files)+1,'files')
