"""Offline publication. Explicit allowlist only, no archive or account exports."""
from pathlib import Path
import re,json,zipfile,sys,subprocess,html
from collections import Counter
p=Path('artifacts/phase-7a')
sys.path.insert(0,str(p/'lib'))
import markdown,fitz
d=Path(__file__).parent
def read(x):return x.read_text('utf-8-sig')
def save(name,text):
 x=p/name
 x.write_text(text,'utf8')
 assert read(x)==text
 return x
def data(name):return json.loads(read(p/name))
t=data('tables.json')
obs=data('observations.json')
assert len(obs)==len(set(x['id']for x in obs))==84
assert Counter(x['Outcome'] for x in t['attempts'])==dict(cleared=111,bust=6,open=3)
assert sum(x['Actions']for x in t['runs'])==3054 and sum(x['Events']for x in t['runs'])==7715
assert len(t['battles'])==23 and len(t['scores'])==508
docs={k:read(d/(k+'.md')).strip()for k in 'README notes feedback-analysis recommendations decisions statistics runs rounds defeats scoring economy flames battles duels quests maps presentation retrospective technical verification'.split()}
def clean(s):return re.sub(r'\[([^\]]+)\]\([-\w]+\.md\)',r'\1',s)
full=save('Roll-Call-7A-Complete-Report.md','\n\n---\n\n'.join(map(clean,docs.values()))+'\n')
orig=save('Roll-Call-7A-Original-Notes.md',docs['notes']+'\n')
assert len(t['notes'])==51
for n in t['notes']:
 assert n['Body']in read(orig) and n['Body']in read(full)
assert all(x['id']in docs['feedback-analysis']and x['response'] for x in obs)
def md(s):return markdown.markdown(clean(s),extensions=['tables','fenced_code'])
def chart(title,series):
 body=''
 for j,(label,val,total)in enumerate(series):
  y=46+j*32
  body+=f'<text x="8" y="{y+14}">{label}</text><rect x="216" y="{y}" width="270" height="16" fill="#e5ecf3"/><rect x="216" y="{y}" width="{270*val/total}" height="16" fill="#087c77"/><text x="500" y="{y+14}">{val}/{total}  ·  {val/total:.1%}</text>'
 return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 655 {y+35}" style="font:15px Arial"><title>{title}</title><text x="8" y="23" font-weight="bold">{title}</text>{body}</svg>'
charts=[chart('R5  /  Ordinary clears reaching at least twice the Goal',[('Rounds 1–12',4,8),('Rounds 13–30',7,12),('Rounds 31–60',13,20),('Rounds 61–96',21,24)]),chart('Where pressure remained  /  separate denominators',[('Ordinary Busts',1,76),('Treasury Busts',5,24),('Kings beaten',17,17),('Eligible Kings using signature',5,15),('Home Last Stands',0,23)]),chart('R5  /  A rare Hand carries the score',[('Large Straight plays',23,355),('Large Straight points',164270041279110,179208655505555)]).replace('164270041279110/179208655505555','91.66% of total').replace('91.66% of total  ·  91.7%','91.66% of total')]
graphs=[save(f'chart-{i+1}.svg',x)for i,x in enumerate(charts)]
shots=['520-320','1814-390','2334-390','2334played','2342armed','1003-390','2231-320','2261-390']
images=[p/(s+'.png')for s in shots]
assert all(x.read_bytes().startswith(b'\x89PNG')for x in images)
css="""@page{size:A4;margin:18mm 17mm 19mm}*{box-sizing:border-box}body{font:10.5pt/1.42 'Segoe UI',Arial;color:#172c42;margin:0}section{break-before:page}h1,h2,h3,b,strong{color:#133450}h1{font-size:25pt;line-height:1.12;letter-spacing:-.8px}h2{font-size:15pt;margin:1.3em 0 .4em}h3{font-size:12pt;color:#076965}h1,h2,h3{break-after:avoid}p,li{orphans:3;widows:3}p{margin:.6em 0}blockquote{margin:.8em 0;background:#e8f5f3;border-left:3px solid #05827b;padding:5px 14px}table{border-collapse:collapse;width:100%;font-size:9pt}td,th{padding:5px;text-align:left;vertical-align:top;border-bottom:1px solid #ccdce3}th{background:#16354d;color:white}tr,figure,svg{break-inside:avoid}td,pre,p,li{overflow-wrap:anywhere}pre{white-space:pre-wrap;font-size:8pt}a,small{color:#006866}small{font-weight:bold;letter-spacing:1.4px}nav{display:grid;grid-template-columns:1fr 1fr;gap:9px}nav a{border-bottom:1px solid #c3d6dc;padding:5px;text-decoration:none}svg{display:block;width:100%;margin:10px 0}figure{margin:0;width:49%;display:inline-block;vertical-align:top;text-align:center}img{max-width:98%;max-height:175mm}article{break-inside:avoid}li{margin-bottom:5px}"""
parts={}
for key,title in [('README','Executive summary'),('metrics','Results at a glance'),('recommendations','Priorities'),('decisions','Decision points'),('defeats','Six losses'),('presentation','Pacing and interaction'),('technical','Reliability'),('retrospective','Phase 6 review'),('feedback-analysis','All 84 observations'),('verification','Evidence boundary')]:
 if key=='metrics':
  body='<h1>One exceptional survivor</h1><table><tr><th>Run</th><th>Revision</th><th>Status</th><th>Round</th><th>Actions</th><th>Notes</th></tr>'+''.join('<tr>'+''.join(f'<td>{x[k]}</td>' for k in ['Run','Rev','Status','Round','Actions','Notes'])+'</tr>'for x in t['runs'])+'</table>'+''.join(charts)
 else:
  body=md(docs[key])
  if key=='feedback-analysis':
   body=body.replace('<h3>','</article><article><h3>').replace('<h2>','</article><article><h2>')
   body='<article>'+body+'</article>'
 parts[title]=body
