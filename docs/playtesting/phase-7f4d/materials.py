"""Audit flat browser captures before the atmosphere, glow or cinematic fades."""
from pathlib import Path
import json
import pymupdf as fitz

root = Path('artifacts/phase-7f4d')
results = []
for dpr in [1,1.25,1.5,2,3]:
    for bg in ['transparent','ff00ad','040b14']:
        im=fitz.Pixmap(str(root/'plates'/f'{dpr}-{bg}.png'))
        assert bool(im.alpha)==(bg=='transparent')
        for name,start,end,colors in [
            ('Dealer',0,100,'ffdb47 000000'),
            ('Equipment',100,300,'090604 c4925f ffbd68 879fa6 c8b79b 291609 c69056 100c09 a2a9ae ffd495 170a04 b3693c ffb45c'),
            ('Map',300,660,'89caca c29176 ffe99a'),
            ('Title',660,844,'ffffff ff7028')]:
            hist=im.color_count(colors=True,clip=(0,round(start*dpr),im.width,round(end*dpr)))
            partial=sum(n for c,n in hist.items() if im.alpha and 0<c[3]<255)
            inks={c[:3].hex():n for c,n in hist.items() if not im.alpha or c[3]==255}
            inks.pop(bg,None)
            # Chromium rounds when converting premultiplied channels back to straight RGB.
            # Record even single-code differences and separately detect actual blended colors.
            def distance(c):
                return min(max(abs(a-b) for a,b in zip(bytes.fromhex(c),bytes.fromhex(expected))) for expected in colors.split())
            rounded=sum(n for c,n in inks.items() if distance(c)==1)
            stray=sum(n for c,n in inks.items() if distance(c)>1)
            assert set(colors.split())<=inks.keys(), (name,inks.keys())
            results.append(dict(dpr=dpr,bg=bg,name=name,partial=partial,rounded=rounded,stray=stray,pixels=sum(inks.values())))
            if partial or stray or not set(colors.split())<=inks.keys():
                print(results[-1],list(inks)[:16],set(colors.split())-inks.keys())
(root/'materials.json').write_text(json.dumps(results,indent=2))
assert all(r['pixels']>100 and r['stray']==0 and r['partial']==0 for r in results)
print(len(results),'palette checks')
# Check the final campaign portrait separately from the proof page.
for key in ('prior-dealer','dealer-ready'):
    shot=root/'shots'/f'{key}.png'
    if shot.exists():
        palette=fitz.Pixmap(str(shot)).color_count(colors=True,clip=(126,234,264,302))
        other=sum(n for c,n in palette.items() if c.hex() not in ('ffdb47','000000'))
        print(key,len(palette),'colors',other,'off-palette pixels')
        if key=='dealer-ready':
            assert palette.get(bytes.fromhex('ffdb47'),0)>100
            assert other==0

