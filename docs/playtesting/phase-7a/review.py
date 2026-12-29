"""Join anonymized contexts to the hand-reviewed dispositions."""
from pathlib import Path
from collections import defaultdict,Counter
import re,json
d=Path(__file__).parent
p=Path('artifacts/phase-7a')
notes=json.loads((p/'tables.json').read_text('utf8'))['notes']
ctx=json.loads((p/'context.json').read_text('utf8'))
g=defaultdict(list)
for line in (d/'findings.txt').read_text('utf-8-sig').splitlines():
 i,*parts=line.split('|')
 assert len(parts)==5
 g[int(i)].append(parts)
assert set(g)==set(range(1,52)) and len(notes)==51
seeds=dict(re.findall(r'## (R\d+) · ([^\n]+\n\nSeed .+)',(d/'notes.md').read_text('utf8')))
intro="""# Designer feedback · individual investigations

Each quotation applies in full to its component findings. Context is the reconstructed state after the anchor and the next command where available. The first R identifies the archive, the next R the displayed Round. Equipment uses internal short names and levels. A feedback anchor cannot identify the precise frame described. A prior event or subsequent reproduction is called out separately. See Technical for test families and Recommendations for dependencies and verification by risk.

P1 before another release, P2 schedule, P3 polish, OBSERVE gather evidence, PRESERVE protect. S copy or local adjustment, M component or interaction, L cross-system or rules risk. Confidence applies to the assessment, not prevalence. No confirmed run-invalidating P0. A missing primary action would become critical if no recovery exists.
"""
out=[intro]
mat=['|Submission|Archive|Individual dispositions|','|---|---|---|']
counts=Counter()
rows=[]
for i,n in enumerate(notes,1):
 k=n['Note'];r=n['Run']
 assert k==f'P7-N{i:03}'
 out.append(f"## {k} · {r} · {seeds[r].replace(chr(10)*2,' · ')}\n\n> "+n['Body'].replace('\n','\n> ')+'\n\n'+ctx[str(i)])
 labels=[]
 for j,(prio,kind,src,issue,rec) in enumerate(g[i]):
  oid=k+(chr(97+j) if len(g[i])>1 else '')
  counts[prio.split()[0]]+=1
  labels.append(oid+' '+prio.split()[0])
  rows.append(dict(id=oid,run=r,priority=prio,assessment=kind,source=src,evidence=issue,response=rec))
  out.append(f'### {oid} · {kind}\n\n**{prio}** · {src}\n\n{issue}\n\n**Response** · {rec}')
 mat.append('|'+k+'|'+r+'|'+' · '.join(labels)+'|')
assert len(rows)==84
summary="""## Coverage and reconciliation

Phase 6A ends 2026-12-23 01:05:01.570 UTC. Subsequent submissions span 2026-12-23 05:18:37.603 to 2026-12-26 17:05:17.128 UTC. All 51 distinct, all associated, none missing a body. No exact duplicate records. Two anchors beyond the available journal (R6). No post-cutoff Scenarios. R1 through R7 contributed 1, 0, 2, 9, 37, 2 and 0 respectively. Repeated reports remain separate.

84 findings · """+' · '.join(f'{k} {v}' for k,v in counts.items())+'\n\n'+'\n'.join(mat)
print(counts)
(d/'feedback-analysis.md').write_text('\n\n'.join(out+[summary]).replace('> \n','>\n')+'\n','utf8')
f=d/'notes.md'
f.write_text(f.read_text('utf8').split('## Coverage and reconciliation')[0].rstrip()+'\n\n'+summary+'\n','utf8')
(p/'observations.json').write_text(json.dumps(rows,ensure_ascii=False),'utf8')
