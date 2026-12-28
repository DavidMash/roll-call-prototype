"""Render and validate the Phase 7D.2B review book after the Playwright batch."""
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED
import pymupdf as fitz
import json

root = Path('artifacts/phase-7d2b')
pdf = root / 'Roll-Call-7D2B.pdf'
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
    line(32,32,'ROLL CALL    /    NIGHT STUDIES    +    7D.2B      +      '+group.upper(),12,gold,'hebo')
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



sheet('01   Clearing','A little more light at the edge','F2 with the B foreground. Original pines at left. The two brighter studies add six short offshoots per near pine.',
      [(f'{n}%','light'+str(n)) for n in (100,115,120)])
sheet('02   Watching','A shift in attention','The three earlier visitors look toward the hammer. The Inferno moves least. Compare the pupils at full size.',
      [('Reactions off','look0'),('Reactions on','look1')])
for j,(name,duration,note) in enumerate([
    ('Trainer',2800,'A cyan seam of light and a measured rise. Let the book settle while the eyes remain aloft.'),
    ('Dealer',3050,'Two nudges build to a shake. The sack leans toward the clearing, keeping the Trainer in view.'),
    ('Inferno',3650,'Near darkness separates the ordinary fire from the crimson eruption. The longer pause gives the eyes weight.'),
    ('Smith',3000,'A held backswing and a short downward arc. The sparks stay close to the point of contact.')]):
    sheet(f'0{j+3}   '+name,'THE '+name.upper(),note,[(str(int(duration*t/100+.5))+' ms',name+str(t)) for t in (42,52,60,73)])
sheet('07   Acknowledgment','Four silent introductions','The same eyes continue into the title. Each service waits for a separate press of Continue.',
      [(n,n+'100') for n in ['Trainer','Dealer','Inferno','Smith']])
for states in [[0,1,2],[2,3,4]]:
    sheet('08   Ordinary visits','Familiar faces','The ordinary visit can be dismissed immediately. It lasts 1.5 seconds at Standard and 630 ms at Accelerated.',
          [(str(n)+' watching','camp'+str(n)) for n in states])
sheet('09   Reduced motion','Light carries the story','The props remain still. Light gathers at the origin and the eyes fade in at their reading position.',
      [('Dealer','quiet2'),('Inferno','quiet')])
sheet('10   Wide screens','At the moment of impact','Landscape keeps the same center of impact and room below for the action.',[('Smith','wide')],True)
sheet('10   Wide screens','The waiting state','Desktop introduction with a stationary acknowledgment target.',[('Dealer','desk')],True)
sheet('11   Recommendation','F2 at 115%   /   keep the contrast','Retain the longer Inferno silence. Use 2.80, 3.05, 3.65 and 3.00 seconds respectively before acknowledgment.',
      [('Ordinary visit','light115'),('First contact','Trainer60'),('Eruption','Inferno60')])
book.set_toc(toc)
book.save(pdf,garbage=4,deflate=True)
sheets=root/'sheets'
sheets.mkdir(exist_ok=True)
plates=[]
with fitz.open(pdf) as check:
    assert check.get_toc()==toc and len(toc)==11
    for page in check:
        assert page.get_images() and page.get_text()
        dst=sheets/f'{page.number+1:02}.png'
        page.get_pixmap(matrix=fitz.Matrix(1.5,1.5)).save(dst)
        plates.append(dst)
    check[3].get_pixmap(matrix=fitz.Matrix(.8,.8)).save(root/'proof.png')
clips=sorted((root/'recordings').glob('*.webm'))
assert len(clips)==11
files=[pdf,root/'urls.json']+sorted(used)+plates+clips
manifest=json.loads((root/'urls.json').read_text())
assert set(manifest)=={path.stem for path in used}
latest=max(p.stat().st_mtime for p in [*Path('src').rglob('*'),Path('tests/phase7d2b.spec.ts')] if p.is_file() and not p.name.endswith('.test.ts'))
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
