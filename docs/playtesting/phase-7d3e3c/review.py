"""Run after the monitored study and browser cases. Only include named review evidence."""
from pathlib import Path
import json, subprocess, textwrap, zipfile
import pymupdf as pdf

docs = Path(__file__).parent
root = Path("artifacts/phase-7d3e3c")
started = json.loads((root/"server.json").read_text(encoding="utf8"))["start"]
assert all(f.stat().st_mtime < started for f in Path("src").rglob("*") if f.is_file() and ".test." not in f.name)
films = []
for name in ["victory","loss","landscape","instant","reduced","retry"]:
    movie = root/"recordings"/(name+".webm")
    assert movie.stat().st_mtime >= started
    subprocess.run(["ffmpeg","-v","error","-threads","1","-xerror","-i",str(movie),"-f","null","-"],check=True)
    films.append(movie)
    print(name,subprocess.check_output(["ffprobe","-v","error","-show_entries","format=duration","-of","csv=p=0",str(movie)]).decode().strip())
catalog = (docs.parent/"phase-7d3e3b/dialogue.md").read_text(encoding="utf8")
notes = (docs/"README.md").read_text(encoding="utf8")
lines = ["Wind’s in our favor.","Quiet…","There’s something moving out there.","I’ve been tracking it for days."]
source = "".join((Path("src/game")/f).read_text(encoding="utf8") for f in ["hunter.ts","encounterDialogue.ts"])
assert all(t in catalog and t in source for t in lines)
report = root/"Hexer.md"
text = notes+"\n\n## Hunter export regression\n\n"+"\n\n".join(lines)+"\n"
assert not any(t in text+catalog for t in ["â€","Ã","�"])
report.write_text(text,encoding="utf8")
book = pdf.open()
toc = []
def page(title,caption):
    p = book.new_page(width=960,height=700)
    toc.append([1,title,len(book)])
    p.draw_rect(p.rect,fill=(.028,.046,.06))
    p.insert_font(fontname="mono",fontfile="C:/Windows/Fonts/consola.ttf")
    p.insert_text((32,35),"ROLL CALL    /    FIELD REPORT                          7D.3E.3C     /     %02d"%len(book),fontname="mono",fontsize=14,color=(.7,.84,.59))
    p.insert_text((32,77),title,fontname="hebo",fontsize=26,color=(1,.91,.72))
    p.insert_text((32,104),caption,fontname="mono",fontsize=13,color=(.81,.83,.87))
    return p
shots = set()
for title,caption,names in [
    ("The gift refused","A controlled Chapter 5 failure, a quiet farewell and an interruption on the last road.","victory-settle victory-farewell victory-intro"),
    ("The Hexer","D1 must join manual Hands. D4 combines the rejected Greedy curse with Furnace.","roster-320 inspection victory-battle"),
    ("Two coins out and back","Follow the wallet and the fourth Die. Committed deductions alone qualify for restitution.","victory-wallet victory-refund victory-resolution"),
    ("One interruption","A loss costs a Heart. The Guardian remains ahead and owns the mandatory retry.","loss-resolution loss-guardian retry"),
    ("Short landscape","667 by 375. The fourth position belongs to the visitor, even on the inspection board.","roster-667 landscape-resolution"),
    ("Full board","1280 by 800. The five physical Dice retain their individual inspection targets.","roster-1280"),
    ("Playback","Instant, reduced motion and the original destination after a win.","instant-resolution reduced-resolution victory-guardian")]:
    p=page(title,caption)
    keys=names.split()
    w=900/len(keys)
    for i,key in enumerate(keys):
        path=root/"screenshots"/(key+".png")
        assert path.stat().st_mtime>=started,path
        shots.add(path)
        x=30+w*i
        p.insert_image(pdf.Rect(x+6,125,x+w-6,648),filename=str(path))
        p.insert_text((x+12,673),key.upper(),fontname="mono",fontsize=12,color=(.71,.86,.61))
wrapped=[]
for line in text.splitlines():
    wrapped.extend(textwrap.wrap(line,119) or [""])
for j in range(0,len(wrapped),35):
    p=page("Evidence and field notes  /  "+str(j//35+1),"Revision 30     /     Local review only")
    for i,line in enumerate(wrapped[j:j+35]):
        p.insert_text((32,136+i*15.5),line,fontname="mono",fontsize=12,color=(.73,.9,.57) if line.startswith("#") else (.93,.92,.98))
book.set_toc(toc)
out=root/"Hexer.pdf"
book.save(out,garbage=4,deflate=True)
with pdf.open(out) as check:
    assert check.get_toc()==toc
    for p in check:
        assert p.get_pixmap().width==960 and p.get_text()
    extracted = "".join(p.get_text() for p in check).replace(chr(160)," ")
    assert all(t in extracted for t in lines)
shots.update(f for f in (root/"screenshots").glob("*.png") if f.stat().st_mtime>=started and "error" not in f.name)
with zipfile.ZipFile(root/"Hexer.zip","w",zipfile.ZIP_DEFLATED) as z:
    for f in [out,report,root/"results.json",*sorted(shots),*films]:
        z.write(f,f.relative_to(root))
    for f in [Path(__file__),Path("tests/phase7d3e3c.spec.ts"),Path("src/dev/hexLab/revengeStudy.test.ts")]:
        z.write(f,"generators/"+f.name)
with zipfile.ZipFile(root/"Hexer.zip") as z:
    assert z.testzip() is None
    assert len(json.loads(z.read("results.json"))["rows"])==216
    print(len(z.namelist()),"files",len(toc),"bookmarks",len(shots),"screenshots")
