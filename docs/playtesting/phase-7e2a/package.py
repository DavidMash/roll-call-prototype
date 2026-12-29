"""Run at repository root after the single-worker campaign capture."""
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED
import hashlib
import subprocess
import pymupdf as pdf

root = Path('artifacts/phase-7e2a')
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
    p.insert_text((32, 31), f'ROLL CALL     /     OVERKILL                                      7 E . 2 A     +     {n:02}', fontsize=11, color=amber, fontname='cour')
    p.insert_text((32, 71), title, fontsize=27, fontname='hebo', color=cream)
    assert p.insert_textbox((32, 81, 928, 126), line, fontsize=12, color=(.8, .83, .85)) >= 0
    for i, (file, caption) in enumerate(frames):
        w = 908 / len(frames)
        x = 26 + w * i
        p.insert_image((x+6, 128, x+w-6, 638), filename=str(root / (file+'.png')))
        assert p.insert_textbox((x, 650, x+w, 686), caption, align=1, fontname='hebo', fontsize=11, color=amber) >= 0
    if n == 1:
        p.get_pixmap(matrix=pdf.Matrix(1.7, 1.7)).save(root / f'comparison-{n}.png')


spread('How much did the Hand clear?',
       'Chance adds 200 to 10. Each label gives the final Score / Goal, whole uncapped Overkill units and awarded Temper. All five boards use the base cap.',
       [('short','210 / 211    |    0 units    0T'), ('exact','210 / 210    |    0 units    0T'), ('narrow','210 / 209    |    0 units    0T'), ('moderate','210 / 140    |    2 units    2T'), ('strong','210 / 52    |    15 units    5T')])
spread('A thin stripe can still signal a big win',
       'At 995 / 1,000 only half a percent remains. The surrounding light carries the signal. The final panel shows the same treatment with a 407-digit total.',
       [('sliver','20,995 / 1,000   |   99 units   5T'),('sliver-win','Committed victory'),('extreme','20 × 10^405 + 10   |   5T'),('extreme-win','Bounded emerald')])
spread('Opening Hand and Charge',
       'The first scored Hand gets a visual minimum of 0.42. Charge raises the same selected Hand from an exact clear to 1,010 points. A timed projection keeps its stripes.',
       [('first','200 / 199    |    0T'),('charge-play','Armed    |    5T'),('charge-win','Score landed'),('timed','Speed Demon')])
spread('One boundary before terminal effects',
       'Follow terminal.webm. Golden pays during the tally. The bar settles and flashes before Jackpot pays and Brittle repairs. The existing summary reconciles the wallet.',
       [('terminal-play','Select Chance'),('terminal-win','210 / 209'),('terminal-end','1G Golden + 6G Jackpot')])
spread('Threat and response',
       'These controlled Hunter and recovery boards use the shared battle renderer. The opponent still has a response after a threshold crossing.',
       [('threat','Projected pressure'),('threat-after','Actual Last Stand'),('recover','Recovery preview'),('recover-after','After response')])
spread('Gold Mine',
       'Each scoring physical Die contributes once within the Hand. The pot changes after the green boundary. Only the committed settlement pays the wallet.',
       [('mine-play','Projected contribution'),('mine-win','Victory'),('mine-end','Settlement')])
spread('Hunter receipts',
       'The paw travels from Chance after its Score lands. The second capture keeps the first Pelt in place. No incoming sale receives a flight.',
       [('pelt-flight','First acquisition'),('pelt-end','One held'),('pelt-next-flight','Next acquisition'),('pelt-next-end','Two held')])
spread('Playback and fit',
       'Accelerated preserves order. Instant settles immediately. Reduced motion retains the static signal. The landscape board keeps its existing control arrangement.',
       [('fast-play','Accelerated'),('instant-end','Instant'),('still-play','Reduced motion'),('landscape-play','667 × 375')])
book.set_toc(index)
book.subset_fonts()
book.save(catalog, garbage=4, deflate=True)
with pdf.open(catalog) as check:
    assert check.get_toc() == index
    for p in check:
        assert len(p.get_images()) >= 2 and p.get_pixmap().width == 960
        assert '�' not in p.get_text() and 'Ã' not in p.get_text()
movies = sorted(root.glob('*.webm'))
assert len(movies) == 16
for f in movies:
    subprocess.run(['ffmpeg','-v','error','-xerror','-threads','1','-i',str(f),'-f','null','-'], check=True)
files = [root/'Review.md',catalog,*sorted(root.glob('*.png')),*movies]
assert not any(c in report.read_text(encoding='utf-8') for c in ['�','Ã','â€'])
for f in files:
    if f.suffix in ['.webm','.png'] and not f.name.startswith('comparison'):
        assert f.stat().st_mtime > max(Path('src', path).stat().st_mtime for path in (
            'components/CurrencyTransfers.tsx', 'game/handPlayback.ts', 'styles.css', 'App.tsx',
            'components/FirstItem.tsx', 'dev/BattlePreview.tsx','components/TreasuryPot.tsx')), f
manifest = root/'SHA256SUMS.txt'
manifest.write_text(''.join(hashlib.sha256(f.read_bytes()).hexdigest()+'  '+f.name+'\n' for f in files))
with ZipFile(root/'Review.zip','w',ZIP_DEFLATED) as z:
    for f in files+[manifest]:
        z.write(f, f.name)
with ZipFile(root/'Review.zip') as z:
    assert len(z.namelist()) == len(files)+1 and z.testzip() is None
    print('Verified', len(index), 'pages and bookmarks,', len(movies), 'movies,', len(z.namelist()), 'files')
