"""Package the isolated browser captures from the checkout root."""
import json
from pathlib import Path
import subprocess
import zipfile
import pymupdf as fitz

root = Path("artifacts/phase-7d3d")
shots = root / "screenshots"
movies = sorted((root / "recordings").glob("*.webm"))
assert len(movies) == 12
start = json.loads((root / "server.json").read_text())["start"]
for path in movies:
    subprocess.run(["ffmpeg", "-v", "error", "-xerror", "-threads", "1", "-i", str(path), "-f", "null", "-"], check=True)


# Clip the original pixels, retaining the entire Flame strip when present.
sheet = fitz.open()
row = sheet.new_page(width=676,height=1006)
row.draw_rect(row.rect,fill=(.022,.035,.055))
row.insert_text((24,34),'ROLL CALL   /   WHEN THE HEADER CHANGES',fontname='hebo',fontsize=19,color=(.45,.94,.83))
for i,(label,key) in enumerate([
    ('01   First Round','fresh'), ('02   First Guardian','battle'),
    ('03   Flame, no Temper','second'), ('04   Active contract','onroad'),
    ('05   First purchase','merchant'), ('06   Quest paid','reward'),
    ('07   Empty after use *','empty'), ('08   Full inventory *','full'), ('09   Allied battle *','ally')
]):
    height = 56 if key in ('fresh','battle','empty') else 98 if key in ('merchant','reward') else 88
    y=53+i*102+(98-height)/2
    row.insert_text((24,y+height/2+4),label,fontsize=15,color=(.9,.93,1))
    with fitz.open(shots/(key+'.png')) as png:
        with fitz.open('pdf',png.convert_to_pdf()) as source:
            w=source[0].rect.width
            row.show_pdf_page(fitz.Rect(238,y,628,y+height),source,0,clip=fitz.Rect(0,0,w,w*height/390))
row.insert_text((24,988),'* Controlled equipment. Rows compare independent checkpoints, including two alternative first acquisitions.',fontsize=12,color=(.65,.75,.85))
sheetfile=root/'Header-progression.png'
row.get_pixmap(matrix=fitz.Matrix(2,2)).save(sheetfile)
sheet.close()

