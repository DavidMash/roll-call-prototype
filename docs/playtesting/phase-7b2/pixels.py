"""Fixed fixture only, compare center and four corner patches against two inspected references."""
import pymupdf as fitz
from pathlib import Path
import sys
p=Path('artifacts/phase-7b2')
def sample(name):
    pix=fitz.Pixmap(str(p/(name+'.png')))
    assert (pix.width,pix.height)==(57,56), 'Recalibrate fixture crop'
    return [sum(pix.pixel(x+dx,y+dy)[:3]) for x,y in [(18,18),(18,40),(40,18),(40,40),(29,29)]
            for dx in range(-2,3) for dy in range(-2,3)]
refs={1:sample('2334one'),4:sample('2337fresh')}
def distance(a,b):return sum(abs(x-y) for x,y in zip(a,b))
gap=distance(*refs.values())
assert gap>8000
bad=[]
for name in ['2334end','2334-seqend','2334-seqfastend','2334-reduceend','2334-resumeend','2334-seqcutend','2334-seqchangeend']:
    observed=sample(name)
    errors={k:distance(observed,v)for k,v in refs.items()}
    rank=min(errors,key=errors.get)
    assert errors[rank]<gap*.35, (name,'ambiguous',errors)
    print(name,rank,errors)
    if rank!=4:bad.append(name)
if '--require-four' in sys.argv:assert not bad,bad
