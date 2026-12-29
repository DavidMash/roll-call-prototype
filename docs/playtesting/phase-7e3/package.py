"""Run at repository root after the single-worker campaign capture."""
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED
import hashlib
import shutil
import subprocess
import pymupdf as pdf

root = Path('artifacts/phase-7e3')
report = Path(__file__).with_name('README.md')
catalog = root / 'Review.pdf'
(root / 'Review.md').write_bytes(report.read_bytes())

book = pdf.open()
index = []
cream = (1, .94, .84)
amber = (1, .65, .27)


def spread(title, line, frames):
    p = book.new_page(width=960, height=690)
    p.draw_rect(p.rect, fill=(.035, .045, .059), color=None)
    n = len(book)
    index.append([1, title, n])
    p.insert_text((32, 31), f'ROLL CALL     /     CLARITY                                      7 E . 3     +     {n:02}', fontsize=11, color=amber, fontname='cour')
    p.insert_text((32, 71), title, fontsize=27, fontname='hebo', color=cream)
    assert p.insert_textbox((32, 81, 928, 126), line, fontsize=12, color=(.8, .83, .85)) >= 0
    for i, (file, caption) in enumerate(frames):
        w = 908 / len(frames)
        x = 26 + w * i
        p.insert_image((x+6, 128, x+w-6, 638), filename=str(root / (file+'.png')))
        assert p.insert_textbox((x, 650, x+w, 686), caption, align=1, fontname='hebo', fontsize=11, color=amber) >= 0
    if n == 1:
        p.get_pixmap(matrix=pdf.Matrix(1.7, 1.7)).save(root / f'comparison-{n}.png')




for name, path in [('tips','7e2b/tips'),('boss','7e2b/boss')]:
    shutil.copyfile('artifacts/phase-'+path+'.png', root/('before-'+name+'.png'))

spread('The Dungeon   /   One less decision',
       'Matched campaign fixtures with a deliberately reordered Roster. Revision 30 asks for a starting Die. Revision 31 starts with D1 and needs no unlock input.',
       [('legacy','Revision 30'), ('rule','New Trial rule'), ('opening','Ready to play')])
spread('Left to right   /   One Hand at a time',
       'The same physical Dice stay available. Locked Dice join the board as qualifying Hands resolve. Follow the full battle in dungeon.webm.',
       [('dungeon'+str(i),str(i)+' / 5 unlocked') for i in range(2,6)])
spread('Items   /   A deliberate choice',
       'Preview Little Inferno, return to its inventory card and use Emergency Pack. The last frame shows the restored board and the updated Reroll count.',
       [('target','Choose a Hand'), ('items','Back to Items'), ('items-used','Ordinary play')])
spread('Items   /   Competitive play',
       'The Dungeon uses the same inventory. The playable fixture includes Clockwork, Bonus and a locked Jealous Die.',
       [('battle','Inspect'), ('battle-used','Return to battle'), ('dungeon320','Enlarged text')])
spread('Charge   /   Keep the selection',
       'Chance remains selected when Charge changes. The recording continues through a cancelled Item preview on the same board.',
       [('armed','Armed'),('disarmed','Disarmed')])
spread('Camp   /   Repeat without chasing the button',
       'The developed Camp fixture has seven Dice and all four services. The recording includes three purchases at each fixed amount and an exact investment.',
       [('camp','Training'),('flames','Investment')])
spread('Contraband   /   Cost and position',
       'The expanded detection total explains the current Roster. Inspect Kingpin II for a worked example of the running PIPS multiplier.',
       [('risk','Police Detection'),('kingpin','How it works')])
spread('Offers   /   Short landscape',
       'The earlier Caravan offer required a scroll to reach its decisions. The new layout keeps decisions beside a separately readable manifest.',
       [('reference-quest','Prior CSS on matched offer'),('quest','667 x 375')])
for a,b in [('caravan','cartel'),('hunter','collector'),('pilgrim','hexer')]:
    spread('Quest decisions   /   '+('Wanderer' if a=='pilgrim' else a.title())+' and '+b.title(),
           'Controlled roadside encounters at 667 x 375. The same decision area supports compulsory shipments and optional offers.',
           [('offer-'+a,'Wanderer' if a=='pilgrim' else a.title()),('offer-'+b,b.title())])
spread('Earnings   /   One Boss reward',
       'Both amounts remain distinct through collection and payment. A single press reveals the Gold and Temper explanations.',
       [('before-boss','Earlier receipt'),('boss','Combined source')])
spread('Earnings   /   Reading the breakdown',
       'The highlight begins below the counters. Saturated caps retain the currency color after collection. The expanded line stays inspectable.',
       [('before-tips','Earlier highlight'),('tips','320 x 568')])
spread('Enlarged type   /   Landscape',
       'Camp navigation and the Dungeon opening at 667 x 375 with the root font enlarged to 112.5 percent.',
       [('mature667','Developed Camp'),('dungeon667','Dungeon')])
book.set_toc(index)
book.subset_fonts()
book.save(catalog, garbage=4, deflate=True)
with pdf.open(catalog) as check:
    assert check.get_toc() == index
    for p in check:
        assert len(p.get_images()) >= 2 and p.get_pixmap().width == 960
        assert '�' not in p.get_text() and 'Ã' not in p.get_text()
movies = sorted(root.glob('*.webm'))
assert {p.stem for p in movies} == set('dungeon legacy items battle camp quest boss tips intro charge'.split())
for f in movies:
    subprocess.run(['ffmpeg','-v','error','-xerror','-threads','1','-i',str(f),'-f','null','-'], check=True)
stills = sorted(p for p in root.glob('*.png') if not p.name.startswith('probe-'))
files = [root/'Review.md',catalog,*stills,*movies]
assert not any(c in report.read_text(encoding='utf-8') for c in ['�','Ã','â€'])
sources = subprocess.check_output(['git','diff','--name-only','d403dd3','HEAD','--','src'], text=True).splitlines()
latest = max(Path(p).stat().st_mtime for p in sources if '.test.' not in p)
for f in stills+movies:
    if not f.name.startswith('before-'):
        assert f.stat().st_mtime > latest, f
manifest = root/'SHA256SUMS.txt'
manifest.write_text(''.join(hashlib.sha256(f.read_bytes()).hexdigest()+'  '+f.name+'\n' for f in files))
with ZipFile(root/'Review.zip','w',ZIP_DEFLATED) as z:
    for f in files+[manifest]:
        z.write(f, f.name)
with ZipFile(root/'Review.zip') as z:
    assert len(z.namelist()) == len(files)+1 and z.testzip() is None
    print('Verified', len(index), 'pages and bookmarks,', len(movies), 'movies,', len(z.namelist()), 'files')
