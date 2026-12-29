"""Package only captures from the current monitored inspector."""
import json
import subprocess
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED

import pymupdf as pdf

root = Path('artifacts/phase-7d4a')
docs = Path(__file__).parent
load = lambda name: json.loads((root / name).read_text(encoding='utf-8-sig'))
start = load('server.json')['start']
assert all(p.stat().st_mtime < start for p in Path('src').rglob('*')
           if p.is_file() and '.test.' not in p.name)
shots, movies = load('shots.json'), load('movies.json')
assert len(movies) == 14 and len(shots) >= 100
files = [root / name for name in ('shots.json', 'movies.json', 'performance.json', 'timing.json','stalls.json')]
sheets = root / 'sheets'
sheets.mkdir(exist_ok=True)
report = (docs / 'README.md').read_text(encoding='utf-8-sig')
for collection, folder, suffix in [(movies,'recordings','webm'),(shots,'screenshots','png')]:
    report += '\n## ' + folder.title() + '\n\n'
    for name, url in collection.items():
        path = root / folder / (name + '.' + suffix)
        assert path.stat().st_mtime >= start and path.stat().st_size > 1000
        files.append(path)
        report += f'- [{name}]({path.relative_to(root).as_posix()}) · [Inspector]({url})\n'
        if suffix == 'webm':
            subprocess.run(['ffmpeg','-v','error','-threads','1','-xerror','-i',str(path),'-f','null','-'],check=True)
            duration = float(subprocess.check_output(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',str(path)]))
            assert duration >= 2
            print(name, duration)
        else:
            assert pdf.Pixmap(str(path)).width >= 320
assert '\ufffd' not in report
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
    line(35,34,'ROLL CALL   /   KINGDOM CONQUEST                                  VISUAL REVIEW     7D.4A     %02d'%n,16,(.54,.84,.78))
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
panel('The route remains in view','Recommended composition   /   Select any capture in this catalog to open its exact frame locally.',['C'],['C   ·   MAP-FORWARD'],[
    'A moment to look back','', 'Keep the whole journey visible between the title',
    'and the accomplishments on tall phones. Split the',
    'map and text on wide displays.','',
    'C layout     /   localized darkness at 60%',
    'B pennant    /   brief Kingdom glow',
    'Standard     /   4.20 s after the King departs','',
    'All numbers and awards are illustrative.'])
panel('One geography, three hierarchies','Clockwork   /   Chapter 8   /   Same route, fire history and highlights throughout.',['A','B','C'],['A   Minimal','B   Cinematic','C   Map-forward'])
panel('Quiet roads and burning Kingdoms','The same ivory flag marks the destination. The state of the landscape carries the contrast.',
      ['first-local60','middle-local60','infernal-local60'],['First conquest','Mixed use','Sustained severe use'])
for env in ['peace','infernal']:
    panel('Pennant studies  /  '+env,'2.63 s   /   The pole rises before the cloth opens. Compare the surrounding light in motion.',
          ['flag-'+env+k for k in 'ABC'],['A   Plain','B   Castle glow','C   Route light'])
for shade in ['local','uniform']:
    panel('Fire behind the text  /  '+shade,'B layout   /   The center needs separation. Preserve the outer route and the pennant.',
          ['infernal-'+shade+str(n) for n in [45,60,75]],['45%','60%','75%'])
for ns in [[0,1,2],[3,5,16]]:
    panel('Chapter awards  /  '+' · '.join(map(str,ns)),'Names through three. Inspect icons for details. The final count opens the full list.',
          ['awards'+str(n) for n in ns],[str(n)+' earned' for n in ns])
for ids in [['clockwork','militant','hypnotized','feudal'],['draconian','vassalized','corrupted']]:
    panel('Kingdom colors  /  '+ids[0].title()+' onward','Canonical names and colors with controlled geography. No additional emblems.',ids)
for ns in [[440,1550,1990],[2530,3100,4240],[4600,4920,5350]]:
    panel('Guardian ignition  /  %.2f s'%(ns[0]/1000),'Only the final encounter supplies fire in this sequence. Times include the reaction.',
          ['t'+str(n) for n in ns],['%.2f s'%(n/1000) for n in ns])
panel('Stationary alternative','Reduced motion keeps changes in brightness and removes ambient motion.',['still2350','still3100','still5350'],['2.35 s','3.10 s','5.35 s'])
panel('R5  /  projected geography','Recorded utilization applied to the current map. Accomplishments are illustrative.',['r5c5','r5c16'],['Chapter 5','Chapter 16'])
panel('Typography under pressure','Exact values remain available through inspection.',['long','extreme','debut'],['Long name','Exact score stress','First badge'])
for i,title in [(0,'320 × 568'),(6,'667 × 375'),(9,'768 × 1024'),(11,'1920 × 1080')]:
    panel('Responsive study  /  '+title,'The longest Kingdom name with three awards. Compare the location of the flag and action.',
          ['screen'+str(i)+v for v in 'BC'],['B   Cinematic','C   Map-forward'])
panel('Timing for repeated visits','Measured from the same animation clock. Use the corresponding recordings for cadence.',['B'],['B   Cinematic'],[
    'Standard gives the flag room','', 'Quick          3.19 s after the reaction',
    'Standard       4.20 s after the reaction','Atmospheric    5.42 s after the reaction','',
    'The one-second hold lets the eye follow the route',
    'before the title appears. Quick shortens that read.',
    'Keep Skip separate from explicit confirmation.'])
book.set_toc(toc)
book.save(root/'Conquest.pdf',deflate=True,garbage=4)
with pdf.open(root/'Conquest.pdf') as check:
    assert check.get_toc()==toc
    for i,page in enumerate(check):
        pix=page.get_pixmap(matrix=pdf.Matrix(1.25,1.25))
        assert page.get_text() and pix.width==1350 and page.get_links()
        assert all(w[2] < page.rect.width for w in page.get_text('words'))
        if i in (1,3,4,5,6,17,18,19,20):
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
