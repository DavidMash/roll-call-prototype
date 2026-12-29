"""Assemble the local screenshot review after the focused browser spec."""
import base64
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED

root = Path('artifacts/phase-7f21')
shots = root / 'screenshots'
source = max(p.stat().st_mtime for p in Path('src').rglob('*') if p.is_file() and '.test.' not in p.name)
html = """<!doctype html><html lang="en"><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Higher Interest • Roll Call 7F.2.1</title>
<style>
body{background:#0b1215;color:#eff6f6;font:17px/1.5 system-ui;max-width:1240px;margin:4% auto;padding:0 3%}
h2,a{color:#76e4c6}main{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,310px),1fr));gap:24px}
img{width:100%;max-width:430px;display:block;margin-top:14px}figure{margin:0}p{max-width:72ch}
</style><h1>Higher Interest • Revision 33</h1>
<p>Each step doubles the required savings. All three paths pay up to 10G. Tax Evasion doubles the payout and limit without changing the thresholds.</p>
<p>Each linked caption opens an isolated local checkpoint. Choose Continue Free Play. For a receipt, play Chance and inspect Interest. Only the last image uses an unmodified seeded run.</p>"""
files = []
for title, group in [
    ('40G held • compare the next step', [('base','Default · 4G · next at 80G'), ('one','I · 4G · next at 48G'), ('two','II · 5G · next at 64G')]),
    ('Reward choices and assisted meter', [('offer1','Higher Interest I'), ('offer2','Higher Interest II'), ('assisted','Die contribution at ×12')]),
    ('Reward counts', [('bridge','Choose one'), ('double','Choose two'), ('overflow','Claim all three')]),
    ('Seeded campaign', [('seeded','clock-22 · first clear after reload')]),
]:
    html += f'<h2>{title}</h2><main>'
    for key, label in group:
        file = shots/(key+'.png')
        assert file.stat().st_mtime >= source, key
        files.append(file)
        img = base64.b64encode(file.read_bytes()).decode()
        route = 'bridge' if key == 'assisted' else key
        link = f'http://127.0.0.1:5174/camp-review?reset&amp;impact=econ-savings-{route}&amp;speed=standard'
        caption = label if key == 'seeded' else f'<a href="{link}">{label}</a>'
        html += f'<figure><figcaption>{caption}</figcaption><img alt="{label}" src="data:image/png;base64,{img}"></figure>'
    html += '</main>'
review = root/'Review.html'
review.write_text(html+'</html>', encoding='utf8')
archive = root/'Higher-Interest.zip'
with ZipFile(archive, 'w', ZIP_DEFLATED) as z:
    z.write(review,review.name)
    z.write(Path(__file__).with_name('README.md'),'README.md')
    for file in files:
        z.write(file,file.relative_to(root))
with ZipFile(archive) as z:
    assert z.testzip() is None and len(z.namelist()) == 12
    print('Verified 10 fresh screenshots, HTML and Markdown')
