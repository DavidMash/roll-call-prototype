"""Run from repository root. No runtime imports, network or private data required."""
import csv
import json
import re
import subprocess
from collections import Counter
from pathlib import Path
from zipfile import ZIP_DEFLATED, ZipFile

import pymupdf as pdf

base = '6c3671d96a4293187420f1b0990ae2be7f8003b1'
root = Path('docs/playtesting/phase-7d5')
prior = root.parent/'phase-7a'
archive = Path('artifacts/phase-7a')
out = Path('artifacts/phase-7d5')
out.mkdir(exist_ok=True, parents=True)
files = []


def read(p):
    return p.read_text(encoding='utf-8-sig')


def put(name, content):
    files.append(name)
    if name.endswith('.json'):
        content = json.dumps(content, ensure_ascii=False, indent=2)
    assert not re.search(r'�|â€|Ã¢|[\w.-]+@[\w.-]+\.\w+|[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}', content)
    (out/name).write_text(content, encoding='utf8')


def data(name):
    rows = list(csv.DictReader(read(root/(name+'.psv')).splitlines(), delimiter='|'))
    assert all(all(r.values()) and None not in r for r in rows)
    return rows


def table(rows, cols):
    return '\n'.join(['|'+'|'.join(cols)+'|', '|'+'---|'*len(cols)] +
                     ['|'+'|'.join(str(r[c]).replace('|', r'\|').replace('\n', '<br>') for c in cols)+'|' for r in rows])


def counts(rows, key):
    return Counter(r[key] for r in rows)


def git(*args):
    return subprocess.check_output(['git', *args], encoding='utf8').strip()


history = git('log', '--reverse', '--format=%h %s', '85d06de^..'+base).splitlines()
hashes = {line.split()[0] for line in history}
assert len(hashes) == 137
reports = {p.parent.name[6:]: p for p in Path('docs').glob('*/phase-7*/README.md')}
decisions = data('decisions')
by = {r['key']: r for r in decisions}
assert len(by) == len(decisions)
for d in decisions:
    assert d['commit'] in hashes
    d['sources'] = ['src/'+s for s in d['sources'].split()]
    d['report'] = reports[d['phase']].as_posix()
    test = 'tests/phase'+d['phase']+'.spec.ts'
    d['coverage reference'] = test if Path(test).exists() else d['report']
    for p in d['sources']+[d['report'], d['coverage reference']]:
        assert Path(p).is_file(), p
put('decisions.json', decisions)
notes = {}
for number, context, text in re.findall(r'^### (P7-N\d+) · ([^\n]+)\n\n(.*?)(?=^##|\Z)', read(prior/'notes.md'), re.M | re.S):
    assert number not in notes
    notes[number] = (context.split(' · ')[0], ' · '.join(context.split(' · ')[2:-1]), text.strip())
assert list(notes) == ['P7-N%03d' % i for i in range(1, 52)]
assert len({n[0] for n in notes.values()}) == 5
original = {}
for block in read(prior/'feedback-analysis.md').split('\n### ')[1:]:
    key, label, proof = block.split('\n\n', 2)
    number, assessment = key.split(' · ', 1)
    original[number] = (label.split()[0].strip('*'), assessment, proof.split('\n\n')[0])
assert len(original) == 84
if (archive/'tables.json').exists():
    tabs = json.loads(read(archive/'tables.json'))
    assert len(tabs['runs']) == 7 and len(tabs['notes']) == 51
    for x in tabs['notes']:
        assert notes[x['Note']][::2] == (x['Run'], x['Body'].strip()), x['Note']
    obs = json.loads(read(archive/'observations.json'))
    assert len(obs) == 84
    for x in obs:
        assert original[x['id']] == (x['priority'].split()[0], x['assessment'], x['evidence']), x['id']
    print('Archive matched')
states = dict(R='RESOLVED', A='PARTIALLY RESOLVED', U='OPEN', S='SUPERSEDED',
              O='OBSERVE', K='PRESERVED', D='INTENTIONALLY DEFERRED')
priority = dict(K='PRESERVE', O='OBSERVE', **{'1':'P1', '2':'P2', '3':'P3'})
rows = []
for row in data('findings'):
    key = 'P7-N'+row['id']
    ref = key[:7]
    old, issue, proof = original[key]
    run, checkpoint, wording = notes[ref]
    d = by[row['decision']]
    disposition = states[row['state']]
    rows.append(dict(id=key, submission=ref, run=run, checkpoint=checkpoint, original_priority=old,
                     wording=wording, issue=issue, original_finding=proof, intent=row['intent'],
                     decision=d['key'], approved=d['approved intent'], milestone=d['phase'], commit=d['commit'],
                     current=row['current assessment'], sources=d['sources'], evidence=d['implementation and evidence'],
                     earlier_report=d['report'], coverage_reference=d['coverage reference'], disposition=disposition,
                     remaining=d['boundary and action'], follow_up=row['remaining check'], phase='7'+row['phase'],
                     current_priority=priority[row['priority']]))
