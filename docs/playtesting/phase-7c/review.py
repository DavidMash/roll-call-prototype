"""Run from repository root after the paired browser captures. Requires PyMuPDF."""
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED
import fitz

root = Path('artifacts/phase-7c')
pdf = root / 'Roll-Call-7C.pdf'
book = fitz.open()
toc = []
ink, muted, mint = (0.94, .96, 1), (.72, .79, .85), (.28, .91, .78)
used = set()


def sheet(group, title, note, frames):
    stacked = len(frames) == 2 and frames[0][1].endswith(('x390', 'x375', 'x430'))
    w, h = (900, 1040) if stacked else (1040, 860)
    page = book.new_page(width=w, height=h)
    if not toc or toc[-1][1] != group:
        toc.append([1, group, len(book)])
    page.draw_rect(page.rect, fill=(.035, .06, .09), color=None)
    def line(x, y, value, size=13, color=ink, font='helv'):
        assert fitz.get_text_length(value,fontname=font,fontsize=size) < w-x-17, value
        page.insert_text((x,y),value,fontsize=size,fontname=font,color=color)
    line(28,29,'ROLL CALL    /    7C       +       '+group.upper(),12,mint,'hebo')
    line(28,66,title,26,ink,'hebo')
    line(28,91,note,13,muted)
    for i,(label,stem) in enumerate(frames):
        if '-' not in stem: stem += '-390x844'
        src = root / (stem+'.png')
        used.add(src)
        size = stem.split('-')[-1]
        image = fitz.Pixmap(str(src))
        assert str(image.width)+'x'+str(image.height)==size
        cell = w if stacked else w/len(frames)
        x, y = (0,120+449*i) if stacked else (cell*i,120)
        caption = label+'   /   '+size
        line(x+cell/2-fitz.get_text_length(caption,fontsize=12)/2,y,caption,12,mint)
        page.insert_image(fitz.Rect(x+14,y+12,x+cell-14,y+(419 if stacked else 702)),filename=str(src))
    line(28,h-14,'CHROME    /    CSS PIXELS                                          CAMPAIGN AND CONTROLLED FIXTURES',10,muted)
    line(w-50,h-14,'%02d'%len(book),10,mint)


def pair(section,key,title,note):
    sheet(section,title,note,[('Before','before/'+key),('Current','after/'+key)])


def current(section,title,note,*frames):
    sheet(section,title,note,[(label,'after/'+key) for label,key in frames])


a,b,c,d,e,f,g,j,k = ('A   Ordinary play','B   Battle','C   Training','D   Camp','E   Merchant',
    'F   Investment','G   Outcomes','H   Numbers','I   Responsive checks')
pair(a,'2261-844x390','The actions fit beside the Hands','R5 / 2261. PLAY used to end at 672 px. The new dock ends at 380 px on this 390 px screen.')
pair(a,'ordinary-320x568','Starting Roster','The Scorecard scrolls while the five Dice and both actions stay in view.')
current(a,'Seven Dice and two direct actions','Controlled Roster. One physical Die carries both effects. The full wallet and inventory compete for header space.',
        ('Small phone','dense-320x568'),('Large phone','dense-430x932'),('After FEED','furnace-430x932'))
current(a,'Portrait to landscape','Same seven physical Dice. See the values recording for rotations and exact inspection.',('Landscape','dense-844x390'))
pair(b,'1814-844x390','The Blight with a companion','R5 / 1814. The competitive action bar now ends at 381 px instead of 656 px.')
pair(b,'1814-320x568','Stacked Trial and effect strips','A shorter action row gives the scrollable Scorecard room on short phones.')
pair(b,'2334-390x844','King Horatio','R5 / 2334. Compare the actual End Zone, differential and visible Roster.')
pair(b,'police-844x390','Interception','The same two-column layout supports non-Guardian encounters.')
current(b,'Inspection changes the active board','Campaign with teaching or voluntary assistance. Navigation returns to the human participant.',
        ('Opponent','opponent'),('Companion','ally'),('Human','human'))
current(b,'The Dungeon','Controlled King Severus encounter. Release is separate from selecting Dice for scoring.',
        ('Locked','unlock'),('Recovery','stand'),('Outcome','defeat'))
current(b,'High AP and a small margin','Controlled battle previews. The exact outcome distinguishes totals that share a shortened label.',
        ('Last Stand','pressure'),('One point short','loss'),('One point ahead','huge'))
