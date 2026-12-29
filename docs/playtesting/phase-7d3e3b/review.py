"""Build and verify the standalone local review after the Playwright run."""
from pathlib import Path
import pymupdf as pdf
import subprocess,json,zipfile,textwrap
root=Path('artifacts/phase-7d3e3b')
docs=Path(__file__).parent
shots=root/'screenshots'
movies=sorted((root/'recordings').glob('*.webm'))
assert len(movies)==3
start=json.loads((root/('capture.json' if (root/'capture.json').exists() else 'server.json')).read_text())['start']
assert max(p.stat().st_mtime for p in Path('src').rglob('*') if p.is_file() and '.test.' not in p.name)<start
for p in movies:
    subprocess.run(['ffmpeg','-v','error','-threads','1','-xerror','-i',str(p),'-f','null','-'],check=True)
book=pdf.open()
toc=[]
def page(title,subtitle):
    p=book.new_page(width=920,height=700)
    toc.append([1,title,len(book)])
    p.draw_rect(p.rect,fill=(.035,.04,.07))
    p.insert_text((36,36),'ROLL CALL     /     FAVOR AND CONSEQUENCES                                     7D.3E.3B     /     %02d'%len(book),fontname='cour',fontsize=11,color=(.78,.7,.96))
    p.insert_text((36,78),title,fontname='hebo',fontsize=26,color=(.74,.87,.57))
    p.insert_text((36,104),subtitle,fontsize=12,color=(1,.85,.55))
    return p
gallery=[
('The missing shipment','320 px  /  Previously a delivery of zero Dice needed confirmation. Now Report loss finishes the same journal steps.','before-loss after-loss'),
('Space for the next Trial','320 px  /  The Royal Decree moves above the service row. The four destinations remain distinct.','before-camp after-camp'),
('Services in sequence','Trainer alone, Dealer, Inferno, then Smith. These are seeded Camp stops.','service-trainer service-dealer service-before service-full'),
('Header stress','120% root text on a 360 px phone, large balances at the Treasury, then a loaded Camp.','after-360 service-wealth developed'),
('Short landscape','667 by 375  /  The encounter shares the row where room permits.','after-667'),
('Desktop','1280 by 800  /  Same Royal Decree preview and service order.','after-1280'),
('The Caravan','Inspector  /  Familiarity and caution on the road.','caravan-friendly caravan-unfriendly'),
('The manifest','A complete shipment, a partial return and an unusual Collector specimen.','caravan-full caravan-partial collector-full'),
('The Cartel','Delivery, shortfall and a conscious decision to keep everything.','cartel-full cartel-partial cartel-refuse'),
('What happened to the goods?','Controlled evidence  /  Sale, confiscation and surrender. Surrender already cost trust.','cartel-sold cartel-seized cartel-surrendered'),
('A debt without goods','Prior trust -1. The departure line follows commitment. No original Die is needed to collect.','cartel-fail cartel-fail-debt cartel-fail-road'),
('Keeping the goods','The refusal is a separate choice, with its own commitment and interruption.','cartel-refuse cartel-refuse-debt cartel-refuse-road'),
('The Hunter','A successful hunt, no Pelts and an exceptional haul preview.','hunter-full hunter-fail hunter-neutral'),
('One promise','Prior 7D.3E.2 reference at left. The revised lesson keeps the promise in the voice and receipt.','before-lesson pilgrim-full'),
('The lesson','One promise, followed by its receipt. An unfinished lesson earns neither.','pilgrim-full promise pilgrim-fail'),
('The gift','Keeping the curse, losing it and a repeated rejection. No hostile encounter is active.','hexer-full hexer-fail hexer-repeat'),
('Scheduling probe','Only in the inspector  /  The pending line and future scheduling probe have no campaign effects.','hexer-unfriendly')]
files=set()
for title,sub,ids in gallery:
    p=page(title,sub)
    w=850/len(ids.split())
    for i,name in enumerate(ids.split()):
        path=shots/(name+'.png')
        assert name.startswith("before-") or path.stat().st_mtime>start
        files.add(path)
        x=35+i*w
        p.insert_image(pdf.Rect(x+5,124,x+w-5,650),filename=str(path))
        p.insert_text((x+15,674),name.upper(),fontname='cour',color=(.87,.84,1))
for f in ['README.md','results.md','dialogue.md']:
    lines=[]
    for line in (docs/f).read_text(encoding='utf8').splitlines():
        if line.startswith('|---'):continue
        if line.startswith('#') and len(lines)>24:lines.extend(['']*(34-len(lines)))
        line=line.replace('−','-').replace('–','-').replace('→','>').replace('’',"'").replace('**','')
        lines.extend(textwrap.wrap(line,width=117) or [''])
    for j in range(0,len(lines),34):
        p=page({'README.md':'Field notes','results.md':'Measured results','dialogue.md':'Dialogue'}[f]+'  /  '+str(1+j//34),'Development 29     /     Live rules 23')
        for i,line in enumerate(lines[j:j+34]):
            p.insert_text((36,142+i*15.6),line,fontname='cour',fontsize=11.25,color=(.73,.9,.57) if line.startswith('#') else (.93,.92,.98))
book.set_toc(toc)
path=root/'Favor.pdf'
book.save(path,deflate=True,garbage=4)
with pdf.open(path) as check:
    assert check.get_toc()==toc
    for p in check:
        assert p.get_pixmap().width==920 and p.get_text()
with zipfile.ZipFile(root/'Favor.zip','w',zipfile.ZIP_DEFLATED) as z:
    for f in [path,*sorted(files),*movies,root/'catalog.json',root/'study.json',root/'prior.json']:
        assert f.stat().st_mtime>start or f.suffix=='.json' or f.name.startswith('before-')
        z.write(f,f.relative_to(root))
    for f in docs.glob('*.*'):z.write(f,'report/'+f.name)
    for f in (Path('src/dev/favorStudy.test.ts'),Path('tests/phase7d3e3b.spec.ts')):z.write(f,'generators/'+f.name)
with zipfile.ZipFile(root/'Favor.zip') as z:
    assert z.testzip() is None
    print(len(toc),'rendered pages,',len(files),'captures,',len(z.namelist()),'entries')
