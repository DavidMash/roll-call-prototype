"""Build the offline catalog from integrated campaign captures. Run from the checkout."""
import json
import subprocess
from pathlib import Path
from zipfile import ZIP_DEFLATED, ZipFile

import pymupdf as pdf

root = Path('artifacts/phase-7d4c2')
sheets = root/'sheets'
sheets.mkdir(exist_ok=True)
docs = Path(__file__).parent


def load(name):
    return json.loads((root/name).read_text(encoding='utf-8-sig'))


def shot(name):
    return root/'screenshots'/(name+'.png')


start = load('server.json')['start']
assert all(p.stat().st_mtime < start for p in Path('src').rglob('*')
           if p.is_file() and '.test.' not in p.name)
shots, movies = load('shots.json'), load('movies.json')
assert len(shots) >= 75 and len(movies) >= 24
files = [root/n for n in ['shots.json', 'movies.json', 'metrics.json']]
for key in shots:
    p = shot(key)
    assert p.stat().st_mtime >= start and pdf.Pixmap(str(p)).width >= 320
    files.append(p)
durations = {}
for key in movies:
    p = root/'recordings'/(key+'.webm')
    assert p.stat().st_mtime >= start
    duration = float(subprocess.check_output(['ffprobe','-v','error','-show_entries','format=duration',
                                               '-of','default=nw=1:nk=1',str(p)]))
    assert duration > 2, key
    durations[key] = duration
    subprocess.run(['ffmpeg','-v','error','-xerror','-threads','1','-i',str(p),'-f','null','-'],check=True)
    files.append(p)

(root/'durations.json').write_text(json.dumps(durations,indent=2),encoding='utf8')
files.append(root/'durations.json')
colors = 'Orange Red Blue Green White Purple'.split()
tints = ['ff7b39','ff4b63','50b9ff','59f297','e6f2ff','bd94ff']
book = pdf.open()
toc = []


def ink(code):
    return tuple(c/255 for c in bytes.fromhex(code))


def text(p,x,y,s,pt=14,color='f7f2e9',face='hebo'):
    assert x+pdf.get_text_length(s,fontname=face,fontsize=pt) < 1398, s
    p.insert_text((x,y),s,fontsize=pt,color=ink(color),fontname=face)


def page(title, note):
    p=book.new_page(width=1400,height=1000)
    p.draw_rect(p.rect,fill=ink('090c10'),color=None)
    toc.append([1,title,len(book)])
    text(p,38,36,'ROLL CALL    /    INFERNO                                     CAMPAIGN PRESENTATION     7D.4C.2',14,'ff9046','cour')
    text(p,1310,36,'%02d'%len(book),15,'ff9046','cour')
    text(p,38,86,title,36)
    text(p,39,119,note,17,'c6d2de','helv')
    p.draw_line((38,139),(1360,139),color=ink('39424e'))
    text(p,38,978,'LOCAL STUDIES     /     Select artwork to open its starting checkpoint on port 5174.     /     Full captures and uninterrupted recordings accompany this catalog.',13,'94a8b7','helv')
    return p


def image(p,key,box,crop=None):
    rect=pdf.Rect(box)
    if crop:
        src=pdf.open(shot(key))
        source=pdf.open('pdf',src.convert_to_pdf())
        bounds=source[0].rect
        region=pdf.Rect(0,bounds.height*crop[0],bounds.width,bounds.height*crop[1])
        p.show_pdf_page(rect,source,0,clip=region)
    else:
        p.insert_image(rect,filename=str(shot(key)))
    if key in archive: return
    p.insert_link({'kind':pdf.LINK_URI,'from':rect,'uri':shots[key]})


def grid(title,note,keys,labels,cols,rows=1,crop=None):
    p=page(title,note)
    for i,(key,caption) in enumerate(zip(keys,labels,strict=True)):
        w=1328/cols
        h=796/rows
        x=36+i%cols*w
        y=152+i//cols*h
        text(p,x+6,y+21,caption,15,tints[colors.index(caption)] if caption in colors else 'f9b67b')
        image(p,key,(x+5,y+36,x+w-5,y+h-5),crop)

# Retain the date and original name of each explicitly historical plate.
from shutil import copy2

archive = {'old-home':'7d4c1/screenshots/reference', 'old-opening':'7d3b/screenshots/fresh',
           'old-round':'7d3b/screenshots/fresh-dice', 'old-win':'7d4b/screenshots/first',
           'old-second':'7d3b/screenshots/conquest', 'old-third':'7d3b/screenshots/third'}
for k,source in archive.items():
    copy2(Path('artifacts')/('phase-'+source+'.png'),shot(k))
    files.append(shot(k))

grid('A fire that follows the campaign','ROLL CALL     /     Open with Orange. Earn a new color through a Deal. Carry that color back home.',
     ['opening-title','blend0','camp1','home1'],['01    Ignition','02    Transformation','03    Camp','04    Home'],4)
