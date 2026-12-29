"""Build and verify the standalone local review after the Playwright run."""
from pathlib import Path
import pymupdf as pdf
import subprocess,json,zipfile,textwrap
root=Path('artifacts/phase-7d3e3a')
docs=Path(__file__).parent
shots=root/'screenshots'
movies=sorted((root/'recordings').glob('*.webm'))
assert len(movies)==4
start=json.loads((root/'server.json').read_text())['start']
assert max(p.stat().st_mtime for p in [*Path('src/dev/hexLab').glob('*'),Path('src/main.tsx')] if '.test.' not in p.name)<start
for p in movies:
    subprocess.run(['ffmpeg','-v','error','-threads','1','-xerror','-i',str(p),'-f','null','-'],check=True)
book=pdf.open()
toc=[]
def page(title,subtitle):
    p=book.new_page(width=920,height=700)
    toc.append([1,title,len(book)])
    p.draw_rect(p.rect,fill=(.035,.04,.07))
    p.insert_text((36,36),'ROLL CALL     /     EXPERIMENTAL EQUIPMENT                                     7D.3E.3A     /     %02d'%len(book),fontname='cour',fontsize=11,color=(.78,.7,.96))
    p.insert_text((36,78),title,fontname='hebo',fontsize=26,color=(.74,.87,.57))
    p.insert_text((36,104),subtitle,fontsize=12,color=(1,.85,.55))
    return p
gallery=[
('The Hexer','A visitor turns hostile. Model G3 borrows from the player and refunds only on victory.','reveal debit victory'),
('The hybrid','Model E uses these three Dice in order, then two Basic I. Select D1 on each standalone card.','echo glass ridge'),
('Rank control','Compare a single outcome, an automatic opening and a second compatible target.','crown spring magnet'),
('Funding','One wallet, separate activation limits. Watch the reserve run out.','kiln recycle shell'),
('Commitment','A matching claim, a solo repeat, an impact and an extra count.','wild solo siege twins')]
files=[]
for title,sub,ids in gallery:
    p=page(title,sub)
    w=850/len(ids.split())
    for i,name in enumerate(ids.split()):
        path=shots/(name+'.png')
        assert path.stat().st_mtime>start
        files.append(path)
        x=35+i*w
        p.insert_image(pdf.Rect(x+5,124,x+w-5,650),filename=str(path))
        p.insert_text((x+15,674),name.upper(),fontname='cour',color=(.87,.84,1))
for f in ['README.md','results.md']:
    lines=[]
    for line in (docs/f).read_text(encoding='utf8').splitlines():
        if line.startswith('|---'):continue
        if line.startswith('#') and len(lines)>24:lines.extend(['']*(34-len(lines)))
        line=line.replace('−','-').replace('–','-').replace('→','>').replace('’',"'").replace('**','')
        lines.extend(textwrap.wrap(line,width=117) or [''])
    for j in range(0,len(lines),34):
        p=page(('Field notes' if f=='README.md' else 'Measured results')+'  /  '+str(1+j//34),'Development fixtures only     /     No campaign changes')
        for i,line in enumerate(lines[j:j+34]):
            p.insert_text((36,142+i*15.6),line,fontname='cour',fontsize=11.25,color=(.73,.9,.57) if line.startswith('#') else (.93,.92,.98))
book.set_toc(toc)
path=root/'Hexer.pdf'
book.save(path,deflate=True,garbage=4)
with pdf.open(path) as check:
    assert check.get_toc()==toc
    for p in check:
        assert p.get_pixmap().width==920 and p.get_text()
with zipfile.ZipFile(root/'Hexer.zip','w',zipfile.ZIP_DEFLATED) as z:
    for f in [path,*files,*movies,root/'matrix.json',root/'study.json',root/'favor.json']:
        assert f.stat().st_mtime>start or f.suffix=='.json'
        z.write(f,f.relative_to(root))
    for f in docs.glob('*.*'):z.write(f,'report/'+f.name)
with zipfile.ZipFile(root/'Hexer.zip') as z:
    assert z.testzip() is None
    print(len(toc),'rendered pages,',len(files),'captures,',len(z.namelist()),'entries')
