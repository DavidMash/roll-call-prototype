"""Build the offline design review from browser pixels, without redrawing any map."""
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED
import json
from PIL import Image, ImageDraw, ImageFont
from reportlab.pdfgen.canvas import Canvas

root = Path('artifacts/phase-6f2')
sheets = root/'sheets'
sheets.mkdir(exist_ok=True)
groups = json.loads((root/'index.json').read_text(encoding='utf-8'))
pdf = root/'Roll-Call-6F2.pdf'
book = Canvas(str(pdf))
book.setTitle('Roll Call   /   The living map')
files = [pdf, root/'index.json', root/'controls.png']
chapters = dict(zip('ABCDEFGHIJK', ['Before and after','Grouping','Light','Palette','Uniformity','Barriers','Fire','Landmark detail','Playtest','Arrival','Responsive']))
seen = set()

def sheet(key, title, caption, items):
    cols = len(items)
    pictures = []
    for item in items:
        path = root/(item['name']+'.png')
        files.append(path)
        if 'size' in item:
            files.append(root/'screens'/path.name)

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
    line(26,21,'ROLL CALL     /     06 F.2       +       THE LIVING MAP',16,'#73ded0',True)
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
    sheet(code,group['title'],group['caption'],group['shots'])
book.save()
from shutil import copyfile
for index,action,name in [(8,27,'treasury'),(9,85,'castle')]:
    copyfile(root/'film'/f'campaign-view-{index}-campaign-{action}'/'video.webm',root/'recordings'/(name+'.webm'))
for mode in ['route','fire','reduced','treasury','castle']:
    files.append(root/'recordings'/(mode+'.webm'))
with ZipFile(root/'Roll-Call-6F2.zip','w',ZIP_DEFLATED) as archive:
    for f in dict.fromkeys(files):
        archive.write(f,f.relative_to(root))
with ZipFile(root/'Roll-Call-6F2.zip') as archive:
    assert archive.testzip() is None
    print(len(seen), 'sections',len(archive.namelist()),'entries')