pages = [
    ('Progressive interface', 'Revision 29   /   Seeded checkpoints and controlled stress cases. See README for the study and restoration results.', '@'),
    ('Acquisition study   /   Two paths through Chapter 3', '12 matched seeds, 24 campaigns. Buy at the first opportunity or pass. Count only installed Items.', '#'),
    ('Chapter 1   /   First victory', 'clock-22    +    Hearts, Gold and progression. No empty storage controls.', 'fresh receipt trainer-discovery'),
    ('Learning the two services', 'Training first. The Dealer follows the third win. Each introduction opens its own service.', 'trainer taught dealer-discovery'),
    ('Treasury to Trial', 'The first competitive board keeps the same compact wallet as ordinary play.', 'dealer treasury guardian'),
    ('Chapter 2   /   A first Flame', 'The opening discovery leads to selection. The Smith has yet to appear.', 'battle inferno-discovery inferno'),
    ('Investment and play', 'Compare the first investment with the persistent Flame strip above an ordinary Round.', 'invest opening second'),
    ('The Smith and the next Chapter', 'Accumulated Temper becomes visible. Right, castle-44 at the post-conquest Camp before a Quest.', 'smith-discovery smith third'),
    ('The road   /   Assignment and reward', 'Seeded Caravan and Merchant stops flank a controlled Cartel assignment. Payment is fixed at 15 Gold per level.', 'onroad cartel merchant-before'),
    ('First purchase   /   Standard', 'castle-87    +    The installed Item opens storage. Guidance waits for the transfer to finish.', 'merchant-before flight merchant'),
    ('Alternate path   /   Quest reward', 'Pass the Merchant. Choose an Item after delivery. The tracker leaves and the tip follows encounter preparation.', 'reward-before reward'),
    ('Other routes into storage', 'Controlled Hunter target and an early Whistle. Empty storage remains accessible after use.', 'hunt pelt empty'),
    ('Starting over', 'Independent snapshots. A new campaign starts clean even after another inventory filled.', 'new-run full ally'),
    ('Competitive inspection', 'Controlled teaching assistance with seven Dice. The wallet belongs to the player on both boards.', 'ally opponent'),
    ('Motion preferences', 'Controlled Merchant purchases after settlement. Compare the matching recordings for timing.', 'accelerated reduced instant'),
    ('Small phones', '320 x 568    +    Starting equipment, full storage and a larger phone with the same developed board.', 'minimal-320 narrow loaded-375'),
    ('Short landscape', '667 x 375    +    Compact numerical presentation, seven Dice and five storage indicators.', 'wide'),
    ('Tablet and desktop', 'The same controlled board after resizing.', 'loaded-768 loaded-1280'),
    ('Desktop   /   Wide', '1920 x 1080    +    Full collection and active Hunter contract.', 'loaded-1920'),
]
pdf = fitz.open()
toc, files = [], []
for n, (title, note, group) in enumerate(pages, 1):
    page = pdf.new_page(width=1000, height=832)
    page.draw_rect(page.rect, fill=(.022,.035,.055))
    def label(x,y,s,size=13,bright=False):
        page.insert_text((x,y),s,fontsize=size,fontname="hebo" if bright else "helv",
                         color=(.45,.94,.83) if bright else (.88,.91,.96))
    label(36,32,"ROLL CALL     /     7D.3D      +      ITEM DISCOVERY                                 CAMPAIGN REVIEW     /     REV 29",12,True)
    label(920,32,f"{n:02} / {len(pages)}",12)
    label(36,73,title,26)
    label(36,100,note,15)
    toc.append([1,title,n])
    if group == '#':
        for i,(value,heading,detail) in enumerate([
            ('0 / 22', 'Before Chapter 3', 'Two runs ended earlier. No surviving run had acquired an Item before Chapter 3.'),
            ('9 / 22', 'First possession during Chapter 3', 'Five Merchant purchases, two Hunter Pelts and two selections at settlement.'),
            ('4 / 9', 'First receipts in busy contexts', 'Two during scoring and two at the Camp handoff. The guidance can wait.'),
            ('2 / 3', 'Highest observed occupancy', 'Eleven installations in total. No immediate replacement or sale.'),
            ('0 / 3', 'Reached the next opening Camp empty of discoveries', 'Only three runs reached this boundary. Keep the trigger independent of Chapter.'),
        ]):
            y=180+118*i
            page.draw_line((36,y-44),(964,y-44),color=(.13,.19,.22))
            label(42,y+8,value,34,True)
            label(240,y,heading,19)
            label(240,y+29,detail,15)
        label(36,790,'Right-side Training policy. Automated play cannot predict how often human players will buy or finish a Quest.',14)
        continue
    names = group.split()
    width = 948 / len(names)
    for i, name in enumerate(names):
        photo = sheetfile if name == "@" else shots / (name+".png")
        files.append(photo)
        left = 26 + i*width
        page.insert_image(fitz.Rect(left+9,124,left+width-9,778),filename=str(photo))
        label(left+18,808,"HEADER INDEX" if name == "@" else name.replace("-", " ").upper(),11,True)
files = [sheetfile, *sorted(shots.glob("*.png"))]
assert min(p.stat().st_mtime for p in files+movies) >= start
pdf.set_toc(toc)
out = root / "Progression.pdf"
pdf.save(out, garbage=4, deflate=True)
pdf.close()
with fitz.open(out) as check:
    assert len(check.get_toc()) == len(check) == len(pages)
archive = root / "Progression.zip"
with zipfile.ZipFile(archive,"w",zipfile.ZIP_DEFLATED) as z:
    for path in [out, root / "study.json", *files, *movies]:
        z.write(path, path.relative_to(root))
    z.write(Path(__file__).with_name("README.md"), "README.md")
with zipfile.ZipFile(archive) as z:
    assert z.testzip() is None
    print(len(z.namelist()),"verified entries",len(pages),"bookmarks",archive.stat().st_size,"bytes")
