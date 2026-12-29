"""Package only captures from the current campaign server."""
import json
import subprocess
from pathlib import Path
from runpy import run_path
from zipfile import ZipFile, ZIP_DEFLATED

import pymupdf as pdf

root = Path('artifacts/phase-7d4b')
docs = Path(__file__).parent
load = lambda name: json.loads((root / name).read_text(encoding='utf-8-sig'))
start = load('server.json')['start']
assert all(p.stat().st_mtime < start for p in Path('src').rglob('*')
           if p.is_file() and '.test.' not in p.name)
def url(name):
    key = name.split('-')[0]
    if key in ('instant','accelerated','desktop','landscape','reduced','skip','reload'):
        key='badges3'
    key={'size':'extreme','inspect':'badges16','all':'badges16','detail':'badges16','next':'inferno'}.get(key,key)
    speed=name if name in ('instant','accelerated') else 'sequenced'
    return f'http://127.0.0.1:5174/camp-review?victory={key}&reset&pilot&speed={speed}'
movies={k:url(k) for k in 'first inferno peace infernal ignition ally retry badges5 inspect accelerated instant reduced skip reload landscape desktop old'.split()}
shots={k:url(k) for k in [*movies,*'size-320 size-667 size-768 size-1920 detail all next'.split(),
                         *(k+'-'+ms for k in ['first','ignition'] for ms in ['450','2350','3660'])]}