assert [r['id'] for r in rows] == list(original)
assert {r['submission'] for r in rows} == set(notes)
assert counts(rows, 'original_priority') == dict(P1=24, P2=35, P3=7, OBSERVE=12, PRESERVE=6)
p1 = [r for r in rows if r['original_priority']=='P1']
pending = [r for r in rows if r['disposition'] in [states[c] for c in 'AUOD']]
assert all(r['phase'] and r['follow_up'] for r in pending)
assert all(r['approved'] and r['current'] for r in rows if r['disposition']=='SUPERSEDED')
work = data('work')
assert all('P7-N'+i in original for w in work for i in w['observations'].split())
put('observations.json', rows)
put('work.json', work)
oldrows = []
groups = {
    'Protected': '01a 01b 03a 03b 03c 05a 14a 14c 15a 15b',
    'Reworked': '02a 06a 06b 07b 08a 09b 10a 11a 12a 13a 17a 17b 19a',
    'Replaced': '07c 08b 18b',
    'Recheck': '02b 03d 04a 07a 08c 09a 10b 11b 14b 14d 16a 16b 16c 17c 18a 20a 20b 20c 20d'
}
links = 'pot pot pot/034 pot/018 intro/010 intro/010 intro/010 intro/010 merchant/012 win/007 win/024 win/007 intro/010 gift/008 intro/008 gift/008 gift/008 gift/051 stoke/019 stoke/022 shop/002 kingpin/047 mint/003 pot/003 mint/003 pot/034 map/020 map/020 map/020 map/020 shop/014 shop/014 actions/015 actions/015 actions/015 visits/031 visits/037 visits/010 battle/038 battle/038 stoke/009 camp/051 battle/049 intro/010 battle/038'.split()
for line, link in zip([s for s in read(prior/'retrospective.md').splitlines() if s.startswith('|N')], links, strict=True):
    _, n, title, old, basis, _ = line.split('|')
    status, = [k for k,v in groups.items() if n[1:] in v.split()]
    oldrows.append(dict(id=n, concern=title, earlier=old, basis=basis, update=status, crosswalk=link))
assert len(set(r['id'] for r in oldrows)) == len(oldrows) == 45
put('retrospective.json', oldrows)
summary = dict(total=len(rows), original=counts(rows,'original_priority'), current=counts(rows,'current_priority'),
               dispositions=counts(rows,'disposition'), P1=counts(p1,'disposition'),
               pending=counts(pending,'phase'), work=counts(work,'category'),
               earlier=counts(oldrows,'earlier'), retrospective=counts(oldrows,'update'))
print(json.dumps(summary))
put('totals.json', summary)
put('Feedback.md', '# All 51 submissions and 84 findings\n\n'+ '\n\n'.join(
    '## '+k+' · '+v[0]+' · '+v[1]+'\n\n'+v[2]+'\n\n'+'\n\n'.join(
        '### '+r['id']+' · '+r['disposition']+'\n\n'+
        '\n\n'.join('**'+f.replace('_',' ')+'**  '+str(x) for f,x in r.items() if f not in ['id','submission','wording','disposition','run','checkpoint'])
        for r in rows if r['submission']==k) for k,v in notes.items()))
put('Chronology.md', '# Local milestones in commit order\n\n'+ '\n'.join('- '+s for s in history))


assert summary['current'] == dict(PRESERVE=52, OBSERVE=6, P2=16, P3=8, P1=2)
assert summary['pending'] == {'7H':5,'7E':17,'7F':10}
assert summary['retrospective'] == {'Protected':10,'Reworked':13,'Replaced':3,'Recheck':19}
assert all(r['crosswalk'].split('/')[0] in by for r in oldrows)
hx = Path('artifacts/phase-7d3e3c/results.json')
if hx.exists():
    b = [x for x in json.loads(read(hx))['rows'] if x['model']=='B']
    assert len(b)==72
    assert counts([x for x in b if x['outcome']=='victory'], 'build') == dict(basic=4, medium=7, strong=18)
    assert counts([x for x in b if x['build']=='strong'], 'reason') == dict(exhaustion=17, knockout=1)
