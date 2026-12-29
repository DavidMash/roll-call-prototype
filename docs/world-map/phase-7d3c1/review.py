"""Offline catalog from the monitored browser suite and opt-in study."""
from pathlib import Path
import csv, json, re, subprocess, io, html, zipfile
import pymupdf as pdf

root = Path("artifacts/phase-7d3c1")
source = Path(__file__).parent
tables = root/"tables"
tables.mkdir(exist_ok=True)
data = json.loads((root/"study.json").read_text())
rows = data["rows"]
for key in ("rows", "economics"):
    flat = []
    for row in data[key]:
        result = {}
        for name, value in row.items():
            if isinstance(value, list):
                value = dict(enumerate(value))
            if isinstance(value, dict):
                result.update({f"{name}_{k}":v for k,v in value.items()})
            else:
                result[name] = value
        flat.append(result)
    with (tables/(key+".csv")).open("w",newline="") as f:
        writer = csv.DictWriter(f, list(dict.fromkeys(k for r in flat for k in r)))
        writer.writeheader()
        writer.writerows(flat)

book = pdf.open()
toc, parts = [], []
css = """body{font:12pt sans-serif;color:#183146;line-height:1.34}
h1{color:#114f61;font-size:22pt} h2,h3{color:#166a69}
table{width:100%;font-size:9pt;border-collapse:collapse}
td,th{border:1px solid #b3ccce;padding:5px}th{background:#164a56;color:white}
p{margin:9pt 0}"""
def section(name,md):
    parts.append(md)
    toc.append([1,name,len(book)+1])
    lines=[]
    inside=False
    for line in md.splitlines():
        line=line.strip()
        if not line or line.startswith("~~~") or line.startswith(chr(96)*3): continue
        line=html.escape(re.sub(r"\[([^]]+)\]\([^)]+\)",r"\1",line).replace("**",""))
        if line.startswith("|"):
            if line.startswith("|-"): continue
            tag="td" if inside else "th"
            if not inside: lines.append("<table>")
            inside=True
            lines.append("<tr>"+"".join(f"<{tag}>{x}</{tag}>" for x in line.strip("|").split("|"))+"</tr>")
            continue
        if inside: lines.append("</table>")
        inside=False
        tag="h"+str(line.count("#")) if line.startswith("#") else "p"
        lines.append(f"<{tag}>{line.lstrip('# ')}</{tag}>")
    if inside: lines.append("</table>")
    story=pdf.Story("".join(lines),user_css=css)
    stream=io.BytesIO()
    writer=pdf.DocumentWriter(stream)
    more=True
    while more:
        device=writer.begin_page(pdf.Rect(0,0,690,910))
        more,_=story.place(pdf.Rect(38,44,652,859))
        story.draw(device)
        writer.end_page()
    writer.close()
    with pdf.open("pdf",stream.getvalue()) as doc: book.insert_pdf(doc)

def panel(title):
    toc.append([1,title,len(book)+1])
    p=book.new_page(width=900,height=690)
    p.draw_rect(p.rect,fill=(.03,.07,.1))
    p.insert_text((34,52),title,fontsize=21,color=(.95,.8,.45))
    return p

for name in "README roadside-reliability simulation-failures quest-inventory quest-scheduling quest-variants quest-economy settlement cartel-consequences recommendations verification".split():
    text=(source/(name+".md")).read_text(encoding="utf-8-sig")
    section(text.splitlines()[0][2:],text)
    if name=="quest-variants":
        tab=[line for line in text.splitlines() if line.startswith("|")]
        for line in tab[2:]:
            (tables/(line.split("|")[1]+".md")).write_text("\n".join(tab[:2]+[line]),encoding="utf8")
    if name=="quest-scheduling":
        p=panel("First interruption by arrival slot   /   40 Gold, no hostiles")
        for i,row in enumerate(rows[:4]):
            y=130+105*i
            p.insert_text((45,y+25),row["model"],fontsize=16,color=(1,1,1))
            x=95
            for n,color in zip(row["q"][1:],[(.25,.78,.72),(.97,.72,.3),(.79,.59,1)]):
                if n:
                    w=n*.075
                    p.draw_rect((x,y,x+w,y+40),fill=color,color=None)
                    p.insert_text((x+6,y+25),str(n),fontsize=11)
                    x+=w
        p.insert_text((45,577),"R1 teal     R2 amber     R3 violet      |      Shared presenter slot, including Hexer",fontsize=14,color=(1,1,1))
    if name=="roadside-reliability":
        p=panel("Collision   /   original at 6 fps and corrected at 3 fps")
        for i,label in enumerate(["before","after"]):
            p.insert_image((30+i*430,75,440+i*430,610),filename=str(root/(label+".png")))
        for key in ("collision","debt","failed","police","surrender","castle","quest"):
            p=panel("Campaign   /   "+key.title())
            names=[s for s in ["stop","line","identity","choice","fight","resume","end"] if (root/"screenshots"/(key+"-"+s+".png")).exists()]
            for i,s in enumerate(names):
                x=30+210*i
                p.insert_text((x,101),s.upper(),color=(1,1,1))
                p.insert_image((x,120,x+199,600),filename=str(root/"screenshots"/(key+"-"+s+".png")))

