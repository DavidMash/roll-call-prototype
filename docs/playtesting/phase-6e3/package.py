"""Assemble local evidence from unmodified browser captures. Run from project root."""
import json
import re
from pathlib import Path
from shutil import copyfile
from zipfile import ZipFile
from PIL import Image, ImageFont, ImageDraw
from reportlab.pdfgen.canvas import Canvas

base = Path('artifacts/phase-6e3')
for folder in ['sheets', 'recordings']:
    (base / folder).mkdir(exist_ok=True)
groups = 'seen freshBoards freshScenes freshFilm'.split()
# Never substitute a stale gameplay capture for a missing post-restart frame.
last_edit = max(Path('src', f).stat().st_mtime for f in ('styles.css', 'RiveDice.tsx'))
with (base/'server-private.jsonl').open() as samples:
    identities = {(pid, created) for _, pid, created, _ in map(json.loads, samples)}
(_, server_start), = identities
assert server_start > last_edit, 'Restart the watch-free review server after editing the application.'
historical = {'diag/*/start', 'retry/*/camp', 'boards/*/roster844'}


def resolve(key):
    if '/' not in key:
        return next((p for g in groups for p in sorted((base/g).rglob(key+'.png')) if p.stem == key), None)
    root = base.parent if key.startswith('../') else base
    return next(root.glob(key.removeprefix('../')+'.png'), None)


pages = []
for row in Path(__file__).with_name('sheets.txt').read_text('utf-8-sig').splitlines():
    if not row.strip():
        continue
    code, title, *frames = row.split('|')
    sources = []
    for frame in frames:
        key, caption = frame.split(' ', 1)
        path = resolve(key)
        if path and key not in historical and not key.startswith('../'):
            assert path.stat().st_mtime > server_start, path
        print(code, key, path)
        sources.append((path, caption))
    pages.append((code, title, sources))
assert all(path for _, _, sources in pages for path, _ in sources)


def label(x, y, text, width, size, color='#edf4fa'):
    while True:
        font = ImageFont.truetype('C:/Windows/Fonts/segoeui.ttf', size)
        if font.getlength(text) <= width:
            break
        size -= 1
        assert size >= 13, text
    draw.text((x, y), text, font=font, fill=color, anchor='lt')


pdf = base/'Roll-Call-6E3.pdf'
images = base/'Roll-Call-6E3.zip'
book = Canvas(str(pdf))
book.setTitle('Roll Call  /  Visual review 6E.3')
included = set()
with ZipFile(images, 'w') as archive:
    for code, title, sources in pages:
        stack = code == 'J4'
        frames = [Image.open(path) for path, _ in sources]
        w = (max if stack else sum)(f.width+18 for f in frames)+18
        h = (sum if stack else max)(f.height+77 for f in frames)+64
        sheet = Image.new('RGB', (w,h), '#10141b')
        draw = ImageDraw.Draw(sheet)
        label(18, 18, code+'   /   '+title, w-36, 26, '#79efe0')
        x, y = 18, 64
        for i, (f, (path, caption)) in enumerate(zip(frames, sources)):
            label(x, y, caption, f.width, 20)
            label(x, y+28, f'{f.width} × {f.height}', f.width, 15, '#aabbd0')
            sheet.paste(f,(x, y+59))
            if path not in included:
                archive.write(path, f'captures/{code}-{i+1}-{path.name}')
                included.add(path)
            if stack:
                y += f.height+77
            else:
                x += f.width+18
            f.close()
        output = base/'sheets'/(code+'.png')
        sheet.save(output)
        archive.write(output, 'sheets/'+output.name)
        book.setPageSize((w*.75,h*.75))
        book.bookmarkPage(code)
        book.addOutlineEntry(code+'  '+title, code)
        book.drawImage(str(output),0,0,w*.75,h*.75)
        book.showPage()
book.save()
for name, pattern in [('01-opening','freshFilm/capture-opening'), ('02-treasury','freshFilm/*Archive*'),
                      ('03-allied','freshFilm/capture-arrival'), ('04-delivery','freshFilm/*Magnus*'),
                      ('05-investment','freshFilm/*Box-Set*'), ('06-exhaustion','freshFilm/capture-movie-Horatio')]:
    source, = base.glob(pattern+'/video.webm')
    assert source.stat().st_mtime > server_start, source
    copyfile(source, base/'recordings'/(name+'.webm'))
assert len(re.findall(rb'/Type\s*/Page\b', pdf.read_bytes())) == len(pages)
with ZipFile(images) as check:
    assert check.testzip() is None and len(check.namelist()) == len(included)+len(pages)
print(len(pages), 'sheets', len(included), 'captures', pdf.stat().st_size, images.stat().st_size)
