"""Build the local 7D.3C review book from the focused Playwright captures."""
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED
import subprocess
import pymupdf as pdf

base = Path('artifacts/phase-7d3c')
book = pdf.open()
toc, images = [], set()
gold, white, grey = (1,.78,.36), (.95,.97,1), (.69,.77,.84)
def page(section, title, note, frames, detail=False):
    w, h = 1140, 890
    p = book.new_page(width=w,height=h)
    if not toc or toc[-1][1] != section:
        toc.append([1, section, len(book)])
    p.draw_rect(p.rect,fill=(.027,.04,.06),color=None)
    def label(x,y,s,size,color=white,font='helv'):
        assert pdf.get_text_length(s,fontname=font,fontsize=size)<w-x
        p.insert_text((x,y),s,fontsize=size,fontname=font,color=color)
    label(34,32,'ROLL CALL   /   7D.3C     +     '+section.upper(),13,gold,'hebo')
    label(1050,32,'%02d'%len(book),12,grey)
    label(34,75,title,31,white,'hebo')
    label(34,105,note,15,grey)
    step=(w-56)/len(frames)
    for i,(caption,key) in enumerate(frames):
        f=base/'screenshots'/(key+'.png')
        images.add(f)
        rect=pdf.Rect(36+i*step,163,20+(i+1)*step,h-24)
        label(rect.x0,145,caption,15,gold,'hebo')
        if detail:
            with pdf.open(f) as src, pdf.open('pdf',src.convert_to_pdf()) as single:
                r=single[0].rect
                p.show_pdf_page(rect,single,0,clip=pdf.Rect(0,r.height*.248,r.width,r.height*.755))
        else:
            p.insert_image(rect,filename=str(f))
for key,title,note in [
    ('logs','The quiet campsites','Compare the crossed logs along the route. The cold ash retains a muted edge without permanent embers.'),
    ('scar','The shape of a former grove','A single early fire. Look for desaturated segments of the original outlines among the broken trunks.'),
    ('growing','The first fires meet','Three severe departures. The dark intervals between burning groups begin to fill with reflected light.'),
    ('severe','The last approach','Five severe clears on the same Militant woodland route. The upper-right glow still belongs to the castle.'),
    ('peace','An intact capital','The enlarged ivory flag is a preview. The victory sequence remains outside this review.'),
    ('flag','The same flag over fire','The pennant keeps the same silhouette and color in both outcomes.')]:
    page('01    Model B   /   controlled comparison',title,note,[('7D.3B.1',key+'1'),('Refined',key+'0')],True)
page('02    Route signs','One interruption per journey','Inspector stress case with matched geography. Each sign has a dark backing.',[(x.title(),'sign-'+x) for x in ['quest','merchant','police']])
for n in [667,768,1280]:
    page('03    Screen sizes','Hostile interception   /   '+str(n)+' px','Controlled maximum-fuel example. Full frames are included separately.',[('Landscape' if n==667 else 'Tablet' if n==768 else 'Desktop','size'+str(n))])
for name,title in [('quest','The Caravan'),('castle','Merchant before the King'),('police','A successful escape'),('surrender','Police surrender'),('accelerated','Accelerated   /   exactly 40 Gold'),('instant','Instant   /   early Merchant'),('reduced','Reduced motion   /   reload and decline'),('failed','Failed escape'),('collision','The Enforcer takes priority')]:
    frames=[(label,name+'-'+key) for key,label in [('stop','Midpoint'),('choice','Encounter'),('resume','Travel resumes'),('fight','Mandatory battle'),('end','Destination')] if (base/'screenshots'/(name+'-'+key+'.png')).exists()]
    if name=='castle': frames.insert(2,('One purchase','purchase'))
    note='Seeded castle-87 campaign restored at Chapter 3 Camp.' if name in ['quest','reduced'] else 'Controlled departure inputs on a restored campaign. Actual game controls and encounter resolution.'
    assert len(frames)>=2
    for part in ([frames] if len(frames)<=3 else [frames[:2],frames[2:]]):
        page('04    Campaign journeys',title,note,part)
book.set_toc(toc)
out=base/'Roll-Call-7D3C.pdf'
book.save(out,deflate=True,garbage=4)
with pdf.open(out) as doc:
    assert doc.get_toc()==toc
    for p in doc:
        assert p.get_images() and p.get_pixmap().width==1140
films=list((base/'recordings').glob('*.webm'))
assert {f.stem for f in films}==set('quest castle police surrender failed reduced accelerated instant collision'.split())
for f in films:
    subprocess.run(['ffmpeg','-loglevel','error','-xerror','-threads','1','-i',str(f),'-f','null','-'],check=True)
assert images==set((base/'screenshots').glob('*.png'))
sources=[Path(s) for s in subprocess.check_output(['git','diff','--name-only','771c40e','--','src'],text=True).splitlines() if '.test.' not in s]
assert min(f.stat().st_mtime for f in [*images,*films])>=max(s.stat().st_mtime for s in sources)
members={f.relative_to(base).as_posix():f for f in [out,*images,*films]}
members['README.md']=Path(__file__).with_name('README.md')
with ZipFile(out.with_suffix('.zip'),'w',ZIP_DEFLATED) as z:
    for k,v in sorted(members.items()): z.write(v,k)
with ZipFile(out.with_suffix('.zip')) as z:
    assert set(z.namelist())==set(members) and not z.testzip()
print(len(book),len(toc),len(images),len(films),len(members))