for title,fields in [
 ("Arrivals", "scenario model q contracts m"),
 ("Pressure","scenario model pq eq pm em qm delayed lostM streak full both first contractBoth contractFirst"),
 ("Economics","p turns zero one twoPlus gold items flat sale pair4 pair3 pair2")]:
    keys=fields.split()
    lines=["# "+title+" | detailed results"]
    if title=="Arrivals": lines+=["Slash counts begin with misses, then each Round. q includes Hexer. m counts Merchant visits."]
    if title=="Pressure": lines+=["pq and eq count Police and debt blocking a presenter. pm, em and qm count blocked shop checks. delayed counts recovered opportunities. lostM counts entirely lost shops. streak and full count adjacent stops and all opening legs occupied. both and first include Hexer. Contract columns exclude it."]
    lines+=["|"+"|".join(keys)+"|","|"+"---|"*len(keys)]
    for r in data["economics" if title=="Economics" else "rows"]:
        lines.append("|"+"|".join("/".join(map(str,r[k])) if isinstance(r[k],list) else str(round(r[k],3)) if isinstance(r[k],float) else str(r[k]) for k in keys)+"|")
    md="\n".join(lines)
    (tables/(title+".md")).write_text(md,encoding="utf8")
    if title=="Pressure":
        parts.append(md)
        for idx,subset in enumerate([keys[:9],keys[:2]+keys[9:]]):
            view=[lines[0]+f" ({idx+1}/2)",lines[1],"|"+"|".join(subset)+"|","|"+"---|"*len(subset)]
            for r in rows:
                view.append("|"+"|".join(str(r[k]) for k in subset)+"|")
            section("Collision and continuity counts "+str(idx+1),"\n".join(view))
    else: section(title,md)
    if title=="Economics":
        p=panel("Hunt returns   /   50% capture and retention per Round")
        for i,r in enumerate(x for x in data["economics"] if x["p"]==.5):
            y=113+i*121
            p.insert_text((34,y+21),str(r["turns"])+" chances",fontsize=14,color=(1,1,1))
            for j,(k,c) in enumerate([("gold",(.25,.78,.72)),("flat",(.97,.72,.3)),("sale",(.79,.59,1))]):
                x=150+r[k]*5.5
                p.draw_rect((150,y+j*28,x,y+j*28+19),fill=c,color=None)
                p.insert_text((x+10,y+j*28+14),f"{r[k]:.2f} G",fontsize=12,color=(1,1,1))
        p.insert_text((34,628),"Teal current reward    /    amber proposed flat 20    /    violet direct sale",fontsize=14,color=(1,1,1))

for i,p in enumerate(book):
    p.insert_text((36,p.rect.height-19),f"ROLL CALL    /    7D.3C.1                       {i+1:02}",fontsize=9,color=(.27,.57,.56))
book.set_toc(toc)
out=root/"Roll-Call-7D3C1.pdf"
book.save(out,garbage=4,deflate=True)
with pdf.open(out) as check:
    assert check.get_toc()==toc
    for p in check:
        assert p.get_pixmap().width>0
        for word in p.get_text("words"):
            assert word[2]<p.rect.width,word
report=root/"Report.md"
report.write_text("\n\n".join(parts),encoding="utf8")
videos=list((root/"recordings").glob("*.webm"))
images=list((root/"screenshots").glob("*.png"))
assert len(videos)==10 and len(images)>=38
assert min(f.stat().st_mtime for f in videos+images)>max(Path(f).stat().st_mtime for f in ["src/App.tsx","src/dev/KingTrial.tsx","src/dev/Guardian.tsx","src/dev/camp/journey.ts"])
for v in videos:
    subprocess.run(["ffmpeg","-loglevel","error","-xerror","-threads","1","-i",str(v),"-f","null","-"],check=True)
files=[report,out,root/"study.json",root/"before.png",root/"after.png",*tables.iterdir(),*videos,*images]
with zipfile.ZipFile(out.with_suffix(".zip"),"w",zipfile.ZIP_DEFLATED) as z:
    for f in files:z.write(f,f.relative_to(root))
    for f in source.glob("*.md"):z.write(f,f.name)
with zipfile.ZipFile(out.with_suffix(".zip")) as z:
    assert not z.testzip() and len(z.namelist())==len(files)+11
    print(len(book),len(toc),len(videos),len(images),len(z.namelist()))