for j,(title,caption) in enumerate([('Training and Tank','A520 · 320px values collide. A1814 · the Tank is legal but lacks its direct battle action.'),('Instant battle faces','A2334 and the next human decision. The fifth Die still shows one. The accessible and committed value is four.'),('Charge and Camp','A2342 after arming Charge, then A1003 reopened at Camp. A healthy restored frame cannot exclude a transient fault.'),('Restored navigation','A2231 results and A2261 Round. The original browser chrome and transition state are unknown.')]):
 parts[title]=f'<h1>{title}</h1><p>{caption}</p>'+''.join(f'<figure><img src="{x.name}"><figcaption>{x.stem}</figcaption></figure>'for x in images[2*j:2*j+2])
source=f'<!doctype html><meta charset="utf-8"><title>Roll Call · Phase 7A</title><style>{css}</style><small>ROLL CALL &nbsp; / &nbsp; DESIGN REVIEW &nbsp; / &nbsp; 26 DEC 2026</small><h1 style="font-size:38pt;margin-top:50px">When winning<br>stops being enough</h1><p>PHASE 7A &nbsp; · &nbsp; 7 records &nbsp; / &nbsp; 51 notes &nbsp; / &nbsp; 84 findings</p><h2>Contents</h2><nav>'+''.join(f'<a href="#s{i}">{i:02} &nbsp; {title}</a>'for i,title in enumerate(parts,1))+'</nav><p>The complete Markdown and machine tables carry the full action and attempt evidence. All images are offline reconstructions.</p>'+''.join(f'<section id="s{i}"><small>07A &nbsp; / &nbsp; {i:02} &nbsp; &nbsp; {title.upper()}</small>{body}</section>'for i,(title,body)in enumerate(parts.items(),1))
page=save('print.html',source)
pdf=p/'Roll-Call-7A-Report.pdf'
subprocess.run(['node','-e',"""const {chromium}=require('playwright');(async()=>{
const b=await chromium.launch({channel:'chrome'});try{
const a=await b.newPage();await a.goto(process.argv[1]);if(!await a.evaluate(()=>Array.from(document.images).every(x=>x.naturalWidth)))throw Error('missing image')
await a.pdf({path:process.argv[2],preferCSSPageSize:true,printBackground:true,displayHeaderFooter:true,headerTemplate:'<span></span>',footerTemplate:'<div style="font:9px Arial;width:100%;margin:0 17mm;color:#26465b">ROLL CALL &nbsp; / &nbsp; PLAYTEST REVIEW &nbsp; &nbsp; · &nbsp; &nbsp; 7A <span style="float:right" class="pageNumber"></span></div>'})
}finally{await b.close()}})()""",page.resolve().as_uri(),str(pdf)],check=True)
with fitz.open(pdf) as doc:
 links=[l['page']for l in doc[0].get_links()if l.get('page',-1)>0]
 assert len(links)==len(parts),links
 doc.set_toc([[1,k,i+1] for k,i in zip(parts,links)])
 doc.saveIncr()
with fitz.open(pdf)as doc:
 texts=[page.get_text()for page in doc]
 print(len(doc),'pages',len(doc.get_toc()),'bookmarks','short',[(j+1,len(s))for j,s in enumerate(texts)if len(s)<85])
 assert all(n['Note']in ''.join(texts) for n in t['notes'])
 assert all(b[2]<pg.rect.width+1 for pg in doc for b in pg.get_text('blocks')if b[6]==0)
 for i in [0,links[1],links[8],links[-3]]:doc[i].get_pixmap(matrix=fitz.Matrix(.65,.65)).save(str(p/f'check{i}.png'))
files=[full,orig,pdf,p/'tables.json',p/'observations.json',*images,*graphs,*d.glob('*.md'),*d.glob('runs/*.md')]
for f in files:
 if f.suffix in ['.md','.json','.svg']:
  assert not re.search(r'[a-z0-9.+_-]+@[a-z0-9.-]+\.[a-z]{2,}|[a-f\d]{8}-(?:[a-f\d]{4}-){3}[a-f\d]{12}',read(f),re.I),f
archive=p/'Roll-Call-7A-Review.zip'
with zipfile.ZipFile(archive,'w',zipfile.ZIP_DEFLATED)as out:
 for f in files:out.write(f,'docs/'+f.relative_to(d).as_posix()if f.is_relative_to(d)else f.name)
with zipfile.ZipFile(archive)as z:
 assert z.testzip()is None and len(z.namelist())==len(set(z.namelist()))==len(files)
 print(len(files),'files',archive.stat().st_size)