home = read(root/'README.md')
for state in states.values():
    assert f"| {state} | {summary['dispositions'][state]} | {summary['P1'][state]} |" in home
assert all(re.search(r'\b'+r['id'][4:]+r'\b',home) for r in p1)
put('Executive.md', home.split('## How to read')[0])
put('Original-P1.md', '# Original P1\n\n'+table(p1,['id','disposition','current','follow_up','phase']))
audit = '\n\n'.join(read(root/(n+'.md')) for n in ['README','evidence','roadmap','verification'])
for path in re.findall(r'\b(?:server|worker|docs|tests|src)/[\w/.-]+\.(?:md|ts|tsx|sql|py)\b',audit):
    assert Path(path).is_file(), path
audit = re.sub(r'\[([^\]]+)\]\(([^)]+)\)',r'\1 (\2)',audit)
audit += '\n\n# Phase 7 reports at the audit baseline\n\n'+'\n'.join(
    '- '+p.as_posix() for k,p in sorted(reports.items()) if k!='7d5')
audit += '\n\n# Ordered tasks\n\n'+table(work,list(work[0]))
audit += '\n\n# Separate Phase 6A update\n\n'+table(oldrows,list(oldrows[0]))
audit += '\n\n# Design decisions\n\n'+'\n\n'.join(
    '## '+d['key']+' · '+d['approved intent']+'\n\n'+d['implementation and evidence']+
    '\n\n'+d['boundary and action']+'\n\n'+d['commit']+' · '+d['report']+' · '+', '.join(d['sources']) for d in decisions)
put('Complete.md',audit+'\n\n'+read(out/'Feedback.md')+'\n\n'+read(out/'Chronology.md'))

doc = pdf.open()
toc = []
navy, teal, ink, amber = ('#102843','#006D65','#253E55','#A54B0C')
font = Path('C:/Windows/Fonts')
fonts = {k:pdf.Font(fontfile=str(font/f)) for k,f in [('Body','segoeui.ttf'),('Strong','segoeuib.ttf')]}


def label(x,y,s,size=11,color=ink,style='Body'):
    assert x+fonts[style].text_length(s,fontsize=size)<586, s
    page.insert_text((x,y),s,fontname=style,fontsize=size,color=pdf.sRGB_to_pdf(int(color[1:],16)))


def section(title, kicker):
    global page, y
    page = doc.new_page(width=595,height=842)
    for k,f in fonts.items():
        page.insert_font(fontname=k,fontbuffer=f.buffer)
    toc.append([1,title,len(doc)])
    label(42,46,'ROLL CALL    /    INFERNO                                      DEVELOPMENT REVIEW     •     7D.5',10,teal,'Strong')
    label(42,99,title,25,navy,'Strong')
    label(42,128,kicker,11,amber,'Strong')
    label(42,807,'LOCAL    /    6c3671d                  28 DEC 2026                  DESIGN AUDIT                              %02d'%len(doc),9,teal,'Strong')
    y=164


def para(title,copy):
    global y
    label(42,y,title,14,navy,'Strong')
    y+=23
    chunk=''
    for word in copy.split():
        joined=(chunk+' '+word).strip()
        if fonts['Body'].text_length(joined,fontsize=11.4)>500:
            label(42,y,chunk,11.4)
            y+=16
            chunk=word
        else:
            chunk=joined
    label(42,y,chunk,11.4)
    y+=34
    assert y<807,(title,y)


def chart(pairs,maximum):
    global y
    for name,num in pairs:
        label(42,y,name,10,navy,'Strong')
        page.draw_rect((215,y-9,500,y),color=None,fill=(.89,.93,.94))
        if num:
            page.draw_rect((215,y-9,215+285*num/maximum,y),color=None,fill=(.02,.43,.4))
        label(516,y,str(num),11,teal,'Strong')
        y+=23
    y+=14