assert (root/'raw/performance.json').stat().st_mtime >= start
run_path(str(docs/'measure.py'))
files=[root/'performance.json']
sheets = root / 'sheets'
sheets.mkdir(exist_ok=True)
report = (docs / 'README.md').read_text(encoding='utf-8-sig')
for collection, folder, suffix in [(movies,'recordings','webm'),(shots,'screenshots','png')]:
    report += '\n## ' + folder.title() + '\n\n'
    for name, url in collection.items():
        path = root / folder / (name + '.' + suffix)
        assert path.stat().st_mtime >= start and path.stat().st_size > 1000
        files.append(path)
        report += f'- [{name}]({path.relative_to(root).as_posix()}) · [Campaign]({url})\n'
        if suffix == 'webm':
            subprocess.run(['ffmpeg','-v','error','-threads','1','-xerror','-i',str(path),'-f','null','-'],check=True)
            duration = float(subprocess.check_output(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',str(path)]))
            assert duration >= 2
            print(name, duration)
        else:
            assert pdf.Pixmap(str(path)).width >= 320
assert not any(token in report for token in ('\ufffd','\u00c3','\u00e2\u20ac'))
assert len(shots) == 30 and len(movies) == 17
assert (root/'screenshots/peace.png').read_bytes() != (root/'screenshots/infernal.png').read_bytes()
(root/'Review.md').write_text(report, encoding='utf8')
book = pdf.open()
toc = []
def panel(title, sub, keys, labels=None, note=None):
    page = book.new_page(width=1080, height=810)
    n = len(book)
    toc.append([1,title,n])
    page.draw_rect(page.rect,fill=(.018,.031,.045),color=None)
    page.insert_font(fontname='mono',fontfile='C:/Windows/Fonts/consola.ttf')
    def line(x,y,text,size=14,color=(.76,.83,.85),font='mono'):
        page.insert_text((x,y),text,fontname=font,fontsize=size,color=color)
    line(35,34,'ROLL CALL   /   KINGDOM CONQUEST                                  VISUAL REVIEW     7D.4B     %02d'%n,16,(.54,.84,.78))
    line(35,76,title,29,(1,.92,.77),'hebo')
    line(35,104,sub,15)
    w = (1010 if not note else 385)/len(keys)
    for i,key in enumerate(keys):
        x = 35+i*w
        img = root/'screenshots'/(key+'.png')
        rect=pdf.Rect(x+4,125,x+w-4,733)
        page.insert_image(rect,filename=str(img))
        page.insert_link({'kind':pdf.LINK_URI,'from':rect,'uri':shots[key]})
        label = (labels or keys)[i]
        page.insert_textbox(pdf.Rect(x,752,x+w,790),label,align=1,fontname='mono',fontsize=14,color=(.97,.86,.63))
    if note:
        for i,part in enumerate(note):
            line(462,215+i*39,part,17 if i else 24,(.95,.87,.7) if not i else (.81,.84,.87))
panel('The first Kingdom falls','Free Play    /    clock-22    /    Select a frame to open its isolated campaign.', ['first'],['CHAPTER 1   /   CLOCKWORK'],[
    'A single acknowledgment','', 'The King reacts to the last scoring action.',
    'The route returns before the flag rises.',
    'The Chapter totals settle below the map.', '',
    'Full House for 120     /     71G earned',
    'No account required. No badge inferred.', '',
    'Watch first.webm for the full transition.',
    'Watch inferno.webm for what follows.'])
panel('From the King to the flag','Standard playback    /    Times are sampling targets from the committed victory.', ['first-450','first-2350','first-3660','first'], ['0.45 s   Reaction','2.35 s   Hoist','3.66 s   Hold','5.35 s   Settled'])
panel('One acknowledgment instead of two','Same seed and final battle. The first discovery still requires its own decision.', ['old','first','next'],['Revision 29','Revision 30','First Flame invitation'])
panel('One route, two histories','Controlled Chapter 5. Geography and typography are held constant. Scoring reflects the selected equipment.', ['peace','infernal'],['No Flame damage','Sustained infernal damage'])
panel('Ignition at the castle','Controlled Guardian-only multiplier. Earlier sites remain intact.', ['ignition-450','ignition-2350','ignition-3660','ignition'],['Defeat','Ignition','Flag','Recap'])
panel('Two ways to win','Controlled Vassalized Kingdom. Only human Hands qualify, including surviving failed attempts.', ['ally','retry'],['Teaching ally','Mandatory retry'])
panel('Recognition without interruption','Illustrative catalog badges on a real seeded victory. Nothing is granted to an account.', ['badges5','inspect','detail','all'],['Five awards','Grouped awards','Individual inspection','Complete list'])
panel('Playback and recovery','The same durable receipt waits for Continue in every case.', ['accelerated','instant','reduced','reload'],['Accelerated','Instant','Reduced motion','Reload during hoist'])
panel('Narrow portrait and tablet','Enlarged text, long name, exact score and illustrative overflow. The map stays visible.', ['size-320','size-768'],['320 x 568','768 x 1024'])
panel('Landscape and desktop','The pennant remains on the left, with the record and Continue on the right.', ['landscape','desktop'],['667 x 375','1280 x 800'])
panel('Wide layout under pressure','Controlled assets and scoring evidence. Check the exact value and badge list in the linked review.', ['size-667','size-1920'],['Short landscape','Full HD'])
book.set_toc(toc)
book.save(root/'Conquest.pdf',deflate=True,garbage=4)
with pdf.open(root/'Conquest.pdf') as check:
    assert check.get_toc()==toc
    for i,page in enumerate(check):
        pix=page.get_pixmap(matrix=pdf.Matrix(1.25,1.25))
        assert page.get_text() and pix.width==1350 and page.get_links() and '\ufffd' not in page.get_text()
        assert all(w[2] < page.rect.width for w in page.get_text('words'))
        if i in (1,3,4,6,9):
            file=sheets/f'{i+1:02}.png'
            pix.save(file)
            files.append(file)
files += [root/'Review.md',root/'Conquest.pdf']
with ZipFile(root/'Conquest.zip','w',ZIP_DEFLATED) as z:
    for file in files:
        z.write(file,file.relative_to(root))
with ZipFile(root/'Conquest.zip') as z:
    assert z.testzip() is None and len(z.namelist())==len(files)
print(len(toc),'bookmarks',len(shots),'captures',len(files),'entries')
