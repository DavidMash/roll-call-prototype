"""Render and validate the Phase 7D.3A review book after the Playwright batch."""
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED
import pymupdf as fitz

root = Path('artifacts/phase-7d3a')
pdf = root / 'Roll-Call-7D3A.pdf'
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
    line(32,32,'ROLL CALL    /    ON THE ROAD    +    7D.3A      +      '+group.upper(),12,gold,'hebo')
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
    line(32,h-12,'CHROMIUM    /    DEVELOPMENT PREVIEW    +    ISOLATED FIXTURES',10,grey)
    line(w-54,h-12,str(len(book)).zfill(2),11,gold)

def plate(n,title,note,names):
    sheet(n,title,note,[(key.replace('-', ' ').title(), key) for key in names.split()])
plate('01   Departure','The first journey','Chapter 1 starts at the fire. The destination activates only when the last dash has reached it.','origin opening arrival')
for k,edge in zip('draconian clockwork hypnotized corrupted vassalized feudal militant'.split(),['Woodland','Farmland','Grassland','Foothills','Rocky wilderness','Riverside','Village']):
    sheet('02   Seven Kingdoms',k.title()+' Kingdom   /   '+edge,'Left   Six original locations.      Right   Camp plus six Rounds.      Same seed, Chapter 5, outskirts and Kingdom.',[('Castle arrival',k)],True)
plate('03   Geography','What lies between the markers','Two and five grid units. Both support the same Merchant sign. The diagnostic grid shows the detours and surrounding landmarks.','short long grid')
for key,label,copy in [('quest','An unfamiliar traveler','The Cartel offers Special Delivery. Accept or decline to return to the original line.'),('merchant','A chance to trade','The existing shop retains its Camp departure label. In this study departure resumes travel toward the Treasury.'),('police','A hostile interception','Run succeeds in this fixture. The failed escape link in the report opens mandatory combat instead.')]:
    plate('04   Interrupted travel',label,copy,' '.join(key+'-'+s for s in ['sign','stop','return']))
plate('05   Persistence','A steady point of departure','Moderate and severe synthetic damage leave the origin intact. Reduced motion holds a stationary sign.','moderate severe reduced')
for group in [[320,360,375],[390,412,430],[667,844],[932],[768],[1280],[1920]]:
    plate('06   Responsive review','Merchant on the road','The same stopped segment across browser viewports. Original PNGs accompany this catalog.',' '.join('size-'+str(w) for w in group))
book.set_toc(toc)
book.save(pdf,deflate=True,garbage=4)
with fitz.open(pdf) as check:
    assert check.get_toc()==toc
    for page in check:
        assert page.get_images() and page.get_pixmap().width==1140
import subprocess
videos=sorted((root/'recordings').glob('*.webm'))
assert len(videos)==9
sources=['src/components/WorldMap.tsx','src/dev/WorldMapLab.tsx','src/game/worldMap.ts','src/dev/departure.ts','src/dev/roadTime.ts','src/dev/RoadLab.tsx','src/dev/RoadArt.tsx','src/dev/RoadStop.tsx','src/dev/road.css','tests/phase7d3a.spec.ts']
for v in videos:
    subprocess.run(['ffmpeg','-loglevel','error','-xerror','-threads','1','-i',str(v),'-f','null','-'],check=True)
assert used==set((root/'screenshots').glob('*.png'))
assert min(f.stat().st_mtime for f in [*used,*videos])>=max(Path(p).stat().st_mtime for p in sources)
archive=pdf.with_suffix('.zip')
with ZipFile(archive,'w',ZIP_DEFLATED) as z:
    for f in [pdf,*sorted(used),*videos]:
        z.write(f,f.relative_to(root))
    for f in Path(__file__).parent.glob('*.md'):
        z.write(f,f.name)
with ZipFile(archive) as z:
    assert not z.testzip()
print(len(book),len(toc),len(used),len(videos),archive.stat().st_size)