section('Ready to close with follow-ups','A development decision. Production verification remains outstanding.')
para('What changed','One clear investment comes before a shelf of Dice. The first Kingdom now introduces services through play. Later contracts resolve before the King. Fire color reflects the player’s surviving sacrifices.')
chart([(s.title(),summary['dispositions'][s]) for s in states.values()],37)
para('84 observations from 51 submissions','52 outcomes can be guarded. Of the other 32, 17 concern presentation, ten concern progression or economics and five need integration and hardware evidence. Six positive observations are included in the 52.')
para('The two campaigns to hold in mind','R4 missed a Treasury by one point and died in the next. R5 cleared 96 Rounds and stopped with four Hearts. Both campaigns predate the redesign. Protect early agency while measuring when danger disappears.')
para('Decision requested','Prioritize the successful Deal layout. Set late pressure and Deal accessibility targets before selecting any new numbers. No missing mandatory 7D feature was established.')
section('The original 24 high priorities','15 closed    /    9 still require evidence or design work')
chart([(s.title(),summary['P1'][s]) for s in states.values() if summary['P1'][s]],15)
para('Partial    /    008a, 015b, 043','Measure changing dialogue baselines and compare input costs across genuine campaign boards. Landscape overflow was repaired. The original contracted viewport remains unknown.')
para('Observe    /    001a, 012a, 036, 042','Use cold physical phones to investigate stacked Dice and missing navigation. A working restored screen cannot disprove an earlier obstruction. Reprice early affordability against the current opening.')
para('Deferred    /    049a, 049b','One voluntary stop and its reported loss of challenge are two observations from one participant. Treat them as a high priority for 7F without inferring a population rate.')
para('Confirmed corrections to protect','The same merged score tiles returned 36 ms later on Foundry bookkeeping. The later projection fix keeps them closed. Horatio’s physical Die 132 previously showed 1 instead of 4 at A2335. Earlier pixel tests verify the repair.')
para('Data integrity','Two Daily notes point to action 24. The archive ends at 11. Protect anonymous branches privately. No evidence establishes the original cause or justifies assigning an unidentified branch to a new owner.')
section('What remains','16 work packages. These include findings outside the original feedback.')
chart(sorted(summary['work'].items()),5)
para('Two confirmed inconsistencies','Pelt instructions still say Chapter’s end although delivery precedes the Guardian. A browser case expects the old splash on a fresh Instant path. Separate player copy from test maintenance.')
para('One high-priority presentation conflict','The sacrificed Flame and Continue share the active fire area. Compare a quieter inline footer with a full-screen treatment. Preserve the accepted color change and the explicit acknowledgment.')
para('Avoid false positives','Historical Foundry and old Quest prices serve replay. A file in a development directory can supply live components. Inspect registration and receipt gates. Do not enable a lab alternative simply because it exists.')
para('Separate retrospective','45 earlier observations remain separate. Protect ten, recognize 13 reworked flows and three replaced directions, and revisit 19. See retrospective.json for the original basis and current crosswalk.')
section('Order of work','Proposed sequence    /    no new mechanics authorized')
chart([('7E   Presentation',17),('7F   Pressure and economy',10),('7H   Integration evidence',5)],17)
para('7E    /    Clarity before speed','Correct the deadline and stale entry setup. Compare the award composition. Then measure mandatory waiting separately from repeated input. Keep consent for irreversible handovers and replacement.')
para('7F    /    Measure before tuning','Freeze matched cohorts. Trace first meaningful danger, Flame evidence, accepted Deals, resource margins and then fight pressure. The five prior starts with no Deal cannot establish scarcity. Strong controlled players won 18 of 18 Hexer fights, 17 by exhaustion. Medium builds won seven.')
para('7G    /    Proposed validation','No formal charter located. Observe new and returning players and real mobile browsers before freeze. Verify safe areas, keyboard changes, physical suspension, Rive pixels and perceived pacing.')
para('7H    /    Release gate','Run complete suites, migration rehearsals for SQLite 0013 and D1 0016, issued Daily continuity, cloud ownership, badge origin and rollback checks. Preserve dev 30 and production and Daily 23 until authorized.')
para('Evidence in the archive','Complete.md includes the full review. Feedback.md preserves the original wording. Consult observations.json, decisions.json, work.json and Original-P1.md for individual actions.')
doc.set_toc(toc)
doc.save(out/'Closeout.pdf',garbage=4,deflate=True)
doc.close()
with pdf.open(out/'Closeout.pdf') as check:
    assert check.get_toc()==toc and len(check)==4
    for pg in check:
        assert pg.get_pixmap().width==595 and len(pg.get_text())>800
        assert '�' not in pg.get_text() and toc[pg.number][1] in pg.get_text().replace('‐', '-')
files.append('Closeout.pdf')
with ZipFile(out/'Closeout.zip','w',ZIP_DEFLATED) as z:
    for f in files:
        z.write(out/f,f)
with ZipFile(out/'Closeout.zip') as z:
    assert z.testzip() is None and z.namelist()==files
    for f in files:
        assert z.read(f)==(out/f).read_bytes()
    assert json.loads(z.read('observations.json'))==rows
print(len(decisions),'decisions;',len(work),'tasks;',len(toc),'bookmarks;',len(files),'members')
