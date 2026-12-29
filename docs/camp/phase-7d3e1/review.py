"""Run after the isolated Playwright captures. No artwork is synthesized here."""
from pathlib import Path
import json
import subprocess
import zipfile
import pymupdf as fitz

root = Path('artifacts/phase-7d3e1')
shots = root/'screenshots'
movies = sorted((root/'recordings').glob('*.webm'))
assert len(movies) == 13
start = json.loads((root/'server.json').read_text())['start']
for path in movies:
    subprocess.run(['ffmpeg','-v','error','-xerror','-threads','1','-i',str(path),'-f','null','-'],check=True)

pages = [
    ('Visitors at the fire', 'Ordinary Camp beside the same clearing at the start of a visit. Watch caravan.webm first.', 'ordinary step-0'),
    ('An eye turns', 'The Trainer looks first. The Dealer follows, then the Smith. The Inferno waits until 1,120 ms.', 'step-780 step-1020 step-1340'),
    ('Giving way', 'The Dealer has the shortest retreat. The last red glimmer overlaps the first light of the approaching group.', 'step-1580 step-1750 step-1950'),
    ('Through the clearing', 'The group crosses above the equipment. The foreground remains still as the eyes grow.', 'step-2300 step-2660 step-2980'),
    ('Into black', 'The original portrait stays on screen. The first letters appear only after the Camp is gone.', 'step-3250 step-3550 step-3800'),
    ('Identity before speech', 'The same eyes and title settle higher to make space for a line from the prepared contract.', 'step-3800 step-4350'),
]
for who,place in [('caravan','Woodland'),('cartel','Fortifications, severe fire'),('hunter','Open riverbank'),
                  ('collector','Village'),('pilgrim','Pines and houses'),('hexer','Watchtower and gate')]:
    name = 'Wanderer' if who=='pilgrim' else who.title()
    pages.append(('The '+name, place+'    /    Approach at 2.59 s, identity at 3.80 s and dialogue at 4.35 s.',
                  ' '.join(who+'-'+stage for stage in ['near','name','talk'])))
pages.extend([
    ('Pupils   /   Inside the clearing', 'Detail from the original renders. The watchers remain in place and turn to the same side.', 'crop-Left1340 crop-Right1340'),
    ('Following the gaze', 'Hunter from either side. Compare the dark pupils inside the two outer pairs at 1.34 s.', 'Left1340 Right1340'),
    ('Entrances', 'At 2.08 s the visitor has taken over the space left by the retreating watchers.', 'Left2080 Right2080'),
    ('Firelight', 'The same pines and visitor. Only the existing fire intensity varies. No damage to the clearing.', 'fire0 fire3'),
    ('Which pace reads best?', 'At 2.35 s Quick is nearly black. Standard shows the approach. Atmospheric is just revealing the group.', 'Quick Standard Atmospheric'),
    ('Reduced motion', 'A stationary reveal after the watchers fade. No walking, enlargement or recoil.', 'still1650 still2470 still4350'),
    ('Smallest portrait', '320 x 568    /    Enlarged root text, severe fire and the widest group.', 'size-320-2450 size-320-4350'),
    ('Short landscape', '667 x 375    /    From the right, with the path clearing the hottest part of the fire.', 'size-667-2450 size-667-4350'),
    ('Tablet', '768 x 1024    /    Approach and identified speech.', 'size-768-2450 size-768-4350'),
    ('Wide clearing', '1280 x 800    /    The same group crosses the clearing.', 'size-1280-2450'),
    ('Desktop', '1920 x 1080    /    Full-resolution originals are in screenshots.', 'size-1920-2450'),
    ('Read-only handoff', 'The Cartel at the end of the visit and a separate inspection of the original settlement surface. No command runs.', 'cartel-talk read-only'),
])
pdf=fitz.open()
toc=[]
for i,(title,note,group) in enumerate(pages,1):
    page=pdf.new_page(width=1024,height=860)
    page.draw_rect(page.rect,fill=(.023,.029,.039))
    def label(x,y,text,size=13,gold=False):
        page.insert_text((x,y),text,fontsize=size,fontname='hebo' if gold else 'helv',
                         color=(1,.72,.41) if gold else (.9,.92,.93))
    label(36,35,'ROLL CALL     /     CAMP VISITORS                                      MOTION STUDIES    +    7D.3E.1',12,True)
    label(920,35,f'{i:02} / {len(pages)}')
    label(36,78,title,28)
    label(36,106,note,14)
    toc.append([1,title,i])
    names=group.split()
    if group.startswith('crop-'):
        for j,key in enumerate(['Left1340','Right1340']):
            with fitz.open(shots/(key+'.png')) as png:
                with fitz.open('pdf',png.convert_to_pdf()) as src:
                    k=src[0].rect.width/390
                    y=148+j*341
                    label(40,y,key[:-4].upper(),12,True)
                    page.show_pdf_page(fitz.Rect(40,y+8,984,y+314),src,0,clip=fitz.Rect(48*k,329*k,340*k,465*k))
        continue
    span=966/len(names)
    for j,key in enumerate(names):
        x=29+j*span
        page.insert_image(fitz.Rect(x+8,136,x+span-8,798),filename=str(shots/(key+'.png')))
        label(x+16,828,key.replace('step-','T + ').replace('pilgrim','wanderer').upper()+(' ms' if key.startswith('step-') else ''),12,True)
pdf.set_toc(toc)
out=root/'Camp-visitors.pdf'
pdf.save(out,deflate=True,garbage=4)
pdf.close()
with fitz.open(out) as doc:
    assert doc.get_toc()==toc and len(doc)==len(toc)
    for page in doc:
        assert page.get_images() and page.get_pixmap().width==1024
images=sorted(shots.glob('*.png'))
assert all(p.stat().st_mtime>=start for p in movies+images)
archive=root/'Camp-visitors.zip'
with zipfile.ZipFile(archive,'w',zipfile.ZIP_DEFLATED) as z:
    for f in [out,*images,*movies]:
        z.write(f,f.relative_to(root))
    z.write(Path(__file__).with_name('README.md'),'README.md')
with zipfile.ZipFile(archive) as z:
    assert z.testzip() is None
    print(len(toc),'pages',len(images),'stills',len(movies),'videos',len(z.namelist()),'entries',archive.stat().st_size)
