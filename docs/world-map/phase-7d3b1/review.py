"""Render and validate the Phase 7D.3B.1 review book after the Playwright batch."""
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED
import pymupdf as fitz

root = Path('artifacts/phase-7d3b1')
pdf = root / 'Roll-Call-7D3B1.pdf'
book = fitz.open()
toc, used = [], set()
gold, white, grey = (1,.81,.34), (.95,.98,1), (.74,.81,.86)
def sheet(group, title, note, frames, wide=False, detail=False):
    w, h = (1140,830) if not wide else (1140,775)
    p = book.new_page(width=w,height=h)
    if not toc or toc[-1][1] != group:
        toc.append([1,group,len(book)])
    p.draw_rect(p.rect,fill=(.035,.053,.068),color=None)
    def line(x,y,value,sz,color,font='helv'):
        assert fitz.get_text_length(value,fontname=font,fontsize=sz) < w-x-12,value
        p.insert_text((x,y),value,fontsize=sz,color=color,fontname=font)
    line(32,32,'ROLL CALL    /    AFTER THE FIRE    +    7D.3B.1      +      '+group.upper(),12,gold,'hebo')
    line(32,70,title,28,white,'hebo')
    line(32,96,note,14,grey)
    for i,(caption,name) in enumerate(frames):
        src = root/'screenshots'/(name+'.png')
        used.add(src)
        im = fitz.Pixmap(str(src))
        cell = w/len(frames)
        caption += f'    /    {im.width} x {im.height}'
        line(cell*(i+.5)-fitz.get_text_length(caption,fontsize=12)/2,124,caption,12,gold)
        rect=fitz.Rect(cell*i+16,138,cell*(i+1)-16,h-35)
        if detail:
            with fitz.open(str(src)) as png, fitz.open('pdf',png.convert_to_pdf()) as original:
                scale=original[0].rect.width/im.width
                p.show_pdf_page(rect,original,0,clip=fitz.Rect(70,448,139,540)*fitz.Matrix(scale,scale))
        else:
            p.insert_image(rect,filename=str(src))
    line(32,h-12,'CHROMIUM    /    DEVELOPMENT REVIEW    +    CONTROLLED STUDIES UNLESS LABELED',10,grey)
    line(w-54,h-12,str(len(book)).zfill(2),11,gold)

def plate(n,title,note,names):
    sheet(n,title,note,[(key.replace('-', ' ').title(), key) for key in names.split()])


def trio(group,title,note,keys):
    sheet(group,title,note,[(label,file) for label,file in keys])
def batch(group,title,note,keys):
    trio(group,title,note,[(x.replace('-',' ').title(),x) for x in keys.split()])
batch('01   Moving Camp','One hearth follows the party','The ivory corners mark the occupied site. Watch the Treasury give way to burning logs, a last wisp and a cold hearth.','ash-0 ash-14 ash-44')
for a,b,note in [(0,1,'The hearth grows a little taller. Watch the lift of the sparks above the logs.'),(2,3,'The hottest core picks up crimson. Only the light changes on the equipment and intact surroundings.')]:
    trio('02   Inside Camp','The clearing remains a refuge',note,[(label,'camp-'+str(i)) for i,label in [(a,['Ordinary','Low','Moderate','Severe'][a]),(b,['Ordinary','Low','Moderate','Severe'][b])]])
batch('03   Persistence','Five fires behind the party','The earliest damage has had four more opportunities to spread than the last campsite. Model B throughout.','low medium infernal6')
for g,title,start in [('04   Quiet','No realized Flame gain','peace'),('05   Escalation','An increasingly hot trail','rise'),('06   Infernal','Five consecutive severe clears','infernal')]:
    for i in [1,4]:
        trio(g,title,'Six departures on identical geography. Follow the site immediately below the castle as the front advances.',[('Departure '+str(j),start+str(j)) for j in range(i,i+3)])
