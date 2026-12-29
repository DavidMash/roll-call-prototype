"""Run after the isolated Playwright captures. No artwork is synthesized here."""
from pathlib import Path
import json
import subprocess
import zipfile
import pymupdf as fitz

root = Path('artifacts/phase-7d3e2')
shots = root/'screenshots'
movies = sorted((root/'recordings').glob('*.webm'))
assert len(movies) == 11
start = json.loads((root/'server.json').read_text())['start']
for path in movies:
    subprocess.run(['ffmpeg','-v','error','-xerror','-threads','1','-i',str(path),'-f','null','-'],check=True)

pages = [
 ('The last stop before the castle','Seeded Free Play, castle-87. Chapter 3, Round 5. See seeded.webm for the complete delivery.', 'seeded-results seeded-approach seeded-decision'),
 ('A glance to the left','Before and after at 1,340 ms. Look at the cyan and gold pupils and the slight turn of the pairs.', 'original-390 current-390'),
 ('Room for the Caravan','667 x 375. The highest sparks bend below the approach. The main flame is unchanged.', 'original-667 current-667'),
 ('Across the fire','844 x 390 and 932 x 430. Severe fire with the same approved approach.', 'current-844 current-932'),
]
for key,who,note in [
 ('caravan','The Caravan','Hand over the physical shipment. The contract sets the ceiling.'),
 ('cartel','The Cartel','Choose which Contraband to deliver. Check the payment before confirming.'),
 ('hunter','The Hunter','The held Pelts leave storage. Empty slots stay visible after delivery.'),
 ('collector','The Collector','The whole Forged Die goes. Only the requested components count.'),
 ('pilgrim','The Wanderer','One Item and assistance before the battle. No Gold transfer.'),
 ('hexer','The Hexer','The original curse stays with the player. Removal is a separate Camp decision.')]:
    pages.append((who,'Controlled Chapter 5. '+note, ' '.join(key+'-'+step for step in ['approach','review','receipt'])))
pages.extend([
 ('Payment in flight','The accepted receipt funds the wallet. The reward screen follows the last coin.', 'caravan-payment cartel-payment hunter-payment'),
 ('Partial delivery','Reduced payment without an Item. Compare one Pelt and a partial shipment.', 'hunter-partial-review caravan-partial-review caravan-partial-payment'),
 ('Unfinished business','No Item for a declined handover, a missing shipment or an incomplete lesson.', 'cartel-refuse-review cartel-fail-review pilgrim-fail-review'),
 ('The missing gift','Short landscape. No automatic removal or new battle.', 'hexer-fail-decision hexer-fail-camp'),
 ('Restored handover','Reload at the warning, after payment and at the first Item transfer.', 'restored-warning restored-receipt first-item'),
 ('Storage and Camp','Replacement remains optional. The earned Item and final Camp services persist.', 'replacement caravan-camp seeded-camp'),
 ('The final road','The visitor leaves the journey available. Controlled stops after final Camp.', 'road-merchant road-police road-enforcer'),
 ('The promise','An earned ally at the end of the lesson. See pilgrim.webm through arrival at the castle.', 'pilgrim-camp guardian'),
 ('Compact controls','125% root type on narrow and short screens. The decision pane can scroll independently of the wallet.', 'controls-320 controls-667'),
])
pdf=fitz.open()
toc=[]
for i,(title,note,group) in enumerate(pages,1):
    page=pdf.new_page(width=1024,height=860)
    page.draw_rect(page.rect,fill=(.023,.029,.039))
    def label(x,y,text,size=13,gold=False):
        page.insert_text((x,y),text,fontsize=size,fontname='hebo' if gold else 'helv',
                         color=(1,.72,.41) if gold else (.9,.92,.93))
    label(36,35,'ROLL CALL     /     CAMP VISITORS                                      QUEST SETTLEMENT    /    7D.3E.2',12,True)
    label(920,35,f'{i:02} / {len(pages)}')
    label(36,78,title,28)
    label(36,106,note,14)
    toc.append([1,title,i])
    names=group.split()
    span=966/len(names)
    for j,key in enumerate(names):
        x=29+j*span
        page.insert_image(fitz.Rect(x+8,136,x+span-8,798),filename=str(shots/(key+'.png')))
        label(x+16,828,key.replace('step-','T + ').replace('pilgrim','wanderer').upper()+(' ms' if key.startswith('step-') else ''),12,True)
pdf.set_toc(toc)
out=root/'Camp-settlement.pdf'
pdf.save(out,deflate=True,garbage=4)
pdf.close()
with fitz.open(out) as doc:
    assert doc.get_toc()==toc and len(doc)==len(toc)
    for page in doc:
        assert page.get_images() and page.get_pixmap().width==1024
images=sorted(p for p in shots.glob('*.png') if not p.stem.endswith('-error'))
assert all(p.stat().st_mtime>=start for p in movies+images)
archive=root/'Camp-settlement.zip'
with zipfile.ZipFile(archive,'w',zipfile.ZIP_DEFLATED) as z:
    for f in [out,*images,*movies]:
        z.write(f,f.relative_to(root))
    z.write(Path(__file__).with_name('README.md'),'README.md')
with zipfile.ZipFile(archive) as z:
    assert z.testzip() is None
    print(len(toc),'pages',len(images),'stills',len(movies),'videos',len(z.namelist()),'entries',archive.stat().st_size)
