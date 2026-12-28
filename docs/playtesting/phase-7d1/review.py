"""Render and validate the Phase 7D.1 review book after the Playwright batch."""
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED
import fitz

root = Path('artifacts/phase-7d1')
pdf = root / 'Roll-Call-7D1.pdf'
book = fitz.open()
toc, used = [], set()
gold, white, grey = (1,.81,.34), (.95,.98,1), (.74,.81,.86)
def sheet(group, title, note, frames, wide=False):
    w, h = (1140,830) if not wide else (1140,775)
    p = book.new_page(width=w,height=h)
    if not toc or toc[-1][1] != group:
        toc.append([1,group,len(book)])
    p.draw_rect(p.rect,fill=(.035,.053,.068),color=None)
    def line(x,y,value,sz,color,font='helv'):
        assert fitz.get_text_length(value,fontname=font,fontsize=sz) < w-x-12,value
        p.insert_text((x,y),value,fontsize=sz,color=color,fontname=font)
    line(32,32,'ROLL CALL    /    7D.1      +      '+group.upper(),12,gold,'hebo')
    line(32,70,title,28,white,'hebo')
    line(32,96,note,14,grey)
    for i,(caption,name) in enumerate(frames):
        src = root/'screenshots'/(name+'.png')
        used.add(src)
        im = fitz.Pixmap(str(src))
        cell = w/len(frames)
        caption += f'    /    {im.width} x {im.height}'
        line(cell*(i+.5)-fitz.get_text_length(caption,fontsize=12)/2,124,caption,12,gold)
        p.insert_image(fitz.Rect(cell*i+16,138,cell*(i+1)-16,h-35),filename=str(src))
    line(32,h-12,'CHROMIUM    /    REVISION 24    +    LOCAL CAMPAIGN FIXTURES',10,grey)
    line(w-54,h-12,str(len(book)).zfill(2),11,gold)
titles={
'mint':('The Royal Mint','The highlight follows a physical Die. A hit pays five Gold and moves the target without rolling an extra Die.'),
'mine':('The Gold Mine','One Gold per distinct scoring Die. A later Free Play can use that Die again. Retriggers cannot.'),
'archive':('The Archive','Four gold marks replace the unused-only rule. Each marked manual Play contributes five Gold once.'),
'vault':('The Royal Vault','Start with the usual rerolls. A manual reroll costs five from the pot, even when several Dice roll together.'),
'tax':('The Tax Office','A manual Right Hand costs five from the pot, including the winning Hand. Left Hands and Free Plays leave it intact.'),
'bank':('The Royal Bank','The first manual Right Hand sets the reward. Later Right Hands retain normal scoring.')}
for key,(name,note) in titles.items():
    sheet(name,name+'   /   Optional objective',note,[('Arrival',key+'-arrival'),('Opening board',key+'-game')])
    if key=='bank':
        sheet(name,'One selection, two projections','Same Pair against 200. The unarmed estimate is 15 Gold. Charge doubles 120 to 240 and caps the estimate at 25.',
              [('Before Charge','bank-before'),('Armed','bank-after')])
    sheet(name,name+'   /   Settlement','Controlled winning builds isolate the effect. The pot pays after the green Score cue. Round income is separate.',
          [('After reroll' if key=='vault' else 'Contribution',key+('-spent' if key=='vault' else '-flight')),
           ('Pot to wallet',key+'-payment'),('Receipt',key+'-summary')])
sheet('Risk and resources','One wallet, one provisional pot','Golden pays immediately on a seven-Die board. A separate Vault retreat loses a Heart without a wallet debit.',
      [('Independent Gold','dense'),('Bust','bust')])
for widths in [(320,360,375),(390,412,430),(667,),(844,),(932,),(768,),(1280,),(1920,)]:
    sheet('Responsive checks','Campaign layout','Representative CSS viewports. The ZIP includes the full-resolution originals.',
          [('Campaign','size-'+str(x)) for x in widths],len(widths)==1)
book.set_toc(toc)
book.save(pdf,garbage=4,deflate=True)
with fitz.open(pdf) as check:
    assert check.get_toc()==toc
    for page in check:
        assert page.get_images() and page.get_text()
        page.get_pixmap(matrix=fitz.Matrix(.35,.35))
    check[0].get_pixmap(matrix=fitz.Matrix(.7,.7)).save(root/'proof.png')
files=[pdf]+sorted(used)+[root/'recordings'/(x+'.webm') for x in titles]
latest=max(p.stat().st_mtime for p in [*Path('src').rglob('*'),Path('tests/phase7d1.spec.ts')] if p.is_file() and not p.name.endswith('.test.ts'))
assert all(p.stat().st_mtime>=latest and p.stat().st_size>1000 for p in files)
with ZipFile(pdf.with_suffix('.zip'),'w',ZIP_DEFLATED) as z:
    for f in files:
        z.write(f,f.relative_to(root))
with ZipFile(pdf.with_suffix('.zip')) as z:
    assert not z.testzip() and len(z.namelist())==len(files)
print(len(book),'pages',len(toc),'sections',len(used),'images',len(files),'files')
