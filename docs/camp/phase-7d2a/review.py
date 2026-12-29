"""Render and validate the Phase 7D.2A review book after the Playwright batch."""
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED
import fitz

root = Path('artifacts/phase-7d2a')
pdf = root / 'Roll-Call-7D2A.pdf'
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
    line(32,32,'ROLL CALL    /    7D.2A      +      '+group.upper(),12,gold,'hebo')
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

a,b,c,d,e,f,g,h,i = ['A   Clearing','B   Objects','C   Moon','D   Watchers','E   Discovery','F   Geography','G   Damage','H   Atmosphere','I   Viewports']
looks = ['Intimate','Balanced','Distant']
sheet(a,'The clearing at night','Recommendation: B. The book and hammer read clearly at phone scale, with a dark interval between the watchers and the gear.',[(x+'   '+y,'phone'+x) for x,y in zip('ABC',looks)])
for x,y,note in zip('ABC',looks,['Closer framing and a brighter pool of firelight bring the possessions forward.','The glow reaches the hammer. Each side of the clearing has space for a distinct landmark.','More sky and subdued eyes. The fine page edges and hammer bands become harder to see on a phone.']):
    sheet(a,x+'    /    '+y,note,[('Pines and houses   /   fixed framing','wide'+x)],True)
sheet(b,'Traveling possessions','Closed book, tied sack and grounded hammer. The logs and square flame share a separate transform.',[('Foreground study','objects')])
with fitz.open() as album:
    study = album.new_page(width=1920,height=1440)
    study.insert_image(study.rect,filename=str(root/'screenshots/objects.png'))
    for k,box in {'gear':(380,715,970,1225),'fire':(1030,670,1460,1240),'detail':(340,630,1500,1270)}.items():
        study.get_pixmap(clip=fitz.Rect(box)).save(root/'screenshots'/(k+'.png'))
sheet(b,'On the ground','Cropped from the preceding frame. Muted cool page edges separate the book from the warm outline of the sack.',[('Book   /   sack   /   hammer','gear'),('Flame   /   crossed logs','fire')])
sheet(b,'One light source','A long, low reflection anchors the logs. Short strokes suggest the ground without drawing a horizon.',[('Firelit edges','detail')])
for offset in [0,3]:
    sheet(c,'Round '+str(offset+1)+' to '+str(offset+3),'Only the moon changes. The right edge stays lit as the crescent fills toward the Guardian.',[(str(j)+'   '+['Thin crescent','Crescent','First quarter','Gibbous','Nearly full','Full'][j-1],'moon'+str(j)) for j in range(offset+1,offset+4)])
sheet(d,'Four silent observers','Top down: Trainer, Dealer, Inferno and Smith. Left to right: primary, alternate and dimmed. The Inferno keeps its gaze in both.',[('Shape and color studies','eyes')])
sheet(d,'Spectacles, raised brow and angular lids','The spectacles are distinctive at large scale. At rest the simpler cyan eyes leave more darkness around the Trainer.',[('Primary','base'),('Alternatives','alt')])
for group in [[0,1,2],[2,3,4]]:
    sheet(e,'The clearing fills','The possessions remain in place after each discovery. No interaction, service or entrance sequence is active.',[(['Alone','Trainer','Dealer joins','Inferno joins','Smith joins'][j],'state'+str(j)) for j in group])
for j,king in enumerate(['draconian','clockwork','hypnotized','corrupted','vassalized','feudal','militant']):
    for n,source,key in [(king.title()+' Kingdom','After Round 5',king),(['Woodland','Farmland','Grassland','Foothills','Rocky wilderness','Riverside','Village'][j]+'   /   '+king.title(),'Opening Camp','edge'+str(j))]:
        sheet(f,n,'White marks the source. Dotted gold rings mark the two nearby groups sampled from the fitted Chapter 3 landscape.',[(source,key)],True)
for j in [0,2]:
    sheet(g,'A return to the same pines','Seed ember-5, Chapter 3, first stop. Synthetic evidence bands enter the map scar selector. The central gear stays intact.',[(['Healthy','Low   /   residual ember','Moderate   /   interrupted lines','Severe   /   broken branches'][k],'damage'+str(k)) for k in (j,j+1)])
sheet(h,'Light in the clearing','Glow and eye intensity vary together. The middle frame retains the black sky and the distinction between gold and amber.',[('55% glow   /   60% eyes','dim'),('100%   /   100%','base'),('145%   /   135%','bright')])
sheet(h,'Embers and smoke','The central treatment keeps the particle body continuous without a thick column of ash.',[('60   /   no sparks or smoke','thin'),('118   /   normal','base'),('180   /   stronger smoke and sparks','full')])
for widths in [(320,360,375),(390,412,430),(667,),(844,),(932,),(768,),(1280,),(1920,)]:
    sheet(i,'Responsive framing','Balanced clearing with a fixed moon, clock and pair of environmental overrides. Original resolution files are in the ZIP.',[('B','size'+str(x)) for x in widths],True)
book.set_toc(toc)
book.save(pdf,garbage=4,deflate=True)
with fitz.open(pdf) as check:
    assert check.get_toc()==toc
    for page in check:
        assert page.get_images() and page.get_text()
        page.get_pixmap(matrix=fitz.Matrix(.5,.5))
    check[0].get_pixmap(matrix=fitz.Matrix(.8,.8)).save(root/'proof.png')
files=[pdf,root/'views.json']+sorted(used)+[root/'recordings'/(x+'.webm') for x in ['embers','watchers','landscapes','still']]
latest=max(p.stat().st_mtime for p in [*Path('src').rglob('*'),Path('tests/phase7d2a.spec.ts')] if p.is_file() and not p.name.endswith('.test.ts'))
assert all(p.stat().st_mtime>=latest and p.stat().st_size>1000 for p in files)
with ZipFile(pdf.with_suffix('.zip'),'w',ZIP_DEFLATED) as z:
    for file in files:
        z.write(file,file.relative_to(root))
with ZipFile(pdf.with_suffix('.zip')) as z:
    assert not z.testzip() and len(z.namelist())==len(files)
print(len(book),'pages',len(toc),'sections',len(used),'images',len(files),'files')
