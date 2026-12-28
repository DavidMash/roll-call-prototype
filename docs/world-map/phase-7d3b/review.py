"""Render and validate the Phase 7D.3B review book after the Playwright batch."""
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED
import pymupdf as fitz

root = Path('artifacts/phase-7d3b')
pdf = root / 'Roll-Call-7D3B.pdf'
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
    line(32,32,'ROLL CALL    /    ON THE ROAD    +    7D.3B      +      '+group.upper(),12,gold,'hebo')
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

sheet('01   Title','A name before a destination','A holds still. B echoes the Camp fire with a few square embers. C lights each letter in turn. Compare the three movies for cadence.',[('A    Minimal','title-A'),('B    Embers    /    selected','title-B'),('C    Ignition','title-C')])
for mode,title in [('fresh','Standard   /   clock-22'),('accelerated','Accelerated'),('reduced','Reduced motion')]:
    plate('02   Free Play',title,'First departure and settled Dice. No Chapter number or Kingdom introduction interrupts this journey.',f'{mode} {mode}-road {mode}-dice')
plate('03   Chapter one','A new service on either side of the Treasury','These stops come from campaign journals resumed in the browser. The Trainer appears after Round 1 and the Dealer after Round 3.','trainer treasury-road dealer')
plate('03   Chapter one','From the vault to the castle','The permanent Camp marker stays behind. Each new leg begins at the previous destination.','treasury castle-road')
plate('03   Chapter one','The first King','Only the Guardian approach reveals the passage. The Trial retains its original name and rules.','flavor identity castle')
for key,chapter,seed in [('conquest',2,'clock-22'),('third',3,'castle-44')]:
    left=key+' '+key+'-camp'
    if (root/'screenshots'/(key+'-gift.png')).exists(): left+=' '+key+'-gift'
    plate('04   Beyond the castle',f'Chapter {chapter}   /   {seed}','The incoming Kingdom precedes a single Camp arrival. Inferno decisions are still mandatory.',left)
    plate('04   Beyond the castle',f'Departing Chapter {chapter}','The existing opening encounter resolves before travel. The recorded journey includes the decision.',key+'-shop '+key+'-road')
for seed,king,ch in [(10,'Draconian',13),(20,'Clockwork',11)]:
    sheet('05   Geography',f'{king}   /   lantern-{seed}   /   Chapter {ch}','A nearby landmark moves into a shortcut. The six legs, marker positions and number of landmarks stay fixed.',[('Original',f'map-{seed}-1'),('Revised',f'map-{seed}-0')])
sheet('06   Roadside studies','Two characters on the route','Inspector demonstrations only. The interruption holds for 460 ms before the encounter opens.',[('Quest    ??','quest'),('Merchant    $!','merchant'),('Police    !!','police')])
for group in [[320,360,375],[390,412,430],[768],[667,844],[932],[1280],[1920]]:
    plate('07   Chapter typography','Kingdom names   /   '+ '   +   '.join(map(str,group)),'Inspector stress cases include a six-digit Chapter number and all seven established palettes.',' '.join('size-'+str(w) for w in group))
for key in ['landscape','landscape-road','landscape-dice']:
    plate('08   Landscape','The first journey   /   844 x 390','Standard playback in a short landscape viewport.',key)
book.set_toc(toc)
book.save(pdf,deflate=True,garbage=4)
with fitz.open(pdf) as check:
    assert check.get_toc()==toc
    for page in check:
        assert page.get_images() and page.get_pixmap().width==1140
import subprocess
videos=sorted((root/'recordings').glob('*.webm'))
assert {p.stem for p in videos} == set('fresh accelerated reduced landscape title-A title-B title-C castle conquest third trainer dealer treasury quest merchant police'.split())
sources=['src/components/WorldMap.tsx','src/dev/WorldMapLab.tsx','src/game/worldMap.ts','src/dev/departure.ts','src/dev/roadTime.ts','src/dev/RoadLab.tsx','src/dev/RoadArt.tsx','src/dev/RoadStop.tsx','src/dev/road.css','src/components/Prologue.tsx','src/components/prologue.css','src/components/RunMapTransition.tsx','src/App.tsx','src/useGame.ts','src/components/TopHud.tsx','src/components/CampArrival.tsx','src/dev/Guardian.tsx','src/game/effects.ts']
for v in videos:
    subprocess.run(['ffmpeg','-loglevel','error','-xerror','-threads','1','-i',str(v),'-f','null','-'],check=True)
assert len(used)==52 and used==set((root/'screenshots').glob('*.png'))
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
