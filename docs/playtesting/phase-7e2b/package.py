"""Run at repository root after the single-worker campaign capture."""
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED
import hashlib
import shutil
import subprocess
import pymupdf as pdf

root = Path('artifacts/phase-7e2b')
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
    p.insert_text((32, 31), f'ROLL CALL     /     RESOLUTION                                      7 E . 2 B     +     {n:02}', fontsize=11, color=amber, fontname='cour')
    p.insert_text((32, 71), title, fontsize=27, fontname='hebo', color=cream)
    assert p.insert_textbox((32, 81, 928, 126), line, fontsize=12, color=(.8, .83, .85)) >= 0
    for i, (file, caption) in enumerate(frames):
        w = 908 / len(frames)
        x = 26 + w * i
        p.insert_image((x+6, 128, x+w-6, 638), filename=str(root / (file+'.png')))
        assert p.insert_textbox((x, 650, x+w, 686), caption, align=1, fontname='hebo', fontsize=11, color=amber) >= 0
    if n == 1:
        p.get_pixmap(matrix=pdf.Matrix(1.7, 1.7)).save(root / f'comparison-{n}.png')



for name, path in [('before-round','7e2a/terminal-end'),('before-deal','7e1/instant')]:
    shutil.copyfile('artifacts/phase-'+path+'.png', root/(name+'.png'))

spread('The winning board stays in view',
       'The same Golden and Jackpot example in the previous summary and the new collection. Both payments have already reached the wallet when the Round reward arrives.',
       [('before-round','Previous summary'),('terminal-earning','Collection'),('terminal','Receipt')])
spread('From the board to the wallet',
       'The upgraded example starts with 100 Gold. The temporary counters collect 18 Gold and 15 Temper. Continue releases them to the HUD for a final 118 Gold and 15 Temper.',
       [('rich-earning','Board sources'),('rich','Ready'),('payment','Transfer'),('tips','Inspect Interest')])
spread('Early progression',
       'Temper becomes visible with a real award. The Gold Mine pot and the additional boss reward each have their own source. The boss is a controlled encounter.',
       [('first','First clear'),('strong','Overkill'),('mine','Gold Mine'),('boss','Boss')])
spread('The last battle of the Chapter',
       'King Horatio pays before the map. Conquest retains its own confirmation and Chapter accomplishments. A Police victory has no Round payment.',
       [('guardian','King Horatio'),('conquest','Conquest'),('road','Police')])
spread('Hearts at risk',
       'Only Hearts actually lost split. Teaching can cost two. A terminal loss keeps its own exit.',
       [('bust-heart','Fracture'),('bust','Bust'),('teaching','Teaching defeat'),('final','Last Heart')])
spread('Same receipt across playback modes',
       'The partial example uses the same authoritative action. Skip settles the counters. Reload can restore the receipt without making a second payment.',
       [('fast','Accelerated'),('instant','Instant'),('still','Reduced motion'),('skip','Restored')])
spread('Compact layouts',
       'Seven physical Dice and the Treasury share the same footer reservation. The short landscape layout scrolls the breakdown separately.',
       [('seven-320','320 x 568'),('mine-320','320 x 568'),('wide','667 x 375')])
spread('Engulfment',
       'The previous multiplier gains prominence. The new multiplier remains the focal point. The earlier frame is an archival reference.',
       [('before-deal','Previous treatment'),('deal','Current treatment')])
book.set_toc(index)
book.subset_fonts()
book.save(catalog, garbage=4, deflate=True)
with pdf.open(catalog) as check:
    assert check.get_toc() == index
    for p in check:
        assert len(p.get_images()) >= 2 and p.get_pixmap().width == 960
        assert '�' not in p.get_text() and 'Ã' not in p.get_text()
movies = sorted(root.glob('*.webm'))
assert {p.stem for p in movies} == set(
    'first rich strong mine terminal boss guardian road bust teaching final tips fast instant still skip wide deal'.split())
for f in movies:
    subprocess.run(['ffmpeg','-v','error','-xerror','-threads','1','-i',str(f),'-f','null','-'], check=True)
stills = [f.with_suffix('.png') for f in movies] + [
    root/(k+'.png') for k in 'before-round before-deal comparison-1 rich-earning mine-earning terminal-earning conquest payment bust-heart final-heart'.split()]
stills += [root/f'{k}-{width}.png' for k in ['rich','seven','mine','impact-solo'] for width in [320,667]]
files = [root/'Review.md',catalog,*stills,*movies]
assert not any(c in report.read_text(encoding='utf-8') for c in ['�','Ã','â€'])
sources = subprocess.check_output(['git','diff','--name-only','5eca1b5','HEAD','--','src'], text=True).splitlines()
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
