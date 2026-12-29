"""Build the offline catalog from reviewed inspector frames. Run from the checkout."""
import json
import subprocess
from pathlib import Path
from zipfile import ZIP_DEFLATED, ZipFile

import pymupdf as pdf

root = Path('artifacts/phase-7d4c1')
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
shots, movies = load('shots.json') | load('extra.json'), load('movies.json')
assert len(shots) >= 150 and len(movies) >= 20
files = [root/n for n in ['shots.json', 'extra.json', 'movies.json', 'metrics.json']]
for key in shots:
    p = shot(key)
    assert p.stat().st_mtime >= start and pdf.Pixmap(str(p)).width >= 320
    files.append(p)
for key in movies:
    p = root/'recordings'/(key+'.webm')
    assert p.stat().st_mtime >= start
    subprocess.run(['ffmpeg','-v','error','-xerror','-threads','1','-i',str(p),'-f','null','-'],check=True)
    files.append(p)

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
    text(p,38,36,'ROLL CALL    /    INFERNO                                     VISUAL DEVELOPMENT     7D.4C.1',14,'ff9046','cour')
    text(p,1310,36,'%02d'%len(book),15,'ff9046','cour')
    text(p,38,86,title,36)
    text(p,39,119,note,17,'c6d2de','helv')
    p.draw_line((38,139),(1360,139),color=ink('39424e'))
    text(p,38,978,'LOCAL STUDIES     /     Select artwork to inspect the same frame on port 5174.     /     Original renders and motion studies accompany this catalog.',13,'94a8b7','helv')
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


grid('A living title, a familiar fire',
     'Recommended     /     B lettering     +     Standard opening at 3.50 s     +     C transformation from the hottest particles outward.',
     ['homeB0','open2090','camp2','win5'],['Home   /   Orange','New game   /   Orange','Camp   /   Blue','Conquest   /   Purple'],4)
p=page('One identity across the journey','Same locations, intensity and camera within each row. Crops retain the original proportions. Read left to right, then return to Orange.')
for i,c in enumerate(colors):
    x=142+204*i
    text(p,x,171,c,16,tints[i])
    for j,(k,name,box) in enumerate([('homeB','HOME',(.20,.365)),('camp','CAMP',(.39,.78)),('burn','KINGDOM',(.264,.736)),('win','CONQUEST',(.264,.736))]):
        y=181+193*j
        if not i:
            text(p,30,y+97,name,13,'bdceda','cour')
        image(p,k+str(i),(x,y,x+194,y+185),box)

grid('The original and three alternatives','A stays closest to the existing mark. B releases small sparks between the letters. C draws a brighter horizontal edge.',
     ['reference','homeA0','homeB0','homeC0'],['Existing','A   /   Refined','B   /   Living','C   /   Ignition'],4)
for prefix,title,note in [
 ('homeB','Home screen','Only the lower word carries the color. The cards keep their familiar service colors.'),
 ('titleB','Title scale','Color studies only. A real opening preview always starts in Orange.'),
 ('camp','The clearing','Watch the four pairs of eyes, the paper edge, the straps and the dark side of the fire.'),
 ('severe','Severe fire','Same four watchers and geography. The familiar severe Orange has a red base and gold sparks.'),
 ('peace','Before departure','The occupied hearth is at lower left. The roads, crown and Treasury keep their own colors.'),
 ('burn','Burning Kingdom','Model B on the same route. Compare color spread across overlapping pools of light.'),
 ('castle','The castle alone','No earlier sites are burning. Follow the ivory pennant against the outer edge of the glow.'),
 ('win','Conquest','Badge art and Gold retain their own color. The luminous source remains behind the results.'),
 ('inferno','The gaze','A compositional study. The existing gaze stays fixed while the Camp fire changes.')]:
    grid(title,note,[prefix+str(i) for i in range(6)],colors,6,crop=(.22,.78) if prefix in ['peace','burn','castle'] else None)
grid('A new game','Standard timing in milliseconds. The route begins after the map emerges. There is no Chapter card.',
     ['open'+str(i) for i in [0,620,1100,1640,2090,3200,4050,4650,5200]],['0  Home','620  Embers','1100  Ivory','1640  Ignition','2090  Hold','3200  Fade','4050  Hearth','4650  First steps','5200  Round boundary'],3,3,(.25,.75))
grid('Damage progression','Blue held constant through five Model B histories. The castle override matches the final band. Notice the illuminated sites and the charcoal remains.',
     ['progress'+str(i) for i in range(5)],['Peaceful','Castle alone','Partial','Severe','Infernal'],5)
grid('Three opening rhythms','The three recordings pair each pace with a different mark. Compare the same pose here and use the inspector to vary either choice independently.',
     ['titleA0','titleB0','titleC0'],['Quick A    /    map at 2.50 s','Standard B    /    map at 3.50 s','Atmospheric C    /    map at 4.80 s'],3)
grid('Color and intensity','Same camera at four levels of utilization. The hue never determines the heat.',
     ['camp0','orange1','orange2','severe0','camp2','blue1','blue2','severe2'],['Ordinary','Low','Moderate','Severe']*2,4,2,(.36,.79))
grid('Changing the fire','Red to Blue at 935 ms. B contracts sharply. C brings the new core through while the surround still carries the earlier color.',
     ['camp1','shiftA1','shiftB1','shiftC1','camp2'],['Red','A  Blend','B  Collapse','C  Core first','Blue'],5,1,(.35,.79))
grid('Inside out','The complete cycle at the same instant in method C. See the individual recordings for the full two-second change.',
     ['shiftC'+str(i) for i in range(6)],[c+' to '+colors[(i+1)%6] for i,c in enumerate(colors)],6)
grid('Contrast checks','The bright center of White needs its silver perimeter. Keep the dark pennant outline and the original Hexer eyes.',
     ['white','purple','blue','green','red'],['White / ivory','Purple / Vassalized','Blue / Draconian','Green / Hexer','Red / Militant'],5)
grid('At phone scale','320 x 568. The title and map share a center line. Continue stays below the conquest summary.',
     [v+'Size0' for v in ['home','opening','camp','conquest']],['Landing','Opening','Camp','Results'],4)
for n,title in [(6,'Short landscape'),(9,'Tablet'),(11,'Desktop')]:
    grid(title,'Full viewport. Check the Home controls, title spacing, silhouettes and achievement area.',
         [v+'Size'+str(n) for v in ['home','opening','camp','conquest']],['Landing','Opening','Camp','Results'],2,2)
grid('Less motion','The transformation can blend at constant size. The fixed Camp composition keeps the watchers readable.',
     ['camp4','reduced','camp5'],['White','Reduced   /   935 ms','Purple'],3)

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
    ''.join(f'- [{k}](recordings/{k}.webm) · [play]({v["query"]})\n' for k,v in movies.items()),encoding='utf-8')
files += [catalog,review]
with ZipFile(root/'Identity.zip','w',ZIP_DEFLATED,compresslevel=2) as z:
    for f in files:
        z.write(f,f.relative_to(root))
with ZipFile(root/'Identity.zip') as z:
    assert z.testzip() is None and len(z.namelist())==len(files)
print(len(toc),'bookmarks',len(shots),'frames',len(movies),'movies',len(files),'files')