sheet('06   Infernal','A pine grove in five departures','Detail from the same grove immediately west of Round 1. Each step uses the unaltered browser image.',[(label,'infernal'+str(i+1)) for i,label in enumerate(['Healthy','Igniting','Burning','Severe','Charred'])],wide=True,detail=True)
batch('07   Propagation','One landscape, three fronts','All five clearances were severe. Model A contains most outbreaks. B allows fronts to meet. C leaves few unburned groups.','model-A model-B model-C')
batch('07   Propagation','One severe Round','A fire after the first Round has time to reach other groups. The same fire after Round 5 is still local.','early late')
for k,e in zip('feudal clockwork hypnotized corrupted draconian militant vassalized'.split(),['Farmland','Woodland','Village','Rocky wilderness','Foothills','Grassland','Riverside']):
    trio('08   Kingdoms',k.title()+'   /   '+e,'Identical route and landmark positions within each pair. Noncombustible surfaces only reflect the firelight.',[('Peaceful',k+'0'),('Severe',k+'3')])
for ch,pattern in [(2,'111111'),(3,'212122'),(4,'232223'),(5,'333333'),(16,'333333')]:
    trio('09   R5 reconstruction','Chapter '+str(ch)+'   /   '+pattern,'Recorded R5 bands on revised seven-point geography. Historical styling uses the earlier local damage treatment.',[(k,'r5-'+str(ch)+'-'+k) for k in ['Historical','A','B','C']])
batch('10   Final Trial','A last attack reaches the castle','The first five Rounds were peaceful. The final Hand evidence changes only the final preview. The same pennant stays intact.','rest light trial')
batch('10   Final Trial','When the King falls','Partial damage, an already burning Kingdom with no new Guardian fire, and a fully developed front. Flag study only.','partial burning hell')
batch('11   Roadside','Signs against the fire','Interrupted at halfway on the same castle approach. Waiting cannot advance the fire.','quest merchant police')
for sizes in [[320,360,375],[390,412,430],[667,844],[932],[768],[1280],[1920]]:
    batch('12   Viewports','Maximum fuel   /   '+ '   +   '.join(map(str,sizes)),'Twenty combustible groups. The Police sign must read independently from the nearest hearth and castle.',' '.join('size-'+str(w) for w in sizes))
batch('13   Motion','The same information at rest','Standard and static states. The reduced-motion version retains the damage, lighting and site identities.','infernal6 still')
batch('14   Campaign','Free Play and restored journeys','Actual campaign presentation. Fresh guest followed by clock-22 castle departure and a later restored Camp departure.','guest campaign later')
book.set_toc(toc)
book.save(pdf,deflate=True,garbage=4)
with fitz.open(pdf) as check:
    assert check.get_toc()==toc
    for page in check:
        assert page.get_images() and page.get_pixmap().width==1140
import subprocess
videos=sorted((root/'recordings').glob('*.webm'))
assert {p.stem for p in videos} == set('departure low hearth smith peaceful growing infernal models wildfire merchant police trial ivory triumph landscape reduced guest campaign later'.split())
sources=['src/components/fireTrail.ts','src/components/TrailArt.tsx','src/components/trail.css','src/dev/camp/hearth.ts','src/game/engulfment.ts','src/dev/camp/CampLab.tsx','src/components/WorldMap.tsx','src/dev/WorldMapLab.tsx','src/game/worldMap.ts','src/dev/departure.ts','src/dev/roadTime.ts','src/dev/RoadLab.tsx','src/dev/RoadArt.tsx','src/dev/RoadStop.tsx','src/dev/road.css','src/components/Prologue.tsx','src/components/prologue.css','src/components/RunMapTransition.tsx','src/App.tsx','src/useGame.ts','src/components/TopHud.tsx','src/components/CampArrival.tsx','src/dev/Guardian.tsx','src/game/effects.ts']
for v in videos:
    subprocess.run(['ffmpeg','-loglevel','error','-xerror','-threads','1','-i',str(v),'-f','null','-'],check=True)
assert len(used)==91 and used==set((root/'screenshots').glob('*.png'))
assert min(f.stat().st_mtime for f in [*used,*videos])>=max(Path(p).stat().st_mtime for p in sources)
archive=pdf.with_suffix('.zip')
with ZipFile(archive,'w',ZIP_DEFLATED) as z:
    for f in [pdf,*sorted(used),*videos]:
        z.write(f,f.relative_to(root))
    for f in Path(__file__).parent.glob('*.md'):
        z.write(f,f.name)
with ZipFile(archive) as z:
    assert set(z.namelist()) == {pdf.name,'README.md','forward-design.md',*(str(f.relative_to(root).as_posix()) for f in [*used,*videos])}
    assert not z.testzip()
print(len(book),len(toc),len(used),len(videos),archive.stat().st_size)