pair(c,'520-390x844','Current MULT gets its own space','R5 / 520. The second section moves down. Tap a Hand for its next multiplier and shortfall.')
current(c,'Buy, inspect and compare','Three consecutive purchases. An expensive Hand shares the list with affordable upgrades.',
        ('Training','trained'),('Inspection','next'),('Price','price'))
pair(d,'1003-320x568','Camp navigation','R5 / 1003. The original missing navigation did not recur. The footer stays separate from the scroll area.')
current(d,'Offers and equipment','Inspect the offer for its description. The Forge remains a separate Camp stage.',
        ('Offers','shop'),('Details','dieinfo'),('Forge','forge'))
current(d,'Detection risk at the decision','Controlled Kingpin fixture. Expand the probability for contributors and inspect the Die for scoring.',
        ('Police','risk'),('Kingpin','kingpin'))
pair(e,'merchant-844x390','Continue stays in reach','Recorded Merchant inventory. Shelf content scrolls independently of the checkout row.')
current(e,'Buying Whistle','Recorded historical offer. Its original rules and price remain intact.',
        ('Inspect','whistle'),('Purchase','paid'),('Exit','return'))
pair(f,'stoke-390x844','Keep repeated taps in place','One and five Gold stay above changing text. Completing the Stoke tip no longer shifts either button.')
current(f,'From Ember to Bonfire','Controlled 87 Gold investment. Three single taps followed by two five-Gold taps complete the Bonfire.',
        ('No available Gold','zero'),('90 invested','near'),('Bonfire','bonfire'))
pair(g,'2231-320x568','Round Results','R5 / 2231. Continue remained visible in both captures. Physical browser chrome remains a device check.')
current(g,'Victory, Bust and Treasury','Replayed campaign commands. The Bust reopens Camp and the Foundry still uses its original settlement.',
        ('Round clear','win'),('Retry Camp','bust'),('Treasury','treasury'))
current(g,'Chapter settlement','Recorded King Magnus encounter followed by Caravan handover and Item selection.',
        ('Victory','victory'),('Delivery','receipt'))
current(j,'Exact thousands and compact magnitudes','Controlled values. The presentation truncates to three significant digits without changing comparisons.',
        ('Thousands','digits2'),('Millions','digits3'),('Billions','digits4'))
current(j,'Scientific notation and inspection','At a quadrillion the display switches to powers of ten. Tap the shortfall to inspect both 401-digit values.',
        ('Trillions','digits5'),('Quadrillions','digits6'),('Full precision','exact'))
for size in ['360x800','375x667','390x844','412x915','430x932','667x375','932x430','768x1024','1280x800','1920x1080']:
    if size in ['1280x800','1920x1080']:
        for kind in ['ordinary','allied']:
            current(k,kind.title()+' / '+size,'Desktop viewport. Zoom for original detail.',(kind.title(),kind+'-'+size))
        continue
    current(k,'Viewport check  /  '+size,'Full-resolution originals are in the ZIP. Chrome emulation cannot certify physical suspension or safe areas.',
            ('Ordinary','ordinary-'+size),('Allied','allied-'+size))
current(k,'Review on a phone','Check vertical scrolling versus two-column Training, the exact amount field and tap comfort with the keyboard open.',
        ('Training','520-320x568'),('Investment','stoke-320x568'),('Camp','1003-320x568'))
book.set_toc(toc)
book.save(pdf,garbage=4,deflate=True)
with fitz.open(pdf) as check:
    assert check.get_toc()==toc
    for p in check:
        assert p.get_images() and p.get_text()
        p.get_pixmap(matrix=fitz.Matrix(.3,.3))
    check[0].get_pixmap(matrix=fitz.Matrix(.6,.6)).save(root/'proof.png')
files = [pdf]+sorted(used)+[root/'recordings'/(x+'.webm') for x in
    ['values','training','investment','merchant-tour','delivery','navigation','severus']]
latest = max(p.stat().st_mtime for p in Path('src').rglob('*') if p.is_file())
assert all(p.stat().st_mtime>=latest for p in files if 'before' not in p.parts)
with ZipFile(pdf.with_suffix('.zip'),'w',ZIP_DEFLATED) as z:
    for p in files:
        z.write(p,p.relative_to(root))
with ZipFile(pdf.with_suffix('.zip')) as z:
    assert not z.testzip() and len(z.namelist())==len(files)
print(len(book),'pages',len(toc),'sections',len(used),'images',len(files),'files')
