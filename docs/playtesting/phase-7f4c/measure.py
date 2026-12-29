"""Compare actual browser RGBA before light with the same target after composition."""
import json, collections
from pathlib import Path
import pymupdf as fitz
root=Path('artifacts/phase-7f4c')
def read(name):
    return fitz.Pixmap(str(root/'pixels'/(name+'.png')))
def counts(image,crop=None):
    raw=image.samples
    n=image.n
    l,t,r,b=crop or (0,0,image.width,image.height)
    region=b''.join(raw[(y*image.width+l)*n:(y*image.width+r)*n] for y in range(t,b))
    return collections.Counter(zip(*(region[i::n] for i in range(n))))
def inspect(image,crop=None):
    table=counts(image,crop)
    assert image.alpha
    return dict(partial=sum(k for v,k in table.items() if 0<v[3]<255),
                solid=sum(k for v,k in table.items() if v[3]==255),colors=len(table))
rows={}
for actor,rect in [('dealer',(100,350,290,456)),('title',(66,184,316,328))]:
    for method in ('vector','A','B','C','D','Hybrid'):
        name=actor+'-'+method
        rows[name]=inspect(read(name),rect)
        print(name,rows[name])
for dpr in [1,1.25,1.5,2,3]:
    for method in ('A','B','C','Hybrid'):
        key=f'{method}-{dpr}'
        alpha=read(key+'-transparent')
        row=rows[key]=inspect(alpha)
        allowed={(255,219,71),(22,213,255)}
        masks=[]
        for backdrop,bg in [('black',(0,0,0)),('white',(255,255,255)),('magenta',(255,0,173))]:
            img=read(key+'-'+backdrop)
            table=counts(img)
            row[backdrop]=sum(n for rgb,n in table.items() if rgb[:3] not in allowed|{bg})
            raw=img.samples
            masks.append(bytes(1 if rgb[:3]==(255,219,71) else 2 if rgb[:3]==(22,213,255) else 0 for rgb in zip(*(raw[i::img.n] for i in range(3)))))
        row['stable']=masks[0]==masks[1]==masks[2]
        print(key,row)
        assert row['solid']>4000*dpr*dpr
        if method in ('C','Hybrid'):
            assert row['stable'] and not any(row[k] for k in ('partial','white','black','magenta')),key
            assert all(masks[0].count(x)>500*dpr*dpr for x in (1,2))
    assert rows[f'A-{dpr}']['partial']>0
for actor in ('dealer','title'):
    assert rows[actor+'-Hybrid']['partial']<rows[actor+'-A']['partial']
(root/'edges.json').write_text(json.dumps(rows,indent=2))
# Keep device-space observations distinct from the calibrated reference.
for name in ['align-fractional','align-integer','transform-fractional','transform-integer','zoom']:
    img=read(name)
    print(name,'distinct final colors',len(counts(img)))
for method in ['A','B','C','D','Hybrid']:
    im=fitz.Pixmap(str(root/'shots'/('title-'+method+'.png')))
    # Horizontal scan through the white stem, clear of the counter.
    print(method,'R scan',[(x,bytes(im.pixel(x,246)).hex()) for x in range(84,98)])
    t=counts(read('title-'+method),(66,184,316,328))
    print(method,'white ink',t.most_common(5))
    print(method,'brow only',inspect(read('dealer-'+method),(204,378,282,401)))
for name in ['title','dealer']:
    for method in ['A','Hybrid']:
        img=read(name+'-'+method)
        assert img.alpha and img.width==390
        assert rows[name+'-'+method]['solid']>1500
# Measure the stem boundary over a flat segment rather than a single lucky row.
for method in ['A','B','C','D','Hybrid']:
    im=read('title-'+method)
    left=[];width=[]
    for y in range(216,254):
        line=[x for x in range(70,118) if im.pixel(x,y)[3]>=128]
        if not line:continue
        left.append(line[0])
        width.append(next((x-line[0] for x in range(line[0],118) if x not in line),118-line[0]))
    print(method,'left x',min(left),max(left),'minimum solid stem width',min(width))
    assert min(width)>=6 and max(left)-min(left)<=2
for dpr in [1,1.25,1.5,2,3]:
    # The lower left has two independent gold strokes. Count empty columns
    # across the interior of the longer diagonal.
    im=read(f'C-{dpr}-transparent')
    holes=sum(not any(im.pixel(x,y)[3] for y in range(round(125*dpr),round(180*dpr))) for x in range(round(18*dpr),round(121*dpr)))
    print(dpr,'empty reference columns',holes)
    assert holes==0
