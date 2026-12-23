"""Build the offline design review from browser pixels, without redrawing any map."""
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED
import json
from PIL import Image, ImageDraw, ImageFont
from reportlab.pdfgen.canvas import Canvas

root = Path('artifacts/phase-6f1')
sheets = root/'sheets'
sheets.mkdir(exist_ok=True)
groups = json.loads((root/'index.json').read_text(encoding='utf-8'))
pdf = root/'Roll-Call-6F1.pdf'
book = Canvas(str(pdf))
book.setTitle('Roll Call   /   Map light and landscape studies')
files = [pdf, root/'index.json', root/'controls.png']
chapters = dict(zip('ABCDEFG', ['Recovered light','Seven Kingdoms','First playtest','Palette pairs','Outskirts','Local fire','Viewport checks']))
seen = set()

def sheet(key, title, caption, items, full=False):
    cols = len(items)
    pictures = []
    for item in items:
        path = root/(item['name']+'.png')
        files.append(path)
        if 'size' in item:
            files.append(root/'screens'/path.name)
            if full:
                path = root/'screens'/path.name
        pictures.append(Image.open(path).convert('RGB'))
    cell = max(440 if cols<=3 else 410,max(pic.width for pic in pictures))
    width = max(1180,cell*cols+24*(cols+1))
    cell = (width-24*(cols+1))//cols
    height = max(pic.height for pic in pictures)+236
    panel = Image.new('RGB',(width,height),'#10161e')
    pen = ImageDraw.Draw(panel)
    def line(x,y,text,pt,color='#edf5ff',bold=False,limit=width-54):
        while True:
            font=ImageFont.truetype('C:/Windows/Fonts/'+('segoeuib' if bold else 'segoeui')+'.ttf',pt)
            if font.getlength(text)<=limit: break
            pt-=1
        pen.text((x,y),text,font=font,fill=color,anchor='lt')
    line(26,21,'ROLL CALL     /     06 F.1       +       LANDSCAPE STUDIES',16,'#73ded0',True)
    line(26,52,title,31,bold=True)
    line(26,99,caption,19,'#bacadd')
    for i,(item,pic) in enumerate(zip(items,pictures)):
        x=24+i*(cell+24)
        line(x,143,item['label'],21,'#ffda86',True,cell)
        if 'bank' in item:
            line(x,174,f"{item['bank']}   ·   {item['edge']}   ·   {item['groups']} groups",16,limit=cell)
        panel.paste(pic,(x+(cell-pic.width)//2,208))
    source=sheets/(key+'.png')
    panel.save(source)
    files.append(source)
    book.setPageSize((width*.75,height*.75))
    book.bookmarkPage(key)
    if key[0] not in seen:
        book.addOutlineEntry(key[0]+'   '+chapters[key[0]],key)
        seen.add(key[0])
    book.addOutlineEntry(title,key,1)
    book.drawImage(str(source),0,0,width*.75,height*.75)
    book.showPage()

for group in groups:
    code=group['title'].split()[0]
    sheet(code,group['title'],group['caption'].replace('Atlas detail above the full viewport in the archive.', 'Atlas detail. Full viewport follows.'),group['shots'])
    if code.startswith('G'):
        sheet(code+'v',group['title']+'   /   Full screen','Clean inspector viewport. Campaign header and footer excluded.',group['shots'],True)
book.save()
for mode in ['route','fire','reduced']:
    files.append(root/'recordings'/(mode+'.webm'))
with ZipFile(root/'Roll-Call-6F1.zip','w',ZIP_DEFLATED) as archive:
    for f in dict.fromkeys(files):
        archive.write(f,f.relative_to(root))
with ZipFile(root/'Roll-Call-6F1.zip') as archive:
    assert archive.testzip() is None
    print(len(seen), 'sections',len(archive.namelist()),'entries')