p=page('Six colors across five surfaces','Controlled starting levels     /     Independent locations by row. The palette repeats after Purple. Power continues to increase.')
for i,c in enumerate(colors):
    x=142+204*i
    text(p,x,169,c,16,tints[i])
    for j,(k,name,box) in enumerate([('home','HOME',(.22,.45)),('camp','CAMP',(.45,.77)),('meter','METER',(.43,.77)),('map','KINGDOM',(.33,.72)),('win','CONQUEST',(.27,.64))]):
        y=180+154*j
        if not i: text(p,30,y+78,name,13,'bdceda','cour')
        image(p,k+str(i),(x,y,x+195,y+149),box)
for i,(a,b,title,label) in enumerate([
    ('old-home','home0','01    Returning home','The lettering carries the last resolved Free Play identity. Scores and run details vary between examples.'),
    ('old-opening','opening-title','02    The first ignition','A single living mark replaces the previous title composition.'),
    ('old-round','opening-round','03    A simpler first Round','The Round number stays. The Chapter count waits until the second Kingdom.'),
    ('old-win','first-conquest','04    First conquest','The pennant and the Kingdom carry the moment. The redundant completion line is gone.'),
    ('old-second','first-chapter','05    The reveal','Warm ivory, then the canonical Kingdom color. No flavor text.'),
    ('old-third','third-chapter','06    Beyond the first gift','The same rhythm introduces later Kingdoms.')]):
    grid(title,label,[a,b],['Archive    /    '+archive[a].split('/')[0].upper(),'Integrated    /    7D.4C.2'],2)
for k,title,desc in [
 ('home','Living lettering','The settled color belongs to the resumable Free Play slot.'),
 ('camp','Around the hearth','F2 framing, unchanged equipment and watcher placement. Controlled early clearing with four observers.'),
 ('meter','Perceived Flame power','The tier and interest calculation remain independent of color. Controlled identical evidence across all six screens.'),
 ('map','Travel through the Kingdom','Controlled late departure. Same road, same local evidence and different light.'),
 ('win','The ivory pennant','Instant settlement plates. Compare the Standard White and Purple films for full animation.')]:
    grid(title,desc,[k+str(i) for i in range(6)],colors,3,2)
for i,h in enumerate(colors):
    grid(h+' to '+colors[(i+1)%6],'Controlled Deal     /     A real accepted command drives the change. The already committed result survives reload.',
         [k+str(i) for k in ['meter','offer','blend','success']],['Meter','Offer','Midpoint','Settled'],4)
grid('The first two services','Seeded checkpoints     /     Watch the uninterrupted onboarding recording for the first Round and Training.',
     ['receipt','trainer-ready','dealer-arrival','dealer-ready'],['Results','The Trainer','The sack','The Dealer'],4)
grid('From victory to Flame investment','clock-22     /     The first recording ends at the introduction. The investment recording resumes from a later checkpoint.',
     ['first-conquest','first-chapter','first-camp','invested'],['Continue','Chapter 2','The Inferno','Investment'],4)
grid('The castle in firelight','The pennant stays ivory against both the hottest White light and the darker Purple edges.',
     ['white-burn','white-conquest','purple-burn','purple-conquest'],['White','Settled','Purple','Settled'],4)
grid('Short landscape','High density, enlarged root type and reduced motion. Inspection frames from 667 x 375 CSS pixels.',
     ['wide-third','wide-camp','wide-meter','wide-success'],['Chapter','Camp','Meter','Accepted'],2,2)
grid('Starting over','Replacing a Green run always opens in Orange. The controls remain outside the title.',
     ['home3','new-run-title','new-run-round'],['Before','Opening','First Round'],3)

grid('Opening to the first lesson','One continuous browser recording begins on the landing screen. Choose onboarding.webm for the complete interaction.',
     ['first-road','trained'],['First travel','First Training'],2)
grid('Additional seeded checkpoints','Earlier campaign registrations     /     Separate accepted-command checkpoints. These are not one continuous run.',
     ['route-dealer','route-smith','route-onroad','route-merchant','route-reward'],['Purchased','Forge','Assignment','Merchant','Reward'],5)
book.set_toc(toc)
catalog=root/'Identity.pdf'
book.save(catalog,garbage=4,deflate=True)
with pdf.open(catalog) as check:
    assert check.get_toc()==toc
    for i,p in enumerate(check):
        pix=p.get_pixmap(matrix=pdf.Matrix(1.3,1.3))
        assert len(p.get_links()) and toc[i][1] in p.get_text()
        output=sheets/f'{i+1:02}.png'
        pix.save(str(output))
        files.append(output)
review=root/'Review.md'
summary=(docs/'README.md').read_text(encoding='utf-8-sig')
assert all(x not in summary for x in ['\ufffd','Ã¢','â€','â€™'])
review.write_text(summary+'\n\n## Capture index\n\n'+
    ''.join(f'- [{k}](screenshots/{k}.png) · [frame]({v})\n' for k,v in shots.items())+
    ''.join(f'- [{k}](recordings/{k}.webm) · [play](http://127.0.0.1:5174{v})\n' for k,v in movies.items()),encoding='utf-8')
files += [catalog,review]
with ZipFile(root/'Identity.zip','w',ZIP_DEFLATED,compresslevel=2) as z:
    for f in files:
        z.write(f,f.relative_to(root))
with ZipFile(root/'Identity.zip') as z:
    assert z.testzip() is None and len(z.namelist())==len(files)
print(len(toc),'bookmarks',len(shots),'frames',len(movies),'movies',len(files),'files')
