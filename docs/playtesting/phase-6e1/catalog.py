"""Render the editorial tables from the checkout with Python 3. No game imports."""
from pathlib import Path
from html import escape
from collections import Counter
import re

here = Path(__file__).resolve().parent
out = here.parents[2] / "artifacts" / "phase-6e1" / "index.html"
out.parent.mkdir(parents=True, exist_ok=True)
entries = {}
counts = Counter()
priorities = Counter()
for file in sorted(here.glob("*.md")):
    if file.stem in {"README", "style-guide", "discrepancies", "recommendations"}:
        continue
    source = heading = ""
    for line in file.read_text(encoding="utf-8-sig").splitlines():
        if line.startswith("## "):
            heading = line[3:]
        if line.startswith("Source · "):
            source = line[9:]
        if not re.match(r"^\| [A-Z]\d\d \|", line):
            continue
        key, name, current, proposal, action, priority, why, question = [
            escape(s.strip()) for s in line.strip("|").split("|")]
        assert key not in entries and source and all([name, current, proposal, why])
        assert (current == proposal) == (action == "KEEP")
        counts[action] += 1
        priorities[priority] += 1
        entries[key] = f"""<article id="{key}" data-cat="{file.stem}" data-action="{action}" data-rank="{priority}">
<small>{key} · {escape(heading)} · {priority} · {action}</small><h2>{name}</h2>
<div><p><b>Current / excerpt</b>{current}</p><p><b>Proposed</b>{proposal}</p></div>
<details><summary>Rule, detail and source</summary><p>{why}</p>
<p>{escape(source)}</p><p>Question · {question}</p></details></article>"""

assert len(entries) == 431
assert counts == {"KEEP": 169, "SHORTEN": 67, "REWRITE": 10, "CORRECT": 28,
                  "STANDARDIZE": 61, "RESTRUCTURE": 96}
assert priorities == {"P1": 30, "P2": 171, "P3": 61, "PRESERVE": 169}
page = """<!doctype html><html lang="en"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Roll Call · 6E.1 editorial desk</title>
<style>body{font:17px/1.5 system-ui;background:#10141b;color:#eee;margin:auto;max-width:68rem;padding:1rem}
header{position:sticky;top:0;background:#10141b;padding:.6rem 0;border-bottom:1px solid #54606c}
article{padding:1rem 0;border-bottom:1px solid #54606c;scroll-margin-top:10rem}
small,b,summary{color:#7ce5ca}summary{cursor:pointer}b{display:block}h2{margin:.2rem 0}
input,select{font:inherit;max-width:95%;padding:.3rem;margin:.15rem}div{display:grid;grid-template-columns:1fr 1fr;gap:1rem}
p{overflow-wrap:anywhere;margin:.35rem 0}div p+p b{color:#ffe391}
@media(max-width:650px){div{display:block}header{position:static}}</style>
<h1>Roll Call · 6E.1</h1><p>Editorial proposals only. Braces indicate live values. Compare each example in its stated context. Open details for exceptions and sources.</p>
<header><input type="search" aria-label="Search catalog" placeholder="Find a term or ID">"""
for field, title, choices in [
    ("cat", "Categories", sorted({re.search('data-cat="([^"]+)"', s)[1] for s in entries.values()})),
    ("action", "Classes", sorted(counts)), ("rank", "Priorities", sorted(priorities))]:
    page += f'<select aria-label="{title}" id="{field}"><option value="">All {title}</option>'
    page += "".join(f"<option>{v}</option>" for v in choices) + "</select>"
page += """<output aria-live="polite"></output></header>""" + "\n".join(entries.values())
page += """<script>
const cards=Array.from(document.querySelectorAll('article'));
const filters=Array.from(document.querySelectorAll('select'));
function update(){
 const query=document.querySelector('input').value.trim().toLowerCase();
 let n=0;
 for(const c of cards){
  c.hidden=!c.textContent.toLowerCase().includes(query)||filters.some(s=>s.value&&c.dataset[s.id]!==s.value);
  if(!c.hidden)n++;
 }
 document.querySelector('output').textContent=n+' / '+cards.length;
}
document.addEventListener('input',update);update()
</script></html>"""
out.write_text(page, encoding="utf8")
print(len(entries), counts, priorities)
