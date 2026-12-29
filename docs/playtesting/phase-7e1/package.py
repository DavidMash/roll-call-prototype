"""Run at repository root after the single-worker campaign capture."""
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED
import hashlib
import subprocess
import pymupdf as pdf

root = Path('artifacts/phase-7e1')
report = Path(__file__).with_name('README.md')
catalog = root / 'Review.pdf'
(root / 'Review.md').write_bytes(report.read_bytes())
(root / 'original.png').write_bytes(Path('artifacts/phase-7d4c2/screenshots/success0.png').read_bytes())
book = pdf.open()
index = []
cream = (1, .94, .84)
amber = (1, .65, .27)


def spread(title, line, frames):
    p = book.new_page(width=960, height=690)
    p.draw_rect(p.rect, fill=(.035, .045, .059), color=None)
    n = len(book)
    index.append([1, title, n])
    p.insert_text((32, 31), f'ROLL CALL     /     INFERNO                                      7 E . 1     +     {n:02}', fontsize=11, color=amber, fontname='cour')
    p.insert_text((32, 71), title, fontsize=27, fontname='hebo', color=cream)
    assert p.insert_textbox((32, 84, 928, 123), line, fontsize=13, color=(.8, .83, .85)) >= 0
    for i, (file, caption) in enumerate(frames):
        w = 908 / len(frames)
        x = 26 + w * i
        p.insert_image((x+6, 128, x+w-6, 638), filename=str(root / (file+'.png')))
        assert p.insert_textbox((x, 650, x+w, 686), caption, align=1, fontname='hebo', fontsize=11, color=amber) >= 0
    if n in [1, 3, 4]:
        p.get_pixmap(matrix=pdf.Matrix(1.7, 1.7)).save(root / f'comparison-{n}.png')


spread('The price of permanent power',
       'The previous inline result shared its space with the fire. Now the offering, gaze and new power each get a beat. Only Continue opens rewards.',
       [('original','Previous result / 7D.4C.2'),('offering','Recognition / 1.3 s'),('pull','Consumption / 1.75 s'),('fire0','Rest / 4.8 s')])
spread('A change from within',
       'Read the final color from the fire. The eyes retain their own identity. Play fire1, fire3 and fire5 to compare the two-second transitions.',
       [('fire1','Red to blue'),('fire3','Green to white'),('fire5','Purple to orange')])
spread('One traveler and seven Kings',
       'Top row shows curiosity, gratitude and disappointment. Below it, compare the Pelt deadline and the light in the right eye of each King.',
       [('before','Previous portraits and copy'),('after','Current portraits and copy')])
spread('A steady reading position',
       'The first two frames show the previous shift. In the second pair the question stays in place. The numeral is the remaining reading time.',
       [('before-line','Before / voice'),('before-identity','Before / identity'),('after-line','Now / voice'),('after-identity','Now / identity')])
spread('From the lesson to the Trial',
       'The identified Camp visitor carries the outcome into settlement. The last image shows a successful assisted conquest.',
       [('full','Lesson learned'),('fail','Lesson unfinished'),('ally','Victory with the Wanderer')])
spread('A pause on the road',
       'The complete line remains available on small screens. Unlimited reading removes the countdown while keeping Continue in place.',
       [('unlimited','Unlimited reading'),('landscape','Caravan / 667 by 375')])
spread('Inventory and the final Camp',
       'The Hunter collects Pelts before the Guardian. The other two images show a multiple-Flame surrender and a Deal including a physical Die.',
       [('pelt','Inventory inspection'),('multiple','Two Flames'),('die','Requested Die')])
book.set_toc(index)
book.subset_fonts()
book.save(catalog, garbage=4, deflate=True)
with pdf.open(catalog) as check:
    assert check.get_toc() == index
    for p in check:
        assert len(p.get_images()) >= 2 and p.get_pixmap().width == 960
        assert '�' not in p.get_text() and 'Ã' not in p.get_text()
movies = sorted(root.glob('*.webm'))
assert len(movies) == 15
for f in movies:
    subprocess.run(['ffmpeg','-v','error','-xerror','-threads','1','-i',str(f),'-f','null','-'], check=True)
files = [root/'Review.md',catalog,*sorted(root.glob('*.png')),*movies]
assert not any(c in report.read_text(encoding='utf-8') for c in ['�','Ã','â€'])
for f in files:
    if f.suffix in ['.webm','.png'] and not f.name.startswith(('before','original')):
        source = Path('src/components')
        if f.stem in ['fire0','fire1','fire3','fire5','offering','pull','restore','instant','fast','still','skip','die','large','multiple']:
            latest = source/'EngulfFilm.tsx'
        else:
            latest = source/'characters'/'EncounterIntro.tsx'
        assert f.stat().st_mtime > latest.stat().st_mtime, f
manifest = root/'SHA256SUMS.txt'
manifest.write_text(''.join(hashlib.sha256(f.read_bytes()).hexdigest()+'  '+f.name+'\n' for f in files))
with ZipFile(root/'Review.zip','w',ZIP_DEFLATED) as z:
    for f in files+[manifest]:
        z.write(f, f.name)
with ZipFile(root/'Review.zip') as z:
    assert len(z.namelist()) == len(files)+1 and z.testzip() is None
    print('Verified', len(index), 'pages and bookmarks,', len(movies), 'movies,', len(z.namelist()), 'files')
