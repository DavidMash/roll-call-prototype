"""Package the isolated browser captures from the checkout root."""
import json
from pathlib import Path
import subprocess
import zipfile
import pymupdf as fitz

root = Path("artifacts/phase-7d3c2")
shots = root / "screenshots"
movies = sorted((root / "recordings").glob("*.webm"))
assert len(movies) == 3
start = json.loads((root / "server.json").read_text())["start"]
for path in movies:
    subprocess.run(["ffmpeg", "-v", "error", "-xerror", "-threads", "1", "-i", str(path), "-f", "null", "-"], check=True)

pages = [
    ("Caravan | From the road", "Round 2  /  A stop before the destination. The price already includes the delivery window.", "arrival caravan-depart"),
    ("Wanderer | Late arrival", "Round 3  /  Accepting the lesson returns to the Treasury before play begins.", "late-arrival pilgrim-depart treasury"),
    ("Compulsory assignments", "Receipt is mandatory. Later choices determine payment and consequences.", "cartel-offer hexer-offer"),
    ("Offers | The Hunter and the Wanderer", "A 320 px phone beside a 390 px phone. Compare the minimum with the rate per Pelt.", "hunter-offer pilgrim-offer"),
    ("Collector | Landscape", "844 x 390  /  The short display uses a scrolling offer.", "collector-offer"),
    ("Teaching | Live progress", "The Hand row keeps the reminder close to play. Quest inspection retains the full contract.", "pilgrim-active inspection"),
    ("Caravan | Short delivery", "Only contracted levels count. No Item for a partial delivery.", "caravan-partial caravan-partial-camp"),
    ("Collector | Partial handover", "Review the whole Forged Die. Unrequested components add nothing to the quote.", "collector-partial collector-partial-camp"),
    ("Collector | Complete handover", "The completion premium is calculated from standard purchase prices.", "collector-full collector-full-reward collector-full-camp"),
    ("Hunter | Below minimum", "Each Pelt still earns 20 Gold. The minimum controls the Item.", "hunter-partial hunter-partial-camp"),
    ("Hunter | Successful delivery", "One selection before the final Camp. No escalating Pelt tiers.", "hunter-full hunter-full-reward hunter-full-camp"),
    ("Hexer | Keep the curse", "The promised payment survives settlement. The original Die remains.", "hexer-full hexer-full-reward hexer-full-camp"),
    ("Hexer | Optional removal", "A separate purchase after settlement. Compare the wallet before and after removal.", "removal removed"),
    ("Wanderer | Lesson complete", "One Item and assistance. No Gold and no victory condition.", "pilgrim-full pilgrim-full-reward pilgrim-full-camp"),
    ("Wanderer | Final Trial", "The teaching ally is present before the Guardian battle.", "ally"),
]
pdf = fitz.open()
toc, files = [], []
for n, (title, note, group) in enumerate(pages, 1):
    page = pdf.new_page(width=1000, height=832)
    page.draw_rect(page.rect, fill=(.022,.035,.055))
    def label(x,y,s,size=13,bright=False):
        page.insert_text((x,y),s,fontsize=size,fontname="hebo" if bright else "helv",
                         color=(.45,.94,.83) if bright else (.88,.91,.96))
    label(36,32,"ROLL CALL     /     7D.3C.2      +      QUESTS                                          CONTROLLED CHAPTER 5     /     REV 28",12,True)
    label(920,32,f"{n:02} / {len(pages)}",12)
    label(36,73,title,26)
    label(36,100,note,15)
    toc.append([1,title,n])
    names = group.split()
    width = 948 / len(names)
    for i, name in enumerate(names):
        photo = shots / (name+".png")
        files.append(photo)
        left = 26 + i*width
        page.insert_image(fitz.Rect(left+9,124,left+width-9,778),filename=str(photo))
        label(left+18,808,name.replace("-", " ").upper(),11,True)
assert set(files) == set(shots.glob("*.png"))
assert min(p.stat().st_mtime for p in files+movies) >= start
pdf.set_toc(toc)
out = root / "Quest-review.pdf"
pdf.save(out, garbage=4, deflate=True)
pdf.close()
with fitz.open(out) as check:
    assert len(check.get_toc()) == len(check) == len(pages)
archive = root / "Quest-review.zip"
with zipfile.ZipFile(archive,"w",zipfile.ZIP_DEFLATED) as z:
    for path in [out, root / "economics.json", *files, *movies]:
        z.write(path, path.relative_to(root))
    z.write(Path(__file__).with_name("README.md"), "README.md")
with zipfile.ZipFile(archive) as z:
    assert z.testzip() is None
    print(len(z.namelist()),"verified entries",len(pages),"bookmarks",archive.stat().st_size,"bytes")
