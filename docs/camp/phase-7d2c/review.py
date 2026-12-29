"""Render and validate the Phase 7D.2C review book after the Playwright batch."""
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED
import pymupdf as fitz
import json

root = Path('artifacts/phase-7d2c')
pdf = root / 'Roll-Call-7D2C.pdf'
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
    line(32,32,'ROLL CALL    /    NIGHT STUDIES    +    7D.2C      +      '+group.upper(),12,gold,'hebo')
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
    line(32,h-12,'CHROMIUM    /    REVISION 25    +    CAMPAIGN REVIEW',10,grey)
    line(w-54,h-12,str(len(book)).zfill(2),11,gold)

def plate(n,title,note,names):
    sheet(n,title,note,[(key.replace('-', ' ').title(), key) for key in names.split()])
plate('01   Training','The first Camp','Clock-22, after Round 1. The book awakens. Training opens without tabs. The collection sits below the Scorecard.',
      'trainer-emerge trainer-ready trainer-service')
plate('02   The Dealer','Dice join Training','Gold-conserving journey through the first Treasury. The last frame shows the first accepted purchase.',
      'dealer-ready dealer-service dealer-purchase')
plate('03   The Inferno','One Chapter boundary, one gift','The moon and both watchers remain as the fire recedes. Acknowledgment leads directly to the mandatory choice.',
      'inferno-emerge inferno-ready inferno-service')
plate('03   The Inferno','Stay to invest or leave without spending','One Short starts with no investment. The same controls accept 1G then 5G. Finish opens the three-service Camp.',
      'inferno-1 inferno-right inferno-opening')
plate('04   The Smith','Temper becomes visible','Right Hand Training on clock-22. The hammer introduces both operations. All 12 Temper earned by this fixture are available.',
      'smith-emerge smith-ready smith-service')
plate('05   Return visits','A familiar clearing','Round 2 with the Trainer. At right, a seeded later visit with all four watchers. Continue is immediately available.',
      'visit-emerge visit-service ordinary-emerge')
plate('06   Short landscape','Hammer clearance','Seeded Smith discovery. The stationary control sits below the strike.','landscape-emerge')
plate('06   Short landscape','All four services','The Forge opens on acknowledgment. Scroll for the collection.','landscape-service')
plate('07   Playback','Faster arrivals, explicit choices','Accelerated Dealer, Instant Trainer and a resumed Inferno discovery without investment.',
      'accelerated-emerge instant-ready reload-opening')
plate('08   Small screens','320 pixels wide','The same opening state restored after acknowledgment. The Smith uses the Right Hand policy.',
      'trainer-narrow dealer-narrow smith-narrow')
for kind, ingredients in [('fusion','Two Normal Dice'), ('forge','Normal plus Special')]:
    plate('09   Equipment',kind.title()+'   /   '+ingredients,'Controlled desktop fixture. Both operations use the same Forge confirmation and wallet.',kind+'-preview')
book.set_toc(toc)
book.save(pdf,deflate=True,garbage=4)
assert fitz.open(pdf).get_toc()==toc
import subprocess
videos=sorted((root/'recordings').glob('*.webm'))
assert len(videos)==11
latest_source=max(p.stat().st_mtime for p in Path('src/dev/camp').glob('*.ts*') if '.test.' not in p.name)
for v in videos:
    subprocess.run(['ffmpeg','-loglevel','error','-xerror','-threads','1','-i',str(v),'-f','null','-'],check=True)
shots=sorted((root/'screenshots').glob('*.png'))
assert min(f.stat().st_mtime for f in shots+videos)>=latest_source
archive=pdf.with_suffix('.zip')
with ZipFile(archive,'w',ZIP_DEFLATED) as z:
    for f in [pdf,*shots,*videos]:
        z.write(f,f.relative_to(root))
    z.write(Path(__file__).with_name('README.md'),'README.md')
with ZipFile(archive) as z:
    assert not z.testzip()
print(len(book),len(toc),len(shots),len(videos),archive.stat().st_size)
